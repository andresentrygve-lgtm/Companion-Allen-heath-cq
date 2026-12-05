import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { CqExtendedInstance } from '../instance.js'
import { masterParam, muteParam, sendParam } from '../params.js'
import { dbToValue } from '../protocol.js'
import { createFakeCq } from '../tools/fake-cq.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// Lager en instans uten Companion: stubber metodene fra InstanceBase
export function makeInstance() {
	const inst = Object.create(CqExtendedInstance.prototype)
	inst.vars = {}
	inst.logs = []
	inst.checked = []
	inst.log = (level, msg) => inst.logs.push([level, msg])
	inst.updateStatus = (s, m) => (inst.status = [s, m])
	inst.setVariableDefinitions = (d) => (inst.varDefs = d)
	inst.setVariableValues = (v) => Object.assign(inst.vars, v)
	inst.setActionDefinitions = (a) => (inst.actions = a)
	inst.setFeedbackDefinitions = (f) => (inst.feedbacks = f)
	inst.setPresetDefinitions = (p) => (inst.presets = p)
	inst.checkFeedbacks = (...ids) => inst.checked.push(...ids)
	return inst
}

const run = (inst, id, options) => inst.actions[id].callback({ options })
const fb = (inst, id, options) => inst.feedbacks[id].callback({ options })

let cq, inst
before(async () => {
	cq = createFakeCq()
	cq.values.set(sendParam('Ip1', 'toLR').number, dbToValue(-12.5))
	cq.values.set(masterParam('DCA2').number, 0)
	cq.values.set(muteParam('Ip3').number, 1)
	const port = await cq.listen()
	inst = makeInstance()
	await inst.init({ host: '127.0.0.1', port, autoReconnect: true, reconnectDelay: 1, requestSpacing: 5 })
	await wait(2600) // 402 forespørsler à 5 ms
})
after(async () => {
	await inst.destroy()
	cq.close()
})

test('variabler fylles ved tilkobling', () => {
	assert.equal(inst.vars.connected, true)
	assert.equal(inst.vars.connection_status, 'Tilkoblet')
	assert.equal(inst.vars.volume_Ip1_toLR, '-12.5')
	assert.equal(inst.vars.volume_Ip2_toLR, '0.0')
	assert.equal(inst.vars.volume_DCA2, '-inf')
	assert.equal(inst.vars.mute_Ip3, true)
	assert.equal(inst.vars.mute_Ip4, false)
	assert.equal(inst.vars.pan_Ip1_toLR, 'CTR')
	assert.ok(inst.logs.some(([, m]) => m.includes('Ferdig med å hente')))
})

test('endring på mikseren oppdaterer variabler', async () => {
	cq.localChange(sendParam('Ip2', 'toFX1'), dbToValue(-20))
	cq.localChange(muteParam('MainLR'), 1)
	await wait(100)
	assert.equal(inst.vars.volume_Ip2_toFX1, '-20.0')
	assert.equal(inst.vars.mute_MainLR, true)
	assert.equal(fb(inst, 'mute', { channel: 'MainLR' }), true)
})

test('DCA-toggle bruker egen status og sender eksplisitt på/av', async () => {
	const dca = muteParam('DCA1')
	await run(inst, 'mute', { channel: 'DCA1', command: 'toggle' })
	await wait(80)
	assert.equal(cq.values.get(dca.number), 1)
	assert.equal(fb(inst, 'mute', { channel: 'DCA1' }), true)
	await run(inst, 'mute', { channel: 'DCA1', command: 'toggle' })
	await wait(80)
	assert.equal(cq.values.get(dca.number), 0)
	assert.equal(fb(inst, 'mute', { channel: 'DCA1' }), false)
})

test('gamle actions virker med samme ID og valg', async () => {
	await run(inst, 'volumeAbsInputs', { channel: 'Ip5', target: 'toOut3', value: '-10' })
	await run(inst, 'volumeAbsOutputs', { channel: 'Out2', value: '+3' })
	await run(inst, 'panBalanceAbs', { channel: 'Ip1', target: 'toLR', value: 'L30%' })
	await run(inst, 'mute', { channel: 'Ip7', command: 'mute' })
	await run(inst, 'scene', { scene: 7 })
	await run(inst, 'softkey', { target: '31', action: 'press' })
	await wait(100)
	assert.equal(cq.values.get(sendParam('Ip5', 'toOut3').number), dbToValue(-10))
	assert.equal(cq.values.get(masterParam('Out2').number), dbToValue(3))
	assert.equal(cq.values.get(muteParam('Ip7').number), 1)
	assert.equal(inst.vars.activeScene, 7)
	assert.equal(fb(inst, 'sceneActive', { scene: 7 }), true)
	assert.ok(cq.received.some((e) => e.type === 'program' && e.program === 6))
	assert.ok(cq.received.some((e) => e.type === 'note' && e.on && e.note === 0x31))
	assert.equal(inst.vars.pan_Ip1_toLR, 'L30%')
})

test('relativ endring: mikseren svarer og variabel oppdateres', async () => {
	await run(inst, 'volumeRelOutputs', { channel: 'Out4', direction: 'increment' })
	await wait(100)
	// den falske mikseren endrer ikke nivå ved inkrement, men svarer på GET
	assert.equal(inst.vars.volume_Out4, '0.0')
})

test('Program Change fra mikseren oppdaterer aktiv scene', async () => {
	cq.sendRaw([0xb0, 0x00, 0x00, 0xc0, 0x0b])
	await wait(80)
	assert.equal(inst.vars.activeScene, 12)
})

test('mister forbindelsen og kobler til igjen', async () => {
	cq.disconnectClient()
	await wait(150)
	assert.equal(inst.vars.connected, false)
	assert.equal(fb(inst, 'connectionState', { state: 'notConnected' }), true)
	await wait(1500)
	assert.equal(inst.vars.connected, true)
})
