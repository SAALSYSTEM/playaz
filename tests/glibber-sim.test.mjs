// Glibber – Spielregeln ohne Browser: Welt immer gleich aus dem Seed, Start ohne Hindernisse, Fressen und Wachsen,
// Hindernisse, Stufen, andere Glibber, Wolke = Riesen-Glibber, Nachwachsen, Spielstand. Ein Bot muss jede Welt schaffen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/glibber/engine.js';

const DT = 1 / 30;
function alle(g, x0, y0, x1, y1) { const a = []; E.objekteIn(g, x0, y0, x1, y1, (o) => a.push(o)); return a; }
function lauf(g, sek, dir) { for (let t = 0; t < sek; t += DT) { E.tick(g, DT, dir); } }

function bot(seed, maxSek = 600) {
  const g = E.neueWelt(seed); let ziel = null, neu = 0, seit = 0, steck = 0, lx = 0, ly = 0, ausw = 0, aw = null;
  const sperre = new Set(), stufen = [];
  for (let t = 0; t < maxSek; t += DT) {
    neu -= DT; seit += DT;
    if (ziel && seit > 4) { sperre.add(ziel.id); ziel = null; }
    if (neu <= 0 || !ziel || g.weg.has(ziel.id) || (ziel.t === E.WOLKE && !g.wolken.includes(ziel))) { const z = E.naechstesFutter(g, sperre); if (!z || !ziel || z.id !== ziel.id) seit = 0; ziel = z; neu = 0.5; }
    let dir = { x: 0, y: 0 };
    if (ziel) { const dx = ziel.x - g.p.x, dy = ziel.y - g.p.y, d = Math.hypot(dx, dy) || 1; dir = { x: dx / d, y: dy / d }; }
    if (ausw > 0) { ausw -= DT; dir = aw; }
    steck += DT; if (steck > 1) { if (Math.hypot(g.p.x - lx, g.p.y - ly) < g.p.r * 0.4) { ausw = 0.7; aw = { x: -dir.y, y: dir.x }; } steck = 0; lx = g.p.x; ly = g.p.y; }
    E.tick(g, DT, dir);
    for (const e of g.ev) { if (e.art === 'stufe') stufen.push(e.i); if (e.art === 'riese') return { g, t, stufen }; }
    g.ev.length = 0;
  }
  return { g, t: Infinity, stufen };
}

test('Welt ist aus dem Seed immer gleich, andere Seeds ergeben andere Welten', () => {
  const a = alle(E.neueWelt(5), -800, -800, 800, 800).map((o) => o.id + o.x.toFixed(2));
  const b = alle(E.neueWelt(5), -800, -800, 800, 800).map((o) => o.id + o.x.toFixed(2));
  const c = alle(E.neueWelt(6), -800, -800, 800, 800).map((o) => o.id + o.x.toFixed(2));
  assert.deepEqual(a, b); assert.notDeepEqual(a, c);
  assert.ok(a.length > 300, 'Welt ist zu leer: ' + a.length);
});

test('Start: rundherum Blumen zum Fressen, keine Hindernisse direkt am Glibber', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const g = E.neueWelt(seed), nah = alle(g, -60, -100, 60, 100);
    assert.ok(nah.filter((o) => E.essbar(g.p.r, o.s)).length >= 4, 'zu wenig Futter am Start, Seed ' + seed);
    for (const o of alle(g, -100, -100, 100, 100)) if (o.t >= 2 && o.t !== E.KRISTALL) assert.ok(Math.hypot(o.x, o.y) > 100, 'Hindernis am Start');
  }
});

test('Fressen: kleinere Dinge verschwinden, der Glibber wächst; größere halten ihn auf', () => {
  const g = E.neueWelt(11);
  const blume = alle(g, -150, -150, 150, 150).find((o) => o.t === 0 && E.essbar(g.p.r, o.s));
  const r0 = g.p.r; g.p.x = blume.x - g.p.r - 4; g.p.y = blume.y;
  lauf(g, 0.3, { x: 1, y: 0 });
  assert.ok(g.weg.has(blume.id)); assert.ok(g.p.r > r0); assert.ok(g.happs >= 1);
  assert.ok(g.ev.some((e) => e.art === 'happs' && e.o === blume));
  // Hindernis: ein Haus weit weg suchen, Glibber davor, gegen das Haus laufen
  const g2 = E.neueWelt(11);
  const haus = alle(g2, -4000, -4000, 4000, 4000).find((o) => o.t === 5);
  assert.ok(haus, 'kein Haus in der Welt');
  g2.p.x = haus.x - 60; g2.p.y = haus.y;
  lauf(g2, 2, { x: 1, y: 0 });
  assert.ok(!g2.weg.has(haus.id), 'Haus darf nicht gefressen werden');
  assert.ok(Math.hypot(g2.p.x - haus.x, g2.p.y - haus.y) >= g2.p.r * 0.7 + haus.s * 0.5 - 0.5, 'Glibber steckt im Haus');
});

