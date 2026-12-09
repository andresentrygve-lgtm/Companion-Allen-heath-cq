import { UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, IconButton, Screen } from '@/ui';
import { useSettings } from '@/app/useSettings';
import { greeting, longDate } from '@/lib/format';

export function TodayScreen() {
  const { name } = useSettings();
  const navigate = useNavigate();
  const now = new Date();
  return (
    <Screen title={`${greeting(now)}, ${name}`} subtitle={longDate(now)} action={<IconButton icon={UserRound} label="Profil" to="/profil" />}>
      <Button size="lg" block onClick={() => navigate('/oppskrifter')}>
        Se oppskriftene
      </Button>
    </Screen>
  );
}
