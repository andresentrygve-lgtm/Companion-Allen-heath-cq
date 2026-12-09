import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, Check, Columns2, Wheat } from 'lucide-react';
import { Button, Empty, List, Screen, cx, spring } from '@/ui';
import { Thumb } from '@/ui/PhotoButton';
import { longDate } from '@/lib/format';
import { coverOf, useJournal, type JournalItem } from './data';
import { Stars } from './Stars';

function Row({ item, selecting, selected, onTap }: { item: JournalItem; selecting: boolean; selected: boolean; onTap: () => void }) {
  const { bake, entry } = item;
  const cover = coverOf(entry);
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      transition={spring}
      onClick={onTap}
      aria-pressed={selecting ? selected : undefined}
      className="flex min-h-[5.5rem] w-full items-center gap-4 px-4 py-3 text-left"
    >
      <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-accent/10 text-accent">
        {cover ? <Thumb photoId={cover} className="absolute inset-0 size-full" /> : <Wheat className="size-7" strokeWidth={1.8} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1.0625rem] font-medium">{bake.recipe.name}</span>
        <span className="block truncate text-[0.9375rem] text-ink-2">{longDate(new Date(bake.finishedAt ?? bake.readyAt))}</span>
        <span className="mt-1 block">
          <Stars value={entry?.rating} size="sm" />
        </span>
      </span>
      {selecting && (
        <span
          className={cx(
            'grid size-7 shrink-0 place-items-center rounded-full border-2',
            selected ? 'border-accent bg-accent text-accent-ink' : 'border-ink-3',
          )}
        >
          {selected && <Check className="size-4" strokeWidth={3} />}
        </span>
      )}
    </motion.button>
  );
}

export function JournalScreen() {
  const items = useJournal();
  const navigate = useNavigate();
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  if (items === undefined) return <div className="min-h-dvh" />;

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));

  const action =
    items.length >= 2 ? (
      <Button
        variant="ghost"
        icon={selecting ? undefined : Columns2}
        className="px-3"
        onClick={() => {
          setSelecting(!selecting);
          setPicked([]);
        }}
      >
        {selecting ? 'Avbryt' : 'Sammenlign'}
      </Button>
    ) : undefined;

  return (
    <Screen
      title="Dagbok"
      subtitle={selecting ? 'Velg to baker å sammenligne' : 'Hver ferdige bake får sin egen side'}
      action={action}
    >
      {items.length === 0 ? (
        <Empty
          icon={BookOpen}
          title="Ingen baker ennå"
          text="Når du fullfører en bake i bakemodus, havner den her. Da kan du legge til bilder av skorpe og krumme, stjerner og notater."
          action={<Button block onClick={() => navigate('/bake/ny')}>Planlegg en bake</Button>}
        />
      ) : (
        <List>
          {items.map((it) => (
            <Row
              key={it.bake.id}
              item={it}
              selecting={selecting}
              selected={picked.includes(it.bake.id)}
              onTap={() => (selecting ? toggle(it.bake.id) : navigate(`/dagbok/${it.bake.id}`))}
            />
          ))}
        </List>
      )}
      {selecting && (
        <div className="sticky bottom-28 z-10">
          <Button
            size="lg"
            block
            icon={Columns2}
            disabled={picked.length !== 2}
            onClick={() => navigate(`/dagbok/sammenlign/${picked[0]}/${picked[1]}`)}
          >
            {picked.length === 2 ? 'Sammenlign' : `Velg ${2 - picked.length} til`}
          </Button>
        </div>
      )}
    </Screen>
  );
}
