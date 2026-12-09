import { useEffect, useState } from 'react';

/** Hvor appen kjører – styrer hvilken installasjonsguide som vises. */
export type Platform = 'installert' | 'ios-safari' | 'ios-annen' | 'android' | 'pc';

export function detectPlatform(ua: string, standalone: boolean, maxTouchPoints = 0): Platform {
  if (standalone) return 'installert';
  // iPadOS later som Mac, men har berøringsskjerm.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua) ? 'ios-annen' : 'ios-safari';
  if (/Android/.test(ua)) return 'android';
  return 'pc';
}

function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export const currentPlatform = () => detectPlatform(navigator.userAgent, isStandalone(), navigator.maxTouchPoints);

/* ───────── Android/Chrome: «Installer»-knapp ───────── */

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Kalles tidlig i main.tsx, før nettleseren rekker å sende hendelsen. */
export function captureInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return {
    platform: currentPlatform(),
    canPrompt: !!deferred,
    async prompt(): Promise<boolean> {
      if (!deferred) return false;
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      notify();
      return outcome === 'accepted';
    },
  };
}

/** Adressen som deles: roten av appen, uten sti eller spørring. */
export const appUrl = () => `${location.origin}/`;
