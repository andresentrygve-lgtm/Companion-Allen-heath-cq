import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, UserRound } from 'lucide-react';
import { Button, Card, IconButton, Pill, Screen, SectionLabel } from '@/ui';
import { useSettings } from '@/app/useSettings';
import { useNow } from '@/lib/useNow';
import { clock, greeting, longDate, relative, weekdayClock } from '@/lib/format';
import { starterStatus } from '@/domain/starter';
import { useFeedings, useStarter } from '@/features/starter/data';
import { StatusRing } from '@/features/starter/StatusRing';
import { FeedSheet } from '@/features/starter/FeedSheet';
import { ActiveBakeCard, useActiveBake } from '@/features/bake/ActiveBakeCard';
import { InstallCard } from '@/features/install/InstallCard';

export function TodayScreen() {
  const settings = useSettings();
  const navigate = useNavigate();
  const now = useNow();
  const starter = useStarter();
  const feedings = useFeedings(starter?.id, 1);
  const bake = useActiveBake();
  const [feedOpen, setFeedOpen] = useState(false);

  const last = feedings?.[0];
  const st = starter ? starterStatus(starter, last, now, settings.fridgeReminderDays) : null;

  return (
    <Screen
      title={`${greeting(new Date(now))}, ${settings.name}`}
      subtitle={longDate(new Date(now))}
      action={<IconButton icon={UserRound} label="Profil og innstillinger" to="/profil" />}
    >
      <InstallCard />
      {bake && (
        <>
          <SectionLabel>{bake.status === 'aktiv' ? 'Bake i gang' : 'Neste bake'}</SectionLabel>
          <ActiveBakeCard bake={bake} now={now} />
        </>
      )}

      <SectionLabel>Surdeigen</SectionLabel>
      {starter && st ? (
        <Card onClick={() => navigate('/surdeig')} className="flex items-center gap-5">
          <StatusRing progress={st.progress} tone={st.tone} size={76}>
            <span className="num text-[0.875rem] font-semibold">{st.state === 'stiger' ? `${Math.round(st.progress * 100)}%` : ''}</span>
          </StatusRing>
          <div className="min-w-0 flex-1">
            <div className="text-[1.25rem] font-semibold">{starter.name}</div>
            <div className="mt-1">
              <Pill tone={st.tone} dot>
                {st.label}
              </Pill>
            </div>
            <div className="mt-1.5 text-[0.9375rem] text-ink-2">
              {st.state === 'stiger' && st.peakAt
                ? `Topp ca. ${clock(st.peakAt)} (${relative(st.peakAt - now)})`
                : last
                  ? `Matet ${weekdayClock(last.at, now)}`
                  : 'Ikke matet ennå'}
            </div>
          </div>
          <ChevronRight className="size-5 shrink-0 text-ink-3" />
        </Card>
      ) : (
        <Card onClick={() => navigate('/surdeig')} className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-[1.125rem] font-semibold">Legg til surdeigen</div>
            <div className="text-[0.9375rem] text-ink-2">Så ser du her om den er aktiv, sulten eller sover.</div>
          </div>
          <ChevronRight className="size-5 shrink-0 text-ink-3" />
        </Card>
      )}

      <div className="pt-2">
        {bake?.status === 'aktiv' ? (
          <Button size="lg" block onClick={() => navigate(`/bake/modus/${bake.id}`)}>
            Fortsett bake
          </Button>
        ) : starter ? (
          <Button size="lg" block onClick={() => setFeedOpen(true)}>
            Matet nå
          </Button>
        ) : (
          <Button size="lg" block onClick={() => navigate('/surdeig')}>
            Kom i gang
          </Button>
        )}
        {!bake && (
          <Button variant="ghost" block className="mt-2" onClick={() => navigate('/bake/ny')}>
            Planlegg en bake
          </Button>
        )}
      </div>

      {starter && <FeedSheet open={feedOpen} onClose={() => setFeedOpen(false)} starter={starter} last={last} />}
    </Screen>
  );
}
