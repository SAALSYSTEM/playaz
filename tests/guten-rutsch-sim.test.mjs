// Guten Rutsch! – Regeln ohne Browser: gleiche Strecke für alle, freier Weg, gute Sicht, Physik, Räumdienst, Schwierigkeit, Aufträge, Spielstand.
// node --test tests/guten-rutsch-sim.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/guten-rutsch/engine.js';

const SEEDS = Array.from({ length: 30 }, (_, i) => (i * 7919 + 13) >>> 0);
const SPIELER = {
  anfaenger: { reaktion: 0.55, fehler: 0.22, tricks: 0, tauchen: 0.05, zittern: 1.5, plan: 0.4, wissen: 0 },
  gut: { reaktion: 0.3, fehler: 0.035, tricks: 0.35, tauchen: 0.8, zittern: 0.45, plan: 0.16, wissen: 0.08 },
  profi: { reaktion: 0.2, fehler: 0.006, tricks: 0.5, tauchen: 1, zittern: 0.15, plan: 0.08, wissen: 0.2 }
};
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
function fahre(seed, art, { bis = Infinity, jeder = null, ausr = {} } = {}) {
  const st = E.neu({ seed, ausr }), b = E.bot({ seed: seed & 1023, ...SPIELER[art] }); E.start(st, 0.9); let n = 0;
  while (st.phase === 'fahrt' && E.meter(st) < bis && n++ < 60 * 900) { E.schritt(st, b(st)); if (jeder) jeder(st); } return st;
}

test('Gleicher Startwert = gleiche Strecke, egal wie weit jemand vorausschaut', () => {
  for (const s of SEEDS.slice(0, 12)) {
    const a = E.strecke(s), b = E.strecke(s); for (let q = 0; q < 6000; q += 37) b.lage(q + 900); a.bis(6000); b.bis(6000);
    for (let q = 0; q < 6000; q += 53) { assert.equal(a.h(q), b.h(q)); assert.equal(a.lage(q).a, b.lage(q).a); }
    assert.deepEqual(a.dinge, b.dinge); assert.deepEqual(a.kamelle.map((k) => [k.s, k.x, k.art]), b.kamelle.map((k) => [k.s, k.x, k.art])); assert.deepEqual(a.tore, b.tore);
  }
  assert.notEqual(E.strecke(1).h(500), E.strecke(2).h(500));
});

test('Gleiche Eingaben = gleicher Lauf (Grundlage für Herausforderungen)', () => { for (const s of SEEDS.slice(0, 5)) { const a = fahre(s, 'gut'), b = fahre(s, 'gut'); assert.deepEqual([a.s, a.kam, a.t, a.rums], [b.s, b.kam, b.t, b.rums]); } });

test('Der freie Weg ist wirklich frei, nur hinter Schanzen steht eine Sperre zum Drüberspringen', () => {
  for (const s of SEEDS) {
    const T = E.strecke(s); T.bis(7000);
    for (const d of T.dinge) {
      if (d.s > 6900 || d.typ === 'torwand') continue; if (T.schanzen.some((r) => d.s > r.b && d.s < r.b + 12)) continue; if (T.bahnen.some((b) => d.s > b.a - 2 && d.s < b.b + 2)) { const b = T.bahnen.find((q) => d.s > q.a - 2 && d.s < q.b + 2); assert.ok(Math.abs(d.x - b.x) > b.w + 0.1, 'nichts steht auf der Bahn'); continue; }
      assert.ok(Math.abs(d.x - T.weg(d.s)) > d.w + 0.55, `Startwert ${s}: ${d.typ} bei ${d.s.toFixed(0)} m versperrt den freien Weg`);
    }
  }
});

test('Kein Hindernis lauert unsichtbar hinter einer Kuppe', () => {
  for (const s of SEEDS) { const T = E.strecke(s); T.bis(6000); for (const d of T.dinge) { if (d.s > 5900 || d.typ === 'torwand' || T.schanzen.some((r) => d.s > r.b && d.s < r.b + 12) || T.bahnen.some((b) => d.s > b.a - 30 && d.s < b.b + 20)) continue; const a = T.h(d.s - 28) + 2.8, b = T.h(d.s) + d.h; for (let q = 3; q < 26; q += 2) assert.ok(a + (b - a) * q / 28 > T.h(d.s - 28 + q) - 0.35, `Startwert ${s}: ${d.typ} bei ${d.s.toFixed(0)} m verdeckt`); } }
});

