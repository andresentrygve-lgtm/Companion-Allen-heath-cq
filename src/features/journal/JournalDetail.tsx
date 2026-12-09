import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, RotateCcw } from 'lucide-react';
import { Button, Card, Empty, List, Screen, SectionLabel } from '@/ui';
import { PhotoButton } from '@/ui/PhotoButton';
import { bakeFacts } from '@/domain/journal';
import { longDate } from '@/lib/format';
import type { JournalEntry } from '@/db/types';
import { ensureJournal, useBake } from '@/features/bake/data';
import { saveEntry, useJournalEntry } from './data';
import { Stars } from './Stars';

/** Notater lagres mens hun skriver (med litt forsinkelse) og når feltet forlates. */
function Notes({ entry }: { entry: JournalEntry }) {
  const [text, setText] = useState(entry.notes ?? '');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(text);
  latest.current = text;

  const flush = () => {
    clearTimeout(timer.current);
    if ((entry.notes ?? '') !== latest.current) void saveEntry(entry.id, { notes: latest.current });
  };
  useEffect(() => flush, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card>
      <label htmlFor="notes" className="text-[0.8125rem] font-semibold tracking-wide text-ink-2 uppercase">
        Notater
      </label>
      <textarea
        id="notes"
        value={text}
        rows={5}
        placeholder="Hvordan ble det? Hva vil du gjøre annerledes neste gang?"
        onChange={(e) => {
          setText(e.target.value);
          clearTimeout(timer.current);
          timer.current = setTimeout(flush, 600);
        }}
        onBlur={flush}
        className="mt-2 w-full resize-none bg-transparent text-[1.0625rem] leading-relaxed outline-none placeholder:text-ink-3"
      />
    </Card>
  );
}

export function JournalDetail() {
  const { id } = useParams();
  const bake = useBake(id);
  const entry = useJournalEntry(id);
  const navigate = useNavigate();

  // Ferdige baker uten dagbokside (f.eks. fra en eldre sikkerhetskopi) får en nå.
  useEffect(() => {
    if (bake && bake.status === 'ferdig' && entry === null) void ensureJournal(bake.id);
  }, [bake, entry]);

  if (bake === undefined || entry === undefined) return <div className="min-h-dvh" />;
  if (!bake) return <Screen title="Dagbok" back="/dagbok"><Empty title="Fant ikke baken" /></Screen>;

  const again = () => {
    const q = new URLSearchParams({ antall: String(bake.pieces), vekt: String(bake.pieceWeight) });
    if (bake.recipeId) q.set('oppskrift', bake.recipeId);
    navigate(`/bake/ny?${q}`);
  };

  return (
    <Screen title={bake.recipe.name} subtitle={longDate(new Date(bake.finishedAt ?? bake.readyAt))} back="/dagbok">
      {entry && (
        <>
          <Card>
            <div className="text-center text-[0.9375rem] text-ink-2">{entry.rating ? 'Din vurdering' : 'Hvordan ble det?'}</div>
            <div className="mt-2">
              <Stars value={entry.rating} onChange={(rating) => saveEntry(entry.id, { rating: rating || undefined })} />
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['crustPhotoId', 'Skorpe'],
                ['crumbPhotoId', 'Krumme'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <PhotoButton photoId={entry[key]} label={entry[key] ? `Bytt bilde av ${label.toLowerCase()}` : label} onChange={(pid) => saveEntry(entry.id, { [key]: pid })} />
                <div className="mt-1.5 text-center text-[0.875rem] text-ink-2">{label}</div>
              </div>
            ))}
          </div>

          <Notes key={entry.id} entry={entry} />
        </>
      )}

      <SectionLabel>Nøkkeltall</SectionLabel>
      <List>
        {bakeFacts(bake).map((f) => (
          <div key={f.key} className="flex min-h-12 items-center justify-between gap-4 px-4 py-2">
            <span className="text-[1.0625rem]">{f.label}</span>
            <span className="num text-[1.0625rem] text-ink-2">{f.value}</span>
          </div>
        ))}
      </List>
      <p className="px-1 text-[0.875rem] text-ink-2">Tidene er det som faktisk skjedde i bakemodus, ellers det som var planlagt.</p>

      <div className="flex flex-col gap-3">
        <Button size="lg" block icon={RotateCcw} onClick={again}>
          Bak denne igjen
        </Button>
        <Button variant="secondary" block icon={CalendarClock} onClick={() => navigate(`/bake/${bake.id}`)}>
          Se tidslinjen
        </Button>
      </div>
    </Screen>
  );
}
