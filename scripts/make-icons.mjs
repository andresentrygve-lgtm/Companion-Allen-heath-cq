// Genererer appikon, favicon og iOS-splashskjermer fra én SVG.
// Kjør: npm run icons
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = new URL('../public/', import.meta.url);

/** Selve motivet: en surdeigsbolle med «øre» fra snittet, på skorpefarget bakgrunn. */
function iconSvg({ size = 1024, pad = 0, rounded = false } = {}) {
  const s = 1024;
  const inner = s - pad * 2;
  const k = inner / s;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C0612F"/>
      <stop offset="1" stop-color="#8A3A1B"/>
    </linearGradient>
    <radialGradient id="loaf" cx="0.42" cy="0.32" r="0.8">
      <stop offset="0" stop-color="#FFF6E8"/>
      <stop offset="0.65" stop-color="#F1DDC2"/>
      <stop offset="1" stop-color="#D9B48C"/>
    </radialGradient>
    <linearGradient id="ear" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#B5562A"/>
      <stop offset="1" stop-color="#7E3316"/>
    </linearGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="22" stdDeviation="26" flood-color="#3A1608" flood-opacity="0.35"/>
    </filter>
  </defs>
  <rect width="${s}" height="${s}" ${rounded ? 'rx="228"' : ''} fill="url(#bg)"/>
  <g transform="translate(${pad} ${pad}) scale(${k})">
    <!-- bolle -->
    <path filter="url(#sh)" fill="url(#loaf)"
      d="M512 268c-190 0-318 128-318 292 0 112 76 190 194 204 40 5 82 7 124 7s84-2 124-7c118-14 194-92 194-204 0-164-128-292-318-292Z"/>
    <!-- snitt / øre: halvmåne som smalner av i begge ender -->
    <path fill="url(#ear)" d="M300 486C392 370 590 346 744 478C604 414 446 418 300 486Z"/>
    <path fill="none" stroke="#FFF8EC" stroke-opacity="0.9" stroke-width="9" stroke-linecap="round"
      d="M330 456C430 380 580 368 690 430"/>
    <!-- mel-drys -->
    <g fill="#FFFFFF" fill-opacity="0.55">
      <circle cx="420" cy="590" r="7"/><circle cx="560" cy="640" r="6"/><circle cx="640" cy="560" r="5"/>
      <circle cx="470" cy="680" r="5"/><circle cx="360" cy="520" r="4"/><circle cx="700" cy="640" r="4"/>
    </g>
  </g>
</svg>`;
}

/** iPhone-oppløsninger (portrett) med tilhørende device-width/height og pixel ratio. */
const DEVICES = [
  { w: 1320, h: 2868, dw: 440, dh: 956, r: 3 }, // 16 Pro Max / 17 Pro Max
  { w: 1206, h: 2622, dw: 402, dh: 874, r: 3 }, // 16 Pro / 17 Pro
  { w: 1290, h: 2796, dw: 430, dh: 932, r: 3 }, // 14 Pro Max, 15/16 Plus
  { w: 1179, h: 2556, dw: 393, dh: 852, r: 3 }, // 14 Pro, 15, 16
  { w: 1284, h: 2778, dw: 428, dh: 926, r: 3 }, // 12/13 Pro Max, 14 Plus
  { w: 1170, h: 2532, dw: 390, dh: 844, r: 3 }, // 12, 13, 14
  { w: 1125, h: 2436, dw: 375, dh: 812, r: 3 }, // X, XS, 11 Pro, 12/13 mini
  { w: 1242, h: 2688, dw: 414, dh: 896, r: 3 }, // XS Max, 11 Pro Max
  { w: 828, h: 1792, dw: 414, dh: 896, r: 2 }, // XR, 11
  { w: 750, h: 1334, dw: 375, dh: 667, r: 2 }, // SE 2/3, 8
];

const THEMES = {
  light: '#F4EEE4',
  dark: '#0E0B09',
};

async function png(svg, file, size) {
  const buf = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
  await writeFile(new URL(file, OUT), buf);
}

async function main() {
  await mkdir(new URL('icons/', OUT), { recursive: true });
  await mkdir(new URL('splash/', OUT), { recursive: true });

  await writeFile(new URL('favicon.svg', OUT), iconSvg({ size: 64, rounded: true }));
  await writeFile(new URL('icons/icon.svg', OUT), iconSvg());
  await png(iconSvg(), 'icons/icon-512.png', 512);
  await png(iconSvg(), 'icons/icon-192.png', 192);
  await png(iconSvg(), 'icons/apple-touch-icon.png', 180);
  await png(iconSvg({ pad: 150 }), 'icons/icon-maskable-512.png', 512);

  const links = [];
  for (const [theme, bg] of Object.entries(THEMES)) {
    for (const d of DEVICES) {
      const iconSize = Math.round(d.w * 0.3);
      const icon = await sharp(Buffer.from(iconSvg({ size: iconSize, rounded: true })))
        .resize(iconSize, iconSize)
        .png()
        .toBuffer();
      const file = `splash/${theme}-${d.w}x${d.h}.png`;
      await sharp({ create: { width: d.w, height: d.h, channels: 4, background: bg } })
        .composite([{ input: icon, left: Math.round((d.w - iconSize) / 2), top: Math.round(d.h * 0.42 - iconSize / 2) }])
        .png()
        .toFile(new URL(file, OUT).pathname);
      links.push(
        `<link rel="apple-touch-startup-image" href="/${file}" media="(prefers-color-scheme: ${theme}) and (device-width: ${d.dw}px) and (device-height: ${d.dh}px) and (-webkit-device-pixel-ratio: ${d.r}) and (orientation: portrait)" />`,
      );
    }
  }
  await writeFile(new URL('splash/links.html', OUT), links.join('\n') + '\n');
  console.log(`Laget ikoner og ${links.length} splashskjermer.`);
}

main();