test('Schanzen tragen über ihre Sperre, das Bahndach ist befahrbar, der Domsprung ist lang und die Landung frei', () => {
  let schanzen = 0, dach = 0, dom = 0;
  for (const s of SEEDS) {
    const T = E.strecke(s); T.bis(2600);
    for (const r of T.schanzen.filter((q) => q.a < 2300).slice(0, 3)) { const st = E.neu({ seed: s, jecke: false }); E.start(st, 0.9); st.s = r.a - 1; st.x = r.x; st.y = T.h(st.s); st.m = T.m(st.s); st.u = 24; st.pflug.s = st.s - 90; for (let i = 0; i < 50 && st.s < r.b + 11; i++) E.schritt(st, { x: r.x }); assert.equal(st.rums, 0, `Startwert ${s}: Schanze bei ${r.b.toFixed(0)} m`); schanzen++; }
    for (const b of T.bahnen.slice(0, 1)) { const st = E.neu({ seed: s, jecke: false }); E.start(st, 0.9); st.s = b.a - b.rampe - 2; st.x = b.x; st.y = T.h(st.s); st.m = T.m(st.s); st.u = 25; st.pflug.s = st.s - 90; for (let i = 0; i < 120 && st.s < b.b - 2; i++) E.schritt(st, { x: b.x }); assert.ok(st.dach >= 1 && !st.rums, `Startwert ${s}: Bahndach`); dach++; }
    const d = T.doeme[0]; assert.ok(d.s > E.DOM && d.s < E.DOM + 200); assert.ok(!T.dinge.some((q) => q.s > d.s - 40 && q.s < d.s + 130), 'Landung frei');
    const st = E.neu({ seed: s, jecke: false }); E.start(st, 0.9); st.s = d.s - 45; st.y = T.h(st.s); st.m = T.m(st.s); st.u = 28; st.pflug.s = st.s - 90; let lang = 0; for (let i = 0; i < 420; i++) { E.schritt(st, { x: 0 }); st.pflug.s = Math.min(st.pflug.s, st.s - 40); lang = Math.max(lang, st.tLuft); } assert.ok(lang > 1.9, `Domsprung nur ${lang.toFixed(1)} s`); dom++;
  }
  assert.ok(schanzen > 20 && dach > 15 && dom === SEEDS.length);
});

test('Könner kommen weiter: Anfänger etwa bis zum Dom, Gute deutlich darüber, jeder Lauf endet', () => {
  const m = {}; for (const art of Object.keys(SPIELER)) { const l = SEEDS.map((s) => fahre(s, art)); m[art] = median(l.map(E.meter)); for (const st of l) { assert.equal(st.phase, 'ende'); assert.ok(st.t < 600 && Number.isFinite(st.s) && st.spitze < 260); } }
  assert.ok(m.anfaenger > 700 && m.anfaenger < 2400, `Anfänger ${m.anfaenger}`); assert.ok(m.gut > m.anfaenger * 1.45, `Gut ${m.gut}`); assert.ok(m.profi > m.gut * 0.95, `Profi ${m.profi}`);
});

test('Wer gar nicht lenkt, kommt nicht weit. Nach einem Rums geht es immer weiter, auch bergauf', () => {
  assert.ok(median(SEEDS.map((s) => { const st = E.neu({ seed: s }); E.start(st, 0.9); while (st.phase === 'fahrt') E.schritt(st, { x: 0 }); return E.meter(st); })) < 900);
  for (const s of SEEDS.slice(0, 10)) { const st = E.neu({ seed: s, jecke: false }), T = st.T; E.start(st, 0.9); let q = 90; while (T.m(q) < 0.05) q++; st.s = q; st.y = T.h(q); st.m = T.m(q); st.u = 5.5; let weg = 0; for (let i = 0; i < 150; i++) { st.pflug.s = -999; E.schritt(st, { x: T.weg(st.s + 10) }); st.pflug.s = st.s - 90; weg = st.s - q; } assert.ok(weg > 24, `nur ${weg.toFixed(0)} m in 2,5 s`); }
});

test('Salto, Bauchklatscher, Seife, Schirm, Schwimmring und Glücksschwein wirken', () => {
  const luft = () => { const st = E.neu({ seed: 5, jecke: false }); E.start(st, 1); while (!(st.luft && st.tLuft > 0.2)) { E.schritt(st, { x: st.T.weg(st.s + 12) }); st.pflug.s = st.s - 90; } return st; };
  let st = luft(); const vy = st.vy; E.schritt(st, { x: 0, runter: true }); assert.ok(st.tauch && st.vy < vy - 5); st = luft(); E.schritt(st, { x: 0, hoch: true }); assert.ok(st.salto > 0);
  const extra = (art) => { const s = E.neu({ seed: 9, jecke: false }); E.start(s, 0.9); s.T.kamelle.push({ s: s.s + 1, x: 0, y: s.y + 0.8, art }); s.T.kamelle.sort((a, b) => a.s - b.s); for (let i = 0; i < 20; i++) E.schritt(s, { x: 0 }); return s; };
  assert.ok(extra('seife').turbo > 2); assert.ok(extra('schirm').schirm > 6); assert.equal(extra('ring').ring, 1); st = extra('schwein'); assert.equal(st.schwein, 1); st.pflug.s = st.s - 3; E.schritt(st, { x: 0 }); assert.equal(st.phase, 'fahrt'); assert.ok(E.abstand(st) > 40 && !st.schwein); st.pflug.s = st.s - 3; E.schritt(st, { x: 0 }); assert.equal(st.phase, 'ende');
});

