// Schornstein-Post – Regeln ohne Browser: alle 24 Türchen schaffbar, Schwierigkeit für Kinder und Geübte, Katze, Rauch, Farben, Endlos-Nacht, Spielstand, Bilder vorhanden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as E from '../public/spiele/schornstein-post/engine.js';
import { MASSE } from '../public/spiele/schornstein-post/masse.js';

const spiel = (opt, bot, max = 90) => { const st = E.neu(opt), b = E.bot(bot); let i = 0; while (st.phase !== 'ende' && i++ < 60 * max) E.schritt(st, b(st)); return st; };
const GEUEBT = { streuung: 0.05, reaktion: 0.15, farbfehler: 0.02, klug: 0.8 }, KIND = { streuung: 0.11, reaktion: 0.35, farbfehler: 0.08, klug: 0.35 };

test('Alle 24 Türchen sind fehlerfrei zu schaffen und dauern unter 70 Sekunden', () => {
  assert.equal(E.LEVEL.length, 24);
  for (let l = 1; l <= 24; l++) {
    const st = spiel({ lvl: l }, { seed: 11 });
    assert.equal(st.phase, 'ende', `Türchen ${l} endet`);
    assert.equal(E.anteil(st), 1, `Türchen ${l}: alles beliefert`);
    assert.equal(E.sterneFuer(st), 3, `Türchen ${l}: 3 Sterne (${E.fehlwuerfe(st)} Fehlwürfe)`);
    assert.ok(st.t < 70, `Türchen ${l}: ${st.t.toFixed(0)} s`);
  }
});

test('Geübte schaffen meist 2–3 Sterne, Kinder mit langsamer Reaktion mindestens einen', () => {
  for (let l = 1; l <= 24; l++) {
    let g = 0, k = 0; const n = 6;
    for (let s = 1; s <= n; s++) { g += E.sterneFuer(spiel({ lvl: l, seed: s }, { ...GEUEBT, seed: s + 20 })) / n; k += E.anteil(spiel({ lvl: l, seed: s }, { ...KIND, seed: s + 20 })) / n; }
    assert.ok(g >= 2, `Türchen ${l} geübt: ${g.toFixed(1)} Sterne`);
    assert.ok(k >= 0.62, `Türchen ${l} Kind: ${(k * 100).toFixed(0)} %`);
  }
});

test('Blindes Dauertippen lohnt nicht', () => {
  for (const l of [2, 3, 8, 16, 23]) { const st = E.neu({ lvl: l }); let i = 0, k = 0; while (st.phase !== 'ende' && i++ < 5400) E.schritt(st, { wurf: k++ % st.typen }); assert.ok(E.sterneFuer(st) <= 1, `Türchen ${l}: ${E.sterneFuer(st)} Sterne`); }
});

test('Aufbau: Mindestabstand der Schornsteine, höchstens zwei gleiche Wünsche in Folge, jede Neuheit nur einmal', () => {
  const neu = new Set();
  E.LEVEL.forEach((c, i) => {
    const st = E.neu({ lvl: i + 1 }), h = st.ziele.filter((z) => z.art === 'haus'); assert.equal(h.length, c.n);
    for (let k = 1; k < h.length; k++) { assert.ok(E.oeffnung(h[k]).x - E.oeffnung(h[k - 1]).x >= c.v * c.takt - 1, `Türchen ${i + 1}, Haus ${k}`); assert.ok(h[k].x > h[k - 1].x + h[k - 1].w, 'Häuser überlappen nicht'); if (k > 1 && c.typen > 1) assert.ok(!(h[k].wunsch === h[k - 1].wunsch && h[k].wunsch === h[k - 2].wunsch)); }
    if (c.neu) { assert.ok(!neu.has(c.neu), c.neu); neu.add(c.neu); }
  });
  for (const [n, m] of Object.entries(MASSE)) { assert.equal(m.profil.length, 17, n); assert.ok(m.sx - m.sr > 0 && m.sx + m.sr < m.w && m.sy < m.h && m.sr >= 16, n); }
});

test('Falsches Geschenk springt wieder heraus, richtiges macht Licht, Katze fängt, Rauch pustet', () => {
  const st = E.neu({ lvl: 3 }), z = st.ziele[0], o = E.oeffnung(z);
  const fallen = (typ, x = o.x, y = o.y - 40) => { st.pakete = [{ nr: 1, x, y, vx: 0, vy: 80, typ, dreh: 0, vd: 0, zustand: 'fall', alter: 0, y0: y, huepf: 0, heim: null }]; const ev = []; for (let i = 0; i < 90; i++) { st.kam = 0; E.schritt(st, {}); ev.push(...st.ev.map((e) => e.t)); } return ev; };
  assert.ok(fallen((z.wunsch + 1) % 2).includes('falsch')); assert.equal(z.bedient, false);
  assert.ok(fallen(z.wunsch).includes('treffer')); assert.equal(z.bedient, true); assert.ok(z.licht > 0);
  const kz = st.ziele[1]; kz.katze = { t: 1.9, seite: 1, satt: 0 }; const p = E.katzePos(kz); assert.ok(p.drauf);
  assert.ok(fallen(kz.wunsch, E.oeffnung(kz).x, E.oeffnung(kz).y - 40).includes('katze')); assert.equal(kz.bedient, false);
  const rz = st.ziele[2]; rz.rauch = { t: 0.1 }; assert.ok(fallen(rz.wunsch, E.oeffnung(rz).x, E.oeffnung(rz).y - 60).includes('puff'));
});

