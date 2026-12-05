# Allen & Heath CQ (utvidet)

Utvidet styring av Allen & Heath CQ-12T / CQ-18T / CQ-20B over nettverk (MIDI over TCP, port 51325).
Bygget på den offisielle modulen, med samme action-ID-er, pluss status, navn, fades, dukking og presets.

## Kom i gang

1. Gi mikseren en fast IP-adresse (på mikseren: **Settings → Network**).
2. Legg til tilkoblingen «Allen & Heath CQ (utvidet)» og skriv inn IP-adressen.
3. **Viktig:** CQ tillater bare **én** MIDI-tilkobling om gangen. Slå av A&H MIDI Control og eventuelle
   andre Companion-tilkoblinger til samme mikser (også den innebygde CQ-modulen).
4. Når statusen er grønn, henter modulen alle nivåer, mutes og pan (ca. 8 sekunder).
   CQ-MixPad på nettbrett/telefon bruker normalt ikke MIDI-tilkoblingen og kan brukes samtidig.

## Konfigurasjon

| Felt | Forklaring |
|---|---|
| IP-adresse / Port | Mikserens IP. Porten er 51325 og skal normalt ikke endres. |
| Koble til automatisk på nytt | Prøver igjen hvis forbindelsen faller. |
| Pause mellom tilkoblingsforsøk | Sekunder mellom hvert forsøk (standard 5). |
| Pause mellom statusforespørsler | ms mellom hver forespørsel ved tilkobling (standard 20). Øk hvis mikseren virker treg rett etter tilkobling. |
| Tid mellom steg i fades | ms mellom hvert steg i en fade (standard 50). |
| Logg alle MIDI-meldinger | Skriver alt inn og ut i loggen (nivå *debug*). Til feilsøking. |
| Navn på kanaler/utganger/FX/DCA/mute-grupper | Brukes i nedtrekkslister, variabler og presets. |
| Antall scenenavn-felter / Scene 1–100 | Navn på scenene dere bruker. |

Endring av navn gir ikke ny tilkobling, bare endring av IP/port o.l.

## Actions

### Fra den opprinnelige modulen (uendret ID)

| Action | Hva den gjør |
|---|---|
| **Mute** | Mute / Unmute / Toggle én kanal, utgang, FX, DCA eller mute-gruppe. Toggle virker også for DCA og mute-grupper (se *Kjente begrensninger*). |
| **Pan/Balance [absolute]** | Sett pan til en fast verdi (L100 % … CTR … R100 %). |
| **Pan/Balance [relative]** | Ett steg til venstre/høyre. |
| **Levels – Inputs and FX to Outputs and FX [absolute]** | Sett nivå fra kanal til Main LR / Out / FX. |
| **Levels – Inputs and FX to Outputs and FX [relative]** | 1 dB opp/ned. |
| **Levels – Outputs, FX unit input and DCAs [absolute]** | Sett master-nivå for utgang / FX-inngang / DCA. |
| **Levels – Outputs, FX unit input and DCAs [relative]** | 1 dB opp/ned. |
| **Scene Change** | Hent scene 1–100. |
| **Soft Key** | Trykk/slipp Soft Key 1–3. |

### Nye

| Action | Hva den gjør |
|---|---|
| **Nivå: sett / fade til dB** | Fader fra nåværende nivå til mål-dB over 0–30 s (0 = med en gang). Mål kan være f.eks. `-10`, `+3,5`, `-inf` eller en variabel. En ny fade eller en manuell endring (på mikseren eller fra Companion) på samme nivå avbryter fadingen. |
| **Nivå: stopp fade** | Stopper en fade der den er. |
| **Nivå: opp/ned i steg** | 1, 2, 3, 6 eller 10 dB om gangen (bruker mikserens egne 1 dB-steg). |
| **Nivå: lagre i minne** | Husker nåværende nivå (ett minne per kanal/send/utgang). |
| **Nivå: gjenopprett fra minne** | Setter tilbake lagret nivå, med eller uten fade. |
| **Nivå: dukk (toggle)** | Første trykk senker til valgt nivå (standard -20 dB), neste trykk går tilbake til nivået før. |
| **Mute: flere samtidig** | Mute / unmute / toggle flere kanaler (også DCA og mute-grupper). Toggle virker som en gruppe: er noen åpne, mutes alle, ellers åpnes alle. |
| **Pan: sett prosent** | Pan fritt fra -100 (venstre) til 100 (høyre). |
| **Scene: neste / forrige** | Neste eller forrige scene i forhold til sist hentede. Kan begrenses til et område og til scener som har navn. |
| **Scene: hent (velg fra liste med navn)** | Som *Scene Change*, men med scenenavnene i listen. |

«Hva»-valget i nivå-actions: velg **Kanal → Main LR / Out / FX** for sends, eller **Utgang / FX-inngang / DCA**
for master-nivåer. Out1 betyr også Out1/2 når utgangene er linket i stereo.

## Feedbacks

