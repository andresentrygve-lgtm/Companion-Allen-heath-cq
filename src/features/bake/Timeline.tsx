import { Check, Flame, Moon } from 'lucide-react';
import type { BakeStep } from '@/db/types';
import { isNight } from '@/domain/schedule';
import { formatHours } from '@/calc/fermentation';
import { clock, weekdayClock } from '@/lib/format';
import { cx } from '@/ui';

/** Tidslinje over stegene. Nåværende steg er uthevet; nattsteg får en måne. */
export function Timeline({ steps, current = -1, now = Date.now() }: { steps: BakeStep[]; current?: number; now?: number }) {
  let lastDay = '';
  return (
    <ol className="glass overflow-hidden rounded-[24px] py-2">
      {steps.map((s, i) => {
        const day = weekdayClock(s.plannedStart, now).replace(/ \d\d:\d\d$/, '');
        const showDay = day !== lastDay;
        lastDay = day;
        const done = !!s.doneAt;
        const active = i === current;
        const night = !done && isActionable(s) && isNight(s.plannedStart);
        return (
          <li key={i}>
            {showDay && <div className="px-5 pt-3 pb-1 text-[0.8125rem] font-semibold tracking-wide text-ink-3 uppercase">{day}</div>}
            <div className={cx('relative flex items-start gap-4 px-5 py-3', active && 'bg-accent/10')}>
              <div className="num w-12 shrink-0 pt-0.5 text-[1.0625rem] text-ink-2">{clock(s.plannedStart)}</div>
              <div className="relative flex flex-col items-center self-stretch">
                <span
                  className={cx(
                    'z-10 mt-1 grid size-5 place-items-center rounded-full border-2',
                    done ? 'border-ok bg-ok text-accent-ink' : active ? 'border-accent bg-accent' : 'border-line bg-bg-elev',
                  )}
                >
                  {done && <Check className="size-3" strokeWidth={3.5} />}
                </span>
                {i < steps.length - 1 && <span className="absolute top-6 bottom-[-1.25rem] w-0.5 bg-line" />}
              </div>
              <div className={cx('min-w-0 flex-1', done && 'opacity-55')}>
                <div className="text-[1.0625rem] font-medium">
                  {s.kind === 'forvarme' && <Flame className="mr-1.5 inline size-4 align-[-2px] text-accent" />}
                  {s.label}
                  {night && <Moon className="ml-1.5 inline size-4 align-[-2px] text-cold" aria-label="Om natta" />}
                </div>
                <div className="text-[0.9375rem] text-ink-2">
                  {formatHours(s.minutes / 60)}
                  {s.kind === 'strekk' && ` · ${s.rounds ?? 4} runder à ${s.intervalMinutes ?? 30} min`}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function isActionable(s: BakeStep) {
  return !['bulk', 'kald', 'etterheving', 'avkjole', 'benkehvile'].includes(s.kind);
}
