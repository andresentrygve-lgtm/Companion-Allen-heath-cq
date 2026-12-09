import { useEffect, useState } from 'react';
import { CalendarPlus, FlaskConical, Mountain, Pencil, Refrigerator, Sparkles, Trash2, TrendingUp } from 'lucide-react';
import { BigNumber, Button, Card, Empty, Field, IconButton, List, ListRow, Pill, Screen, SectionLabel, Segmented, Sheet, Stepper, cx } from '@/ui';
import { PhotoButton, Thumb } from '@/ui/PhotoButton';
import type { Feeding, Starter, StarterLocation } from '@/db/types';
import { factorText, modelPeakHours, nextFridgeFeeding, predictedPeakAt, starterStatus } from '@/domain/starter';
import { buildIcs, openIcs } from '@/domain/ics';
import { useSettings } from '@/app/useSettings';
import { useNow } from '@/lib/useNow';
import { clock, longDate, num, ratioText, relative, weekdayClock } from '@/lib/format';
import { formatHours } from '@/calc/fermentation';
import { FeedSheet, FLOURS } from './FeedSheet';
import { StatusRing } from './StatusRing';
import { addRise, clearPeak, createStarter, deleteFeeding, markPeak, updateStarter, useFeedings, useRiseLogs, useStarter } from './data';

