// Ausgestochen! – Regeln ohne Browser: alle 24 Bestellungen aus einem Teig lösbar und immer zu schaffen, Teigsorten, Mandeln, Kneten, Ofen, Tagesteig, Wichtel, Spielstand, Dateien vorhanden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as E from '../public/spiele/ausgestochen/engine.js';

const LOESUNG = JSON.parse(readFileSync(new URL('ausgestochen-loesungen.json', import.meta.url), 'utf8')), ALLE = Array.from({ length: 24 }, (_, i) => i + 1);

test('Alle 24 Bestellungen lassen sich aus einem einzigen Teig ausstechen', () => {
  assert.equal(E.BESTELLUNGEN.length, 24);
  for (const n of ALLE) {
    const st = E.neueBestellung(n); assert.deepEqual(LOESUNG[n].teig, E.BESTELLUNGEN[n - 1].teig, `Bestellung ${n}: Lösung gehört zu diesem Teig`);
    for (const [form, r, x, y, sorte] of LOESUNG[n].wege) assert.ok(E.stich(st, form, r, x, y, E.BESTELLUNGEN[n - 1].teig.schoko ? sorte : 0), `Bestellung ${n}: ${form} passt`);
    assert.equal(E.offen(st), 0, `Bestellung ${n} vollständig`); assert.deepEqual(E.sterneFuer(st, 'gold'), [true, true, true]); assert.equal(st.extra.length, 0);
  }
});

test('Wer ungeschickt aussticht, schafft durch Kneten trotzdem jede Bestellung', () => {
  for (const n of ALLE) for (const saat of [1, 2]) {
    const r = E.zufall(n * 50 + saat), st = E.neueBestellung(n); let schutz = 0;
    while (E.offen(st) && schutz++ < 60) { // zufällige passende Stelle, sonst irgendeine, sonst kneten
      const o = st.plaetze.filter((p) => !p.da), p = o[Math.floor(r() * o.length)]; let e = null; for (let v = 0; v < 60 && !e; v++) e = E.einrasten(st.teig, p.form, Math.floor(r() * 24), 40 + r() * (E.B - 80), 40 + r() * (E.H - 80), p.sorte);
      if (!e) { e = E.nochMoeglich(st); if (!e) { E.neuKneten(st); continue; } const q = st.plaetze.find((x) => !x.da && x.form === e.form); assert.ok(E.stich(st, e.form, e.r, e.x, e.y, q.sorte)); continue; }
      assert.ok(E.stich(st, p.form, e.r, e.x, e.y, p.sorte));
    }
    assert.equal(E.offen(st), 0, `Bestellung ${n} geschafft`); assert.ok(st.runde <= 6, `Bestellung ${n}: ${st.runde} Teige`); assert.equal(E.sterneFuer(st, 'gold')[2], st.runde === 1);
  }
});

test('Aufbau: 18 Formen, jede wird genau einmal neu eingeführt, der Teig liegt ganz im Feld und wird enger', () => {
  assert.equal(Object.keys(E.FORMEN).length, 18); assert.deepEqual(E.BESTELLUNGEN.map((b) => b.neu).filter(Boolean).sort(), Object.keys(E.FORMEN).sort()); assert.deepEqual(Object.keys(E.MEHRZAHL).sort(), Object.keys(E.FORMEN).sort());
  const da = new Set(), dichte = [];
  for (const [i, b] of E.BESTELLUNGEN.entries()) {
    if (b.neu) da.add(b.neu); for (const [f] of b.formen) assert.ok(da.has(f), `Bestellung ${i + 1}: ${f} ist schon bekannt`); if (b.neu) assert.ok(b.formen.some(([f]) => f === b.neu));
    const t = E.neuerTeig(b.teig); for (const [x, y] of t.kontur) assert.ok(x >= 1 && x <= E.B - 2 && y >= 1 && y <= E.H - 2, `Bestellung ${i + 1}: Teig ragt nicht aus dem Feld`); assert.equal(t.mandeln.length, b.teig.mandeln || 0);
    dichte.push(b.formen.reduce((a, [f, n]) => a + n * E.maske(f, 0).zellen, 0) / b.teig.flaeche);
  }
  const mittel = (a, b) => dichte.slice(a, b).reduce((x, y) => x + y) / (b - a); assert.ok(dichte[0] < 0.36 && mittel(0, 6) < mittel(6, 12) && Math.max(...dichte) < 0.53, dichte.map((d) => d.toFixed(2)).join());
});

