// Ren protokoll-logikk for Allen & Heath CQ (MIDI Protocol V1.2, issue 4).
// Ingen avhengighet til Companion, slik at alt kan testes uten mikser.

export const MIDI_PORT = 51325

// 14-bit verdi (0–16383) fra Value Coarse (VC) og Value Fine (VF)
export function to14(vc, vf) {
	return ((vc & 0x7f) << 7) | (vf & 0x7f)
}

export function from14(value) {
	const v = Math.max(0, Math.min(16383, Math.round(value)))
	return { vc: v >> 7, vf: v & 0x7f }
}

// «Example Level Values» fra protokollen (side 15). Dette er de eneste
// offisielle støttepunktene. Mellom punktene interpoleres det lineært.
// [dB, VC, VF]
const LEVEL_POINTS_RAW = [
	[-89, 0x01, 0x40],
	[-85, 0x02, 0x00],
	[-80, 0x02, 0x40],
	[-75, 0x03, 0x40],
	[-70, 0x04, 0x00],
	[-65, 0x05, 0x00],
	[-60, 0x06, 0x00],
	[-55, 0x07, 0x00],
	[-50, 0x08, 0x00],
	[-45, 0x0c, 0x00],
	[-40, 0x0f, 0x40],
	[-38, 0x12, 0x40],
	[-36, 0x15, 0x40],
	[-35, 0x17, 0x00],
	[-34, 0x19, 0x00],
	[-33, 0x1a, 0x40],
	[-32, 0x1c, 0x00],
	[-31, 0x1d, 0x40],
	[-30, 0x1f, 0x00],
	[-29, 0x20, 0x40],
	[-28, 0x22, 0x00],
	[-27, 0x23, 0x40],
	[-26, 0x25, 0x00],
	[-25, 0x26, 0x40],
	[-24, 0x28, 0x40],
	[-23, 0x2a, 0x00],
	[-22, 0x2b, 0x40],
	[-21, 0x2d, 0x00],
	[-20, 0x2e, 0x40],
	[-19, 0x30, 0x00],
	[-18, 0x31, 0x40],
	[-17, 0x33, 0x00],
	[-16, 0x34, 0x40],
	[-15, 0x36, 0x00],
	[-14, 0x38, 0x00],
	[-13, 0x39, 0x40],
	[-12, 0x3b, 0x00],
	[-11, 0x3c, 0x40],
	[-10, 0x3e, 0x00],
	[-9, 0x41, 0x40],
	[-8, 0x44, 0x40],
	[-7, 0x48, 0x00],
	[-6, 0x4b, 0x00],
	[-5, 0x4e, 0x40],
	[-4, 0x52, 0x40],
	[-3, 0x56, 0x40],
	[-2, 0x5a, 0x00],
	[-1, 0x5e, 0x00],
	[0, 0x62, 0x00],
	[1, 0x65, 0x40],
	[2, 0x69, 0x00],
	[3, 0x6c, 0x40],
	[4, 0x70, 0x00],
	[5, 0x73, 0x40],
	[6, 0x75, 0x40],
	[7, 0x78, 0x00],
	[8, 0x7a, 0x40],
	[9, 0x7d, 0x00],
	[10, 0x7f, 0x40],
]

export const LEVEL_POINTS = LEVEL_POINTS_RAW.map(([db, vc, vf]) => ({ db, value: to14(vc, vf) }))
export const MIN_DB = LEVEL_POINTS[0].db // -89
export const MAX_DB = LEVEL_POINTS[LEVEL_POINTS.length - 1].db // +10
const MIN_VALUE = LEVEL_POINTS[0].value
const MAX_VALUE = LEVEL_POINTS[LEVEL_POINTS.length - 1].value

// 14-bit verdi -> dB (tall), eller -Infinity for -inf.
export function valueToDb(value) {
	if (value <= 0) return -Infinity
	if (value <= MIN_VALUE) return MIN_DB
	if (value >= MAX_VALUE) return MAX_DB
	for (let i = 1; i < LEVEL_POINTS.length; i++) {
		const a = LEVEL_POINTS[i - 1]
		const b = LEVEL_POINTS[i]
		if (value <= b.value) {
			return a.db + ((value - a.value) / (b.value - a.value)) * (b.db - a.db)
		}
	}
	return MAX_DB
}

// dB -> 14-bit verdi. Alt under -89 dB (og -Infinity) blir -inf (0).
export function dbToValue(db) {
	if (typeof db !== 'number' || Number.isNaN(db) || db < MIN_DB - 0.5) return 0
	if (db <= MIN_DB) return MIN_VALUE
	if (db >= MAX_DB) return MAX_VALUE
	for (let i = 1; i < LEVEL_POINTS.length; i++) {
		const a = LEVEL_POINTS[i - 1]
		const b = LEVEL_POINTS[i]
		if (db <= b.db) {
			return Math.round(a.value + ((db - a.db) / (b.db - a.db)) * (b.value - a.value))
		}
	}
	return MAX_VALUE
}

// Tekst for visning: "-inf", "-12.0", "+3.5", "0.0"
export function formatDb(db) {
	if (db === -Infinity || db === null || db === undefined || Number.isNaN(db)) return '-inf'
	const r = Math.round(db * 10) / 10
	if (r === 0) return '0.0'
	return (r > 0 ? '+' : '') + r.toFixed(1)
}

// Tekst fra brukeren -> dB. Godtar "-inf", "inf", "-12", "+3,5", "0".
export function parseDb(text) {
	if (typeof text === 'number') return text
	const t = String(text ?? '')
		.trim()
		.toLowerCase()
		.replace(',', '.')
		.replace(/db$/, '')
		.trim()
	if (t === '' || t === '-inf' || t === 'inf' || t === '-∞' || t === 'off') return -Infinity
	const n = Number(t)
	return Number.isFinite(n) ? n : null
}

