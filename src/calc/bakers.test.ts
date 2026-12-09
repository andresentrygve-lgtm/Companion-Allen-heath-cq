import { describe, expect, it } from 'vitest';
import { fromDoughWeight, fromFlour, fromPieces, levainBuild, roundGrams, scalePieces, statedForReal, totalPercent, type Formula } from './bakers';

const landbrod: Formula = {
  flours: [
    { type: 'Hvetemel', percent: 90 },
    { type: 'Sammalt hvete', percent: 10 },
  ],
  hydration: 75,
  salt: 2,
  levain: 20,
  levainHydration: 100,
  extras: [],
};

describe('bakerprosent', () => {
  it('summerer prosentene', () => {
    expect(totalPercent(landbrod)).toBe(197);
  });

  it('regner ut fra mel i hoveddeigen', () => {
    const b = fromFlour(landbrod, 1000);
    expect(b.water).toBe(750);
    expect(b.salt).toBe(20);
    expect(b.levain).toBe(200);
    expect(b.levainFlour).toBe(100);
    expect(b.levainWater).toBe(100);
    expect(b.totalDough).toBe(1970);
    expect(b.flours.map((f) => f.grams)).toEqual([900, 100]);
  });

  it('skiller oppgitt og reell hydrering (levainen regnes inn)', () => {
    const b = fromFlour(landbrod, 1000);
    expect(b.statedHydration).toBeCloseTo(75, 6);
    expect(b.realHydration).toBeCloseTo((850 / 1100) * 100, 6); // 77,27 %
    expect(b.realSalt).toBeCloseTo((20 / 1100) * 100, 6);
    expect(b.prefermentedFlour).toBeCloseTo((100 / 1100) * 100, 6);
  });

  it('tar hensyn til levainens hydrering', () => {
    const stiv = fromFlour({ ...landbrod, levainHydration: 50 }, 1000);
    expect(stiv.levainFlour).toBeCloseTo(133.33, 2);
    expect(stiv.levainWater).toBeCloseTo(66.67, 2);
    expect(stiv.realHydration).toBeCloseTo((816.67 / 1133.33) * 100, 1);
  });

  it('regner baklengs fra total deigvekt', () => {
    const b = fromDoughWeight(landbrod, 1970);
    expect(b.flour).toBeCloseTo(1000, 6);
    expect(b.totalDough).toBeCloseTo(1970, 6);
  });

  it('regner ut fra antall brød × vekt', () => {
    const b = fromPieces(landbrod, 2, 900);
    expect(b.totalDough).toBeCloseTo(1800, 6);
    expect(b.flour).toBeCloseTo(913.71, 2);
  });

  it('regner væske fra tillegg (melk, egg) inn i reell hydrering', () => {
    const boller: Formula = {
      flours: [{ type: 'Hvetemel', percent: 100 }],
      hydration: 0,
      salt: 1.5,
      levain: 20,
      levainHydration: 100,
      extras: [
        { name: 'Melk', percent: 50, water: 0.87 },
        { name: 'Sukker', percent: 10 },
      ],
    };
    const b = fromFlour(boller, 1000);
    expect(b.totalWater).toBeCloseTo(100 + 435, 6);
    expect(b.statedHydration).toBe(0);
    expect(b.realHydration).toBeCloseTo((535 / 1100) * 100, 6);
  });

  it('finner oppgitt hydrering for en ønsket reell hydrering', () => {
    const stated = statedForReal(landbrod, 80);
    const b = fromFlour({ ...landbrod, hydration: stated }, 1000);
    expect(b.realHydration).toBeCloseTo(80, 6);
    expect(stated).toBeCloseTo(78, 6);
  });

  it('normaliserer melblandinger som ikke summerer til 100', () => {
    const b = fromFlour({ ...landbrod, flours: [{ type: 'A', percent: 1 }, { type: 'B', percent: 3 }] }, 400);
    expect(b.flours.map((f) => f.grams)).toEqual([100, 300]);
    expect(b.flours.map((f) => f.percent)).toEqual([25, 75]);
  });
});

describe('levain-bygg', () => {
  it('fordeler etter forhold med buffer', () => {
    const l = levainBuild(200, [1, 5, 5], 10);
    expect(l.total).toBeCloseTo(220, 6);
    expect(l.starter).toBeCloseTo(20, 6);
    expect(l.flour).toBeCloseTo(100, 6);
    expect(l.water).toBeCloseTo(100, 6);
  });
  it('uten buffer', () => {
    const l = levainBuild(150, [1, 1, 1], 0);
    expect([l.starter, l.flour, l.water]).toEqual([50, 50, 50]);
  });
});

describe('skalering', () => {
  it('dobler og halverer antall brød', () => {
    expect(scalePieces(2, 900, 2)).toEqual({ pieces: 4, pieceWeight: 900 });
    expect(scalePieces(2, 900, 0.5)).toEqual({ pieces: 1, pieceWeight: 900 });
  });
  it('halverer vekten når antallet ikke kan halveres', () => {
    expect(scalePieces(1, 900, 0.5)).toEqual({ pieces: 1, pieceWeight: 450 });
    expect(scalePieces(3, 900, 0.5)).toEqual({ pieces: 3, pieceWeight: 450 });
  });
  it('runder gram fornuftig', () => {
    expect(roundGrams(19.96)).toBe(20);
    expect(roundGrams(7.33)).toBe(7.3);
    expect(roundGrams(812.6)).toBe(813);
  });
});
