// Fischhafen – Spielregeln ohne Browser: Laufen, Stationen durch Drüberlaufen, Ausbauten, Tore, Gäste, Spielstand.
// Ein einfacher Bot folgt dem Hinweis-Pfeil (naechstesZiel) und muss den ganzen Hafen ausbauen können.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/fischhafen/engine.js';

const DT = 1 / 30;
function schritt(g, ziel) {
  const w = E.wegpunkt(g, ziel), p = g.spieler, dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy);
  const halt = w === ziel ? (ziel.r || 20) * 0.4 : 6;
  E.tick(g, DT, d > halt ? { x: dx / d, y: dy / d } : { x: 0, y: 0 });
}
const gehe = (g, ziel, max = 20) => { let t = 0; while (E.dist(g.spieler, ziel) > (ziel.r || 20) * 0.4 && t < max) { schritt(g, ziel); t += DT; } assert.ok(t < max, 'Ziel nicht erreicht: ' + JSON.stringify(ziel)); };
const warte = (g, sek, ok = () => false) => { for (let t = 0; t < sek && !ok(); t += DT) E.tick(g, DT); };
function bot(g, sek, bis) { const ziele = {}; for (let t = 0; t < sek; t += DT) { if (bis(g)) return t; const z = E.naechstesZiel(g); ziele[z.art] = (ziele[z.art] || 0) + 1; schritt(g, z); } return Infinity; }

test('erster Fang: auf den Angelplatz laufen, nach wenigen Sekunden liegen 4 Portionen auf dem Stapel', () => {
  const g = E.neuesSpiel();
  gehe(g, E.ORTE.angeln);
  assert.equal(g.winde.phase, 'aus');
  warte(g, 6, () => g.winde.phase === 'bereit');
  assert.equal(g.stapel, 4);
  assert.equal(g.faenge, 1);
});

test('Stapel in den Korb, zum Tresen, Gäste zahlen in den Geldhaufen, Münzen einsammeln', () => {
  const g = E.neuesSpiel();
  gehe(g, E.ORTE.angeln); warte(g, 6, () => g.winde.phase === 'bereit');
  gehe(g, E.ORTE.stapel); warte(g, 1);
  assert.equal(g.spieler.korb, 4); assert.equal(g.stapel, 0);
  gehe(g, E.THEKEN[0].abgabe); warte(g, 1);
  assert.equal(g.spieler.korb, 0);
  warte(g, 12, () => g.theken[0].geld === 4);
  assert.equal(g.theken[0].geld, 4); assert.equal(g.verkauft, 4);
  gehe(g, E.THEKEN[0].geld); warte(g, 1);
  assert.equal(g.muenzen, 4); assert.equal(g.theken[0].geld, 0);
});

test('Stehenbleiben auf dem Angelplatz wirft immer wieder aus, bis der Stapel voll ist – nie darüber', () => {
  const g = E.neuesSpiel();
  gehe(g, E.ORTE.angeln);
  warte(g, 120);
  assert.ok(g.stapel <= E.STAPEL_MAX && g.stapel >= E.STAPEL_MAX - E.PORTIONEN.klein, 'Stapel ' + g.stapel);
  assert.equal(g.winde.phase, 'bereit');
  assert.ok(E.holeEvents(g).some((e) => e.typ === 'stapelVoll'));
});

test('Ausbaufeld nimmt Münzen nach und nach, Teilzahlung bleibt, kein Doppelkauf', () => {
  const g = E.neuesSpiel(E.standLesen(JSON.stringify({ v: 2, muenzen: 5 })));
  gehe(g, E.AUSBAU[0]); warte(g, 2);
  assert.equal(g.muenzen, 0); assert.equal(g.bezahlt.netz, 5); assert.ok(!g.aus.netz);
  const s = E.standLesen(JSON.stringify(E.standVon(g)));
  assert.equal(s.bezahlt.netz, 5);
  g.muenzen = 10; warte(g, 2);
  assert.ok(g.aus.netz); assert.equal(g.muenzen, 7); assert.equal(g.bezahlt.netz, undefined);
  assert.equal(E.naechsterAusbau(g).id, 'band');
  // großes Netz: 6 Portionen
  gehe(g, E.ORTE.angeln); warte(g, 7, () => g.winde.phase === 'bereit');
  assert.equal(g.stapel, 6);
});

