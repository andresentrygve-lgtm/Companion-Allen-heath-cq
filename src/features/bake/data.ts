import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { alive, create, update, type NewOf } from '@/db/repo';
import type { Bake, BakeStep, JournalEntry } from '@/db/types';
import { currentIndex, shiftFrom } from '@/domain/schedule';
import { startTimer, stopTimersByKeyPrefix } from '@/lib/timers';

export function useBakes(): Bake[] | undefined {
  return useLiveQuery(async () => alive(await db.bakes.toArray()).sort((a, b) => b.readyAt - a.readyAt), []);
}

export function useBake(id: string | undefined): Bake | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.bakes.get(id)) ?? null) : null), [id]);
}

/** Pågående eller planlagt bake som er nærmest i tid. */
export function useActiveBake(): Bake | null | undefined {
  return useLiveQuery(async () => {
    const list = alive(await db.bakes.where('status').anyOf('planlagt', 'aktiv').toArray());
    return list.sort((a, b) => (a.status === 'aktiv' ? -1 : 0) - (b.status === 'aktiv' ? -1 : 0) || a.readyAt - b.readyAt)[0] ?? null;
  }, []);
}

export const createBake = (b: NewOf<Bake>) => create<Bake>(db.bakes, b);
export const saveBake = (id: string, c: Partial<Bake>) => update<Bake>(db.bakes, id, c);

/** Timer for steget som starter nå (passive steg og forvarming). */
async function timerForStep(bake: Bake, steps: BakeStep[], i: number) {
  const s = steps[i];
  if (!s) return;
  const key = `bake:${bake.id}:${i}`;
  if (s.kind === 'strekk') {
    await startTimer(`Strekk og brett 2/${s.rounds ?? 4}`, s.intervalMinutes ?? 30, `${key}:r`, s.plannedStart + (s.intervalMinutes ?? 30) * 60_000);
    return;
  }
  if (s.plannedEnd > Date.now()) await startTimer(`${s.label} er ferdig`, s.minutes, key, s.plannedEnd);
  // Påminnelse om forvarming hvis den hører til neste steg
  const pre = steps.findIndex((x, k) => k > i && x.parallel && !x.doneAt);
  if (pre > i && steps.slice(i + 1, pre).every((x) => x.parallel)) {
    const p = steps[pre];
    if (p.plannedStart > Date.now()) await startTimer(p.label, (p.plannedStart - Date.now()) / 60_000, `bake:${bake.id}:${pre}`, p.plannedStart);
  }
}

/** Start baken: første steg starter nå, resten flyttes (kald heving tar opp forskjellen). */
export async function startBake(bake: Bake) {
  const steps = shiftFrom(bake.steps, 0, Date.now()).map((s, i) => (i === 0 ? { ...s, startedAt: Date.now() } : s));
  await saveBake(bake.id, { status: 'aktiv', startedAt: Date.now(), steps, readyAt: readyOf(steps, bake.readyAt) });
  await timerForStep(bake, steps, 0);
}

/** Markér nåværende steg som ferdig og gå videre. Returnerer true når baken er ferdig. */
export async function completeStep(bake: Bake): Promise<boolean> {
  const now = Date.now();
  const i = currentIndex(bake.steps);
  if (i < 0) return true;
  await stopTimersByKeyPrefix(`bake:${bake.id}:${i}`);
  let steps = bake.steps.map((s, k) => (k === i ? { ...s, doneAt: now } : k < i && s.parallel && !s.doneAt ? { ...s, doneAt: now } : s));
  const next = currentIndex(steps);
  if (next < 0) {
    await finishBake(bake, steps);
    return true;
  }
  // Parallelle steg mellom (forvarming) markeres ferdig når neste hovedsteg starter – og timerne deres stoppes
  for (let k = i + 1; k < next; k++) if (steps[k].parallel) await stopTimersByKeyPrefix(`bake:${bake.id}:${k}`);
  steps = steps.map((s, k) => (k > i && k < next && s.parallel ? { ...s, doneAt: s.doneAt ?? now } : s));
  steps = shiftFrom(steps, next, now).map((s, k) => (k === next ? { ...s, startedAt: now } : s));
  await saveBake(bake.id, { steps, readyAt: readyOf(steps, bake.readyAt), status: 'aktiv' });
  await timerForStep(bake, steps, next);
  return false;
}

/** Strekk og brett: én runde ferdig. Neste runde får egen timer. */
export async function completeRound(bake: Bake): Promise<boolean> {
  const i = currentIndex(bake.steps);
  const s = bake.steps[i];
  if (!s || s.kind !== 'strekk') return completeStep(bake);
  const rounds = s.rounds ?? 4;
  const done = (s.roundsDone ?? 0) + 1;
  await stopTimersByKeyPrefix(`bake:${bake.id}:${i}`);
  if (done >= rounds) {
    await saveBake(bake.id, { steps: bake.steps.map((x, k) => (k === i ? { ...x, roundsDone: done } : x)) });
    return completeStep({ ...bake, steps: bake.steps.map((x, k) => (k === i ? { ...x, roundsDone: done } : x)) });
  }
  const interval = s.intervalMinutes ?? 30;
  await saveBake(bake.id, { steps: bake.steps.map((x, k) => (k === i ? { ...x, roundsDone: done } : x)) });
  await startTimer(`Strekk og brett ${done + 1}/${rounds}`, interval, `bake:${bake.id}:${i}:r`);
  return false;
}

async function finishBake(bake: Bake, steps: BakeStep[]) {
  const now = Date.now();
  await saveBake(bake.id, { steps, status: 'ferdig', finishedAt: now });
  await stopTimersByKeyPrefix(`bake:${bake.id}`);
  await ensureJournal(bake.id);
}

/** Hver bake får automatisk en side i dagboken. */
export async function ensureJournal(bakeId: string): Promise<JournalEntry> {
  const existing = await db.journal.where('bakeId').equals(bakeId).first();
  if (existing) return existing;
  return create<JournalEntry>(db.journal, { bakeId } as NewOf<JournalEntry>);
}

export async function cancelBake(bake: Bake) {
  await saveBake(bake.id, { status: 'avbrutt' });
  await stopTimersByKeyPrefix(`bake:${bake.id}`);
}

export async function finishNow(bake: Bake) {
  await finishBake(bake, bake.steps.map((s) => ({ ...s, doneAt: s.doneAt ?? Date.now() })));
}

/** Ferdig-tid = slutten av stekingen. */
export function readyOf(steps: BakeStep[], fallback: number): number {
  return steps.find((s) => s.kind === 'steke')?.plannedEnd ?? fallback;
}
