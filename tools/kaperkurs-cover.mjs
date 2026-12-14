// Kaperkurs: Spielekachel (720×720, ohne Schrift) und Teilen-Vorschau (1200×630, mit Logo) aus den Spielgrafiken.
// Bucht, Flotte und Logo stammen aus dem ChatGPT-Entwurf (design/kaperkurs/). Liegen dort eigene Motive
// (kachel.png, social-preview.png), werden diese verwendet.
// node tools/kaperkurs-cover.mjs   (Playwright mit Chromium und Python mit Pillow)
import { readFileSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DES = join(root, 'design/kaperkurs') + '/', BILDER = join(root, 'public/bilder') + '/';
const req = createRequire(import.meta.url);
const pw = (() => { for (const p of ['playwright', join(execSync('npm root -g').toString().trim(), 'playwright'), '/opt/npm-tools/node_modules/playwright']) { try { return req(p); } catch {} } throw new Error('Playwright fehlt'); })();
const daten = (f, typ) => `data:${typ};base64,` + readFileSync(DES + f).toString('base64');
const bucht = daten('bucht.webp', 'image/webp'), flotte = daten('flotte.webp', 'image/webp'), logo = daten('logo.svg', 'image/svg+xml');

// Ein Schiff aus dem Bogen (2 × 2 Kacheln) als Hintergrundausschnitt
const schiff = (i, x, y, g, spiegel) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${g}px;height:${g}px;background:url(${flotte}) ${(i % 2) * 100}% ${Math.floor(i / 2) * 100}% / 200% 200%;${spiegel ? 'transform:scaleX(-1);' : ''}filter:drop-shadow(0 8px 10px rgba(0,30,60,.35))"></div>`;
const kugel = (x, y, r) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${r}px;height:${r}px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#7a7f8f,#1b1d26 60%);box-shadow:0 0 0 3px rgba(255,255,255,.5)"></div>`;
const bogen = (pts) => pts.map(([x, y], i) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${10 - i * 0.4}px;height:${10 - i * 0.4}px;border-radius:50%;background:rgba(255,255,255,${0.85 - i * 0.05})"></div>`).join('');
const seiten = {
  kachel: { w: 720, h: 720, html: `<div style="position:absolute;inset:0;background:url(${bucht}) 55% -70px / auto 760px no-repeat;background-color:#00c0c6"></div>
    ${schiff(0, -46, 250, 340, false)}${schiff(3, 400, 232, 360, true)}
    ${bogen([[262, 300], [290, 252], [322, 216], [358, 192], [396, 182], [434, 186], [468, 202]])}${kugel(486, 220, 30)}
    <div style="position:absolute;left:0;right:0;bottom:0;height:200px;background:linear-gradient(rgba(0,120,170,0),rgba(2,50,100,.75))"></div>` },
  social: { w: 1200, h: 630, html: `<div style="position:absolute;inset:0;background:url(${bucht}) 50% 70% / cover no-repeat"></div>
    ${schiff(0, 40, 250, 380, false)}${schiff(1, 790, 240, 380, true)}
    ${bogen([[400, 300], [445, 250], [495, 214], [548, 192], [603, 186], [655, 196], [703, 220]])}${kugel(728, 246, 32)}
    <img src="${logo}" style="position:absolute;left:290px;top:20px;width:620px;filter:drop-shadow(0 8px 12px rgba(0,0,0,.35))">` }
};

const browser = await pw.chromium.launch();
for (const [art, s] of Object.entries(seiten)) {
  const vorlage = DES + (art === 'kachel' ? 'kachel.png' : 'social-preview.png');
  const png = DES + '.cover-' + art + '.png';
  if (existsSync(vorlage)) { writeFileSync(png, readFileSync(vorlage)); console.log(art + ': eigenes Motiv'); continue; }
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;overflow:hidden"><div style="position:relative;width:${s.w}px;height:${s.h}px;overflow:hidden">${s.html}</div></body></html>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: png });
  await page.close();
  console.log(art + ': aus den Spielgrafiken');
}
await browser.close();
execSync(`python3 -c "
from PIL import Image
k = Image.open('${DES}.cover-kachel.png').convert('RGB').resize((720, 720), Image.LANCZOS); k.save('${BILDER}kaperkurs.webp', quality=84, method=6)
s = Image.open('${DES}.cover-social.png').convert('RGB').resize((1200, 630), Image.LANCZOS); s.save('${BILDER}kaperkurs-og.jpg', quality=86, optimize=True, progressive=True)
"`);
for (const art of ['kachel', 'social']) unlinkSync(DES + '.cover-' + art + '.png');
console.log('fertig: public/bilder/kaperkurs.webp, public/bilder/kaperkurs-og.jpg');
