import { peakHours, tempFactor } from '@/calc/fermentation';
import type { BakeStep, Recipe, StepKind, StepTemplate } from '@/db/types';

/**
 * Bakeplanlegger: regner baklengs fra når brødet skal være ferdig (= ut av ovnen).
 *
 *  - «Lag levain» varer til levainen er på topp: forhold, romtemperatur og surdeigens
 *    personlige faktor (lært fra loggene).
 *  - Bulkheving og etterheving skaleres med romtemperaturen (referanse 24 °C).
 *  - Strekk og brett skjer i starten av bulkhevingen og trekkes fra den.
 *  - Forvarming går parallelt med slutten av steget før steking.
 *  - Kald heving kan strekkes/krympes (flexMin–flexMax) slik at færrest mulig steg
 *    havner om natta (23:00–06:30).
 */

const MIN = 60_000;

export interface PlanInput {
  recipe: Pick<Recipe, 'steps' | 'levainRatio' | 'fermentFactor'>;
  readyAt: number;
  roomTemp: number;
  /** Surdeigens personlige faktor for topp. */
  peakFactor?: number;
  avoidNight?: boolean;
  nightStart?: number; // time på døgnet, 23
  nightEnd?: number; // 6.5 = 06:30
}

export interface Plan {
  steps: BakeStep[];
  start: number;
  readyAt: number;
  /** Tidspunkter hun må gjøre noe (for kalender og nattsjekk). */
  actions: { at: number; label: string; stepIndex: number }[];
  nightActions: number;
  /** Valgt lengde på kald heving i minutter (hvis oppskriften har det). */
  coldMinutes?: number;
}

/** Varighet i minutter for hvert steg ved gitt temperatur (kald heving = standard). */
export function durations(input: Pick<PlanInput, 'recipe' | 'roomTemp' | 'peakFactor'>): number[] {
  const { recipe, roomTemp, peakFactor = 1 } = input;
  const ff = recipe.fermentFactor ?? 1;
  const tf = tempFactor(roomTemp);
  return recipe.steps.map((s, i) => {
    switch (s.kind) {
      case 'mate':
        return Math.round(peakHours(recipe.levainRatio, roomTemp, peakFactor) * 60);
      case 'bulk': {
        const prev = recipe.steps[i - 1];
        const sf = prev?.kind === 'strekk' ? strekkMinutes(prev) : 0;
        return Math.max(30, Math.round(s.minutes * tf * ff - sf));
      }
      case 'etterheving':
        return Math.round(s.minutes * tf * ff);
      case 'strekk':
        return strekkMinutes(s);
      default:
        return s.minutes;
    }
  });
}

function strekkMinutes(s: StepTemplate) {
  return (s.rounds ?? 4) * (s.intervalMinutes ?? 30);
}

/** Steg der hun faktisk må gjøre noe ved start. Passiv bulk etter strekk og brett teller ikke. */
const ACTIVE: Record<StepKind, boolean> = {
  mate: true,
  autolyse: true,
  elte: true,
  strekk: true,
  bulk: false,
  forme: true,
  benkehvile: false,
  kald: false,
  etterheving: false,
  forvarme: true,
  steke: true,
  avkjole: false,
};

function layout(input: PlanInput, mins: number[]): BakeStep[] {
  const { recipe, readyAt } = input;
  const steps = recipe.steps;
  const bakeIdx = steps.findIndex((s) => s.kind === 'steke');
  const anchor = bakeIdx >= 0 ? bakeIdx : steps.length - 1;
  const out: BakeStep[] = new Array(steps.length);

  // Bakover fra steking (som slutter ved readyAt)
  let end = readyAt;
  for (let i = anchor; i >= 0; i--) {
    const s = steps[i];
    if (s.parallel) continue;
    const start = end - mins[i] * MIN;
    out[i] = { ...s, minutes: mins[i], plannedStart: start, plannedEnd: end };
    end = start;
  }
  // Fremover etter steking (avkjøling)
  let t = readyAt;
  for (let i = anchor + 1; i < steps.length; i++) {
    const s = steps[i];
    out[i] = { ...s, minutes: mins[i], plannedStart: t, plannedEnd: t + mins[i] * MIN };
    if (!s.parallel) t += mins[i] * MIN;
  }
  // Parallelle steg (forvarming): slutter når neste ikke-parallelle steg starter
  for (let i = 0; i < steps.length; i++) {
    if (!steps[i].parallel) continue;
    const next = out.slice(i + 1).find((x, k) => x && !steps[i + 1 + k].parallel);
    const endAt = next?.plannedStart ?? readyAt;
    out[i] = { ...steps[i], minutes: mins[i], plannedStart: endAt - mins[i] * MIN, plannedEnd: endAt };
  }
  return out;
}

