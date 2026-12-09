import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarPlus, FlaskConical, Share } from 'lucide-react';
import { Button, cx, spring } from '@/ui';
import { getKv, setKv } from '@/db/repo';
import { currentPlatform } from '@/lib/install';
import { InstallGuide } from '@/features/install/InstallGuide';
import { seedPresets } from '@/db/seed';

const SLIDES = [
  {
    icon: null,
    title: 'Velkommen til Levain',
    text: 'Surdeigen, oppskriftene og hele bakedagen – samlet på ett sted.',
  },
  {
    icon: FlaskConical,
    title: 'Surdeigen holder seg glad',
    text: 'Logg matingene med ett trykk. Appen lærer hvor fort din surdeig når toppen.',
  },
  {
    icon: CalendarPlus,
    title: 'Velg når brødet skal være ferdig',
    text: 'Appen regner baklengs og lager tidsplanen. Legg den i kalenderen, så får du påminnelser.',
  },
];

const INSTALL_SLIDE = {
  icon: Share,
  title: 'Legg den på Hjem-skjermen',
  text: 'Da åpner den i fullskjerm og virker uten nett – akkurat som en vanlig app.',
  install: true,
};

/** Ved første oppstart: legg inn grunnoppskrifter og vis en kort velkomstguide. */
export function FirstRun() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [slides] = useState(() => (currentPlatform() === 'installert' ? SLIDES : [...SLIDES, INSTALL_SLIDE]));

  useEffect(() => {
    (async () => {
      await seedPresets();
      if (!(await getKv('onboarded'))) setOpen(true);
    })().catch(console.error);
  }, []);

  const done = async () => {
    await setKv('onboarded', true);
    setOpen(false);
  };
  const last = i === slides.length - 1;
  const s = slides[i] as (typeof slides)[number] & { install?: boolean };
  const Icon = s.icon;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          style={{ backgroundColor: 'var(--bg)' }}
          className="app-glow fixed inset-0 z-[60] flex flex-col px-6 pt-safe pb-[max(env(safe-area-inset-bottom),1.5rem)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex min-h-tap items-center justify-between">
            <div className="flex gap-1.5" aria-hidden="true">
              {slides.map((_, n) => (
                <span key={n} className={cx('h-1.5 rounded-full transition-all', n === i ? 'w-6 bg-accent' : 'w-1.5 bg-ink/20')} />
              ))}
            </div>
            {!last && (
              <button onClick={done} className="min-h-tap px-2 text-[1rem] font-semibold text-ink-2">
                Hopp over
              </button>
            )}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={spring}
              className="flex flex-1 flex-col items-center justify-center text-center"
            >
              {s.install ? (
                <div className="w-full max-w-sm">
                  <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">{s.title}</h1>
                  <p className="mt-2 mb-6 text-[1.0625rem] text-ink-2">{s.text}</p>
                  <InstallGuide />
                </div>
              ) : (
                <>
              {Icon ? (
                <span className="mb-8 grid size-24 place-items-center rounded-[28px] bg-accent/15 text-accent">
                  <Icon className="size-12" strokeWidth={1.6} />
                </span>
              ) : (
                <img src="/icons/icon-192.png" alt="" className="mb-8 size-24 rounded-[28px] shadow-[0_12px_40px_-8px_var(--glow)]" />
              )}
              <h1 className="text-[2rem] leading-tight font-bold tracking-tight">{s.title}</h1>
              <p className="mt-3 max-w-sm text-[1.0625rem] text-ink-2">{s.text}</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <Button size="lg" block onClick={() => (last ? done() : setI(i + 1))}>
            {last ? (s.install ? 'Ferdig' : 'Kom i gang') : i === 0 ? 'Start' : 'Neste'}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
