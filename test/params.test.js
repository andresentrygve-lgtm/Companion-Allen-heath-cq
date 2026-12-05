import assert from 'node:assert/strict'
import { test } from 'node:test'

import { PARAMS, initialRequestOrder, masterParam, muteParam, panParam, paramByNumber, sendParam } from '../params.js'

test('katalogen har forventet antall parametere', () => {
	assert.equal(PARAMS.filter((p) => p.kind === 'mute').length, 39)
	assert.equal(PARAMS.filter((p) => p.kind === 'level' && p.target).length, 24 * 11 - 4)
	assert.equal(PARAMS.filter((p) => p.kind === 'level' && !p.target).length, 15)
	assert.equal(PARAMS.filter((p) => p.kind === 'pan').length, 24 * 4)
})

test('stikkprøver mot protokollen (side 16–18)', () => {
	const chk = (p, msb, lsb) => assert.deepEqual([p.msb, p.lsb], [msb, lsb], p.id)
	chk(muteParam('Ip1'), 0x00, 0x00)
	chk(muteParam('MainLR'), 0x00, 0x44)
	chk(muteParam('DCA4'), 0x02, 0x03)
	chk(muteParam('MGRP1'), 0x04, 0x00)
	chk(sendParam('Ip12', 'toOut2'), 0x41, 0x49)
	chk(sendParam('FX2', 'toOut1'), 0x46, 0x20)
	chk(sendParam('FX1', 'toFX2'), 0x4e, 0x05)
	chk(sendParam('ST2', 'toOut5'), 0x43, 0x00)
	chk(masterParam('Out5'), 0x4f, 0x05)
	chk(masterParam('FX2'), 0x4f, 0x0e)
	chk(masterParam('DCA1'), 0x4f, 0x20)
	chk(panParam('Ip3', 'toOut56'), 0x50, 0x60)
	chk(panParam('FX1', 'toOut12'), 0x56, 0x14)
	chk(panParam('ST2', 'toOut56'), 0x53, 0x00)
	chk(panParam('BT', 'toOut56'), 0x53, 0x30)
})

test('FX til seg selv finnes ikke (og peker ikke på mute Ip1)', () => {
	for (const n of [1, 2, 3, 4]) assert.equal(sendParam(`FX${n}`, `toFX${n}`), undefined)
	assert.equal(paramByNumber(0x00, 0x00).id, 'mute:Ip1')
})

test('DCA/mute-grupper er interne og blir ikke spurt om ved tilkobling', () => {
	assert.ok(muteParam('DCA1').internal)
	assert.ok(muteParam('MGRP3').internal)
	assert.ok(!muteParam('Ip1').internal)
	const order = initialRequestOrder()
	assert.ok(!order.some((p) => p.internal))
	assert.equal(order[0].kind, 'mute')
})
