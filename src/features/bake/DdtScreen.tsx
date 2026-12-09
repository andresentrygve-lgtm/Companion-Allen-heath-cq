import { useState } from 'react';
import { BigNumber, Card, List, Screen, SectionLabel, Segmented, Stepper, Toggle, cx } from '@/ui';
import { useSettings } from '@/app/useSettings';
import { saveSettings } from '@/db/repo';
import { FRICTION_PRESETS, WATER_ADVICE_TEXT, waterAdvice, waterTemp } from '@/calc/ddt';
import { bulkTable, formatHours } from '@/calc/fermentation';
import { num } from '@/lib/format';

/** Deigtemperatur: hvor varmt skal vannet være – og hva betyr det for bulkhevingen? */
export function DdtScreen() {
  const s = useSettings();
  const [room, setRoom] = useState(s.roomTemp);
  const [flour, setFlour] = useState(s.flourTemp ?? s.roomTemp);
  const [levain, setLevain] = useState(s.roomTemp + 2);
  const [withLevain, setWithLevain] = useState(true);
  const [levainPct, setLevainPct] = useState(20);
  const desired = s.desiredDoughTemp;
  const friction = s.friction;

  const water = waterTemp({ desired, room, flour, levain: withLevain ? levain : undefined, friction });
  const advice = waterAdvice(water);
  const tone = advice === 'for-varmt' ? 'danger' : advice === 'is' ? 'cold' : 'accent';
  const table = bulkTable(levainPct, [20, 22, 24, 25, 26, 28]);
  const frictionKey = friction >= 8 ? 'maskin' : 'hand';

  return (
    <Screen title="Deigtemperatur" subtitle="Vanntemperaturen som gir riktig deig" back="/bake">
      <Card className="text-center">
        <BigNumber value={num(water, 0)} unit="°C" size="xxl" tone={tone} label="Vann" />
        <p className={cx('mt-3 text-[1rem]', advice === 'for-varmt' ? 'text-danger' : 'text-ink-2')}>{WATER_ADVICE_TEXT[advice]}</p>
      </Card>

      <List>
        <Stepper label="Ønsket deigtemp." unit="°C" value={desired} min={18} max={30} step={0.5} decimals={1} onChange={(v) => saveSettings({ desiredDoughTemp: v })} />
        <Stepper label="Rom" unit="°C" value={room} min={10} max={35} step={0.5} decimals={1} onChange={setRoom} />
        <Stepper label="Mel" unit="°C" value={flour} min={0} max={35} step={0.5} decimals={1} onChange={setFlour} />
        <div className="flex min-h-14 items-center justify-between px-4 py-2">
          <span className="text-[1.0625rem]">Med levain</span>
          <Toggle checked={withLevain} onChange={setWithLevain} label="Med levain" />
        </div>
        {withLevain && <Stepper label="Levain" unit="°C" value={levain} min={0} max={35} step={0.5} decimals={1} onChange={setLevain} />}
      </List>

      <SectionLabel>Elting</SectionLabel>
      <Segmented
        value={frictionKey}
        onChange={(v) => saveSettings({ friction: FRICTION_PRESETS.find((p) => p.value === v)!.friction })}
        options={FRICTION_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
      />
      <p className="px-1 text-[0.8125rem] text-ink-3">
        Formel: ønsket × {withLevain ? 4 : 3} − (rom + mel{withLevain ? ' + levain' : ''} + friksjon {friction} °C).
      </p>

      <SectionLabel>Bulkheving etter deigtemperatur</SectionLabel>
      <List>
        <Stepper label="Levain i deigen" unit="%" value={levainPct} min={5} max={40} step={5} onChange={setLevainPct} />
        {table.map((r) => (
          <div key={r.temp} className={cx('flex min-h-12 items-center justify-between px-4', r.temp === desired && 'bg-accent/10')}>
            <span className="num text-[1.0625rem]">{r.temp} °C</span>
            <span className={cx('num text-[1.0625rem]', r.temp === desired ? 'font-semibold text-accent' : 'text-ink-2')}>ca. {formatHours(r.hours)}</span>
          </div>
        ))}
      </List>
      <p className="px-1 text-[0.8125rem] text-ink-3">
        Tommelfingerregel: hver 2 °C varmere går omtrent 25 % raskere. Se alltid på deigen – den bestemmer.
      </p>
    </Screen>
  );
}
