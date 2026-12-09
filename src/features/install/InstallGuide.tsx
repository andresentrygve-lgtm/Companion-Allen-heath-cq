import type { ReactNode } from 'react';
import { CircleCheck, Download, Ellipsis, EllipsisVertical, Link2, Share, SquarePlus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button, cx, useToast } from '@/ui';
import { appUrl, useInstall, type Platform } from '@/lib/install';
import { QrCode } from './QrCode';

/** Liten etterligning av knappen hun skal trykke på, så hun kjenner den igjen. */
function Mock({ icon: Icon, children, round }: { icon?: LucideIcon; children?: ReactNode; round?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center gap-2 border border-line bg-bg-elev font-medium text-[#0a7cff] shadow-sm',
        round ? 'size-11 justify-center rounded-full' : 'min-h-11 rounded-xl px-3 text-[0.9375rem] text-ink',
      )}
    >
      {Icon && <Icon className={cx('size-5', !round && 'text-ink-2')} strokeWidth={2} />}
      {children}
    </span>
  );
}

function Steps({ steps }: { steps: { text: ReactNode; mock: ReactNode }[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) => (
        <li key={i} className="glass flex items-center gap-3 rounded-[20px] p-3 text-left">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-[0.9375rem] font-bold text-accent-ink">{i + 1}</span>
          <span className="min-w-0 flex-1 text-[1rem] leading-snug">{s.text}</span>
          {s.mock}
        </li>
      ))}
    </ol>
  );
}

export function CopyLink() {
  const [toast, show] = useToast();
  return (
    <>
    {toast}
    <Button
      variant="secondary"
      block
      icon={Link2}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(appUrl());
          show('Lenken er kopiert');
        } catch {
          show(appUrl());
        }
      }}
    >
      Kopier lenken
    </Button>
    </>
  );
}

const IOS_STEPS = [
  {
    text: (
      <>
        Trykk <b>Del</b>-knappen i Safari. Ser du den ikke, trykk <b>•••</b> først.
      </>
    ),
    mock: (
      <span className="flex gap-1.5">
        <Mock icon={Ellipsis} round />
        <Mock icon={Share} round />
      </span>
    ),
  },
  {
    text: (
      <>
        Bla litt ned og velg <b>Legg til på Hjem-skjerm</b>.
      </>
    ),
    mock: <Mock icon={SquarePlus} />,
  },
  {
    text: (
      <>
        Trykk <b>Legg til</b>. Åpne Levain fra Hjem-skjermen etterpå.
      </>
    ),
    mock: <Mock>Legg til</Mock>,
  },
];

const ANDROID_STEPS = [
  { text: <>Trykk menyen <b>⋮</b> øverst til høyre i Chrome.</>, mock: <Mock icon={EllipsisVertical} round /> },
  { text: <>Velg <b>Installer app</b> eller <b>Legg til på startsiden</b>.</>, mock: <Mock icon={Download} /> },
  { text: <>Trykk <b>Installer</b>. Levain dukker opp blant appene.</>, mock: <Mock>Installer</Mock> },
];

/** Viser riktige steg for å legge appen på Hjem-skjermen, ut fra telefon og nettleser. */
export function InstallGuide({ platform: forced }: { platform?: Platform }) {
  const install = useInstall();
  const platform = forced ?? install.platform;

  if (platform === 'installert') {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <CircleCheck className="size-12 text-ok" strokeWidth={1.8} />
        <p className="text-[1.0625rem]">Levain ligger allerede på Hjem-skjermen. Den virker uten nett.</p>
      </div>
    );
  }

  if (platform === 'android') {
    return install.canPrompt ? (
      <div className="flex flex-col gap-3">
        <p className="text-[1.0625rem] text-ink-2">Ett trykk, så ligger Levain blant de andre appene og virker uten nett.</p>
        <Button size="lg" block icon={Download} onClick={() => install.prompt()}>
          Installer Levain
        </Button>
      </div>
    ) : (
      <Steps steps={ANDROID_STEPS} />
    );
  }

  if (platform === 'ios-annen') {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[1rem] text-ink-2">
          Det går best fra <b className="text-ink">Safari</b>. Kopier lenken, åpne Safari, lim den inn og følg stegene der.
        </p>
        <CopyLink />
        <Steps steps={IOS_STEPS} />
      </div>
    );
  }

  if (platform === 'pc') {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-[1rem] text-ink-2">Levain er laget for mobilen. Skann koden med kameraet på telefonen for å åpne den der.</p>
        <QrCode value={appUrl()} label="QR-kode til Levain" className="size-44 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Steps steps={IOS_STEPS} />
      <p className="px-1 text-[0.875rem] text-ink-2">
        Gjør dette før du legger inn surdeigen: det du lagrer i Safari følger ikke med over til appen på Hjem-skjermen.
      </p>
    </div>
  );
}
