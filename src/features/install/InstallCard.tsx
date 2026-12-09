import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Smartphone, X } from 'lucide-react';
import { Button, Card, Sheet } from '@/ui';
import { getKv, setKv } from '@/db/repo';
import { useInstall } from '@/lib/install';
import { InstallGuide } from './InstallGuide';
import { ShareApp } from './ShareApp';

/** Kort på I dag som vises til appen er lagt på Hjem-skjermen (eller hun skjuler det). */
export function InstallCard() {
  const { platform } = useInstall();
  // null mens den laster, så kortet ikke blinker frem og forsvinner.
  const hidden = useLiveQuery(async () => !!(await getKv('installHintHidden')), [], null);
  const [open, setOpen] = useState(false);
  if (platform === 'installert' || hidden !== false) return null;
  const pc = platform === 'pc';
  return (
    <>
      <Card className="relative">
        <button
          aria-label="Skjul"
          onClick={() => setKv('installHintHidden', true)}
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-ink-3 active:opacity-60"
        >
          <X className="size-5" />
        </button>
        <div className="flex items-start gap-4 pr-8">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent">
            <Smartphone className="size-[1.375rem]" />
          </span>
          <div>
            <div className="text-[1.0625rem] font-semibold">{pc ? 'Åpne Levain på telefonen' : 'Legg Levain på Hjem-skjermen'}</div>
            <p className="mt-0.5 text-[0.9375rem] text-ink-2">
              {pc ? 'Den er laget for mobilen og virker best der.' : 'Da åpner den i fullskjerm og virker uten nett.'}
            </p>
          </div>
        </div>
        <Button className="mt-4" variant="secondary" block onClick={() => setOpen(true)}>
          {pc ? 'Vis QR-kode' : 'Vis meg hvordan'}
        </Button>
      </Card>
      <InstallSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Legg på Hjem-skjermen">
      <InstallGuide />
    </Sheet>
  );
}

export function ShareSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Del Levain">
      <ShareApp />
    </Sheet>
  );
}