| Feedback | Sann når |
|---|---|
| **Mute** | Valgt kanal/utgang/FX/DCA/mute-gruppe er mutet. |
| **Scene active** | Valgt scene er den sist hentede. |
| **Mute: flere kanaler** | Alle (eller minst én) av de valgte er mutet. |
| **Nivå: over/under terskel** | Nivået er over/under valgt dB. |
| **Nivå: fader på -inf** | Nivået står helt nede. |
| **FX-send aktiv** | En kanal sender til valgt FX (over -inf). |
| **Pan: ikke i senter** | Pan er ikke i senter (eller mot venstre/høyre). |
| **Nivå: er dukket** | Nivået er dukket med *Nivå: dukk*. |
| **Nivå: fade pågår** | En fade kjører på nivået. |
| **Nivå: har lagret minne** | Det finnes et lagret nivå. |
| **Tilkobling: ikke tilkoblet / opptatt** | Modulen er ikke tilkoblet, eller en annen app opptar forbindelsen. |

## Variabler

Skriv `$(` i et tekstfelt for å få opp listen. Eksempler (bytt `cq-utvidet` med navnet på tilkoblingen):

| Variabel | Eksempel | Forklaring |
|---|---|---|
| `volume_Ip1_toLR` | `-12.5` | Nivå i dB (én desimal) eller `-inf`. Også `toOut1`–`toOut6`, `toFX1`–`toFX4`, og for ST1, ST2, USB, BT, FX1–FX4. |
| `volume_MainLR`, `volume_Out1`, `volume_FX1`, `volume_DCA1` | `0.0` | Master-nivå for utganger, FX-innganger og DCA. |
| `volume_…_percent` | `0.769` | Nivå som tall 0–1 (fader-posisjon). |
| `pan_Ip1_toLR` | `L30%` / `CTR` / `R100%` | Pan mot LR, `toOut12`, `toOut34`, `toOut56`. |
| `mute_Ip1`, `mute_MainLR`, `mute_DCA1`, `mute_MGRP1` | `true` | Mute-status. |
| `name_Ip1` | `Kick` | Navn fra konfigurasjonen (ellers `Ip1`). |
| `scene_name_3` | `Konsert` | Navn på scene 3 (ellers `Scene 3`). |
| `activeScene` / `activeSceneName` | `3` / `Konsert` | Sist hentede scene. |
| `connection_status` / `connected` | `Tilkoblet` / `true` | Tilkoblingsstatus. |

## Presets

* **Kanaler / FX-retur**: navn + dB til Main LR. Trykk = toggle mute, rød når mutet.
* **Nivå +/-**: 3 dB opp/ned per kanal.
* **Dukk**: senk kanalen til -20 dB og tilbake.
* **Utganger** og **DCA**: navn + dB, mute-toggle, 3 dB opp/ned.
* **Mute-grupper**: toggle med rød markering.
* **Scener**: én knapp per scene som har navn (ellers scene 1–10), grønn når aktiv. Pluss neste/forrige og visning av aktiv scene.
* **Fade**: Main LR fade ut/inn, lagre og gjenopprett nivå.
* **Status**: viser tilkoblingsstatus, oransje/rød ved problemer.

## Kjente begrensninger

Dette er begrensninger i mikseren (firmware V1.2), som modulen omgår så godt det går:

1. **DCA- og mute-gruppe-status:** Mikseren svarer alltid «av» når man spør om mute-status for DCA og
   mute-grupper. Modulen holder derfor **egen status** for disse, oppdatert fra det Companion sender og fra
   meldinger mikseren sender selv. Etter omstart av Companion antas de å være av, til de endres.
   Hvis noen muter en DCA på selve mikseren *og* mikseren ikke sender melding om det, vil knappen vise feil.
2. **Toggle på DCA/mute-grupper:** Mikseren kan ikke toggle disse. Modulen sender eksplisitt på/av basert på egen status.
3. **Aktiv scene:** Mikseren kan ikke fortelle hvilken scene som er aktiv. Modulen husker sist hentede scene.
   Hvis mikseren sender Program Change når scene byttes på selve mikseren, fanger modulen det opp
   (se etter «CQ meldte scenebytte» i loggen). Tomme scener på mikseren kan ikke hentes.
4. **dB-verdier:** Protokollen oppgir dB for hele dB-trinn (f.eks. -12, -11). Verdier mellom disse regnes ut
   ved interpolering og kan avvike noen tideler fra mikserens visning. Mikserens innstilling
   **NRPN Fader Law** må stå slik at hele dB-verdier stemmer (test: sett 0 dB fra Companion og sjekk mikseren).
5. **Ikke tilgjengelig via MIDI:** gain, fantomspenning, EQ, HPF, kompressor, gate og nivåmålere.
6. **Pan til linkede stereo-utganger** krever at «Follow Main LR Pan» er **Off** på mikseren.
7. **Minne og dukk-status** ligger bare i minnet og forsvinner hvis Companion startes på nytt.
8. Bare **én** MIDI-tilkobling om gangen. Lukker mikseren forbindelsen rett etter tilkobling, eller nekter den,
   er en annen app trolig koblet til. Statusen viser da «Opptatt» / «Nektet».
