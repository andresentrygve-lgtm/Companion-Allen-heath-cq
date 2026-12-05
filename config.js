import { Regex } from '@companion-module/base'

import { CHANNELS, DEFAULT_NAMES, MAX_SCENES } from './names.js'

const GROUP_TITLES = {
	input: 'Navn på innganger',
	fx: 'Navn på FX',
	output: 'Navn på utganger',
	dca: 'Navn på DCA',
	mgrp: 'Navn på mute-grupper',
}

function nameFields() {
	const fields = []
	let lastGroup = null
	for (const c of CHANNELS) {
		if (c.group !== lastGroup) {
			lastGroup = c.group
			fields.push({ type: 'static-text', id: `hdr_${c.group}`, width: 12, label: GROUP_TITLES[c.group], value: '' })
		}
		fields.push({
			type: 'textinput',
			id: `name_${c.key}`,
			label: `${c.key} (${c.title})`,
			default: DEFAULT_NAMES[c.key] ?? '',
			width: 3,
		})
	}
	return fields
}

function sceneFields() {
	const fields = [
		{
			type: 'static-text',
			id: 'hdr_scenes',
			width: 12,
			label: 'Scenenavn',
			value: 'Skriv navn på scenene dere bruker. Scener uten navn vises som «Scene N».',
		},
		{
			type: 'number',
			id: 'sceneCount',
			label: 'Antall scenenavn-felter som vises',
			tooltip: 'Bare for å gjøre listen kortere. Navn som allerede er skrevet beholdes.',
			default: 20,
			min: 0,
			max: MAX_SCENES,
			width: 6,
		},
	]
	for (let n = 1; n <= MAX_SCENES; n++) {
		fields.push({
			type: 'textinput',
			id: `scene_${n}`,
			label: `Scene ${n}`,
			default: '',
			width: 3,
			isVisible: (options, data) => Number(options.sceneCount ?? 20) >= data.n,
			isVisibleData: { n },
		})
	}
	return fields
}

export const ConfigFields = [
	{
		type: 'static-text',
		id: 'info',
		width: 12,
		label: 'Viktig',
		value:
			'CQ tillater bare én MIDI-tilkobling over nettverket om gangen. Lukk A&H MIDI Control (og andre Companion-tilkoblinger til samme mikser) før denne brukes.',
	},
	{
		type: 'textinput',
		id: 'host',
		label: 'IP-adresse til mikseren',
		tooltip: 'IP-adressen til CQ-mikseren. Den må være nåbar fra maskinen som kjører Companion.',
		width: 8,
		regex: Regex.IP,
	},
	{
		type: 'number',
		id: 'port',
		label: 'Port',
		default: 51325,
		min: 1,
		max: 65535,
		width: 4,
		tooltip: 'Standard er 51325. Skal normalt ikke endres.',
	},
	{
		type: 'checkbox',
		id: 'autoReconnect',
		label: 'Koble til automatisk på nytt',
		default: true,
		width: 6,
	},
	{
		type: 'number',
		id: 'reconnectDelay',
		label: 'Pause mellom tilkoblingsforsøk (sekunder)',
		default: 5,
		min: 1,
		max: 120,
		width: 6,
	},
	{
		type: 'number',
		id: 'requestSpacing',
		label: 'Pause mellom statusforespørsler ved tilkobling (ms)',
		tooltip:
			'Ved tilkobling spør modulen om ca. 400 verdier. Øk tallet hvis mikseren virker treg rett etter tilkobling.',
		default: 20,
		min: 5,
		max: 500,
		width: 6,
	},
	{
		type: 'number',
		id: 'fadeStepMs',
		label: 'Tid mellom steg i fades (ms)',
		tooltip: 'Lavere = jevnere fade, men flere meldinger til mikseren. 50 er et godt valg.',
		default: 50,
		min: 20,
		max: 200,
		width: 6,
	},
	{
		type: 'checkbox',
		id: 'debugMidi',
		label: 'Logg alle MIDI-meldinger (feilsøking)',
		tooltip: 'Skriver alle meldinger inn og ut i Companion-loggen (nivå debug).',
		default: false,
		width: 6,
	},
	...nameFields(),
	...sceneFields(),
]

// Felter som krever ny tilkobling når de endres
export const CONNECTION_KEYS = ['host', 'port', 'autoReconnect', 'reconnectDelay', 'debugMidi']
