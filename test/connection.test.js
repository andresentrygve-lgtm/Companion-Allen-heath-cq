import assert from 'node:assert/strict'
import * as net from 'node:net'
import { test } from 'node:test'

import { CqConnection } from '../connection.js'

function server(onSocket) {
	return new Promise((resolve) => {
		const srv = net.createServer(onSocket)
		srv.listen(0, '127.0.0.1', () => resolve(srv))
	})
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

test('kobler til, mottar NRPN og sender', async () => {
	const received = []
	const srv = await server((s) => {
		s.on('data', (d) => received.push(...d))
		// send i to biter for å teste oppdeling
		s.write(Buffer.from([0xb0, 0x63, 0x00, 0xb0, 0x62]))
		setTimeout(() => s.write(Buffer.from([0x00, 0xb0, 0x06, 0x00, 0xb0, 0x26, 0x01])), 20)
	})
	const conn = new CqConnection({ host: '127.0.0.1', port: srv.address().port })
	const events = []
	conn.on('midi', (e) => events.push(e))
	conn.connect()
	await wait(100)
	assert.equal(conn.status, 'ok')
	assert.equal(events.length, 1)
	assert.equal(events[0].vf, 1)
	assert.ok(conn.send([0xb0, 0x63, 0x00]))
	await wait(50)
	assert.deepEqual(received, [0xb0, 0x63, 0x00])
	conn.destroy()
	srv.close()
})

test('mikser som lukker straks = opptatt, og ny tilkobling forsøkes', async () => {
	let count = 0
	const srv = await server((s) => {
		count++
		s.destroy()
	})
	const conn = new CqConnection({ host: '127.0.0.1', port: srv.address().port, reconnectDelayMs: 100 })
	const statuses = []
	conn.on('status', (s) => statuses.push(s))
	conn.connect()
	await wait(350)
	assert.ok(statuses.includes('busy'))
	assert.ok(count >= 2, `forventet nye forsøk, fikk ${count}`)
	conn.destroy()
	srv.close()
})

test('nektet tilkobling gir status refused, aldri mer enn én socket', async () => {
	const srv = await server(() => {})
	const port = srv.address().port
	srv.close()
	await wait(20)
	const conn = new CqConnection({ host: '127.0.0.1', port, reconnectDelayMs: 50 })
	conn.connect()
	conn.connect() // dobbelt kall skal ikke gi to forbindelser
	await wait(200)
	assert.equal(conn.status, 'refused')
	conn.destroy()
	assert.equal(conn.socket, null)
})
