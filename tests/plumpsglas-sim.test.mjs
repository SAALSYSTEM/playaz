// Plumpsglas – Regeln und Physik: Verschmelzen, Punkte, Kombo, Regenbogen, Glas voll, Ruhe im Stapel,
// Grenzen, Gleichlauf (Nachspielen, Speichern/Laden) und Schwierigkeit (Bot-Läufe).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/plumpsglas/engine.js';

function lauf(st, sek) { const ev = []; for (let i = 0; i < sek * 60 && !st.over; i++) ev.push(...E.schritt(st)); return ev; }
function setze(st, s, x, y) { const b = { id: st.nid++, s, x, y, vx: 0, vy: 0, r: E.TIERE[s].r, r0: E.TIERE[s].r, g: 1, age: 5, ang: 0, w: 0, px: x, py: y }; st.bodies.push(b); return b; }

// Einfacher Bot: wirft auf das höchste gleiche Tier, sonst zufällig
function bot(seed, schlau = true, alle = 40) {
  const st = E.neu(seed); let r = seed >>> 0;
  const rand = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  let fehler = null;
  while (!st.over && st.t < 60 * 60 * 30) {
    if (E.bereit(st) && st.t % alle === 0) {
      let x = E.W * rand();
      if (schlau) { let z = null; for (const b of st.bodies) if (b.s === st.held && (!z || b.y < z.y)) z = b; if (z) x = z.x + (rand() - 0.5) * 6; }
      E.abwerfen(st, x);
    }
    E.schritt(st);
    for (const b of st.bodies) {
      if (!Number.isFinite(b.x + b.y + b.vx + b.vy)) fehler = 'NaN';
      if (b.x < b.r - 0.01 || b.x > E.W - b.r + 0.01 || b.y > E.H - b.r + 0.01) fehler = fehler || `außerhalb: Stufe ${b.s} bei ${b.x.toFixed(2)}/${b.y.toFixed(2)}`;
    }
  }
  return { st, fehler };
}

test('Grundwerte: 11 Tiere, Größen steigen, Punkte 1…55, nur Küken bis Katze fallen', () => {
  assert.equal(E.TIERE.length, 11);
  for (let i = 1; i < E.TIERE.length; i++) assert.ok(E.TIERE[i].r > E.TIERE[i - 1].r);
  assert.deepEqual(E.PUNKTE.slice(1, 4), [1, 3, 6]);
  assert.equal(E.PUNKTE[10], 55);
  assert.ok(E.TIERE[10].r * 2 < E.W, 'Einhorn passt ins Glas');
  const st = E.neu(7), gesehen = new Set();
  for (let i = 0; i < 400; i++) { st.cool = 0; E.abwerfen(st, 180); gesehen.add(st.held); st.bodies = []; }
  assert.deepEqual([...gesehen].sort(), [0, 1, 2, 3, 4]);
  const st2 = E.neu(3); const erste = [st2.held, st2.next];
  assert.ok(erste.every((s) => s <= 1), 'die ersten Würfe sind klein');
});

test('Abwerfen: Abklingzeit, Rand, Rundung, Züge werden aufgeschrieben', () => {
  const st = E.neu(1);
  assert.ok(E.abwerfen(st, -50));
  assert.equal(st.bodies[0].x, E.TIERE[st.bodies[0].s].r);
  assert.equal(E.abwerfen(st, 100), false, 'Abklingzeit');
  lauf(st, E.COOLDOWN + 0.05);
  assert.ok(E.abwerfen(st, 123.456));
  assert.equal(st.bodies[1].x, 123.5);
  assert.equal(st.zuege.length, 2);
});

test('Zwei gleiche plumpsen zusammen: nächstes Tier, Punkte, wächst, Bestwert', () => {
  const st = E.neu(1); st.bodies = [];
  setze(st, 3, 150, E.H - 35); setze(st, 3, 150 + 69, E.H - 35);
  const ev = lauf(st, 0.5);
  const p = ev.filter((e) => e.t === 'plumps');
  assert.equal(p.length, 1);
  assert.equal(st.bodies.length, 1);
  assert.equal(st.bodies[0].s, 4);
  assert.equal(st.score, E.PUNKTE[4]);
  assert.equal(st.best, 4);
  assert.ok(p[0].neuBest);
  assert.ok(Math.abs(st.bodies[0].r - E.TIERE[4].r) < 1e-9, 'auf volle Größe gewachsen');
});

