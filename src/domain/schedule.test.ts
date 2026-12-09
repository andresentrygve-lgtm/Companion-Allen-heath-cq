import { describe, expect, it } from 'vitest';
import { PRESETS } from '@/config/recipes';
import type { StepTemplate } from '@/db/types';
import { actionsOf, currentIndex, durations, earliestReady, isNight, planBake, shiftFrom, totalMinutes } from './schedule';

const MIN = 60_000;
const landbrod = PRESETS.find((p) => p.id === 'preset-landbrod')!;
const rug = PRESETS.find((p) => p.id === 'preset-rugbrod')!;
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const SAT_10 = at(12, 10);

const simple = {
  levainRatio: [1, 2, 2] as [number, number, number],
  steps: [
    { kind: 'mate', label: 'Lag levain', minutes: 0 },
    { kind: 'elte', label: 'Elt', minutes: 30 },
    { kind: 'strekk', label: 'S&F', minutes: 120, rounds: 4, intervalMinutes: 30 },
    { kind: 'bulk', label: 'Bulk', minutes: 300 },
    { kind: 'forme', label: 'Form', minutes: 30 },
    { kind: 'kald', label: 'Kald', minutes: 720, flexMin: 480, flexMax: 1080 },
    { kind: 'forvarme', label: 'Forvarm', minutes: 45, parallel: true },
    { kind: 'steke', label: 'Stek', minutes: 45 },
    { kind: 'avkjole', label: 'Avkjøl', minutes: 60 },
  ] as StepTemplate[],
};

describe('varigheter', () => {
  it('ved 24 °C', () => {
    const d = durations({ recipe: simple, roomTemp: 24 });
    expect(d[0]).toBe(384); // 6,4 t levain 1:2:2
    expect(d[2]).toBe(120); // 4 × 30 min
    expect(d[3]).toBe(180); // 300 − 120 brukt på strekk og brett
    expect(d[5]).toBe(720);
  });
  it('kaldere rom gir lengre levain og bulk, men samme strekk og brett', () => {
    const d = durations({ recipe: simple, roomTemp: 20 });
    expect(d[0]).toBe(600); // 384 × 1,5625
    expect(d[2]).toBe(120);
    expect(d[3]).toBe(Math.round(300 * 1.5625 - 120));
  });
  it('personlig faktor påvirker bare levainen', () => {
    const d = durations({ recipe: simple, roomTemp: 24, peakFactor: 0.5 });
    expect(d[0]).toBe(192);
    expect(d[3]).toBe(180);
  });
  it('berikede deiger hever saktere', () => {
    const d = durations({ recipe: { ...simple, fermentFactor: 1.5 }, roomTemp: 24 });
    expect(d[3]).toBe(450 - 120);
  });
});

describe('baklengs plan', () => {
  it('steking slutter ved ferdig-tid, og stegene henger sammen', () => {
    const p = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24, avoidNight: false });
    const stek = p.steps[7];
    expect(stek.plannedEnd).toBe(SAT_10);
    expect(stek.plannedStart).toBe(SAT_10 - 45 * MIN);
    // Sammenhengende kjede (bortsett fra parallell forvarming)
    const chain = p.steps.filter((s) => !s.parallel);
    for (let i = 1; i < chain.length; i++) expect(chain[i].plannedStart).toBe(chain[i - 1].plannedEnd);
    // Forvarming slutter når stekingen starter
    expect(p.steps[6].plannedEnd).toBe(stek.plannedStart);
    expect(p.steps[6].plannedStart).toBe(stek.plannedStart - 45 * MIN);
    // Avkjøling etter ferdig
    expect(p.steps[8].plannedStart).toBe(SAT_10);
    expect(p.start).toBe(p.steps[0].plannedStart);
  });

  it('strekk og brett gir én handling per runde', () => {
    const p = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24, avoidNight: false });
    const sf = p.actions.filter((a) => a.label.startsWith('Strekk og brett'));
    expect(sf.map((a) => a.label)).toEqual(['Strekk og brett 1/4', 'Strekk og brett 2/4', 'Strekk og brett 3/4', 'Strekk og brett 4/4']);
    expect(sf[1].at - sf[0].at).toBe(30 * MIN);
  });

  it('flytter kald heving for å unngå nattsteg', () => {
    // Ferdig lørdag 07:00 med standard 12 t kald heving ville gitt forming ca. kl. 18:15 og levain kl. 05:00 – om natta.
    const fixed = planBake({ recipe: simple, readyAt: at(12, 7), roomTemp: 24, avoidNight: false });
    expect(fixed.nightActions).toBeGreaterThan(0);
    const smart = planBake({ recipe: simple, readyAt: at(12, 7), roomTemp: 24 });
    expect(smart.nightActions).toBeLessThan(fixed.nightActions);
    expect(smart.coldMinutes).toBeGreaterThanOrEqual(480);
    expect(smart.coldMinutes).toBeLessThanOrEqual(1080);
    expect(smart.steps[7].plannedEnd).toBe(at(12, 7));
  });

  it('beholder standard kald heving når den ikke gir nattsteg', () => {
    const p = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24 });
    if (p.nightActions === 0) expect(p.coldMinutes).toBe(720);
  });

  it('grunnoppskrifter gir gyldige planer', () => {
    for (const r of PRESETS) {
      const p = planBake({ recipe: r, readyAt: SAT_10, roomTemp: 22 });
      expect(p.steps.every((s) => Number.isFinite(s.plannedStart) && s.plannedEnd >= s.plannedStart)).toBe(true);
      const stek = p.steps.find((s) => s.kind === 'steke');
      if (stek) expect(stek.plannedEnd).toBe(SAT_10);
    }
  });

  it('rugbrød uten kald heving: kald rom gir tidligere start', () => {
    const warm = planBake({ recipe: rug, readyAt: SAT_10, roomTemp: 26 });
    const cold = planBake({ recipe: rug, readyAt: SAT_10, roomTemp: 19 });
    expect(cold.start).toBeLessThan(warm.start);
  });

  it('landbrød ved 22 °C tar rundt et døgn', () => {
    const t = totalMinutes({ recipe: landbrod, roomTemp: 22 }) / 60;
    expect(t).toBeGreaterThan(20);
    expect(t).toBeLessThan(30);
  });
});

