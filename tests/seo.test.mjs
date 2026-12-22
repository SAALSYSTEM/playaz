// SEO-Angaben: alles aus tools/seo.mjs aktuell, Kinderbereich getrennt, Casino nirgends gelistet. Ohne Browser, schnell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { THEMEN, UEBER } from '../tools/seo-daten.mjs';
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
test('Kinderspiele verlinken nur Kinderspiele', () => {
  const kinder = mit('kinder');
  const ziele = (h) => [...h.matchAll(/href="\/spiele\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  for (const s of kinder) for (const z of ziele(lies(`spiele/${s}.html`).match(/<!--seo-info-->.*<!--\/seo-info-->/s)[0])) assert.ok(kinder.includes(z), `${s} -> ${z}`);
  assert.deepEqual([...new Set(ziele(lies('kinderspiele.html')))].sort(), kinder.sort());
});
test('Casino-Spiele: nirgends verlinkt oder gelistet, noindex, Seite bleibt erreichbar', () => {
  const CASINO = ['texas-holdem', 'roulette', 'rocket-reels'];
  const seiten = ['index.html', 'sitemap.xml', 'llms.txt', 'regeln.html', ...THEMEN.map((t) => t.pfad + '.html'), UEBER.pfad + '.html', ...kacheln.map(([s]) => `spiele/${s}.html`)];
  for (const c of CASINO) {
    for (const f of seiten) assert.ok(!lies(f).includes(`/spiele/${c}`), `${f} nennt ${c}`);
    assert.match(lies(`spiele/${c}.html`), /<meta name="robots" content="noindex"/, c);
  }
  assert.equal(mit('casino').length, 0);
});
test('Themenseiten, /ueber und llms.txt: Titel kurz genug, Vorschaubild da, alle Spiele in der Übersicht, von der Startseite verlinkt', () => {
  const karte = lies('sitemap.xml'), llms = lies('llms.txt');
  for (const t of [...THEMEN, UEBER]) {
    const h = lies(t.pfad + '.html');
    assert.ok(t.titel.length <= 65 && t.beschreibung.length <= 160, t.pfad + ' Länge');
    assert.equal((h.match(/<h1[ >]/g) || []).length, 1); assert.ok(h.includes(`/bilder/themen/${t.pfad}-og.jpg`), t.pfad + ' Vorschaubild');
    assert.ok(existsSync(new URL(`../public/bilder/themen/${t.pfad}-og.jpg`, import.meta.url)));
    assert.ok(karte.includes(`/${t.pfad}</loc>`) && start.includes(`href="/${t.pfad}"`), t.pfad + ' verlinkt');
    JSON.parse(h.match(/ld\+json">(.*?)<\/script>/s)[1]);
  }
  for (const [s] of kacheln) { assert.ok(lies('alle-spiele.html').includes(`href="/spiele/${s}"`), s); assert.ok(llms.includes(`/spiele/${s})`), s); }
  const titel = kacheln.map(([s]) => lies(`spiele/${s}.html`).match(/<title>([^<]*)/)[1]);
  assert.equal(new Set(titel).size, titel.length); for (const x of titel) assert.ok(x.length >= 20, 'Titel zu knapp: ' + x);
});
