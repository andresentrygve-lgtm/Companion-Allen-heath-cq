import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button, Sheet, spring } from '@/ui';
import { getKv, setKv } from '@/db/repo';
import { changesSince } from '@/config/changelog';

const MIN = 60_000;

/**
 * Varsel om ny versjon. Oppdateringen skjer aldri av seg selv midt i en bake:
 * hun får et kort og velger «Oppdater» eller «Senere».
 * Sjekker når appen åpnes eller hentes frem igjen (iPhone setter web-apper på pause i bakgrunnen),
 * og hvert 30. minutt mens den er åpen.
 */
export function UpdatePrompt() {
  const lastCheck = useRef(0);
  const [later, setLater] = useState(false);
  const [updating, setUpdating] = useState(false);
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => {
        if (!navigator.onLine || Date.now() - lastCheck.current < 5 * MIN) return;
        lastCheck.current = Date.now();
        reg.update().catch(() => undefined);
      };
      setInterval(check, 30 * MIN);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          check();
          setLater(false); // vis kortet igjen neste gang appen åpnes
        }
      });
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 3000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  const showUpdate = needRefresh && !later;

  return (
    <>
      <AnimatePresence>
        {showUpdate && (
          <motion.div
            role="alertdialog"
            aria-labelledby="update-title"
            initial={{ y: -120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -120, opacity: 0 }}
            transition={spring}
            className="glass fixed inset-x-4 top-[max(env(safe-area-inset-top),0.75rem)] z-[65] mx-auto max-w-md rounded-[24px] p-4 shadow-xl"
            style={{ background: 'var(--surface-strong)' }}
          >
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent">
                <RefreshCw className={updating ? 'size-5 animate-spin' : 'size-5'} />
              </span>
              <div className="min-w-0">
                <div id="update-title" className="text-[1.0625rem] font-semibold">
                  Ny versjon er klar
                </div>
                <p className="text-[0.9375rem] text-ink-2">Tar bare noen sekunder. Alt du har lagret blir værende.</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setLater(true)}>
                Senere
              </Button>
              <Button
                className="flex-1"
                disabled={updating}
                onClick={() => {
                  setUpdating(true);
                  void updateServiceWorker(true);
                  // Reserve: last på nytt selv om den nye versjonen ikke tar over siden av seg selv.
                  setTimeout(() => location.reload(), 4000);
                }}
              >
                {updating ? 'Oppdaterer …' : 'Oppdater'}
              </Button>
            </div>
          </motion.div>
        )}
        {offlineReady && !showUpdate && (
          <motion.button
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0 }}
            transition={spring}
            onClick={() => setOfflineReady(false)}
            className="glass fixed inset-x-4 top-[max(env(safe-area-inset-top),0.75rem)] z-50 mx-auto flex min-h-tap max-w-md items-center justify-center gap-2 rounded-full px-5 text-[0.9375rem] font-semibold"
            style={{ background: 'var(--surface-strong)' }}
          >
            ✓ Appen fungerer nå uten nett
          </motion.button>
        )}
      </AnimatePresence>
      <WhatsNew />
    </>
  );
}

/** Etter en oppdatering: vis én gang hva som er nytt. Første oppstart får ingen slik melding. */
function WhatsNew() {
  const [changes, setChanges] = useState<ReturnType<typeof changesSince>>([]);
  useEffect(() => {
    (async () => {
      const seen = await getKv<string>('lastSeenVersion');
      if (seen && seen !== __APP_VERSION__) setChanges(changesSince(seen, __APP_VERSION__));
      if (seen !== __APP_VERSION__) await setKv('lastSeenVersion', __APP_VERSION__);
    })().catch(console.error);
  }, []);
  const close = () => setChanges([]);
  return (
    <Sheet open={changes.length > 0} onClose={close} title={`Nytt i Levain ${__APP_VERSION__}`}>
      <ul className="flex flex-col gap-3">
        {changes.flatMap((c) => c.items).map((item) => (
          <li key={item} className="flex gap-3 text-[1.0625rem]">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-accent" />
            {item}
          </li>
        ))}
      </ul>
      <Button className="mt-6" block onClick={close}>
        Fint!
      </Button>
    </Sheet>
  );
}
