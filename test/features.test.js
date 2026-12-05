// Tester for steg B–F mot simulert mikser.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { masterParam, muteParam, panParam, sendParam } from '../params.js'
import { dbToValue, panPercentToValue, valueToDb } from '../protocol.js'
import { createFakeCq } from '../tools/fake-cq.js'
import { fb, makeInstance, run, wait } from './support.js'

let cq, inst, port
const baseConfig = () => ({
	host: '127.0.0.1',
	port,
	autoReconnect: true,
	reconnectDelay: 1,
	requestSpacing: 5,
	fadeStepMs: 20,
	name_Ip1: 'Kick',
	name_Ip2: 'Skarptromme',
	name_DCA1: 'Band',
	scene_1: 'Gudstjeneste',
	scene_3: 'Konsert',
	scene_7: 'Bryllup',
})
const mainLR = { bus: 'master', channel: 'Ip1', master: 'MainLR' }
const kickLR = { bus: 'toLR', channel: 'Ip1', master: 'MainLR' }
const sentLevels = (param) =>
	cq.received.filter((e) => e.type === 'nrpn' && e.msb === param.msb && e.lsb === param.lsb).map((e) => e.value)

before(async () => {
	cq = createFakeCq()
	cq.values.set(masterParam('MainLR').number, dbToValue(0))
	cq.values.set(sendParam('Ip1', 'toLR').number, dbToValue(-5))
	port = await cq.listen()
	inst = makeInstance()
	await inst.init(baseConfig())
	await wait(2600)
})
after(async () => {
	await inst.destroy()
	cq.close()
})

test('B: navn i variabler, dropdowns og variabelbeskrivelser', () => {
	assert.equal(inst.vars.name_Ip1, 'Kick')
	assert.equal(inst.vars.name_Ip5, 'Ip5')
	assert.equal(inst.vars.name_DCA1, 'Band')
	assert.equal(inst.vars.scene_name_3, 'Konsert')
	assert.equal(inst.vars.scene_name_4, 'Scene 4')
	const muteOpt = inst.actions.mute.options.find((o) => o.id === 'channel')
	assert.ok(muteOpt.choices.some((c) => c.id === 'Ip1' && c.label === 'Ip1 – Kick'))
	assert.ok(muteOpt.choices.some((c) => c.id === 'DCA1' && c.label === 'DCA1 – Band'))
	assert.ok(inst.varDefs.some((d) => d.variableId === 'volume_Ip1_toLR' && d.name.includes('Kick')))
	const sceneOpt = inst.actions.sceneNamed.options[0]
	assert.equal(sceneOpt.choices[2].label, '3: Konsert')
})

test('B: navneendring gir ikke ny tilkobling, IP-endring gjør', async () => {
	const conn = inst.conn
	await inst.configUpdated({ ...baseConfig(), name_Ip3: 'Overhead V' })
	await wait(60)
	assert.equal(inst.conn, conn)
	assert.equal(inst.vars.name_Ip3, 'Overhead V')
	assert.ok(inst.presets.ch_Ip3.name.includes('Overhead V'))
})

test('B: scenehenting setter aktivt scenenavn', async () => {
	await run(inst, 'scene', { scene: 3 })
	await wait(60)
	assert.equal(inst.vars.activeScene, 3)
	assert.equal(inst.vars.activeSceneName, 'Konsert')
})

test('D: fade går jevnt fra nåværende til mål og ender nøyaktig', async () => {
	const p = masterParam('MainLR')
	cq.received.length = 0
	const done = run(inst, 'fade', { ...mainLR, db: '-20', time: 0.5 })
	await wait(120)
	assert.equal(fb(inst, 'fadeActive', mainLR), true)
	await done
	await wait(600)
	const vals = sentLevels(p)
	assert.ok(vals.length >= 20 && vals.length <= 30, `antall steg ${vals.length}`)
	for (let i = 1; i < vals.length; i++) assert.ok(vals[i] <= vals[i - 1], 'fade skal gå én vei')
	assert.equal(vals.at(-1), dbToValue(-20))
	assert.equal(cq.values.get(p.number), dbToValue(-20))
	assert.equal(inst.vars.volume_MainLR, '-20.0')
	assert.equal(fb(inst, 'fadeActive', mainLR), false)
})

