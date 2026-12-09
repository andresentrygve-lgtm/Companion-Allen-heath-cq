import { useEffect } from 'react';
import { useSettings } from './useSettings';

/** Speiler valgt tema (System / Lys / Mørk) til <html data-theme> og statuslinjefargen. */
export function ThemeSync() {
  const { theme } = useSettings();
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg || '#F4EEE4'));
    };
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* privat modus e.l. – ikke kritisk */
    }
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  return null;
}
