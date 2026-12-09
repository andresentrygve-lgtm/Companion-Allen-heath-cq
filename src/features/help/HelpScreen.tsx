import { useSearchParams } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Card, List, Pill, Screen, SectionLabel, Segmented, cx } from '@/ui';
import { BULK_NOTES, BULK_SIGNS, GLOSSARY, POKE, POKE_HOW, PROBLEMS } from '@/config/help';
import { bulkTable, formatHours } from '@/calc/fermentation';
import { useSettings } from '@/app/useSettings';

type Part = 'heving' | 'feil' | 'ord';
const PARTS: { value: Part; label: string }[] = [
  { value: 'heving', label: 'Heving' },
  { value: 'feil', label: 'Feilsøking' },
  { value: 'ord', label: 'Ordliste' },
];

/* ───────── Illustrasjoner ───────── */

const JARS = [
  { rise: 0, label: 'Start' },
  { rise: 25, label: '+25 %' },
  { rise: 50, label: '+50 %' },
  { rise: 75, label: '+75 %' },
  { rise: 100, label: '+100 %' },
];

/** Fem glass som viser hvor høyt deigen står underveis i bulkhevingen. */
function BulkJars() {
  const W = 340;
  const jarW = 50;
  const gap = (W - jarW * 5) / 4;
  const top = 18;
  const H = 118; // glassets høyde
  const base = 44; // deighøyde ved start
  return (
    <svg viewBox={`0 0 ${W} 176`} className="w-full" role="img" aria-label="Deigen bør øke 50 til 75 prosent i volum. Dobbel størrelse er for langt.">
      <rect x={2 * (jarW + gap) - gap / 2} y={2} width={2 * jarW + 2 * gap} height={top + H + 8} rx={14} className="fill-accent/10" />
      <text x={2.5 * (jarW + gap) + jarW / 2 - gap / 2} y={13} textAnchor="middle" className="fill-accent text-[11px] font-semibold">
        Ferdig her
      </text>
      {JARS.map((j, i) => {
        const x = i * (jarW + gap);
        const h = base * (1 + j.rise / 100);
        const y = top + H - h;
        const dome = j.rise >= 50 && j.rise <= 75 ? 7 : j.rise > 75 ? 2 : 3;
        const over = j.rise > 75;
        return (
          <g key={j.rise}>
            <path
              d={`M${x + 3} ${y + dome} Q${x + jarW / 2} ${y - dome} ${x + jarW - 3} ${y + dome} L${x + jarW - 3} ${top + H - 3} Q${x + jarW - 3} ${top + H} ${x + jarW - 6} ${top + H} L${x + 6} ${top + H} Q${x + 3} ${top + H} ${x + 3} ${top + H - 3} Z`}
              className={over ? 'fill-accent-2/45' : 'fill-accent-2/70'}
            />
            {j.rise > 0 &&
              Array.from({ length: 2 + i * 2 }, (_, k) => (
                <circle
                  key={k}
                  cx={x + 9 + ((k * 17) % (jarW - 18))}
                  cy={top + H - 8 - ((k * 23) % Math.max(10, h - 16))}
                  r={1.4 + (k % 3) * 0.9}
                  className="fill-bg/70"
                />
              ))}
            <line x1={x - 2} x2={x + jarW + 2} y1={top + H - base} y2={top + H - base} strokeDasharray="3 3" className="stroke-ink-3" strokeWidth={1.2} />
            <rect x={x} y={top} width={jarW} height={H} rx={8} fill="none" className="stroke-ink-3" strokeWidth={1.6} />
            <text x={x + jarW / 2} y={top + H + 22} textAnchor="middle" className={cx('text-[12px]', j.rise === 50 || j.rise === 75 ? 'fill-accent font-semibold' : 'fill-ink-2')}>
              {j.label}
            </text>
            {over && (
              <text x={x + jarW / 2} y={top + H + 38} textAnchor="middle" className="fill-ink-3 text-[11px]">
                for langt
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Tverrsnitt av deigoverflaten med fingeravtrykket etter poke test. */
function PokeDent({ depth, sunk }: { depth: number; sunk?: boolean }) {
  const y = sunk ? 26 : 20;
  return (
    <svg viewBox="0 0 96 64" className="h-16 w-24 shrink-0" aria-hidden>
      <path
        d={`M4 ${y} Q24 ${y - (sunk ? 0 : 6)} 36 ${y} Q48 ${y + depth} 60 ${y} Q72 ${y - (sunk ? 0 : 6)} 92 ${y} L92 60 L4 60 Z`}
        className="fill-accent-2/70"
      />
      {depth > 0 && <ellipse cx={48} cy={y + depth * 0.55} rx={9} ry={Math.max(2, depth * 0.35)} className="fill-ink/10" />}
    </svg>
  );
}

const DENT = { under: { depth: 0 }, klar: { depth: 8 }, over: { depth: 20, sunk: true } };

/* ───────── Deler ───────── */

function Rising() {
  const settings = useSettings();
  const room = settings?.roomTemp ?? 22;
  const rows = bulkTable(20, [20, 22, 24, 26, 28]);
  return (
    <>
      <SectionLabel>Når er bulken ferdig?</SectionLabel>
      <Card>
        <BulkJars />
        <ul className="mt-4 flex flex-col gap-2.5">
          {BULK_SIGNS.map((s) => (
            <li key={s} className="flex gap-3 text-[1rem]">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              {s}
            </li>
          ))}
        </ul>
      </Card>

      <SectionLabel>Omtrentlig bulktid · 20 % levain</SectionLabel>
      <List>
        {rows.map((r) => (
          <div key={r.temp} className={cx('flex min-h-12 items-center justify-between px-4 py-2', Math.round(room) === r.temp && 'bg-accent/10')}>
            <span className="num text-[1.0625rem]">
              {r.temp} °C deig
              {Math.round(room) === r.temp && <span className="ml-2 text-[0.875rem] text-accent">ditt kjøkken</span>}
            </span>
            <span className="num text-[1.0625rem] text-ink-2">{formatHours(r.hours)}</span>
          </div>
        ))}
      </List>
      <ul className="flex flex-col gap-2 px-1 text-[0.9375rem] text-ink-2">
        {BULK_NOTES.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>

      <SectionLabel>Poke test</SectionLabel>
      <p className="px-1 text-[1rem] text-ink-2">{POKE_HOW}</p>
      <div className="flex flex-col gap-3">
        {POKE.map((p) => (
          <Card key={p.id} className="flex items-center gap-4 p-4">
            <PokeDent {...DENT[p.id as keyof typeof DENT]} />
            <div className="min-w-0">
              <Pill tone={p.tone} dot>
                {p.verdict}
              </Pill>
              <div className="mt-1.5 text-[1rem] font-medium">{p.title}</div>
              <div className="text-[0.9375rem] text-ink-2">{p.text}</div>
            </div>
          </Card>
        ))}
      </div>
      <p className="px-1 text-[0.875rem] text-ink-3">Tidene er beregnet for 20 % levain og justeres automatisk i bakeplanleggeren.</p>
    </>
  );
}

function Troubleshooting() {
  return (
    <div className="glass divide-y divide-line overflow-hidden rounded-[24px]">
      {PROBLEMS.map((p) => (
        <details key={p.id} className="group">
          <summary className="flex min-h-[4rem] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[1.0625rem] font-medium [&::-webkit-details-marker]:hidden">
            {p.title}
            <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid gap-4 px-4 pb-5">
            <div>
              <div className="text-[0.8125rem] font-semibold tracking-wide text-ink-2 uppercase">Mulige årsaker</div>
              <ul className="mt-1.5 flex flex-col gap-1.5 text-[1rem]">
                {p.causes.map((c) => (
                  <li key={c} className="flex gap-3">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-3" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[0.8125rem] font-semibold tracking-wide text-accent uppercase">Prøv dette</div>
              <ul className="mt-1.5 flex flex-col gap-1.5 text-[1rem]">
                {p.fixes.map((f) => (
                  <li key={f} className="flex gap-3">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

function Glossary() {
  return (
    <dl className="glass divide-y divide-line overflow-hidden rounded-[24px]">
      {GLOSSARY.map((g) => (
        <div key={g.term} className="px-4 py-3.5">
          <dt className="text-[1.0625rem] font-semibold">{g.term}</dt>
          <dd className="mt-0.5 text-[1rem] text-ink-2">{g.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function HelpScreen() {
  const [params, setParams] = useSearchParams();
  const part = (PARTS.some((p) => p.value === params.get('del')) ? params.get('del') : 'heving') as Part;
  return (
    <Screen title="Hjelp" subtitle="Heving, poke test, feilsøking og ord" back>
      <Segmented value={part} options={PARTS} onChange={(v) => setParams({ del: v }, { replace: true })} />
      {part === 'heving' && <Rising />}
      {part === 'feil' && <Troubleshooting />}
      {part === 'ord' && <Glossary />}
    </Screen>
  );
}