test('Ausstechen: nur auf vollem Teig, nicht zweimal, nicht auf Mandeln, nur aus der richtigen Sorte', () => {
  const st = E.neueBestellung(1), t = st.teig, m = E.B / 2, h = E.H / 2; assert.equal(E.stich(st, 'stern', 0, 5, 5), null); assert.ok(E.stich(st, 'stern', 0, m, h)); assert.equal(E.passt(t, 'stern', 0, m, h), 0); assert.equal(E.stich(st, 'stern', 0, m, h), null);
  const e = E.einrasten(t, 'stern', 0, m + 200, h); assert.equal(e, null);
  const f = E.neuerTeig({ art: 'kreis', flaeche: 60000, seed: 5 }), rand = E.irgendwo(f, 'herz'), nah = E.einrasten(f, 'herz', rand.r, rand.x - 6, rand.y - 6); assert.ok(nah && Math.hypot(nah.x - rand.x + 6, nah.y - rand.y + 6) <= 13 && E.passt(f, 'herz', rand.r, nah.x, nah.y), 'rutscht an die nächste passende Stelle');
  const mt = E.neuerTeig({ art: 'kreis', flaeche: 60000, seed: 9, mandeln: 2 }); assert.equal(mt.mandeln.length, 2); for (const [x, y] of mt.mandeln) assert.equal(E.passt(mt, 'herz', 0, x, y), 0);
  const s = E.neueBestellung(13), herz = E.irgendwo(s.teig, 'herz', 2); assert.equal(s.teig.g[Math.round(herz.y) * E.B + Math.round(herz.x)], 2); assert.equal(E.passt(s.teig, 'katze', herz.r, herz.x, herz.y, 1), 0); assert.equal(E.stich(s, 'katze', herz.r, herz.x, herz.y, 1), null); assert.equal(E.stich(s, 'herz', herz.r, herz.x, herz.y, 2).art, 'bestellt');
});

test('Kneten: kaum Verlust, helle und dunkle Reste bleiben getrennt, Extra-Plätzchen erst nach der Bestellung', () => {
  const s = E.neueBestellung(23), vor = [1, 2].map((k) => s.teig.g.reduce((a, v) => a + (v === k), 0)); E.neuKneten(s); const nach = [1, 2].map((k) => s.teig.g.reduce((a, v) => a + (v === k), 0)); assert.equal(s.runde, 2); assert.equal(s.teig.schnitte.length, 0);
  for (const k of [0, 1]) assert.ok(Math.abs(nach[k] / vor[k] - E.VERLUST) < 0.03, `Sorte ${k + 1}: ${(nach[k] / vor[k]).toFixed(3)}`);
  const st = E.neueBestellung(1); for (let i = 0; i < 3 + E.EXTRA_MAX; i++) { let w = E.irgendwo(st.teig, 'stern'); while (!w) { E.neuKneten(st); w = E.irgendwo(st.teig, 'stern'); if (!w) break; } if (!w) break; const e = E.stich(st, 'stern', w.r, w.x, w.y); assert.equal(e.art, i < 3 ? 'bestellt' : 'extra'); }
  assert.equal(E.offen(st), 0); assert.ok(st.extra.length > 0); assert.equal(E.sterneFuer(st, 'blass')[1], false);
  const g = E.neueBestellung(2); LOESUNG[2].wege.forEach(([f, r, x, y]) => E.stich(g, f, r, x, y)); assert.equal(E.offen(g), 0); assert.ok(E.gestohlen(g, 0.5) >= 0); assert.equal(E.offen(g), 1, 'die Katze holt genau eins');
});

test('Ofen: erst blass, dann goldgelb, dann dunkel; das Zeitfenster wird enger, bleibt aber fair', () => {
  let vorher = 9; for (const n of ALLE) { const o = E.ofen(n); assert.equal(E.backErgebnis(o, 1), 'blass'); assert.equal(E.backErgebnis(o, o.gold + o.fenster / 2), 'gold'); assert.equal(E.backErgebnis(o, o.dunkel), 'dunkel'); assert.ok(o.fenster <= vorher && o.fenster >= 0.9); vorher = o.fenster; assert.equal(E.braeune(o, 0), 0); assert.equal(E.braeune(o, o.gold + 0.01), 1); assert.equal(E.braeune(o, o.dunkel + 1), 2); }
});

