import { motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cx, spring } from '@/ui';
import { TABS, tabFor } from './tabs';

/** Husker siste side i hver fane, slik at hver fane har sin egen «stakk». */
const lastPath = new Map<string, string>();

export function TabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Bakemodus er fullskjerm – ingen fanelinje.
  if (pathname.startsWith('/bake/modus')) return null;
  const active = tabFor(pathname);
  lastPath.set(active.root, pathname);

  return (
    <nav aria-label="Hovedmeny" className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      <div className="glass mx-auto flex max-w-xl rounded-[30px] p-1.5 shadow-[0_10px_40px_-10px_rgb(60_30_10/0.35)]">
        {TABS.map((t) => {
          const on = t.root === active.root;
          const Icon = t.icon;
          return (
            <button
              key={t.root}
              aria-current={on ? 'page' : undefined}
              onClick={() => navigate(on ? t.root : (lastPath.get(t.root) ?? t.root))}
              className={cx(
                'relative flex min-h-[3.75rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-[24px] text-[0.6875rem] font-semibold transition-colors',
                on ? 'text-accent' : 'text-ink-3',
              )}
            >
              {on && <motion.span layoutId="tab-pill" transition={spring} className="absolute inset-0 -z-10 rounded-[24px] bg-accent/12" />}
              <Icon className="size-6" strokeWidth={on ? 2.4 : 2} />
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
