import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Screen, SectionLabel } from '../../ui/components';
import { IconBake, IconGear, IconHelp, IconJar } from '../../ui/icons';
import { greeting, longDate } from '../../lib/format';
import { useSettings } from '../../hooks/useSettings';

export function TodayScreen() {
  const { name } = useSettings();
  const now = new Date();
  const navigate = useNavigate();

  return (
    <Screen
      title={`${greeting(now)}, ${name}`}
      subtitle={longDate(now)}
      action={
        <div className="-mr-2 flex">
          <Link to="/hjelp" aria-label="Hjelp" className="press grid h-11 w-11 place-items-center text-accent">
            <IconHelp size={24} />
          </Link>
          <Link to="/innstillinger" aria-label="Innstillinger" className="press grid h-11 w-11 place-items-center text-accent">
            <IconGear size={24} />
          </Link>
        </div>
      }
    >
      <SectionLabel>Surdeigen</SectionLabel>
      <Card className="flex items-center gap-5">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <IconJar size={32} />
        </div>
        <div>
          <p className="text-[1.125rem] font-semibold">Ingen surdeig ennå</p>
          <p className="text-[0.9375rem] text-muted">Her ser du snart om den er aktiv, sulten eller sover.</p>
        </div>
      </Card>

      <SectionLabel>Neste bake</SectionLabel>
      <Card className="flex items-center gap-5">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2">
          <IconBake size={32} />
        </div>
        <div>
          <p className="text-[1.125rem] font-semibold">Ingen planlagt bake</p>
          <p className="text-[0.9375rem] text-muted">Velg når brødet skal være ferdig, så lager appen tidsplanen.</p>
        </div>
      </Card>

      <div className="pt-4">
        <Button size="lg" block onClick={() => navigate('/surdeig')}>
          Kom i gang med surdeigen
        </Button>
      </div>
    </Screen>
  );
}
