# Oppsett for teknisk team: Companion + Allen & Heath CQ-20B

## 1. Nettverk

* Mikseren og maskinen som kjører Companion må være på **samme nettverk**.
* Gi mikseren en **fast IP-adresse**: på mikseren **Settings → Network**, slå av DHCP og sett f.eks.
  IP `192.168.1.50`, maske `255.255.255.0`. Skriv adressen ned her: `__________________`
* Sjekk at maskinen når mikseren (f.eks. `ping 192.168.1.50` i et terminalvindu).
* Porten er **51325** (TCP). Den skal ikke endres.

## 2. Bare én app kan styre via MIDI om gangen

CQ tillater **bare én** MIDI-tilkobling over nettverk om gangen. Det betyr:

* **Ikke** kjør A&H MIDI Control samtidig med Companion.
* **Ikke** ha to Companion-tilkoblinger til samme mikser, f.eks. både den innebygde
  «Allen & Heath CQ» og «Allen & Heath CQ (utvidet)». Deaktiver den gamle.
* CQ-MixPad (app på nettbrett/telefon) bruker normalt ikke MIDI-tilkoblingen og kan brukes samtidig.
  Test dette én gang hos dere.

Hvis statusen i Companion viser **«Opptatt»** eller **«Nektet»**, er en annen app koblet til.
Lukk den, og Companion kobler til igjen av seg selv innen noen sekunder.

## 3. Installere eller oppdatere modulen

1. Last ned den nyeste `allenheath-cq-utvidet-<versjon>.tgz` fra repoet.
2. Åpne Companion i nettleseren, gå til **Modules** og klikk **Import module package**. Velg `.tgz`-filen.
3. Første gang: **Connections → Add connection**, søk etter «CQ (utvidet)», skriv inn IP-adressen og lagre.
4. Ved oppdatering: importer den nye pakken på samme måte. Hvis tilkoblingen ikke tar den i bruk av seg selv,
   åpne tilkoblingen og velg den nye versjonen i versjonsvalget. Tilkoblingen og knappene beholdes.

Etter tilkobling går det ca. 8 sekunder før alle nivåer og mutes er hentet.

## 4. Navn på kanaler og scener

Under tilkoblingens innstillinger (tannhjulet) kan dere skrive navn på kanaler, utganger, FX, DCA,
mute-grupper og scener. Navnene vises på knappene og i lister. Endringer tas i bruk med en gang.

## 5. Feilsøking

| Symptom | Løsning |
|---|---|
| Rød/oransje status, «Tidsavbrudd» | Feil IP, mikseren er av, eller er på et annet nettverk. |
| «Opptatt» / «Nektet» | En annen app (MIDI Control, annen Companion) er koblet til. Lukk den. |
| DCA-knapp viser feil mute-status | Kjent begrensning i mikseren. Trykk knappen to ganger for å synkronisere. |
| Aktiv scene stemmer ikke | Scene ble byttet på mikseren uten at mikseren meldte fra. Hent scenen fra Companion. |
| Vil se hva mikseren sender | Slå på «Logg alle MIDI-meldinger» i innstillingene og se i Companion-loggen. |

## 6. For den som vedlikeholder koden

* `npm test`: automatiske tester (ingen mikser nødvendig)
* `yarn build`: lager `.tgz`-pakken
* `node tools/companion-sim.js`: starter den bygde pakken i en simulert Companion mot en simulert CQ
* `node tools/lytt.js <IP>`: kobler til en ekte CQ og skriver ut alt den sender (Companion må være frakoblet)
* `node tools/fake-cq.js`: simulert CQ på port 51325, for å prøve Companion uten mikser
