import { InstanceBase, InstanceStatus } from '@companion-module/base'

import { getActionDefinitions } from './actions.js'
import { ConfigFields } from './config.js'
import { CqConnection } from './connection.js'
import { getFeedbackDefinitions } from './feedbacks.js'
import { PARAMS, initialRequestOrder, paramByNumber } from './params.js'
import { getPresetDefinitions } from './presets.js'
import {
	MIDI_PORT,
	formatDb,
	formatPan,
	muteSet,
	nrpnDec,
	nrpnGet,
	nrpnInc,
	nrpnSetValue,
	sceneRecall,
	softKey,
	toHex,
	valueToDb,
} from './protocol.js'
import { getVariableDefinitions } from './variables.js'

const STATUS_TEXT = {
	connecting: 'Kobler til',
	ok: 'Tilkoblet',
	busy: 'Opptatt (annen app tilkoblet)',
	refused: 'Nektet (annen app tilkoblet?)',
	error: 'Feil',
	disconnected: 'Frakoblet',
}

export class CqExtendedInstance extends InstanceBase {
	async init(config) {
		this.config = config
		// Siste kjente verdi per parameter-id: tall (14-bit) for nivå/pan, boolean for mute
		this.values = new Map()
		this.currentScene = null
		this.connStatus = 'disconnected'
		this.pendingVars = {}
		this.pendingFeedbacks = new Set()
		this.flushTimer = null
		this.requestTimer = null

		this.setVariableDefinitions(getVariableDefinitions(this))
		this.setVariableValues(this.initialVariableValues())
		this.setActionDefinitions(getActionDefinitions(this))
		this.setFeedbackDefinitions(getFeedbackDefinitions(this))
		this.setPresetDefinitions(getPresetDefinitions(this))

		this.startConnection()
	}

	async configUpdated(config) {
		this.config = config
		this.stopConnection()
		this.setVariableDefinitions(getVariableDefinitions(this))
		this.setActionDefinitions(getActionDefinitions(this))
		this.setFeedbackDefinitions(getFeedbackDefinitions(this))
		this.setPresetDefinitions(getPresetDefinitions(this))
		this.startConnection()
	}

	async destroy() {
		this.stopConnection()
		if (this.flushTimer) clearTimeout(this.flushTimer)
	}

	getConfigFields() {
		return ConfigFields
	}

	// ---------- Tilkobling ----------

	startConnection() {
		const port = Number(this.config.port) || MIDI_PORT
		this.conn = new CqConnection({
			host: (this.config.host || '').trim(),
			port,
			autoReconnect: this.config.autoReconnect !== false,
			reconnectDelayMs: (Number(this.config.reconnectDelay) || 5) * 1000,
			log: (level, msg) => this.log(level, msg),
		})
		this.conn.on('status', (status, message) => this.onConnStatus(status, message))
		this.conn.on('connected', () => this.requestAllValues())
		this.conn.on('disconnected', () => this.stopRequests())
		this.conn.on('midi', (ev) => this.onMidi(ev))
		if (this.config.debugMidi) {
			this.conn.on('raw', (data) => this.log('debug', `MIDI inn: ${toHex(data)}`))
			this.conn.on('sent', (bytes) => this.log('debug', `MIDI ut: ${toHex(bytes)}`))
		}
		this.conn.connect()
	}

	stopConnection() {
		this.stopRequests()
		if (this.conn) {
			this.conn.destroy()
			this.conn = null
		}
	}

	onConnStatus(status, message) {
		this.connStatus = status
		const map = {
			connecting: InstanceStatus.Connecting,
			ok: InstanceStatus.Ok,
			busy: InstanceStatus.ConnectionFailure,
			refused: InstanceStatus.ConnectionFailure,
			error: InstanceStatus.ConnectionFailure,
			disconnected: InstanceStatus.Disconnected,
		}
		this.updateStatus(map[status] ?? InstanceStatus.UnknownError, message ?? null)
		this.queueVars({
			connection_status: STATUS_TEXT[status] ?? status,
			connected: status === 'ok',
		})
		this.queueFeedback('connectionState')
	}

	send(bytes) {
		if (!this.conn || !this.conn.send(bytes)) {
			this.log('warn', 'Kan ikke sende til CQ: ikke tilkoblet')
			return false
		}
		return true
	}

	// Ved tilkobling: spør om alle verdier, spredt i tid
	requestAllValues() {
		this.stopRequests()
		const list = initialRequestOrder()
		const spacing = Math.max(5, Number(this.config.requestSpacing) || 20)
		this.log('info', `Henter ${list.length} verdier fra CQ (ca. ${Math.round((list.length * spacing) / 1000)} s)`)
		let i = 0
		const next = () => {
			this.requestTimer = null
			if (!this.conn?.isConnected || i >= list.length) {
				if (i >= list.length) this.log('info', 'Ferdig med å hente verdier fra CQ')
				return
			}
			const p = list[i++]
			this.conn.send(nrpnGet(p.msb, p.lsb))
			this.requestTimer = setTimeout(next, spacing)
		}
		next()
	}

	stopRequests() {
		if (this.requestTimer) {
			clearTimeout(this.requestTimer)
			this.requestTimer = null
		}
	}

