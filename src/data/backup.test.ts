import { describe, expect, it, beforeEach } from 'vitest';
import { LevainDB } from './db';
import { exportAll, importAll, parseBackup, BackupError, backupFileName } from './backup';

let n = 0;
function freshDb() {
  return new LevainDB(`test-${Date.now()}-${n++}`);
}

describe('backup', () => {
  let a: LevainDB;
  beforeEach(() => {
    a = freshDb();
  });

  it('eksporterer og importerer alle data, også bilder', async () => {
    await a.starters.put({ id: 's1', name: 'Bobby', flour: 'Hvete', hydration: 100, location: 'benk', createdAt: 1 });
    await a.feedings.put({
      id: 'f1', starterId: 's1', at: 2, ratio: '1:2:2', starterGrams: 20, flourGrams: 40, waterGrams: 40,
      flour: 'Hvete', roomTemp: 22,
    });
    await a.photos.put({ id: 'p1', data: new Uint8Array([1, 2, 3, 250]).buffer, type: 'image/jpeg', createdAt: 3 });

    const file = await exportAll(a);
    const text = JSON.stringify(file);
    const parsed = parseBackup(text);

    const b = freshDb();
    await b.starters.put({ id: 'gammel', name: 'X', flour: 'Rug', hydration: 80, location: 'benk', createdAt: 0 });
    const res = await importAll(parsed, b);

    expect(res.counts.starters).toBe(1);
    expect(await b.starters.get('gammel')).toBeUndefined();
    expect((await b.starters.get('s1'))?.name).toBe('Bobby');
    expect((await b.feedings.get('f1'))?.ratio).toBe('1:2:2');

    const photo = await b.photos.get('p1');
    expect(photo?.type).toBe('image/jpeg');
    expect(Array.from(new Uint8Array(photo!.data))).toEqual([1, 2, 3, 250]);
  });

  it('avviser filer som ikke er Levain-backup', () => {
    expect(() => parseBackup('ikke json')).toThrow(BackupError);
    expect(() => parseBackup('{"foo":1}')).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ format: 'levain-backup', version: 99, tables: {} }))).toThrow(/nyere/);
  });

  it('lager filnavn med dato', () => {
    expect(backupFileName(new Date(2026, 11, 9))).toBe('levain-backup-2026-12-09.json');
  });
});
