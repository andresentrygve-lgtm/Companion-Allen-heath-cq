import { Share } from 'lucide-react';
import { Button } from '@/ui';
import { appUrl } from '@/lib/install';
import { QrCode } from './QrCode';
import { CopyLink } from './InstallGuide';

const canShare = () => typeof navigator.share === 'function';

/** Del appen: QR-kode for den som står ved siden av, og vanlig deling for resten. */
export function ShareApp() {
  const url = appUrl();
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <p className="text-[1rem] text-ink-2">La den andre skanne koden med kameraet, eller send lenken.</p>
      <QrCode value={url} label={`QR-kode til ${url}`} className="size-52 rounded-2xl shadow-sm" />
      <div className="num text-[0.9375rem] break-all text-ink-2">{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</div>
      <div className="flex w-full flex-col gap-3">
        {canShare() && (
          <Button
            block
            icon={Share}
            onClick={() =>
              navigator
                .share({ title: 'Levain', text: 'Surdeigsappen jeg bruker – legg den på Hjem-skjermen:', url })
                .catch(() => undefined)
            }
          >
            Del lenken
          </Button>
        )}
        <CopyLink />
      </div>
      <p className="text-[0.875rem] text-ink-3">
        Alle får sin egen tomme app. Surdeigen, bakene og dagboken din blir værende på din telefon.
      </p>
    </div>
  );
}
