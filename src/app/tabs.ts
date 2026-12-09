import { BookOpen, CookingPot, FlaskConical, Scale, Sun, type LucideIcon } from 'lucide-react';

export interface Tab {
  root: string;
  label: string;
  icon: LucideIcon;
  /** Andre stier som hører til fanen. */
  also?: string[];
}

export const TABS: Tab[] = [
  { root: '/', label: 'I dag', icon: Sun, also: ['/profil', '/hjelp'] },
  { root: '/surdeig', label: 'Surdeig', icon: FlaskConical },
  { root: '/bake', label: 'Bake', icon: CookingPot, also: ['/ddt'] },
  { root: '/dagbok', label: 'Dagbok', icon: BookOpen },
  { root: '/oppskrifter', label: 'Oppskrifter', icon: Scale },
];

export function tabFor(pathname: string): Tab {
  const hit = (r: string) => pathname === r || pathname.startsWith(r + '/');
  return TABS.slice(1).find((t) => hit(t.root) || t.also?.some(hit)) ?? TABS[0];
}
