// Regelseiten: Schaubilder und Aussagen gegen die Regel-Engines der Spiele. node --test tests/regeln.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { REGELN, REGELN_START } from '../tools/regeln-daten.mjs';
import { LAGE as L } from '../tools/regeln-bilder.mjs';
import * as M from '../public/spiele/muehle/engine.js';
import * as D from '../public/spiele/dame/engine.js';
import * as S from '../public/spiele/schach/engine.js';
import * as B from '../public/spiele/backgammon/engine.js';
import * as H from '../public/spiele/halma/engine.js';
import * as N from '../public/spiele/neunmalklug/sim.js';
import * as K from '../public/spiele/mau-mau/regeln.js';
const lies = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');

test('Mühle: Zwickmühle schließt bei jedem Pendelzug eine Mühle, vier Kreuzungen haben vier Nachbarn', () => {
  const { hell, von, nach } = L.muehleZwick, voll = (b) => M.MUEHLEN.filter((m) => m.every((i) => b.includes(i))).length;
  assert.equal(hell.length, 5); assert.ok(M.NACHBARN[von].includes(nach));
  const danach = hell.map((i) => (i === von ? nach : i)), ohne = hell.filter((i) => i !== von);
  assert.equal(voll(hell), 1); assert.equal(voll(danach), 1); assert.equal(voll(ohne), 0);
  assert.deepEqual(M.NACHBARN.flatMap((n, i) => (n.length === 4 ? [i] : [])), [4, 10, 13, 19]);
});
test('Dame: gezeigte Schläge sind erlaubt und Pflicht', () => {
  for (const x of [L.dameKette, L.dameZurueck]) {
    const z = D.zuege(D.aus(x.felder));
    assert.deepEqual(z.map((m) => m.p), [x.weg]); assert.equal(z[0].x.length, x.weg.length - 1);
  }
  assert.ok(D.spielbar(56), 'links unten dunkel');
});
test('Schach: Matt, Patt und Rochade', () => {
  const matt = S.ausFen(L.schachMatt), patt = S.ausFen(L.schachPatt);
  assert.equal(S.zuege(matt).length, 0); assert.ok(S.imSchach(matt));
  assert.equal(S.zuege(patt).length, 0); assert.ok(!S.imSchach(patt));
  const r = S.ausFen(L.schachRochade); assert.ok(S.zuege(r).some((m) => S.zugText(m).startsWith('e1g1')));
});
test('Backgammon: Aufstellung wie im Text', () => {
  const pt = B.neueStellung().pt;
  assert.deepEqual([24, 13, 8, 6].map((n) => pt[n - 1]), [2, 5, 3, 5]);
  assert.equal([...pt].filter((v) => v > 0).reduce((a, v) => a + v, 0), 15);
});
test('Halma: Sprungkette ist ein Zug', () => {
  const s = H.neueStellung(), i = ([r, c]) => r * 16 + c, x = L.halma;
  s.b.fill(0); x.hell.forEach((q) => (s.b[i(q)] = 1)); x.dunkel.forEach((q) => (s.b[i(q)] = 2));
  assert.deepEqual(H.weg(s, i(x.weg[0]), i(x.weg.at(-1))), x.weg.map(i));
  assert.ok(H.zielfelder(s, i(x.weg[0])).includes(i(x.weg.at(-1)))); assert.equal(H.ANZ, 19);
});
test('Mau-Mau: gezeigte Karten passen oder passen nicht, sechs Karten, zwei Blätter ab vier', () => {
  const k = (t) => { const [f, w] = t.split(' '); return K.FARBEN.indexOf(f) * 8 + K.WERTE.indexOf(w); }, G = { ablage: [k(L.mauMau.oben)], strafe: 0, wunsch: -1 };
  for (const t of L.mauMau.passt) assert.ok(K.passt(G, k(t)), t); for (const t of L.mauMau.passtNicht) assert.ok(!K.passt(G, k(t)), t);
  for (const [n, z] of [[3, 32], [4, 64]]) { const g = K.neuesSpiel(n); assert.equal(g.hand.flat().length + g.stapel.length + 1, z); assert.ok(g.hand.every((h) => h.length === 6)); }
});
test('Sudoku: im mittleren Block bleibt für die 8 nur das gezeigte Feld, das Rätsel ist eindeutig', () => {
  const { raster, feld, ziffer, zeugen } = L.sudoku, r = [...raster].map(Number), block = N.BLOCK.flatMap((b, i) => (b === N.BLOCK[feld] ? [i] : []));
  const frei = block.filter((i) => !r[i] && !N.NACHBARN[i].some((j) => r[j] === ziffer));
  assert.deepEqual(frei, [feld]); for (const z of zeugen) assert.equal(r[z], ziffer);
  assert.deepEqual(block.filter((i) => !r[i] && !zeugen.some((z) => N.NACHBARN[i].includes(z))), [feld], 'die vier markierten reichen');
  assert.equal(N.zaehleLoesungen(r), 1);
});
test('Seiten: Titel, H1, Daten, Bilder, Verlinkung', () => {
  const karte = lies('sitemap.xml'), start = lies('index.html'), llms = lies('llms.txt');
  assert.ok(start.includes('href="/regeln"'));
  for (const r of [REGELN_START, ...REGELN]) {
    const h = lies(r.pfad + '.html');
    assert.ok(r.titel.length <= 65 && r.beschreibung.length <= 160, r.pfad); assert.equal((h.match(/<h1[ >]/g) || []).length, 1);
    assert.ok(karte.includes(`/${r.pfad}</loc>`)); JSON.parse(h.match(/ld\+json">(.*?)<\/script>/s)[1]);
    for (const [, u] of h.matchAll(/(?:src|srcset|<image href|og:image" content)="(?:https:\/\/playsaal\.com)?(\/[^" ?]+)/g)) assert.ok(existsSync(new URL('../public' + u, import.meta.url)), u);
    if (r.spiel) { assert.ok(lies('regeln.html').includes(`href="/${r.pfad}"`)); assert.ok(lies(`spiele/${r.spiel}.html`).includes(`href="/${r.pfad}"`)); assert.ok(llms.includes(`/${r.pfad})`)); }
  }
});
