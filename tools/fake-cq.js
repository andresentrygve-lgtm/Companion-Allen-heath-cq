// Enkel simulert CQ-mikser for tester (og manuell prøving uten mikser).
// Etterligner også de kjente feilene: GET på DCA/mute-gruppe-mute svarer alltid «av»,
// og toggle (inkrement) virker ikke på DCA/mute-grupper.
//   node tools/fake-cq.js [port]

import * as net from 'node:net'

import { paramByNumber } from '../params.js'
import { MidiParser, dbToValue, from14, muteSet, nrpnSet } from '../protocol.js'

export function createFakeCq() {
	const values = new Map() // number -> 14-bit verdi / 0|1 for mute
	const received = [] // parsede hendelser mottatt
	let client = null

	const get = (p) => {
		if (values.has(p.number)) return values.get(p.number)
		if (p.kind === 'mute') return 0
		if (p.kind === 'pan') return 8192
		return dbToValue(0)
	}

	const reply = (p) => {
		if (!client) return
		if (p.kind === 'mute') {
			const on = p.internal ? false : get(p) === 1 // feil i mikseren
			client.write(Buffer.from(muteSet(p.msb, p.lsb, on)))
		} else {
			const { vc, vf } = from14(get(p))
			client.write(Buffer.from(nrpnSet(p.msb, p.lsb, vc, vf)))
		}
	}

	const server = net.createServer((socket) => {
		if (client) {
			socket.destroy() // bare én tilkobling
			return
		}
		client = socket
		const parser = new MidiParser((ev) => {
			received.push(ev)
			if (ev.type !== 'nrpn' && ev.type !== 'nrpnInc' && ev.type !== 'nrpnDec') return
			const p = paramByNumber(ev.msb, ev.lsb)
			if (!p) return
			if (ev.type === 'nrpnInc' && ev.data === 0x7f) return reply(p) // GET
			if (ev.type === 'nrpn') {
				values.set(p.number, p.kind === 'mute' ? ev.vf & 1 : ev.value)
			} else if (p.kind === 'mute') {
				if (!p.internal) values.set(p.number, get(p) ? 0 : 1)
			}
		})
		socket.on('data', (d) => parser.push(d))
		socket.on('close', () => {
			if (client === socket) client = null
		})
		socket.on('error', () => {})
	})

	return {
		server,
		values,
		received,
		listen: (port = 0) => new Promise((r) => server.listen(port, '127.0.0.1', () => r(server.address().port))),
		// Simulerer at noen endrer noe på selve mikseren
		localChange(param, value) {
			values.set(param.number, value)
			if (client) {
				if (param.kind === 'mute') client.write(Buffer.from(muteSet(param.msb, param.lsb, !!value)))
				else {
					const { vc, vf } = from14(value)
					client.write(Buffer.from(nrpnSet(param.msb, param.lsb, vc, vf)))
				}
			}
		},
		sendRaw(bytes) {
			client?.write(Buffer.from(bytes))
		},
		disconnectClient() {
			client?.destroy()
			client = null
		},
		close() {
			client?.destroy()
			server.close()
		},
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const cq = createFakeCq()
	cq.listen(Number(process.argv[2]) || 51325).then((port) => console.log(`Simulert CQ lytter på port ${port}`))
}
