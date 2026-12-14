// Kaperkurs – Regeln, Flugbahn, Abwehr, Geist, Beute, Tagesfahrt, Gleichlauf und Balance (ohne Browser).
// Start: node --test tests/kaperkurs-sim.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/kaperkurs/engine.js';
import { fahrt } from './kaperkurs-bot.mjs';

const takte = (st, n) => { for (let i = 0; i < n && !st.over && st.phase !== 'beute'; i++) { st.ev.length = 0; E.schritt(st); } };
const ruhig = (st) => { st.g.naechster = 1e9; st.treibUhr = 1e9; st.laden = 0; };          // Gegner schießt nicht, kein Treibgut

test('Zug wird zum Schuss: zurückziehen nach links feuert nach rechts, Kraft begrenzt, nach vorn ziehen zählt nicht', () => {
  const a = E.zugZuSchuss(100, -100, 200);
  assert.ok(a.vx > 0 && a.vy > 0 && Math.abs(a.vx - a.vy) <= 1);
  assert.ok(Math.abs(a.kraft - Math.SQRT2 / 2) < 1e-9);
  const b = E.zugZuSchuss(900, -900, 200);
  assert.equal(b.kraft, 1);
  assert.ok(Math.hypot(b.vx, b.vy) <= E.VMAX + 1);
  assert.equal(E.zugZuSchuss(-80, -50, 200), null, 'nach vorn gezogen');
  assert.equal(E.zugZuSchuss(4, 0, 200), null, 'zu kurz');
  const c = E.zugZuSchuss(100, 300, 200);                       // steil nach unten: höchstens leicht abwärts
  assert.ok(c.vy >= -0.26 * Math.hypot(c.vx, c.vy));
});

test('Vorschau stimmt mit dem echten Flug überein, Wind treibt ab', () => {
  const st = E.neu(5); ruhig(st); st.wind = 0;
  const v = E.vorschau(st, 600, 600, 40);
  assert.ok(E.schuss(st, 600, 600));
  const k = st.kugeln[0];
  takte(st, 40);
  assert.ok(Math.abs(k.x - v.at(-2)) < 1e-9 && Math.abs(k.y - v.at(-1)) < 1e-9);
  const ohne = E.neu(5); ruhig(ohne); ohne.wind = 0;
  const mit = E.neu(5); ruhig(mit); mit.wind = 120;
  E.schuss(ohne, 500, 500); E.schuss(mit, 500, 500);
  takte(ohne, 60); takte(mit, 60);
  assert.ok(mit.kugeln[0].x > ohne.kugeln[0].x + 40, 'Rückenwind trägt weiter');
});

test('Nachladen: kein Doppelschuss, ungültige Schüsse werden abgewiesen', () => {
  const st = E.neu(1); ruhig(st); st.laden = 0;
  assert.ok(E.schuss(st, 700, 600));
  assert.equal(E.schuss(st, 700, 600), false);
  assert.equal(E.schuss(E.neu(1), -10, 600), false, 'rückwärts');
  const s2 = E.neu(1); s2.laden = 0;
  assert.equal(E.schuss(s2, 1200, 1200), false, 'zu schnell');
  takte(st, st.ladezeit);
  assert.ok(E.kannSchiessen(st));
});

test('Treffer am Rumpf, Volltreffer in der Mitte, Fehlschuss bricht die Serie', () => {
  const st = E.neu(3); ruhig(st); st.wind = 0; st.laden = 0;
  const g = st.g; g.uhr = 0; const fest = g.x;                 // Gegner wird festgehalten (Uhr auf 0), damit das Ziel genau stimmt
  const flugZu = (x, hoch) => {           // Abschuss suchen, der bei x landet (Höhe 40)
    let lo = E.VMIN, hi = E.VMAX; const w = hoch ? 1.15 : 0.7;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; let px = E.MUENDUNG.x, py = E.MUENDUNG.y, vx = Math.cos(w) * m, vy = Math.sin(w) * m;
      for (let t = 0; t < 400; t++) { vy -= E.G * E.DT; px += vx * E.DT; py += vy * E.DT; if (py <= 40 && vy < 0) break; } if (px < x) lo = m; else hi = m; }
    return [Math.cos(w) * lo, Math.sin(w) * lo];
  };
  const ziel = (x, hoch) => { st.g.uhr = 0; st.laden = 0; const [vx, vy] = flugZu(x, hoch); E.schuss(st, vx, vy); for (let i = 0; i < 200 && st.kugeln.length; i++) { st.g.uhr = 0; st.ev.length = 0; E.schritt(st); } };
  const hp0 = g.hp;
  ziel(fest, true);
  assert.equal(st.voll, 1, 'steiler Schuss in die Mitte = Volltreffer');
  assert.equal(st.treffer, 1);
  assert.ok(g.hp < hp0);
  ziel(fest - 300, false);
  assert.equal(st.serie, 0, 'ins Wasser');
  assert.equal(st.treffer, 1);
});

