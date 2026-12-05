# Allen & Heath CQ (utvidet) – Companion-modul

Utvidet versjon av den offisielle Bitfocus Companion-modulen
[`companion-module-allenheath-cq`](https://github.com/bitfocus/companion-module-allenheath-cq) (MIT),
laget for CQ-20B (firmware V1.2.2).

- `yarn install` – installer avhengigheter
- `npm test` – kjør automatiske tester (ingen mikser nødvendig)
- `yarn build` – lag installerbar pakke (`allenheath-cq-utvidet-<versjon>.tgz`)
- `node tools/lytt.js <IP>` – logg alt mikseren sender
- `node tools/fake-cq.js` – simulert mikser på port 51325

Se `companion/HELP.md` og `LESMEG-OPPSETT.md`.
