import { describe, expect, it } from 'vitest';
import { PRESETS } from '@/config/recipes';
import type { Bake, BakeStep } from '@/db/types';
import { actualSpan, bakeFacts, compareFacts, plannedSpan } from './journal';

const MIN = 60_000;
const T0 = new Date(2026, 11, 12, 8, 0).getTime();
const step = (kind: BakeStep['kind'], start: number, end: number, extra: Partial<BakeStep> = {}): BakeStep => ({
  kind, label: kind, minutes: end - start, plannedStart: T0 + start * MIN, plannedEnd: T0 + end * MIN, ...extra,
});

const steps: BakeStep[] = [
  step('elte', 0, 30, { startedAt: T0, doneAt: T0 + 30 * MIN }),
  step('strekk', 30, 150, { doneAt: T0 + 160 * MIN }),
  step('bulk', 150, 330, { doneAt: T0 + 400 * MIN }),
  step('kald', 330, 1050),
  step('forvarme', 1005, 1050, { parallel: true }),
  step('steke', 1050, 1095),
];

describe('dagbok-tider', () => {
  it('faktisk tid fra forrige stegs ferdigtid til siste ferdigtid', () => {
    expect(actualSpan(steps, ['strekk', 'bulk'])).toBe(370);
  });
  it('ufullførte steg gir undefined', () => {
    expect(actualSpan(steps, ['kald'])).toBeUndefined();
  });
  it('planlagt tid ignorerer parallelle steg', () => {
    expect(plannedSpan(steps, ['strekk', 'bulk'])).toBe(300);
    expect(plannedSpan(steps, ['kald', 'forvarme'])).toBe(720);
  });
});

describe('nøkkeltall', () => {
  const p = PRESETS.find((x) => x.id === 'preset-landbrod')!;
  const { id: _id, ...recipe } = p;
  const bake = {
    id: 'b', createdAt: 0, updatedAt: 0, rev: 1,
    recipe, pieces: 2, pieceWeight: 900, readyAt: T0, roomTemp: 22, fridgeTemp: 4, steps, status: 'ferdig',
  } as unknown as Bake;

  it('bruker faktisk tid når den finnes, ellers planlagt', () => {
    const f = Object.fromEntries(bakeFacts(bake).map((x) => [x.key, x.value]));
    expect(f.mengde).toBe('2 × 900 g');
    expect(f.bulk).toBe('6 t 10 min');
    expect(f.kald).toBe('12 t');
    expect(f.romtemp).toBe('22 °C');
  });

  it('sammenligning markerer forskjeller', () => {
    const a = bakeFacts(bake);
    const b = bakeFacts({ ...bake, roomTemp: 24 });
    const rows = compareFacts(a, b);
    expect(rows.find((r) => r.key === 'romtemp')).toMatchObject({ a: '22 °C', b: '24 °C', differs: true });
    expect(rows.find((r) => r.key === 'mengde')?.differs).toBe(false);
    expect(rows.find((r) => r.key === 'kald')?.label).toBe('Kald heving');
  });

  it('nesten null faktisk tid (alt avkrysset på slutten) faller tilbake til planen', () => {
    const quick = steps.map((s) => ({ ...s, startedAt: s.startedAt && T0, doneAt: s.doneAt && T0 + MIN }));
    const f = Object.fromEntries(bakeFacts({ ...bake, steps: quick }).map((x) => [x.key, x.value]));
    expect(f.bulk).toBe('5 t');
  });
});
