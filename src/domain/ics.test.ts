import { describe, expect, it } from 'vitest';
import { buildIcs, foldLine, icsDate, icsText } from './ics';

describe('ics', () => {
  it('formaterer UTC-tid', () => {
    expect(icsDate(Date.UTC(2026, 11, 12, 9, 5, 0))).toBe('20261212T090500Z');
  });

  it('escaper spesialtegn', () => {
    expect(icsText('Strekk, brett; 1/4\nVåte hender\\')).toBe('Strekk\\, brett\\; 1/4\\nVåte hender\\\\');
  });

  it('bretter lange linjer på 75 byte (UTF-8)', () => {
    const line = 'DESCRIPTION:' + 'æ'.repeat(60);
    const folded = foldLine(line);
    const parts = folded.split('\r\n');
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
    expect(parts.slice(1).every((p) => p.startsWith(' '))).toBe(true);
    expect(folded.replace(/\r\n /g, '')).toBe(line);
  });

  it('lager kalender med hendelser og varsler', () => {
    const ics = buildIcs(
      [
        { uid: 'a', start: Date.UTC(2026, 11, 12, 8), end: Date.UTC(2026, 11, 12, 9), title: 'Mat surdeigen', alarmMinutesBefore: 0 },
        { uid: 'b', start: Date.UTC(2026, 11, 12, 10), end: Date.UTC(2026, 11, 12, 10), title: 'Ferdig' },
      ],
      'Landbrød',
      Date.UTC(2026, 11, 9),
    );
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(1);
    expect(ics).toContain('TRIGGER:-PT0M');
    expect(ics).toContain('UID:a@levain');
    expect(ics).toContain('DTSTART:20261212T080000Z');
    // Hendelser uten varighet får minst ett minutt
    expect(ics).toContain('DTEND:20261212T100100Z');
    expect(ics).not.toMatch(/[^\r]\n/);
  });
});
