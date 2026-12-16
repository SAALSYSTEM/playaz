// Neonschwarm – Regeln ohne Browser: Level-Aufbau, Determinismus, jedes Level schaffbar, Upgrades, Spielstand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/neonschwarm/engine.js';
import { spiele, botEingabe } from '../tools/neonschwarm-bot.mjs';

test('30 Level: 2–4 Wellen, Wächter in Level 5/15/25, Boss in 10/20/30, Startausrüstung ab Level 8', () => {
  for (let n = 1; n <= E.LEVELS; n++) {
    const l = E.level(n);
    assert.ok(l.wellen.length >= 2 && l.wellen.length <= 4, 'Wellen ' + n);
    for (const w of l.wellen) for (const r of w.reihen) for (const t of r) assert.ok(E.ALIENS[t], t);
    assert.equal(!!l.boss, n % 5 === 0, 'Boss ' + n);
    if (l.boss) assert.equal(l.boss.gross, n % 10 === 0);
    const st = E.neu({ lvl: n, seed: 1 });
    assert.equal(st.startWahl, Math.floor((n - 1) / 7));
    assert.equal(st.phase, st.startWahl ? 'wahl' : 'kampf');
  }
});

test('Gleicher Startwert + gleiche Eingaben = gleiches Spiel', () => {
  const a = spiele({ lvl: 12, seed: 99 }), b = spiele({ lvl: 12, seed: 99 });
  assert.equal(a.score, b.score); assert.equal(a.tick, b.tick); assert.equal(a.treffer, b.treffer);
});

test('Jedes Level ist schaffbar und endet in vernünftiger Zeit (unverwundbarer Prüf-Pilot)', () => {
  for (let n = 1; n <= E.LEVELS; n++) {
    const st = spiele({ lvl: n, seed: n * 3, gott: true }, { maxSek: 240 });
    assert.equal(st.phase, 'geschafft', `Level ${n} nach ${st.t.toFixed(0)} s in Phase ${st.phase}`);
    assert.ok(st.t < 150, `Level ${n} dauert ${st.t.toFixed(0)} s`);
  }
});

test('Schwierigkeit steigt: der Prüf-Pilot schafft Sektor 1 fast immer, spätere Level kosten mehr Treffer', () => {
  let ok1 = 0, treffer1 = 0, treffer3 = 0;
  for (let n = 1; n <= 10; n++) { const st = spiele({ lvl: n, seed: n }); if (st.phase === 'geschafft') ok1++; treffer1 += st.treffer; }
  for (let n = 21; n <= 30; n++) treffer3 += spiele({ lvl: n, seed: n }).treffer;
  assert.ok(ok1 >= 9, 'Sektor 1 geschafft: ' + ok1);
  assert.ok(treffer3 > treffer1, `Treffer Sektor 1: ${treffer1}, Sektor 3: ${treffer3}`);
});

test('Endlos: Bosse alle 5 Wellen, wird immer schwerer', () => {
  assert.ok(E.endlosWelle(5).boss && !E.endlosWelle(5).boss.gross);
  assert.ok(E.endlosWelle(10).boss.gross);
  assert.ok(!E.endlosWelle(7).boss);
  assert.ok(E.endlosWelle(41).kugel > E.endlosWelle(21).kugel);
  const st = spiele({ modus: 'endlos', seed: 4, bisWelle: 12 }, { maxSek: 900 });
  assert.ok(st.welleNr >= 10, 'Pilot kommt in Endlos weit: ' + st.welleNr);
  assert.ok(st.bosseBesiegt >= 2);
});

test('Upgrade-Angebot: drei verschiedene, nichts Volles, Reparatur nur mit Schaden', () => {
  const st = E.neu({ modus: 'endlos', seed: 7 });
  for (let i = 0; i < 200; i++) {
    const a = E.angebot(st);
    assert.equal(a.length, 3); const echt = a.filter((x) => x !== 'bonus'); assert.equal(new Set(echt).size, echt.length);
    for (const k of a) if (k !== 'bonus' && k !== 'reparatur') assert.ok(st.up[k] < E.UPGRADES[k].max, k);
    assert.ok(!a.includes('reparatur'));
  }
  st.p.hp = 1;
  assert.equal(E.angebot(st)[0], 'reparatur');
  // alles voll → Sternenstaub
  for (const [k, u] of Object.entries(E.UPGRADES)) if (u.max < 90) st.up[k] = u.max;
  st.p.hp = st.p.maxHp;
  assert.deepEqual(E.angebot(st), ['bonus', 'bonus', 'bonus']);
});

