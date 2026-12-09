# Levain 🍞

Surdeigsapp for Liesbeth: surdeigen, oppskrifter og bakedagen i én installerbar web-app (PWA) som virker uten nett.

> Fullstendig README med publisering og installasjon på iPhone kommer i siste fase.

## Kjør lokalt

```bash
npm install
npm run dev        # utviklingsserver – åpne adressen som vises (også fra mobilen på samme wifi)
npm test           # enhetstester
npm run build      # produksjonsbygg i dist/
npm run preview    # server produksjonsbygget på port 4173
```

## Teknologi

React + TypeScript + Vite + Tailwind, data i IndexedDB (Dexie), PWA via vite-plugin-pwa.

| Mappe | Innhold |
|---|---|
| `src/domain` | Ren logikk (kalkulatorer, tidsplan) – fullt enhetstestet |
| `src/data` | Database, datamodell, backup (eksport/import) |
| `src/features` | Skjermene |
| `src/ui` | Designsystem: kort, knapper, ikoner, fanelinje |
| `scripts/make-icons.mjs` | Lager appikon og iOS-splashskjermer (`npm run icons`) |
| `scripts/screenshots.mjs` | Skjermbilder i 390 px bredde, lys og mørk (`node scripts/screenshots.mjs`) |
