import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconChevronLeft } from './icons';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

/* ---------- Layout ---------- */

export function Screen({
  title,
  subtitle,
  back,
  action,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  back?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="page-in mx-auto w-full max-w-xl px-5 pt-safe pb-32">
      <header className="mb-6 pt-3">
        <div className="flex min-h-11 items-center justify-between">
          {back ? (
            <Link
              to={back}
              className="press -ml-2 flex min-h-11 items-center gap-0.5 pr-3 text-accent"
              aria-label="Tilbake"
            >
              <IconChevronLeft size={24} />
              <span className="text-[1.0625rem]">Tilbake</span>
            </Link>
          ) : (
            <span />
          )}
          {action}
        </div>
        <h1 className="title-xl mt-1">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[1.0625rem] text-muted">{subtitle}</p>}
      </header>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function Card({ children, className, as: As = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' }) {
  return <As className={cx('rounded-[var(--radius-card)] bg-surface p-5 shadow-card', className)}>{children}</As>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 px-1 text-[0.8125rem] font-semibold uppercase tracking-wider text-muted">{children}</h2>;
}

/* ---------- Tall ---------- */

export function BigNumber({
  value,
  unit,
  label,
  size = 'lg',
}: {
  value: ReactNode;
  unit?: string;
  label?: string;
  size?: 'md' | 'lg' | 'xl';
}) {
  const sz = { md: 'text-[2.5rem]', lg: 'text-[3.5rem]', xl: 'text-[5.5rem]' }[size];
  return (
    <div>
      {label && <div className="mb-1 text-[0.9375rem] text-muted">{label}</div>}
      <div className="flex items-baseline gap-1.5">
        <span className={cx('num', sz)}>{value}</span>
        {unit && <span className="text-[1.25rem] font-light text-muted">{unit}</span>}
      </div>
    </div>
  );
}

/* ---------- Knapper ---------- */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'md' | 'lg' | 'xl';
  block?: boolean;
};

export function Button({ variant = 'primary', size = 'md', block, className, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-accent text-on-accent',
    secondary: 'bg-surface-2 text-ink',
    ghost: 'bg-transparent text-accent',
  }[variant];
  const s = {
    md: 'min-h-12 px-5 text-[1.0625rem] rounded-2xl',
    lg: 'min-h-14 px-6 text-[1.1875rem] rounded-[1.25rem]',
    xl: 'min-h-20 px-8 text-[1.5rem] rounded-[1.75rem]',
  }[size];
  return (
    <button
      type="button"
      className={cx(
        'press inline-flex items-center justify-center gap-2 font-semibold disabled:opacity-40',
        v,
        s,
        block && 'w-full',
        className,
      )}
      {...rest}
    />
  );
}

/* ---------- Status ---------- */

export type Tone = 'ok' | 'warn' | 'cold' | 'neutral' | 'accent';

export function Pill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const t = {
    ok: 'bg-ok-soft text-ok',
    warn: 'bg-warn-soft text-warn',
    cold: 'bg-cold-soft text-cold',
    neutral: 'bg-surface-2 text-ink-2',
    accent: 'bg-accent-soft text-accent',
  }[tone];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.875rem] font-semibold', t)}>
      <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

/* ---------- Tom tilstand ---------- */

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center">
      {icon && <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-accent-soft text-accent">{icon}</div>}
      <h2 className="text-[1.25rem] font-semibold">{title}</h2>
      {text && <p className="mt-1.5 max-w-xs text-[1rem] text-muted">{text}</p>}
      {action && <div className="mt-6 w-full">{action}</div>}
    </Card>
  );
}

/* ---------- Liste-rad ---------- */

export function Row({
  icon,
  title,
  detail,
  onClick,
  trailing,
}: {
  icon?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  onClick?: () => void;
  trailing?: ReactNode;
}) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cx('flex min-h-14 w-full items-center gap-4 py-3 text-left', onClick && 'press')}
    >
      {icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[1.0625rem] font-medium">{title}</span>
        {detail && <span className="mt-0.5 block text-[0.9375rem] text-muted">{detail}</span>}
      </span>
      {trailing}
    </Comp>
  );
}

/* ---------- Toast ---------- */

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fade-in glass fixed inset-x-5 bottom-28 z-50 mx-auto max-w-sm rounded-2xl px-5 py-4 text-center text-[1rem] font-medium shadow-card"
    >
      {message}
    </div>
  );
}
