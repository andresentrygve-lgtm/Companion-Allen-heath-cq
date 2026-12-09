import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, Copy, Pencil, Trash2 } from 'lucide-react';
import { BigNumber, Button, Card, Empty, IconButton, List, Screen, SectionLabel, Segmented, Sheet, Stepper, cx } from '@/ui';
import { fromDoughWeight, fromPieces, levainBuild, scalePieces } from '@/calc/bakers';
import { g, num, pct, ratioText } from '@/lib/format';
import { copyRecipe, deleteRecipe, toFormula, usesDiscard, useRecipe } from './data';

type Mode = 'brod' | 'total';

export function RecipeDetail() {
  const { id } = useParams();
  const recipe = useRecipe(id);
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('brod');
  const [pieces, setPieces] = useState(2);
  const [pieceWeight, setPieceWeight] = useState(900);
  const [total, setTotal] = useState(1800);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!recipe) return;
    setPieces(recipe.pieces);
    setPieceWeight(recipe.pieceWeight);
    setTotal(recipe.pieces * recipe.pieceWeight);
  }, [recipe]);

  const b = useMemo(() => {
    if (!recipe) return null;
    const f = toFormula(recipe);
    return mode === 'brod' ? fromPieces(f, pieces, pieceWeight) : fromDoughWeight(f, total);
  }, [recipe, mode, pieces, pieceWeight, total]);

  if (recipe === undefined) return <div className="min-h-dvh" />;
  if (recipe === null || !b) return <Screen title="Oppskrift" back="/oppskrifter"><Empty title="Fant ikke oppskriften" /></Screen>;

  const discard = usesDiscard(recipe);
  const build = levainBuild(b.levain, recipe.levainRatio, 10);
  const enriched = recipe.extras.some((e) => e.water);

  function scale(factor: number) {
    if (mode === 'total') return setTotal(Math.round(total * factor));
    const s = scalePieces(pieces, pieceWeight, factor);
    setPieces(s.pieces);
    setPieceWeight(s.pieceWeight);
  }

  async function onCopy() {
    const r = await copyRecipe(recipe!);
    navigate(`/oppskrifter/${r.id}/rediger`, { replace: true });
  }

  const rows: { name: string; grams: number; percent?: number; sub?: string; strong?: boolean }[] = [
    ...b.flours.map((f) => ({ name: f.name, grams: f.grams, percent: f.percent })),
    ...(recipe.hydration > 0 ? [{ name: 'Vann', grams: b.water, percent: recipe.hydration }] : []),
    {
      name: discard ? 'Surdeigsrester' : 'Levain',
      grams: b.levain,
      percent: recipe.levain,
      sub: `${g(b.levainFlour)} g mel + ${g(b.levainWater)} g vann`,
    },
    { name: 'Salt', grams: b.salt, percent: recipe.salt },
    ...b.extras.map((e) => ({ name: e.name, grams: e.grams, percent: e.percent })),
  ];

  return (
    <Screen
      title={recipe.name}
      subtitle={recipe.description}
      back="/oppskrifter"
      action={
        recipe.isPreset ? (
          <IconButton icon={Copy} label="Lag egen kopi" onClick={onCopy} />
        ) : (
          <div className="flex gap-2">
            <IconButton icon={Trash2} label="Slett oppskrift" onClick={() => setConfirmDelete(true)} />
            <IconButton icon={Pencil} label="Rediger" to={`/oppskrifter/${recipe.id}/rediger`} />
          </div>
        )
      }
    >
      {/* Hovedtall: reell hydrering */}
      <Card className="flex items-end justify-between gap-4">
        <BigNumber
          value={num(b.realHydration, 1)}
          unit="%"
          label={enriched ? 'Reell hydrering (med melk/egg)' : 'Reell hydrering'}
          size="xl"
        />
        <div className="pb-1 text-right text-[0.9375rem] text-ink-2">
          <div>
            Oppgitt <span className="num font-semibold text-ink">{pct(b.statedHydration, 0)}</span>
          </div>
          <div>
            Deig <span className="num font-semibold text-ink">{g(b.totalDough)} g</span>
          </div>
        </div>
      </Card>

      <Segmented<Mode>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'brod', label: 'Antall × vekt' },
          { value: 'total', label: 'Total deig' },
        ]}
      />
      <List>
        {mode === 'brod' ? (
          <>
            <Stepper label="Antall" value={pieces} min={1} max={48} onChange={setPieces} />
            <Stepper label="Vekt per stk." unit="g" value={pieceWeight} min={50} max={3000} step={50} onChange={setPieceWeight} />
          </>
        ) : (
          <Stepper label="Total deigvekt" unit="g" value={total} min={100} max={20000} step={100} onChange={setTotal} />
        )}
      </List>
      <div className="grid grid-cols-4 gap-2">
        {[
          ['½×', 0.5],
          ['1×', 1],
          ['1½×', 1.5],
          ['2×', 2],
        ].map(([label, f]) => (
          <Button
            key={label}
            variant="secondary"
            onClick={() => {
              if (f === 1) {
                setPieces(recipe.pieces);
                setPieceWeight(recipe.pieceWeight);
                setTotal(recipe.pieces * recipe.pieceWeight);
              } else scale(f as number);
            }}
          >
            {label}
          </Button>
        ))}
      </div>

      <SectionLabel>Ingredienser</SectionLabel>
      <List>
        {rows.map((r) => (
          <div key={r.name} className="flex min-h-14 items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="text-[1.0625rem]">{r.name}</div>
              {r.sub && <div className="text-[0.8125rem] text-ink-3">{r.sub}</div>}
            </div>
            {r.percent !== undefined && <div className="num w-16 text-right text-[0.9375rem] text-ink-3">{pct(r.percent, r.percent % 1 ? 1 : 0)}</div>}
            <div className={cx('num w-24 text-right text-[1.5rem] font-light', r.strong && 'font-normal')}>
              {g(r.grams)}
              <span className="ml-0.5 text-[0.9375rem] text-ink-2">g</span>
            </div>
          </div>
        ))}
      </List>
      <p className="px-1 text-[0.8125rem] text-ink-3">
        Prosentene er av melet i hoveddeigen ({g(b.flour)} g). Totalt mel med levain: {g(b.totalFlour)} g · salt {pct(b.realSalt)} av alt melet.
      </p>

      {!discard && b.levain > 0 && (
        <>
          <SectionLabel>Lag levainen</SectionLabel>
          <Card>
            <div className="text-[0.9375rem] text-ink-2">
              Forhold {ratioText(recipe.levainRatio)} · {g(build.total)} g (inkl. 10 % ekstra til glasset)
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              {[
                ['Surdeig', build.starter],
                ['Mel', build.flour],
                ['Vann', build.water],
              ].map(([label, v]) => (
                <div key={label as string}>
                  <div className="num thin text-[2rem] leading-none">{g(v as number)}</div>
                  <div className="mt-1 text-[0.8125rem] text-ink-2">{label} (g)</div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      <SectionLabel>Steking</SectionLabel>
      <Card>
        {recipe.bake.ovenTemp > 0 ? (
          <div className="flex items-end gap-6">
            <BigNumber value={recipe.bake.ovenTemp} unit="°C" size="lg" label="Ovn" />
            {recipe.bake.lidMinutes > 0 && <BigNumber value={recipe.bake.lidMinutes} unit="min" size="lg" label="Med lokk" />}
            <BigNumber value={recipe.bake.openMinutes} unit="min" size="lg" label={recipe.bake.lidMinutes > 0 ? `Uten lokk${recipe.bake.openTemp ? `, ${recipe.bake.openTemp} °C` : ''}` : 'Steketid'} />
          </div>
        ) : null}
        {recipe.bake.coreTemp > 0 && <p className="mt-4 text-[0.9375rem] text-ink-2">Ferdig ved {recipe.bake.coreTemp} °C kjernetemperatur.</p>}
        {recipe.bake.note && <p className="mt-2 text-[0.9375rem] text-ink-2">{recipe.bake.note}</p>}
      </Card>

      <div className="pt-2">
        <Button
          size="lg"
          block
          icon={CalendarClock}
          onClick={() => navigate(`/bake/ny?oppskrift=${recipe.id}&antall=${mode === 'brod' ? pieces : 1}&vekt=${mode === 'brod' ? pieceWeight : total}`)}
        >
          Planlegg bake
        </Button>
      </div>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Slette oppskriften?">
        <p className="text-[1rem] text-ink-2">«{recipe.name}» forsvinner fra listen. Bakster i dagboken beholder sin kopi.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Button
            variant="danger"
            block
            onClick={async () => {
              await deleteRecipe(recipe.id);
              navigate('/oppskrifter', { replace: true });
            }}
          >
            Slett
          </Button>
          <Button variant="secondary" block onClick={() => setConfirmDelete(false)}>
            Avbryt
          </Button>
        </div>
      </Sheet>
    </Screen>
  );
}