test('Stufen öffnen sich der Reihe nach, Fortschritt läuft von 0 bis 1', () => {
  let alt = 0;
  for (let r = E.START_R; r < 140; r += 0.5) { const n = E.offeneStufen(r); assert.ok(n >= alt && n - alt <= 1); alt = n; const f = E.fortschritt(r); assert.ok(f >= 0 && f <= 1); }
  assert.equal(E.offeneStufen(E.START_R), 1);
  assert.equal(E.offeneStufen(140), E.STUFEN);
});

test('Bot schafft jede Welt (Wolke gefressen) in angemessener Zeit, alle Stufen kommen vor', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { t, stufen, g } = bot(seed);
    assert.ok(t < 240, `Seed ${seed}: Riesen-Glibber erst nach ${t} s`);
    assert.ok(t > 45, `Seed ${seed}: viel zu schnell (${t.toFixed(0)} s)`);
    assert.deepEqual(stufen, [1, 2, 3, 4, 5, 6], 'Stufen in Reihenfolge');
    assert.ok(g.geschafft); assert.ok(g.felder.size < 800);
  }
});

test('andere Glibber: kleinere kann man fressen, größere schubsen nur', () => {
  const g = E.neueWelt(3); g.p.r = 40; g.offen = E.offeneStufen(40); g.happs = 20;
  g.rivalen.push({ id: 900, x: g.p.x + 50, y: g.p.y, r: 20, vx: 0, vy: 0, farbe: 2, ziel: null, denk: 9, modus: 'futter', stoss: 0 });
  lauf(g, 0.6, { x: 1, y: 0 });
  assert.ok(!g.rivalen.some((q) => q.id === 900), 'kleiner Glibber wurde nicht gefressen');
  assert.ok(g.ev.some((e) => e.art === 'rivale'));
  const g2 = E.neueWelt(3); g2.p.r = 20; g2.happs = 20; g2.rivalTimer = 999;
  g2.rivalen.push({ id: 901, x: g2.p.x + 40, y: g2.p.y, r: 45, vx: 0, vy: 0, farbe: 2, ziel: null, denk: 9, modus: 'futter', stoss: 0 });
  const r0 = g2.p.r; lauf(g2, 0.5, { x: 1, y: 0 });
  assert.ok(g2.ev.some((e) => e.art === 'schubs'), 'kein Schubs');
  assert.ok(g2.p.r >= r0, 'Spieler darf nicht schrumpfen');
  assert.ok(E.dist(g2.p, g2.rivalen[0]) >= g2.p.r + g2.rivalen[0].r - 1, 'Spieler steckt im großen Glibber');
});

test('Wolke fressen macht den Riesen-Glibber genau einmal', () => {
  const g = E.neueWelt(4); g.p.r = 130; g.offen = E.offeneStufen(130);
  g.wolken = [{ id: 'w1', t: E.WOLKE, x: g.p.x + 30, y: g.p.y, s: 112, v: 0 }, { id: 'w2', t: E.WOLKE, x: g.p.x - 30, y: g.p.y, s: 112, v: 0 }];
  E.tick(g, DT, { x: 0, y: 0 });
  assert.equal(g.ev.filter((e) => e.art === 'riese').length, 1);
  assert.ok(g.geschafft);
  assert.equal(g.wolken.filter((w) => w.id.startsWith('w') && (w.id === 'w1' || w.id === 'w2')).length, 0);
});

test('Gefressenes wächst außer Sicht nach', () => {
  const g = E.neueWelt(9);
  const o = alle(g, -150, -150, 150, 150).find((x) => x.t === 0);
  g.weg.set(o.id, { z: 0, x: o.x, y: o.y });
  g.p.x = o.x + 5000; g.zeit = 100;
  E.tick(g, DT); g.pflege = 0; E.tick(g, DT);
  assert.ok(!g.weg.has(o.id));
});

test('Spielstand: Laden ist robust, Lauf wird übernommen, Farben werden der Reihe nach frei', () => {
  assert.deepEqual(E.ladeStand('kaputt'), E.neuerStand());
  assert.deepEqual(E.ladeStand(null), E.neuerStand());
  const s = E.ladeStand(JSON.stringify({ farbe: 7, farben: [0, 3, 99, -1, 'x'], welten: 2, kristalle: 5, rekord: 9999, lauf: { seed: 7, x: 120, y: -40, r: 55.5, happs: 90 } }));
  assert.deepEqual(s.farben, [0, 3]); assert.equal(s.farbe, 0); assert.equal(s.rekord, E.MAX_R);
  const g = E.neueWelt(s.lauf.seed, s.lauf);
  assert.equal(g.p.x, 120); assert.equal(g.p.r, 55.5); assert.equal(g.happs, 90); assert.equal(g.offen, E.offeneStufen(55.5));
  assert.deepEqual(E.laufDaten(g).seed, 7);
  assert.equal(E.farbeFreischalten(s), 1); assert.equal(E.farbeFreischalten(s), 2); assert.equal(E.farbeFreischalten(s), 4);
  for (let i = 0; i < 10; i++) E.farbeFreischalten(s);
  assert.equal(s.farben.length, E.FARBEN_ANZ); assert.equal(E.farbeFreischalten(s), -1);
});
