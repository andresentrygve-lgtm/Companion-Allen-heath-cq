import { combineRgb } from '@companion-module/base'

import { MAX_SCENES } from './names.js'
import { muteParam, sendParam } from './params.js'
import { PAN_CENTER, valueToPanPercent } from './protocol.js'
import { labelChoices, levelPickerOptions, muteChoices, panPickerOptions, resolveLevel, resolvePan } from './ui.js'
import { SEND_SOURCES } from './params.js'

const RED = combineRgb(200, 0, 0)
const GREEN = combineRgb(0, 150, 0)
const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)

export function getFeedbackDefinitions(self) {
	const cfg = self.config
	return {
		// ---------- Opprinnelige ----------
		mute: {
			type: 'boolean',
			name: 'Mute',
			description:
				'Sann når valgt kanal/utgang/FX/DCA/mute-gruppe er mutet (DCA og mute-grupper fra modulens egen status)',
			defaultStyle: { bgcolor: RED, color: WHITE },
			options: [{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: muteChoices(cfg) }],
			callback: (feedback) => self.isMuted(muteParam(feedback.options.channel)),
		},
		sceneActive: {
			type: 'boolean',
			name: 'Scene active',
			description: 'Sann når valgt scene er den sist hentede',
			defaultStyle: { bgcolor: GREEN, color: WHITE },
			options: [{ type: 'number', id: 'scene', label: 'Scene', min: 1, max: MAX_SCENES, default: 1 }],
			callback: (feedback) => self.currentScene == feedback.options.scene,
		},

		// ---------- Nye ----------
		muteMulti: {
			type: 'boolean',
			name: 'Mute: flere kanaler',
			description: 'Sann når alle (eller minst én) av de valgte er mutet',
			defaultStyle: { bgcolor: RED, color: WHITE },
			options: [
				{ type: 'multidropdown', id: 'channels', label: 'Kanaler', default: ['Ip1', 'Ip2'], choices: muteChoices(cfg) },
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Sann når',
					default: 'all',
					choices: [
						{ id: 'all', label: 'alle er mutet' },
						{ id: 'any', label: 'minst én er mutet' },
					],
				},
			],
			callback: (feedback) => {
				const list = (Array.isArray(feedback.options.channels) ? feedback.options.channels : [])
					.map(muteParam)
					.filter(Boolean)
				if (!list.length) return false
				return feedback.options.mode === 'any' ? list.some((p) => self.isMuted(p)) : list.every((p) => self.isMuted(p))
			},
		},
		levelThreshold: {
			type: 'boolean',
			name: 'Nivå: over/under terskel',
			description: 'Sann når nivået er over (eller under) valgt dB',
			defaultStyle: { bgcolor: combineRgb(255, 140, 0), color: BLACK },
			options: [
				...levelPickerOptions(cfg),
				{
					type: 'dropdown',
					id: 'compare',
					label: 'Sammenligning',
					default: 'above',
					choices: [
						{ id: 'above', label: 'over eller lik' },
						{ id: 'below', label: 'under' },
					],
				},
				{ type: 'number', id: 'db', label: 'Terskel (dB)', default: 0, min: -90, max: 10, step: 0.5 },
			],
			callback: (feedback) => {
				const db = self.getDb(resolveLevel(feedback.options))
				if (db === undefined) return false
				const t = Number(feedback.options.db)
				return feedback.options.compare === 'below' ? db < t : db >= t
			},
		},
		levelInf: {
			type: 'boolean',
			name: 'Nivå: fader på -inf',
			description: 'Sann når valgt nivå står helt nede (-inf)',
			defaultStyle: { bgcolor: combineRgb(80, 80, 80), color: WHITE },
			options: [...levelPickerOptions(cfg)],
			callback: (feedback) => self.getDb(resolveLevel(feedback.options)) === -Infinity,
		},
		fxSendActive: {
			type: 'boolean',
			name: 'FX-send aktiv',
			description: 'Sann når en kanal sender til valgt FX (nivå over -inf)',
			defaultStyle: { bgcolor: combineRgb(0, 90, 200), color: WHITE },
			options: [
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: labelChoices(cfg, SEND_SOURCES) },
				{
					type: 'dropdown',
					id: 'fx',
					label: 'FX',
					default: 'toFX1',
					choices: [1, 2, 3, 4].map((n) => ({ id: `toFX${n}`, label: `FX${n}` })),
				},
			],
			callback: (feedback) => {
				const db = self.getDb(sendParam(feedback.options.channel, feedback.options.fx))
				return db !== undefined && db > -Infinity
			},
		},
		panNotCenter: {
			type: 'boolean',
			name: 'Pan: ikke i senter',
			description: 'Sann når pan/balanse ikke står i senter',
			defaultStyle: { bgcolor: combineRgb(130, 0, 160), color: WHITE },
			options: [
				...panPickerOptions(cfg),
				{
					type: 'dropdown',
					id: 'side',
					label: 'Sann når',
					default: 'any',
					choices: [
						{ id: 'any', label: 'ikke i senter' },
						{ id: 'left', label: 'mot venstre' },
						{ id: 'right', label: 'mot høyre' },
					],
				},
			],
			callback: (feedback) => {
				const v = self.getValue(resolvePan(feedback.options))
				if (v === undefined) return false
				// Små avvik (under 0,5 %) regnes som senter
				const p = valueToPanPercent(v)
				if (v === PAN_CENTER || Math.abs(p) < 0.5) return false
				if (feedback.options.side === 'left') return p < 0
				if (feedback.options.side === 'right') return p > 0
				return true
			},
		},
		ducked: {
			type: 'boolean',
			name: 'Nivå: er dukket',
			description: 'Sann når valgt nivå er dukket med «Nivå: dukk (toggle)»',
			defaultStyle: { bgcolor: combineRgb(255, 200, 0), color: BLACK },
			options: [...levelPickerOptions(cfg)],
			callback: (feedback) => self.isDucked(resolveLevel(feedback.options)),
		},
		fadeActive: {
			type: 'boolean',
			name: 'Nivå: fade pågår',
			description: 'Sann mens en fade kjører på valgt nivå',
			defaultStyle: { bgcolor: combineRgb(0, 120, 120), color: WHITE },
			options: [...levelPickerOptions(cfg)],
			callback: (feedback) => self.isFading(resolveLevel(feedback.options)),
		},
		levelStored: {
			type: 'boolean',
			name: 'Nivå: har lagret minne',
			description: 'Sann når det finnes et lagret nivå for valgt kanal/utgang',
			defaultStyle: { bgcolor: combineRgb(60, 60, 140), color: WHITE },
			options: [...levelPickerOptions(cfg)],
			callback: (feedback) => {
				const p = resolveLevel(feedback.options)
				return !!p && self.memory.has(p.id)
			},
		},
		connectionState: {
			type: 'boolean',
			name: 'Tilkobling: ikke tilkoblet / opptatt',
			description: 'Sann når modulen ikke er tilkoblet mikseren (eller valgt tilstand)',
			defaultStyle: { bgcolor: combineRgb(255, 140, 0), color: BLACK },
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'Tilstand',
					default: 'notConnected',
					choices: [
						{ id: 'notConnected', label: 'Ikke tilkoblet (alle feil)' },
						{ id: 'busy', label: 'Opptatt / nektet (annen app tilkoblet)' },
						{ id: 'connected', label: 'Tilkoblet' },
					],
				},
			],
			callback: (feedback) => {
				const s = self.connStatus
				if (feedback.options.state === 'connected') return s === 'ok'
				if (feedback.options.state === 'busy') return s === 'busy' || s === 'refused'
				return s !== 'ok'
			},
		},
	}
}
