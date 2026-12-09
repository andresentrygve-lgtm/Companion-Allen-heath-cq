/**
 * Enkel gjæringsmodell for surdeig.
 *
 * Gjæringen går omtrent 25 % raskere for hver 2 °C varmere (Q10 ≈ 3), innenfor et
 * fornuftig område (15–32 °C). Alle tider er referert til 24 °C.
 *
 * Dette er tommelfingerregler – appen lærer av hennes egne logger (se domain/starter.ts),
 * og deigen bestemmer alltid til slutt: se på deigen, ikke klokka.
 */

export const REF_TEMP = 24;

/** Faktor for varighet ved temperatur t (1 ved 24 °C, > 1 når kaldere). */
export function tempFactor(t: number): number {
  const c = Math.min(32, Math.max(15, t));
  return Math.pow(0.8, (c - REF_TEMP) / 2);
}

/** Fortynning: (mel + vann) / surdeig, f.eks. 1:2:2 → 4. */
export function dilution(ratio: [number, number, number]): number {
  const [s, f, w] = ratio;
  return s > 0 ? (f + w) / s : 1;
}

/** Timer til surdeigen når toppen etter mating, ved gitt temperatur. 1:1:1 ≈ 4 t, 1:2:2 ≈ 6,4 t, 1:5:5 ≈ 9,6 t ved 24 °C. */
export function peakHours(ratio: [number, number, number], temp: number, personalFactor = 1): number {
  const d = Math.max(0.5, dilution(ratio));
  const base = 1.6 + 2.4 * Math.log2(Math.max(1, d));
  return base * tempFactor(temp) * personalFactor;
}

/**
 * Bulkheving i timer ved deigtemperatur t og levain i %.
 * Referanse: 5 t ved 24 °C og 20 % levain. Mer levain → raskere.
 */
export function bulkHours(doughTemp: number, levainPct = 20): number {
  const l = Math.max(2, levainPct);
  return 5 * tempFactor(doughTemp) * Math.pow(20 / l, 0.35);
}

/** Tabell til DDT-skjermen: bulktid for et utvalg temperaturer. */
export function bulkTable(levainPct = 20, temps = [20, 22, 24, 26, 28]): { temp: number; hours: number }[] {
  return temps.map((temp) => ({ temp, hours: bulkHours(temp, levainPct) }));
}

/** Formater timer som «5 t 30 min». */
export function formatHours(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  if (hh === 0) return `${mm} min`;
  return mm === 0 ? `${hh} t` : `${hh} t ${mm} min`;
}
