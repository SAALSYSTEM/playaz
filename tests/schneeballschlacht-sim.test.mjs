// Schneeballschlacht: Regeln, Gegner, Schwierigkeit, Speicherstand und der Ablauf eines Live-Raums (ohne Browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as E from '../public/spiele/schneeballschlacht/engine.js';
import * as R from '../src/schnee-regeln.js';
import { duell, SPIELER } from './schneeballschlacht-spieler.mjs';

const ruhig = function* () { for (;;) yield; };
// Duell mit stillstehendem Gegner, sofort im Kampf
function feld(opt = {}) { const D = E.neuesDuell({ g: [['hase', 1, 5]], seed: 5, ...opt }); D.phase = 'kampf'; for (const g of D.drueben.leute) { g.skript = ruhig(); g.unten = false; g.h = 1; g.k.weicht = 0; } return D; }
const laufe = (D, s) => { const ev = []; for (let t = 0; t < s; t += E.DT) { E.takt(D); ev.push(...D.ev); D.ev.length = 0; } return ev; };
const vonDrueben = (D, art, x1, dauer = 0.5) => D.baelle.push({ id: 900 + D.baelle.length, von: 'drueben', wer: D.drueben.leute[0], art, x0: 0, x1, drall: 0, t: 0, dauer });

test('Turnier: 18 Duelle an drei Orten, jedes mit bekannten Tieren und Fundstücken', () => {
  assert.equal(E.DUELLE.length, 18);
  assert.deepEqual([...new Set(E.DUELLE.map((d) => d.ort))], ['dorf', 'wald', 'eisburg']);
  for (const d of E.DUELLE) { assert.ok(d.g.every(([a, s, h]) => E.TIERE[a] && s >= 1 && s <= 3 && h > 0), `Duell ${d.nr}`); assert.ok(d.dinge.every((x) => E.DINGE[x]), `Duell ${d.nr}`); }
  assert.deepEqual(E.DUELLE.slice(0, 6).map((d) => d.g[0][0]).sort(), [...E.FIGUREN].sort());
});

test('Gerader Ball trifft, wer steht. Geduckt fängt ihn die Mauer ab, bis sie weg ist', () => {
  const D = feld(); vonDrueben(D, 'flach', 0); assert.ok(laufe(D, 0.6).some((e) => e.e === 'treffer' && e.seite === 'hier')); assert.equal(D.ich.herzen, 4);
  E.halte(D, true); laufe(D, 1.5);
  for (let i = 0; i < 3; i++) { vonDrueben(D, 'flach', 0, 0.2); D.ich.vorrat = 0; laufe(D, 0.25); }
  assert.equal(D.ich.herzen, 4); assert.equal(D.hier.mauer[2], 0);
  vonDrueben(D, 'flach', 0, 0.2); laufe(D, 0.25); assert.equal(D.ich.herzen, 3, 'ohne Mauer schützt auch Ducken nicht');
});

test('Hoher Bogen trifft auch hinter der Mauer, zur Seite rutschen hilft', () => {
  const D = feld(); E.halte(D, true); laufe(D, 0.4); vonDrueben(D, 'hoch', 0, 1.2); laufe(D, 1.3); assert.equal(D.ich.herzen, 4);
  laufe(D, 1.4); vonDrueben(D, 'hoch', 0, 1.2); E.rutsche(D, 1.2); laufe(D, 1.3); assert.equal(D.ich.herzen, 4); assert.ok(D.ich.x > 1);
});

test('Halten formt Schneebälle bis fünf und flickt danach die Mauer', () => {
  const D = feld(); D.hier.mauer = [3, 3, 1, 3, 3]; D.ich.vorrat = 0; E.halte(D, true); laufe(D, 3.6); assert.equal(D.ich.vorrat, 5); laufe(D, 1.8); assert.equal(D.hier.mauer[2], 3);
});

