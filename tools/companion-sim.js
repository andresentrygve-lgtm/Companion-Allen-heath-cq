#!/usr/bin/env node
// Starter den BYGDE modulen (pkg/main.js) slik Companion gjør det (egen prosess +
// IPC), mot en simulert CQ. Brukes for å sjekke at pakken faktisk virker før den
// installeres. Kjør etter `yarn build`:   node tools/companion-sim.js

import { fork } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import ejson from 'ejson'

import { masterParam, muteParam } from '../params.js'
import { dbToValue } from '../protocol.js'
import { createFakeCq } from './fake-cq.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
const check = (ok, text) => {
	console.log(`${ok ? 'OK  ' : 'FEIL'}  ${text}`)
	if (!ok) failures++
}

const cq = createFakeCq()
cq.values.set(masterParam('MainLR').number, dbToValue(-4))
const port = await cq.listen()

const child = fork(path.join(root, 'pkg/main.js'), [], {
	env: {
		...process.env,
		MODULE_MANIFEST: path.join(root, 'pkg/companion/manifest.json'),
		CONNECTION_ID: 'test-connection',
		VERIFICATION_TOKEN: 'abc',
	},
	stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
})
let stderr = ''
child.stderr.on('data', (d) => (stderr += d))
child.stdout.on('data', () => {})

const state = {
	vars: {},
	varDefs: [],
	actions: {},
	feedbacks: {},
	presets: [],
	status: [],
	logs: [],
	savedConfig: null,
}
const pending = new Map()
let cbId = 0

function call(name, payload) {
	const callbackId = ++cbId
	child.send({ direction: 'call', name, payload: ejson.stringify(payload), callbackId })
	return new Promise((resolve, reject) => pending.set(callbackId, { resolve, reject }))
}

child.on('message', (msg) => {
	if (msg.direction === 'response') {
		const p = pending.get(msg.callbackId)
		pending.delete(msg.callbackId)
		const data = msg.payload ? ejson.parse(msg.payload) : undefined
		if (p) (msg.success ? p.resolve : p.reject)(data)
		return
	}
	const data = msg.payload ? ejson.parse(msg.payload) : undefined
	let result
	switch (msg.name) {
		case 'register':
			result = { ok: true }
			break
		case 'setVariableDefinitions':
			state.varDefs = data.variables
			for (const [k, v] of Object.entries(data.newValues ?? {})) state.vars[k] = v
			break
		case 'setVariableValues':
			for (const { id, value } of data.newValues) state.vars[id] = value
			break
		case 'setActionDefinitions':
			state.actions = Object.fromEntries(data.actions.map((a) => [a.id, a]))
			break
		case 'setFeedbackDefinitions':
			state.feedbacks = Object.fromEntries(data.feedbacks.map((f) => [f.id, f]))
			break
		case 'setPresetDefinitions':
			state.presets = data.presets
			break
		case 'set-status':
			state.status.push(data)
			break
		case 'log-message':
			state.logs.push(data)
			break
		case 'saveConfig':
			state.savedConfig = data.config
			break
		case 'parseVariablesInString':
			result = { text: data.text.replace(/\$\(([^:)]+):([^)]+)\)/g, (_, _l, id) => String(state.vars[id] ?? '')) }
			break
		default:
			result = {}
	}
	if (msg.callbackId)
		child.send({ direction: 'response', callbackId: msg.callbackId, success: true, payload: ejson.stringify(result) })
})

const config = {
	host: '127.0.0.1',
	port,
	autoReconnect: true,
	reconnectDelay: 1,
	requestSpacing: 5,
	fadeStepMs: 20,
	name_Ip1: 'Kick',
	scene_2: 'Konsert',
}

try {
	await wait(500)
	const fields = await call('getConfigFields', {})
	check(Array.isArray(fields.fields) && fields.fields.length > 100, `konfigurasjonsfelter: ${fields.fields?.length}`)

	const res = await call('init', {
		label: 'cq',
		isFirstInit: false,
		config,
		lastUpgradeIndex: -1,
		actions: {},
		feedbacks: {},
	})
	check(res && res.newUpgradeIndex === -1, 'init fullført')
	await wait(3000)

	check(Object.keys(state.actions).length === 19, `actions: ${Object.keys(state.actions).length}`)
	check(Object.keys(state.feedbacks).length === 11, `feedbacks: ${Object.keys(state.feedbacks).length}`)
	check(state.presets.length > 100, `presets: ${state.presets.length}`)
	check(state.varDefs.length > 800, `variabler: ${state.varDefs.length}`)
	check(
		state.status.some((s) => s.status === 'ok'),
		'status OK (grønn)',
	)
	check(state.vars.connection_status === 'Tilkoblet', `connection_status = ${state.vars.connection_status}`)
	check(state.vars.volume_MainLR === '-4.0', `volume_MainLR = ${state.vars.volume_MainLR}`)
	check(state.vars.name_Ip1 === 'Kick', `name_Ip1 = ${state.vars.name_Ip1}`)

	const exec = (actionId, options) =>
		call('executeAction', {
			action: { id: `a${++cbId}`, controlId: 'bank:1', actionId, options },
			surfaceId: undefined,
		})

	await exec('mute', { channel: 'DCA1', command: 'toggle' })
	await exec('fade', { bus: 'master', channel: 'Ip1', master: 'MainLR', db: '$(cq:volume_Out1)', time: 0.3 })
	await exec('sceneNamed', { scene: 2 })
	await wait(600)
	check(cq.values.get(muteParam('DCA1').number) === 1, 'DCA1 toggle -> mute på')
	check(cq.values.get(masterParam('MainLR').number) === dbToValue(0), 'fade til variabel-verdi (0 dB)')
	check(state.vars.activeSceneName === 'Konsert', `aktiv scene: ${state.vars.activeSceneName}`)

	await call('updateConfigAndLabel', { config: { ...config, name_Ip2: 'Skarptromme' }, label: 'cq' })
	await wait(200)
	check(state.vars.name_Ip2 === 'Skarptromme', 'navneendring tatt i bruk')

	const errors = state.logs.filter((l) => l.level === 'error')
	check(errors.length === 0, `ingen feil i loggen (${errors.map((e) => e.message).join('; ')})`)
	await call('destroy', {})
} catch (e) {
	check(false, `unntak: ${e?.message ?? e}`)
}
child.kill()
cq.close()
if (stderr.trim()) console.log('stderr:\n' + stderr)
console.log(failures ? `\n${failures} FEIL` : '\nAlt OK')
process.exit(failures ? 1 : 0)
