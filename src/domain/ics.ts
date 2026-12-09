/**
 * Kalenderfil (.ics, RFC 5545) med påminnelser.
 *
 * Hvorfor: varsler fra en PWA på iPhone er upålitelige når appen er lukket. Kalenderen på
 * telefonen varsler alltid. Hvert steg blir en hendelse med et varsel (VALARM) ved start.
 */

export interface IcsEvent {
  uid: string;
  start: number;
  end: number;
  title: string;
  description?: string;
  /** Minutter før start varselet skal komme (0 = ved start). Utelat for ingen varsel. */
  alarmMinutesBefore?: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** UTC-tid i iCalendar-format: 20261212T090000Z */
export function icsDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Escaping av tekst: \ ; , og linjeskift. */
export function icsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Bretter linjer på 75 oktetter (UTF-8), med CRLF + mellomrom. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // fortsettelseslinjer starter med et mellomrom
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function buildIcs(events: IcsEvent[], calendarName = 'Levain', now = Date.now()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Levain//Surdeig//NO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsText(calendarName)}`];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@levain`,
      `DTSTAMP:${icsDate(now)}`,
      `DTSTART:${icsDate(e.start)}`,
      `DTEND:${icsDate(Math.max(e.end, e.start + 60_000))}`,
      `SUMMARY:${icsText(e.title)}`,
    );
    if (e.description) lines.push(`DESCRIPTION:${icsText(e.description)}`);
    if (e.alarmMinutesBefore !== undefined) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(e.title)}`, `TRIGGER:-PT${Math.max(0, Math.round(e.alarmMinutesBefore))}M`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/**
 * Åpner kalenderfilen. På iPhone viser Safari «Legg til i kalender» for .ics-filer.
 * Deling brukes ikke her: delingsarket gir ikke valget om å legge til i Kalender.
 */
export function openIcs(ics: string, filename: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
