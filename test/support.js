import { CqExtendedInstance } from '../instance.js'

// Lager en instans uten Companion: stubber metodene fra InstanceBase
export function makeInstance() {
	const inst = Object.create(CqExtendedInstance.prototype)
	inst.vars = {}
	inst.logs = []
	inst.checked = []
	inst.log = (level, msg) => inst.logs.push([level, msg])
	inst.updateStatus = (s, m) => (inst.status = [s, m])
	inst.setVariableDefinitions = (d) => (inst.varDefs = d)
	inst.setVariableValues = (v) => Object.assign(inst.vars, v)
	inst.setActionDefinitions = (a) => (inst.actions = a)
	inst.setFeedbackDefinitions = (f) => (inst.feedbacks = f)
	inst.setPresetDefinitions = (p) => (inst.presets = p)
	inst.checkFeedbacks = (...ids) => inst.checked.push(...ids)
	inst.parseVariablesInString = async (t) => t.replace(/\$\(test:(\w+)\)/g, (_, id) => String(inst.vars[id] ?? ''))
	Object.defineProperty(inst, 'label', { value: 'test' })
	return inst
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms))
export const run = (inst, id, options) => inst.actions[id].callback({ options })
export const fb = (inst, id, options) => inst.feedbacks[id].callback({ options })