test('Riesenball: zwei Herzen, reißt die Mauer auf. Wer Brummi beim Heben trifft, lässt ihn auf ihn fallen', () => {
  const D = feld(); D.ich.naechster = 'riesen'; E.wirf(D, { ziel: 0 }); laufe(D, 1.2); assert.equal(D.drueben.leute[0].herzen, 3); assert.deepEqual(D.drueben.mauer, [3, 2, 1, 2, 3]);
  const B = feld({ g: [['baer', 1, 7]] }); B.drueben.leute[0].riese = 0.8; E.wirf(B, { ziel: 0 }); const ev = laufe(B, 1); assert.ok(ev.some((e) => e.e === 'rums')); assert.equal(B.drueben.leute[0].herzen, 5);
});

test('Schneemann hält gerade Bälle auf, Kurve und hoher Bogen kommen vorbei', () => {
  const wurf = (o) => { const D = feld({ mann: 0 }); E.wirf(D, { ziel: 0, ...o }); laufe(D, 1.5); return D; };
  assert.equal(wurf({}).drueben.leute[0].herzen, 5); assert.equal(wurf({}).mann.stark, 3); assert.equal(wurf({ drall: 0.8 }).drueben.leute[0].herzen, 4); assert.equal(wurf({ hoch: true }).drueben.leute[0].herzen, 4);
  const D = feld({ mann: 0 }); for (let i = 0; i < 4; i++) { D.ich.vorrat = 3; D.ich.sperre = 0; E.wirf(D, { ziel: 0 }); laufe(D, 0.8); } assert.equal(D.mann.da, false); laufe(D, E.MANN.zurueck + 0.2); assert.equal(D.mann.da, true, 'wird wieder aufgebaut');
});

test('Dachlawine, Schlitten, Eisball und Kakao wirken', () => {
  const D = feld({ dach: 1 }); const g = D.drueben.leute[0]; g.x = g.zx = 1.35; E.wirf(D, { ziel: 1.42, hoch: true }); assert.ok(laufe(D, 1.5).some((e) => e.e === 'dach' && e.traf)); assert.equal(g.herzen, 3);
  const F = feld(); E.bekommt(F, 'ich', 'schlitten'); vonDrueben(F, 'flach', 0, 0.3); laufe(F, 0.4); assert.equal(F.ich.herzen, 5); assert.equal(F.ich.schild, 1);
  F.ich.naechster = 'eis'; E.wirf(F, { ziel: 0 }); laufe(F, 0.8); assert.ok(F.drueben.leute[0].gefroren > 0); F.ich.herzen = 3; E.bekommt(F, 'ich', 'kakao'); assert.equal(F.ich.herzen, 4);
});

test('Zwei Tiere holen nie gleichzeitig aus', () => {
  for (const d of E.DUELLE.filter((x) => x.g.length > 1)) for (let s = 0; s < 6; s++) { const D = E.neuesDuell({ ...d, seed: s * 77 + 1, herzen: 99 }); for (let i = 0; i < 60 * 40; i++) { E.takt(D); D.ev.length = 0; assert.ok(D.drueben.leute.filter((g) => E.lebt(g) && (g.pose === 'holt' || g.riese > 0)).length < 2, `Duell ${d.nr}`); } }
});

test('Schwierigkeit: Anfang leicht, Finale fordernd, Hilfe nach Niederlagen wirkt, nichts läuft endlos', () => {
  const quote = (art, d, n = 60) => { let s = 0; for (let i = 0; i < n; i++) { const D = duell(art, d, i * 7919 + d.nr); assert.equal(D.phase, 'ende', `Duell ${d.nr} endet`); if (D.sieg) s++; } return s / n; };
  const [erstes, , , , , brummi] = E.DUELLE, finale = E.DUELLE[17];
  assert.ok(quote('klein', erstes) > 0.9); assert.ok(quote('klein', brummi) > 0.6); assert.ok(quote('geuebt', finale) > 0.75);
  const m = quote('mittel', finale, 120); assert.ok(m > 0.3 && m < 0.85, `mittlerer Spieler im Finale: ${m}`);
  for (const d of [E.DUELLE[14], finale]) assert.ok(quote('klein', E.mitHilfe(d, 4)) > quote('klein', d) + 0.15, `Hilfe in Duell ${d.nr}`);
  for (const d of E.DUELLE) assert.ok(quote('geuebt', d, 20) >= 0.7, `Duell ${d.nr} ist schaffbar`);
});

