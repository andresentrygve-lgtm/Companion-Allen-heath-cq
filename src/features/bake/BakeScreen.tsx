import { useNavigate } from 'react-router-dom';
import { CalendarClock, CookingPot, Flame, Thermometer } from 'lucide-react';
import { Button, Empty, List, ListRow, Screen, SectionLabel } from '@/ui';
import { useNow } from '@/lib/useNow';
import { weekdayClock } from '@/lib/format';
import { useBakes } from './data';
import { ActiveBakeCard } from './ActiveBakeCard';

export function BakeScreen() {
  const bakes = useBakes();
  const navigate = useNavigate();
  const now = useNow();
  const open = (bakes ?? []).filter((b) => b.status === 'planlagt' || b.status === 'aktiv').sort((a, b) => a.readyAt - b.readyAt);
  const past = (bakes ?? []).filter((b) => b.status === 'ferdig').slice(0, 5);

  return (
    <Screen title="Bake" subtitle="Velg når brødet skal være ferdig">
      <Button size="lg" block icon={CalendarClock} onClick={() => navigate('/bake/ny')}>
        Planlegg ny bake
      </Button>

      {open.length > 0 ? (
        <>
          <SectionLabel>Planlagt og i gang</SectionLabel>
          {open.map((b) => (
            <ActiveBakeCard key={b.id} bake={b} now={now} />
          ))}
        </>
      ) : (
        bakes && <Empty icon={CookingPot} title="Ingen bake planlagt" text="Velg oppskrift og når brødet skal være ferdig, så regner appen ut resten." />
      )}

      <SectionLabel>Verktøy</SectionLabel>
      <List>
        <ListRow icon={Thermometer} title="Deigtemperatur" subtitle="Vanntemperatur og bulktid" to="/ddt" />
        <ListRow icon={Flame} title="Stekeguide" subtitle="Jerngryte, lokk og kjernetemperatur" to="/bake/stekeguide" />
      </List>

      {past.length > 0 && (
        <>
          <SectionLabel>Siste bakster</SectionLabel>
          <List>
            {past.map((b) => (
              <ListRow key={b.id} title={b.recipe.name} subtitle={weekdayClock(b.finishedAt ?? b.readyAt, now)} to={`/dagbok/${b.id}`} tone="muted" />
            ))}
          </List>
        </>
      )}
    </Screen>
  );
}
