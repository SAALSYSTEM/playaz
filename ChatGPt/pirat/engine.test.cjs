'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./engine.js');

function duel(round = 1) {
  const s = E.create(() => 0.5);
  s.round = round - 1;
  E.next(s);
  return s;
}
function tick(s, seconds) {
  for (let i = 0; i < Math.round(seconds * 240); i++) E.step(s, 1 / 240);
}
function shot(s, seconds = 0.76) {
  E.startAim(s);
  tick(s, seconds);
  E.fire(s);
  tick(s, 0.8);
}

test('Schneller Tipp verfehlt und unterbricht die Serie', () => {
  const s = duel();
  shot(s);
  assert.equal(s.hits, 1);
  const old = s.enemy;
  shot(s, 0);
  assert.equal(s.enemy, old);
  assert.equal(s.streak, 0);
  assert.equal(s.shots, 2);
});
test('Ladezeit verhindert Doppelschuss', () => {
  const s = duel();
  E.startAim(s);
  E.fire(s);
  E.startAim(s);
  E.fire(s);
  assert.equal(s.shots, 1);
  tick(s, 0.77);
  E.startAim(s);
  assert.equal(s.aim, 0);
});
test('Dritter Treffer macht Extraschaden, fünffacher Punktefaktor ist das Maximum', () => {
  const s = duel();
  s.enemy = 1000;
  s.attack = 200;
  for (let i = 0; i < 6; i++) shot(s);
  assert.equal(s.streak, 6);
  assert.equal(s.enemy, 1000 - 6 * 41 - 2 * 18);
  assert.equal(s.score, 2000);
});
test('Sieg räumt Geschosse auf und erlaubt exakt eine Auswahl', () => {
  const s = duel();
  shot(s);
  shot(s);
  assert.equal(s.mode, 'win');
  assert.equal(s.balls.length, 0);
  tick(s, 2);
  assert.equal(s.mode, 'loot');
  assert.equal(new Set(s.choices).size, 3);
  assert.equal(s.score, 550);
  E.choose(s, 'invalid');
  assert.equal(s.round, 1);
  E.choose(s, 'bolt');
  E.choose(s, 'bolt');
  assert.equal(s.damage, 32);
  assert.equal(s.round, 2);
  assert.equal(s.hp, 100);
  assert.equal(s.mode, 'fight');
});
test('Perfekter Block kontert, früher Block schützt nur, zu früher Block kostet Leben', () => {
  for (const [at, hp, parries] of [
    [3.9, 100, 1],
    [3.6, 100, 0],
    [3, 83, 0],
  ]) {
    const s = duel();
    tick(s, at);
    E.guard(s);
    tick(s, 0.08);
    E.guard(s);
    tick(s, 4.1 - at);
    assert.equal(s.hp, hp);
    assert.equal(s.parries, parries);
    assert.equal(s.enemy, 68 - parries * 20);
  }
});
test('Ein gut getimter Schild fängt den Doppelschuss des Bosses ab', () => {
  const s = duel(3);
  tick(s, 3);
  assert.equal(s.balls.length, 2);
  E.guard(s);
  tick(s, 0.6);
  assert.equal(s.hp, 100);
  assert.equal(s.parries, 1);
  assert.equal(s.balls.length, 0);
});
test('Niederlage stoppt Schaden und Eingaben', () => {
  const s = duel();
  tick(s, 40);
  assert.equal(s.mode, 'over');
  assert.equal(s.hp, 0);
  E.startAim(s);
  E.fire(s);
  E.guard(s);
  assert.equal(s.block, 0);
  assert.equal(s.shots, 0);
  assert.equal(s.balls.length, 0);
});
test('Reparatur und drei Beuteoptionen bleiben bei maximalen Stufen verfügbar', () => {
  const s = duel(14);
  s.levels = { sail: 3, shield: 3, bolt: 8, star: 5 };
  s.hp = 22;
  s.enemy = 1;
  shot(s);
  tick(s, 2);
  assert.deepEqual(s.choices.sort(), ['anchor', 'heart', 'star']);
  E.choose(s, 'heart');
  assert.equal(s.max, 110);
  assert.equal(s.hp, 72);
});
test('Vorhersage berücksichtigt das fahrende Geisterschiff', () => {
  let n = 0;
  for (let i = 0; i < 50; i++) {
    const s = duel(11);
    s.attack = 100;
    tick(s, 0.13 * i);
    E.startAim(s);
    tick(s, 0.56 + 0.01 * (i % 27));
    const gold = E.onTarget(s);
    E.fire(s);
    tick(s, 0.61);
    if (gold) n++;
    assert.equal(s.hits === 1, gold);
  }
  assert.ok(n > 0 && n < 50);
});
