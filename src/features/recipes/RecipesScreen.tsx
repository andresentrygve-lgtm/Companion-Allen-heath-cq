import { useNavigate } from 'react-router-dom';
import { Cookie, Croissant, Pizza, Plus, Recycle, Wheat, type LucideIcon } from 'lucide-react';
import { IconButton, List, ListRow, Screen, SectionLabel } from '@/ui';
import type { Recipe, RecipeCategory } from '@/db/types';
import { fromPieces } from '@/calc/bakers';
import { num } from '@/lib/format';
import { copyRecipe, toFormula, useRecipes } from './data';

export const CATEGORY_ICON: Record<RecipeCategory, LucideIcon> = {
  brod: Wheat,
  grovt: Wheat,
  rug: Wheat,
  focaccia: Croissant,
  pizza: Pizza,
  sott: Cookie,
  rester: Recycle,
};

function subtitle(r: Recipe) {
  const b = fromPieces(toFormula(r), r.pieces, r.pieceWeight);
  const what = r.pieces === 1 ? `${num(r.pieceWeight)} g` : `${r.pieces} × ${num(r.pieceWeight)} g`;
  return r.category === 'rester' || r.category === 'sott' ? what : `${what} · ${num(b.realHydration)} % hydrering`;
}

export function RecipesScreen() {
  const recipes = useRecipes();
  const navigate = useNavigate();
  const mine = recipes?.filter((r) => !r.isPreset) ?? [];
  const presets = recipes?.filter((r) => r.isPreset) ?? [];

  async function createNew() {
    const base = presets.find((p) => p.id === 'preset-landbrod') ?? presets[0];
    if (!base) return;
    const r = await copyRecipe(base, 'Ny oppskrift');
    navigate(`/oppskrifter/${r.id}/rediger`);
  }

  return (
    <Screen title="Oppskrifter" subtitle="Bakerprosent regnes ut automatisk" action={<IconButton icon={Plus} label="Ny oppskrift" onClick={createNew} />}>
      {mine.length > 0 && (
        <>
          <SectionLabel>Mine oppskrifter</SectionLabel>
          <List>
            {mine.map((r) => (
              <ListRow key={r.id} icon={CATEGORY_ICON[r.category]} title={r.name} subtitle={subtitle(r)} to={`/oppskrifter/${r.id}`} />
            ))}
          </List>
        </>
      )}
      <SectionLabel>Grunnoppskrifter</SectionLabel>
      <List>
        {presets.map((r) => (
          <ListRow
            key={r.id}
            icon={CATEGORY_ICON[r.category]}
            tone={r.category === 'rester' ? 'ok' : 'accent'}
            title={r.name}
            subtitle={r.category === 'rester' ? `Bruker rester · ${subtitle(r)}` : subtitle(r)}
            to={`/oppskrifter/${r.id}`}
          />
        ))}
      </List>
    </Screen>
  );
}
