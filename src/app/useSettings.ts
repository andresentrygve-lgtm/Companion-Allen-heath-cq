import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { DEFAULT_SETTINGS, type Settings } from '@/db/types';

/** Reaktive innstillinger – oppdateres automatisk når de endres. */
export function useSettings(): Settings {
  const row = useLiveQuery(() => db.kv.get('settings'), []);
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}