test('D: ny fade på samme parameter avbryter den gamle', async () => {
	const p = masterParam('MainLR')
	run(inst, 'fade', { ...mainLR, db: '-inf', time: 2 })
	await wait(200)
	await run(inst, 'fade', { ...mainLR, db: '-6', time: 0 })
	await wait(500)
	assert.equal(cq.values.get(p.number), dbToValue(-6))
	assert.equal(inst.fades.size, 0)
})

test('D: manuell endring på mikseren avbryter fade', async () => {
	const p = masterParam('MainLR')
	run(inst, 'fade', { ...mainLR, db: '-inf', time: 2 })
	await wait(200)
	cq.localChange(p, dbToValue(-3))
	await wait(300)
	assert.equal(inst.fades.size, 0)
	assert.equal(inst.vars.volume_MainLR, '-3.0')
	assert.ok(inst.logs.some(([, m]) => m.includes('avbrutt')))
})

test('D: manuell endring fra Companion avbryter fade', async () => {
	const p = masterParam('MainLR')
	run(inst, 'fade', { ...mainLR, db: '-inf', time: 2 })
	await wait(150)
	await run(inst, 'volumeAbsOutputs', { channel: 'MainLR', value: '0' })
	await wait(300)
	assert.equal(inst.fades.size, 0)
	assert.equal(cq.values.get(p.number), dbToValue(0))
})

test('D: fade fra -inf og til -inf, med variabel i mål-feltet', async () => {
	const p = sendParam('Ip2', 'toFX3')
	cq.values.set(p.number, 0)
	inst.values.delete(p.id) // ukjent: må spørre mikseren først
	await run(inst, 'fade', { bus: 'toFX3', channel: 'Ip2', master: 'MainLR', db: '$(test:volume_Out6)', time: 0.2 })
	await wait(400)
	assert.equal(cq.values.get(p.number), dbToValue(0)) // Out6 er 0.0 i simulatoren
	await run(inst, 'fade', { bus: 'toFX3', channel: 'Ip2', master: 'MainLR', db: '-inf', time: 0.2 })
	await wait(400)
	assert.equal(cq.values.get(p.number), 0)
	assert.equal(inst.vars.volume_Ip2_toFX3, '-inf')
})

test('D: ugyldig dB gir advarsel og sender ingenting', async () => {
	cq.received.length = 0
	await run(inst, 'fade', { ...mainLR, db: 'høyt', time: 0 })
	await wait(50)
	assert.equal(cq.received.length, 0)
	assert.ok(inst.logs.some(([l, m]) => l === 'warn' && m.includes('Ugyldig dB')))
})

test('D: lagre og gjenopprett nivå (med fade)', async () => {
	const p = sendParam('Ip1', 'toLR')
	await run(inst, 'levelStore', kickLR)
	assert.equal(fb(inst, 'levelStored', kickLR), true)
	const stored = inst.memory.get(p.id)
	await run(inst, 'fade', { ...kickLR, db: '-30', time: 0 })
	await wait(50)
	await run(inst, 'levelRecall', { ...kickLR, time: 0.3 })
	await wait(500)
	assert.equal(cq.values.get(p.number), stored)
	assert.equal(valueToDb(stored), -5)
})

test('D: dukk-toggle senker og går tilbake', async () => {
	const p = sendParam('Ip1', 'toLR')
	const before = cq.values.get(p.number)
	await run(inst, 'duck', { ...kickLR, db: '-20', time: 0.2 })
	await wait(350)
	assert.equal(cq.values.get(p.number), dbToValue(-20))
	assert.equal(fb(inst, 'ducked', kickLR), true)
	await run(inst, 'duck', { ...kickLR, db: '-20', time: 0.2 })
	await wait(350)
	assert.equal(cq.values.get(p.number), before)
	assert.equal(fb(inst, 'ducked', kickLR), false)
})

