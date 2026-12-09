import Dexie, { type EntityTable } from 'dexie';
import type { Bake, Feeding, JournalEntry, KvRow, Photo, Recipe, RiseLog, Starter } from './types';

/**
 * Lokal database (IndexedDB via Dexie).
 * Endringer i skjemaet gjøres ved å legge til en ny `this.version(n)` – aldri endre en gammel.
 */
export class LevainDB extends Dexie {
  starters!: EntityTable<Starter, 'id'>;
  feedings!: EntityTable<Feeding, 'id'>;
  riseLogs!: EntityTable<RiseLog, 'id'>;
  recipes!: EntityTable<Recipe, 'id'>;
  bakes!: EntityTable<Bake, 'id'>;
  journal!: EntityTable<JournalEntry, 'id'>;
  photos!: EntityTable<Photo, 'id'>;
  kv!: EntityTable<KvRow, 'key'>;

  constructor(name = 'levain') {
    super(name);
    this.version(1).stores({
      starters: 'id, updatedAt',
      feedings: 'id, starterId, at, [starterId+at], updatedAt',
      riseLogs: 'id, feedingId, at, updatedAt',
      recipes: 'id, category, isPreset, updatedAt',
      bakes: 'id, status, readyAt, updatedAt',
      journal: 'id, &bakeId, updatedAt',
      photos: 'id, updatedAt',
      kv: 'key',
    });
  }
}

export const db = new LevainDB();
