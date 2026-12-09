import { useEffect, useState } from 'react';
import { Button, List, Sheet, Stepper, cx } from '@/ui';
import type { Feeding, Ratio, Starter } from '@/db/types';
import { gramsFor, predictedPeakAt, suggestFeeding } from '@/domain/starter';
import { useSettings } from '@/app/useSettings';
import { clock, weekdayClock } from '@/lib/format';
import { addFeeding } from './data';

export const RATIOS: Ratio[] = [
  [1, 1, 1],
  [1, 2, 2],
  [1, 3, 3],
  [1, 5, 5],
  [1, 10, 10],
];
export const FLOURS = ['Hvete', 'Sammalt hvete', 'Rug', 'Spelt', 'Blanding'];

/** «Matet nå»: foreslår forrige forhold og mengde – ett trykk på Lagre holder. */
export function FeedSheet({ open, onClose, starter, last }: { open: boolean; onClose: () => void; starter: Starter; last?: Feeding }) {
  const settings = useSettings();
  const [ratio, setRatio] = useState<Ratio>([1, 2, 2]);
  const [starterGrams, setStarterGrams] = useState(20);
  const [flour, setFlour] = useState(starter.flour);
  const [roomTemp, setRoomTemp] = useState(settings.roomTemp);
  const [minutesAgo, setMinutesAgo] = useState(0);

  useEffect(() => {
    if (!open) return;
    const s = suggestFeeding(last, starter);
    setRatio(s.ratio);
    setStarterGrams(s.starterGrams);
    setFlour(s.flour);
    setRoomTemp(last?.roomTemp ?? settings.roomTemp);
    setMinutesAgo(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Hydreringen til surdeigen bestemmer vannet: 1:2:2 ved 100 %, 1:2:1,6 ved 80 %.
  const hyd = starter.hydration / 100;
  const effRatio: Ratio = [ratio[0], ratio[1], Math.round(ratio[1] * hyd * 100) / 100];
  const { flourGrams, waterGrams } = gramsFor(effRatio, starterGrams);
  const at = Date.now() - minutesAgo * 60_000;
  const peak = predictedPeakAt({ at, ratio: effRatio, roomTemp }, starter);

  async function save() {
    await addFeeding({ starterId: starter.id, at, ratio: effRatio, starterGrams, flourGrams, waterGrams, flour, roomTemp });
    onClose();
  }

  const chip = (on: boolean) =>
    cx('min-h-12 rounded-full px-4 text-[1rem] font-semibold transition-colors', on ? 'bg-accent text-accent-ink' : 'bg-ink/6 text-ink-2');

  return (
    <Sheet open={open} onClose={onClose} title="Matet nå">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Forhold">
          {RATIOS.map((r) => (
            <button key={r.join()} className={chip(r[1] === ratio[1] && r[0] === ratio[0])} onClick={() => setRatio(r)}>
              {r.join(':')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            ['Surdeig', starterGrams],
            [flour, flourGrams],
            ['Vann', waterGrams],
          ].map(([label, v]) => (
            <div key={label as string} className="rounded-2xl bg-ink/5 py-3">
              <div className="num thin text-[2.25rem] leading-none">{v}</div>
              <div className="mt-1 truncate px-1 text-[0.8125rem] text-ink-2">{label} (g)</div>
            </div>
          ))}
        </div>

        <List>
          <Stepper label="Surdeig" unit="g" value={starterGrams} min={5} max={500} step={5} onChange={setStarterGrams} />
          <Stepper label="Romtemp." unit="°C" value={roomTemp} min={10} max={35} step={0.5} decimals={1} onChange={setRoomTemp} />
          <Stepper label="Minutter siden" unit="min" value={minutesAgo} min={0} max={600} step={15} onChange={setMinutesAgo} />
        </List>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Mel">
          {FLOURS.map((f) => (
            <button key={f} className={chip(f === flour)} onClick={() => setFlour(f)}>
              {f}
            </button>
          ))}
        </div>

        <p className="px-1 text-[0.9375rem] text-ink-2">
          {minutesAgo > 0 && <>Matet kl. {clock(at)}. </>}
          Forventet topp <span className="font-semibold text-ink">{weekdayClock(peak)}</span>
          {starter.location === 'kjoleskap' && ' (hvis den står på benken)'}.
        </p>

        <Button size="lg" block onClick={save}>
          Lagre mating
        </Button>
      </div>
    </Sheet>
  );
}
