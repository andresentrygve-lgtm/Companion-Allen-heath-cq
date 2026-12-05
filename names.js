// Navn på kanaler, utganger, FX, DCA, mute-grupper og scener (fra konfigurasjonen).

export const MAX_SCENES = 100

// key = navnenøkkel i konfigurasjonen (name_<key>)
// mute/send/pan/master = etikett brukt i parametertabellene
const ch = (key, group, extra = {}) => ({ key, group, ...extra })

export const CHANNELS = [
	...Array.from({ length: 16 }, (_, i) =>
		ch(`Ip${i + 1}`, 'input', { mute: `Ip${i + 1}`, send: `Ip${i + 1}`, pan: `Ip${i + 1}`, title: `Inngang ${i + 1}` }),
	),
	ch('ST1', 'input', { mute: 'St1', send: 'ST1', pan: 'ST1', title: 'Stereo 1' }),
	ch('ST2', 'input', { mute: 'St2', send: 'ST2', pan: 'ST2', title: 'Stereo 2' }),
	ch('USB', 'input', { mute: 'USB', send: 'USB', pan: 'USB', title: 'USB' }),
	ch('BT', 'input', { mute: 'BT', send: 'BT', pan: 'BT', title: 'Bluetooth' }),
	...[1, 2, 3, 4].map((n) =>
		ch(`FX${n}`, 'fx', { mute: `FX${n}`, send: `FX${n}`, pan: `FX${n}`, master: `FX${n}`, title: `FX ${n}` }),
	),
	ch('MainLR', 'output', { mute: 'MainLR', master: 'MainLR', title: 'Main LR' }),
	...[1, 2, 3, 4, 5, 6].map((n) => ch(`Out${n}`, 'output', { mute: `Out${n}`, master: `Out${n}`, title: `Out ${n}` })),
	...[1, 2, 3, 4].map((n) => ch(`DCA${n}`, 'dca', { mute: `DCA${n}`, master: `DCA${n}`, title: `DCA ${n}` })),
	...[1, 2, 3, 4].map((n) => ch(`MGRP${n}`, 'mgrp', { mute: `MGRP${n}`, title: `Mute-gruppe ${n}` })),
]

export const DEFAULT_NAMES = {
	Ip1: 'Kick',
	Ip2: 'Skarptromme',
	Ip3: 'Overhead V',
	Ip4: 'Overhead H',
}

// Tabell-etikett (fra mute/nivå/pan-tabellene) -> navnenøkkel
const labelToKey = new Map()
for (const c of CHANNELS) {
	for (const l of [c.key, c.mute, c.send, c.pan, c.master]) if (l) labelToKey.set(l, c.key)
}

export function keyForLabel(label) {
	return labelToKey.get(label) ?? label
}

export function channelByKey(key) {
	return CHANNELS.find((c) => c.key === key)
}

// Navnet brukeren har skrevet, eller '' hvis tomt
export function customName(config, label) {
	const v = config?.[`name_${keyForLabel(label)}`]
	return typeof v === 'string' ? v.trim() : ''
}

// Kort visningsnavn: brukerens navn, ellers etiketten (f.eks. "Ip5")
export function displayName(config, label) {
	return customName(config, label) || keyForLabel(label)
}

// Til nedtrekkslister: "Ip1 – Kick" eller bare "Ip5"
export function choiceLabel(config, label) {
	const n = customName(config, label)
	return n ? `${label} – ${n}` : label
}

export function sceneName(config, n) {
	const v = config?.[`scene_${n}`]
	return typeof v === 'string' ? v.trim() : ''
}

export function sceneDisplay(config, n) {
	if (n === null || n === undefined || n === '') return ''
	const name = sceneName(config, n)
	return name ? name : `Scene ${n}`
}

export function namedScenes(config) {
	const list = []
	for (let n = 1; n <= MAX_SCENES; n++) if (sceneName(config, n)) list.push(n)
	return list
}
