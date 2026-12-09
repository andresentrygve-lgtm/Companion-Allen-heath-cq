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
