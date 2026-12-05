import { CHANNELS, MAX_SCENES, displayName } from './names.js'
import { PAN_TARGETS, PARAMS, SEND_TARGETS } from './params.js'

const sendLabel = Object.fromEntries(SEND_TARGETS.map((t) => [t.id, t.label]))
const panLabel = Object.fromEntries(PAN_TARGETS.map((t) => [t.id, t.label]))

export function getVariableDefinitions(self) {
	const cfg = self.config
	const nm = (label) => {
		const n = displayName(cfg, label)
		return n === label ? label : `${label} ${n}`
	}
	const defs = [
		{ variableId: 'activeScene', name: 'Aktiv scene (nummer)' },
		{ variableId: 'activeSceneName', name: 'Aktiv scene (navn)' },
		{ variableId: 'connection_status', name: 'Tilkoblingsstatus (tekst)' },
		{ variableId: 'connected', name: 'Tilkoblet (true/false)' },
	]
	for (const c of CHANNELS) defs.push({ variableId: `name_${c.key}`, name: `Navn: ${c.key}` })
	for (let n = 1; n <= MAX_SCENES; n++) defs.push({ variableId: `scene_name_${n}`, name: `Scenenavn ${n}` })
	for (const p of PARAMS) {
		if (p.kind === 'mute') {
			defs.push({ variableId: p.varId, name: `Mute: ${nm(p.label)}` })
		} else if (p.kind === 'level') {
			const what = p.target ? `${nm(p.label)} → ${sendLabel[p.target]}` : nm(p.label)
			defs.push({ variableId: p.varId, name: `Nivå dB: ${what}` })
			defs.push({ variableId: `${p.varId}_percent`, name: `Nivå 0–1: ${what}` })
		} else if (p.kind === 'pan') {
			defs.push({ variableId: p.varId, name: `Pan: ${nm(p.label)} → ${panLabel[p.target]}` })
		}
	}
	return defs
}