test('Endlos: ein Tier nach dem anderen, irgendwann ist Schluss', () => {
  for (const art of Object.keys(SPIELER)) { const D = E.neuerDauerlauf(11); assert.equal(D.endlos, true); }
  const D = feld({ endlos: true }); D.drueben.leute[0].herzen = 1; E.wirf(D, { ziel: 0 }); const ev = laufe(D, 1); assert.ok(ev.some((e) => e.e === 'naechster')); assert.equal(D.geschafft, 1); assert.ok(E.lebt(D.drueben.leute[0]));
});

test('Wilde Eingaben erzeugen nie ungültige Werte', () => {
  for (let s = 0; s < 40; s++) {
    const r = E.wuerfel(s + 3), D = E.neuesDuell({ ...E.DUELLE[s % 18], seed: s });
    for (let i = 0; i < 60 * 25; i++) {
      if (r() < 0.05) E.halte(D, r() < 0.5); if (r() < 0.05) E.rutsche(D, (r() - 0.5) * 9); if (r() < 0.06) E.wirf(D, { ziel: (r() - 0.5) * 9, hoch: r() < 0.3, drall: (r() - 0.5) * 5, tempo: r() * 3, lasch: r() < 0.2, ding: r() < 0.3 }); if (r() < 0.002) E.bekommt(D, r() < 0.5 ? 'ich' : 'drueben', Object.keys(E.DINGE)[Math.floor(r() * 6)]);
      E.takt(D); D.ev.length = 0; const i2 = D.ich; assert.ok([i2.x, i2.h, i2.vorrat, i2.herzen, ...D.hier.mauer, ...D.drueben.mauer, ...D.drueben.leute.flatMap((g) => [g.x, g.h, g.herzen])].every(Number.isFinite)); assert.ok(Math.abs(i2.x) <= E.RANDX + 1e-6 && i2.vorrat >= 0 && i2.vorrat <= 5 && [...D.hier.mauer, ...D.drueben.mauer].every((v) => v >= 0 && v <= 3));
    }
  }
});

test('Das Lied liegt dort, wo ton.js es sucht (geteilt mit der Schornstein-Post)', () => {
  const ton = new URL('../public/spiele/schneeballschlacht/ton.js', import.meta.url), pfad = readFileSync(ton, 'utf8').match(/const MUSIK = new URL\('([^']+)'/)?.[1]; if (pfad) assert.ok(existsSync(new URL(pfad, ton)), pfad);
});

test('Speicherstand: kaputte Daten schaden nicht, Duelle und Figuren nur der Reihe nach', () => {
  for (const x of [null, '', '{', '[]', '7', '{"sterne":7}', '{"sterne":{"1":99,"3":2},"figur":"drache","rekord":-4}']) { const s = E.ladeStand(x); assert.equal(s.v, 1); assert.equal(s.figur, 'hase'); assert.equal(s.rekord, 0); }
  const s = E.ladeStand('{"sterne":{"1":3,"2":2,"4":3},"figur":"baer"}'); assert.deepEqual(s.sterne, { 1: 3, 2: 2 }); assert.equal(E.freigeschaltet(s), 3); assert.equal(s.figur, 'hase'); assert.deepEqual(E.figurenFrei(s), ['hase', 'pinguin', 'hoernchen']);
  const D = feld(); D.sieg = true; D.zahl.kassiert = 1; assert.deepEqual(E.verbuche(s, 3, D), { sterne: 3, neu: true }); assert.equal(s.sterne[3], 3); D.zahl.kassiert = 4; E.verbuche(s, 3, D); assert.equal(s.sterne[3], 3, 'schlechteres Ergebnis zählt nicht');
});

