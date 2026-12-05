#!/usr/bin/env node
// Lytteskript: kobler til CQ og skriver ut alt mikseren sender, med forklaring.
//
// Bruk:   node tools/lytt.js 192.168.1.50
//         node tools/lytt.js 192.168.1.50 --hent     (spør også om alle verdier)
//
// NB: Companion-modulen (og A&H MIDI Control) må være slått av mens dette kjører,
// fordi CQ bare tillater én tilkobling om gangen. Avslutt med Ctrl+C.

import * as net from 'node:net'

import { initialRequestOrder, paramByNumber } from '../params.js'
import { MIDI_PORT, MidiParser, formatDb, formatPan, nrpnGet, toHex, valueToDb } from '../protocol.js'

const host = process.argv[2]
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7)) || MIDI_PORT
const fetchAll = process.argv.includes('--hent')

if (!host) {
	console.log('Bruk: node tools/lytt.js <IP-adresse til CQ> [--hent] [--port=51325]')
	process.exit(1)
}

const ts = () => new Date().toISOString().slice(11, 23)

function describe(ev) {
	switch (ev.type) {
		case 'nrpn': {
			const p = paramByNumber(ev.msb, ev.lsb)
			const num = `${ev.msb.toString(16).padStart(2, '0')} ${ev.lsb.toString(16).padStart(2, '0')}`.toUpperCase()
			if (!p) return `NRPN ${num} (ukjent parameter) = ${ev.vc} ${ev.vf}`
			if (p.kind === 'mute') return `MUTE  ${p.label}: ${ev.vf === 1 ? 'PÅ' : 'av'}`
			if (p.kind === 'level')
				return `NIVÅ  ${p.label}${p.target ? ' → ' + p.target : ''}: ${formatDb(valueToDb(ev.value))} dB  (VC ${ev.vc.toString(16)} VF ${ev.vf.toString(16)})`
			return `PAN   ${p.label} → ${p.target}: ${formatPan(ev.value)}`
		}
		case 'program':
			return `*** PROGRAM CHANGE: scene ${ev.program + 1} (bank ${ev.bank ?? 'ikke sendt'}) ***`
		case 'note':
			return `NOTE ${ev.on ? 'på' : 'av'} ${ev.note.toString(16)} vel ${ev.velocity}`
		case 'nrpnInc':
		case 'nrpnDec':
			return `${ev.type} ${ev.msb.toString(16)} ${ev.lsb.toString(16)} data ${ev.data}`
		default:
			return `Annet: ${toHex(ev.bytes)}`
	}
}

const parser = new MidiParser((ev) => console.log(`${ts()}  ${describe(ev)}`))
const socket = net.connect(port, host)
let connectedAt = 0

socket.on('connect', async () => {
	connectedAt = Date.now()
	console.log(
		`${ts()}  Koblet til ${host}:${port}. Gjør endringer på mikseren (mute, fader, pan, bytt scene) og se hva som kommer.`,
	)
	if (fetchAll) {
		const list = initialRequestOrder()
		console.log(`${ts()}  Spør om ${list.length} verdier ...`)
		for (const p of list) {
			socket.write(Buffer.from(nrpnGet(p.msb, p.lsb)))
			await new Promise((r) => setTimeout(r, 20))
		}
		console.log(`${ts()}  Ferdig med å spørre.`)
	}
})
socket.on('data', (data) => {
	if (process.argv.includes('--raw')) console.log(`${ts()}  RÅ: ${toHex(data)}`)
	parser.push(data)
})
socket.on('error', (err) => {
	if (err.code === 'ECONNREFUSED')
		console.log(`${ts()}  Tilkobling nektet. Er en annen app (Companion, MIDI Control) allerede koblet til?`)
	else console.log(`${ts()}  Feil: ${err.message}`)
})
socket.on('close', () => {
	if (connectedAt && Date.now() - connectedAt < 3000)
		console.log(`${ts()}  Mikseren lukket forbindelsen med en gang – trolig er en annen app koblet til.`)
	else console.log(`${ts()}  Forbindelsen ble lukket.`)
	process.exit(0)
})
process.on('SIGINT', () => {
	socket.destroy()
	process.exit(0)
})