export function StarterScreen() {
  const starter = useStarter();
  const feedings = useFeedings(starter?.id);
  const settings = useSettings();
  const now = useNow();
  const [feedOpen, setFeedOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  if (starter === undefined || feedings === undefined) return <div className="min-h-dvh" />;
  if (starter === null)
    return (
      <Screen title="Surdeig">
        <Empty
          icon={FlaskConical}
          title="Legg til surdeigen din"
          text="Gi den et navn, så holder appen styr på matingene og når den er på topp."
          action={
            <Button block size="lg" onClick={() => setEditOpen(true)}>
              Legg til surdeig
            </Button>
          }
        />
        <StarterForm open={editOpen} onClose={() => setEditOpen(false)} />
      </Screen>
    );

  const last = feedings[0];
  const st = starterStatus(starter, last, now, settings.fridgeReminderDays);
  const learned = feedings.filter((f) => f.peakAt).length;

  return (
    <Screen title={starter.name} subtitle={`${starter.flour} · ${starter.hydration} % hydrering`} action={<IconButton icon={Pencil} label="Endre surdeigen" onClick={() => setEditOpen(true)} />}>
      {/* Status */}
      <Card className="flex flex-col items-center gap-4 pt-7">
        <StatusRing progress={st.progress} tone={st.tone}>
          <StatusCenter status={st} now={now} />
        </StatusRing>
        <Pill tone={st.tone} dot>
          {st.label}
        </Pill>
        {last && (
          <p className="text-center text-[0.9375rem] text-ink-2">
            Matet {weekdayClock(last.at, now)} · {ratioText(last.ratio)} · {num(last.roomTemp, 1)} °C
          </p>
        )}
      </Card>

      <Button size="lg" block onClick={() => setFeedOpen(true)}>
        Matet nå
      </Button>

      <Segmented<StarterLocation>
        value={starter.location}
        onChange={(location) => updateStarter(starter.id, { location, locationSince: Date.now() })}
        options={[
          { value: 'benk', label: 'På benken' },
          { value: 'kjoleskap', label: 'I kjøleskapet' },
        ]}
      />

      {starter.location === 'kjoleskap' && last && <FridgeCard starter={starter} last={last} days={settings.fridgeReminderDays} />}

      {last && starter.location === 'benk' && <RiseCard starter={starter} feeding={last} now={now} />}

      {learned > 0 && starter.peakFactor !== undefined && (
        <Card className="flex items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ok/15 text-ok">
            <Sparkles className="size-[1.375rem]" />
          </span>
          <div>
            <div className="text-[1.0625rem] font-medium">{factorText(starter.peakFactor)}</div>
            <div className="text-[0.9375rem] text-ink-2">
              Lært fra {learned} {learned === 1 ? 'markert topp' : 'markerte topper'}. Estimatene justeres automatisk.
            </div>
          </div>
        </Card>
      )}

      {feedings.length > 0 && (
        <>
          <SectionLabel>Logg</SectionLabel>
          <List>
            {feedings.slice(0, 14).map((f) => (
              <FeedingRow key={f.id} f={f} starter={starter} />
            ))}
          </List>
        </>
      )}

      <FeedSheet open={feedOpen} onClose={() => setFeedOpen(false)} starter={starter} last={last} />
      <StarterForm open={editOpen} onClose={() => setEditOpen(false)} starter={starter} />
    </Screen>
  );
}

function StatusCenter({ status, now }: { status: ReturnType<typeof starterStatus>; now: number }) {
  if (status.state === 'ny') return <span className="px-6 text-[0.9375rem] text-ink-2">Trykk «Matet nå» for å starte</span>;
  if (status.state === 'sover' || status.state === 'sover-sulten')
    return (
      <div>
        <Refrigerator className={cx('mx-auto mb-1 size-7', status.state === 'sover' ? 'text-cold' : 'text-warn')} strokeWidth={1.6} />
        <div className="num thin text-[2.5rem] leading-none">{Math.floor((status.since ?? 0) / 86_400_000)}</div>
        <div className="mt-1 text-[0.8125rem] text-ink-2">dager siden mat</div>
      </div>
    );
  if (status.state === 'stiger' && status.peakAt)
    return (
      <div>
        <div className="text-[0.8125rem] text-ink-2">Topp ca.</div>
        <div className="num thin text-[2.75rem] leading-none">{clock(status.peakAt)}</div>
        <div className="mt-1 text-[0.8125rem] text-ink-2">{relative(status.peakAt - now)}</div>
      </div>
    );
  if (status.state === 'topp')
    return (
      <div>
        <Mountain className="mx-auto size-10 text-ok" strokeWidth={1.6} />
        <div className="mt-1 text-[0.9375rem] font-semibold text-ok">Klar</div>
      </div>
    );
  return (
    <div>
      <div className="num thin text-[2.5rem] leading-none">{formatHours((status.since ?? 0) / 3_600_000).replace(/ \d+ min$/, '')}</div>
      <div className="mt-1 text-[0.8125rem] text-ink-2">siden mat</div>
    </div>
  );
}

/* ── Heving: logg prosent og bilde, markér toppen ── */

const RISE_CHIPS = [25, 50, 75, 100, 150, 200];

function RiseCard({ starter, feeding, now }: { starter: Starter; feeding: Feeding; now: number }) {
  const logs = useRiseLogs(feeding.id) ?? [];
  const [open, setOpen] = useState(false);
  const [rise, setRise] = useState(50);
  const [photoId, setPhotoId] = useState<string>();
  const latest = logs[logs.length - 1];
  const predicted = predictedPeakAt(feeding, starter);

  useEffect(() => {
    if (open) {
      setRise(latest?.risePercent ?? 50);
      setPhotoId(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <SectionLabel>Heving siden mating</SectionLabel>
      <Card>
        <div className="flex items-end justify-between gap-4">
          <BigNumber value={latest ? `+${latest.risePercent}` : '–'} unit="%" size="lg" label={latest ? `Logget ${clock(latest.at)}` : 'Sett en strikk ved startnivået'} />
          {feeding.peakAt ? (
            <div className="text-right text-[0.9375rem] text-ink-2">
              Topp kl. <span className="font-semibold text-ok">{clock(feeding.peakAt)}</span>
              <div>Estimat var {clock(predicted)}</div>
            </div>
          ) : (
            <div className="text-right text-[0.9375rem] text-ink-2">
              Estimert topp
              <div className="num text-[1.25rem] text-ink">{clock(predicted)}</div>
            </div>
          )}
        </div>
        {logs.some((l) => l.photoId) && (
          <div className="mt-4 flex gap-2 overflow-x-auto">
            {logs
              .filter((l) => l.photoId)
              .map((l) => (
                <figure key={l.id} className="shrink-0">
                  <Thumb photoId={l.photoId} className="size-20 rounded-2xl" />
                  <figcaption className="mt-1 text-center text-[0.75rem] text-ink-2">+{l.risePercent} %</figcaption>
                </figure>
              ))}
          </div>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" className="px-3" icon={TrendingUp} onClick={() => setOpen(true)}>
            Logg heving
          </Button>
          {feeding.peakAt ? (
            <Button variant="ghost" onClick={() => clearPeak(starter, feeding)}>
              Angre topp
            </Button>
          ) : (
            <Button variant="secondary" className="px-3" icon={Mountain} onClick={() => markPeak(starter, feeding, now, latest?.risePercent)}>
              Topp nå
            </Button>
          )}
        </div>
      </Card>

      <Sheet open={open} onClose={() => setOpen(false)} title="Logg heving">
        <div className="flex flex-col gap-4">
          <div className="text-center">
            <div className="num thin text-[4.5rem] leading-none">+{rise} %</div>
            <div className="mt-1 text-[0.9375rem] text-ink-2">{rise >= 100 ? `${num(1 + rise / 100, 1)} × startvolum` : 'over startnivået'}</div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {RISE_CHIPS.map((r) => (
              <button
                key={r}
                onClick={() => setRise(r)}
                className={cx('min-h-14 rounded-2xl text-[1.125rem] font-semibold', r === rise ? 'bg-accent text-accent-ink' : 'bg-ink/6 text-ink-2')}
              >
                +{r} %
              </button>
            ))}
          </div>
          <List>
            <Stepper label="Heving" unit="%" value={rise} min={0} max={400} step={5} onChange={setRise} />
          </List>
          <PhotoButton photoId={photoId} onChange={setPhotoId} label="Ta bilde av glasset" className="aspect-[4/3]" />
          <Button
            size="lg"
            block
            onClick={async () => {
              await addRise({ feedingId: feeding.id, at: Date.now(), risePercent: rise, photoId });
              setOpen(false);
            }}
          >
            Lagre
          </Button>
        </div>
      </Sheet>
    </>
  );
}

/* ── Kjøleskap: neste mating og kalenderpåminnelse ── */

function FridgeCard({ starter, last, days }: { starter: Starter; last: Feeding; days: number }) {
  const next = nextFridgeFeeding(last, days);
  function addToCalendar() {
    const ics = buildIcs(
      [
        {
          uid: `fridge-${last.id}`,
          start: next,
          end: next + 15 * 60_000,
          title: `Mat ${starter.name}`,
          description: `${starter.name} har stått i kjøleskapet i ${days} dager. Ta den ut og gi den mat.`,
          alarmMinutesBefore: 0,
        },
      ],
      'Levain',
    );
    openIcs(ics, `mat-${starter.name.toLowerCase().replace(/\W+/g, '-')}.ics`);
  }
  return (
    <Card>
      <div className="text-[0.9375rem] text-ink-2">Neste mating</div>
      <div className="mt-1 text-[1.375rem] font-semibold">{longDate(new Date(next))}</div>
      <p className="mt-1 text-[0.9375rem] text-ink-2">Påminnelsen i appen virker bare når den er åpen. Legg den i kalenderen, så varsler telefonen deg.</p>
      <Button className="mt-4" variant="secondary" block icon={CalendarPlus} onClick={addToCalendar}>
        Legg i kalenderen
      </Button>
    </Card>
  );
}

/* ── Rad i loggen ── */

function FeedingRow({ f, starter }: { f: Feeding; starter: Starter }) {
  const [open, setOpen] = useState(false);
  const hours = f.peakAt ? (f.peakAt - f.at) / 3_600_000 : undefined;
  return (
    <>
      <ListRow
        title={`${weekdayClock(f.at)} · ${ratioText(f.ratio)}`}
        subtitle={
          hours
            ? `Topp etter ${formatHours(hours)} (modell ${formatHours(modelPeakHours(f))}) · ${num(f.roomTemp, 1)} °C`
            : `${f.starterGrams} + ${f.flourGrams} + ${f.waterGrams} g · ${f.flour} · ${num(f.roomTemp, 1)} °C`
        }
        trailing={f.peakAt ? <Mountain className="size-5 text-ok" /> : undefined}
        onClick={() => setOpen(true)}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="Mating">
        <p className="text-[1rem] text-ink-2">
          {longDate(new Date(f.at))} kl. {clock(f.at)} · {ratioText(f.ratio)} · {f.starterGrams} g surdeig, {f.flourGrams} g {f.flour.toLowerCase()}, {f.waterGrams} g vann
        </p>
        <Button
          className="mt-6"
          variant="danger"
          block
          icon={Trash2}
          onClick={async () => {
            await deleteFeeding(starter, f.id);
            setOpen(false);
          }}
        >
          Slett matingen
        </Button>
      </Sheet>
    </>
  );
}

/* ── Ny / endre surdeig ── */

function StarterForm({ open, onClose, starter }: { open: boolean; onClose: () => void; starter?: Starter }) {
  const [name, setName] = useState('');
  const [flour, setFlour] = useState('Hvete');
  const [hydration, setHydration] = useState(100);
  useEffect(() => {
    if (!open) return;
    setName(starter?.name ?? '');
    setFlour(starter?.flour ?? 'Hvete');
    setHydration(starter?.hydration ?? 100);
  }, [open, starter]);

  async function save() {
    const n = name.trim() || 'Surdeigen';
    if (starter) await updateStarter(starter.id, { name: n, flour, hydration });
    else await createStarter({ name: n, flour, hydration, location: 'benk', locationSince: Date.now() });
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={starter ? 'Endre surdeigen' : 'Ny surdeig'}>
      <div className="flex flex-col gap-4">
        <Field label="Navn" value={name} onChange={(e) => setName(e.target.value)} placeholder="F.eks. Bobby" autoFocus={!starter} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Mel">
          {FLOURS.map((f) => (
            <button
              key={f}
              onClick={() => setFlour(f)}
              className={cx('min-h-12 rounded-full px-4 text-[1rem] font-semibold', f === flour ? 'bg-accent text-accent-ink' : 'bg-ink/6 text-ink-2')}
            >
              {f}
            </button>
          ))}
        </div>
        <List>
          <Stepper label="Hydrering" unit="%" value={hydration} min={50} max={200} step={5} onChange={setHydration} />
        </List>
        <Button size="lg" block onClick={save}>
          Lagre
        </Button>
      </div>
    </Sheet>
  );
}