export function actionsOf(steps: BakeStep[]): Plan['actions'] {
  const acts: Plan['actions'] = [];
  steps.forEach((s, i) => {
    if (s.kind === 'strekk') {
      const n = s.rounds ?? 4;
      for (let r = 0; r < n; r++) acts.push({ at: s.plannedStart + r * (s.intervalMinutes ?? 30) * MIN, label: `Strekk og brett ${r + 1}/${n}`, stepIndex: i });
    } else if (ACTIVE[s.kind]) {
      acts.push({ at: s.plannedStart, label: s.label, stepIndex: i });
    }
  });
  return acts.sort((a, b) => a.at - b.at);
}

export function isNight(ms: number, nightStart = 23, nightEnd = 6.5): boolean {
  const d = new Date(ms);
  const h = d.getHours() + d.getMinutes() / 60;
  return nightStart > nightEnd ? h >= nightStart || h < nightEnd : h >= nightStart && h < nightEnd;
}

export function planBake(input: PlanInput): Plan {
  const { recipe, avoidNight = true, nightStart = 23, nightEnd = 6.5 } = input;
  const base = durations(input);
  const coldIdx = recipe.steps.findIndex((s) => s.kind === 'kald');
  const cold = coldIdx >= 0 ? recipe.steps[coldIdx] : undefined;

  const evaluate = (mins: number[]) => {
    const steps = layout(input, mins);
    const actions = actionsOf(steps);
    const nightActions = actions.filter((a) => isNight(a.at, nightStart, nightEnd)).length;
    return { steps, actions, nightActions };
  };

  let best = { ...evaluate(base), coldMinutes: cold ? base[coldIdx] : undefined };

  if (avoidNight && cold && best.nightActions > 0 && cold.flexMin !== undefined && cold.flexMax !== undefined) {
    let bestScore = [best.nightActions, 0];
    for (let m = cold.flexMin; m <= cold.flexMax; m += 30) {
      const mins = [...base];
      mins[coldIdx] = m;
      const r = evaluate(mins);
      const score = [r.nightActions, Math.abs(m - cold.minutes)];
      if (score[0] < bestScore[0] || (score[0] === bestScore[0] && score[1] < bestScore[1])) {
        best = { ...r, coldMinutes: m };
        bestScore = score;
      }
    }
  }

  const first = best.steps.reduce((a, s) => Math.min(a, s.plannedStart), Infinity);
  return { steps: best.steps, start: first, readyAt: input.readyAt, actions: best.actions, nightActions: best.nightActions, coldMinutes: best.coldMinutes };
}

/** Total tid fra første steg til ferdig (minutter), med standard kald heving. */
export function totalMinutes(input: Pick<PlanInput, 'recipe' | 'roomTemp' | 'peakFactor'>): number {
  const plan = planBake({ ...input, readyAt: 0, avoidNight: false });
  return Math.round((plan.readyAt - plan.start) / MIN);
}

/** Tidligste ferdig-tidspunkt hvis hun starter nå (rundet opp til nærmeste kvarter). */
export function earliestReady(input: Pick<PlanInput, 'recipe' | 'roomTemp' | 'peakFactor'>, now: number): number {
  const t = now + totalMinutes(input) * MIN;
  const q = 15 * MIN;
  return Math.ceil(t / q) * q;
}

/**
 * Når et steg er ferdig (før eller etter planen), flyttes resten av planen slik at
 * neste steg starter nå. Varighetene beholdes – bortsett fra kald heving, som tar opp
 * forsinkelsen (innenfor flexMin–flexMax) slik at brødet fortsatt blir ferdig til avtalt tid.
 */
export function shiftFrom(steps: BakeStep[], nextIndex: number, now: number): BakeStep[] {
  const next = steps[nextIndex];
  if (!next) return steps;
  const target = next.parallel ? steps.slice(nextIndex + 1).find((s) => !s.parallel) : next;
  const delta = target ? now - target.plannedStart + (next.parallel ? next.minutes * MIN : 0) : 0;
  if (Math.abs(delta) < MIN) return steps;

  const coldIdx = steps.findIndex((s, i) => i >= nextIndex && s.kind === 'kald' && !s.doneAt);
  if (coldIdx >= 0) {
    const cold = steps[coldIdx];
    const newMinutes = (cold.plannedEnd - (cold.plannedStart + delta)) / MIN;
    if (newMinutes >= (cold.flexMin ?? cold.minutes) && newMinutes <= (cold.flexMax ?? cold.minutes)) {
      return steps.map((s, i) => {
        if (i < nextIndex || s.doneAt) return s;
        if (i < coldIdx) return { ...s, plannedStart: s.plannedStart + delta, plannedEnd: s.plannedEnd + delta };
        if (i === coldIdx) return { ...s, plannedStart: s.plannedStart + delta, minutes: Math.round(newMinutes) };
        return s;
      });
    }
  }
  return steps.map((s, i) => (i >= nextIndex && !s.doneAt ? { ...s, plannedStart: s.plannedStart + delta, plannedEnd: s.plannedEnd + delta } : s));
}

/** Indeks til steget hun holder på med nå (første ikke-parallelle steg som ikke er ferdig). */
export function currentIndex(steps: BakeStep[]): number {
  return steps.findIndex((s) => !s.doneAt && !s.parallel);
}