// ---------------------------------------------------------------- Live-Raum
function raum() { let t = 1e6; const s = R.neuerRaum('123456', t), a = R.betritt(s, 'fuchs', t), b = R.betritt(s, 'baer', t); s.spieler.forEach((p) => { p.da = true; }); return { s, a, b, t }; }
test('Raum: zwei Plätze, beide bereit, zwei Rundensiege, Revanche', () => {
  const { s, a, b, t } = raum(); assert.match(a, /^[0-9a-f]{32}$/); assert.notEqual(a, b); assert.equal(R.betritt(s, 'eule', t), null); assert.equal(s.phase, 'bereit');
  R.nachricht(s, 0, { type: 'bereit' }, t); assert.equal(s.phase, 'bereit'); R.nachricht(s, 1, { type: 'bereit' }, t); assert.equal(s.phase, 'laeuft'); assert.equal(R.feld(s).ort, 'dorf');
  let j = s.start + 5000; for (const p of s.spieler) p.gesehen = j; const r = R.nachricht(s, 1, { type: 'e', e: 'treffer', id: 4, x: 0.2, art: 'flach', schaden: 1, herzen: 0 }, j); assert.equal(r.an.e.herzen, 0); assert.equal(s.phase, 'rundenende'); assert.deepEqual(s.siege, [1, 0]);
  assert.equal(R.sicht(s, 0, j).raum.sieger, 0); assert.equal(R.sicht(s, 1, j).raum.sieger, 1); assert.deepEqual(R.sicht(s, 1, j).raum.siege, [0, 1]);
  j = s.bis + 1; R.schritt(s, j); assert.equal(s.runde, 2); assert.equal(R.feld(s).ort, 'wald'); j = s.start + 100; R.nachricht(s, 1, { type: 'e', e: 'treffer', herzen: 0 }, j); j = s.bis + 1; for (const p of s.spieler) p.gesehen = j; R.schritt(s, j); assert.equal(s.phase, 'ende');
  R.nachricht(s, 0, { type: 'bereit' }, j); R.nachricht(s, 1, { type: 'bereit' }, j); assert.equal(s.phase, 'laeuft'); assert.equal(s.spiel, 2); assert.deepEqual(s.siege, [0, 0]);
});
test('Raum: Abbruch startet die Runde neu, zu lange weg beendet das Duell', () => {
  const { s, t } = raum(); R.nachricht(s, 0, { type: 'bereit' }, t); R.nachricht(s, 1, { type: 'bereit' }, t); const lauf = s.lauf, j = s.start + 3000; for (const p of s.spieler) p.gesehen = j; s.spieler[1].da = false; R.schritt(s, j); assert.equal(s.phase, 'unterbrochen');
  s.spieler[1].da = true; R.schritt(s, j + 4000); assert.equal(s.phase, 'laeuft'); assert.equal(s.runde, 1); assert.ok(s.lauf > lauf); s.spieler[1].da = false; R.schritt(s, j + 5000); R.schritt(s, j + 5000 + R.ZEIT.weg); assert.equal(s.phase, 'zu');
});
test('Raum: Unsinn wird verworfen, ein Fundstück bekommt nur der Erste', () => {
  const { s, t } = raum(); R.nachricht(s, 0, { type: 'bereit' }, t); R.nachricht(s, 1, { type: 'bereit' }, t); const j = s.start + 7000; for (const p of s.spieler) p.gesehen = j;
  for (const m of [{ type: 'z', x: 'a', m: [1, 2, 3, 3, 3] }, { type: 'z', x: 0, m: [1, 2] }, { type: 'z', x: NaN, m: [3, 3, 3, 3, 3] }, { type: 'w', art: 'bombe' }, { type: 'w', art: 'flach', id: 1, x0: null, x1: 0, dr: 0, da: 1 }, { type: 'e', e: 'gewonnen' }, { type: 'quatsch' }]) assert.deepEqual(R.nachricht(s, 0, m, j), {});
  const w = R.nachricht(s, 0, { type: 'w', art: 'flach', id: 7, x0: 0, x1: 99, dr: -9, da: 0.8, t0: 0 }, j).an.w; assert.equal(w.x1, 2.5); assert.equal(w.dr, -1); assert.ok(w.t0 >= j - 500); assert.deepEqual(R.nachricht(s, 0, { type: 'w', art: 'flach', id: 8, x0: 0, x1: 0, dr: 0, da: 0.8, t0: j }, j + 50), {}, 'höchstens ein Wurf alle 140 ms');
  R.schritt(s, j); assert.ok(s.ding); const { id } = s.ding, r = R.nachricht(s, 1, { type: 'f', id, b: 3 }, j + 10); assert.equal(r.alle.f.von, 1); const zu = R.nachricht(s, 0, { type: 'f', id, b: 4 }, j + 20); assert.equal(zu.alle, undefined); assert.equal(zu.an.b.id, 4);
});
