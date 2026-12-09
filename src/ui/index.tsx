import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { ChevronRight, Minus, Plus, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { useGoBack } from '@/lib/nav';

/*
 * Design-system (samme komponenter og navn som i Elektro).
 * Alle størrelser er i rem, slik at Dynamic Type på iPhone skalerer teksten.
 */

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Standard fjær for alle overganger – rolig og presis. */
export const spring = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 } as const;

export type Tone = 'accent' | 'ok' | 'warn' | 'danger' | 'cold' | 'muted';
const toneBg: Record<Tone, string> = {
  accent: 'bg-accent/15 text-accent',
  ok: 'bg-ok/15 text-ok',
  warn: 'bg-warn/15 text-warn',
  danger: 'bg-danger/15 text-danger',
  cold: 'bg-cold/15 text-cold',
  muted: 'bg-ink/8 text-ink-2',
};

/* ───────── Skjerm ───────── */

export function Screen({
  title,
  subtitle,
  back,
  action,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  /** true = tilbake i historikken, streng = fallback-sti. */
  back?: boolean | string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const goBack = useGoBack(typeof back === 'string' ? back : '/');
  return (
    <div className="mx-auto w-full max-w-2xl px-5 pt-safe pb-36">
      <header className="flex min-h-tap items-center justify-between gap-3 pt-2">
        {back ? (
          <button
            onClick={goBack}
            className="-ml-3 flex min-h-tap items-center gap-1 rounded-full px-3 text-[1.0625rem] text-accent active:opacity-60"
          >
            <ChevronRight className="size-6 rotate-180" strokeWidth={2.2} />
            Tilbake
          </button>
        ) : (
          <span />
        )}
        {action}
      </header>
      <h1 className="mt-1 text-[2.125rem] leading-tight font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-[1.0625rem] text-ink-2">{subtitle}</p>}
      <div className="mt-6 flex flex-col gap-4">{children}</div>
    </div>
  );
}

export function SectionLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-4 flex items-center justify-between px-1">
      <h2 className="text-[0.8125rem] font-semibold tracking-wide text-ink-3 uppercase">{children}</h2>
      {action}
    </div>
  );
}

/* ───────── Kort ───────── */

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const Tag = onClick ? motion.button : motion.div;
  return (
    <Tag
      onClick={onClick}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      transition={spring}
      className={cx('glass w-full rounded-[28px] p-5 text-left', className)}
    >
      {children}
    </Tag>
  );
}

/* ───────── Store tall ───────── */

export function BigNumber({
  value,
  unit,
  label,
  tone = 'ink',
  size = 'xl',
}: {
  value: ReactNode;
  unit?: string;
  label?: ReactNode;
  tone?: 'ink' | 'accent' | 'ok' | 'warn' | 'danger' | 'cold';
  size?: 'md' | 'lg' | 'xl' | 'xxl';
}) {
  const toneCls = { ink: 'text-ink', accent: 'text-accent', ok: 'text-ok', warn: 'text-warn', danger: 'text-danger', cold: 'text-cold' }[tone];
  const sz = { md: 'text-[1.75rem]', lg: 'text-[2.5rem]', xl: 'text-[4rem]', xxl: 'text-[5.75rem]' }[size];
  return (
    <div>
      <div className={cx('num thin flex items-baseline gap-1.5', toneCls)}>
        <span className={cx(sz, 'leading-none')}>{value}</span>
        {unit && <span className="text-[1.25rem] font-normal text-ink-2">{unit}</span>}
      </div>
      {label && <div className="mt-2 text-[0.9375rem] text-ink-2">{label}</div>}
    </div>
  );
}

/* ───────── Knapper ───────── */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: LucideIcon;
  block?: boolean;
  size?: 'md' | 'lg' | 'xl';
};

