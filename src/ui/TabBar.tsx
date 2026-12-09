import { NavLink } from 'react-router-dom';
import { IconBake, IconBook, IconJar, IconScale, IconToday } from './icons';
import { cx } from './components';

const TABS = [
  { to: '/', label: 'I dag', Icon: IconToday, end: true },
  { to: '/surdeig', label: 'Surdeig', Icon: IconJar },
  { to: '/bake', label: 'Bake', Icon: IconBake },
  { to: '/dagbok', label: 'Dagbok', Icon: IconBook },
  { to: '/oppskrifter', label: 'Oppskrifter', Icon: IconScale },
];

export function TabBar() {
  return (
    <nav
      aria-label="Hovedmeny"
      className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-safe"
    >
      <ul className="mx-auto flex max-w-xl">
        {TABS.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'press flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 pt-1.5 pb-1 text-[0.6875rem] font-medium',
                  isActive ? 'text-accent' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={26} strokeWidth={isActive ? 2 : 1.6} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
