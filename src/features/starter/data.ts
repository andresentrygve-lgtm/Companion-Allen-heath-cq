import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { alive, create, update, remove, type NewOf } from '@/db/repo';
import type { Feeding, RiseLog, Starter } from '@/db/types';
import { learnFromHistory, learnPeakFactor } from '@/domain/starter';

/** Appen er laget for én surdeig – vi bruker den første (eldste) som ikke er slettet. */
export function useStarter(): Starter | null | undefined {
  return useLiveQuery(async () => alive(await db.starters.orderBy('updatedAt').toArray()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ?? null, []);
}

export function useFeedings(starterId: string | undefined, limit = 30): Feeding[] | undefined {
  return useLiveQuery(
    async () =>
      starterId
        ? alive(await db.feedings.where('[starterId+at]').between([starterId, -Infinity], [starterId, Infinity]).reverse().limit(limit + 10).toArray()).slice(0, limit)
        : [],
    [starterId, limit],
  );
}

export function useRiseLogs(feedingId: string | undefined): RiseLog[] | undefined {
  return useLiveQuery(async () => (feedingId ? alive(await db.riseLogs.where('feedingId').equals(feedingId).sortBy('at')) : []), [feedingId]);
}

export const createStarter = (s: NewOf<Starter>) => create<Starter>(db.starters, s);
export const updateStarter = (id: string, c: Partial<Starter>) => update<Starter>(db.starters, id, c);

export const addFeeding = (f: NewOf<Feeding>) => create<Feeding>(db.feedings, f);

export async function deleteFeeding(starter: Starter, id: string) {
  await remove<Feeding>(db.feedings, id);
  await relearn(starter);
}

export const addRise = (r: NewOf<RiseLog>) => create<RiseLog>(db.riseLogs, r);
export const deleteRise = (id: string) => remove<RiseLog>(db.riseLogs, id);

/** Markér toppen nå – og la surdeigens personlige faktor lære av det. */
export async function markPeak(starter: Starter, feeding: Feeding, at = Date.now(), rise?: number) {
  await update<Feeding>(db.feedings, feeding.id, { peakAt: at, peakRise: rise });
  await updateStarter(starter.id, { peakFactor: learnPeakFactor(starter.peakFactor, feeding, at) });
}

export async function clearPeak(starter: Starter, feeding: Feeding) {
  await update<Feeding>(db.feedings, feeding.id, { peakAt: undefined, peakRise: undefined });
  await relearn(starter);
}

async function relearn(starter: Starter) {
  const all = alive(await db.feedings.where('starterId').equals(starter.id).toArray());
  await updateStarter(starter.id, { peakFactor: learnFromHistory(all) });
}