export function Button({ variant = 'primary', icon: Icon, block, size = 'md', className, children, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-accent text-accent-ink shadow-[0_8px_30px_-8px_var(--glow)]',
    secondary: 'glass text-ink',
    ghost: 'text-accent',
    danger: 'bg-danger/15 text-danger',
  }[variant];
  const s = {
    md: 'min-h-tap px-6 text-[1.0625rem]',
    lg: 'min-h-16 px-7 text-[1.1875rem]',
    xl: 'min-h-24 px-8 text-[1.625rem]',
  }[size];
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={spring}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap',
        'disabled:opacity-40',
        block && 'w-full',
        s,
        v,
        className,
      )}
      {...(rest as object)}
    >
      {Icon && <Icon className={size === 'xl' ? 'size-8' : 'size-5'} strokeWidth={2.4} />}
      {children}
    </motion.button>
  );
}

export function IconButton({ icon: Icon, label, onClick, to }: { icon: LucideIcon; label: string; onClick?: () => void; to?: string }) {
  const navigate = useNavigate();
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      transition={spring}
      aria-label={label}
      onClick={onClick ?? (to ? () => navigate(to) : undefined)}
      className="glass grid size-11 place-items-center rounded-full text-accent"
    >
      <Icon className="size-[1.375rem]" strokeWidth={2} />
    </motion.button>
  );
}

/* ───────── Listerad ───────── */

export function ListRow({
  icon: Icon,
  title,
  subtitle,
  trailing,
  action,
  to,
  onClick,
  tone = 'accent',
}: {
  icon?: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Ikke-interaktivt innhold til høyre. */
  trailing?: ReactNode;
  /** Interaktivt element til høyre – ligger utenfor raden for å unngå knapp-i-knapp. */
  action?: ReactNode;
  to?: string;
  onClick?: () => void;
  tone?: Tone;
}) {
  const navigate = useNavigate();
  const handle = onClick ?? (to ? () => navigate(to) : undefined);
  const Tag = handle ? motion.button : motion.div;
  return (
    <div className="flex items-center">
      <Tag
        whileTap={handle ? { scale: 0.985 } : undefined}
        transition={spring}
        onClick={handle}
        className="flex min-h-[4.5rem] min-w-0 flex-1 items-center gap-4 px-4 py-3 text-left"
      >
        {Icon && (
          <span className={cx('grid size-11 shrink-0 place-items-center rounded-2xl', toneBg[tone])}>
            <Icon className="size-[1.375rem]" strokeWidth={2} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[1.0625rem] font-medium">{title}</span>
          {subtitle && <span className="block truncate text-[0.9375rem] text-ink-2">{subtitle}</span>}
        </span>
        {trailing}
        {handle && !action && <ChevronRight className="size-5 shrink-0 text-ink-3" />}
      </Tag>
      {action && <div className="shrink-0 pr-4">{action}</div>}
    </div>
  );
}

export function List({ children }: { children: ReactNode }) {
  return <div className="glass divide-y divide-line overflow-hidden rounded-[24px]">{children}</div>;
}

/* ───────── Segmentert valg ───────── */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="glass relative flex rounded-full p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={cx(
            'relative z-10 min-h-12 flex-1 rounded-full px-3 text-[0.9375rem] font-semibold transition-colors',
            value === o.value ? 'text-accent-ink' : 'text-ink-2',
          )}
        >
          {value === o.value && (
            <motion.span
              layoutId={`seg-${options.map((x) => x.value).join()}`}
              transition={spring}
              className="absolute inset-0 -z-10 rounded-full bg-accent"
            />
          )}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ───────── Bryter ───────── */

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-9 w-[3.75rem] shrink-0 rounded-full transition-colors',
        'before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[""]', // større trykkflate (44 pt)
        checked ? 'bg-accent' : 'bg-ink/15',
      )}
    >
      <motion.span
        layout
        transition={spring}
        className={cx('absolute top-1 size-7 rounded-full bg-white shadow-md', checked ? 'right-1' : 'left-1')}
      />
    </button>
  );
}

/* ───────── Felt ───────── */

