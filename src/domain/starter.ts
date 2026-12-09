import { peakHours } from '@/calc/fermentation';
import type { Feeding, Ratio, Starter } from '@/db/types';

const H = 3_600_000;
const DAY = 24 * H;

/* ───────── Estimert topp ───────── */

/** Modellens estimat i timer, uten personlig korreksjon. */
export function modelPeakHours(f: Pick<Feeding, 'ratio' | 'roomTemp'>): number {
  return peakHours(f.ratio, f.roomTemp);
}

/** Estimert tidspunkt for topp, med surdeigens personlige korreksjon. */
export function predictedPeakAt(f: Pick<Feeding, 'at' | 'ratio' | 'roomTemp'>, starter?: Pick<Starter, 'peakFactor'>): number {
  return f.at + peakHours(f.ratio, f.roomTemp, starter?.peakFactor ?? 1) * H;
}

/**
 * Lær av en observert topp: glidende snitt av (observert / modell).
 * Nyere observasjoner teller mest (α = 0,35). Begrenses til 0,4–2,5.
 */
export function learnPeakFactor(current: number | undefined, f: Pick<Feeding, 'at' | 'ratio' | 'roomTemp'>, peakAt: number): number {
  const observed = (peakAt - f.at) / H;
  const model = modelPeakHours(f);
  if (observed <= 0 || model <= 0) return current ?? 1;
  const ratio = observed / model;
  const next = current === undefined ? ratio : current * 0.65 + ratio * 0.35;
  return Math.min(2.5, Math.max(0.4, next));
}

/** Lær fra hele historikken (brukes hvis en topp endres eller slettes). */
export function learnFromHistory(feedings: Feeding[]): number | undefined {
  return [...feedings]
    .filter((f) => f.peakAt && !f.deletedAt)
    .sort((a, b) => a.at - b.at)
    .reduce<number | undefined>((acc, f) => learnPeakFactor(acc, f, f.peakAt!), undefined);
}

/* ───────── Helsestatus ───────── */

export type StarterState = 'ny' | 'stiger' | 'topp' | 'sulten' | 'sover' | 'sover-sulten';

export interface StarterStatus {
  state: StarterState;
  label: string;
  tone: 'ok' | 'accent' | 'warn' | 'cold' | 'muted';
  /** Andel av veien til topp (0–1), for statusringen. */
  progress: number;
  peakAt?: number;
  /** Tid siden siste mating i ms. */
  since?: number;
}

export function starterStatus(
  starter: Pick<Starter, 'location' | 'peakFactor'>,
  last: Pick<Feeding, 'at' | 'ratio' | 'roomTemp' | 'peakAt'> | undefined,
  now: number,
  fridgeReminderDays: number,
): StarterStatus {
  if (!last) return { state: 'ny', label: 'Ikke matet ennå', tone: 'muted', progress: 0 };
  const since = now - last.at;

  if (starter.location === 'kjoleskap') {
    const hungry = since >= fridgeReminderDays * DAY;
    return hungry
      ? { state: 'sover-sulten', label: 'Trenger mat', tone: 'warn', progress: 1, since }
      : { state: 'sover', label: 'Sover i kjøleskapet', tone: 'cold', progress: since / (fridgeReminderDays * DAY), since };
  }

  const peakAt = predictedPeakAt(last, starter);
  const total = peakAt - last.at;
  const progress = since / total;
  // Har hun markert toppen, er den på topp en stund etterpå uansett modell.
  if (last.peakAt && now >= last.peakAt) {
    return now - last.peakAt < 0.4 * total
      ? { state: 'topp', label: 'På topp – klar til bruk', tone: 'ok', progress: 1, peakAt: last.peakAt, since }
      : { state: 'sulten', label: 'Trenger mat', tone: 'warn', progress: 1, peakAt: last.peakAt, since };
  }
  if (progress < 0.85) return { state: 'stiger', label: 'Aktiv – stiger', tone: 'accent', progress, peakAt, since };
  if (progress <= 1.4) return { state: 'topp', label: 'På topp – klar til bruk', tone: 'ok', progress: Math.min(1, progress), peakAt, since };
  return { state: 'sulten', label: 'Trenger mat', tone: 'warn', progress: 1, peakAt, since };
}

/** Når bør surdeigen i kjøleskapet mates neste gang? */
export function nextFridgeFeeding(last: Pick<Feeding, 'at'>, fridgeReminderDays: number): number {
  return last.at + fridgeReminderDays * DAY;
}

/* ───────── Forslag til mating ───────── */

export interface FeedingSuggestion {
  ratio: Ratio;
  starterGrams: number;
  flourGrams: number;
  waterGrams: number;
  flour: string;
}

/** «Matet nå» foreslår forrige forhold og mengde. Første gang: 1:2:2 med 20 g. */
export function suggestFeeding(last: Pick<Feeding, 'ratio' | 'starterGrams' | 'flour'> | undefined, starter: Pick<Starter, 'flour' | 'hydration'>): FeedingSuggestion {
  const ratio: Ratio = last?.ratio ?? [1, 2, 2];
  const starterGrams = last?.starterGrams ?? 20;
  return { ratio, starterGrams, ...gramsFor(ratio, starterGrams), flour: last?.flour ?? starter.flour };
}

export function gramsFor(ratio: Ratio, starterGrams: number): { flourGrams: number; waterGrams: number } {
  const unit = ratio[0] > 0 ? starterGrams / ratio[0] : 0;
  return { flourGrams: Math.round(unit * ratio[1]), waterGrams: Math.round(unit * ratio[2]) };
}

/** Forhold for en ønsket hydrering: 1:2:2 ved 100 %, 1:2:1,6 ved 80 % osv. */
export function ratioForHydration(base: [number, number], hydration: number): Ratio {
  return [base[0], base[1], Math.round(base[1] * hydration) / 100];
}

/** Hvor mye fortere/saktere enn modellen, i hele prosent (+12 = 12 % tregere). */
export function factorText(factor: number): string {
  const p = Math.round((factor - 1) * 100);
  if (Math.abs(p) < 5) return 'Følger modellen godt';
  return p < 0 ? `${-p} % raskere enn modellen` : `${p} % tregere enn modellen`;
}
