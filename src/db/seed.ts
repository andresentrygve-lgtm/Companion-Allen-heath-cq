import { db } from './schema';
import { getKv, setKv } from './repo';
import { PRESETS, PRESET_VERSION } from '@/config/recipes';
import type { Recipe } from './types';

/**
 * Legger inn (eller oppdaterer) grunnoppskriftene. Egne oppskrifter røres ikke.
 * Grunnoppskrifter hun har slettet, kommer ikke tilbake før PRESET_VERSION økes.
 */
export async function seedPresets(): Promise<void> {
  const seeded = (await getKv<number>('seeded')) ?? 0;
  if (seeded >= PRESET_VERSION) return;
  const t = new Date().toISOString();
  await db.transaction('rw', db.recipes, db.kv, async () => {
    for (const p of PRESETS) {
      const cur = await db.recipes.get(p.id);
      const row: Recipe = { ...p, createdAt: cur?.createdAt ?? t, updatedAt: t, rev: (cur?.rev ?? 0) + 1 };
      await db.recipes.put(row);
    }
    await setKv('seeded', PRESET_VERSION);
  });
}
