import { Thermometer } from 'lucide-react';
import { List, ListRow, Screen, SectionLabel } from '@/ui';

export function BakeScreen() {
  return (
    <Screen title="Bake" subtitle="Planlegg bakedagen">
      <SectionLabel>Verktøy</SectionLabel>
      <List>
        <ListRow icon={Thermometer} title="Deigtemperatur" subtitle="Vanntemperatur og bulktid" to="/ddt" />
      </List>
    </Screen>
  );
}
