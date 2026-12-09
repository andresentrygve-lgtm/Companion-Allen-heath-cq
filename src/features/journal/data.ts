import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { alive, update } from '@/db/repo';
import type { Bake, JournalEntry } from '@/db/types';

export interface JournalItem {
  bake: Bake;
  entry?: JournalEntry;
}

/** Ferdige baker med dagboksiden sin, nyeste først. */
export function useJournal(): JournalItem[] | undefined {
  return useLiveQuery(async () => {
    const bakes = alive(await db.bakes.where('status').equals('ferdig').toArray());
    const entries = alive(await db.journal.toArray());
    const byBake = new Map(entries.map((e) => [e.bakeId, e]));
    return bakes
      .sort((a, b) => (b.finishedAt ?? b.readyAt) - (a.finishedAt ?? a.readyAt))
      .map((bake) => ({ bake, entry: byBake.get(bake.id) }));
  }, []);
}

export function useJournalEntry(bakeId: string | undefined): JournalEntry | null | undefined {
  return useLiveQuery(async () => (bakeId ? ((await db.journal.where('bakeId').equals(bakeId).first()) ?? null) : null), [bakeId]);
}

export const saveEntry = (id: string, c: Partial<JournalEntry>) => update<JournalEntry>(db.journal, id, c);

/** Bildet som best representerer en bake i lister: krummen, ellers skorpen. */
export const coverOf = (e?: JournalEntry) => e?.crumbPhotoId ?? e?.crustPhotoId;
