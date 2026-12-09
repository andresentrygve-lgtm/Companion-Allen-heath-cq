/**
 * Bakerprosent-kalkulator.
 *
 * Konvensjon (vanlig for hjemmebakere): alle prosenter er relative til MELET I HOVEDDEIGEN.
 * Levainen er en egen ingrediens med egen hydrering. Derfor finnes to hydreringer:
 *
 *  - oppgitt hydrering = vann i hoveddeigen / mel i hoveddeigen
 *  - reell hydrering   = (vann + vannet i levainen + væske i tillegg) / (mel + melet i levainen)
 *
 * Eksempel: 1000 g mel, 750 g vann, 200 g levain (100 %) → oppgitt 75 %, reell 850/1100 = 77,3 %.
 */

export interface FlourPart {
  type: string;
  percent: number;
}

export interface Extra {
  name: string;
  percent: number;
  /** Andel vann i ingrediensen (melk ≈ 0,87, egg ≈ 0,75, smør ≈ 0,16). Regnes inn i reell hydrering. */
  water?: number;
}

export interface Formula {
  flours: FlourPart[];
  hydration: number;
  salt: number;
  levain: number;
  levainHydration: number;
  extras: Extra[];
}

export interface Line {
  name: string;
  grams: number;
  /** Bakerprosent av melet i hoveddeigen. */
  percent: number;
}

export interface Breakdown {
  totalDough: number;
  /** Mel i hoveddeigen. */
  flour: number;
  flours: Line[];
  water: number;
  salt: number;
  levain: number;
  levainFlour: number;
  levainWater: number;
  extras: Line[];
  /** Totalt mel inkludert levainen. */
  totalFlour: number;
  /** Totalt vann inkludert levainen og væske fra tillegg. */
  totalWater: number;
  statedHydration: number;
  realHydration: number;
  /** Salt i % av totalt mel (inkl. levain). */
  realSalt: number;
  /** Andel av melet som er forgjæret i levainen, i %. */
  prefermentedFlour: number;
}

const sumPct = (f: Formula) => f.extras.reduce((a, e) => a + e.percent, 0);

/** Summen av alle bakerprosenter (100 % mel + vann + salt + levain + tillegg). */
export function totalPercent(f: Formula): number {
  return 100 + f.hydration + f.salt + f.levain + sumPct(f);
}

/** Regn ut alle ingrediensene fra ønsket total deigvekt. */
export function fromDoughWeight(f: Formula, totalDough: number): Breakdown {
  const flour = (totalDough * 100) / totalPercent(f);
  return fromFlour(f, flour);
}

/** Regn ut alle ingrediensene fra antall brød × vekt per brød. */
export function fromPieces(f: Formula, pieces: number, pieceWeight: number): Breakdown {
  return fromDoughWeight(f, pieces * pieceWeight);
}

/** Regn ut alle ingrediensene fra mel i hoveddeigen. */
export function fromFlour(f: Formula, flour: number): Breakdown {
  const p = (pct: number) => (flour * pct) / 100;
  const water = p(f.hydration);
  const salt = p(f.salt);
  const levain = p(f.levain);
  const levainFlour = levain / (1 + f.levainHydration / 100);
  const levainWater = levain - levainFlour;
  const extras = f.extras.map((e) => ({ name: e.name, grams: p(e.percent), percent: e.percent }));
  const extrasWater = f.extras.reduce((a, e) => a + p(e.percent) * (e.water ?? 0), 0);

  const flourSum = f.flours.reduce((a, x) => a + x.percent, 0) || 100;
  const flours = f.flours.map((x) => ({ name: x.type, grams: (flour * x.percent) / flourSum, percent: (x.percent * 100) / flourSum }));

  const totalFlour = flour + levainFlour;
  const totalWater = water + levainWater + extrasWater;
  const totalDough = flour + water + salt + levain + extras.reduce((a, e) => a + e.grams, 0);

  return {
    totalDough,
    flour,
    flours,
    water,
    salt,
    levain,
    levainFlour,
    levainWater,
    extras,
    totalFlour,
    totalWater,
    statedHydration: flour ? (water / flour) * 100 : 0,
    realHydration: totalFlour ? (totalWater / totalFlour) * 100 : 0,
    realSalt: totalFlour ? (salt / totalFlour) * 100 : 0,
    prefermentedFlour: totalFlour ? (levainFlour / totalFlour) * 100 : 0,
  };
}

/**
 * Hvor mye vann må hoveddeigen ha for å nå en ønsket REELL hydrering?
 * Nyttig når hun tenker i «ekte» hydrering. Returnerer oppgitt hydrering i %.
 */
export function statedForReal(f: Formula, realHydration: number): number {
  // reell = (h + L·lh/(1+lh) + W_extras) / (1 + L/(1+lh)), alt relativt til mel = 1
  const L = f.levain / 100;
  const lh = f.levainHydration / 100;
  const lf = L / (1 + lh);
  const lw = L - lf;
  const ew = f.extras.reduce((a, e) => a + (e.percent / 100) * (e.water ?? 0), 0);
  return ((realHydration / 100) * (1 + lf) - lw - ew) * 100;
}

/* ───────── Levain-bygg ───────── */

export interface LevainBuild {
  starter: number;
  flour: number;
  water: number;
  total: number;
}

/**
 * Hvor mye surdeig, mel og vann trengs for å bygge en levain?
 * Ratio er surdeig : mel : vann, f.eks. [1, 5, 5]. Buffer i % (det som blir igjen i glasset).
 */
export function levainBuild(needed: number, ratio: [number, number, number], bufferPct = 10): LevainBuild {
  const total = needed * (1 + bufferPct / 100);
  const parts = ratio[0] + ratio[1] + ratio[2];
  const unit = total / parts;
  return { starter: unit * ratio[0], flour: unit * ratio[1], water: unit * ratio[2], total };
}

/** Skaler et antall brød (½×, 2× …) – runder til minst ett brød når mulig. */
export function scalePieces(pieces: number, pieceWeight: number, factor: number): { pieces: number; pieceWeight: number } {
  const p = pieces * factor;
  if (Number.isInteger(p) && p >= 1) return { pieces: p, pieceWeight };
  // Ikke et helt antall brød: behold antallet og skaler vekten i stedet.
  return { pieces, pieceWeight: Math.round(pieceWeight * factor) };
}

/** Avrunding for visning: hele gram over 20 g, ellers én desimal. */
export function roundGrams(g: number): number {
  return g >= 20 ? Math.round(g) : Math.round(g * 10) / 10;
}
