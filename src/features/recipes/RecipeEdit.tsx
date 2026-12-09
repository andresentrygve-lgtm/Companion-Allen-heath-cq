import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { Button, Card, Field, List, Screen, SectionLabel, Segmented, Stepper, cx } from '@/ui';
import { CATEGORY_LABEL } from '@/config/recipes';
import type { Extra, FlourPart, Ratio, Recipe, RecipeCategory } from '@/db/types';
import { fromPieces, statedForReal } from '@/calc/bakers';
import { num } from '@/lib/format';
import { saveRecipe, toFormula, useRecipe } from './data';

const RATIOS: Ratio[] = [
  [1, 1, 1],
  [1, 2, 2],
  [1, 3, 3],
  [1, 5, 5],
];

export function RecipeEdit() {
  const { id } = useParams();
  const recipe = useRecipe(id);
  const navigate = useNavigate();
  const [d, setD] = useState<Recipe | null>(null);

  useEffect(() => {
    if (recipe && !d) setD(structuredClone(recipe));
  }, [recipe, d]);

  if (!d) return <div className="min-h-dvh" />;
  const set = (patch: Partial<Recipe>) => setD({ ...d, ...patch });
  const flourSum = d.flours.reduce((a, f) => a + f.percent, 0);
  const b = fromPieces(toFormula(d), d.pieces, d.pieceWeight);

  const setFlour = (i: number, patch: Partial<FlourPart>) => set({ flours: d.flours.map((f, n) => (n === i ? { ...f, ...patch } : f)) });
  const setExtra = (i: number, patch: Partial<Extra>) => set({ extras: d.extras.map((e, n) => (n === i ? { ...e, ...patch } : e)) });

  async function onSave() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id: _id, createdAt, updatedAt, rev, ...changes } = d!;
    await saveRecipe(d!.id, { ...changes, name: changes.name.trim() || 'Uten navn', flours: changes.flours.filter((f) => f.type.trim()) });
    navigate(`/oppskrifter/${d!.id}`, { replace: true });
  }

  const inputCls = 'min-h-12 min-w-0 flex-1 rounded-xl bg-ink/6 px-3 text-[1.0625rem] outline-none focus:ring-2 focus:ring-accent';

  return (
    <Screen title="Rediger oppskrift" back={`/oppskrifter/${d.id}`}>
      <Field label="Navn" value={d.name} onChange={(e) => set({ name: e.target.value })} />
      <Field label="Beskrivelse" value={d.description ?? ''} onChange={(e) => set({ description: e.target.value })} placeholder="Valgfritt" />

      <SectionLabel>Type</SectionLabel>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(CATEGORY_LABEL) as RecipeCategory[]).map((c) => (
          <button
            key={c}
            onClick={() => set({ category: c })}
            className={cx(
              'min-h-11 rounded-full px-4 text-[0.9375rem] font-semibold',
              d.category === c ? 'bg-accent text-accent-ink' : 'glass text-ink-2',
            )}
          >
            {CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>

      <SectionLabel>Mel {flourSum !== 100 && <span className="text-warn normal-case">· summerer til {num(flourSum)} % (fordeles likevel riktig)</span>}</SectionLabel>
      <List>
        {d.flours.map((f, i) => (
          <div key={i} className="flex items-center gap-2 px-4 py-2">
            <input aria-label="Meltype" className={inputCls} value={f.type} onChange={(e) => setFlour(i, { type: e.target.value })} />
            <input
              aria-label="Prosent"
              inputMode="decimal"
              className={cx(inputCls, 'num max-w-20 flex-none text-right')}
              value={f.percent}
              onChange={(e) => setFlour(i, { percent: parseFloat(e.target.value.replace(',', '.')) || 0 })}
            />
            <span className="text-ink-2">%</span>
            <button aria-label="Fjern" className="grid size-11 place-items-center text-ink-3" onClick={() => set({ flours: d.flours.filter((_, n) => n !== i) })}>
              <X className="size-5" />
            </button>
          </div>
        ))}
        <button className="flex min-h-14 w-full items-center gap-2 px-4 text-accent" onClick={() => set({ flours: [...d.flours, { type: '', percent: 0 }] })}>
          <Plus className="size-5" /> Legg til meltype
        </button>
      </List>

      <SectionLabel>Bakerprosent</SectionLabel>
      <List>
        <Stepper label="Hydrering (oppgitt)" unit="%" value={d.hydration} min={0} max={130} onChange={(hydration) => set({ hydration })} />
        <Stepper label="Salt" unit="%" value={d.salt} min={0} max={6} step={0.1} decimals={1} onChange={(salt) => set({ salt })} />
        <Stepper label={d.category === 'rester' ? 'Surdeigsrester' : 'Levain'} unit="%" value={d.levain} min={0} max={300} step={5} onChange={(levain) => set({ levain })} />
        <Stepper label="Levainens hydrering" unit="%" value={d.levainHydration} min={50} max={200} step={5} onChange={(levainHydration) => set({ levainHydration })} />
      </List>
      <Card className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[0.9375rem] text-ink-2">Reell hydrering</div>
          <div className="num thin text-[2.5rem] leading-none">{num(b.realHydration, 1)} %</div>
        </div>
        <div className="flex flex-col gap-2">
          {[75, 80].map((target) => (
            <Button key={target} variant="secondary" onClick={() => set({ hydration: Math.round(statedForReal(toFormula(d), target) * 10) / 10 })}>
              Reell {target} %
            </Button>
          ))}
        </div>
      </Card>

      {d.category !== 'rester' && (
        <>
          <SectionLabel>Levainen bygges</SectionLabel>
          <Segmented
            value={d.levainRatio.join(':')}
            onChange={(v) => set({ levainRatio: v.split(':').map(Number) as Ratio })}
            options={RATIOS.map((r) => ({ value: r.join(':'), label: r.join(':') }))}
          />
        </>
      )}

      <SectionLabel>Andre ingredienser</SectionLabel>
      <List>
        {d.extras.map((e, i) => (
          <div key={i} className="flex items-center gap-2 px-4 py-2">
            <input aria-label="Ingrediens" className={inputCls} value={e.name} onChange={(ev) => setExtra(i, { name: ev.target.value })} />
            <input
              aria-label="Prosent"
              inputMode="decimal"
              className={cx(inputCls, 'num max-w-20 flex-none text-right')}
              value={e.percent}
              onChange={(ev) => setExtra(i, { percent: parseFloat(ev.target.value.replace(',', '.')) || 0 })}
            />
            <span className="text-ink-2">%</span>
            <button aria-label="Fjern" className="grid size-11 place-items-center text-ink-3" onClick={() => set({ extras: d.extras.filter((_, n) => n !== i) })}>
              <X className="size-5" />
            </button>
          </div>
        ))}
        <button className="flex min-h-14 w-full items-center gap-2 px-4 text-accent" onClick={() => set({ extras: [...d.extras, { name: '', percent: 0 }] })}>
          <Plus className="size-5" /> Legg til (frø, olje, melk …)
        </button>
      </List>

      <SectionLabel>Standard mengde</SectionLabel>
      <List>
        <Stepper label="Antall" value={d.pieces} min={1} max={48} onChange={(pieces) => set({ pieces })} />
        <Stepper label="Vekt per stk." unit="g" value={d.pieceWeight} min={50} max={3000} step={50} onChange={(pieceWeight) => set({ pieceWeight })} />
      </List>

      <SectionLabel>Steking</SectionLabel>
      <List>
        <Stepper label="Ovn" unit="°C" value={d.bake.ovenTemp} min={0} max={300} step={5} onChange={(ovenTemp) => set({ bake: { ...d.bake, ovenTemp } })} />
        <Stepper label="Med lokk" unit="min" value={d.bake.lidMinutes} min={0} max={60} onChange={(lidMinutes) => set({ bake: { ...d.bake, lidMinutes } })} />
        <Stepper label="Uten lokk" unit="min" value={d.bake.openMinutes} min={0} max={120} onChange={(openMinutes) => set({ bake: { ...d.bake, openMinutes } })} />
        <Stepper label="Kjernetemp." unit="°C" value={d.bake.coreTemp} min={0} max={100} onChange={(coreTemp) => set({ bake: { ...d.bake, coreTemp } })} />
      </List>
      <p className="px-1 text-[0.8125rem] text-ink-3">Stegene og tidene i bakeplanen følger oppskriften du kopierte fra.</p>

      <div className="pt-2">
        <Button size="lg" block onClick={onSave}>
          Lagre
        </Button>
      </div>
    </Screen>
  );
}
