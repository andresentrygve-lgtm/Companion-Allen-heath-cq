import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/schema';
import { alive, create, remove, update, type NewOf } from '@/db/repo';
import type { Recipe } from '@/db/types';
import type { Formula } from '@/calc/bakers';

export function useRecipes(): Recipe[] | undefined {
  return useLiveQuery(async () => alive(await db.recipes.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'nb')), []);
}

export function useRecipe(id: string | undefined): Recipe | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.recipes.get(id)) ?? null) : null), [id]);
}

export function toFormula(r: Pick<Recipe, 'flours' | 'hydration' | 'salt' | 'levain' | 'levainHydration' | 'extras'>): Formula {
  return { flours: r.flours, hydration: r.hydration, salt: r.salt, levain: r.levain, levainHydration: r.levainHydration, extras: r.extras };
}

/** Lager en egen kopi (f.eks. av en grunnoppskrift) som hun kan endre fritt. */
export async function copyRecipe(r: Recipe, name = `${r.name} (min)`): Promise<Recipe> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, createdAt, updatedAt, rev, deletedAt, ...rest } = r;
  return create<Recipe>(db.recipes, { ...rest, name, isPreset: false } as NewOf<Recipe>);
}

export const saveRecipe = (id: string, changes: Partial<Recipe>) => update<Recipe>(db.recipes, id, changes);
export const deleteRecipe = (id: string) => remove<Recipe>(db.recipes, id);

/** «Rester» bruker surdeigsrester, ikke en levain som må bygges. */
export const usesDiscard = (r: Pick<Recipe, 'category'>) => r.category === 'rester';