test('Tagesteig: für alle gleich, 18 Tage lang jede Form einmal, der Wichtel ist schlagbar', () => {
  const tage = Array.from({ length: 54 }, (_, i) => E.tagesSeed(new Date(Date.UTC(2026, 11, 24 + i, 12)))); assert.equal(tage[0], 20261224); assert.equal(tage[8], 20270101);
  const f = tage.map(E.tagesForm); let voll = 0; for (let i = 0; i + 18 <= f.length; i++) if (new Set(f.slice(i, i + 18)).size === 18) voll++; assert.ok(voll >= 2, 'ganze Runden ohne Wiederholung'); assert.ok(f.every((x, i) => !i || x !== f[i - 1]), 'nie zweimal hintereinander');
  for (const tag of tage) { const t = E.neuerTagesteig(tag).teig; for (const [x, y] of t.kontur) assert.ok(x >= 1 && x <= E.B - 2 && y >= 1 && y <= E.H - 2, `${tag}: Teig ragt nicht aus dem Feld`); assert.ok(t.flaeche > 70000, `${tag}: ${t.flaeche}`); }
  assert.deepEqual(E.neuerTagesteig(20261224).teig.g, E.neuerTagesteig(20261224).teig.g);
  for (const tag of tage.slice(0, 5)) {
    const w = E.durch(E.wichtelGen(tag)), st = E.neuerTagesteig(tag); assert.ok(w >= 5 && w <= 16, `Wichtel ${w}`); assert.equal(w, E.durch(E.wichtelGen(tag)));
    let p; while ((p = E.irgendwo(st.teig, st.form))) assert.equal(E.stich(st, st.form, p.r, p.x, p.y).art, 'tag'); assert.ok(st.fertig.length >= w - 3); assert.ok(E.ausbeute(st) > 35 && E.ausbeute(st) < 80); assert.equal(E.nochMoeglich(st), null);
  }
});

test('Spielstand: Unsinn wird aussortiert, Fortschritt bleibt', () => {
  for (const x of [null, '', '{', '[]', '5', '{"sterne":[],"tage":7,"gebacken":-4,"gesehen":"x"}']) { const s = E.ladeStand(x); assert.deepEqual(s.sterne, {}); assert.equal(s.gebacken, 0); assert.equal(s.musik, true); assert.equal(E.freigeschaltet(s), 1); }
  const s = E.ladeStand(JSON.stringify({ sterne: { 1: 7, 2: 1, 3: 99, 4: 6, 30: 7 }, gebacken: 61, tage: { 20261224: 12, quatsch: 5, 20261225: -1 }, siege: 2, siegTag: 20261224, musik: false, gesehen: ['katze', 4] }));
  assert.deepEqual(s.sterne, { 1: 7, 2: 1, 4: 7 }); assert.deepEqual(s.tage, { 20261224: 12 }); assert.equal(s.musik, false); assert.deepEqual(s.gesehen, ['katze']); assert.equal(E.freigeschaltet(s), 3); assert.equal(E.sternZahl(7) + E.sternZahl(5) + E.sternZahl(1), 6); assert.equal(E.rang(0), 'Teignascher'); assert.equal(E.rang(61), 'Keksgeselle');
});

test('Alle Bilder und Klänge liegen bereit, Kachel, Vorschau und Katalog sind eingetragen', () => {
  const pub = new URL('../public/', import.meta.url), dir = new URL('spiele/ausgestochen/', pub), js = readFileSync(new URL('bilder.js', dir), 'utf8');
  const fertig = JSON.parse(js.match(/FERTIG = (\{.*?\});/s)[1].replace(/'/g, '"')), fremd = Object.fromEntries([...js.matchAll(/(\w+): '(\.\.\/[^']+)'/g)].map((m) => [m[1], m[2]]));
  for (const f of Object.values(fertig)) assert.ok(existsSync(new URL('img/' + f, dir)), f); for (const f of Object.values(fremd)) assert.ok(existsSync(new URL(f, dir)), f);
  for (const f of Object.keys(E.FORMEN)) assert.ok(fertig['keks-' + f] && fertig['roh-' + f], f); for (const [id] of E.KUNDEN) assert.ok(fremd[id], id); for (const [id] of E.DEKO) assert.ok(fertig[id], id);
  assert.ok(existsSync(new URL('sound/musik.mp3', dir)) && existsSync(new URL('bilder/ausgestochen.webp', pub)) && existsSync(new URL('bilder/ausgestochen-og.jpg', pub)));
  for (const m of readFileSync(new URL('ton.js', dir), 'utf8').match(/DATEIEN = \{(.*?)\}/s)[1].matchAll(/'([^']+\.mp3)'/g)) assert.ok(existsSync(new URL('sound/' + m[1], dir)), m[1]);
  assert.match(readFileSync(new URL('index.html', pub), 'utf8'), /data-slug="ausgestochen"/); assert.match(readFileSync(new URL('assets/umzug.js', pub), 'utf8'), /'ausgestochen\.v1'/); assert.match(readFileSync(new URL('sitemap.xml', pub), 'utf8'), /\/spiele\/ausgestochen</);
  assert.match(readFileSync(new URL('../supabase/migrations/20261224130000_ausgestochen.sql', import.meta.url), 'utf8'), /'ausgestochen'/);
});
