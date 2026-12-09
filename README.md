# Levain 🍞

En surdeigsapp for Liesbeth. Surdeigen, oppskriftene og bakedagen er samlet i én app som installeres på iPhone fra Safari. Den virker uten nett og uten innlogging, og alt lagres på telefonen.

<p>
  <img src="screenshots/i-dag-bake-light.png" width="200" alt="I dag">
  <img src="screenshots/bakemodus-strekk-light.png" width="200" alt="Bakemodus">
  <img src="screenshots/dagbok-side-dark.png" width="200" alt="Dagbok">
</p>

## Hva den gjør

- **Surdeig**
  - Logg matinger med «Matet nå».
  - Logg hevingen med bilder.
  - Appen anslår når surdeigen er på topp, og anslaget lærer av loggen din.
  - Kjøleskapsmodus med påminnelse om mating.
- **Oppskrifter**
  - Bakerprosent med både oppgitt og reell hydrering.
  - Skalering etter antall og vekt.
  - Egne oppskrifter, pluss 8 grunnoppskrifter med landbrød, rugbrød, pizza og oppskrifter for surdeigsrester.
- **DDT:** regner ut hvor varmt vannet skal være for å treffe ønsket deigtemperatur.
- **Bakeplanlegger**
  - Velg når brødet skal være ferdig, så regner appen baklengs.
  - Planen unngår steg om natten ved å strekke eller korte ned den kalde hevingen.
  - Planen kan legges i Kalender-appen.
- **Bakemodus**
  - Store knapper, teller for strekk og brett og flere timere med lyd.
  - Skjermen holdes våken.
  - Stekeguide med timer for når lokket skal av.
- **Dagbok**
  - Hver ferdige bake får automatisk en egen side.
  - Bilder av skorpe og krumme, stjerner og notater.
  - To baker kan sammenlignes side om side.
- **Hjelp:** når bulken er ferdig, poke test, feilsøking og ordliste.

## Varsler på iPhone – ærlig talt

Appen kan **ikke** varsle pålitelig når den er lukket. iOS stopper web-apper i bakgrunnen, og web-push krever en server, som appen ikke har. Det gjør appen i stedet:

1. **Kalender:** Trykk «Legg i kalenderen» på en bakeplan eller i kjøleskapsmodus. Hvert steg blir en kalenderhendelse med alarm, og den varsler alltid.
2. **I bakemodus** går timerne med lyd og vibrasjon så lenge appen er åpen. Skjermen holdes våken. Det krever iOS 18.4 eller nyere når appen er lagt på Hjem-skjermen.

## Legg appen på Hjem-skjermen

Appen viser selv hvordan det gjøres, både første gang den åpnes og som et kort på I dag. Stegene tilpasses iPhone (Safari eller annen nettleser), Android og PC. På Android holder det ofte å trykke «Installer Levain». På PC vises en QR-kode du kan skanne med telefonen.

**Viktig på iPhone:** Legg appen på Hjem-skjermen *før* du begynner å bruke den. Appen på Hjem-skjermen har egen lagring, så det du har lagt inn i Safari følger ikke med.

**Del med andre:** Gå til Profil → «Del Levain med andre». Der får du en QR-kode som andre kan skanne med kameraet, og knapper for å dele eller kopiere lenken. Alle får sin egen tomme app, og ingen data deles.

### Manuelt på iPhone

1. Åpne adressen til appen i **Safari**. Det må være Safari.
2. Trykk **Del-knappen** (firkanten med pil opp).
3. Velg **«Legg til på Hjem-skjerm»** og trykk **Legg til**.
4. Åpne Levain fra Hjem-skjermen. Den starter i fullskjerm og virker uten nett.

Ta sikkerhetskopi av og til under **Profil → Backup** (personikonet øverst på I dag). Filen kan lagres i Filer eller iCloud Drive. Data i nettleseren kan forsvinne hvis appen slettes eller telefonen blir full.

## Publiser gratis

Appen er bare statiske filer, så den kan ligge gratis hos Vercel eller Netlify.

**Vercel**

1. Logg inn på [vercel.com](https://vercel.com) med GitHub.
2. Velg **Add New → Project** og velg dette repoet.
3. Vercel finner Vite selv: build `npm run build`, output `dist`.
4. Trykk **Deploy**. Du får en adresse som `levain-xxx.vercel.app`.

**Netlify**

1. Logg inn på [netlify.com](https://netlify.com) med GitHub.
2. Velg **Add new site → Import an existing project** og velg repoet.
3. Build command `npm run build`, publish directory `dist`.
4. Trykk **Deploy**.

`vercel.json` og `public/_redirects` sørger for at lenker som `/bake/ny` virker ved omlasting. Nye versjoner publiseres automatisk når du pusher. Appen viser «Ny versjon» når den er klar.

## Kjør lokalt

```bash
npm install
npm run dev        # utviklingsserver – åpne adressen som vises (også fra mobilen på samme wifi)
npm test           # enhetstester (kalkulatorer, tidsplan, surdeigsmodell, backup)
npm run build      # produksjonsbygg i dist/
npm run preview    # server produksjonsbygget på port 4173
npm run icons      # lag appikon og iOS-splashskjermer på nytt
```

## Teknologi

React, TypeScript, Vite og Tailwind. Dataene ligger i IndexedDB via Dexie. PWA-delen lages med vite-plugin-pwa.

| Mappe | Innhold |
|---|---|
| `src/calc` | Bakerprosent, DDT og hevetider. Rene funksjoner med tester. |
| `src/domain` | Surdeigsmodell, tidsplan, kalender (.ics) og dagbok-tall. Med tester. |
| `src/db` | Datamodell, database og lagring |
| `src/config` | Grunnoppskrifter og hjelpetekster |
| `src/features` | Skjermene, én mappe per fane |
| `src/ui` | Designsystem: kort, knapper, ark og fanelinje |
| `src/export` | Sikkerhetskopi (eksport og import av JSON) |
| `scripts/` | Ikoner, splashskjermer og skjermbilder i 390 px |

### Om beregningene

- **DDT:** Vanntemperatur = DDT × 4 − mel − rom − levain − friksjon (× 3 uten levain).
  - En vanlig feil er å gange med 3 selv om man har levain. Da blir vannet rundt 7 °C for kaldt.
  - Friksjon er ca. 2 °C ved elting for hånd og ca. 12 °C med kjøkkenmaskin.
- **Hevetider:** Tidene halveres omtrent for hver 6 °C varmere.
  - Appen justerer tiden til surdeigens topp etter det du faktisk logger.
