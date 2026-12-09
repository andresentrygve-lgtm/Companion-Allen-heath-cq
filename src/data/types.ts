// Datamodell for Levain. Alle vekter i gram, temperaturer i °C, tider som epoch-millisekunder.

export type ID = string;

export type StarterLocation = 'benk' | 'kjoleskap';

export interface Starter {
  id: ID;
  name: string;
  flour: string; // f.eks. «Hvete», «Rug», «50/50»
  hydration: number; // % (100 = like deler mel og vann)
  location: StarterLocation;
  createdAt: number;
  /** Personlig korreksjonsfaktor for estimert topp, lært fra logger (1 = modellen treffer). */
  peakFactor?: number;
}

export interface Feeding {
  id: ID;
  starterId: ID;
  at: number;
  /** Forhold som tekst, f.eks. «1:2:2» (surdeig:mel:vann). */
  ratio: string;
  starterGrams: number;
  flourGrams: number;
  waterGrams: number;
  flour: string;
  roomTemp: number;
  /** Starthøyde markert (mm eller vilkårlig enhet) – brukes for hevingsprosent. */
  startLevel?: number;
  /** Når hun observerte toppen. */
  peakAt?: number;
  note?: string;
}

export interface RiseLog {
  id: ID;
  feedingId: ID;
  at: number;
  risePercent: number;
  photoId?: ID;
}

export interface FlourPart {
  type: string;
  percent: number; // andel av totalt mel, summerer til 100
}

export interface Extra {
  name: string;
  percent: number; // bakerprosent av totalt mel
}

export type RecipeCategory = 'brod' | 'grovt' | 'rug' | 'focaccia' | 'pizza' | 'sott' | 'rester';

export interface StepTemplate {
  kind:
    | 'mate'
    | 'autolyse'
    | 'elte'
    | 'strekk'
    | 'bulk'
    | 'forme'
    | 'benkehvile'
    | 'kald'
    | 'heving'
    | 'forvarme'
    | 'steke'
    | 'avkjole'
    | 'annet';
  label: string;
  /** Varighet i minutter ved 24 °C. Justeres etter temperatur der det er relevant. */
  minutes: number;
  tempSensitive?: boolean;
  /** For strekk og brett. */
  rounds?: number;
  intervalMinutes?: number;
}

export interface BakeProfile {
  ovenTemp: number;
  lidMinutes?: number;
  openMinutes: number;
  openTemp?: number;
  coreTemp: number;
  note?: string;
}

export interface Recipe {
  id: ID;
  name: string;
  category: RecipeCategory;
  isPreset: boolean;
  description?: string;
  flours: FlourPart[];
  hydration: number; // oppgitt hydrering %
  salt: number; // %
  levain: number; // % av totalt mel i hoveddeigen
  levainHydration: number; // %
  extras: Extra[];
  pieces: number;
  pieceWeight: number;
  steps: StepTemplate[];
  bake: BakeProfile;
  createdAt: number;
  updatedAt: number;
}

export type BakeStatus = 'planlagt' | 'aktiv' | 'ferdig' | 'avbrutt';

export interface BakeStep extends StepTemplate {
  plannedStart: number;
  plannedEnd: number;
  startedAt?: number;
  doneAt?: number;
  roundsDone?: number;
}

export interface Bake {
  id: ID;
  recipeId?: ID;
  /** Frosset kopi av oppskriften slik den var da baken ble planlagt. */
  recipe: Recipe;
  pieces: number;
  pieceWeight: number;
  readyAt: number;
  roomTemp: number;
  doughTemp?: number;
  waterTemp?: number;
  steps: BakeStep[];
  status: BakeStatus;
  createdAt: number;
}

export interface JournalEntry {
  id: ID; // = bakeId
  bakeId: ID;
  rating?: number; // 1–5
  notes?: string;
  crustPhotoId?: ID;
  crumbPhotoId?: ID;
  updatedAt: number;
}

export interface Photo {
  id: ID;
  /** Bildedata som ArrayBuffer (mer robust i Safari sin IndexedDB enn Blob). */
  data: ArrayBuffer;
  type: string;
  createdAt: number;
}

export interface Settings {
  id: 'app';
  name: string; // navn i hilsenen
  roomTemp: number;
  flourTemp?: number;
  friction: number;
  fridgeReminderDays: number;
  lastBackupAt?: number;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  name: 'Liesbeth',
  roomTemp: 22,
  friction: 24,
  fridgeReminderDays: 7,
};
