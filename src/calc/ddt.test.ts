import { describe, expect, it } from 'vitest';
import { waterAdvice, waterTemp } from './ddt';
import { bulkHours, bulkTable, dilution, formatHours, peakHours, tempFactor } from './fermentation';

describe('DDT – vanntemperatur', () => {
  it('med levain brukes ×4', () => {
    // 25 × 4 − (22 + 22 + 22 + 2) = 32
    expect(waterTemp({ desired: 25, room: 22, flour: 22, levain: 22, friction: 2 })).toBe(32);
  });
  it('uten levain brukes ×3', () => {
    // 25 × 3 − (22 + 20 + 2) = 31
    expect(waterTemp({ desired: 25, room: 22, flour: 20, friction: 2 })).toBe(31);
  });
  it('kjøkkenmaskin gir kaldere vann', () => {
    expect(waterTemp({ desired: 25, room: 22, flour: 22, levain: 24, friction: 12 })).toBe(20);
  });
  it('gir råd om vannet', () => {
    expect(waterAdvice(2)).toBe('is');
    expect(waterAdvice(10)).toBe('kaldt');
    expect(waterAdvice(30)).toBe('lunkent');
    expect(waterAdvice(36)).toBe('varmt');
    expect(waterAdvice(45)).toBe('for-varmt');
  });
});

describe('gjæringsmodell', () => {
  it('temperaturfaktor er 1 ved 24 °C og øker når det er kaldere', () => {
    expect(tempFactor(24)).toBe(1);
    expect(tempFactor(22)).toBeCloseTo(1.25, 6);
    expect(tempFactor(26)).toBeCloseTo(0.8, 6);
    expect(tempFactor(5)).toBe(tempFactor(15)); // klemmes
  });
  it('fortynning', () => {
    expect(dilution([1, 2, 2])).toBe(4);
    expect(dilution([1, 5, 5])).toBe(10);
  });
  it('estimerer topp ut fra forhold og temperatur', () => {
    expect(peakHours([1, 1, 1], 24)).toBeCloseTo(4, 6);
    expect(peakHours([1, 2, 2], 24)).toBeCloseTo(6.4, 6);
    expect(peakHours([1, 5, 5], 24)).toBeCloseTo(9.57, 2);
    expect(peakHours([1, 2, 2], 20)).toBeGreaterThan(peakHours([1, 2, 2], 26));
    expect(peakHours([1, 2, 2], 24, 1.2)).toBeCloseTo(7.68, 6);
  });
  it('bulkheving: 5 t ved 24 °C og 20 % levain', () => {
    expect(bulkHours(24, 20)).toBeCloseTo(5, 6);
    expect(bulkHours(22, 20)).toBeCloseTo(6.25, 6);
    expect(bulkHours(24, 10)).toBeGreaterThan(5);
    expect(bulkTable(20, [24, 26]).map((r) => r.hours)).toEqual([5, 4]);
  });
  it('formaterer timer', () => {
    expect(formatHours(5)).toBe('5 t');
    expect(formatHours(6.25)).toBe('6 t 15 min');
    expect(formatHours(0.5)).toBe('30 min');
  });
});