test('D: dukk midt i en dukk-fade går tilbake til riktig nivå', async () => {
	const p = sendParam('Ip1', 'toLR')
	const before = cq.values.get(p.number)
	run(inst, 'duck', { ...kickLR, db: '-40', time: 1 })
	await wait(200)
	await run(inst, 'duck', { ...kickLR, db: '-40', time: 0 })
	await wait(100)
	assert.equal(cq.values.get(p.number), before)
})

test('D: nivå i steg sender riktig antall 1 dB-steg', async () => {
	cq.received.length = 0
	await run(inst, 'levelStep', { ...kickLR, direction: 'decrement', step: 6 })
	await wait(60)
	const p = sendParam('Ip1', 'toLR')
	const dec = cq.received.filter((e) => e.type === 'nrpnDec' && e.msb === p.msb && e.lsb === p.lsb)
	assert.equal(dec.length, 6)
	assert.ok(
		cq.received.some((e) => e.type === 'nrpnInc' && e.data === 0x7f && e.lsb === p.lsb),
		'GET etterpå',
	)
})

test('D: mute flere samtidig, inkludert DCA, og toggle som gruppe', async () => {
	const ids = ['Ip5', 'Ip6', 'DCA2']
	await run(inst, 'muteMulti', { channels: ids, command: 'unmute' })
	await wait(50)
	await run(inst, 'mute', { channel: 'Ip5', command: 'mute' })
	await wait(50)
	assert.equal(fb(inst, 'muteMulti', { channels: ids, mode: 'any' }), true)
	assert.equal(fb(inst, 'muteMulti', { channels: ids, mode: 'all' }), false)
	await run(inst, 'muteMulti', { channels: ids, command: 'toggle' }) // noen åpne -> mute alle
	await wait(50)
	for (const l of ids) assert.equal(cq.values.get(muteParam(l).number), 1, l)
	assert.equal(fb(inst, 'muteMulti', { channels: ids, mode: 'all' }), true)
	await run(inst, 'muteMulti', { channels: ids, command: 'toggle' }) // alle mutet -> åpne alle
	await wait(50)
	for (const l of ids) assert.equal(cq.values.get(muteParam(l).number), 0, l)
})

test('D: mute-gruppe toggle via egen status', async () => {
	const p = muteParam('MGRP2')
	await run(inst, 'mute', { channel: 'MGRP2', command: 'toggle' })
	await wait(50)
	assert.equal(cq.values.get(p.number), 1)
	assert.equal(fb(inst, 'mute', { channel: 'MGRP2' }), true)
	await run(inst, 'mute', { channel: 'MGRP2', command: 'toggle' })
	await wait(50)
	assert.equal(cq.values.get(p.number), 0)
})

test('D: neste/forrige scene (bare navngitte, og alle)', async () => {
	await run(inst, 'scene', { scene: 1 })
	const step = (direction, extra = {}) =>
		run(inst, 'sceneStep', { direction, min: 1, max: 100, wrap: false, onlyNamed: true, ...extra })
	await step('next')
	assert.equal(inst.currentScene, 3)
	await step('next')
	assert.equal(inst.currentScene, 7)
	await step('next') // siste, ingen wrap
	assert.equal(inst.currentScene, 7)
	await step('next', { wrap: true })
	assert.equal(inst.currentScene, 1)
	await step('prev', { wrap: true })
	assert.equal(inst.currentScene, 7)
	await step('prev', { onlyNamed: false })
	assert.equal(inst.currentScene, 6)
	await wait(50)
	assert.equal(inst.vars.activeSceneName, 'Scene 6')
	assert.ok(cq.received.some((e) => e.type === 'program' && e.program === 5))
})

