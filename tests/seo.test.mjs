// SEO-Angaben: alles aus tools/seo.mjs aktuell, Kinder- und Casino-Bereich getrennt. Ohne Browser, schnell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const lies = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const start = lies('index.html');
const kacheln = [...new Map([...start.matchAll(/data-slug="([^"]+)" data-kategorien="([^"]*)"/g)].map((m) => [m[1], m[2].split(',')]))];
const mit = (k) => kacheln.filter(([, x]) => x.includes(k)).map(([s]) => s);

test('generierte Angaben sind aktuell (sonst: node tools/seo.mjs)', () => { execFileSync('node', ['tools/seo.mjs', '--pruefen'], { cwd: new URL('..', import.meta.url) }); });
test('jedes Spiel: Sitemap, H1, gültige strukturierte Daten, Vorschaubild, Links zu anderen Spielen', () => {
  const karte = lies('sitemap.xml');
  for (const [s] of kacheln) {
    const h = lies(`spiele/${s}.html`);
    assert.ok(karte.includes(`/spiele/${s}</loc>`), s + ' Sitemap');
    assert.match(h, /<h1[ >]/, s + ' H1'); assert.match(h, /property="og:image"/, s + ' Vorschaubild');
    const ld = [...h.matchAll(/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    assert.ok(ld.some((x) => JSON.stringify(x).includes('"VideoGame"')), s + ' VideoGame');
    assert.ok(h.match(/<!--seo-info-->.*<!--\/seo-info-->/s)[0].match(/href="\/spiele\//g).length >= 2, s + ' Links');
  }
});
test('Kinderspiele verlinken nur Kinderspiele, Casino wird außerhalb des Casinos nicht empfohlen', () => {
  const kinder = mit('kinder'), casino = mit('casino');
  const ziele = (h) => [...h.matchAll(/href="\/spiele\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  for (const [s] of kacheln) for (const z of ziele(lies(`spiele/${s}.html`).match(/<!--seo-info-->.*<!--\/seo-info-->/s)[0])) {
    if (kinder.includes(s)) assert.ok(kinder.includes(z), `${s} -> ${z}`);
    if (!casino.includes(s)) assert.ok(!casino.includes(z), `${s} -> ${z}`);
  }
  assert.deepEqual([...new Set(ziele(lies('kinderspiele.html')))].sort(), kinder.sort());
  for (const f of ['spiele-zu-zweit.html', 'whatsapp-spiele.html']) for (const z of ziele(lies(f))) assert.ok(!casino.includes(z), f + ' -> ' + z);
});
test('Startseite: Casino-Kacheln nur im eigenen, versteckten Abschnitt', () => {
  const teil = start.match(/<section class="block block-casino"[^>]* hidden>.*?<\/section>/s)[0];
  const rest = start.replace(teil, '');
  const casino = mit('casino'); assert.ok(casino.length >= 3);
  for (const s of casino) { assert.ok(teil.includes(`data-slug="${s}"`)); assert.ok(!rest.includes(`href="/spiele/${s}"`), s); }
  for (const s of mit('kinder')) assert.ok(!teil.includes(`data-slug="${s}"`), s);
});
test('Strukturierte Daten der Startseite enthalten keine Casino-Spiele', () => {
  const ld = start.match(/ld\+json">(.*?)<\/script>/s)[1]; JSON.parse(ld);
  for (const s of mit('casino')) assert.ok(!ld.includes('/spiele/' + s), s);
  assert.equal(ld.split('"ListItem"').length - 1, kacheln.length - mit('casino').length);
});