test('Zauberzeit: nach 11 Treffern in Folge trifft jedes Geschenk von selbst', () => {
  const st = E.neu({ lvl: 10 }), b = E.bot({ seed: 2 }); let an = false;
  for (let i = 0; i < 60 * 60 && !an; i++) { E.schritt(st, b(st)); an = st.ev.some((e) => e.t === 'zauberAn'); }
  assert.ok(an && st.zauber > 6); const vorher = st.treffer; let i = 0;
  while (st.zauber > 0.1 && i++ < 600) E.schritt(st, { wurf: i % 70 === 0 ? 0 : null });
  assert.ok(st.treffer > vorher); assert.equal(st.falsch, 0);
});

test('Endlos-Nacht: Kerzen gehen aus, Tempo steigt, Welten wechseln, geübte Hände schaffen über 40 Häuser', () => {
  const leer = E.neu({ modus: 'endlos', seed: 5 }); let i = 0; while (leer.phase !== 'ende' && i++ < 60 * 60) E.schritt(leer, {});
  assert.equal(leer.kerzen, 0); assert.equal(leer.treffer, 0); assert.ok(leer.t < 25);
  for (let n = 14; n < 400; n += 14) assert.ok(E.endlosWerte(n).v >= E.endlosWerte(n - 14).v && E.endlosWerte(n).takt <= E.endlosWerte(n - 14).takt);
  assert.deepEqual([0, 14, 28, 42, 56].map((n) => E.endlosWerte(n).welt), [0, 1, 2, 3, 0]);
  const gut = spiel({ modus: 'endlos', seed: 3 }, { seed: 4 }, 260); assert.ok(gut.treffer > 120 && gut.kerzen > 0, 'perfekt: ' + gut.treffer);
  const g = [1, 2, 3, 4].map((s) => spiel({ modus: 'endlos', seed: s }, { ...GEUEBT, seed: s }, 400).treffer); assert.ok(g.reduce((a, b) => a + b, 0) / 4 > 40, g.join(','));
});

test('Gleicher Startwert, gleiche Eingaben: gleicher Flug', () => { const a = spiel({ lvl: 17, seed: 9 }, { seed: 5 }), b = spiel({ lvl: 17, seed: 9 }, { seed: 5 }); assert.deepEqual([a.punkte, a.treffer, a.zimt, a.t], [b.punkte, b.treffer, b.zimt, b.t]); });

test('Spielstand: Unsinn wird aussortiert, Fortschritt bleibt', () => {
  for (const x of [null, '', '{', '[]', '7', '{"sterne":7,"tiere":"x"}']) { const s = E.ladeStand(x); assert.equal(E.freigeschaltet(s), 1); assert.deepEqual(s.tiere, ['rentier']); assert.equal(s.tier, 'rentier'); }
  const s = E.ladeStand(JSON.stringify({ sterne: { 1: 3, 2: 9, 3: 1, 77: 2 }, best: { 1: 500, 2: -4 }, zimt: 130.7, tiere: ['einhorn', 'mops'], tier: 'einhorn', spur: 'laser', tueren: [1, 2, 2, 99] }));
  assert.deepEqual(s.sterne, { 1: 3, 2: 3, 3: 1 }); assert.equal(E.freigeschaltet(s), 4); assert.deepEqual(s.tiere, ['rentier', 'einhorn']); assert.equal(s.tier, 'einhorn'); assert.equal(s.spur, 'gold'); assert.equal(s.zimt, 130); assert.deepEqual(s.tueren, [1, 2]);
});

test('Alle Bilder und Klänge liegen bereit, Kachel, Vorschau und Katalog sind eingetragen', () => {
  const pub = new URL('../public/', import.meta.url), dir = new URL('spiele/schornstein-post/', pub), js = readFileSync(new URL('bilder.js', dir), 'utf8');
  const fertig = JSON.parse(js.match(/FERTIG = (\{.*?\});/s)[1].replace(/'/g, '"')), fremd = Object.fromEntries([...js.matchAll(/(\w+): '(\.\.\/[^']+)'/g)].map((m) => [m[1], m[2]]));
  for (const f of Object.values(fertig)) assert.ok(existsSync(new URL('img/' + f, dir)), f);
  for (const f of Object.values(fremd)) assert.ok(existsSync(new URL(f, dir)), f);
  assert.equal(E.TUERCHEN.length, 24); assert.equal(new Set(E.TUERCHEN.map((t) => t[0])).size, 24); for (const [b] of E.TUERCHEN) assert.ok(fertig[b] || fremd[b], b);
  for (const w of E.WELTEN) for (const h of [...w.haeuser, w.hoch].filter(Boolean)) assert.ok(fertig['haus-' + h] && fertig[`haus-${h}-dunkel`] && MASSE[h], h);
  assert.ok(existsSync(new URL('sound/musik.mp3', dir)) && existsSync(new URL('bilder/schornstein-post-og.jpg', pub)));
  for (const m of readFileSync(new URL('ton.js', dir), 'utf8').match(/DATEIEN = \{(.*?)\}/s)[1].matchAll(/'([^']+\.mp3)'/g)) assert.ok(existsSync(new URL('sound/' + m[1], dir)), m[1]);
  assert.match(readFileSync(new URL('index.html', pub), 'utf8'), /data-slug="schornstein-post"/); assert.match(readFileSync(new URL('assets/umzug.js', pub), 'utf8'), /'schornstein\.v1'/);
  assert.match(readFileSync(new URL('../supabase/migrations/20261224090000_schornstein_post.sql', import.meta.url), 'utf8'), /'schornstein-post'/);
});
