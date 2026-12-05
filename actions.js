// Actions. De 9 opprinnelige action-ID-ene og valgene deres er beholdt uendret,
// slik at knapper laget med den offisielle modulen fortsatt virker.

import { dbValues, panValues } from './helpers.js'
import { MAX_SCENES, sceneDisplay } from './names.js'
import {
	MASTER_LABELS,
	PAN_SOURCES,
	PAN_TARGETS,
	SEND_SOURCES,
	SEND_TARGETS,
	masterParam,
	muteParam,
	panParam,
	sendParam,
} from './params.js'
import { dbToValue, panPercentToValue, parseDb } from './protocol.js'
import {
	FADE_TIME_OPTION,
	labelChoices,
	levelPickerOptions,
	masterChoices,
	muteChoices,
	panPickerOptions,
	resolveLevel,
	resolvePan,
} from './ui.js'

const DB_TEXT_REGEX = '/^\\s*(-?inf|[-+]?\\d+([.,]\\d+)?|\\$\\(.+\\))\\s*(dB)?\\s*$/i'

export function getActionDefinitions(self) {
	const cfg = self.config
	const sendTargetChoices = SEND_TARGETS.map((t) => ({ id: t.id, label: t.label }))
	const panTargetChoices = PAN_TARGETS.map((t) => ({ id: t.id, label: t.label }))
	const dbChoices = dbValues.map((p) => ({ id: p.label, label: p.label }))
	const upDown = [
		{ id: 'increment', label: 'Opp' },
		{ id: 'decrement', label: 'Ned' },
	]

	const readDb = async (text, context) => {
		const db = parseDb(await self.parseText(text, context))
		if (db === null) self.log('warn', `Ugyldig dB-verdi: «${text}» (bruk f.eks. -10, +3,5 eller -inf)`)
		return db
	}

	return {
		// ---------- Opprinnelige actions (samme ID og valg) ----------
		mute: {
			name: 'Mute',
			description: 'Mute/unmute/toggle én kanal, utgang, FX, DCA eller mute-gruppe',
			options: [
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: muteChoices(cfg) },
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
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: labelChoices(cfg, PAN_SOURCES) },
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
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: labelChoices(cfg, PAN_SOURCES) },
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
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: labelChoices(cfg, SEND_SOURCES) },
				{ type: 'dropdown', id: 'target', label: 'Mål', default: 'toLR', choices: sendTargetChoices },
				{ type: 'dropdown', id: 'value', label: 'Nivå (dB)', default: dbValues[0].label, choices: dbChoices },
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
				{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: labelChoices(cfg, SEND_SOURCES) },
				{ type: 'dropdown', id: 'target', label: 'Mål', default: 'toLR', choices: sendTargetChoices },
				{ type: 'dropdown', id: 'direction', label: 'Retning', default: 'increment', choices: upDown },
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
					choices: masterChoices(cfg),
				},
				{ type: 'dropdown', id: 'value', label: 'Nivå (dB)', default: dbValues[0].label, choices: dbChoices },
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
					choices: masterChoices(cfg),
				},
				{ type: 'dropdown', id: 'direction', label: 'Retning', default: 'increment', choices: upDown },
			],
			callback: async (action) => {
				self.stepRelative(masterParam(action.options.channel), action.options.direction === 'increment')
			},
		},
		scene: {
			name: 'Scene Change',
			description: 'Hent en scene på mikseren (scener uten innhold på mikseren kan ikke hentes)',
			options: [{ type: 'number', id: 'scene', label: 'Scene', min: 1, max: MAX_SCENES, default: 1 }],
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

		// ---------- Nye actions ----------
		fade: {
			name: 'Nivå: sett / fade til dB',
			description:
				'Fader fra nåværende nivå til mål-dB over valgt tid (0 = med en gang). En ny fade eller manuell endring avbryter.',
			options: [
				...levelPickerOptions(cfg),
				{
					type: 'textinput',
					id: 'db',
					label: 'Mål (dB, f.eks. -10, +3,5 eller -inf)',
					default: '0',
					regex: DB_TEXT_REGEX,
					useVariables: true,
				},
				FADE_TIME_OPTION,
			],
			callback: async (action, context) => {
				const param = resolveLevel(action.options)
				if (!param) return self.log('warn', 'Ugyldig valg (finnes ikke på CQ)')
				const db = await readDb(action.options.db, context)
				if (db === null) return
				await self.fadeToDb(param, db, Number(action.options.time))
			},
		},
		fadeStop: {
			name: 'Nivå: stopp fade',
			description: 'Stopper en pågående fade der den er',
			options: [...levelPickerOptions(cfg)],
			callback: async (action) => {
				self.cancelFade(resolveLevel(action.options))
			},
		},
		levelStep: {
			name: 'Nivå: opp/ned i steg',
			description: 'Endrer nivået med valgt antall dB (bruker mikserens egne 1 dB-steg)',
			options: [
				...levelPickerOptions(cfg),
				{ type: 'dropdown', id: 'direction', label: 'Retning', default: 'increment', choices: upDown },
				{
					type: 'dropdown',
					id: 'step',
					label: 'Steg (dB)',
					default: 3,
					choices: [
						{ id: 1, label: '1 dB' },
						{ id: 2, label: '2 dB' },
						{ id: 3, label: '3 dB' },
						{ id: 6, label: '6 dB' },
						{ id: 10, label: '10 dB' },
					],
				},
			],
			callback: async (action) => {
				const param = resolveLevel(action.options)
				if (!param) return self.log('warn', 'Ugyldig valg (finnes ikke på CQ)')
				self.stepRelative(param, action.options.direction === 'increment', Number(action.options.step) || 1)
			},
		},
		levelStore: {
			name: 'Nivå: lagre i minne',
			description: 'Husker nåværende nivå (ett minne per kanal/send/utgang). Tapes hvis Companion startes på nytt.',
			options: [...levelPickerOptions(cfg)],
			callback: async (action) => {
				await self.storeLevel(resolveLevel(action.options))
			},
		},
		levelRecall: {
			name: 'Nivå: gjenopprett fra minne',
			description: 'Setter tilbake lagret nivå, eventuelt med fade',
			options: [...levelPickerOptions(cfg), { ...FADE_TIME_OPTION, default: 0 }],
			callback: async (action) => {
				await self.recallLevel(resolveLevel(action.options), Number(action.options.time))
			},
		},
		duck: {
			name: 'Nivå: dukk (toggle)',
			description: 'Første trykk senker til valgt nivå, neste trykk går tilbake til nivået det hadde før',
			options: [
				...levelPickerOptions(cfg),
				{
					type: 'textinput',
					id: 'db',
					label: 'Dukk til (dB)',
					default: '-20',
					regex: DB_TEXT_REGEX,
					useVariables: true,
				},
				{ ...FADE_TIME_OPTION, default: 1 },
			],
			callback: async (action, context) => {
				const param = resolveLevel(action.options)
				if (!param) return self.log('warn', 'Ugyldig valg (finnes ikke på CQ)')
				const db = await readDb(action.options.db, context)
				if (db === null) return
				await self.duckToggle(param, db, Number(action.options.time))
			},
		},
		muteMulti: {
			name: 'Mute: flere samtidig',
			description: 'Mute/unmute flere. Toggle: er noen av dem åpne, mutes alle, ellers åpnes alle.',
			options: [
				{
					type: 'multidropdown',
					id: 'channels',
					label: 'Kanaler',
					default: ['Ip1', 'Ip2'],
					choices: muteChoices(cfg),
					minSelection: 1,
				},
				{
					type: 'dropdown',
					id: 'command',
					label: 'Kommando',
					default: 'toggle',
					choices: [
						{ id: 'mute', label: 'Mute alle' },
						{ id: 'unmute', label: 'Unmute alle' },
						{ id: 'toggle', label: 'Toggle (som gruppe)' },
					],
				},
			],
			callback: async (action) => {
				const ids = Array.isArray(action.options.channels) ? action.options.channels : []
				self.muteMany(ids.map(muteParam), action.options.command)
			},
		},
		panSet: {
			name: 'Pan: sett prosent',
			description: 'Sett pan/balanse fritt i prosent (-100 = helt venstre, 0 = senter, 100 = helt høyre)',
			options: [
				...panPickerOptions(cfg),
				{ type: 'number', id: 'percent', label: 'Pan (%)', default: 0, min: -100, max: 100, step: 1, range: true },
			],
			callback: async (action) => {
				self.setLevelValue(resolvePan(action.options), panPercentToValue(Number(action.options.percent) || 0))
			},
		},
		sceneStep: {
			name: 'Scene: neste / forrige',
			description: 'Henter neste eller forrige scene i forhold til sist hentede',
			options: [
				{
					type: 'dropdown',
					id: 'direction',
					label: 'Retning',
					default: 'next',
					choices: [
						{ id: 'next', label: 'Neste' },
						{ id: 'prev', label: 'Forrige' },
					],
				},
				{ type: 'number', id: 'min', label: 'Fra scene', default: 1, min: 1, max: MAX_SCENES, width: 4 },
				{ type: 'number', id: 'max', label: 'Til scene', default: MAX_SCENES, min: 1, max: MAX_SCENES, width: 4 },
				{ type: 'checkbox', id: 'wrap', label: 'Start på nytt etter siste', default: false },
				{
					type: 'checkbox',
					id: 'onlyNamed',
					label: 'Bare scener som har navn (gjelder bare hvis minst én scene har navn)',
					default: true,
				},
			],
			callback: async (action) => {
				const o = action.options
				self.stepScene(o.direction === 'prev' ? -1 : 1, {
					min: Number(o.min) || 1,
					max: Number(o.max) || MAX_SCENES,
					wrap: !!o.wrap,
					onlyNamed: !!o.onlyNamed,
				})
			},
		},
		sceneNamed: {
			name: 'Scene: hent (velg fra liste med navn)',
			description: 'Som «Scene Change», men med nedtrekksliste som viser scenenavnene',
			options: [
				{
					type: 'dropdown',
					id: 'scene',
					label: 'Scene',
					default: 1,
					choices: Array.from({ length: MAX_SCENES }, (_, i) => ({
						id: i + 1,
						label: `${i + 1}: ${sceneDisplay(cfg, i + 1)}`,
					})),
				},
			],
			callback: async (action) => {
				self.recallScene(Number(action.options.scene))
			},
		},
	}
}
