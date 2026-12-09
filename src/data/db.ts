import Dexie, { type EntityTable } from 'dexie';
import type {
  Bake,
  Feeding,
  JournalEntry,
  Photo,
  Recipe,
  RiseLog,
  Settings,
  Starter,
} from './types';
import { DEFAULT_SETTINGS } from './types';

export class LevainDB extends Dexie {
  starters!: EntityTable<Starter, 'id'>;
  feedings!: EntityTable<Feeding, 'id'>;
  riseLogs!: EntityTable<RiseLog, 'id'>;
  recipes!: EntityTable<Recipe, 'id'>;
  bakes!: EntityTable<Bake, 'id'>;
  journal!: EntityTable<JournalEntry, 'id'>;
  photos!: EntityTable<Photo, 'id'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor(name = 'levain') {
    super(name);
    this.version(1).stores({
      starters: 'id, createdAt',
      feedings: 'id, starterId, at, [starterId+at]',
      riseLogs: 'id, feedingId, at',
      recipes: 'id, category, isPreset, name',
      bakes: 'id, status, readyAt, createdAt',
      journal: 'id, bakeId',
      photos: 'id',
      settings: 'id',
    });
  }
}

export const db = new LevainDB();

export const TABLES = [
  'starters',
  'feedings',
  'riseLogs',
  'recipes',
  'bakes',
  'journal',
  'photos',
  'settings',
] as const;
export type TableName = (typeof TABLES)[number];

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function getSettings(d: LevainDB = db): Promise<Settings> {
  return (await d.settings.get('app')) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<Settings>, d: LevainDB = db): Promise<void> {
  const current = await getSettings(d);
  await d.settings.put({ ...current, ...patch, id: 'app' });
}

/** Ber nettleseren om vedvarende lagring, så iOS ikke rydder bort data. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
