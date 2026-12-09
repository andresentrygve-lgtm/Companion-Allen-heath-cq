import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Moon, Zap } from 'lucide-react';
import { Button, Card, List, Screen, SectionLabel, Sheet, Stepper, Toggle, cx } from '@/ui';
import { useSettings } from '@/app/useSettings';
import { useRecipes } from '@/features/recipes/data';
import { CATEGORY_ICON } from '@/features/recipes/RecipesScreen';
import { useStarter } from '@/features/starter/data';
import { earliestReady, planBake } from '@/domain/schedule';
import { formatHours } from '@/calc/fermentation';
import { weekdayClock } from '@/lib/format';
import type { Recipe } from '@/db/types';
import { createBake } from './data';
import { Timeline } from './Timeline';

const H = 3_600_000;

/** Neste lørdag kl. 10 – et godt standardvalg for helgebrød. */
function defaultReady(now = new Date()): number {
  const d = new Date(now);
  d.setHours(10, 0, 0, 0);
  const add = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + add);
  return d.getTime();
}

function toLocalInput(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function PlanScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const settings = useSettings();
  const recipes = useRecipes();
  const starter = useStarter();
  const [recipeId, setRecipeId] = useState(params.get('oppskrift') ?? 'preset-landbrod');
  const [pieces, setPieces] = useState<number | null>(params.get('antall') ? Number(params.get('antall')) : null);
  const [pieceWeight, setPieceWeight] = useState<number | null>(params.get('vekt') ? Number(params.get('vekt')) : null);
  const [readyAt, setReadyAt] = useState(defaultReady);
  const [roomTemp, setRoomTemp] = useState(settings.roomTemp);
  const [avoidNight, setAvoidNight] = useState(true);
  const [pickOpen, setPickOpen] = useState(false);

  const recipe = recipes?.find((r) => r.id === recipeId);
  useEffect(() => {
    if (recipe && pieces === null) {
      setPieces(recipe.pieces);
      setPieceWeight(recipe.pieceWeight);
    }
  }, [recipe, pieces]);
  useEffect(() => {
    setRoomTemp(settings.roomTemp);
  }, [settings.roomTemp]);

  const plan = useMemo(
    () => (recipe ? planBake({ recipe, readyAt, roomTemp, peakFactor: starter?.peakFactor, avoidNight }) : null),
    [recipe, readyAt, roomTemp, starter?.peakFactor, avoidNight],
  );

  if (!recipes) return <div className="min-h-dvh" />;
  if (!recipe || !plan) return null;

  const now = Date.now();
  const tooLate = plan.start < now - 5 * 60_000;
  const Icon = CATEGORY_ICON[recipe.category];
  const changedCold = plan.coldMinutes !== undefined && plan.coldMinutes !== recipe.steps.find((s) => s.kind === 'kald')?.minutes;

  async function save() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, createdAt, updatedAt, rev, deletedAt, ...frozen } = recipe!;
    const b = await createBake({
      recipeId: recipe!.id,
      recipe: frozen,
      pieces: pieces ?? recipe!.pieces,
      pieceWeight: pieceWeight ?? recipe!.pieceWeight,
      readyAt,
      roomTemp,
      fridgeTemp: settings.fridgeTemp,
      steps: plan!.steps,
      status: 'planlagt',
    });
    navigate(`/bake/${b.id}`, { replace: true });
  }

  return (
    <Screen title="Planlegg bake" back="/bake">
      <Card onClick={() => setPickOpen(true)} className="flex items-center gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-accent/15 text-accent">
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[1.25rem] font-semibold">{recipe.name}</div>
          <div className="text-[0.9375rem] text-ink-2">Trykk for å bytte oppskrift</div>
        </div>
      </Card>

      <List>
        <Stepper label="Antall" value={pieces ?? recipe.pieces} min={1} max={48} onChange={setPieces} />
        <Stepper label="Vekt per stk." unit="g" value={pieceWeight ?? recipe.pieceWeight} min={50} max={3000} step={50} onChange={setPieceWeight} />
      </List>

      <SectionLabel>Ferdig</SectionLabel>
      <Card>
        <div className="num thin text-[2.75rem] leading-none first-letter:uppercase">{weekdayClock(readyAt, now)}</div>
        <input
          type="datetime-local"
          aria-label="Når skal brødet være ferdig"
          value={toLocalInput(readyAt)}
          onChange={(e) => e.target.value && setReadyAt(new Date(e.target.value).getTime())}
          className="mt-4 min-h-tap w-full rounded-2xl bg-ink/6 px-4 text-[1.0625rem] text-ink outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Button variant="secondary" className="px-2" onClick={() => setReadyAt(readyAt - H)}>
            −1 t
          </Button>
          <Button variant="secondary" className="px-2" onClick={() => setReadyAt(readyAt + H)}>
            +1 t
          </Button>
          <Button variant="secondary" className="px-2" icon={Zap} onClick={() => setReadyAt(earliestReady({ recipe, roomTemp, peakFactor: starter?.peakFactor }, Date.now()))}>
            Snarest
          </Button>
        </div>
      </Card>

      <List>
        <Stepper label="Romtemperatur" unit="°C" value={roomTemp} min={15} max={32} step={0.5} decimals={1} onChange={setRoomTemp} />
        <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-2">
          <div>
            <div className="text-[1.0625rem]">Unngå steg om natta</div>
            <div className="text-[0.8125rem] text-ink-3">Justerer kald heving (23:00–06:30)</div>
          </div>
          <Toggle checked={avoidNight} onChange={setAvoidNight} label="Unngå steg om natta" />
        </div>
      </List>

      {tooLate && (
        <Card className="flex gap-3 border-danger/40">
          <AlertTriangle className="size-6 shrink-0 text-danger" />
          <p className="text-[0.9375rem]">
            Første steg skulle startet {weekdayClock(plan.start, now)}. Velg et senere tidspunkt, eller trykk «Snarest».
          </p>
        </Card>
      )}
      {!tooLate && plan.nightActions > 0 && (
        <Card className="flex gap-3">
          <Moon className="size-6 shrink-0 text-cold" />
          <p className="text-[0.9375rem] text-ink-2">
            {plan.nightActions === 1 ? 'Ett steg havner' : `${plan.nightActions} steg havner`} om natta. Prøv å flytte ferdig-tiden.
          </p>
        </Card>
      )}

      <SectionLabel>
        Tidslinje · starter {weekdayClock(plan.start, now)}
      </SectionLabel>
      <Timeline steps={plan.steps} now={now} />
      <p className="px-1 text-[0.8125rem] text-ink-3">
        Levain og heving er justert for {roomTemp} °C
        {starter?.peakFactor ? ` og for ${starter.name} sitt tempo` : ''}.
        {changedCold && ` Kald heving er satt til ${formatHours(plan.coldMinutes! / 60)} for å unngå nattsteg.`}
      </p>

      <div className="pt-2">
        <Button size="lg" block onClick={save} disabled={tooLate}>
          Lagre planen
        </Button>
      </div>

      <Sheet open={pickOpen} onClose={() => setPickOpen(false)} title="Velg oppskrift">
        <div className="flex flex-col gap-2">
          {recipes.map((r: Recipe) => {
            const I = CATEGORY_ICON[r.category];
            return (
              <button
                key={r.id}
                onClick={() => {
                  setRecipeId(r.id);
                  setPieces(r.pieces);
                  setPieceWeight(r.pieceWeight);
                  setPickOpen(false);
                }}
                className={cx('flex min-h-14 items-center gap-3 rounded-2xl px-4 text-left text-[1.0625rem]', r.id === recipeId ? 'bg-accent/15 font-semibold text-accent' : 'bg-ink/5')}
              >
                <I className="size-5" /> {r.name}
              </button>
            );
          })}
        </div>
      </Sheet>
    </Screen>
  );
}
