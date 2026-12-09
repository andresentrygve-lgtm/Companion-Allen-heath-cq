/**
 * Hva som er nytt i hver versjon, nyeste først. Vises én gang etter at appen er oppdatert.
 * Husk å øke «version» i package.json samtidig.
 */
export const CHANGELOG: { version: string; items: string[] }[] = [
  {
    version: '0.2.0',
    items: [
      'Guide som viser hvordan du legger appen på Hjem-skjermen.',
      'Del Levain med andre med QR-kode eller lenke (Profil).',
      'Du får beskjed når en ny versjon er klar, og ser hva som er nytt.',
    ],
  },
  {
    version: '0.1.0',
    items: ['Første versjon: surdeig, oppskrifter, bakeplanlegger, bakemodus, dagbok og hjelp.'],
  },
];

/** Sammenligner versjoner som «1.2.10». Negativt tall hvis a er eldre enn b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** Endringer nyere enn «since», opp til og med «current». */
export function changesSince(since: string, current: string) {
  return CHANGELOG.filter((c) => compareVersions(c.version, since) > 0 && compareVersions(c.version, current) <= 0);
}