test('Fast jeder Lauf bekommt ein Blitzerfoto, Jecke lassen sich überholen, gerempelt wird selten', () => {
  const l = SEEDS.map((s) => fahre(s, 'gut', { bis: 1500 })); assert.ok(l.filter((s) => s.blitz).length >= l.length * 0.95); assert.ok(l.reduce((a, s) => a + s.ueberholt, 0) > l.length * 2);
  let r = 0; for (const s of SEEDS.slice(0, 12)) fahre(s, 'gut', { bis: 1500, jeder: (st) => { r += st.ev.filter((e) => e.t === 'rempler').length; } }); assert.ok(r / 12 < 3, `${(r / 12).toFixed(1)} Rempler je 1.500 m`);
});

test('Stadtteile, Stadttor, Dom und Tageswechsel liegen, wo sie hingehören', () => {
  assert.deepEqual(E.VEEDEL.map((v) => v.id), ['ehrenfeld', 'ring', 'altstadt', 'dom', 'bruecke', 'rheinpark']); assert.equal(E.ort(10).id, 'ehrenfeld'); assert.equal(E.ort(E.DOM + 5).id, 'dom'); assert.equal(E.ort(E.RUNDE + 5).runde, 1);
  for (const s of SEEDS) { const T = E.strecke(s); T.bis(E.RUNDE + 1200); assert.equal(E.ort(T.tore[0]).id, 'ring'); assert.equal(T.tore.length, 2); assert.ok(Math.abs(T.weg(T.tore[0])) < 0.9, 'Weg führt durch das Tor'); }
});

test('Der Rhein bleibt überall unter der Fahrbahn, am Dom liegen die Kamelle in der Flugbahn', () => {
  const v = E.VEEDEL.find((o) => o.id === 'bruecke'); for (let i = 0; i < 120; i++) { const T = E.strecke((i * 7919 + 5) >>> 0); T.bis(E.RUNDE * 2 + 300); for (const r of [0, E.RUNDE]) { const ab = r + v.ab, bis = ab + v.lang, y = E.rhein(T, ab, bis); for (let s = ab; s <= bis; s += 1.5) assert.ok(T.h(s) - y(s) > 7.5, `Strecke ${i}, ${s} m`); } }
  for (const tempo of [26, 34, 42]) for (const seed of SEEDS.slice(0, 6)) {
    const T = E.strecke(seed); T.bis(2600); const d = T.doeme[0], st = E.neu({ seed, jecke: false }); E.start(st, 0.9); st.s = d.s - 14; st.y = st.T.h(st.s); st.m = st.T.m(st.s); st.u = tempo; let geholt = 0, dauer = 0;
    for (let i = 0; i < 420 && !(dauer > 1 && !st.luft); i++) { st.pflug.s = st.s - 60; E.schritt(st, { x: 0 }); dauer = Math.max(dauer, st.luft ? st.tLuft : 0); geholt += st.ev.filter((e) => e.t === 'kam' && e.k.dom).length; }
    assert.ok(dauer > 2.6 && geholt > 24, `Tempo ${tempo}: ${dauer.toFixed(1)} s, ${geholt} Kamelle`);
  }
});

test('Aufträge, Büdchen und Spielstand', () => {
  for (const [art, ziel, text, lohn] of E.AUFTRAEGE) { assert.ok(ziel > 0 && lohn > 0 && text.length < 48, text); assert.ok(Number.isFinite(E.wert(E.neu({ seed: 1 }), art))); }
  assert.equal(E.ladeStand('kaputt').figur, 'pitter'); const g = E.ladeStand(JSON.stringify({ rekord: 1234.9, kam: -5, figur: 'gardist', figuren: ['biene', 'quatsch'], schlitten: 'sofa', schlittenDa: ['sofa'], ausr: { seife: 99 }, tag: { d: '2026-12-29', m: 800 }, orte: [0, 7, 'x'], gelernt: ['lenken', 5] }));
  assert.equal(g.rekord, 1234); assert.equal(g.kam, 0); assert.equal(g.figur, 'pitter', 'nicht gekauft'); assert.deepEqual(g.figuren, ['pitter', 'biene']); assert.equal(g.schlitten, 'sofa'); assert.equal(g.ausr.seife, 4); assert.deepEqual(g.tag, { d: '2026-12-29', m: 800 }); assert.deepEqual(g.orte, [0]); assert.deepEqual(g.gelernt, ['lenken']);
  assert.equal(E.tagesSeed('guten-rutsch 2026-12-31'), E.tagesSeed('guten-rutsch 2026-12-31')); assert.notEqual(E.tagesSeed('guten-rutsch 2026-12-31'), E.tagesSeed('guten-rutsch 2027-01-01'));
});
