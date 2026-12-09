import { describe, expect, it } from 'vitest';
import type { Feeding } from '@/db/types';
import {
  factorText,
  gramsFor,
  learnFromHistory,
  learnPeakFactor,
  modelPeakHours,
  predictedPeakAt,
  ratioForHydration,
  starterStatus,
  suggestFeeding,
} from './starter';

const H = 3_600_000;
const T0 = new Date(2026, 11, 9, 8).getTime();
const feeding = (over: Partial<Feeding> = {}): Feeding => ({
  id: 'f',
  createdAt: '',
  updatedAt: '',
  rev: 1,
  starterId: 's',
  at: T0,
  ratio: [1, 2, 2],
  starterGrams: 20,
  flourGrams: 40,
  waterGrams: 40,
  flour: 'Hvete',
  roomTemp: 24,
  ...over,
});
const benk = { location: 'benk' as const };

describe('estimert topp', () => {
  it('1:2:2 ved 24 °C ≈ 6,4 t', () => {
    expect(modelPeakHours(feeding())).toBeCloseTo(6.4, 6);
    expect(predictedPeakAt(feeding())).toBe(T0 + 6.4 * H);
  });
  it('personlig faktor forskyver toppen', () => {
    expect(predictedPeakAt(feeding(), { peakFactor: 0.5 })).toBe(T0 + 3.2 * H);
  });
});

describe('læring fra logger', () => {
  it('første observasjon setter faktoren direkte', () => {
    expect(learnPeakFactor(undefined, feeding(), T0 + 3.2 * H)).toBeCloseTo(0.5, 6);
  });
  it('senere observasjoner glattes', () => {
    // 1 → 0,65·1 + 0,35·2 = 1,35
    expect(learnPeakFactor(1, feeding(), T0 + 12.8 * H)).toBeCloseTo(1.35, 6);
  });
  it('begrenses til fornuftige verdier', () => {
    expect(learnPeakFactor(undefined, feeding(), T0 + 100 * H)).toBe(2.5);
    expect(learnPeakFactor(undefined, feeding(), T0 + 0.1 * H)).toBe(0.4);
    expect(learnPeakFactor(1.2, feeding(), T0 - H)).toBe(1.2);
  });
  it('lærer fra hele historikken i rekkefølge', () => {
    const a = feeding({ id: 'a', at: T0, peakAt: T0 + 3.2 * H });
    const b = feeding({ id: 'b', at: T0 + 24 * H, peakAt: T0 + 24 * H + 6.4 * H });
    const c = feeding({ id: 'c', at: T0 + 48 * H }); // uten topp – ignoreres
    expect(learnFromHistory([c, b, a])).toBeCloseTo(0.5 * 0.65 + 1 * 0.35, 6);
    expect(learnFromHistory([c])).toBeUndefined();
  });
  it('forklarer faktoren', () => {
    expect(factorText(1.02)).toBe('Følger modellen godt');
    expect(factorText(0.8)).toBe('20 % raskere enn modellen');
    expect(factorText(1.3)).toBe('30 % tregere enn modellen');
  });
});

describe('helsestatus', () => {
  it('ny surdeig uten mating', () => {
    expect(starterStatus(benk, undefined, T0, 7).state).toBe('ny');
  });
  it('stiger, på topp og sulten på benken', () => {
    expect(starterStatus(benk, feeding(), T0 + 2 * H, 7).state).toBe('stiger');
    expect(starterStatus(benk, feeding(), T0 + 6.4 * H, 7).state).toBe('topp');
    expect(starterStatus(benk, feeding(), T0 + 12 * H, 7).state).toBe('sulten');
  });
  it('markert topp overstyrer modellen', () => {
    const f = feeding({ peakAt: T0 + 3 * H });
    expect(starterStatus(benk, f, T0 + 3.5 * H, 7).state).toBe('topp');
    expect(starterStatus(benk, f, T0 + 6 * H, 7).state).toBe('sulten');
  });
  it('sover i kjøleskapet og trenger mat etter N dager', () => {
    const kj = { location: 'kjoleskap' as const };
    expect(starterStatus(kj, feeding(), T0 + 3 * 24 * H, 7).state).toBe('sover');
    expect(starterStatus(kj, feeding(), T0 + 7 * 24 * H, 7).state).toBe('sover-sulten');
  });
});

describe('forslag til mating', () => {
  it('foreslår forrige forhold og mengde', () => {
    const s = suggestFeeding(feeding({ ratio: [1, 5, 5], starterGrams: 10, flour: 'Rug' }), { flour: 'Hvete', hydration: 100 });
    expect(s).toEqual({ ratio: [1, 5, 5], starterGrams: 10, flourGrams: 50, waterGrams: 50, flour: 'Rug' });
  });
  it('første gang: 1:2:2 med 20 g', () => {
    expect(suggestFeeding(undefined, { flour: 'Hvete', hydration: 100 })).toMatchObject({ ratio: [1, 2, 2], flourGrams: 40, waterGrams: 40 });
  });
  it('regner gram og hydrering', () => {
    expect(gramsFor([1, 3, 3], 25)).toEqual({ flourGrams: 75, waterGrams: 75 });
    expect(ratioForHydration([1, 2], 80)).toEqual([1, 2, 1.6]);
  });
});