test('Abwehr holt eine Gegnerkugel im Umkreis, danach lädt die Kartätsche; daneben kostet die Ladung', () => {
  const st = E.neu(9); st.treibUhr = 1e9; st.g.naechster = 1;
  takte(st, 30);
  const k = st.kugeln.find((x) => x.von === -1 && x.alter > 0);
  assert.ok(k, 'Gegner hat gefeuert');
  assert.ok(E.abwehr(st, k.x + 20, k.y - 20));
  assert.equal(st.abwehr, 1);
  takte(st, 1);
  assert.ok(!st.kugeln.includes(k));
  assert.equal(E.kannAbwehren(st), false);
  takte(st, st.kartzeit);
  assert.ok(E.kannAbwehren(st));
  assert.ok(E.abwehr(st, -500, 900), 'daneben');
  assert.equal(st.abwehr, 1);
  assert.equal(E.kannAbwehren(st), false);
});

test('Gegnerkugeln treffen ohne Abwehr, Untergang beendet die Fahrt', () => {
  const st = E.neu(4); st.treibUhr = 1e9;
  takte(st, 60 * 120);
  assert.ok(st.over);
  assert.equal(st.grund, 'gesunken');
  assert.equal(st.hp, 0);
  assert.equal(E.schuss(st, 600, 600), false);
});

test('Geisterbraut: im Geisterzustand fliegen Kugeln durch', () => {
  const st = E.neu(2); st.duell = 1; st.phase = 'beute'; st.wahl = ['kugel', 'lader', 'rohr']; E.waehle(st, 0);
  assert.equal(st.g.name, 'Geisterbraut');
  const gz = E.GEGNER[1].geist;
  st.g.geistUhr = 0; assert.equal(E.geistZustand(st).durch, false);
  st.g.geistUhr = gz[0] + gz[1] + 10; assert.equal(E.geistZustand(st).durch, true);
  st.g.geistUhr = gz[0] + gz[1] + gz[2] + gz[3] + 5; assert.equal(E.geistZustand(st).durch, false, 'Zyklus beginnt neu');
});

test('Beute: drei verschiedene, Zimmermann bei wenig Leben, ausgereizte fehlen, Wirkung stimmt', () => {
  const st = E.neu(8);
  st.phase = 'sinkt'; st.warte = 1; st.hp = 40;
  E.schritt(st);
  assert.equal(st.phase, 'beute');
  assert.equal(new Set(st.wahl).size, 3);
  assert.ok(st.wahl.includes('zimmer'));
  assert.equal(E.waehle(st, 7), false);
  const i = st.wahl.indexOf('zimmer');
  assert.ok(E.waehle(st, i));
  assert.equal(st.hpMax, 110); assert.equal(st.hp, 75); assert.equal(st.duell, 2);
  const s2 = E.neu(8); s2.stufen = { kugel: 3, lader: 3, kart: 2, rohr: 2, brand: 2, kette: 1, doppel: 1 };
  s2.phase = 'sinkt'; s2.warte = 1; E.schritt(s2);
  assert.deepEqual([...s2.wahl].sort(), ['brief', 'zimmer']);
  const s3 = E.neu(8); s3.phase = 'beute'; s3.wahl = ['kugel', 'lader', 'kart'];
  E.waehle(s3, 0); assert.equal(s3.schaden, 1.25);
});

test('Flotte wird stärker: mehr Leben, Salven, Wetter je Runde', () => {
  const st = E.neu(6);
  const hp1 = st.g.hpMax;
  for (let d = 1; d < 10; d++) { st.phase = 'beute'; st.wahl = ['rohr', 'kugel', 'lader']; E.waehle(st, 0); }
  assert.equal(st.duell, 10); assert.equal(st.runde, 3); assert.equal(st.wetter, 'nacht');
  assert.ok(st.g.hpMax > hp1 * 2);
  assert.ok(st.g.salve >= 3);
  assert.deepEqual([0, 1, 2, 3, 4].map(E.wetterFuer), ['ruhig', 'nebel', 'sturm', 'nacht', 'nebel']);
});

