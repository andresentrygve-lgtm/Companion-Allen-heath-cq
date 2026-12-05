import { combineRgb } from '@companion-module/base'

import { MUTE_LABELS, muteParam } from './params.js'

export function getFeedbackDefinitions(self) {
	return {
		mute: {
			type: 'boolean',
			name: 'Mute',
			description:
				'Sann når valgt kanal/utgang/FX/DCA/mute-gruppe er mutet (DCA og mute-grupper fra modulens egen status)',
			defaultStyle: { bgcolor: combineRgb(200, 0, 0), color: combineRgb(255, 255, 255) },
			options: [
				{
					type: 'dropdown',
					id: 'channel',
					label: 'Kanal',
					default: MUTE_LABELS[0],
					choices: MUTE_LABELS.map((l) => ({ id: l, label: l })),
				},
			],
			callback: (feedback) => !!self.getValue(muteParam(feedback.options.channel)),
		},
		sceneActive: {
			type: 'boolean',
			name: 'Scene active',
			description: 'Sann når valgt scene er den sist hentede',
			defaultStyle: { bgcolor: combineRgb(0, 150, 0), color: combineRgb(255, 255, 255) },
			options: [{ type: 'number', id: 'scene', label: 'Scene', min: 1, max: 100, default: 1 }],
			callback: (feedback) => self.currentScene == feedback.options.scene,
		},
		connectionState: {
			type: 'boolean',
			name: 'Tilkobling: ikke tilkoblet / opptatt',
			description: 'Sann når modulen ikke er tilkoblet mikseren (eller valgt tilstand)',
			defaultStyle: { bgcolor: combineRgb(255, 140, 0), color: combineRgb(0, 0, 0) },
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