	requestValue(param) {
		// GET på DCA/mute-gruppe-mute gir alltid «av» (feil i mikseren) – hopp over
		if (param.kind === 'mute' && param.internal) return
		if (this.conn?.isConnected) this.conn.send(nrpnGet(param.msb, param.lsb))
	}

	// ---------- Innkommende ----------

	onMidi(ev) {
		if (ev.type === 'nrpn') {
			const param = paramByNumber(ev.msb, ev.lsb)
			if (!param) {
				this.log('debug', `Ukjent NRPN ${ev.msb.toString(16)} ${ev.lsb.toString(16)} = ${ev.vc} ${ev.vf}`)
				return
			}
			if (param.kind === 'mute') {
				this.storeValue(param, ev.vf === 0x01, 'mixer')
			} else {
				this.storeValue(param, ev.value, 'mixer')
			}
		} else if (ev.type === 'program') {
			const scene = ev.program + 1
			this.log('info', `CQ meldte scenebytte: scene ${scene}`)
			this.setScene(scene)
		} else if (ev.type === 'other') {
			this.log('debug', `Ukjent MIDI fra CQ: ${toHex(ev.bytes)}`)
		}
	}

	// ---------- Status og variabler ----------

	getValue(param) {
		return param ? this.values.get(param.id) : undefined
	}

	// Lagrer en verdi og oppdaterer variabler/feedbacks.
	// source: 'mixer' (innkommende) eller 'module' (sendt fra Companion)
	storeValue(param, value, source) {
		const old = this.values.get(param.id)
		this.values.set(param.id, value)
		if (old === value) return
		this.queueVars(this.variablesFor(param, value))
		if (param.kind === 'mute') this.queueFeedback('mute', 'muteMulti')
		else if (param.kind === 'level') this.queueFeedback('levelThreshold', 'levelInf', 'fxSendActive')
		else if (param.kind === 'pan') this.queueFeedback('panNotCenter')
		this.emitChange?.(param, value, source)
	}

	variablesFor(param, value) {
		if (param.kind === 'mute') return { [param.varId]: !!value }
		if (param.kind === 'level') {
			const db = valueToDb(value)
			return {
				[param.varId]: formatDb(db),
				[`${param.varId}_percent`]: (Math.min(value, 16320) / 16320).toFixed(3),
			}
		}
		if (param.kind === 'pan') return { [param.varId]: formatPan(value) }
		return {}
	}

	initialVariableValues() {
		const v = { activeScene: '', connection_status: STATUS_TEXT.disconnected, connected: false }
		for (const p of PARAMS) {
			if (p.kind === 'mute') v[p.varId] = false
			else if (p.kind === 'level') {
				v[p.varId] = ''
				v[`${p.varId}_percent`] = ''
			} else v[p.varId] = ''
		}
		return v
	}

	queueVars(vars) {
		Object.assign(this.pendingVars, vars)
		this.scheduleFlush()
	}

	queueFeedback(...ids) {
		for (const id of ids) this.pendingFeedbacks.add(id)
		this.scheduleFlush()
	}

	// Samler oppdateringer (f.eks. når 400 svar kommer etter tilkobling)
	scheduleFlush() {
		if (this.flushTimer) return
		this.flushTimer = setTimeout(() => {
			this.flushTimer = null
			const vars = this.pendingVars
			this.pendingVars = {}
			if (Object.keys(vars).length) this.setVariableValues(vars)
			const fbs = [...this.pendingFeedbacks]
			this.pendingFeedbacks.clear()
			if (fbs.length) this.checkFeedbacks(...fbs)
		}, 30)
	}

	// ---------- Kommandoer (brukes av actions) ----------

	setMute(param, on) {
		if (!param) return
		if (!this.send(muteSet(param.msb, param.lsb, on))) return
		this.storeValue(param, !!on, 'module')
	}

	toggleMute(param) {
		if (!param) return
		if (param.internal) {
			// Mikseren kan ikke toggle DCA/mute-grupper: bruk egen status
			this.setMute(param, !this.values.get(param.id))
		} else if (this.values.has(param.id)) {
			this.setMute(param, !this.values.get(param.id))
		} else {
			// Ukjent status: la mikseren toggle, og spør etterpå
			if (this.send(nrpnInc(param.msb, param.lsb))) this.requestValue(param)
		}
	}

	setLevelValue(param, value) {
		if (!param) return
		if (!this.send(nrpnSetValue(param.msb, param.lsb, value))) return
		this.storeValue(param, Math.max(0, Math.min(16383, Math.round(value))), 'module')
	}

	stepRelative(param, up) {
		if (!param) return
		if (this.send(up ? nrpnInc(param.msb, param.lsb) : nrpnDec(param.msb, param.lsb))) this.requestValue(param)
	}

	setScene(scene) {
		this.currentScene = scene
		this.queueVars({ activeScene: scene ?? '' })
		this.queueFeedback('sceneActive')
	}

	recallScene(scene) {
		if (scene < 1 || scene > 128) return
		if (this.send(sceneRecall(scene))) this.setScene(scene)
	}

	softKey(note, press) {
		this.send(softKey(note, press))
	}
}
