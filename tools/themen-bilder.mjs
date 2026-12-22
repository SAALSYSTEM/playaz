#!/usr/bin/env node
// Vorschaubilder der Themenseiten (1200x630) aus vorhandenen Kacheln: node tools/themen-bilder.mjs
// Danach node tools/seo.mjs, das trägt public/bilder/themen/<pfad>-og.jpg ein. Braucht Playwright (wie die Browser-Tests).
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMEN, UEBER } from './seo-daten.mjs';
import { REGELN_START } from './regeln-daten.mjs';

const PUB = join(dirname(fileURLToPath(import.meta.url)), '..', 'public'), require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright')); }
const start = readFileSync(join(PUB, 'index.html'), 'utf8');
const daten = (f, typ) => `data:${typ};base64,${readFileSync(join(PUB, f)).toString('base64')}`;
const kachel = (s) => { const f = start.match(new RegExp(`data-slug="${s}".*?<img src="([^"?]+)`))[1]; return daten(f, f.endsWith('.webp') ? 'image/webp' : f.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg'); };
// Überschrift und vier Kacheln je Seite
const BILD = {
  'kinderspiele': ['Kinderspiele ohne Werbung', ['wasser-marsch', 'dino-leiterhelden', 'sternenpups', 'ab-in-den-stall']],
  'spiele-zu-zweit': ['Spiele zu zweit', ['blitzduell', 'kopfgleich', 'muehle', 'schach']],
  'whatsapp-spiele': ['Spiele für die WhatsApp-Gruppe', ['blindgekritzelt', 'kopfgleich', 'blitzduell', 'plumpsglas']],
  'brettspiele': ['Brettspiele online', ['schach', 'muehle', 'backgammon', 'dame']],
  'raetselspiele': ['Rätsel und Denkspiele', ['leitungschaos', 'neunmalklug', 'ausfahrt-frei', 'schattenschritt']],
  'autospiele': ['Autospiele für Handy und PC', ['neon-coast', 'schraeglage', 'linke-spur', 'sternenfahrt']],
  'taegliche-spiele': ['Jeden Tag ein neues Rätsel', ['neunmalklug', 'putt-profi', 'papierpilot', 'kaperkurs']],
  'alle-spiele': ['Alle Spiele auf einen Blick', ['neonschwarm', 'plumpsglas', 'putt-profi', 'kruemel']],
  'regeln': ['Spielregeln einfach erklärt', ['muehle', 'schach', 'backgammon', 'halma']],
  'ueber': ['Kostenlose Browserspiele', ['putt-profi', 'wasser-marsch', 'schach', 'neonschwarm']]
};
mkdirSync(join(PUB, 'bilder/themen'), { recursive: true });
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const t of [...THEMEN, REGELN_START, UEBER]) {
  const [titel, spiele] = BILD[t.pfad];
  await page.setContent(`<style>@font-face{font-family:D;src:url(${daten('assets/fonts/dela-gothic-one-latin-400-normal.woff2', 'font/woff2')})}
@font-face{font-family:B;src:url(${daten('assets/fonts/barlow-latin-600-normal.woff2', 'font/woff2')})}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#11121A;color:#fff;display:grid;grid-template-columns:1fr 550px;gap:44px;align-items:center;padding:40px 40px 40px 60px;overflow:hidden}
img.l{height:64px;display:block;margin-bottom:44px}h1{font:400 58px/1.12 D;margin:0 0 26px;letter-spacing:-.015em;text-wrap:balance;hyphens:manual}p{font:600 29px/1.35 B;margin:0;color:#FF9200}
.k{display:grid;grid-template-columns:1fr 1fr;gap:18px}.k img{width:266px;height:266px;border-radius:30px;object-fit:cover;display:block}</style>
<div><img class="l" src="${daten('brand/playsaal-logo-horizontal-dark.svg', 'image/svg+xml')}"><h1>${titel}</h1><p>Kostenlos und ohne Anmeldung</p></div><div class="k">${spiele.map((s) => `<img src="${kachel(s)}">`).join('')}</div>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  await page.screenshot({ path: join(PUB, `bilder/themen/${t.pfad}-og.jpg`), type: 'jpeg', quality: 86 });
}
await browser.close();
console.log('Vorschaubilder für', THEMEN.length + 2, 'Seiten geschrieben.');