test('Kettenreaktion zählt als Kombo und bringt Bonus', () => {
  const st = E.neu(1); st.bodies = [];
  // Hase + Hase -> Katze, auf der schon eine Katze liegt -> Fuchs
  setze(st, 3, 152, E.H - 35); setze(st, 3, 218, E.H - 35);
  setze(st, 4, 185, E.H - 35 - Math.sqrt(77 * 77 - 35 * 35));
  const ev = lauf(st, 2).filter((e) => e.t === 'plumps');
  assert.equal(ev.length, 2);
  assert.equal(ev[1].kombo, 2);
  assert.equal(st.bodies.length, 1);
  assert.equal(st.bodies[0].s, 5);
  assert.equal(st.score, E.PUNKTE[4] + E.PUNKTE[5] + Math.floor(E.PUNKTE[5] * 0.5));
});

test('Zwei Einhörner werden zum Regenbogen', () => {
  const st = E.neu(1); st.bodies = [];
  setze(st, 10, 111, E.H - 111); setze(st, 10, 111 + 221, E.H - 111);
  const ev = lauf(st, 0.5);
  assert.ok(ev.some((e) => e.t === 'regenbogen'));
  assert.equal(st.bodies.length, 0);
  assert.equal(st.score, E.REGENBOGEN);
  assert.equal(st.regenbogen, 1);
});

test('Glas voll erst nach Schonzeit und Dauer über dem Rand', () => {
  const st = E.neu(1); st.bodies = [];
  // Turm aus verschiedenen Tieren bis über den Rand (keine gleichen Nachbarn)
  const reihe = [9, 8, 9, 8, 9];
  let y = E.H;
  for (const s of reihe) { const r = E.TIERE[s].r; setze(st, s, 180, y - r); y -= 2 * r; }
  let voll = false, t = 0;
  for (; t < 60 * 6 && !voll; t++) voll = E.schritt(st).some((e) => e.t === 'voll');
  assert.ok(voll, 'Glas voll');
  assert.ok(t / 60 >= E.VOLL - 0.05, 'nicht sofort');
  assert.deepEqual(E.schritt(st), [], 'danach passiert nichts mehr');
  // frisch abgeworfenes Tier über dem Rand löst nichts aus
  const s2 = E.neu(2); E.abwerfen(s2, 180);
  lauf(s2, 0.9);
  assert.equal(s2.danger, 0);
});

test('Ruhe: ein Stapel kommt zur Ruhe und zittert nicht', () => {
  const st = E.neu(11);
  for (let i = 0; i < 25; i++) { E.abwerfen(st, 20 + ((i * 97) % 320)); lauf(st, 0.6); }
  lauf(st, 6);
  const v = Math.max(...st.bodies.map((b) => Math.hypot(b.vx, b.vy)));
  assert.ok(v < 8, 'Restbewegung ' + v.toFixed(2));
});

test('Bot-Läufe: nie NaN, nie außerhalb, Spiel endet, Schwierigkeit passt', () => {
  const ergebnisse = [];
  for (let seed = 1; seed <= 10; seed++) {
    for (const schlau of [true, false]) {
      const { st, fehler } = bot(seed, schlau);
      assert.equal(fehler, null, `Seed ${seed}`);
      assert.ok(st.over, 'Glas wird irgendwann voll');
      ergebnisse.push({ schlau, best: st.best, score: st.score });
    }
  }
  const zufall = ergebnisse.filter((e) => !e.schlau);
  // Zufälliges Werfen schafft nie das Einhorn, kommt aber mindestens bis zum Fuchs; gezieltes Werfen bis zum Löwen
  assert.ok(zufall.every((e) => e.best <= 9 && e.best >= 5), JSON.stringify(zufall));
  assert.ok(ergebnisse.filter((e) => e.schlau).every((e) => e.best >= 7), JSON.stringify(ergebnisse));
});

