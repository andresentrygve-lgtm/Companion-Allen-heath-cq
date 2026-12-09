// Tar skjermbilder i 390 px bredde (iPhone 14/15), lys og mørk modus.
// Krever at `npm run preview` kjører på port 4173.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// Bruker lokalt installert playwright om den finnes, ellers den globale.
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.env.BASE ?? 'http://localhost:4173';
const pages = (process.argv[2] ?? '/,/innstillinger,/surdeig').split(',');
const out = process.argv[3] ?? 'screenshots';

const browser = await chromium.launch();
for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: scheme,
    locale: 'nb-NO',
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // Første gang: ta bilde av velkomstguiden, og hopp så over den.
  await page.goto(BASE + '/');
  await page.waitForTimeout(900);
  const skip = page.getByText('Hopp over');
  if (await skip.count()) {
    await page.screenshot({ path: `${out}/velkommen-${scheme}.png` });
    await skip.click();
    await page.waitForTimeout(400);
  }
  for (const p of pages) {
    await page.goto(BASE + p);
    await page.waitForTimeout(700);
    const name = (p === '/' ? 'i-dag' : p.slice(1).replace(/\//g, '-')) + `-${scheme}.png`;
    await page.screenshot({ path: `${out}/${name}` });
  }
  if (errors.length) console.log(scheme, 'FEIL:', errors);
  await ctx.close();
}
await browser.close();
console.log('Skjermbilder lagret i', out);
