import { useParams } from 'react-router-dom';
import { Wheat } from 'lucide-react';
import { Card, Empty, Screen, SectionLabel, cx } from '@/ui';
import { Thumb } from '@/ui/PhotoButton';
import { bakeFacts, compareFacts } from '@/domain/journal';
import type { Bake, JournalEntry } from '@/db/types';
import { useBake } from '@/features/bake/data';
import { useJournalEntry } from './data';
import { Stars } from './Stars';

const shortDate = (ts: number) => new Date(ts).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: '2-digit' });

function Photo({ id, label }: { id?: string; label: string }) {
  return (
    <figure>
      <div className="glass relative grid aspect-square place-items-center overflow-hidden rounded-[20px] text-ink-3">
        {id ? <Thumb photoId={id} className="absolute inset-0 size-full" /> : <Wheat className="size-7" strokeWidth={1.6} />}
      </div>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}

function Head({ bake, entry }: { bake: Bake; entry?: JournalEntry | null }) {
  return (
    <div className="min-w-0 text-center">
      <div className="truncate text-[1.0625rem] font-semibold">{bake.recipe.name}</div>
      <div className="text-[0.875rem] text-ink-2">{shortDate(bake.finishedAt ?? bake.readyAt)}</div>
      <div className="mt-1">
        <Stars value={entry?.rating} size="sm" />
      </div>
    </div>
  );
}

export function CompareScreen() {
  const { a: aId, b: bId } = useParams();
  const a = useBake(aId);
  const b = useBake(bId);
  const ea = useJournalEntry(aId);
  const eb = useJournalEntry(bId);

  if (a === undefined || b === undefined) return <div className="min-h-dvh" />;
  if (!a || !b) return <Screen title="Sammenlign" back="/dagbok"><Empty title="Fant ikke begge bakene" /></Screen>;

  const rows = compareFacts(bakeFacts(a), bakeFacts(b));

  return (
    <Screen title="Sammenlign" back="/dagbok">
      <div className="grid grid-cols-2 gap-3">
        <Head bake={a} entry={ea} />
        <Head bake={b} entry={eb} />
      </div>

      <SectionLabel>Skorpe</SectionLabel>
      <div className="grid grid-cols-2 gap-3">
        <Photo id={ea?.crustPhotoId} label={`Skorpe, ${a.recipe.name}`} />
        <Photo id={eb?.crustPhotoId} label={`Skorpe, ${b.recipe.name}`} />
      </div>
      <SectionLabel>Krumme</SectionLabel>
      <div className="grid grid-cols-2 gap-3">
        <Photo id={ea?.crumbPhotoId} label={`Krumme, ${a.recipe.name}`} />
        <Photo id={eb?.crumbPhotoId} label={`Krumme, ${b.recipe.name}`} />
      </div>

      <SectionLabel>Forskjeller</SectionLabel>
      <div className="glass divide-y divide-line overflow-hidden rounded-[24px]">
        {rows.map((r) => (
          <div key={r.key} className="px-4 py-2.5">
            <div className="text-center text-[0.8125rem] text-ink-2">{r.label}</div>
            <div className="mt-0.5 grid grid-cols-2 gap-3 text-center">
              {[r.a, r.b].map((v, i) => (
                <span key={i} className={cx('num text-[1.0625rem]', r.differs ? 'font-semibold text-accent' : 'text-ink')}>
                  {v}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {(ea?.notes || eb?.notes) && (
        <>
          <SectionLabel>Notater</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            {[ea, eb].map((e, i) => (
              <Card key={i} className="p-4">
                <p className="text-[0.9375rem] whitespace-pre-wrap text-ink-2">{e?.notes || '–'}</p>
              </Card>
            ))}
          </div>
        </>
      )}
    </Screen>
  );
}