test('Wahl wendet Upgrades an: Schild erhöht Maximum, Fächer mehr Schüsse', () => {
  const st = E.neu({ modus: 'endlos', seed: 1, gott: true });
  st.gegner = []; E.step(st, {});
  assert.equal(st.phase, 'wahl');
  st.angebot = ['schild', 'facher', 'tempo'];
  E.waehle(st, 0);
  assert.equal(st.p.maxHp, 4); assert.equal(st.p.hp, 4);
  assert.equal(st.phase, 'kampf'); assert.equal(st.welleNr, 1);
  st.up.facher = 4; st.p.feuer = 0; st.schuesse = [];
  E.step(st, {});
  assert.equal(st.schuesse.length, 5);
});

test('Nova räumt Kugeln ab und trifft alle Gegner', () => {
  const st = E.neu({ lvl: 1, seed: 3 });
  for (let i = 0; i < 400; i++) E.step(st, botEingabe(st));
  st.kugeln.push({ x: 100, y: 300, vx: 0, vy: 0, r: 5 });
  const vorher = st.gegner.filter((g) => g.zustand !== 'warten' && g.y > -10).length;
  st.nova = 1;
  E.step(st, { nova: true });
  assert.equal(st.kugeln.length, 0); assert.equal(st.novas, 1);
  assert.ok(st.gegner.length < vorher || vorher === 0);
});

test('Treffer kostet Schild, Schutzzeit verhindert Doppeltreffer, 0 Schild = zerstört', () => {
  const st = E.neu({ lvl: 1, seed: 3 });
  st.start = 0;
  st.kugeln.push({ x: st.p.x, y: st.p.y, vx: 0, vy: 0, r: 5 }, { x: st.p.x, y: st.p.y, vx: 0, vy: 0, r: 5 });
  E.step(st, {});
  assert.equal(st.p.hp, 2); assert.equal(st.treffer, 1);
  st.p.inv = 0; st.p.hp = 1;
  st.kugeln.push({ x: st.p.x, y: st.p.y, vx: 0, vy: 0, r: 5 });
  E.step(st, {});
  assert.equal(st.phase, 'zerstoert');
});

test('Sterne: 3 ohne Treffer, 2 mit einem, sonst 1', () => {
  const st = E.neu({ lvl: 1, seed: 1 });
  st.phase = 'geschafft';
  st.treffer = 0; assert.equal(E.sterne(st), 3);
  st.treffer = 1; assert.equal(E.sterne(st), 2);
  st.treffer = 4; assert.equal(E.sterne(st), 1);
});

test('Spielstand: kaputte oder fremde Daten werden bereinigt', () => {
  const s = E.ladeStand(JSON.stringify({ sterne: { 1: 3, 2: 9, 99: 2, x: 1 }, best: { 1: 500, 2: -4 }, rekord: 'abc', welle: 7, musik: false, awards: ['erster', 5] }));
  assert.deepEqual(s.sterne, { 1: 3 }); assert.deepEqual(s.best, { 1: 500 });
  assert.equal(s.rekord, 0); assert.equal(s.welle, 7); assert.equal(s.musik, false); assert.deepEqual(s.awards, ['erster']);
  assert.deepEqual(E.ladeStand('{kaputt').sterne, {});
  assert.equal(E.freigeschaltet({ sterne: { 1: 1, 2: 2, 3: 1 } }), 4);
  assert.equal(E.freigeschaltet({ sterne: {} }), 1);
});

test('Der Schwarm wächst mit: mehr Upgrades = mehr Druck, spätere Wellen = mehr Panzerung, Seitenschüsse schwächer', () => {
  const st = E.neu({ modus: 'endlos', seed: 5, gott: true });
  assert.equal(st.druck, 1);
  st.up.facher = 4; st.up.tempo = 3;
  st.gegner = []; E.step(st, {}); E.waehle(st, 0);
  assert.ok(st.druck > 1.6, 'Druck ' + st.druck);
  assert.ok(st.panzer > 1);
  st.p.feuer = 0; st.schuesse = []; st.up.facher = 4; st.up.plasma = 0;
  E.step(st, {});
  const dmg = st.schuesse.filter((s) => s.art !== 'd').map((s) => s.dmg).sort();
  assert.deepEqual(dmg, [0.5, 0.5, 0.5, 0.5, 1]);
  const l1 = E.neu({ lvl: 1, seed: 1 }), l25 = E.neu({ lvl: 26, seed: 1 });
  assert.ok(Math.max(...l25.gegner.map((g) => g.maxHp)) > Math.max(...l1.gegner.map((g) => g.maxHp)));
});
