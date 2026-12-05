# Allen & Heath CQ (utvidet) – Companion-modul

Utvidet versjon av den offisielle Bitfocus Companion-modulen
[`companion-module-allenheath-cq`](https://github.com/bitfocus/companion-module-allenheath-cq) (MIT),
laget for CQ-20B (firmware V1.2.2): status og variabler, navn, fades, dukking, flere mutes, scenenavigering og presets.

**Installer:** last ned `allenheath-cq-utvidet-<versjon>.tgz` og importer den i Companion
(**Modules → Import module package**). Se `LESMEG-OPPSETT.md` og `companion/HELP.md`.

Utvikling:

- `yarn install`: installer avhengigheter
- `npm test`: automatiske tester (ingen mikser nødvendig)
- `yarn build`: lag installerbar pakke
- `npm run e2e`: bygg og kjør pakken i en simulert Companion mot en simulert CQ
- `node tools/lytt.js <IP>`: logg alt en ekte CQ sender
- `node tools/fake-cq.js`: simulert CQ på port 51325
