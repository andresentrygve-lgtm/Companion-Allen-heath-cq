import { PARAMS, PAN_TARGETS, SEND_TARGETS } from './params.js'

const sendLabel = Object.fromEntries(SEND_TARGETS.map((t) => [t.id, t.label]))
const panLabel = Object.fromEntries(PAN_TARGETS.map((t) => [t.id, t.label]))

export function getVariableDefinitions(_self) {
	const defs = [
		{ variableId: 'activeScene', name: 'Aktiv scene (nummer)' },
		{ variableId: 'connection_status', name: 'Tilkoblingsstatus (tekst)' },
		{ variableId: 'connected', name: 'Tilkoblet (true/false)' },
	]
	for (const p of PARAMS) {
		if (p.kind === 'mute') {
			defs.push({ variableId: p.varId, name: `Mute: ${p.label}` })
		} else if (p.kind === 'level') {
			const what = p.target ? `${p.label} → ${sendLabel[p.target]}` : p.label
			defs.push({ variableId: p.varId, name: `Nivå dB: ${what}` })
			defs.push({ variableId: `${p.varId}_percent`, name: `Nivå 0–1: ${what}` })
		} else if (p.kind === 'pan') {
			defs.push({ variableId: p.varId, name: `Pan: ${p.label} → ${panLabel[p.target]}` })
		}
	}
	return defs
}
