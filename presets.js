// Ferdige knapper. Teksten bruker variabler, så navn og dB oppdateres automatisk.

import { combineRgb } from '@companion-module/base'

import { CHANNELS, MAX_SCENES, displayName, namedScenes } from './names.js'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)
const RED = combineRgb(200, 0, 0)
const GREEN = combineRgb(0, 150, 0)
const DARK = combineRgb(30, 30, 30)
const BLUE = combineRgb(0, 60, 140)
const DCA_BG = combineRgb(70, 40, 0)
const MGRP_BG = combineRgb(60, 0, 60)

const style = (text, bgcolor = DARK, extra = {}) => ({ text, size: 'auto', color: WHITE, bgcolor, ...extra })
const press = (actionId, options) => [{ down: [{ actionId, options }], up: [] }]

export function getPresetDefinitions(self) {
	const cfg = self.config
	const v = (id) => `$(${self.label}:${id})`
	const presets = {}
	const add = (id, p) => (presets[id] = { type: 'button', feedbacks: [], ...p })

	const muteFb = (label) => ({ feedbackId: 'mute', options: { channel: label }, style: { bgcolor: RED, color: WHITE } })

	// ---------- Kanaler: navn + dB til Main LR, trykk = toggle mute ----------
	for (const c of CHANNELS.filter((c) => c.group === 'input' || c.group === 'fx')) {
		add(`ch_${c.key}`, {
			category: c.group === 'fx' ? 'FX-retur (mute + nivå)' : 'Kanaler (mute + nivå)',
			name: `${displayName(cfg, c.key)}: mute + nivå`,
			style: style(`${v(`name_${c.key}`)}\\n${v(`volume_${c.send}_toLR`)} dB`),
			steps: press('mute', { channel: c.mute, command: 'toggle' }),
			feedbacks: [muteFb(c.mute)],
		})
		for (const [dir, label] of [
			['increment', '+3'],
			['decrement', '-3'],
		]) {
			add(`step_${c.key}_${dir}`, {
				category: 'Nivå +/- (3 dB til Main LR)',
				name: `${displayName(cfg, c.key)} ${label} dB`,
				style: style(`${v(`name_${c.key}`)}\\n${label} dB`, BLUE),
				steps: press('levelStep', { bus: 'toLR', channel: c.send, master: 'MainLR', direction: dir, step: 3 }),
			})
		}
		add(`duck_${c.key}`, {
			category: 'Dukk (til -20 dB på Main LR)',
			name: `Dukk ${displayName(cfg, c.key)}`,
			style: style(`DUKK\\n${v(`name_${c.key}`)}`, DARK),
			steps: press('duck', { bus: 'toLR', channel: c.send, master: 'MainLR', db: '-20', time: 1 }),
			feedbacks: [
				{
					feedbackId: 'ducked',
					options: { bus: 'toLR', channel: c.send, master: 'MainLR' },
					style: { bgcolor: combineRgb(255, 200, 0), color: BLACK },
				},
			],
		})
	}

	// ---------- Utganger ----------
	for (const c of CHANNELS.filter((c) => c.group === 'output')) {
		add(`out_${c.key}`, {
			category: 'Utganger (mute + nivå)',
			name: `${displayName(cfg, c.key)}: mute + nivå`,
			style: style(`${v(`name_${c.key}`)}\\n${v(`volume_${c.master}`)} dB`),
			steps: press('mute', { channel: c.mute, command: 'toggle' }),
			feedbacks: [muteFb(c.mute)],
		})
		for (const [dir, label] of [
			['increment', '+3'],
			['decrement', '-3'],
		]) {
			add(`outstep_${c.key}_${dir}`, {
				category: 'Utganger +/- (3 dB)',
				name: `${displayName(cfg, c.key)} ${label} dB`,
				style: style(`${v(`name_${c.key}`)}\\n${label} dB`, BLUE),
				steps: press('levelStep', { bus: 'master', channel: 'Ip1', master: c.master, direction: dir, step: 3 }),
			})
		}
	}

	// ---------- DCA ----------
	for (const c of CHANNELS.filter((c) => c.group === 'dca')) {
		add(`dca_${c.key}`, {
			category: 'DCA',
			name: `${displayName(cfg, c.key)}: mute + nivå`,
			style: style(`${v(`name_${c.key}`)}\\n${v(`volume_${c.master}`)} dB`, DCA_BG),
			steps: press('mute', { channel: c.mute, command: 'toggle' }),
			feedbacks: [muteFb(c.mute)],
		})
		for (const [dir, label] of [
			['increment', '+3'],
			['decrement', '-3'],
		]) {
			add(`dcastep_${c.key}_${dir}`, {
				category: 'DCA',
				name: `${displayName(cfg, c.key)} ${label} dB`,
				style: style(`${v(`name_${c.key}`)}\\n${label} dB`, DCA_BG),
				steps: press('levelStep', { bus: 'master', channel: 'Ip1', master: c.master, direction: dir, step: 3 }),
			})
		}
	}

	// ---------- Mute-grupper ----------
	for (const c of CHANNELS.filter((c) => c.group === 'mgrp')) {
		add(`mgrp_${c.key}`, {
			category: 'Mute-grupper',
			name: `${displayName(cfg, c.key)}`,
			style: style(`MUTE\\n${v(`name_${c.key}`)}`, MGRP_BG),
			steps: press('mute', { channel: c.mute, command: 'toggle' }),
			feedbacks: [muteFb(c.mute)],
		})
	}

	// ---------- Scener ----------
	const named = namedScenes(cfg)
	const sceneList = named.length ? named : Array.from({ length: 10 }, (_, i) => i + 1)
	for (const n of sceneList) {
		add(`scene_${n}`, {
			category: 'Scener',
			name: `Scene ${n}`,
			style: style(`${n}\\n${v(`scene_name_${n}`)}`, DARK),
			steps: press('scene', { scene: n }),
			feedbacks: [{ feedbackId: 'sceneActive', options: { scene: n }, style: { bgcolor: GREEN, color: WHITE } }],
		})
	}
	const sceneStepOpts = { min: 1, max: MAX_SCENES, wrap: false, onlyNamed: true }
	add('scene_prev', {
		category: 'Scener',
		name: 'Forrige scene',
		style: style('◀ FORRIGE\\nSCENE', BLUE),
		steps: press('sceneStep', { direction: 'prev', ...sceneStepOpts }),
	})
	add('scene_current', {
		category: 'Scener',
		name: 'Aktiv scene (visning)',
		style: style(`AKTIV\\n${v('activeScene')}\\n${v('activeSceneName')}`, BLACK),
		steps: [],
	})
	add('scene_next', {
		category: 'Scener',
		name: 'Neste scene',
		style: style('NESTE ▶\\nSCENE', BLUE),
		steps: press('sceneStep', { direction: 'next', ...sceneStepOpts }),
	})

	// ---------- Fade ----------
	add('fade_main_out', {
		category: 'Fade',
		name: 'Main LR: fade ut (5 s)',
		style: style('MAIN\\nFADE UT\\n5 s', DARK),
		steps: press('fade', { bus: 'master', channel: 'Ip1', master: 'MainLR', db: '-inf', time: 5 }),
		feedbacks: [
			{
				feedbackId: 'fadeActive',
				options: { bus: 'master', channel: 'Ip1', master: 'MainLR' },
				style: { bgcolor: combineRgb(0, 120, 120), color: WHITE },
			},
		],
	})
	add('fade_main_in', {
		category: 'Fade',
		name: 'Main LR: fade inn til 0 dB (3 s)',
		style: style('MAIN\\nFADE INN\\n3 s', DARK),
		steps: press('fade', { bus: 'master', channel: 'Ip1', master: 'MainLR', db: '0', time: 3 }),
		feedbacks: [
			{
				feedbackId: 'fadeActive',
				options: { bus: 'master', channel: 'Ip1', master: 'MainLR' },
				style: { bgcolor: combineRgb(0, 120, 120), color: WHITE },
			},
		],
	})
	add('main_store', {
		category: 'Fade',
		name: 'Main LR: lagre nivå',
		style: style('MAIN\\nLAGRE\\nNIVÅ', DARK),
		steps: press('levelStore', { bus: 'master', channel: 'Ip1', master: 'MainLR' }),
		feedbacks: [
			{
				feedbackId: 'levelStored',
				options: { bus: 'master', channel: 'Ip1', master: 'MainLR' },
				style: { bgcolor: combineRgb(60, 60, 140), color: WHITE },
			},
		],
	})
	add('main_recall', {
		category: 'Fade',
		name: 'Main LR: tilbake til lagret nivå (3 s)',
		style: style('MAIN\\nTILBAKE\\n3 s', DARK),
		steps: press('levelRecall', { bus: 'master', channel: 'Ip1', master: 'MainLR', time: 3 }),
	})

	// ---------- Status ----------
	add('connection', {
		category: 'Status',
		name: 'Tilkoblingsstatus',
		style: style(`CQ\\n${v('connection_status')}`, GREEN),
		steps: [],
		feedbacks: [
			{
				feedbackId: 'connectionState',
				options: { state: 'notConnected' },
				style: { bgcolor: combineRgb(255, 140, 0), color: BLACK },
			},
			{ feedbackId: 'connectionState', options: { state: 'busy' }, style: { bgcolor: RED, color: WHITE } },
		],
	})

	return presets
}
