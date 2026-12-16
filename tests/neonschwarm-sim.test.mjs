// Neonschwarm – Regeln ohne Browser: Level-Aufbau, Determinismus, jedes Level schaffbar, Upgrades, Spielstand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/neonschwarm/engine.js';
import { spiele, botEingabe } from '../tools/neonschwarm-bot.mjs';

test('90 Level: 2–4 Wellen, Wächter in Level x5, Boss in x0, Startausrüstung ab Level 8 (höchstens 5)', () => {
  for (let n = 1; n <= E.LEVELS; n++) {
    const l = E.level(n);
    assert.ok(l.wellen.length >= 2 && l.wellen.length <= 4, 'Wellen ' + n);
    for (const w of l.wellen) for (const r of w.reihen) for (const t of r) assert.ok(E.ALIENS[t], t);
    assert.equal(!!l.boss, n % 5 === 0, 'Boss ' + n);
    if (l.boss) assert.equal(l.boss.gross, n % 10 === 0);
    const st = E.neu({ lvl: n, seed: 1 });
    assert.equal(st.startWahl, Math.min(5, Math.floor((n - 1) / 7)));
    assert.equal(st.phase, st.startWahl ? 'wahl' : 'kampf');
  }
});

test('Gleicher Startwert + gleiche Eingaben = gleiches Spiel', () => {
  const a = spiele({ lvl: 12, seed: 99 }), b = spiele({ lvl: 12, seed: 99 });
  assert.equal(a.score, b.score); assert.equal(a.tick, b.tick); assert.equal(a.treffer, b.treffer);
});