test('Palisade: ohne Tor kommt man nicht nach unten, mit Tor nur durch die Lücke', () => {
  const g = E.neuesSpiel();
  g.spieler.x = 60; g.spieler.y = 640;
  warte(g, 0); for (let i = 0; i < 90; i++) E.tick(g, DT, { x: 0, y: 1 });
  assert.ok(g.spieler.y <= E.BEREICHE[0].unten);
  g.aus.netz = g.aus.band = g.aus.tor1 = true;
  for (let i = 0; i < 90; i++) E.tick(g, DT, { x: 0, y: 1 });
  assert.ok(g.spieler.y < E.ZAUN[0].y, 'neben dem Tor bleibt der Zaun zu');
  gehe(g, E.THEKEN[1].abgabe);
  assert.ok(g.spieler.y > E.ZAUN[0].y);
});

test('Förderband bringt Portionen vom Stapel selbst zum ersten Tresen', () => {
  const g = E.neuesSpiel(E.standLesen(JSON.stringify({ v: 2, aus: { netz: true, band: true }, stapel: 10 })));
  warte(g, 3);
  assert.ok(g.band.length > 0 || g.theken[0].vorrat > 0);
  warte(g, 20);
  assert.ok(g.theken[0].geld > 0, 'Gäste haben vom Band gekauft');
  for (let i = 1; i < g.band.length; i++) assert.ok(g.band[i - 1].t - g.band[i].t >= E.ZEIT.bandAbstand - 1e-9);
});

test('Bot folgt dem Pfeil und baut den ganzen Hafen aus (alle fünf Ausbauten, drei Tresen)', () => {
  const g = E.neuesSpiel();
  const zeiten = {};
  const t = bot(g, 1800, (x) => { for (const p of E.AUSBAU) if (x.aus[p.id] && !zeiten[p.id]) zeiten[p.id] = Math.round(x.zeit); return x.aus.tor2; });
  assert.ok(t < 1800, 'nicht fertig, Stand: ' + JSON.stringify(zeiten));
  console.log('Ausbau nach Sekunden:', JSON.stringify(zeiten), 'Verkauft:', g.verkauft);
  assert.ok(zeiten.netz < 90, 'großes Netz zu spät: ' + zeiten.netz);
  // danach geht es weiter: Bot verkauft auch an Tresen 3
  const v = g.verkauft; bot(g, 120, () => false);
  assert.ok(g.verkauft > v + 20);
  assert.ok(g.theken[2].geld > 0 || g.muenzen > 0);
});

test('Spielstand: alter Stand (v1) wird übernommen, kaputte Daten sind harmlos', () => {
  const alt = E.standLesen(JSON.stringify({ v: 1, muenzen: 12, netz: true, band: true, offen: 6 }));
  assert.equal(alt.muenzen, 12); assert.ok(alt.aus.netz && alt.aus.band); assert.equal(alt.stapel, 6);
  assert.equal(E.standLesen(JSON.stringify({ band: true })).aus.band, undefined, 'Band ohne Netz gibt es nicht');
  assert.deepEqual(E.standLesen(JSON.stringify({ v: 2, aus: { tor1: true } })).aus, {}, 'nur lückenlos in Reihenfolge');
  for (const t of [null, '', '{', '[]', '{"v":2,"muenzen":-5,"theke":"x","geld":[1e99]}']) {
    const s = E.standLesen(t);
    assert.ok(s.muenzen >= 0 && s.theke.length === 3 && s.geld.every(Number.isFinite));
  }
  const g = E.neuesSpiel(E.standLesen(JSON.stringify({ v: 2, aus: { netz: true }, korb: 7, theke: [3, 0, 0], geld: [5, 0, 0], muenzen: 2 })));
  const s2 = E.standLesen(JSON.stringify(E.standVon(g)));
  assert.equal(s2.korb, 7); assert.equal(s2.theke[0], 3); assert.equal(s2.geld[0], 5); assert.ok(s2.aus.netz);
});

test('kein Zeitlimit: stehen lassen ändert nichts am Besitz', () => {
  const g = E.neuesSpiel(E.standLesen(JSON.stringify({ v: 2, muenzen: 9, korb: 3 })));
  warte(g, 600);
  assert.equal(g.muenzen, 9); assert.equal(g.spieler.korb, 3);
});
