import { db as defaultDb, type LevainDB } from '@/db/schema';

/** Alle tabeller som tas med i backupen (kv inneholder innstillingene). */
export const TABLES = ['starters', 'feedings', 'riseLogs', 'recipes', 'bakes', 'journal', 'photos', 'kv'] as const;
export type TableName = (typeof TABLES)[number];

export const BACKUP_FORMAT = 'levain-backup';
export const BACKUP_VERSION = 1;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  tables: Partial<Record<TableName, unknown[]>>;
}

interface SerializedBinary {
  __bin: true;
  base64: string;
}

function isSerializedBinary(v: unknown): v is SerializedBinary {
  return typeof v === 'object' && v !== null && (v as SerializedBinary).__bin === true;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const buf = new Uint8Array(buffer);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) {
    bin += String.fromCharCode(...buf.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function isArrayBuffer(v: unknown): v is ArrayBuffer {
  return Object.prototype.toString.call(v) === '[object ArrayBuffer]';
}

function serialize(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (isArrayBuffer(v)) {
      out[k] = { __bin: true, base64: bufferToBase64(v) } satisfies SerializedBinary;
    } else {
      out[k] = v;
    }
  }
  return out;
}

function deserialize(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = isSerializedBinary(v) ? base64ToBuffer(v.base64) : v;
  }
  return out;
}

/** Sikkerhetskopi av alt: surdeig, logger, oppskrifter, bakster, dagbok, bilder og innstillinger. */
export async function exportAll(d: LevainDB = defaultDb): Promise<BackupFile> {
  const tables: BackupFile['tables'] = {};
  for (const name of TABLES) {
    const rows = (await d.table(name).toArray()) as Record<string, unknown>[];
    tables[name] = rows.map(serialize);
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export class BackupError extends Error {}

export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('Filen er ikke gyldig JSON.');
  }
  const f = data as BackupFile;
  if (!f || f.format !== BACKUP_FORMAT || typeof f.tables !== 'object') {
    throw new BackupError('Dette ser ikke ut som en Levain-backup.');
  }
  if (f.version > BACKUP_VERSION) {
    throw new BackupError('Backupen er laget av en nyere versjon av appen. Oppdater appen først.');
  }
  return f;
}

export interface ImportResult {
  counts: Partial<Record<TableName, number>>;
}

/** Erstatter alle data med innholdet i backupen. Alt eller ingenting (én transaksjon). */
export async function importAll(file: BackupFile, d: LevainDB = defaultDb): Promise<ImportResult> {
  const counts: ImportResult['counts'] = {};
  await d.transaction('rw', TABLES.map((t) => d.table(t)), async () => {
    for (const name of TABLES) {
      const rows = (file.tables[name] ?? []) as Record<string, unknown>[];
      const table = d.table(name);
      await table.clear();
      if (rows.length) await table.bulkPut(rows.map(deserialize));
      counts[name] = rows.length;
    }
  });
  return { counts };
}

export function backupFileName(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `levain-backup-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

/** Deler filen via delingsarket (iOS: «Arkiver i Filer») eller laster den ned. */
export async function shareOrDownload(json: string, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([json], filename, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'Levain-backup' });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
