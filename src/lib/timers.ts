import { useLiveQuery } from 'dexie-react-hooks';
import { getKv, newId, setKv } from '@/db/repo';
import { db } from '@/db/schema';

/**
 * Timere lagres i databasen, så de overlever at appen lukkes eller lastes på nytt.
 * Flere timere kan gå samtidig.
 */
export interface Timer {
  id: string;
  label: string;
  endsAt: number;
  durationMs: number;
  /** Knyttet til et bakesteg (for å unngå duplikater). */
  key?: string;
  /** Satt når alarmen har gått. */
  firedAt?: number;
}

async function all(): Promise<Timer[]> {
  return (await getKv<Timer[]>('timers')) ?? [];
}

export function useTimers(): Timer[] {
  return useLiveQuery(async () => ((await db.kv.get('timers'))?.value as Timer[] | undefined) ?? [], []) ?? [];
}

export async function startTimer(label: string, minutes: number, key?: string, endsAt?: number): Promise<Timer> {
  const t: Timer = { id: newId(), label, durationMs: minutes * 60_000, endsAt: endsAt ?? Date.now() + minutes * 60_000, key };
  const list = (await all()).filter((x) => !key || x.key !== key);
  await setKv('timers', [...list, t]);
  return t;
}

export async function stopTimer(id: string): Promise<void> {
  await setKv('timers', (await all()).filter((t) => t.id !== id));
}

export async function stopTimersByKeyPrefix(prefix: string): Promise<void> {
  await setKv('timers', (await all()).filter((t) => !t.key?.startsWith(prefix)));
}

export async function markFired(id: string): Promise<void> {
  await setKv('timers', (await all()).map((t) => (t.id === id ? { ...t, firedAt: Date.now() } : t)));
}

export async function addMinutes(id: string, minutes: number): Promise<void> {
  await setKv(
    'timers',
    (await all()).map((t) => (t.id === id ? { ...t, endsAt: Math.max(Date.now(), t.endsAt) + minutes * 60_000, firedAt: undefined } : t)),
  );
}

/** Nedtelling som «12:05» eller «1:05:30». */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.round(Math.abs(ms) / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
}
