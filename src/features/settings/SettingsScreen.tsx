import { useEffect, useRef, useState } from 'react';
import { Button, Card, Row, Screen, SectionLabel, Toast } from '../../ui/components';
import { IconDownload, IconUpload } from '../../ui/icons';
import { useSettings } from '../../hooks/useSettings';
import { requestPersistence, saveSettings } from '../../data/db';
import { backupFileName, exportAll, importAll, parseBackup, shareOrDownload, BackupError } from '../../data/backup';

export function SettingsScreen() {
  const settings = useSettings();
  const [toast, setToast] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pendingImport, setPendingImport] = useState<{ text: string; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function onExport() {
    const file = await exportAll();
    const res = await shareOrDownload(JSON.stringify(file), backupFileName());
    if (res !== 'cancelled') {
      await saveSettings({ lastBackupAt: Date.now() });
      flash('Backup lagret');
    }
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setPendingImport({ text: await f.text(), name: f.name });
  }

  async function confirmImport() {
    if (!pendingImport) return;
    try {
      const parsed = parseBackup(pendingImport.text);
      await importAll(parsed);
      flash('Data gjenopprettet');
    } catch (err) {
      flash(err instanceof BackupError ? err.message : 'Kunne ikke lese filen.');
    } finally {
      setPendingImport(null);
    }
  }

  async function onPersist() {
    const ok = await requestPersistence();
    setPersisted(ok);
    flash(ok ? 'Data er beskyttet' : 'Nettleseren sa nei – ta jevnlig backup');
  }

  const lastBackup = settings.lastBackupAt
    ? new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' }).format(settings.lastBackupAt)
    : 'Aldri';

  return (
    <Screen title="Innstillinger" back="/">
      <SectionLabel>Deg</SectionLabel>
      <Card>
        <label className="block">
          <span className="text-[0.9375rem] text-muted">Navn i hilsenen</span>
          <input
            className="mt-1 block min-h-12 w-full rounded-xl bg-surface-2 px-4 text-[1.0625rem] outline-none focus:ring-2 focus:ring-accent"
            defaultValue={settings.name}
            key={settings.name}
            onBlur={(e) => saveSettings({ name: e.target.value.trim() || 'Liesbeth' })}
            autoComplete="given-name"
          />
        </label>
      </Card>

      <SectionLabel>Backup</SectionLabel>
      <Card className="py-2">
        <Row
          icon={<IconDownload size={22} />}
          title="Eksporter alle data"
          detail={`Sist: ${lastBackup}`}
          onClick={onExport}
        />
        <div className="ml-14 border-t border-line" />
        <Row
          icon={<IconUpload size={22} />}
          title="Gjenopprett fra backup"
          detail="Velg en .json-fil"
          onClick={() => fileRef.current?.click()}
        />
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onPickFile} />
      </Card>
      <p className="px-1 text-[0.875rem] text-muted">
        Alt lagres bare på denne telefonen. Ta backup av og til og lagre filen i Filer eller iCloud Drive.
      </p>

      <SectionLabel>Lagring</SectionLabel>
      <Card className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[1.0625rem] font-medium">{persisted ? 'Beskyttet lagring' : 'Vanlig lagring'}</p>
          <p className="text-[0.9375rem] text-muted">
            {persisted ? 'Telefonen sletter ikke dataene ved plassmangel.' : 'Be om at data ikke ryddes bort.'}
          </p>
        </div>
        {!persisted && (
          <Button variant="secondary" onClick={onPersist}>
            Beskytt
          </Button>
        )}
      </Card>

      <p className="pt-6 text-center text-[0.8125rem] text-muted">Levain {__APP_VERSION__} · laget for {settings.name}</p>

      {pendingImport && (
        <div className="fade-in fixed inset-0 z-50 flex items-end bg-black/30" onClick={() => setPendingImport(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-title"
            className="sheet-in w-full rounded-t-[1.75rem] bg-surface p-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="import-title" className="text-[1.375rem] font-semibold">
              Erstatte alle data?
            </h2>
            <p className="mt-2 text-[1rem] text-muted">
              Alt som ligger i appen nå blir byttet ut med innholdet i «{pendingImport.name}». Dette kan ikke angres.
            </p>
            <div className="mt-6 space-y-3">
              <Button block size="lg" onClick={confirmImport}>
                Gjenopprett
              </Button>
              <Button block size="lg" variant="secondary" onClick={() => setPendingImport(null)}>
                Avbryt
              </Button>
            </div>
          </div>
        </div>
      )}
      <Toast message={toast} />
    </Screen>
  );
}