test('Jedes Level ist schaffbar und endet in vernünftiger Zeit (unverwundbarer Prüf-Pilot)', () => {
  for (let n = 1; n <= E.LEVELS; n++) {
    const st = spiele({ lvl: n, seed: n * 3, gott: true }, { maxSek: 300 });
    assert.equal(st.phase, 'geschafft', `Level ${n} nach ${st.t.toFixed(0)} s in Phase ${st.phase}`);
    assert.ok(st.t < 200, `Level ${n} dauert ${st.t.toFixed(0)} s`);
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
  assert.ok(st.welleNr >= 6, 'Pilot kommt in Endlos weit: ' + st.welleNr);
  assert.ok(st.bosseBesiegt >= 1);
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

test('Level 1–30 bleiben wie bisher; ab Sektor 4 kommt je Sektor ein neuer Gegner dazu', () => {
  for (let n = 1; n <= 30; n++) {
    const l = E.level(n);
    assert.equal(l.d, (n - 1) / 29);
    for (const w of l.wellen) for (const r of w.reihen) for (const t of r) assert.ok(['cyan', 'red', 'magenta', 'green'].includes(t), `Level ${n}: ${t}`);
  }
  E.NEUE.forEach((typ, i) => {
    const sektor = 3 + i, arten = new Set();
    for (let n = sektor * 10 + 1; n <= sektor * 10 + 10; n++) for (const w of E.level(n).wellen) for (const r of w.reihen) for (const t of r) arten.add(t);
    assert.ok(arten.has(typ), `Sektor ${sektor + 1} bringt ${typ}`);
    for (const spaeter of E.NEUE.slice(i + 1)) assert.ok(!arten.has(spaeter), `${spaeter} noch nicht in Sektor ${sektor + 1}`);
    assert.equal(E.SEKTOREN[sektor].neu, typ);
  });
  assert.deepEqual(E.SEKTOREN.slice(3).map((s) => s.bild), ['frost', 'frost', 'sonne', 'sonne', 'thron', 'thron']);
  const k = new Set(); for (let w = 36; w <= 39; w++) for (const r of E.endlosWelle(w).reihen) for (const t of r) k.add(t);
  assert.ok(k.has('brut') || k.has('strahler'), 'Endlos bringt die neuen Gegner');
  assert.equal(E.endlosWelle(10).boss.bild, 'frost'); assert.equal(E.endlosWelle(20).boss.bild, 'thron');
});

// Hilfe: ein Spiel mit genau einem Gegner einer Art in der Formation
function mitGegner(typ, extra = {}) {
  const st = E.neu({ modus: 'endlos', seed: 9 });
  st.start = 0; st.sturzT = 999; st.schussT = 999;
  st.gegner = [{ id: 999, typ, hp: E.ALIENS[typ].hp, maxHp: E.ALIENS[typ].hp, sx: 0, sy: 1, x: 180, y: 130, zustand: 'form', t: 0, flash: 0, schuesse: 0, ...extra }];
  return st;
}

test('Schildkäfer: gerade Schüsse prallen ab, bis der Schild bricht; schräge Schüsse treffen sofort', () => {
  const st = mitGegner('schild', { schild: 3, maxSchild: 3 });
  const g = st.gegner[0];
  st.p.feuer = 99;
  for (let i = 0; i < 2; i++) { st.schuesse.push({ x: g.x, y: g.y + 30, vx: 0, vy: -600, dmg: 1, durch: 0, hit: [] }); for (let n = 0; n < 6; n++) E.step(st, {}); }
  assert.equal(g.hp, 4); assert.equal(g.schild, 1);
  st.schuesse.push({ x: g.x, y: g.y + 30, vx: 120, vy: -590, dmg: 1, durch: 0, hit: [] });
  for (let n = 0; n < 4; n++) E.step(st, {});
  assert.equal(g.hp, 3, 'Fächerschuss kommt am Schild vorbei');
  st.schuesse.push({ x: g.x, y: g.y + 30, vx: 0, vy: -600, dmg: 1, durch: 0, hit: [] });
  for (let n = 0; n < 6; n++) E.step(st, {});
  assert.equal(g.schild, 0); assert.equal(st.schildeGebrochen, 1);
});

test('Teiler platzt in zwei Hälften; Minenleger legt Minen, die man abschießen kann und die treffen', () => {
  const st = mitGegner('teiler', { hp: 1, maxHp: 1 });
  st.p.feuer = 99;
  st.schuesse.push({ x: 180, y: 160, vx: 0, vy: -600, dmg: 1, durch: 0, hit: [] });
  for (let n = 0; n < 5; n++) E.step(st, {});
  assert.equal(st.gegner.filter((g) => g.typ === 'teilchen').length, 2);

  const m = mitGegner('minen', { faehig: 0.01 });
  m.p.feuer = 99;
  E.step(m, {}); E.step(m, {});
  assert.equal(m.minen.length, 1);
  const mine = m.minen[0];
  m.schuesse.push({ x: mine.x, y: mine.y + 20, vx: 0, vy: -600, dmg: 2, durch: 0, hit: [] });
  for (let n = 0; n < 4; n++) E.step(m, {});
  assert.equal(m.minen.length, 0, 'Mine abgeschossen');
  m.minen.push({ x: m.p.x, y: m.p.y, vy: 0, hp: 2, t: 0 });
  E.step(m, {});
  assert.equal(m.p.hp, 2, 'Mine trifft');
});

test('Phantom verschwindet, ist dabei nicht zu treffen, und taucht im Sturzflug wieder auf', () => {
  const st = mitGegner('phantom', { faehig: 0.01 });
  st.p.feuer = 99;
  E.step(st, {}); E.step(st, {});
  const g = st.gegner[0];
  assert.equal(g.zustand, 'blink');
  st.schuesse.push({ x: g.x, y: g.y, vx: 0, vy: 0, dmg: 5, durch: 0, hit: [] });
  E.step(st, {});
  assert.equal(g.hp, 2, 'unsichtbar = kein Treffer');
  for (let n = 0; n < 40; n++) E.step(st, {});
  assert.equal(g.zustand, 'sturz');
  assert.ok(Math.abs(g.y - g.zy) < 40);
});

test('Strahler: Warnlinie, dann Strahl – wer darunter steht, wird getroffen', () => {
  const st = mitGegner('strahler', { faehig: 0.01 });
  st.p.feuer = 99;
  st.p.x = 180;
  E.step(st, { x: 180, y: 560 });
  assert.ok(st.gegner[0].laser, 'lädt');
  for (let n = 0; n < 50; n++) E.step(st, { x: 180, y: 560 });
  assert.equal(st.p.hp, 3, 'Warnlinie tut nichts');
  for (let n = 0; n < 20; n++) E.step(st, { x: 180 + st.gegner[0].x - 180, y: 560 });
  assert.equal(st.p.hp, 2, 'Strahl trifft');
});

test('Brutmutter heilt Nachbarn und setzt Drohnen aus', () => {
  const st = mitGegner('brut', { faehig: 0.01 });
  st.gegner.push({ id: 5, typ: 'magenta', hp: 1, maxHp: 3, sx: 1, sy: 1, x: 220, y: 130, zustand: 'form', t: 0, flash: 0, schuesse: 0 });
  st.p.feuer = 99;
  E.step(st, {});
  assert.ok(st.gegner.find((g) => g.id === 5).hp > 1, 'geheilt');
  st.gegner[0].faehig = 0.01;
  E.step(st, {});
  assert.equal(st.gegner.filter((g) => g.typ === 'brutling').length, 2);
});

test('Neue Bosse: eigene Grafik, Kern und Angriffe; besiegbar', () => {
  for (const [lvl, bild] of [[40, 'frost'], [60, 'sonne'], [90, 'thron'], [35, 'frost'], [85, 'thron']]) {
    const st = E.neu({ lvl, seed: 2, gott: true });
    st.startWahl = 0; st.phase = 'kampf'; st.welleNr = st.wellenGesamt - 2; st.gegner = [];
    E.step(st, {});
    E.waehle(st, 0);
    assert.ok(st.boss, 'Boss da ' + lvl); assert.equal(st.boss.bild, bild);
    let kugeln = 0, minen = 0;
    for (let n = 0; n < 60 * 12; n++) { E.step(st, {}); kugeln = Math.max(kugeln, st.kugeln.length); minen = Math.max(minen, st.minen.length); }
    assert.ok(kugeln > 5, 'schießt ' + lvl);
    if (bild === 'sonne') assert.ok(minen > 0, 'Sonnenschlund legt Minen');
    const done = spiele({ lvl, seed: 4, gott: true }, { maxSek: 300 });
    assert.equal(done.phase, 'geschafft', 'Level ' + lvl);
  }
});
