import { describe, expect, it } from 'vitest';
import { countdown } from './timers';

describe('nedtelling', () => {
  it('formaterer minutter og timer', () => {
    expect(countdown(65_000)).toBe('1:05');
    expect(countdown(3_930_000)).toBe('1:05:30');
    expect(countdown(-30_000)).toBe('0:30');
    expect(countdown(0)).toBe('0:00');
  });
});
