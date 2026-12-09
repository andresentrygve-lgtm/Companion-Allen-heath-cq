import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CircleHelp, Download, Share2, ShieldCheck, Smartphone, Upload } from 'lucide-react';
import { Button, Field, List, ListRow, Screen, SectionLabel, Segmented, Sheet, Stepper, useToast } from '@/ui';
import { useSettings } from '@/app/useSettings';
import { getKv, saveSettings, setKv } from '@/db/repo';
import { db } from '@/db/schema';
import type { ThemeChoice } from '@/db/types';
import { BackupError, backupFileName, exportAll, importAll, parseBackup, shareOrDownload } from '@/export/backup';
import { longDate } from '@/lib/format';
import { useInstall } from '@/lib/install';
import { InstallSheet, ShareSheet } from '@/features/install/InstallCard';

export function ProfileScreen() {
  const s = useSettings();
  const [toast, flash] = useToast();
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<{ text: string; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { platform } = useInstall();
  const [sheet, setSheet] = useState<'install' | 'share' | null>(null);
  const lastBackup = useLiveQuery(() => getKv<string>('lastBackup'), [], undefined);
  const counts = useLiveQuery(async () => ({ feedings: await db.feedings.count(), bakes: await db.bakes.count() }), []);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  async function onExport() {
    const file = await exportAll();
    const res = await shareOrDownload(JSON.stringify(file), backupFileName());
    if (res !== 'cancelled') {
      await setKv('lastBackup', new Date().toISOString());
      flash('Backup lagret');
    }
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) setPending({ text: await f.text(), name: f.name });
  }

  async function confirmImport() {
    if (!pending) return;
    try {
      await importAll(parseBackup(pending.text));
      flash('Data gjenopprettet');
    } catch (err) {
      flash(err instanceof BackupError ? err.message : 'Kunne ikke lese filen.');
    } finally {
      setPending(null);
    }
  }

  async function onPersist() {
    const ok = (await navigator.storage?.persist?.()) ?? false;
    setPersisted(ok);
    flash(ok ? 'Dataene er beskyttet' : 'Telefonen sa nei – ta jevnlig backup');
  }

  return (
    <Screen title="Profil" back="/">
      <Field
        label="Navn i hilsenen"
        defaultValue={s.name}
        key={s.name}
        autoComplete="given-name"
        onBlur={(e) => saveSettings({ name: e.target.value.trim() || 'Liesbeth' })}
      />

      <SectionLabel>Utseende</SectionLabel>
      <Segmented<ThemeChoice>
        value={s.theme}
        onChange={(theme) => saveSettings({ theme })}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Lys' },
          { value: 'dark', label: 'Mørk' },
        ]}
      />

      <SectionLabel>Kjøkkenet</SectionLabel>
      <List>
        <Stepper label="Romtemperatur" unit="°C" value={s.roomTemp} min={10} max={35} step={0.5} decimals={1} onChange={(roomTemp) => saveSettings({ roomTemp })} />
        <Stepper label="Kjøleskap" unit="°C" value={s.fridgeTemp} min={1} max={10} onChange={(fridgeTemp) => saveSettings({ fridgeTemp })} />
        <Stepper
          label="Mat surdeigen i kjøleskapet hver"
          unit="d"
          value={s.fridgeReminderDays}
          min={2}
          max={21}
          onChange={(fridgeReminderDays) => saveSettings({ fridgeReminderDays })}
        />
      </List>

      <SectionLabel>Backup</SectionLabel>
      <List>
        <ListRow
          icon={Download}
          title="Eksporter alle data"
          subtitle={lastBackup ? `Sist ${longDate(new Date(lastBackup)).toLowerCase()}` : 'Aldri tatt backup'}
          onClick={onExport}
        />
        <ListRow icon={Upload} title="Gjenopprett fra backup" subtitle="Velg en .json-fil" onClick={() => fileRef.current?.click()} />
        <ListRow
          icon={ShieldCheck}
          tone={persisted ? 'ok' : 'warn'}
          title={persisted ? 'Beskyttet lagring' : 'Beskytt dataene'}
          subtitle={persisted ? 'Telefonen rydder ikke bort dataene' : 'Be telefonen om å ikke slette ved lite plass'}
          onClick={persisted ? undefined : onPersist}
        />
      </List>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onPick} />
      <p className="px-1 text-[0.875rem] text-ink-2">
        Alt lagres bare på denne telefonen{counts ? ` (${counts.feedings} matinger, ${counts.bakes} bakster)` : ''}. Ta backup av og til og
        lagre filen i Filer eller iCloud Drive.
      </p>

      <SectionLabel>Mer</SectionLabel>
      <List>
        <ListRow icon={CircleHelp} title="Hjelp og feilsøking" subtitle="Bulkheving, poke test, ordliste" to="/hjelp" />
        {platform !== 'installert' && (
          <ListRow icon={Smartphone} title="Legg på Hjem-skjermen" subtitle="Så virker den som en vanlig app" onClick={() => setSheet('install')} />
        )}
        <ListRow icon={Share2} title="Del Levain med andre" subtitle="QR-kode eller lenke" onClick={() => setSheet('share')} />
      </List>

      <InstallSheet open={sheet === 'install'} onClose={() => setSheet(null)} />
      <ShareSheet open={sheet === 'share'} onClose={() => setSheet(null)} />

      <p className="pt-6 text-center text-[0.8125rem] text-ink-3">
        Levain {__APP_VERSION__} · laget for {s.name}
      </p>

      <Sheet open={!!pending} onClose={() => setPending(null)} title="Erstatte alle data?">
        <p className="text-[1rem] text-ink-2">
          Alt som ligger i appen nå, blir byttet ut med innholdet i «{pending?.name}». Dette kan ikke angres.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button block onClick={confirmImport}>
            Gjenopprett
          </Button>
          <Button block variant="secondary" onClick={() => setPending(null)}>
            Avbryt
          </Button>
        </div>
      </Sheet>
      {toast}
    </Screen>
  );
}