describe('tidligst ferdig og forskyving', () => {
  it('tidligst ferdig rundes opp til kvarter', () => {
    const now = at(9, 8, 7);
    const r = earliestReady({ recipe: simple, roomTemp: 24 }, now);
    expect((r - now) / MIN).toBeGreaterThanOrEqual(totalMinutes({ recipe: simple, roomTemp: 24 }));
    expect(new Date(r).getMinutes() % 15).toBe(0);
  });

  it('kald heving tar opp forsinkelsen, så ferdig-tiden holder', () => {
    const p = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24, avoidNight: false });
    const steps = p.steps.map((s, i) => (i === 0 ? { ...s, doneAt: s.plannedEnd + 30 * MIN } : s));
    const now = steps[1].plannedStart + 30 * MIN;
    const shifted = shiftFrom(steps, 1, now);
    expect(shifted[1].plannedStart).toBe(now);
    expect(shifted[4].plannedEnd).toBe(steps[4].plannedEnd + 30 * MIN); // forming senere
    expect(shifted[5].plannedEnd).toBe(steps[5].plannedEnd); // kald heving slutter som før
    expect(shifted[5].minutes).toBe(720 - 30);
    expect(shifted[7].plannedEnd).toBe(SAT_10);
    expect(shifted[0]).toBe(steps[0]);
  });

  it('uten kald heving (eller utenfor fleks) flyttes hele resten', () => {
    const p = planBake({ recipe: rug, readyAt: SAT_10, roomTemp: 24, avoidNight: false });
    const now = p.steps[1].plannedStart - 20 * MIN;
    const shifted = shiftFrom(p.steps, 1, now);
    const stek = shifted.findIndex((s) => s.kind === 'steke');
    expect(shifted[stek].plannedEnd).toBe(SAT_10 - 20 * MIN);

    const p2 = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24, avoidNight: false });
    const late = shiftFrom(p2.steps, 1, p2.steps[1].plannedStart + 6 * 60 * MIN); // 6 t forsinket > fleks
    expect(late[7].plannedEnd).toBe(SAT_10 + 6 * 60 * MIN);
  });

  it('finner steget hun holder på med', () => {
    const p = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24 });
    expect(currentIndex(p.steps)).toBe(0);
    const done = p.steps.map((s, i) => (i < 6 ? { ...s, doneAt: 1 } : s));
    expect(currentIndex(done)).toBe(7); // hopper over parallell forvarming
  });

  it('nattvindu', () => {
    expect(isNight(at(9, 23, 30))).toBe(true);
    expect(isNight(at(9, 3))).toBe(true);
    expect(isNight(at(9, 6, 29))).toBe(true);
    expect(isNight(at(9, 6, 30))).toBe(false);
    expect(isNight(at(9, 14))).toBe(false);
  });

  it('handlinger er sortert', () => {
    const p = planBake({ recipe: simple, readyAt: SAT_10, roomTemp: 24 });
    const a = actionsOf(p.steps);
    for (let i = 1; i < a.length; i++) expect(a[i].at).toBeGreaterThanOrEqual(a[i - 1].at);
  });
});
