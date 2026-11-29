// Fischhafen: Spielekachel (720×720, ohne Schrift) und Teilen-Vorschau (1200×630, Titel in Fredoka) erzeugen.
// Liegen die ChatGPT-Motive in design/fischhafen/ (fh-kachel.png, fh-social.png), werden diese verwendet;
// sonst zeichnet das Spiel selbst einen Ausschnitt der Hafenszene. Der Titel wird in beiden Fällen im Browser gesetzt.
// node tools/fischhafen-cover.mjs   (Playwright mit Chromium und Python mit Pillow)
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, extname, normalize, resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(root, 'public') + '/', DES = join(root, 'design/fischhafen') + '/';
mkdirSync(DES, { recursive: true });
const req = createRequire(import.meta.url);
const pw = (() => { for (const p of ['playwright', join(execSync('npm root -g').toString().trim(), 'playwright'), '/opt/npm-tools/node_modules/playwright']) { try { return req(p); } catch {} } throw new Error('Playwright fehlt'); })();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
const server = createServer((rq, rs) => {
  let f = join(PUB, normalize(decodeURIComponent(new URL(rq.url, 'http://x').pathname)));
  if (existsSync(f + '.html') && (!existsSync(f) || statSync(f).isDirectory())) f += '.html';
  if (!f.startsWith(PUB) || !existsSync(f) || statSync(f).isDirectory()) { rs.statusCode = 404; return rs.end(); }
  rs.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); rs.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await pw.chromium.launch();
for (const art of ['kachel', 'social']) {
  const vorlage = DES + (art === 'kachel' ? 'fh-kachel.png' : 'fh-social.png');
  const ctx = await browser.newContext({ viewport: art === 'kachel' ? { width: 720, height: 720 } : { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await ctx.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
  if (existsSync(vorlage)) await ctx.addInitScript((d) => { window.__fischhafenVorlage = d; }, 'data:image/png;base64,' + readFileSync(vorlage).toString('base64'));
  const page = await ctx.newPage();
  await page.goto(base + '/spiele/fischhafen?cover=' + art);
  await page.waitForSelector('body.cover-fertig');
  await page.locator('#game').screenshot({ path: DES + '.cover-' + art + '.png' });
  await ctx.close();
  console.log(art + ': ' + (existsSync(vorlage) ? 'ChatGPT-Motiv' : 'gezeichnet'));
}
await browser.close(); server.close();
const py = DES + '.cover.py';
writeFileSync(py, `from PIL import Image
d = ${JSON.stringify(DES)}; p = ${JSON.stringify(PUB)}
Image.open(d + '.cover-kachel.png').convert('RGB').save(p + 'bilder/fischhafen.webp', 'WEBP', quality=84, method=6)
Image.open(d + '.cover-social.png').convert('RGB').resize((1200, 630)).save(p + 'bilder/fischhafen-og.jpg', 'JPEG', quality=86, optimize=True, progressive=True)
`);
try { execSync('python3 -I ' + JSON.stringify(py)); } finally { unlinkSync(py); }
for (const a of ['kachel', 'social']) unlinkSync(DES + '.cover-' + a + '.png');
console.log('public/bilder/fischhafen.webp und public/bilder/fischhafen-og.jpg geschrieben');