// Pan: 00 00 = L100 %, 40 00 = senter, 7F 7F = R100 % (lineært, jf. side 15)
export const PAN_CENTER = 8192

export function valueToPanPercent(value) {
	// negativ = venstre, positiv = høyre, -100..100
	if (value < PAN_CENTER) return -((PAN_CENTER - value) / PAN_CENTER) * 100
	return ((value - PAN_CENTER) / (16383 - PAN_CENTER)) * 100
}

export function panPercentToValue(percent) {
	const p = Math.max(-100, Math.min(100, percent))
	if (p < 0) return Math.round(PAN_CENTER + (p / 100) * PAN_CENTER)
	return Math.round(PAN_CENTER + (p / 100) * (16383 - PAN_CENTER))
}

export function formatPan(value) {
	const p = Math.round(valueToPanPercent(value))
	if (p === 0) return 'CTR'
	return p < 0 ? `L${-p}%` : `R${p}%`
}

// ---------- Meldinger ut til mikseren ----------

export function nrpnSet(msb, lsb, vc, vf) {
	return [0xb0, 0x63, msb, 0xb0, 0x62, lsb, 0xb0, 0x06, vc, 0xb0, 0x26, vf]
}
export function nrpnSetValue(msb, lsb, value) {
	const { vc, vf } = from14(value)
	return nrpnSet(msb, lsb, vc, vf)
}
export function nrpnInc(msb, lsb) {
	return [0xb0, 0x63, msb, 0xb0, 0x62, lsb, 0xb0, 0x60, 0x00]
}
export function nrpnDec(msb, lsb) {
	return [0xb0, 0x63, msb, 0xb0, 0x62, lsb, 0xb0, 0x61, 0x00]
}
export function nrpnGet(msb, lsb) {
	return [0xb0, 0x63, msb, 0xb0, 0x62, lsb, 0xb0, 0x60, 0x7f]
}
export function muteSet(msb, lsb, on) {
	return nrpnSet(msb, lsb, 0x00, on ? 0x01 : 0x00)
}
export function sceneRecall(scene) {
	return [0xb0, 0x00, 0x00, 0xc0, (scene - 1) & 0x7f]
}
export function softKey(note, press) {
	return press ? [0x90, note, 0x7f] : [0x80, note, 0x00]
}

export function toHex(bytes) {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ')
}

// ---------- Tolking av innkommende strøm ----------

// Strømmende MIDI-parser. Tåler at meldinger deles over flere TCP-pakker,
// «running status» (utelatt statusbyte) og at MSB/LSB ikke sendes på nytt.
// Kaller onEvent med:
//   { type: 'nrpn', msb, lsb, vc, vf, value }       fullstendig verdi (etter VF)
//   { type: 'nrpnInc' | 'nrpnDec', msb, lsb, data }  (sjelden fra mikseren)
//   { type: 'program', program, bank }              Program Change
//   { type: 'note', on, note, velocity }
//   { type: 'other', bytes }
export class MidiParser {
	constructor(onEvent) {
		this.onEvent = onEvent
		this.status = null
		this.data = []
		this.nrpnMsb = null
		this.nrpnLsb = null
		this.coarse = null
		this.bank = null
	}

	push(chunk) {
		for (const byte of chunk) this.pushByte(byte)
	}

	pushByte(byte) {
		if (byte >= 0xf8) return // sanntidsmeldinger ignoreres
		if (byte & 0x80) {
			if (byte >= 0xf0) {
				// SysEx o.l. – ikke brukt av CQ, nullstill
				this.status = null
				this.data = []
				return
			}
			this.status = byte
			this.data = []
			return
		}
		if (this.status === null) return // data uten status: hopp over
		this.data.push(byte)
		const kind = this.status & 0xf0
		const needed = kind === 0xc0 || kind === 0xd0 ? 1 : 2
		if (this.data.length < needed) return
		const d = this.data
		this.data = [] // running status: behold this.status
		this.handle(kind, d)
	}

	handle(kind, d) {
		if (kind === 0xb0) {
			const [cc, val] = d
			switch (cc) {
				case 0x63:
					this.nrpnMsb = val
					this.coarse = null
					return
				case 0x62:
					this.nrpnLsb = val
					this.coarse = null
					return
				case 0x06:
					this.coarse = val
					return
				case 0x26:
					if (this.nrpnMsb !== null && this.nrpnLsb !== null) {
						const vc = this.coarse ?? 0
						this.onEvent({
							type: 'nrpn',
							msb: this.nrpnMsb,
							lsb: this.nrpnLsb,
							vc,
							vf: val,
							value: to14(vc, val),
						})
					}
					this.coarse = null
					return
				case 0x60:
				case 0x61:
					if (this.nrpnMsb !== null && this.nrpnLsb !== null) {
						this.onEvent({
							type: cc === 0x60 ? 'nrpnInc' : 'nrpnDec',
							msb: this.nrpnMsb,
							lsb: this.nrpnLsb,
							data: val,
						})
					}
					return
				case 0x00:
					this.bank = val
					return
				default:
					this.onEvent({ type: 'other', bytes: [0xb0, cc, val] })
					return
			}
		}
		if (kind === 0xc0) {
			this.onEvent({ type: 'program', program: d[0], bank: this.bank })
			return
		}
		if (kind === 0x90 || kind === 0x80) {
			this.onEvent({ type: 'note', on: kind === 0x90 && d[1] > 0, note: d[0], velocity: d[1] })
			return
		}
		this.onEvent({ type: 'other', bytes: [this.status, ...d] })
	}
}