test('Tagesglas: Prüfung spielt den Lauf exakt nach, Betrug fällt auf', () => {
  const st = E.neu(20261213, E.TAG_LIMIT); let r = 5;
  const rand = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  while (!st.over) { if (E.bereit(st) && st.t % 37 === 0) E.abwerfen(st, E.W * rand()); E.schritt(st); }
  const lauf = { seed: 20261213, zuege: E.kodiere(st.zuege), punkte: st.score };
  const p = E.pruefeLauf(lauf);
  assert.ok(p.ok, JSON.stringify(p));
  assert.equal(p.punkte, st.score); assert.equal(p.best, st.best); assert.equal(p.takte, st.t);
  assert.deepEqual(E.dekodiere(lauf.zuege), st.zuege, 'Kodierung verlustfrei');
  assert.equal(E.pruefeLauf({ ...lauf, punkte: st.score + 1 }).grund, 'punkte');
  assert.equal(E.pruefeLauf({ ...lauf, seed: 20261212 }).ok, false, 'andere Tiere am anderen Tag');
  const z = lauf.zuege.split(';'); z[3] = '1.' + z[3].split('.')[1];       // zu früh nach dem vorigen Zug
  assert.equal(E.pruefeLauf({ ...lauf, zuege: z.join(';') }).grund, 'zug');
  assert.equal(E.pruefeLauf({ ...lauf, zuege: 'kaputt' }).grund, 'zuege');
  assert.equal(E.dekodiere('5.9999'), null, 'außerhalb des Glases');
});

test('Tagesglas: nach 15 Minuten wird gewertet; gleicher Tag = gleiche Tiere', () => {
  const st = E.neu(20261213, E.TAG_LIMIT);
  let ev = [];
  while (!st.over) ev = E.schritt(st);
  assert.equal(ev[0].t, 'zeit'); assert.ok(st.zeit); assert.equal(st.t, E.TAG_LIMIT);
  const a = E.neu(20261213), b = E.neu(20261213), folge = (x) => { const f = []; for (let i = 0; i < 30; i++) { x.cool = 0; f.push(x.held); E.abwerfen(x, 180); x.bodies = []; } return f; };
  assert.deepEqual(folge(a), folge(b));
  assert.equal(E.berlinTag(new Date('2026-12-13T23:30:00Z')), 20261214, 'Berliner Zeit');
});

test('Speichern und Laden mitten im Spiel: Fortsetzung identisch', () => {
  const a = E.neu(9);
  for (let i = 0; i < 30; i++) { E.abwerfen(a, 30 + ((i * 53) % 300)); lauf(a, 0.55); }
  const json = JSON.stringify(E.sichern(a));
  const b = E.laden(JSON.parse(json));
  assert.ok(b);
  for (let i = 0; i < 20; i++) { E.abwerfen(a, 40 + i * 13); E.abwerfen(b, 40 + i * 13); lauf(a, 0.6); lauf(b, 0.6); }
  assert.equal(b.score, a.score);
  assert.deepEqual(b.bodies.map((x) => [x.s, x.x, x.y]), a.bodies.map((x) => [x.s, x.x, x.y]));
  assert.equal(E.laden({ v: 1, bodies: [[1, 99, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0]] }), null, 'kaputter Stand wird abgelehnt');
  assert.equal(E.laden(null), null);
});

test('Spielstand: streng geprüft, Standardwerte', () => {
  assert.deepEqual(E.ladeStand('kaputt'), { v: 1, rekord: 0, spiele: 0, best: 0, regenbogen: 0, musik: true, lauf: null, tag: 0, tagBest: 0, tageslauf: null });
  const s = E.ladeStand(JSON.stringify({ v: 1, rekord: 1234.7, spiele: -3, best: 99, musik: false }));
  assert.equal(s.rekord, 1234); assert.equal(s.spiele, 0); assert.equal(s.best, 10); assert.equal(s.musik, false);
});
