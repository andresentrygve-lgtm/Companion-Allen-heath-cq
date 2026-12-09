import type { ReactNode } from 'react';
import { Empty, Screen } from '../ui/components';

/** Midlertidig skjerm for funksjoner som bygges i senere faser. */
export function Placeholder({ title, icon, text }: { title: string; icon: ReactNode; text: string }) {
  return (
    <Screen title={title}>
      <Empty icon={icon} title="Kommer snart" text={text} />
    </Screen>
  );
}
