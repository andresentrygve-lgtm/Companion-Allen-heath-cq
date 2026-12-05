// Statisk kontroll av actions, feedbacks, presets og konfigurasjon.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getActionDefinitions } from '../actions.js'
import { ConfigFields } from '../config.js'
import { getFeedbackDefinitions } from '../feedbacks.js'
import { getPresetDefinitions } from '../presets.js'
import { getVariableDefinitions } from '../variables.js'
import { resolveLevel } from '../ui.js'

const self = {
	label: 'cq',
	config: { name_Ip1: 'Kick', scene_2: 'Konsert' },
	memory: new Map(),
	log() {},
	getValue() {},
	getDb() {},
	isMuted() {
		return false
	},
	isDucked() {
		return false
	},
	isFading() {
		return false
	},
}

const actions = getActionDefinitions(self)
const feedbacks = getFeedbackDefinitions(self)
const presets = getPresetDefinitions(self)
const varIds = new Set(getVariableDefinitions(self).map((d) => d.variableId))

test('opprinnelige action- og feedback-ID-er finnes fortsatt', () => {
	for (const id of [
		'mute',
		'panBalanceAbs',
		'panBalanceRel',
		'volumeAbsInputs',
		'volumeRelInputs',
		'volumeAbsOutputs',
		'volumeRelOutputs',
		'scene',
		'softkey',
	])
		assert.ok(actions[id], id)
	assert.ok(feedbacks.mute)
	assert.ok(feedbacks.sceneActive)
	// samme option-ID-er som originalen
	const ids = (a) => a.options.map((o) => o.id).join(',')
	assert.equal(ids(actions.mute), 'channel,command')
	assert.equal(ids(actions.volumeAbsInputs), 'channel,target,value')
	assert.equal(ids(actions.volumeRelOutputs), 'channel,direction')
	assert.equal(ids(actions.panBalanceAbs), 'channel,target,value')
	assert.equal(ids(actions.scene), 'scene')
	assert.equal(ids(actions.softkey), 'target,action')
})

test('alle valg har gyldige standardverdier', () => {
	for (const [kind, defs] of [
		['action', actions],
		['feedback', feedbacks],
	]) {
		for (const [id, def] of Object.entries(defs)) {
			assert.ok(def.name, `${kind} ${id} mangler navn`)
			assert.equal(typeof def.callback, 'function')
			for (const o of def.options) {
				if (o.type === 'dropdown')
					assert.ok(
						o.choices.some((c) => c.id === o.default),
						`${kind} ${id}.${o.id}`,
					)
				if (o.type === 'multidropdown')
					for (const d of o.default)
						assert.ok(
							o.choices.some((c) => c.id === d),
							`${kind} ${id}.${o.id}`,
						)
				if (o.isVisible) assert.equal(typeof o.isVisible({ bus: 'master' }, o.isVisibleData), 'boolean')
			}
		}
	}
})

test('nivåvelgeren gir gyldig parameter for alle kombinasjoner med standardverdier', () => {
	const opts = Object.fromEntries(actions.fade.options.map((o) => [o.id, o.default]))
	assert.ok(resolveLevel(opts))
	for (const bus of actions.fade.options[0].choices.map((c) => c.id)) {
		assert.ok(resolveLevel({ ...opts, bus }), bus)
	}
	// FX1 -> FX1 finnes ikke
	assert.equal(resolveLevel({ bus: 'toFX1', channel: 'FX1' }), undefined)
})

test('presets peker på gyldige actions, feedbacks, valg og variabler', () => {
	assert.ok(Object.keys(presets).length > 100)
	for (const [id, p] of Object.entries(presets)) {
		assert.equal(p.type, 'button')
		assert.ok(p.category && p.name && p.style, id)
		assert.equal(typeof p.style.text, 'string')
		for (const m of p.style.text.matchAll(/\$\(cq:(\w+)\)/g)) assert.ok(varIds.has(m[1]), `${id}: variabel ${m[1]}`)
		for (const step of p.steps) {
			for (const a of [...step.down, ...step.up]) {
				const def = actions[a.actionId]
				assert.ok(def, `${id}: action ${a.actionId}`)
				for (const o of def.options) {
					const visible = !o.isVisible || o.isVisible(a.options, o.isVisibleData)
					if (visible && o.type !== 'static-text') assert.ok(o.id in a.options, `${id}: ${a.actionId}.${o.id}`)
					if (o.type === 'dropdown' && o.id in a.options && visible)
						assert.ok(
							o.choices.some((c) => c.id === a.options[o.id]),
							`${id}: ${a.actionId}.${o.id}=${a.options[o.id]}`,
						)
				}
			}
		}
		for (const f of p.feedbacks) {
			const def = feedbacks[f.feedbackId]
			assert.ok(def, `${id}: feedback ${f.feedbackId}`)
			for (const o of def.options) {
				const visible = !o.isVisible || o.isVisible(f.options, o.isVisibleData)
				if (visible) assert.ok(o.id in f.options, `${id}: ${f.feedbackId}.${o.id}`)
			}
		}
	}
})

test('konfigurasjonsfelter har unike ID-er og gyldige typer', () => {
	const ids = ConfigFields.map((f) => f.id)
	assert.equal(new Set(ids).size, ids.length)
	assert.ok(ids.includes('name_Ip1') && ids.includes('scene_100') && ids.includes('name_MGRP4'))
	assert.equal(ConfigFields.find((f) => f.id === 'name_Ip1').default, 'Kick')
	assert.equal(ConfigFields.find((f) => f.id === 'name_Ip4').default, 'Overhead H')
	const scene30 = ConfigFields.find((f) => f.id === 'scene_30')
	assert.equal(scene30.isVisible({ sceneCount: 20 }, scene30.isVisibleData), false)
	assert.equal(scene30.isVisible({ sceneCount: 40 }, scene30.isVisibleData), true)
	for (const f of ConfigFields) {
		assert.ok(['static-text', 'textinput', 'number', 'checkbox'].includes(f.type), f.id)
		// Companion sender isVisible som tekst: funksjonen kan ikke bruke variabler utenfra
		if (f.isVisible) assert.ok(!/MAX_SCENES|CHANNELS/.test(f.isVisible.toString()))
	}
})

test('variabel-ID-er er unike', () => {
	const defs = getVariableDefinitions(self)
	assert.equal(new Set(defs.map((d) => d.variableId)).size, defs.length)
})
