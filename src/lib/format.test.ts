import { describe, expect, it } from 'vitest';
import { greeting, longDate, grams } from './format';

describe('format', () => {
  it('hilser etter tid på døgnet', () => {
    expect(greeting(new Date(2026, 0, 1, 7))).toBe('God morgen');
    expect(greeting(new Date(2026, 0, 1, 13))).toBe('God dag');
    expect(greeting(new Date(2026, 0, 1, 20))).toBe('God kveld');
    expect(greeting(new Date(2026, 0, 1, 2))).toBe('God natt');
  });
  it('formaterer dato på norsk', () => {
    expect(longDate(new Date(2026, 11, 12))).toMatch(/^Lørdag 12\. desember$/);
  });
  it('runder gram', () => {
    expect(grams(1234.6).replace(/\s/g, ' ')).toBe('1 235');
  });
});

import { g, num, pct, relative, weekdayClock } from './format';
describe('tallformat', () => {
  it('bruker komma og mellomrom', () => {
    expect(num(1234.5, 1)).toBe('1 234,5');
    expect(g(812.6)).toBe('813');
    expect(g(7.33)).toBe('7,3');
    expect(pct(77.27)).toBe('77,3 %');
  });
  it('relativ tid', () => {
    expect(relative(135 * 60_000)).toBe('om 2 t 15 min');
    expect(relative(-3 * 3_600_000)).toBe('for 3 t siden');
    expect(relative(3 * 86_400_000)).toBe('om 3 døgn');
  });
  it('ukedag og klokke', () => {
    const now = new Date(2026, 11, 9, 12).getTime();
    expect(weekdayClock(new Date(2026, 11, 9, 18, 30).getTime(), now)).toBe('i dag 18:30');
    expect(weekdayClock(new Date(2026, 11, 10, 7).getTime(), now)).toBe('i morgen 07:00');
    expect(weekdayClock(new Date(2026, 11, 12, 10).getTime(), now)).toBe('lørdag 10:00');
  });
});
