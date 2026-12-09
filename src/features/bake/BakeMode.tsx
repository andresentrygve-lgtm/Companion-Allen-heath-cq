import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CircleHelp, Eye, EyeOff, Flame, Plus, Thermometer, Timer as TimerIcon, X } from 'lucide-react';
import { Button, Sheet, cx, spring } from '@/ui';
import { currentIndex } from '@/domain/schedule';
import { useWakeLock } from '@/lib/wakeLock';
import { unlockAudio } from '@/lib/alarm';
import { countdown, startTimer, stopTimer, useTimers } from '@/lib/timers';
import { clock, relative } from '@/lib/format';
import type { Bake, BakeStep } from '@/db/types';
import { completeRound, completeStep, startBake, useBake } from './data';

/**
 * Bakemodus: én stor skjerm med neste steg, nedtelling og «Ferdig».
 * Laget for melete fingre: store trykkflater og lite tekst. Skjermen holdes våken.
 */
export function BakeMode() {
  const { id } = useParams();
  const bake = useBake(id);
  const navigate = useNavigate();
  const [now, setNow] = useState(Date.now());
  const wake = useWakeLock(true);
  const [timerSheet, setTimerSheet] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => {
      clearInterval(t);
      window.removeEventListener('pointerdown', unlock);
    };
  }, []);

  if (bake === undefined) return <div className="min-h-dvh" />;
  if (!bake) return null;

  const idx = currentIndex(bake.steps);
  const step = bake.steps[idx];
  const doneCount = bake.steps.filter((s) => s.doneAt).length;
  const notStarted = bake.status === 'planlagt';

  async function onDone() {
    if (!bake) return;
    const finished = step?.kind === 'strekk' ? await completeRound(bake) : await completeStep(bake);
    if (finished) navigate(`/dagbok/${bake.id}`, { replace: true });
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg pt-safe" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Fremdrift */}
      <div className="h-1 w-full bg-line">
        <motion.div className="h-full bg-accent" animate={{ width: `${(doneCount / bake.steps.length) * 100}%` }} transition={spring} />
      </div>

      <header className="flex min-h-tap items-center justify-between px-4 pt-2">
        <button onClick={() => navigate(`/bake/${bake.id}`)} aria-label="Lukk bakemodus" className="glass grid size-12 place-items-center rounded-full text-ink-2">
          <X className="size-6" />
        </button>
        <div className="min-w-0 px-3 text-center">
          <div className="truncate text-[0.9375rem] font-semibold">{bake.recipe.name}</div>
          <div className="text-[0.8125rem] text-ink-3">
            {idx >= 0 ? `Steg ${idx + 1} av ${bake.steps.length}` : 'Ferdig'} · klar {clock(bake.readyAt)}
          </div>
        </div>
        <div className="grid size-12 place-items-center text-ink-3" title={wake === 'on' ? 'Skjermen holdes våken' : 'Skjermen kan slukke'}>
          {wake === 'on' ? <Eye className="size-5 text-ok" aria-label="Skjermen holdes våken" /> : <EyeOff className="size-5" aria-label="Skjermen kan slukke" />}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${idx}-${step?.roundsDone ?? 0}-${notStarted}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={spring}
            className="flex flex-1 flex-col items-center justify-center py-6 text-center"
          >
            {step && (notStarted ? <NotStarted step={step} now={now} /> : <StepView bake={bake} step={step} idx={idx} now={now} />)}
          </motion.div>
        </AnimatePresence>
        <TimerTray now={now} onAdd={() => setTimerSheet(true)} />
      </main>

      <footer className="px-5 pt-3 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        {notStarted ? (
          <Button size="xl" block onClick={() => startBake(bake)}>
            Start nå
          </Button>
        ) : (
          <Button size="xl" block icon={Check} onClick={onDone}>
            {step?.kind === 'strekk' ? 'Runde ferdig' : 'Ferdig'}
          </Button>
        )}
      </footer>

      <Sheet open={timerSheet} onClose={() => setTimerSheet(false)} title="Ny timer">
        <div className="grid grid-cols-3 gap-3">
          {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => (
            <Button
              key={m}
              variant="secondary"
              size="lg"
              onClick={async () => {
                unlockAudio();
                await startTimer(`${m} min`, m);
                setTimerSheet(false);
              }}
            >
              {m < 60 ? `${m} min` : `${m / 60} t`.replace('1.5', '1,5')}
            </Button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

function NotStarted({ step, now }: { step: BakeStep; now: number }) {
  const until = step.plannedStart - now;
  return (
    <>
      <div className="text-[1.0625rem] text-ink-2">Første steg</div>
      <h1 className="mt-2 text-[2.5rem] leading-tight font-bold tracking-tight">{step.label}</h1>
      <div className="num thin mt-6 text-[5rem] leading-none">{clock(step.plannedStart)}</div>
      <div className="mt-2 text-[1.125rem] text-ink-2">{until > 0 ? relative(until) : 'nå'}</div>
      {step.hint && <p className="mt-6 max-w-sm text-[1.0625rem] text-ink-2">{step.hint}</p>}
    </>
  );
}

function StepView({ bake, step, idx, now }: { bake: Bake; step: BakeStep; idx: number; now: number }) {
  const timers = useTimers();
  const next = bake.steps.slice(idx + 1).find((s) => !s.parallel);
  const preheat = bake.steps.slice(idx + 1).find((s) => s.parallel && !s.doneAt);

  if (step.kind === 'strekk') {
    const rounds = step.rounds ?? 4;
    const done = step.roundsDone ?? 0;
    const roundTimer = timers.find((t) => t.key === `bake:${bake.id}:${idx}:r`);
    const left = roundTimer ? roundTimer.endsAt - now : 0;
    const ready = !roundTimer || left <= 0;
    return (
      <>
        <h1 className="text-[2rem] leading-tight font-bold">{step.label}</h1>
        <div className="num thin mt-4 text-[7.5rem] leading-none">
          {Math.min(done + 1, rounds)}
          <span className="text-ink-3">/{rounds}</span>
        </div>
        <div className="mt-4 flex gap-2" aria-hidden="true">
          {Array.from({ length: rounds }, (_, i) => (
            <span key={i} className={cx('h-2.5 w-10 rounded-full', i < done ? 'bg-ok' : i === done ? 'bg-accent' : 'bg-line')} />
          ))}
        </div>
        <div className={cx('mt-6 text-[1.25rem]', ready ? 'font-semibold text-accent' : 'text-ink-2')}>
          {ready ? 'Tid for en runde!' : `Neste runde om ${countdown(left)}`}
        </div>
        {step.hint && <p className="mt-4 max-w-sm text-[1rem] text-ink-2">{step.hint}</p>}
      </>
    );
  }

  const left = step.plannedEnd - now;
  const over = left < 0;
  return (
    <>
      <h1 className="text-[2.25rem] leading-tight font-bold tracking-tight">{step.label}</h1>
      <div className={cx('num thin mt-6 text-[5.75rem] leading-none', over && 'text-warn')}>
        {over ? '+' : ''}
        {countdown(left)}
      </div>
      <div className="mt-2 text-[1.0625rem] text-ink-2">{over ? 'over planen' : `igjen · ferdig ${clock(step.plannedEnd)}`}</div>
      {over && ['bulk', 'etterheving', 'mate'].includes(step.kind) && <div className="mt-3 text-[1rem] text-ink-2">Se på deigen – den bestemmer, ikke klokka.</div>}
      {(step.kind === 'bulk' || step.kind === 'etterheving') && (
        <Link to="/hjelp?del=heving" className="mt-4 inline-flex min-h-tap items-center gap-2 rounded-full px-3 text-[1rem] font-semibold text-accent active:opacity-60">
          <CircleHelp className="size-5" /> {step.kind === 'bulk' ? 'Er bulken ferdig?' : 'Slik gjør du poke test'}
        </Link>
      )}
      {step.kind === 'steke' ? <BakeGuideMini bake={bake} /> : step.hint && <p className="mt-6 max-w-sm text-[1.0625rem] text-ink-2">{step.hint}</p>}
      {preheat && preheat.plannedStart - now < 3 * 3_600_000 && (
        <div className="mt-6 flex items-center gap-2 rounded-full bg-accent/12 px-4 py-2 text-[0.9375rem] font-semibold text-accent">
          <Flame className="size-4" /> {preheat.label} kl. {clock(preheat.plannedStart)}
        </div>
      )}
      {next && <div className="mt-6 text-[0.9375rem] text-ink-3">Neste: {next.label} kl. {clock(next.plannedStart)}</div>}
    </>
  );
}

/** Stekeguide i bakemodus: temperatur, med/uten lokk og kjernetemperatur – med timere. */
function BakeGuideMini({ bake }: { bake: Bake }) {
  const p = bake.recipe.bake;
  return (
    <div className="mt-6 w-full max-w-sm">
      <div className="grid grid-cols-2 gap-3">
        {p.ovenTemp > 0 && (
          <div className="glass rounded-3xl p-4">
            <div className="num thin text-[2.5rem] leading-none">{p.ovenTemp}°</div>
            <div className="mt-1 text-[0.875rem] text-ink-2">Ovn</div>
          </div>
        )}
        {p.coreTemp > 0 && (
          <div className="glass rounded-3xl p-4">
            <div className="num thin flex items-center justify-center gap-1 text-[2.5rem] leading-none">
              <Thermometer className="size-6 text-accent" />
              {p.coreTemp}°
            </div>
            <div className="mt-1 text-[0.875rem] text-ink-2">Kjerne</div>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {p.lidMinutes > 0 && (
          <Button variant="secondary" size="lg" block icon={TimerIcon} onClick={() => startTimer('Ta av lokket', p.lidMinutes, `bake:${bake.id}:lokk`)}>
            Med lokk · {p.lidMinutes} min
          </Button>
        )}
        <Button
          variant="secondary"
          size="lg"
          block
          icon={TimerIcon}
          onClick={() => startTimer(p.lidMinutes > 0 ? 'Sjekk brødet' : 'Steketid ferdig', p.openMinutes, `bake:${bake.id}:apen`)}
        >
          {p.lidMinutes > 0 ? `Uten lokk${p.openTemp ? `, ${p.openTemp}°` : ''} · ${p.openMinutes} min` : `Steketid · ${p.openMinutes} min`}
        </Button>
      </div>
      {p.note && <p className="mt-3 text-[0.9375rem] text-ink-2">{p.note}</p>}
    </div>
  );
}

function TimerTray({ now, onAdd }: { now: number; onAdd: () => void }) {
  const timers = useTimers().filter((t) => !t.firedAt);
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
      {timers.map((t) => (
        <button
          key={t.id}
          onClick={() => stopTimer(t.id)}
          aria-label={`Stopp timer ${t.label}`}
          className="glass flex min-h-12 items-center gap-2 rounded-full px-4 text-[0.9375rem]"
        >
          <TimerIcon className="size-4 text-accent" />
          <span className="max-w-[9rem] truncate">{t.label}</span>
          <span className="num font-semibold">{countdown(t.endsAt - now)}</span>
          <X className="size-4 text-ink-3" />
        </button>
      ))}
      <button onClick={onAdd} className="glass flex min-h-12 items-center gap-1.5 rounded-full px-4 text-[0.9375rem] font-semibold text-accent">
        <Plus className="size-4" /> Timer
      </button>
    </div>
  );
}
