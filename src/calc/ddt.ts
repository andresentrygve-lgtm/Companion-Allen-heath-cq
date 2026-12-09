/**
 * Ønsket deigtemperatur (DDT) – hvor varmt skal vannet være?
 *
 * Standardformelen er: vann = DDT × N − (summen av de andre temperaturene + friksjon),
 * der N er antall temperaturer som inngår, vannet medregnet:
 *   - uten levain:  N = 3  (rom, mel, vann)
 *   - med levain:   N = 4  (rom, mel, levain, vann)
 *
 * NB: «DDT × 3 − (rom + mel + levain + friksjon)» blandes ofte sammen. Med levain gir den
 * altfor kaldt vann (ca. 7 °C i stedet for ca. 32 °C ved vanlige verdier), så her brukes ×4.
 */

export interface DdtInput {
  desired: number;
  room: number;
  flour: number;
  /** Utelates hvis deigen ikke har levain/fordeig. */
  levain?: number;
  /** Friksjonsfaktor i °C: ca. 2 for hånd, ca. 12 for kjøkkenmaskin. */
  friction: number;
}

export function waterTemp(i: DdtInput): number {
  const temps = [i.room, i.flour, ...(i.levain === undefined ? [] : [i.levain])];
  const n = temps.length + 1;
  return i.desired * n - (temps.reduce((a, b) => a + b, 0) + i.friction);
}

export type WaterAdvice = 'is' | 'kaldt' | 'lunkent' | 'varmt' | 'for-varmt';

export function waterAdvice(t: number): WaterAdvice {
  if (t < 4) return 'is';
  if (t < 15) return 'kaldt';
  if (t <= 32) return 'lunkent';
  if (t <= 38) return 'varmt';
  return 'for-varmt';
}

export const WATER_ADVICE_TEXT: Record<WaterAdvice, string> = {
  is: 'Bruk isvann, og avkjøl gjerne melet. Så kaldt vann alene holder ikke.',
  kaldt: 'Kaldt vann fra springen.',
  lunkent: 'Lunkent vann – bruk termometer.',
  varmt: 'Varmt vann. Rør litt før du heller det over levainen.',
  'for-varmt': 'Over 38 °C kan skade surdeigen. Velg heller en varmere plass for hevingen.',
};

export const FRICTION_PRESETS = [
  { value: 'hand', label: 'For hånd', friction: 2 },
  { value: 'maskin', label: 'Kjøkkenmaskin', friction: 12 },
] as const;
