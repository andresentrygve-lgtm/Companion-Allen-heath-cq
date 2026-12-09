import { useEffect, useState } from 'react';

type Sentinel = { release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void };

/**
 * Holder skjermen våken så lenge komponenten er aktiv (Wake Lock API).
 * Virker i Safari fra iOS 16.4, og i app fra Hjem-skjermen fra iOS 18.4.
 * Låsen slippes når appen går i bakgrunnen – den hentes automatisk igjen når hun kommer tilbake.
 */
export function useWakeLock(active = true): 'on' | 'unsupported' | 'off' {
  const [state, setState] = useState<'on' | 'unsupported' | 'off'>('off');
  useEffect(() => {
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock;
    if (!active) return;
    if (!wl) {
      setState('unsupported');
      return;
    }
    let sentinel: Sentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        sentinel = await wl.request('screen');
        if (cancelled) return void sentinel.release();
        setState('on');
        sentinel.addEventListener('release', () => !cancelled && setState('off'));
      } catch {
        setState('off');
      }
    };
    const onVis = () => document.visibilityState === 'visible' && acquire();
    acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      sentinel?.release().catch(() => undefined);
    };
  }, [active]);
  return state;
}
