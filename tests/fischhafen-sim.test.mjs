// Fischhafen – Spielregeln ohne Browser: erster Fang, Lieferung, Doppeltipps, Ausbauten, Förderband, Spielstand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/fischhafen/engine.js';

const laufe = (g, sek, dt = 1 / 60) => { for (let t = 0; t < sek; t += dt) E.tick(g, dt); };
const bis = (g, ok, max = 30) => { let t = 0; while (!ok() && t < max) { E.tick(g, 1 / 60); t += 1 / 60; } assert.ok(ok(), 'Zustand nicht erreicht'); return t; };
const runde = (g) => { assert.ok(E.tippeWinde(g)); bis(g, () => g.phase === 'voll'); assert.ok(E.tippeGast(g)); bis(g, () => g.phase === 'bereit'); };

test('erster Fang mit 4 Portionen in deutlich unter 10 Sekunden', () => {
  const g = E.neuesSpiel();
  assert.equal(g.phase, 'bereit');
  assert.ok(E.tippeWinde(g));
  const t = bis(g, () => g.phase === 'voll');
  assert.ok(t < 7, 'Fang dauert ' + t.toFixed(2) + ' s');
  assert.equal(g.stapel, 4);
  assert.equal(g.faenge, 1);
  const ev = E.holeEvents(g).map((e) => e.typ);
  assert.deepEqual(ev.filter((x) => x === 'portion').length, 4);
  assert.ok(ev.includes('winken'));
});

test('Lieferung: je Portion genau eine Münze, danach ist die Winde wieder bereit', () => {
  const g = E.neuesSpiel();
  E.tippeWinde(g); bis(g, () => g.phase === 'voll'); E.holeEvents(g);
  assert.ok(E.tippeGast(g));
  bis(g, () => g.phase === 'bereit');
  assert.equal(g.muenzen, 4); assert.equal(g.stapel, 0); assert.equal(g.verkauft, 4);
  assert.equal(E.holeEvents(g).filter((e) => e.typ === 'muenze').length, 4);
});

test('Doppel- und Dauertippen bricht nichts ab und zahlt nichts doppelt', () => {
  const g = E.neuesSpiel();
  assert.ok(E.tippeWinde(g));
  for (let i = 0; i < 40; i++) { assert.equal(E.tippeWinde(g), false); assert.equal(E.tippeGast(g), false); E.tick(g, 0.02); }
  bis(g, () => g.phase === 'voll');
  assert.ok(E.tippeGast(g));
  for (let i = 0; i < 200; i++) { E.tippeGast(g); E.tippeWinde(g); E.naechsteAktion(g); E.tick(g, 0.01); if (g.phase === 'bereit') break; }
  bis(g, () => g.phase === 'bereit' || g.phase === 'fang');
  assert.equal(g.muenzen, 4);
  assert.equal(g.verkauft, 4);
});

test('Gast vor dem Fang antippen macht nichts', () => {
  const g = E.neuesSpiel();
  assert.equal(E.tippeGast(g), false);
  assert.equal(g.phase, 'bereit');
});

test('nach zwei Lieferungen 8 Münzen -> großes Netz, nächster Wurf bringt 6 Portionen', () => {
  const g = E.neuesSpiel();
  assert.equal(E.ausbau(g), 'netz'); assert.equal(E.kannKaufen(g), false); assert.equal(E.kaufe(g), false);
  runde(g); runde(g);
  assert.equal(g.muenzen, 8);
  assert.ok(E.kannKaufen(g, 'netz'));
  assert.equal(E.kaufe(g, 'band'), false, 'Band erst nach dem Netz');
  assert.ok(E.kaufe(g, 'netz'));
  assert.equal(E.kaufe(g, 'netz'), false, 'nicht zweimal kaufen');
  assert.equal(g.muenzen, 0); assert.equal(g.netz, true); assert.equal(E.ausbau(g), 'band');
  E.tippeWinde(g); assert.equal(g.fangGross, true);
  bis(g, () => g.phase === 'voll');
  assert.equal(g.stapel, 6);
});

test('Förderband für 18 Münzen: Portionen fahren einzeln, Kind wirft weiter selbst', () => {
  const g = E.neuesSpiel(E.standLesen(JSON.stringify({ muenzen: 18, netz: true })));
  assert.ok(E.kaufe(g, 'band'));
  assert.equal(g.muenzen, 0); assert.equal(E.ausbau(g), null);
  laufe(g, 5);
  assert.equal(g.phase, 'bereit', 'ohne Tipp passiert nichts');
  assert.equal(g.muenzen, 0);
  E.holeEvents(g);
  assert.ok(E.tippeWinde(g));
  bis(g, () => g.phase === 'bereit');
  assert.equal(g.stapel, 0, 'mit Band nichts im Korb');
  const auf = g.bandTeile.length + g.bandWarte;
  assert.ok(auf > 0 && auf <= 6);
  assert.ok(E.tippeWinde(g), 'Winde sofort wieder bereit, während das Band läuft');
  bis(g, () => g.phase === 'bereit');
  bis(g, () => g.bandTeile.length === 0 && g.bandWarte === 0);
  assert.equal(g.muenzen, 12);
  // Portionen liegen nie übereinander
  const g2 = E.neuesSpiel(E.standLesen(JSON.stringify({ muenzen: 0, netz: true, band: true })));
  E.tippeWinde(g2);
  for (let i = 0; i < 600; i++) { E.tick(g2, 1 / 60); for (let k = 1; k < g2.bandTeile.length; k++) assert.ok(g2.bandTeile[k - 1].t - g2.bandTeile[k].t >= E.ZEIT.bandAbstand - 1e-9); }
});

test('Spielstand: speichern, laden, offene Portionen und Ausbauten bleiben', () => {
  const g = E.neuesSpiel();
  runde(g); runde(g); E.kaufe(g, 'netz');
  E.tippeWinde(g); bis(g, () => g.phase === 'voll');
  const text = JSON.stringify(E.standVon(g));
  const neu = E.neuesSpiel(E.standLesen(text));
  assert.equal(neu.netz, true); assert.equal(neu.muenzen, 0);
  assert.equal(neu.phase, 'voll'); assert.equal(neu.stapel, 6);
  // mit Band kommen offene Portionen wieder aufs Band
  const b = E.neuesSpiel(E.standLesen(JSON.stringify({ muenzen: 3, netz: true, band: true, offen: 5 })));
  assert.equal(b.phase, 'bereit'); assert.equal(b.bandWarte, 5);
  bis(b, () => b.muenzen === 8);
  // kaputter oder fremder Stand
  for (const t of [null, '', '{', '[]', '{"muenzen":-5,"netz":"ja","band":true}', '{"muenzen":"1e99"}']) {
    const s = E.standLesen(t);
    assert.ok(s.muenzen >= 0 && Number.isFinite(s.muenzen));
    assert.equal(s.band && !s.netz, false);
  }
  // Band ohne Netz ist unmöglich
  assert.equal(E.standLesen('{"band":true}').band, false);
});

test('kein Zeitlimit: langes Warten ändert nichts', () => {
  const g = E.neuesSpiel();
  E.tippeWinde(g); bis(g, () => g.phase === 'voll');
  laufe(g, 600, 0.25);
  assert.equal(g.phase, 'voll'); assert.equal(g.stapel, 4); assert.equal(g.muenzen, 0);
});
