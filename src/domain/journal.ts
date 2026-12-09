import type { Bake, BakeStep, StepKind } from '@/db/types';
import { fromPieces } from '@/calc/bakers';
import { formatHours } from '@/calc/fermentation';
import { toFormula } from '@/features/recipes/data';
import { num } from '@/lib/format';

const MIN = 60_000;

/**
 * Faktisk tid (minutter) fra første til siste steg av de gitte typene.
 * Start = startedAt, ellers forrige stegs doneAt. Gir undefined hvis stegene ikke er fullført.
 */
export function actualSpan(steps: BakeStep[], kinds: StepKind[]): number | undefined {
  const idx = steps.map((s, i) => (kinds.includes(s.kind) && !s.parallel ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return undefined;
  const first = idx[0];
  const last = idx[idx.length - 1];
  const start = steps[first].startedAt ?? steps[first - 1]?.doneAt;
  const end = steps[last].doneAt;
  if (start == null || end == null || end < start) return undefined;
  return Math.round((end - start) / MIN);
}

/** Planlagt tid (minutter) for de samme stegene. */
export function plannedSpan(steps: BakeStep[], kinds: StepKind[]): number | undefined {
  const list = steps.filter((s) => kinds.includes(s.kind) && !s.parallel);
  if (!list.length) return undefined;
  return Math.round((list[list.length - 1].plannedEnd - list[0].plannedStart) / MIN);
}

export interface Fact {
  key: string;
  label: string;
  value: string;
}

const dur = (m: number | undefined) => (m == null ? '–' : formatHours(m / 60));

/** Under 5 min er ikke en reell måling (f.eks. alle steg avkrysset på slutten) – da brukes planen. */
const MIN_REAL = 5;
const pick = (actual: number | undefined, planned: number | undefined) => (actual != null && actual >= MIN_REAL ? actual : planned);

/** Nøkkeltall for en bake – samme rader i dagbok-siden og i sammenligningen. */
export function bakeFacts(bake: Bake): Fact[] {
  const b = fromPieces(toFormula(bake.recipe), bake.pieces, bake.pieceWeight);
  const span = (kinds: StepKind[]) => pick(actualSpan(bake.steps, kinds), plannedSpan(bake.steps, kinds));
  const facts: Fact[] = [
    { key: 'mengde', label: 'Mengde', value: `${bake.pieces} × ${num(bake.pieceWeight)} g` },
    { key: 'hydrering', label: 'Reell hydrering', value: `${num(b.realHydration)} %` },
    { key: 'levain', label: 'Levain', value: `${num(bake.recipe.levain)} %` },
    { key: 'romtemp', label: 'Romtemperatur', value: `${num(bake.roomTemp, 1)} °C` },
  ];
  if (bake.doughTemp != null) facts.push({ key: 'deigtemp', label: 'Deigtemperatur', value: `${num(bake.doughTemp, 1)} °C` });
  if (bake.steps.some((s) => s.kind === 'bulk' || s.kind === 'strekk')) facts.push({ key: 'bulk', label: 'Bulkheving', value: dur(span(['strekk', 'bulk'])) });
  if (bake.steps.some((s) => s.kind === 'etterheving')) facts.push({ key: 'etterheving', label: 'Etterheving', value: dur(span(['etterheving'])) });
  if (bake.steps.some((s) => s.kind === 'kald')) facts.push({ key: 'kald', label: `Kald heving (${num(bake.fridgeTemp)} °C)`, value: dur(span(['kald'])) });
  const total = bake.startedAt && bake.finishedAt ? Math.round((bake.finishedAt - bake.startedAt) / MIN) : undefined;
  facts.push({ key: 'total', label: 'Total tid', value: dur(pick(total, plannedSpan(bake.steps, bake.steps.map((s) => s.kind)))) });
  return facts;
}

/** Slår sammen to faktalister til rader for sammenligning. */
export function compareFacts(a: Fact[], b: Fact[]): { key: string; label: string; a: string; b: string; differs: boolean }[] {
  const keys = [...a, ...b.filter((f) => !a.some((x) => x.key === f.key))];
  return keys.map((f) => {
    const va = a.find((x) => x.key === f.key)?.value ?? '–';
    const vb = b.find((x) => x.key === f.key)?.value ?? '–';
    return { key: f.key, label: f.label.replace(/ \(.*\)$/, ''), a: va, b: vb, differs: va !== vb };
  });
}
