// Actions. De 9 opprinnelige action-ID-ene og valgene deres er beholdt uendret,
// slik at knapper laget med den offisielle modulen fortsatt virker.

import { dbValues, panValues } from './helpers.js'
import {
	MASTER_LABELS,
	MUTE_LABELS,
	PAN_SOURCES,
	PAN_TARGETS,
	SEND_SOURCES,
	SEND_TARGETS,
	masterParam,
	muteParam,
	panParam,
	sendParam,
} from './params.js'
import { dbToValue, parseDb } from './protocol.js'

const choicesOf = (labels) => labels.map((l) => ({ id: l, label: l }))

export function getActionDefinitions(self) {
	const sendTargetChoices = SEND_TARGETS.map((t) => ({ id: t.id, label: t.label }))
	const panTargetChoices = PAN_TARGETS.map((t) => ({ id: t.id, label: t.label }))

	return {
		mute: {
			name: 'Mute',
			description: 'Mute/unmute/toggle én kanal, utgang, FX, DCA eller mute-gruppe',
			options: [
				{
					type: 'dropdown',
					id: 'channel',
					label: 'Kanal',
					default: MUTE_LABELS[0],
					choices: choicesOf(MUTE_LABELS),
				},
				{
					type: 'dropdown',
					id: 'command',
					label: 'Kommando',
					tooltip: 'Toggle for DCA og mute-grupper bruker modulens egen status (mikseren støtter det ikke selv).',
					default: 'mute',
					choices: [
						{ id: 'mute', label: 'Mute' },
						{ id: 'unmute', label: 'Unmute' },
						{ id: 'toggle', label: 'Toggle' },
					],
				},
			],
			callback: async (action) => {
				const param = muteParam(action.options.channel)
				if (!param) return
				if (action.options.command === 'toggle') self.toggleMute(param)
				else self.setMute(param, action.options.command === 'mute')
			},
		},
		panBalanceAbs: {
			name: 'Pan/Balance [absolute]',
			description: 'Sett pan/balanse for en kanal mot et mål',
			options: [
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: PAN_SOURCES[0], choices: choicesOf(PAN_SOURCES) },
				{ type: 'dropdown', id: 'target', label: 'Mål', default: 'toLR', choices: panTargetChoices },
				{
					type: 'dropdown',
					id: 'value',
					label: 'Pan',
					default: panValues[0].label,
					choices: panValues.map((p) => ({ id: p.label, label: p.label })),
				},
			],
			callback: async (action) => {
				const param = panParam(action.options.channel, action.options.target)
				const pan = panValues.find((p) => p.label === action.options.value)
				if (!param || !pan) return
				self.setLevelValue(param, (parseInt(pan.VC, 16) << 7) | parseInt(pan.VF, 16))
			},
		},
		panBalanceRel: {
			name: 'Pan/Balance [relative]',
			description: 'Flytt pan/balanse ett steg til venstre eller høyre',
			options: [
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: PAN_SOURCES[0], choices: choicesOf(PAN_SOURCES) },
				{ type: 'dropdown', id: 'target', label: 'Mål', default: 'toLR', choices: panTargetChoices },
				{
					type: 'dropdown',
					id: 'direction',
					label: 'Retning',
					default: 'left',
					choices: [
						{ id: 'left', label: 'Venstre' },
						{ id: 'right', label: 'Høyre' },
					],
				},
			],
			callback: async (action) => {
				const param = panParam(action.options.channel, action.options.target)
				self.stepRelative(param, action.options.direction === 'right')
			},
		},
		volumeAbsInputs: {
			name: 'Levels - Inputs and FX to Outputs and FX [absolute]',
			description: 'Sett nivå (dB) for en kanal/FX-retur til Main LR, Out eller FX',
			options: [
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: SEND_SOURCES[0], choices: choicesOf(SEND_SOURCES) },
				{ type: 'dropdown', id: 'target', label: 'Mål', default: 'toLR', choices: sendTargetChoices },
				{
					type: 'dropdown',
					id: 'value',
					label: 'Nivå (dB)',
					default: dbValues[0].label,
					choices: dbValues.map((p) => ({ id: p.label, label: p.label })),
				},
			],
			callback: async (action) => {
				const param = sendParam(action.options.channel, action.options.target)
				if (!param) {
					self.log('warn', `${action.options.channel} kan ikke sendes til ${action.options.target}`)
					return
				}
				const db = parseDb(action.options.value)
				if (db === null) return
				self.setLevelValue(param, dbToValue(db))
			},
		},
		volumeRelInputs: {
			name: 'Levels - Inputs and FX to Outputs and FX [relative]',
			description: 'Nivå opp/ned 1 dB for en kanal/FX-retur til Main LR, Out eller FX',
			options: [
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: SEND_SOURCES[0], choices: choicesOf(SEND_SOURCES) },
				{ type: 'dropdown', id: 'target', label: 'Mål', default: 'toLR', choices: sendTargetChoices },
				{
					type: 'dropdown',
					id: 'direction',
					label: 'Retning',
					default: 'increment',
					choices: [
						{ id: 'increment', label: 'Opp' },
						{ id: 'decrement', label: 'Ned' },
					],
				},
			],
			callback: async (action) => {
				const param = sendParam(action.options.channel, action.options.target)
				self.stepRelative(param, action.options.direction === 'increment')
			},
		},
		volumeAbsOutputs: {
			name: 'Levels - Outputs, FX unit input and DCAs [absolute]',
			description: 'Sett nivå (dB) for utganger, FX-innganger og DCA',
			options: [
				{
					type: 'dropdown',
					id: 'channel',
					label: 'Utgang/FX/DCA',
					default: MASTER_LABELS[0],
					choices: choicesOf(MASTER_LABELS),
				},
				{
					type: 'dropdown',
					id: 'value',
					label: 'Nivå (dB)',
					default: dbValues[0].label,
					choices: dbValues.map((p) => ({ id: p.label, label: p.label })),
				},
			],
			callback: async (action) => {
				const param = masterParam(action.options.channel)
				const db = parseDb(action.options.value)
				if (!param || db === null) return
				self.setLevelValue(param, dbToValue(db))
			},
		},
		volumeRelOutputs: {
			name: 'Levels - Outputs, FX unit input and DCAs [relative]',
			description: 'Nivå opp/ned 1 dB for utganger, FX-innganger og DCA',
			options: [
				{
					type: 'dropdown',
					id: 'channel',
					label: 'Utgang/FX/DCA',
					default: MASTER_LABELS[0],
					choices: choicesOf(MASTER_LABELS),
				},
				{
					type: 'dropdown',
					id: 'direction',
					label: 'Retning',
					default: 'increment',
					choices: [
						{ id: 'increment', label: 'Opp' },
						{ id: 'decrement', label: 'Ned' },
					],
				},
			],
			callback: async (action) => {
				self.stepRelative(masterParam(action.options.channel), action.options.direction === 'increment')
			},
		},
		scene: {
			name: 'Scene Change',
			description: 'Hent en scene på mikseren',
			options: [{ type: 'number', id: 'scene', label: 'Scene', min: 1, max: 100, default: 1 }],
			callback: async (action) => {
				self.recallScene(Number(action.options.scene))
			},
		},
		softkey: {
			name: 'Soft Key',
			description: 'Trykk eller slipp en Soft Key på mikseren',
			options: [
				{
					type: 'dropdown',
					id: 'target',
					label: 'Soft Key',
					default: '30',
					choices: [
						{ id: '30', label: 'Soft Key 1' },
						{ id: '31', label: 'Soft Key 2' },
						{ id: '32', label: 'Soft Key 3' },
					],
				},
				{
					type: 'dropdown',
					id: 'action',
					label: 'Handling',
					default: 'press',
					choices: [
						{ id: 'press', label: 'Trykk' },
						{ id: 'release', label: 'Slipp' },
					],
				},
			],
			callback: async (action) => {
				self.softKey(parseInt(action.options.target, 16), action.options.action === 'press')
			},
		},
	}
}
