import type { Table } from 'dexie';
import { db } from './schema';
import { DEFAULT_SETTINGS, type Base, type KvRow, type Settings } from './types';

/**
 * Felles skrivelag (samme som i Elektro). Alle endringer går hit, slik at
 * updatedAt/rev/deletedAt alltid settes riktig – og synk kan legges inn ett sted senere.
 */

export type NewOf<T extends Base> = Omit<T, keyof Base> & Partial<Pick<T, 'id'>>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyTable<T> = Table<T, string, any>;
type Changes<T extends Base> = Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt' | 'rev'>>;

const now = () => new Date().toISOString();
export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export async function create<T extends Base>(table: AnyTable<T>, data: NewOf<T>): Promise<T> {
  const t = now();
  const row = { ...data, id: data.id ?? newId(), createdAt: t, updatedAt: t, rev: 1 } as T;
  await table.add(row);
  return row;
}

export async function update<T extends Base>(table: AnyTable<T>, id: string, changes: Changes<T>): Promise<void> {
  await table.db.transaction('rw', table, async () => {
    const cur = await table.get(id);
    if (!cur) throw new Error(`Fant ikke ${id}`);
    await table.put({ ...cur, ...changes, updatedAt: now(), rev: cur.rev + 1 });
  });
}

/** Myk sletting – raden beholdes med deletedAt. */
export async function remove<T extends Base>(table: AnyTable<T>, id: string): Promise<void> {
  await update(table, id, { deletedAt: now() } as Changes<T>);
}

export const alive = <T extends Base>(rows: T[]) => rows.filter((r) => !r.deletedAt);

/* ── Innstillinger ── */

export async function getSettings(): Promise<Settings> {
  const row = await db.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export async function saveSettings(changes: Partial<Settings>): Promise<void> {
  const cur = await getSettings();
  await db.kv.put({ key: 'settings', value: { ...cur, ...changes } });
}

export async function getKv<T>(key: KvRow['key']): Promise<T | undefined> {
  return (await db.kv.get(key))?.value as T | undefined;
}

export async function setKv(key: KvRow['key'], value: unknown): Promise<void> {
  await db.kv.put({ key, value });
}
