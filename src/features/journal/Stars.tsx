import { Star } from 'lucide-react';
import { cx } from '@/ui';

/** Stjernevurdering 1–5. Trykk på valgt stjerne igjen for å nullstille. */
export function Stars({ value = 0, onChange, size = 'lg' }: { value?: number; onChange?: (v: number) => void; size?: 'sm' | 'lg' }) {
  const icon = size === 'lg' ? 'size-9' : 'size-4';
  if (!onChange) {
    return (
      <span className="inline-flex gap-0.5" aria-label={value ? `${value} av 5 stjerner` : 'Ikke vurdert'} role="img">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={cx(icon, n <= value ? 'fill-accent text-accent' : 'text-ink-3/50')} strokeWidth={1.8} />
        ))}
      </span>
    );
  }
  return (
    <div role="radiogroup" aria-label="Vurdering" className="flex justify-between gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? 'stjerne' : 'stjerner'}`}
          onClick={() => onChange(value === n ? 0 : n)}
          className="grid min-h-tap flex-1 place-items-center rounded-2xl active:scale-90 transition-transform"
        >
          <Star className={cx(icon, n <= value ? 'fill-accent text-accent' : 'text-ink-3')} strokeWidth={1.6} />
        </button>
      ))}
    </div>
  );
}