test('Tagesfahrt endet nach neun Duellen mit Heimkehr-Bonus', () => {
  const st = E.neu(20261214, true);
  st.duell = 9; st.phase = 'sinkt'; st.warte = 1; st.hp = 60;
  const vor = st.score;
  E.schritt(st);
  assert.ok(st.over); assert.equal(st.grund, 'geschafft');
  assert.equal(st.score - vor, 300);
});

test('Gleichlauf: Züge kodieren, nachspielen ergibt dieselbe Punktzahl, Manipulation fällt auf', () => {
  const st = fahrt(E, { tag: true, seed: 20261214, art: 'gut' });
  assert.ok(st.over && st.score > 0);
  const lauf = { seed: 20261214, zuege: E.kodiere(st.zuege), punkte: st.score };
  assert.deepEqual(E.dekodiere(lauf.zuege).map((z) => z.join()), st.zuege.map((z) => z.join()));
  const r = E.pruefeLauf(lauf);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.punkte, st.score); assert.equal(r.duelle, st.versenkt);
  assert.equal(E.pruefeLauf({ ...lauf, punkte: st.score + 1 }).grund, 'punkte');
  const schief = lauf.zuege.split(';').map((t) => (t[0] === 's' ? t.replace(/\.(\d+)\./, (m, v) => '.' + (Number(v) + 150) + '.') : t)).join(';');
  assert.equal(E.pruefeLauf({ ...lauf, zuege: schief }).ok, false, 'andere Schüsse');
  assert.equal(E.dekodiere('s1.2'), null);
  assert.equal(E.dekodiere('w1.2.3'), null);
  assert.equal(E.dekodiere('q1.2.3'), null);
  assert.equal(E.pruefeLauf({ seed: 1, zuege: 'w5.0', punkte: 1 }).ok, false);
});

test('Spielstand wird bereinigt', () => {
  assert.equal(E.ladeStand('kaputt').rekord, 0);
  const s = E.ladeStand(JSON.stringify({ v: 1, rekord: 500.7, schiffe: [2, 9, 'x'], schiff: 9, dublonen: -3, tag: 5 }));
  assert.equal(s.rekord, 500); assert.deepEqual(s.schiffe, [0, 2]); assert.equal(s.schiff, 0); assert.equal(s.dublonen, 0); assert.equal(s.tag, 0);
});

test('Balance: gute Spieler kommen meist heim, schwache sinken früh, Abwehr lohnt, Können schlägt Blindschüsse', () => {
  const N = 16, q = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const reihe = (o, s0) => Array.from({ length: N }, (_, i) => fahrt(E, { ...o, seed: s0 + i }));
  const gutTag = reihe({ tag: true, art: 'gut' }, 100);
  assert.ok(gutTag.filter((s) => s.grund === 'geschafft').length >= N * 0.6, 'gute Spieler schaffen die Tagesfahrt meistens');
  const anfD = q(reihe({ art: 'anfaenger' }, 300).map((s) => s.versenkt));
  assert.ok(anfD >= 1 && anfD <= 6, 'Anfänger: ein paar Duelle, ' + anfD);
  const gut = reihe({ art: 'gut' }, 300), gutD = q(gut.map((s) => s.versenkt));
  assert.ok(gutD >= 6 && gutD <= 20, 'Gute: deutlich weiter, aber nicht endlos, ' + gutD);
  assert.ok(q(gut.map((s) => s.t)) < 60 * 60 * 8, 'eine gute Fahrt dauert keine Ewigkeit');
  assert.ok(q(reihe({ art: 'gut', ohneAbwehr: true }, 300).map((s) => s.versenkt)) < gutD - 2, 'ohne Abwehr geht es schnell unter');
  // immer derselbe flache Schuss (mit der Streuung eines Daumens) ist kein Ersatz für Zielen mit Vorhalt
  const blindD = q(reihe({ art: 'gut', festerSchuss: [620, 340], streuung: 0.07 }, 300).map((s) => s.versenkt));
  const profiD = q(reihe({ art: 'profi' }, 300).map((s) => s.versenkt));
  assert.ok(blindD <= gutD + 2, `Blindschuss ${blindD} höchstens so gut wie gutes Zielen ${gutD}`);
  assert.ok(profiD > blindD, `Profis ${profiD} schlagen den Blindschuss ${blindD}`);
});
