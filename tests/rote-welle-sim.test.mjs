// Rote Welle – Verkehr: Wege, Ampel, Abstand, Zusammenstoß, Stau, Gleichlauf und Prüfung (ohne Browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/spiele/rote-welle/engine.js';

const OPP = [1, 0, 3, 2];
const lauf = (st, sek, fn) => { const ev = []; for (let i = 0; i < sek * 60 && !st.over; i++) { if (fn) fn(st); ev.push(...E.schritt(st)); } return ev; };
// Gute Spielweise: Achsen im Wechsel, Gegenrichtung rot, solange ein Linksabbieger kommt
function schlau(per = 5, raeum = 1.5) {
  return (st) => {
    const P = per * 60, R = raeum * 60, p = st.t % (2 * P + 2 * R);
    const achse = p < P ? 0 : p < P + R ? -1 : p < 2 * P + R ? 1 : -1;
    const soll = [false, false, false, false];
    if (achse >= 0) {
      const [a, b] = achse === 0 ? [0, 1] : [2, 3]; soll[a] = soll[b] = true;
      for (const x of [a, b]) for (const c of st.autos) {
        const front = c.s + c.l / 2, h = E.WEG_BIS_HALT[c.a];
        if (c.a === x && c.wende === 2 && front > h - 220 && c.s - c.l / 2 < h + 420) soll[OPP[x]] = false;
      }
      if (!soll[a] && !soll[b]) soll[a] = true;
    }
    for (let a = 0; a < 4; a++) if (st.gruen[a] !== soll[a]) E.schalten(st, a);
  };
}

test('Wege: Rechtsverkehr, Abbiegen endet auf der richtigen Spur, Wege sind stetig', () => {
  for (let a = 0; a < 4; a++) for (let w = 0; w < 3; w++) {
    const weg = E.WEGE[a][w];
    for (let i = 1; i < weg.pts.length; i++) {
      const d = Math.hypot(weg.pts[i][0] - weg.pts[i - 1][0], weg.pts[i][1] - weg.pts[i - 1][1]);
      assert.ok(d < 2500 && d > 0, `Weg ${a}/${w} Abschnitt ${i}`);
    }
    const end = weg.pts[weg.pts.length - 1];
    assert.ok(end[0] < -100 || end[0] > E.BILD_W + 100 || end[1] < -100 || end[1] > E.BILD_H + 100, 'endet außerhalb');
  }
  // von unten links abbiegen -> nach links auf der oberen Spur (y 756), rechts -> nach rechts unten (y 870)
  assert.equal(Math.round(E.WEGE[0][2].pts.at(-1)[1]), 756);
  assert.equal(Math.round(E.WEGE[0][1].pts.at(-1)[1]), 870);
  assert.equal(Math.round(E.WEGE[2][2].pts.at(-1)[0]), 530);   // von links, links abbiegen -> nach oben auf x 530
  const p = E.punkt(E.WEGE[1][0], 100);
  assert.deepEqual([Math.round(p[0]), p[2], p[3]], [410, 0, 1], 'von oben kommend auf der linken Bildspur, fährt nach unten');
});

test('Rot hält vor der Haltelinie, Nachfolger halten Abstand, Grün fährt los', () => {
  const st = E.neu(4);
  st.gruen = [false, false, false, false];
  for (let i = 0; i < 6 * 60; i++) E.schritt(st);
  const unten = st.autos.filter((c) => c.a === 0).sort((x, y) => y.s - x.s);
  assert.ok(unten.length >= 1);
  assert.ok(unten[0].s + unten[0].l / 2 <= E.WEG_BIS_HALT[0] + 0.5, 'vorderes Auto vor der Linie');
  for (let i = 1; i < unten.length; i++) assert.ok(unten[i - 1].s - unten[i - 1].l / 2 - (unten[i].s + unten[i].l / 2) >= E.ABSTAND - 1, 'Abstand');
  E.schalten(st, 0);
  const vorher = unten[0].s;
  for (let i = 0; i < 60; i++) E.schritt(st);
  assert.ok(st.over || unten[0].s > vorher + 50, 'fährt bei Grün');
});

test('Nichts tun endet im Stau, alles Grün endet im Zusammenstoß', () => {
  const a = E.neu(1); lauf(a, 60);
  assert.equal(a.grund, 'stau');
  const b = E.neu(2); lauf(b, 120, (st) => { for (let i = 0; i < 4; i++) if (!st.gruen[i]) E.schalten(st, i); });
  assert.equal(b.grund, 'crash');
  assert.ok(b.ort && b.ort[0] > 300 && b.ort[0] < 650, 'Zusammenstoß an der Kreuzung');
});

test('Gute Spielweise: deutlich länger, keine Zusammenstöße durch Auffahren', () => {
  const r = [];
  for (let seed = 1; seed <= 6; seed++) { const st = E.neu(seed); lauf(st, 600, schlau()); r.push({ g: st.grund, s: st.score, t: st.t / 60 }); }
  assert.ok(r.every((x) => x.t > 40), JSON.stringify(r));
  assert.ok(r.filter((x) => x.g === 'crash').length <= 1, JSON.stringify(r));
  assert.ok(r.some((x) => x.s >= 60), JSON.stringify(r));
});

test('Tagesverkehr: Prüfung spielt exakt nach, Betrug fällt auf, 15 Minuten', () => {
  const st = E.neu(20261214, E.TAG_LIMIT); lauf(st, 900, schlau());
  const l = { seed: 20261214, zuege: E.kodiere(st.zuege), punkte: st.score };
  const p = E.pruefeLauf(l);
  assert.ok(p.ok, JSON.stringify(p)); assert.equal(p.punkte, st.score); assert.equal(p.takte, st.t);
  assert.deepEqual(E.dekodiere(l.zuege), st.zuege);
  assert.equal(E.pruefeLauf({ ...l, punkte: st.score + 1 }).grund, 'punkte');
  assert.equal(E.pruefeLauf({ ...l, zuege: '5.7' }).grund, 'zuege');
  assert.equal(E.pruefeLauf({ ...l, seed: 20261213 }).ok, false);
  const x = E.neu(1, 600); let ev = []; while (!x.over) { if (x.t % 120 === 0) for (let a = 0; a < 4; a++) E.schalten(x, a); ev = E.schritt(x); }
  assert.ok(x.grund === 'zeit' || x.grund === 'crash' || x.grund === 'stau');
  assert.equal(E.berlinTag(new Date('2026-12-14T23:30:00Z')), 20261215);
});

test('Spielstand: streng geprüft', () => {
  assert.deepEqual(E.ladeStand('kaputt'), { v: 1, rekord: 0, spiele: 0, autos: 0, musik: true, tag: 0, tagBest: 0 });
  const s = E.ladeStand(JSON.stringify({ v: 1, rekord: 12.7, spiele: -1, autos: 5, musik: false, tag: 5 }));
  assert.deepEqual([s.rekord, s.spiele, s.autos, s.musik, s.tag], [12, 0, 5, false, 0]);
});