test('D: pan i prosent', async () => {
	await run(inst, 'panSet', { channel: 'Ip2', target: 'toLR', percent: -30 })
	await wait(50)
	assert.equal(cq.values.get(panParam('Ip2', 'toLR').number), panPercentToValue(-30))
	assert.equal(inst.vars.pan_Ip2_toLR, 'L30%')
})

test('C: nivå-, -inf-, FX-send- og pan-feedbacks', async () => {
	await run(inst, 'fade', { ...kickLR, db: '-10', time: 0 })
	await run(inst, 'fade', { bus: 'toFX1', channel: 'Ip1', master: 'MainLR', db: '-15', time: 0 })
	await run(inst, 'fade', { bus: 'toFX2', channel: 'Ip1', master: 'MainLR', db: '-inf', time: 0 })
	await wait(50)
	assert.equal(fb(inst, 'levelThreshold', { ...kickLR, compare: 'above', db: -12 }), true)
	assert.equal(fb(inst, 'levelThreshold', { ...kickLR, compare: 'above', db: -10 }), true)
	assert.equal(fb(inst, 'levelThreshold', { ...kickLR, compare: 'below', db: -10 }), false)
	assert.equal(fb(inst, 'levelThreshold', { ...kickLR, compare: 'below', db: -6 }), true)
	assert.equal(fb(inst, 'levelInf', { bus: 'toFX2', channel: 'Ip1', master: 'MainLR' }), true)
	assert.equal(fb(inst, 'levelInf', kickLR), false)
	assert.equal(fb(inst, 'fxSendActive', { channel: 'Ip1', fx: 'toFX1' }), true)
	assert.equal(fb(inst, 'fxSendActive', { channel: 'Ip1', fx: 'toFX2' }), false)
	assert.equal(fb(inst, 'panNotCenter', { channel: 'Ip2', target: 'toLR', side: 'any' }), true)
	assert.equal(fb(inst, 'panNotCenter', { channel: 'Ip2', target: 'toLR', side: 'right' }), false)
	assert.equal(fb(inst, 'panNotCenter', { channel: 'Ip1', target: 'toLR', side: 'any' }), false)
	assert.equal(fb(inst, 'connectionState', { state: 'connected' }), true)
})

test('Ekko: gammel verdi som kommer tilbake overskriver ikke ny', async () => {
	const p = masterParam('Out3')
	await run(inst, 'fade', { bus: 'master', channel: 'Ip1', master: 'Out3', db: '-10', time: 0 })
	await run(inst, 'fade', { bus: 'master', channel: 'Ip1', master: 'Out3', db: '-5', time: 0 })
	cq.localChange(p, dbToValue(-10)) // forsinket ekko av første verdi
	await wait(80)
	assert.equal(inst.vars.volume_Out3, '-5.0')
})

test('F: mikser forsvinner og kommer tilbake: verdier hentes på nytt', async () => {
	cq.disconnectClient()
	await wait(100)
	assert.equal(inst.vars.connection_status, 'Frakoblet')
	cq.values.set(masterParam('Out1').number, dbToValue(-7))
	await wait(1300 + 2600)
	assert.equal(inst.vars.connected, true)
	assert.equal(inst.vars.volume_Out1, '-7.0')
	// DCA-status fra modulen er beholdt gjennom ny tilkobling
	await run(inst, 'mute', { channel: 'DCA3', command: 'mute' })
	assert.equal(fb(inst, 'mute', { channel: 'DCA3' }), true)
})

test('GET-svar som kommer midt i en fade avbryter den ikke', async () => {
	const p = masterParam('Out2')
	run(inst, 'fade', { bus: 'master', channel: 'Ip1', master: 'Out2', db: '-30', time: 0.6 })
	await wait(150)
	inst.requestValue(p) // som under henting ved tilkobling
	await wait(100)
	assert.equal(inst.fades.size, 1)
	await wait(600)
	assert.equal(cq.values.get(p.number), dbToValue(-30))
})
