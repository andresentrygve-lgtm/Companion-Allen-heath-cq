import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Card, Pill } from '@/ui';
import { currentIndex } from '@/domain/schedule';
import { clock, relative, weekdayClock } from '@/lib/format';
import type { Bake } from '@/db/types';

export { useActiveBake } from './data';

/** Kortet på I dag: neste steg i aktiv (eller planlagt) bake. */
export function ActiveBakeCard({ bake, now }: { bake: Bake; now: number }) {
  const navigate = useNavigate();
  const idx = currentIndex(bake.steps);
  const step = bake.steps[idx];
  const done = bake.steps.filter((s) => s.doneAt).length;
  const planned = bake.status === 'planlagt';
  return (
    <Card onClick={() => navigate(`/bake/${bake.id}`)} className="flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[1.25rem] font-semibold">{bake.recipe.name}</span>
          <Pill tone={planned ? 'accent' : 'ok'}>{planned ? 'Planlagt' : 'I gang'}</Pill>
        </div>
        {step && (
          <>
            <div className="mt-2 text-[0.9375rem] text-ink-2">{planned ? 'Første steg' : 'Nå'}</div>
            <div className="text-[1.375rem] font-semibold">{step.label}</div>
            <div className="text-[0.9375rem] text-ink-2">
              {planned ? `${weekdayClock(step.plannedStart, now)} (${relative(step.plannedStart - now)})` : `Til ${clock(step.plannedEnd)} · ${relative(step.plannedEnd - now)}`}
            </div>
          </>
        )}
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(done / bake.steps.length) * 100}%` }} />
        </div>
        <div className="mt-1.5 text-[0.8125rem] text-ink-3">Ferdig {weekdayClock(bake.readyAt, now)}</div>
      </div>
      <ChevronRight className="size-5 shrink-0 text-ink-3" />
    </Card>
  );
}
