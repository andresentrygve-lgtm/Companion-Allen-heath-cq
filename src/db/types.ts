/**
 * Datamodell for Levain.
 *
 * Alle tabeller arver `Base` (samme mønster som Elektro): ID-er er UUID-er, sletting er «myk»
 * (deletedAt), og all skriving går via repo-laget (src/db/repo.ts).
 *
 * Enheter: vekt i gram, temperatur i °C, prosent som tall (75 = 75 %).
 * Hendelsestider (at, readyAt, plannedStart …) er epoch-millisekunder – enkle å regne med.
 */

/** ISO-tidsstempel, f.eks. '2026-12-09T14:05:00.000Z'. */
export type Timestamp = string;
/** Epoch-millisekunder. */
export type Ms = number;

export interface Base {
  id: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  deletedAt?: Timestamp;
  /** Øker ved hver endring – grunnlag for konfliktløsning ved en eventuell synk senere. */
  rev: number;
}

/* ───────── Surdeig ───────── */

export type StarterLocation = 'benk' | 'kjoleskap';

export interface Starter extends Base {
  name: string;
  flour: string;
  /** Hydrering i % (100 = like deler mel og vann). */
  hydration: number;
  location: StarterLocation;
  /** Når den sist ble flyttet (til kjøleskap eller benk). */
  locationSince: Ms;
  /** Personlig korreksjon for estimert topp, lært fra loggene (1 = modellen treffer). */
  peakFactor?: number;
}

/** Forhold surdeig : mel : vann, f.eks. [1, 2, 2]. */
export type Ratio = [number, number, number];

export interface Feeding extends Base {
  starterId: string;
  at: Ms;
  ratio: Ratio;
  starterGrams: number;
  flourGrams: number;
  waterGrams: number;
  flour: string;
  roomTemp: number;
  /** Når hun observerte toppen (brukes til læring). */
  peakAt?: Ms;
  /** Høyeste heving i %. */
  peakRise?: number;
  note?: string;
}

export interface RiseLog extends Base {
  feedingId: string;
  at: Ms;
  /** Heving i % over startnivå (100 = doblet). */
  risePercent: number;
  photoId?: string;
}

/* ───────── Oppskrifter ───────── */

export interface FlourPart {
  type: string;
  /** Andel av totalt mel i %. Summerer til 100. */
  percent: number;
}

export interface Extra {
  name: string;
  /** Bakerprosent av melet i hoveddeigen. */
  percent: number;
  /** Andel vann (melk ≈ 0,87, egg ≈ 0,75, smør ≈ 0,16) – regnes inn i reell hydrering. */
  water?: number;
}

export type RecipeCategory = 'brod' | 'grovt' | 'rug' | 'focaccia' | 'pizza' | 'sott' | 'rester';

export type StepKind =
  | 'mate'
  | 'autolyse'
  | 'elte'
  | 'strekk'
  | 'bulk'
  | 'forme'
  | 'benkehvile'
  | 'kald'
  | 'etterheving'
  | 'forvarme'
  | 'steke'
  | 'avkjole';

export interface StepTemplate {
  kind: StepKind;
  label: string;
  /** Varighet i minutter ved 24 °C (temperaturfølsomme steg justeres). */
  minutes: number;
  /** For strekk og brett: antall runder og minutter mellom hver. */
  rounds?: number;
  intervalMinutes?: number;
  /** Skjer samtidig med slutten av neste steg (f.eks. forvarme ovnen mens deigen står kaldt). */
  parallel?: boolean;
  /** Kald heving kan strekkes/krympes innenfor dette (minutter) for å unngå nattsteg. */
  flexMin?: number;
  flexMax?: number;
  hint?: string;
}

export interface BakeProfile {
  ovenTemp: number;
  /** Med lokk på jerngryte (0 = uten gryte). */
  lidMinutes: number;
  openMinutes: number;
  openTemp?: number;
  coreTemp: number;
  note?: string;
}

export interface Recipe extends Base {
  name: string;
  category: RecipeCategory;
  isPreset: boolean;
  description?: string;
  flours: FlourPart[];
  /** Oppgitt hydrering: vann i hoveddeigen / mel i hoveddeigen. */
  hydration: number;
  salt: number;
  /** Levain i % av melet i hoveddeigen. */
  levain: number;
  levainHydration: number;
  /** Forhold når levainen bygges (surdeig : mel : vann). */
  levainRatio: Ratio;
  /** > 1 for berikede deiger (smør, sukker, egg) som hever saktere. */
  fermentFactor?: number;
  extras: Extra[];
  pieces: number;
  pieceWeight: number;
  steps: StepTemplate[];
  bake: BakeProfile;
}

/* ───────── Bake ───────── */

export type BakeStatus = 'planlagt' | 'aktiv' | 'ferdig' | 'avbrutt';

export interface BakeStep extends StepTemplate {
  plannedStart: Ms;
  plannedEnd: Ms;
  startedAt?: Ms;
  doneAt?: Ms;
  roundsDone?: number;
}

export interface Bake extends Base {
  recipeId?: string;
  /** Frosset kopi av oppskriften slik den var da baken ble planlagt. */
  recipe: Omit<Recipe, keyof Base>;
  pieces: number;
  pieceWeight: number;
  readyAt: Ms;
  roomTemp: number;
  fridgeTemp: number;
  doughTemp?: number;
  waterTemp?: number;
  steps: BakeStep[];
  status: BakeStatus;
  startedAt?: Ms;
  finishedAt?: Ms;
}

/* ───────── Dagbok ───────── */

export interface JournalEntry extends Base {
  bakeId: string;
  rating?: number;
  notes?: string;
  crustPhotoId?: string;
  crumbPhotoId?: string;
}

/* ───────── Bilder ───────── */

export interface Photo extends Base {
  /** Bildedata som ArrayBuffer (mer robust i Safari sin IndexedDB enn Blob). */
  data: ArrayBuffer;
  type: string;
}

/* ───────── Innstillinger og nøkkel/verdi ───────── */

export type ThemeChoice = 'system' | 'light' | 'dark';

export interface Settings {
  theme: ThemeChoice;
  name: string;
  roomTemp: number;
  fridgeTemp: number;
  flourTemp?: number;
  /** Friksjonsfaktor i DDT (°C). Ca. 2 for hånd, ca. 12 for kjøkkenmaskin. */
  friction: number;
  desiredDoughTemp: number;
  fridgeReminderDays: number;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  name: 'Liesbeth',
  roomTemp: 22,
  fridgeTemp: 4,
  friction: 2,
  desiredDoughTemp: 25,
  fridgeReminderDays: 7,
};

export interface KvRow {
  key: 'settings' | 'onboarded' | 'lastBackup' | 'lastSeenVersion' | 'timers' | 'seeded' | 'installHintHidden';
  value: unknown;
}
