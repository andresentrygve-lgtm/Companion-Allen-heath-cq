// TCP-forbindelse til CQ (MIDI over TCP). Garanterer at det aldri finnes mer enn
// én åpen socket, siden CQ bare tillater én TCP/IP MIDI-forbindelse om gangen.

import { EventEmitter } from 'node:events'
import * as net from 'node:net'

import { MidiParser, toHex } from './protocol.js'

const CONNECT_TIMEOUT_MS = 5000
// Lukker mikseren forbindelsen så raskt etter tilkobling, er den trolig opptatt
const BUSY_WINDOW_MS = 3000

// status: 'connecting' | 'ok' | 'busy' | 'refused' | 'error' | 'disconnected'
export class CqConnection extends EventEmitter {
	constructor({ host, port, autoReconnect = true, reconnectDelayMs = 5000, log = () => {} }) {
		super()
		this.host = host
		this.port = port
		this.autoReconnect = autoReconnect
		this.reconnectDelayMs = reconnectDelayMs
		this.log = log
		this.socket = null
		this.reconnectTimer = null
		this.destroyed = false
		this.connectedAt = 0
		this.established = false
		this.status = 'disconnected'
		this.lastStatusKey = null
		this.parser = new MidiParser((ev) => this.emit('midi', ev))
	}

	get isConnected() {
		return this.status === 'ok' && this.socket !== null && !this.socket.destroyed
	}

	setStatus(status, message) {
		this.status = status
		this.emit('status', status, message)
	}

	// Logger bare når feilen endrer seg, så loggen ikke fylles opp hvert 5. sekund
	logOnce(level, key, message) {
		if (this.lastStatusKey === key) {
			this.log('debug', message)
		} else {
			this.lastStatusKey = key
			this.log(level, message)
		}
	}

	connect() {
		if (this.destroyed) return
		this.clearReconnect()
		this.closeSocket()

		if (!this.host) {
			this.setStatus('error', 'Ingen IP-adresse er satt i konfigurasjonen')
			return
		}

		this.parser = new MidiParser((ev) => this.emit('midi', ev))
		this.established = false
		this.setStatus('connecting')
		const socket = new net.Socket()
		this.socket = socket
		socket.setNoDelay(true)
		socket.setKeepAlive(true, 5000)
		socket.setTimeout(CONNECT_TIMEOUT_MS)

		socket.on('timeout', () => {
			if (socket !== this.socket) return
			if (this.status === 'connecting') {
				this.logOnce(
					'error',
					'timeout',
					`Fikk ikke kontakt med CQ på ${this.host}:${this.port} (tidsavbrudd). Sjekk IP og nettverk.`,
				)
				this.setStatus('error', 'Tidsavbrudd – sjekk IP og nettverk')
				socket.destroy()
			}
		})

		socket.connect(this.port, this.host, () => {
			if (socket !== this.socket) return
			socket.setTimeout(0)
			this.connectedAt = Date.now()
			this.established = true
			this.lastStatusKey = 'ok'
			this.log('info', `Koblet til CQ på ${this.host}:${this.port}`)
			this.setStatus('ok')
			this.emit('connected')
		})

		socket.on('data', (data) => {
			if (socket !== this.socket) return
			this.emit('raw', data)
			this.parser.push(data)
		})

		socket.on('error', (err) => {
			if (socket !== this.socket) return
			if (err.code === 'ECONNREFUSED') {
				this.logOnce(
					'error',
					'refused',
					`CQ på ${this.host}:${this.port} nektet tilkobling. Vanligvis betyr det at en annen app (f.eks. A&H MIDI Control eller en annen Companion) allerede er koblet til via MIDI – bare én kan være tilkoblet om gangen.`,
				)
				this.setStatus('refused', 'Tilkobling nektet – en annen app er trolig koblet til')
			} else if (err.code === 'EHOSTUNREACH' || err.code === 'ENETUNREACH') {
				this.logOnce('error', err.code, `Finner ikke CQ på ${this.host} (${err.code}). Sjekk IP-adresse og nettverk.`)
				this.setStatus('error', `Nettverksfeil: ${err.code}`)
			} else {
				this.logOnce('error', err.code || err.message, `Feil på forbindelsen til CQ: ${err.message}`)
				this.setStatus('error', err.message)
			}
		})

		socket.on('close', () => {
			if (socket !== this.socket) return
			this.socket = null
			const wasOk = this.established
			this.established = false
			if (wasOk && Date.now() - this.connectedAt < BUSY_WINDOW_MS) {
				this.logOnce(
					'error',
					'busy',
					'CQ lukket forbindelsen rett etter tilkobling. Trolig er en annen app (f.eks. A&H MIDI Control eller en annen Companion) allerede koblet til via MIDI.',
				)
				this.setStatus('busy', 'Opptatt – en annen app er trolig koblet til')
			} else if (wasOk) {
				this.lastStatusKey = 'closed'
				this.log('warn', 'Forbindelsen til CQ ble brutt')
				this.setStatus('disconnected', 'Forbindelsen ble brutt')
			} else if (this.status === 'connecting' || this.status === 'ok') {
				this.setStatus('disconnected', 'Ikke tilkoblet')
			}
			this.emit('disconnected')
			this.scheduleReconnect()
		})
	}

	scheduleReconnect() {
		if (this.destroyed || !this.autoReconnect || this.reconnectTimer) return
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null
			this.log('debug', 'Prøver å koble til CQ på nytt')
			this.connect()
		}, this.reconnectDelayMs)
	}

	clearReconnect() {
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer)
			this.reconnectTimer = null
		}
	}

	closeSocket() {
		if (this.socket) {
			const s = this.socket
			this.socket = null
			s.removeAllListeners()
			s.on('error', () => {})
			s.destroy()
		}
	}

	send(bytes) {
		if (!this.isConnected) return false
		this.emit('sent', bytes)
		this.socket.write(Buffer.from(bytes))
		return true
	}

	destroy() {
		this.destroyed = true
		this.clearReconnect()
		this.closeSocket()
		this.setStatus('disconnected')
		this.removeAllListeners()
	}
}

export { toHex }
