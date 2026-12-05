// Katalog over alle parametere modulen kjenner, bygget fra tabellene i helpers.js
// (som er kontrollert mot CQ MIDI Protocol V1.2 issue 4, side 16–18).

import { levelMatrixInputs, levelMatrixOutputs, muteParameters, panMatrix } from './helpers.js'

export const SEND_TARGETS = [
	{ id: 'toLR', label: 'Main LR' },
	{ id: 'toOut1', label: 'Out1 (eller 1/2)' },
	{ id: 'toOut2', label: 'Out2' },
	{ id: 'toOut3', label: 'Out3 (eller 3/4)' },
	{ id: 'toOut4', label: 'Out4' },
	{ id: 'toOut5', label: 'Out5 (eller 5/6)' },
	{ id: 'toOut6', label: 'Out6' },
	{ id: 'toFX1', label: 'FX1' },
	{ id: 'toFX2', label: 'FX2' },
	{ id: 'toFX3', label: 'FX3' },
	{ id: 'toFX4', label: 'FX4' },
]

export const PAN_TARGETS = [
	{ id: 'toLR', label: 'Main LR' },
	{ id: 'toOut12', label: 'Out1/2' },
	{ id: 'toOut34', label: 'Out3/4' },
	{ id: 'toOut56', label: 'Out5/6' },
]

export const SEND_SOURCES = levelMatrixInputs.map((p) => p.label) // Ip1..Ip16, ST1, ST2, USB, BT, FX1..FX4
export const PAN_SOURCES = panMatrix.map((p) => p.label)
export const MASTER_LABELS = levelMatrixOutputs.map((p) => p.label) // MainLR, Out1..6, FX1..4 (inn), DCA1..4
export const MUTE_LABELS = muteParameters.map((p) => p.label)

function muteGroup(label) {
	if (label.startsWith('DCA')) return 'dca'
	if (label.startsWith('MGRP')) return 'mgrp'
	if (label.startsWith('FX')) return 'fx'
	if (label === 'MainLR' || label.startsWith('Out')) return 'output'
	return 'input'
}

const h = (s) => parseInt(s, 16)

export const PARAMS = []
const byNumber = new Map()
const byId = new Map()

function add(p) {
	p.number = (p.msb << 7) | p.lsb
	if (byNumber.has(p.number)) throw new Error(`Dobbelt parameternummer ${p.id}`)
	byNumber.set(p.number, p)
	byId.set(p.id, p)
	PARAMS.push(p)
}

for (const m of muteParameters) {
	const group = muteGroup(m.label)
	add({
		id: `mute:${m.label}`,
		kind: 'mute',
		label: m.label,
		group,
		// DCA og mute-grupper: mikseren svarer feil på GET og toggle,
		// så modulen holder egen status for disse.
		internal: group === 'dca' || group === 'mgrp',
		msb: h(m.msb),
		lsb: h(m.lsb),
		varId: `mute_${m.label}`,
	})
}

for (const src of levelMatrixInputs) {
	for (const t of SEND_TARGETS) {
		const addr = src[t.id]
		if (!addr) continue // f.eks. FX1 -> FX1 finnes ikke
		add({
			id: `lvl:${src.label}:${t.id}`,
			kind: 'level',
			label: src.label,
			target: t.id,
			msb: h(addr.msb),
			lsb: h(addr.lsb),
			varId: `volume_${src.label}_${t.id}`,
		})
	}
}

for (const o of levelMatrixOutputs) {
	add({
		id: `lvl:${o.label}`,
		kind: 'level',
		label: o.label,
		target: null,
		msb: h(o.msb),
		lsb: h(o.lsb),
		varId: `volume_${o.label}`,
	})
}

for (const src of panMatrix) {
	for (const t of PAN_TARGETS) {
		const addr = src[t.id]
		add({
			id: `pan:${src.label}:${t.id}`,
			kind: 'pan',
			label: src.label,
			target: t.id,
			msb: h(addr.msb),
			lsb: h(addr.lsb),
			varId: `pan_${src.label}_${t.id}`,
		})
	}
}

export function paramByNumber(msb, lsb) {
	return byNumber.get((msb << 7) | lsb)
}
export function paramById(id) {
	return byId.get(id)
}
export function muteParam(label) {
	return byId.get(`mute:${label}`)
}
export function sendParam(source, target) {
	return byId.get(`lvl:${source}:${target}`)
}
export function masterParam(label) {
	return byId.get(`lvl:${label}`)
}
export function panParam(source, target) {
	return byId.get(`pan:${source}:${target}`)
}

// Rekkefølge for GET ved tilkobling: det viktigste først.
export function initialRequestOrder() {
	const mutes = PARAMS.filter((p) => p.kind === 'mute' && !p.internal)
	const masters = PARAMS.filter((p) => p.kind === 'level' && p.target === null)
	const toLR = PARAMS.filter((p) => p.kind === 'level' && p.target === 'toLR')
	const sends = PARAMS.filter((p) => p.kind === 'level' && p.target && p.target !== 'toLR')
	const pans = PARAMS.filter((p) => p.kind === 'pan')
	return [...mutes, ...masters, ...toLR, ...sends, ...pans]
}
