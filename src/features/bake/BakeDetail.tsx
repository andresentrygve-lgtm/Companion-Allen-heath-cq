import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, Play, X } from 'lucide-react';
import { Button, Card, Empty, List, Pill, Screen, SectionLabel, Sheet } from '@/ui';
import { actionsOf, currentIndex } from '@/domain/schedule';
import { buildIcs, openIcs } from '@/domain/ics';
import { fromPieces, levainBuild } from '@/calc/bakers';
import { toFormula, usesDiscard } from '@/features/recipes/data';
import { g, longDate, ratioText, weekdayClock } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import type { Bake } from '@/db/types';
import { cancelBake, useBake } from './data';
import { Timeline } from './Timeline';

const STATUS: Record<Bake['status'], { label: string; tone: 'accent' | 'ok' | 'muted' | 'warn' }> = {
  planlagt: { label: 'Planlagt', tone: 'accent' },
  aktiv: { label: 'I gang', tone: 'ok' },
  ferdig: { label: 'Ferdig', tone: 'muted' },
  avbrutt: { label: 'Avbrutt', tone: 'warn' },
};

export function exportBakeIcs(bake: Bake) {
  const actions = actionsOf(bake.steps).filter((a) => !bake.steps[a.stepIndex].doneAt);
  const events = actions.map((a, n) => {
    const s = bake.steps[a.stepIndex];
    return {
      uid: `${bake.id}-${n}`,
      start: a.at,
      end: a.at + Math.min(s.minutes, s.kind === 'strekk' ? 5 : 30) * 60_000,
      title: `🍞 ${a.label}`,
      description: [bake.recipe.name, s.hint].filter(Boolean).join('\n'),
      alarmMinutesBefore: 0,
    };
  });
  events.push({ uid: `${bake.id}-ferdig`, start: bake.readyAt, end: bake.readyAt + 15 * 60_000, title: `🍞 ${bake.recipe.name} er ferdig`, description: '', alarmMinutesBefore: 0 });
  openIcs(buildIcs(events, `Levain – ${bake.recipe.name}`), `bakeplan-${new Date(bake.readyAt).toISOString().slice(0, 10)}.ics`);
}

export function BakeDetail() {
  const { id } = useParams();
  const bake = useBake(id);
  const navigate = useNavigate();
  const now = useNow();
  const [confirm, setConfirm] = useState(false);

  if (bake === undefined) return <div className="min-h-dvh" />;
  if (!bake) return <Screen title="Bake" back="/bake"><Empty title="Fant ikke baken" /></Screen>;

  const b = fromPieces(toFormula(bake.recipe), bake.pieces, bake.pieceWeight);
  const build = levainBuild(b.levain, bake.recipe.levainRatio, 10);
  const discard = usesDiscard(bake.recipe);
  const open = bake.status === 'planlagt' || bake.status === 'aktiv';
  const cur = currentIndex(bake.steps);
  const st = STATUS[bake.status];

  return (
    <Screen title={bake.recipe.name} subtitle={`Ferdig ${weekdayClock(bake.readyAt, now)} · ${longDate(new Date(bake.readyAt))}`} back="/bake" action={<Pill tone={st.tone}>{st.label}</Pill>}>
      {open && (
        <>
          <Button size="lg" block icon={Play} onClick={() => navigate(`/bake/modus/${bake.id}`)}>
            {bake.status === 'aktiv' ? 'Fortsett i bakemodus' : 'Åpne bakemodus'}
          </Button>
          <Card>
            <div className="text-[1.0625rem] font-medium">Få påminnelser</div>
            <p className="mt-1 text-[0.9375rem] text-ink-2">
              Varsler fra appen er upålitelige når den er lukket. Legg planen i kalenderen, så varsler telefonen ved hvert steg.
            </p>
            <Button className="mt-4" variant="secondary" block icon={CalendarPlus} onClick={() => exportBakeIcs(bake)}>
              Legg i kalenderen
            </Button>
          </Card>
        </>
      )}

      <SectionLabel>Ingredienser · {bake.pieces} × {g(bake.pieceWeight)} g</SectionLabel>
      <List>
        {[
          ...b.flours.map((f) => [f.name, f.grams] as const),
          ...(b.water > 0 ? [['Vann', b.water] as const] : []),
          [discard ? 'Surdeigsrester' : 'Levain', b.levain] as const,
          ['Salt', b.salt] as const,
          ...b.extras.map((e) => [e.name, e.grams] as const),
        ].map(([name, grams]) => (
          <div key={name} className="flex min-h-12 items-center justify-between px-4 py-2">
            <span className="text-[1.0625rem]">{name}</span>
            <span className="num text-[1.25rem] font-light">
              {g(grams)} <span className="text-[0.875rem] text-ink-2">g</span>
            </span>
          </div>
        ))}
      </List>
      {!discard && b.levain > 0 && (
        <p className="px-1 text-[0.875rem] text-ink-2">
          Levain ({ratioText(bake.recipe.levainRatio)}): {g(build.starter)} g surdeig + {g(build.flour)} g mel + {g(build.water)} g vann.
        </p>
      )}

      <SectionLabel>Tidslinje</SectionLabel>
      <Timeline steps={bake.steps} current={open ? cur : -1} now={now} />

      {open && (
        <Button variant="ghost" block icon={X} onClick={() => setConfirm(true)}>
          Avbryt baken
        </Button>
      )}
      {bake.status === 'ferdig' && (
        <Button variant="secondary" block onClick={() => navigate(`/dagbok/${bake.id}`)}>
          Åpne i dagboken
        </Button>
      )}

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Avbryte baken?">
        <p className="text-[1rem] text-ink-2">Planen stoppes og timerne slettes. Kalenderhendelser må slettes i Kalender-appen.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Button
            variant="danger"
            block
            onClick={async () => {
              await cancelBake(bake);
              setConfirm(false);
            }}
          >
            Avbryt baken
          </Button>
          <Button variant="secondary" block onClick={() => setConfirm(false)}>
            Fortsett
          </Button>
        </div>
      </Sheet>
    </Screen>
  );
}
