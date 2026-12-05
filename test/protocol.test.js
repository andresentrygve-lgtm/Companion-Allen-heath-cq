import assert from 'node:assert/strict'
import { test } from 'node:test'

import { dbValues, panValues } from '../helpers.js'
import {
	MidiParser,
	dbToValue,
	formatDb,
	formatPan,
	muteSet,
	nrpnGet,
	nrpnSetValue,
	panPercentToValue,
	parseDb,
	sceneRecall,
	softKey,
	to14,
	toHex,
	valueToDb,
} from '../protocol.js'

const vcvf = (e) => to14(parseInt(e.VC, 16), parseInt(e.VF, 16))

test('alle dB-punkter i protokolltabellen går begge veier nøyaktig', () => {
	for (const e of dbValues) {
		const db = parseDb(e.label)
		assert.equal(dbToValue(db), vcvf(e), `dB ${e.label} -> verdi`)
		assert.equal(valueToDb(vcvf(e)), db, `verdi -> dB ${e.label}`)
	}
})

test('eksempler fra protokollen (side 9) gir riktige meldinger', () => {
	assert.equal(toHex(nrpnSetValue(0x40, 0x00, dbToValue(0))), 'B0 63 40 B0 62 00 B0 06 62 B0 26 00')
	assert.equal(toHex(nrpnSetValue(0x40, 0x00, dbToValue(-20))), 'B0 63 40 B0 62 00 B0 06 2E B0 26 40')
	assert.equal(toHex(nrpnSetValue(0x41, 0x49, dbToValue(-5))), 'B0 63 41 B0 62 49 B0 06 4E B0 26 40')
	assert.equal(toHex(nrpnSetValue(0x4f, 0x05, dbToValue(5))), 'B0 63 4F B0 62 05 B0 06 73 B0 26 40')
	assert.equal(toHex(nrpnSetValue(0x4f, 0x20, dbToValue(-40))), 'B0 63 4F B0 62 20 B0 06 0F B0 26 40')
	assert.equal(toHex(muteSet(0x00, 0x00, true)), 'B0 63 00 B0 62 00 B0 06 00 B0 26 01')
	assert.equal(toHex(muteSet(0x00, 0x44, false)), 'B0 63 00 B0 62 44 B0 06 00 B0 26 00')
	assert.equal(toHex(nrpnGet(0x4f, 0x0e)), 'B0 63 4F B0 62 0E B0 60 7F')
	assert.equal(toHex(sceneRecall(64)), 'B0 00 00 C0 3F')
	assert.equal(toHex(softKey(0x30, true)), '90 30 7F')
	assert.equal(toHex(softKey(0x30, false)), '80 30 00')
})

test('dB mellom tabellpunktene interpoleres og er monotone', () => {
	let last = -1
	for (let db = -89; db <= 10; db += 0.1) {
		const v = dbToValue(db)
		assert.ok(v >= last, `ikke monoton ved ${db}`)
		last = v
		assert.ok(Math.abs(valueToDb(v) - db) < 0.1, `rundtur ${db} -> ${valueToDb(v)}`)
	}
	const half = dbToValue(-12.5)
	assert.ok(half > dbToValue(-13) && half < dbToValue(-12))
})

test('-inf og grenser', () => {
	assert.equal(dbToValue(-Infinity), 0)
	assert.equal(dbToValue(-100), 0)
	assert.equal(valueToDb(0), -Infinity)
	assert.equal(dbToValue(20), dbToValue(10))
	assert.equal(formatDb(-Infinity), '-inf')
	assert.equal(formatDb(valueToDb(0)), '-inf')
	assert.equal(formatDb(-12.04), '-12.0')
	assert.equal(formatDb(3.25), '+3.3')
	assert.equal(formatDb(-0.01), '0.0')
	assert.equal(parseDb('-inf'), -Infinity)
	assert.equal(parseDb('-3,5 dB'), -3.5)
	assert.equal(parseDb('+6'), 6)
	assert.equal(parseDb('tull'), null)
})

test('pan-tabellen fra protokollen', () => {
	for (const e of panValues) {
		const label = e.label === 'CTR' ? 'CTR' : e.label
		assert.equal(formatPan(vcvf(e)), label)
	}
	assert.equal(panPercentToValue(0), 0x40 << 7)
	assert.equal(panPercentToValue(-100), 0)
	assert.equal(panPercentToValue(100), 16383)
})

test('parser: hele NRPN-meldinger', () => {
	const ev = []
	const p = new MidiParser((e) => ev.push(e))
	p.push([0xb0, 0x63, 0x40, 0xb0, 0x62, 0x00, 0xb0, 0x06, 0x62, 0xb0, 0x26, 0x00])
	p.push([0xb0, 0x63, 0x00, 0xb0, 0x62, 0x02, 0xb0, 0x06, 0x00, 0xb0, 0x26, 0x01])
	assert.equal(ev.length, 2)
	assert.deepEqual(ev[0], { type: 'nrpn', msb: 0x40, lsb: 0x00, vc: 0x62, vf: 0x00, value: 0x62 << 7 })
	assert.equal(ev[1].vf, 1)
})

test('parser: melding delt over flere TCP-pakker', () => {
	const ev = []
	const p = new MidiParser((e) => ev.push(e))
	const msg = [0xb0, 0x63, 0x4f, 0xb0, 0x62, 0x20, 0xb0, 0x06, 0x0f, 0xb0, 0x26, 0x40]
	for (const b of msg) p.push([b])
	assert.equal(ev.length, 1)
	assert.equal(ev[0].msb, 0x4f)
	assert.equal(ev[0].lsb, 0x20)
	assert.equal(valueToDb(ev[0].value), -40)
})

test('parser: running status og flere meldinger i én pakke', () => {
	const ev = []
	const p = new MidiParser((e) => ev.push(e))
	// B0 sendes bare én gang
	p.push([0xb0, 0x63, 0x50, 0x62, 0x00, 0x06, 0x40, 0x26, 0x00, 0x63, 0x50, 0x62, 0x01, 0x06, 0x7f, 0x26, 0x7f])
	assert.equal(ev.length, 2)
	assert.equal(formatPan(ev[0].value), 'CTR')
	assert.equal(formatPan(ev[1].value), 'R100%')
})

test('parser: scenebytte, noter og ukjent', () => {
	const ev = []
	const p = new MidiParser((e) => ev.push(e))
	p.push([0xb0, 0x00, 0x00, 0xc0, 0x06])
	p.push([0x90, 0x30, 0x7f, 0x90, 0x30, 0x00])
	p.push([0xb0, 0x07, 0x64])
	assert.deepEqual(ev[0], { type: 'program', program: 6, bank: 0 })
	assert.equal(ev[1].on, true)
	assert.equal(ev[2].on, false)
	assert.deepEqual(ev[3], { type: 'other', bytes: [0xb0, 0x07, 0x64] })
})

test('parser: søppel før gyldig melding hoppes over', () => {
	const ev = []
	const p = new MidiParser((e) => ev.push(e))
	p.push([0x12, 0x34, 0xb0, 0x63, 0x00, 0xb0, 0x62, 0x44, 0xb0, 0x06, 0x00, 0xb0, 0x26, 0x01])
	assert.equal(ev.length, 1)
	assert.equal(ev[0].lsb, 0x44)
})
