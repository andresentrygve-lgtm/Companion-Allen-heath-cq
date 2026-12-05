import { InstanceBase, InstanceStatus } from '@companion-module/base'

import { getActionDefinitions } from './actions.js'
import { CONNECTION_KEYS, ConfigFields } from './config.js'
import { CqConnection } from './connection.js'
import { getFeedbackDefinitions } from './feedbacks.js'
import { CHANNELS, MAX_SCENES, displayName, namedScenes, sceneDisplay, sceneName } from './names.js'
import { PARAMS, initialRequestOrder, paramByNumber } from './params.js'
import { getPresetDefinitions } from './presets.js'
import {
	MIDI_PORT,
	dbToValue,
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

// Hvor lenge en sendt verdi regnes som mulig «ekko» fra mikseren
const ECHO_WINDOW_MS = 1500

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
		this.fades = new Map() // param-id -> { timer, target }
		this.recentSent = new Map() // param-id -> [{ value, t }]
		this.memory = new Map() // param-id -> lagret 14-bit verdi
		this.ducked = new Map() // param-id -> nivå før dukking
		this.waiters = new Map() // param-id -> [resolve]
		this.pendingGets = new Map() // param-id -> tidspunkt for GET (svar er ikke manuell endring)

		this.rebuildDefinitions()
		this.setVariableValues(this.initialVariableValues())
		this.startConnection()
	}

	async configUpdated(config) {
		const old = this.config ?? {}
		this.config = config
		this.rebuildDefinitions()
		this.queueVars(this.nameVariableValues())
		this.queueFeedback('sceneActive')
		const reconnect = CONNECTION_KEYS.some((k) => old[k] !== config[k])
		if (reconnect || !this.conn) {
			this.stopConnection()
			this.startConnection()
		}
	}

	async destroy() {
		this.cancelAllFades()
		this.stopConnection()
		if (this.flushTimer) clearTimeout(this.flushTimer)
		this.flushTimer = null
		for (const list of this.waiters.values()) for (const r of list) r()
		this.waiters.clear()
	}

	getConfigFields() {
		return ConfigFields
	}

	rebuildDefinitions() {
		this.setVariableDefinitions(getVariableDefinitions(this))
		this.setActionDefinitions(getActionDefinitions(this))
		this.setFeedbackDefinitions(getFeedbackDefinitions(this))
		this.setPresetDefinitions(getPresetDefinitions(this))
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
		this.conn.on('disconnected', () => {
			this.stopRequests()
			this.cancelAllFades()
		})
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
			if (!this.conn?.isConnected) return
			if (i >= list.length) {
				this.log('info', 'Ferdig med å hente verdier fra CQ')
				return
			}
			const p = list[i++]
			this.pendingGets.set(p.id, Date.now())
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
		if (this.conn?.isConnected) {
			this.pendingGets.set(param.id, Date.now())
			this.conn.send(nrpnGet(param.msb, param.lsb))
		}
	}

	// Er dette svaret på en GET vi sendte nylig?
	takeGetReply(param) {
		const t = this.pendingGets.get(param.id)
		if (t === undefined) return false
		this.pendingGets.delete(param.id)
		return Date.now() - t < 3000
	}

	// Sørger for at vi kjenner verdien (spør mikseren og venter litt om nødvendig)
	async ensureValue(param, timeoutMs = 800) {
		if (this.values.has(param.id)) return this.values.get(param.id)
		if (!this.conn?.isConnected) return undefined
		const p = new Promise((resolve) => {
			const list = this.waiters.get(param.id) ?? []
			list.push(resolve)
			this.waiters.set(param.id, list)
			setTimeout(resolve, timeoutMs)
		})
		this.requestValue(param)
		await p
		return this.values.get(param.id)
	}

	// ---------- Innkommende ----------

	onMidi(ev) {
		if (ev.type === 'nrpn') {
			const param = paramByNumber(ev.msb, ev.lsb)
			if (!param) {
				this.log('debug', `Ukjent NRPN ${ev.msb.toString(16)} ${ev.lsb.toString(16)} = ${ev.vc} ${ev.vf}`)
				return
			}
			const value = param.kind === 'mute' ? ev.vf === 0x01 : ev.value
			const isReply = this.takeGetReply(param)
			if (param.kind !== 'mute' && this.isStaleEcho(param, value)) return
			// Under en fade eier fade-motoren verdien; et GET-svar er da utdatert
			if (isReply && this.fades.get(param.id)?.started) return
			// Bare en fade som faktisk har startet avbrytes (ikke mens vi venter på startverdien)
			if (param.kind !== 'mute' && this.fades.get(param.id)?.started && !this.isEcho(param, value)) {
				this.log('info', `Fade på ${this.paramTitle(param)} avbrutt: nivået ble endret på mikseren`)
				this.cancelFade(param)
			}
			this.storeValue(param, value, 'mixer')
		} else if (ev.type === 'program') {
			const scene = ev.program + 1
			this.log('info', `CQ meldte scenebytte: scene ${scene}`)
			this.setScene(scene)
		} else if (ev.type === 'other') {
			this.log('debug', `Ukjent MIDI fra CQ: ${toHex(ev.bytes)}`)
		}
	}

	rememberSent(param, value) {
		const now = Date.now()
		const list = (this.recentSent.get(param.id) ?? []).filter((e) => now - e.t < ECHO_WINDOW_MS)
		list.push({ value, t: now })
		this.recentSent.set(param.id, list)
	}

	isEcho(param, value) {
		const now = Date.now()
		return (this.recentSent.get(param.id) ?? []).some((e) => e.value === value && now - e.t < ECHO_WINDOW_MS)
	}

	// Et ekko av en eldre verdi vi selv sendte (ikke den siste) skal ikke overskrive status
	isStaleEcho(param, value) {
		const now = Date.now()
		const list = (this.recentSent.get(param.id) ?? []).filter((e) => now - e.t < ECHO_WINDOW_MS)
		if (list.length < 2) return false
		const last = list[list.length - 1].value
		return value !== last && list.some((e) => e.value === value)
	}

	// ---------- Status og variabler ----------

	getValue(param) {
		return param ? this.values.get(param.id) : undefined
	}

	getDb(param) {
		const v = this.getValue(param)
		return v === undefined ? undefined : valueToDb(v)
	}

	paramTitle(param) {
		if (!param) return '?'
		const name = displayName(this.config, param.label)
		return param.target ? `${name} → ${param.target.replace(/^to/, '')}` : name
	}

	// Lagrer en verdi og oppdaterer variabler/feedbacks.
	storeValue(param, value, _source) {
		const old = this.values.get(param.id)
		this.values.set(param.id, value)
		const waiters = this.waiters.get(param.id)
		if (waiters) {
			this.waiters.delete(param.id)
			for (const r of waiters) r()
		}
		if (old === value) return
		this.queueVars(this.variablesFor(param, value))
		if (param.kind === 'mute') this.queueFeedback('mute', 'muteMulti')
		else if (param.kind === 'level') this.queueFeedback('levelThreshold', 'levelInf', 'fxSendActive')
		else if (param.kind === 'pan') this.queueFeedback('panNotCenter')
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

	nameVariableValues() {
		const v = {}
		for (const c of CHANNELS) v[`name_${c.key}`] = displayName(this.config, c.key)
		for (let n = 1; n <= MAX_SCENES; n++) v[`scene_name_${n}`] = sceneDisplay(this.config, n)
		v.activeSceneName = sceneDisplay(this.config, this.currentScene)
		return v
	}

	initialVariableValues() {
		const v = {
			activeScene: '',
			connection_status: STATUS_TEXT.disconnected,
			connected: false,
			...this.nameVariableValues(),
		}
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

	// ---------- Mute ----------

	setMute(param, on) {
		if (!param) return
		if (!this.send(muteSet(param.msb, param.lsb, on))) return
		this.storeValue(param, !!on, 'module')
	}

	isMuted(param) {
		return !!this.values.get(param?.id)
	}

	toggleMute(param) {
		if (!param) return
		if (param.internal || this.values.has(param.id)) {
			// DCA/mute-grupper: mikseren kan ikke toggle, så egen status brukes
			this.setMute(param, !this.values.get(param.id))
		} else {
			// Ukjent status: la mikseren toggle, og spør etterpå
			if (this.send(nrpnInc(param.msb, param.lsb))) this.requestValue(param)
		}
	}

	// Flere samtidig. toggle: er noen åpne -> mute alle, ellers unmute alle
	muteMany(params, command) {
		const list = params.filter(Boolean)
		if (!list.length) return
		let on = command === 'mute'
		if (command === 'toggle') on = !list.every((p) => this.isMuted(p))
		for (const p of list) this.setMute(p, on)
	}

	// ---------- Nivå ----------

	// Sender nivå uten å røre pågående fade (brukes av fade-motoren)
	sendLevel(param, value) {
		const v = Math.max(0, Math.min(16383, Math.round(value)))
		if (!this.send(nrpnSetValue(param.msb, param.lsb, v))) return false
		this.rememberSent(param, v)
		this.storeValue(param, v, 'module')
		return true
	}

	setLevelValue(param, value) {
		if (!param) return
		this.cancelFade(param)
		this.sendLevel(param, value)
	}

	setLevelDb(param, db) {
		this.setLevelValue(param, dbToValue(db))
	}

	stepRelative(param, up, steps = 1) {
		if (!param) return
		this.cancelFade(param)
		const n = Math.max(1, Math.min(40, Math.round(steps)))
		for (let i = 0; i < n; i++) {
			if (!this.send(up ? nrpnInc(param.msb, param.lsb) : nrpnDec(param.msb, param.lsb))) return
		}
		this.requestValue(param)
	}

	// Fade fra nåværende nivå til mål (14-bit verdi) over gitt tid.
	// Jevne steg i fader-posisjon, som når man drar en fysisk fader.
	async fadeTo(param, targetValue, seconds) {
		if (!param) return
		this.cancelFade(param)
		const target = Math.max(0, Math.min(16383, Math.round(targetValue)))
		const ms = Math.max(0, Number(seconds) || 0) * 1000
		if (ms < 1) {
			this.sendLevel(param, target)
			return
		}
		// Plassholder slik at en ny fade mens vi venter på startverdi avbryter denne
		const token = { timer: null, target, started: false }
		this.fades.set(param.id, token)
		const start = await this.ensureValue(param)
		if (this.fades.get(param.id) !== token) return // avbrutt mens vi ventet
		if (start === undefined) {
			this.fades.delete(param.id)
			this.log('warn', `Kan ikke fade ${this.paramTitle(param)}: kjenner ikke nåværende nivå (ikke tilkoblet?)`)
			return
		}
		const stepMs = Math.max(20, Math.min(200, Number(this.config.fadeStepMs) || 50))
		const steps = Math.max(1, Math.round(ms / stepMs))
		let i = 0
		token.started = true
		this.queueFeedback('fadeActive')
		const tick = () => {
			if (this.fades.get(param.id) !== token) return
			i++
			const v = i >= steps ? target : start + ((target - start) * i) / steps
			if (!this.sendLevel(param, v) || i >= steps) {
				this.fades.delete(param.id)
				this.queueFeedback('fadeActive')
				return
			}
			token.timer = setTimeout(tick, stepMs)
		}
		tick()
	}

	fadeToDb(param, db, seconds) {
		return this.fadeTo(param, dbToValue(db), seconds)
	}

	isFading(param) {
		return !!param && this.fades.has(param.id)
	}

	cancelFade(param) {
		const f = param && this.fades.get(param.id)
		if (!f) return
		if (f.timer) clearTimeout(f.timer)
		this.fades.delete(param.id)
		this.queueFeedback('fadeActive')
	}

	cancelAllFades() {
		for (const f of this.fades.values()) if (f.timer) clearTimeout(f.timer)
		this.fades.clear()
	}

	// ---------- Minne og dukking ----------

	async storeLevel(param) {
		if (!param) return
		const v = await this.ensureValue(param)
		if (v === undefined) {
			this.log('warn', `Kan ikke lagre nivå for ${this.paramTitle(param)}: ukjent nivå`)
			return
		}
		this.memory.set(param.id, v)
		this.log('info', `Lagret nivå for ${this.paramTitle(param)}: ${formatDb(valueToDb(v))} dB`)
		this.queueFeedback('levelStored')
	}

	recallLevel(param, seconds) {
		if (!param) return
		if (!this.memory.has(param.id)) {
			this.log('warn', `Ingen lagret nivå for ${this.paramTitle(param)}`)
			return
		}
		return this.fadeTo(param, this.memory.get(param.id), seconds)
	}

	async duckToggle(param, duckDb, seconds) {
		if (!param) return
		if (this.ducked.has(param.id)) {
			const restore = this.ducked.get(param.id)
			this.ducked.delete(param.id)
			this.queueFeedback('ducked')
			return this.fadeTo(param, restore, seconds)
		}
		// Hvis en fade allerede pågår, er målet det «ekte» nivået å gå tilbake til
		const running = this.fades.get(param.id)
		const current = running ? running.target : await this.ensureValue(param)
		if (current === undefined) {
			this.log('warn', `Kan ikke dukke ${this.paramTitle(param)}: ukjent nivå`)
			return
		}
		this.ducked.set(param.id, current)
		this.queueFeedback('ducked')
		return this.fadeToDb(param, duckDb, seconds)
	}

	isDucked(param) {
		return !!param && this.ducked.has(param.id)
	}

	// ---------- Scener og softkeys ----------

	setScene(scene) {
		this.currentScene = scene
		this.queueVars({ activeScene: scene ?? '', activeSceneName: sceneDisplay(this.config, scene) })
		this.queueFeedback('sceneActive')
	}

	recallScene(scene) {
		const n = Math.round(Number(scene))
		if (!(n >= 1 && n <= 128)) return
		if (this.send(sceneRecall(n))) {
			this.log('info', `Henter scene ${n}${sceneName(this.config, n) ? ` (${sceneName(this.config, n)})` : ''}`)
			this.setScene(n)
		}
	}

	// Neste/forrige scene. onlyNamed: hopp over scener uten navn.
	stepScene(direction, { min = 1, max = MAX_SCENES, wrap = true, onlyNamed = false } = {}) {
		let lo = Math.max(1, Math.min(128, Math.round(min)))
		let hi = Math.max(1, Math.min(128, Math.round(max)))
		if (lo > hi) [lo, hi] = [hi, lo]
		let candidates = []
		for (let n = lo; n <= hi; n++) candidates.push(n)
		const named = new Set(namedScenes(this.config))
		if (onlyNamed && named.size > 0) {
			candidates = candidates.filter((n) => named.has(n))
		}
		if (!candidates.length) {
			this.log('warn', 'Ingen scener å bytte til (sjekk område / scenenavn)')
			return
		}
		const cur = this.currentScene
		let next
		if (cur === null || cur === undefined) {
			next = direction > 0 ? candidates[0] : candidates[candidates.length - 1]
		} else if (direction > 0) {
			next = candidates.find((n) => n > cur)
			if (next === undefined) next = wrap ? candidates[0] : undefined
		} else {
			next = [...candidates].reverse().find((n) => n < cur)
			if (next === undefined) next = wrap ? candidates[candidates.length - 1] : undefined
		}
		if (next === undefined) return
		this.recallScene(next)
	}

	softKey(note, press) {
		this.send(softKey(note, press))
	}

	// Tekst fra et felt som kan inneholde variabler
	// context: andre argument til action-callback (anbefalt måte i Companion)
	async parseText(text, context) {
		const s = String(text ?? '')
		if (!s.includes('$(')) return s
		try {
			if (context?.parseVariablesInString) return await context.parseVariablesInString(s)
			return await this.parseVariablesInString(s)
		} catch {
			return s
		}
	}
}
