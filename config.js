import { Regex } from '@companion-module/base'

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
			'Ved tilkobling spør modulen om ca. 410 verdier. Øk tallet hvis mikseren virker treg rett etter tilkobling.',
		default: 20,
		min: 5,
		max: 500,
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
]
