import type { LucideIcon } from 'lucide-react';
import { Empty, Screen } from '@/ui';

/** Midlertidig skjerm for funksjoner som bygges i senere faser. */
export function Placeholder({ title, icon, text, back }: { title: string; icon: LucideIcon; text: string; back?: string }) {
  return (
    <Screen title={title} back={back}>
      <Empty icon={icon} title="Kommer snart" text={text} />
    </Screen>
  );
}
