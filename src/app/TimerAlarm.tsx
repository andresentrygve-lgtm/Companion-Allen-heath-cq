import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRing } from 'lucide-react';
import { Button, spring } from '@/ui';
import { addMinutes, markFired, stopTimer, useTimers } from '@/lib/timers';
import { chime } from '@/lib/alarm';

/** Går over hele appen: når en timer er ferdig, kommer lyd, vibrasjon og et stort kort. */
export function TimerAlarm() {
  const timers = useTimers();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const due = timers.filter((t) => !t.firedAt && t.endsAt <= now);
    if (due.length) {
      chime();
      due.forEach((t) => markFired(t.id));
    }
  }, [timers, now]);

  const ringing = timers.filter((t) => t.firedAt);

  return (
    <AnimatePresence>
      {ringing.length > 0 && (
        <motion.div className="fixed inset-0 z-[70] flex items-end bg-black/40 p-4 pb-[max(env(safe-area-inset-bottom),1rem)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            role="alertdialog"
            aria-label="Timer ferdig"
            className="glass mx-auto w-full max-w-md rounded-[32px] p-6"
            style={{ background: 'var(--surface-strong)' }}
            initial={{ y: 60 }}
            animate={{ y: 0 }}
            transition={spring}
          >
            <motion.div animate={{ rotate: [0, -12, 12, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4, repeatDelay: 0.6 }} className="mx-auto mb-3 grid size-16 place-items-center rounded-full bg-accent/15 text-accent">
              <BellRing className="size-8" />
            </motion.div>
            {ringing.map((t) => (
              <div key={t.id} className="mb-4 text-center">
                <div className="text-[1.5rem] font-bold">{t.label}</div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Button variant="secondary" size="lg" onClick={() => addMinutes(t.id, 5)}>
                    +5 min
                  </Button>
                  <Button size="lg" onClick={() => stopTimer(t.id)}>
                    OK
                  </Button>
                </div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
