import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { spring } from '@/ui';

/**
 * Ny versjon lastes aldri inn midt i en bake: hun får et banner og oppdaterer når det passer.
 * Sjekker etter oppdatering hver time.
 */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (reg) setInterval(() => reg.update().catch(() => undefined), 60 * 60 * 1000);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 3000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  return (
    <AnimatePresence>
      {(offlineReady || needRefresh) && (
        <motion.button
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -80, opacity: 0 }}
          transition={spring}
          onClick={() => (needRefresh ? updateServiceWorker(true) : setOfflineReady(false))}
          className="glass fixed inset-x-4 top-[max(env(safe-area-inset-top),0.75rem)] z-50 mx-auto flex min-h-tap max-w-md items-center justify-center gap-2 rounded-full px-5 text-[0.9375rem] font-semibold"
          style={{ background: 'var(--surface-strong)' }}
        >
          {needRefresh ? (
            <>
              <RefreshCw className="size-5 text-accent" /> Ny versjon – trykk for å oppdatere
            </>
          ) : (
            '✓ Appen fungerer nå uten nett'
          )}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