export function Field({ label, hint, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block px-1 text-[0.9375rem] font-medium text-ink-2">{label}</span>
      <input
        className="glass min-h-tap w-full rounded-2xl px-4 text-[1.0625rem] text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
        {...rest}
      />
      {hint && <span className="mt-1.5 block px-1 text-[0.8125rem] text-ink-3">{hint}</span>}
    </label>
  );
}

/**
 * Tallvelger med store − / + knapper og et tall i midten som kan skrives direkte.
 * Laget for melete fingre: trykkflater på 56 px.
 */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = -Infinity,
  max = Infinity,
  unit,
  decimals = 0,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  decimals?: number;
}) {
  const [text, setText] = useState(fmt(value, decimals));
  useEffect(() => {
    setText(fmt(value, decimals));
  }, [value, decimals]);
  const clamp = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(decimals))));
  const commit = () => {
    const v = parseFloat(text.replace(',', '.'));
    if (Number.isFinite(v)) onChange(clamp(v));
    else setText(fmt(value, decimals));
  };
  const btn = 'grid size-tap shrink-0 place-items-center rounded-full bg-ink/6 text-accent active:bg-ink/12 disabled:opacity-30';
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="min-w-0 flex-1 text-[1.0625rem]">{label}</span>
      <div className="flex items-center gap-1">
        <button aria-label={`Mindre ${label}`} className={btn} disabled={value <= min} onClick={() => onChange(clamp(value - step))}>
          <Minus className="size-5" strokeWidth={2.4} />
        </button>
        <label className="flex min-w-[5.5rem] items-baseline justify-center gap-0.5">
          <input
            inputMode="decimal"
            aria-label={label}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="num w-[3.75rem] bg-transparent text-right text-[1.5rem] font-light outline-none"
          />
          {unit && <span className="text-[0.9375rem] text-ink-2">{unit}</span>}
        </label>
        <button aria-label={`Mer ${label}`} className={btn} disabled={value >= max} onClick={() => onChange(clamp(value + step))}>
          <Plus className="size-5" strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
}

function fmt(v: number, decimals: number) {
  return v.toFixed(decimals).replace('.', ',');
}

/* ───────── Ark nedenfra ───────── */

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  // Kun håndtaket/toppen kan dras ned for å lukke – innholdet scroller fritt.
  const controls = useDragControls();
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="glass fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] max-w-2xl flex-col rounded-t-[32px]"
            style={{ background: 'var(--surface-strong)' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={spring}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}
          >
            <div className="shrink-0 cursor-grab touch-none px-5 pt-3" onPointerDown={(e) => controls.start(e)}>
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-ink/20" />
              {title && <h2 className="mb-4 text-[1.375rem] font-bold">{title}</h2>}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-safe">
              <div className="pb-6">{children}</div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ───────── Små elementer ───────── */

export function Pill({ children, tone = 'muted', dot }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-semibold', toneBg[tone])}>
      {dot && <span className="size-2 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Empty({ icon: Icon, title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center">
      {Icon && (
        <span className="mb-4 grid size-16 place-items-center rounded-full bg-accent/15 text-accent">
          <Icon className="size-8" strokeWidth={1.8} />
        </span>
      )}
      <h2 className="text-[1.25rem] font-semibold">{title}</h2>
      {text && <p className="mt-1.5 max-w-xs text-[1rem] text-ink-2">{text}</p>}
      {action && <div className="mt-6 w-full">{action}</div>}
    </Card>
  );
}

/** Kort melding nederst som forsvinner av seg selv. */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const node = (
    <AnimatePresence>
      {msg && (
        <motion.div
          role="status"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={spring}
          className="glass fixed inset-x-5 bottom-32 z-50 mx-auto max-w-sm rounded-full px-5 py-3.5 text-center text-[1rem] font-semibold"
          style={{ background: 'var(--surface-strong)' }}
        >
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return [node, setMsg] as const;
}
