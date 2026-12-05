// Felles valg (options) for actions og feedbacks.

import { choiceLabel, customName } from './names.js'
import {
	MASTER_LABELS,
	MUTE_LABELS,
	PAN_SOURCES,
	PAN_TARGETS,
	SEND_SOURCES,
	SEND_TARGETS,
	masterParam,
	panParam,
	sendParam,
} from './params.js'

const MASTER_TITLES = {
	MainLR: 'Main LR',
	FX1: 'FX1 inn (FX-send master)',
	FX2: 'FX2 inn (FX-send master)',
	FX3: 'FX3 inn (FX-send master)',
	FX4: 'FX4 inn (FX-send master)',
}

export function labelChoices(config, labels) {
	return labels.map((l) => ({ id: l, label: choiceLabel(config, l) }))
}

export function muteChoices(config) {
	return labelChoices(config, MUTE_LABELS)
}

export function masterChoices(config) {
	return MASTER_LABELS.map((l) => {
		const base = MASTER_TITLES[l] ?? l
		const name = customName(config, l)
		return { id: l, label: name ? `${base} – ${name}` : base }
	})
}

// Velg et nivå: enten kanal -> mål (send) eller en master (utgang/FX-inn/DCA)
export function levelPickerOptions(
	config,
	{ defaultBus = 'toLR', defaultChannel = 'Ip1', defaultMaster = 'MainLR' } = {},
) {
	return [
		{
			type: 'dropdown',
			id: 'bus',
			label: 'Hva',
			default: defaultBus,
			choices: [
				{ id: 'master', label: 'Utgang / FX-inngang / DCA (master-nivå)' },
				...SEND_TARGETS.map((t) => ({ id: t.id, label: `Kanal → ${t.label}` })),
			],
		},
		{
			type: 'dropdown',
			id: 'channel',
			label: 'Kanal',
			default: defaultChannel,
			choices: labelChoices(config, SEND_SOURCES),
			isVisible: (o) => o.bus !== 'master',
		},
		{
			type: 'dropdown',
			id: 'master',
			label: 'Utgang / FX / DCA',
			default: defaultMaster,
			choices: masterChoices(config),
			isVisible: (o) => o.bus === 'master',
		},
	]
}

export function resolveLevel(options) {
	if (options.bus === 'master') return masterParam(options.master)
	return sendParam(options.channel, options.bus)
}

export function panPickerOptions(config) {
	return [
		{ type: 'dropdown', id: 'channel', label: 'Kanal', default: 'Ip1', choices: labelChoices(config, PAN_SOURCES) },
		{
			type: 'dropdown',
			id: 'target',
			label: 'Mål',
			default: 'toLR',
			choices: PAN_TARGETS.map((t) => ({ id: t.id, label: t.label })),
		},
	]
}

export function resolvePan(options) {
	return panParam(options.channel, options.target)
}

export const FADE_TIME_OPTION = {
	type: 'number',
	id: 'time',
	label: 'Tid (sekunder, 0 = med en gang)',
	default: 3,
	min: 0,
	max: 30,
	step: 0.1,
	range: false,
}
