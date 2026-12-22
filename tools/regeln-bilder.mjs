// Schaubilder der Regelseiten als SVG im Text (keine Bilddateien). Koordinaten wie in den Regel-Engines der Spiele;
// tests/regeln.test.mjs prüft jede gezeigte Stellung gegen die jeweilige Engine.
import { PUNKTE, MUEHLEN } from '../public/spiele/muehle/engine.js';
import * as D from '../public/spiele/dame/engine.js';
import * as S from '../public/spiele/schach/engine.js';
import * as B from '../public/spiele/backgammon/engine.js';
import * as H from '../public/spiele/halma/engine.js';

const HOLZ = '#e3c08a', LINIE = '#5a3a1c', FELD_H = '#f0d9ae', FELD_D = '#a8743f', HELL = '#fff6e2', DUNKEL = '#33231c', AKZENT = '#d94a00';
// ---- Stellungen, die im Text erklärt werden
export const LAGE = {
  muehleZwick: { hell: [0, 2, 3, 5, 1], von: 1, nach: 4 },                                  // Stein pendelt zwischen 1 und 4
  dameKette: { felder: { 42: 1, 35: 2, 21: 2, 8: 2 }, weg: [42, 28, 14] },
  dameZurueck: { felder: { 26: 1, 35: 2, 1: 2 }, weg: [26, 44] },
  schachMatt: '4R1k1/5ppp/8/8/8/8/8/6K1 b - - 0 1',
  schachPatt: '7k/5K2/6Q1/8/8/8/8/8 b - - 0 1',
  schachRochade: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
  halma: { hell: [[12, 3], [11, 4]], dunkel: [[9, 6], [7, 6]], weg: [[12, 3], [10, 5], [8, 7], [6, 5]] },  // [Zeile, Spalte], Ausschnitt
sudoku: { raster: '670530004354080760000000900563004200008020500001600348007000000095040813100098057', feld: 30, ziffer: 8, zeugen: [13, 38, 53, 77] }  // Feld 30 = Zeile 4, Spalte 4
};
const bild = (b, h, titel, inhalt, breite = 340) => `<svg viewBox="0 0 ${b} ${h}" role="img" aria-label="${titel}" style="max-width:${breite}px">${inhalt}</svg>`;
const stein = (x, y, r, p, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p === 1 ? HELL : DUNKEL}" stroke="${p === 1 ? LINIE : '#000'}" stroke-width="2"/>${extra}`;
let nr = 0;
function pfeil(punkte, k = 1, bogen = 0) {   // Linie mit Spitze am Ende; bogen = Wölbung nach unten in Punkten
  const id = 'p' + (++nr), [a, z] = punkte, d = bogen ? `M${a[0]} ${a[1]}Q${(a[0] + z[0]) / 2} ${a[1] + bogen} ${z[0]} ${z[1]}` : punkte.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('');
  return `<defs><marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${AKZENT}"/></marker></defs><path d="${d}" fill="none" stroke="${AKZENT}" stroke-width="${5 * k}" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#${id})"/>`;
}

export function muehle(titel, { hell = [], dunkel = [], leuchten = [], zug } = {}) {
  const q = (i) => PUNKTE[i].map((v) => 30 + v * 50);
  const linien = MUEHLEN.map(([a, , c]) => { const [x1, y1] = q(a), [x2, y2] = q(c); return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${LINIE}" stroke-width="4"/>`; }).join('');
  const glanz = leuchten.map((m) => { const [x1, y1] = q(m[0]), [x2, y2] = q(m[2]); return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ff9200" stroke-width="30" stroke-linecap="round" opacity=".55"/>`; }).join('');
  const punkte = PUNKTE.map((_, i) => { const [x, y] = q(i); return `<circle cx="${x}" cy="${y}" r="6" fill="${LINIE}"/>`; }).join('');
  const st = [...hell.map((i) => stein(...q(i), 16, 1)), ...dunkel.map((i) => stein(...q(i), 16, 2))].join('');
  const z = zug ? (() => { const [x1, y1] = q(zug[0]), [x2, y2] = q(zug[1]); return pfeil([[x1, y1], [x1 + (x2 - x1) * .8, y1 + (y2 - y1) * .8]]); })() : '';
  return bild(360, 360, titel, `<rect width="360" height="360" rx="16" fill="${HOLZ}"/>${linien}${glanz}${punkte}${st}${z}`);
}
const F = 44, brett = (h = FELD_H, d = FELD_D) => Array.from({ length: 64 }, (_, i) => `<rect x="${(i & 7) * F}" y="${(i >> 3) * F}" width="${F}" height="${F}" fill="${((i >> 3) + (i & 7)) & 1 ? d : h}"/>`).join('');
const mitte = (i) => [(i & 7) * F + F / 2, (i >> 3) * F + F / 2];
export function dame(titel, b, weg) {
  let t = brett();
  b.forEach((v, i) => { if (v) { const [x, y] = mitte(i); t += stein(x, y, 16, D.farbe(v), `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${D.farbe(v) === 1 ? '#c9a874' : '#6b5043'}" stroke-width="2"/>`); } });
  return bild(352, 352, titel, t + (weg ? pfeil(weg.map(mitte)) : ''));
}
export function schach(titel, fen, wege = []) {
  const s = S.ausFen(fen), N = ' bsltdk'; let t = brett('#c1935a', '#7b4e2b');
  s.b.forEach((v, i) => { if (!v) return; const p = v < 0 ? 's' : 'w', a = Math.abs(v); t += `<image href="/spiele/schach/img/${p}${N[a]}.webp" x="${(i & 7) * F + 12}" y="${(i >> 3) * F + 1}" width="20" height="42"/>`; });
  return bild(352, 352, titel, t + wege.map(([a, z, bogen]) => pfeil([a, z].map((f) => mitte(S.feldAus(f))).map(([x, y]) => [x, y + (bogen < 0 ? -10 : 8)]), .8, bogen)).join(''));
}
export function backgammon(titel) {
  const s = B.neueStellung(), P = 26, W = 13 * P + 12, G = 300;
  const x = (n) => { const k = n <= 12 ? 12 - n : n - 13; return 6 + k * P + (k > 5 ? P : 0); };   // n = 1..24, Bande in der Mitte
  let t = `<rect width="${W}" height="${G}" rx="10" fill="${LINIE}"/><rect x="6" y="20" width="${6 * P}" height="260" fill="${HOLZ}"/><rect x="${6 + 7 * P}" y="20" width="${6 * P}" height="260" fill="${HOLZ}"/>`;
  for (let n = 1; n <= 24; n++) {
    const oben = n > 12, a = x(n), y0 = oben ? 20 : 280, sp = oben ? 130 : 170;
    t += `<path d="M${a} ${y0}h${P}L${a + P / 2} ${sp}z" fill="${n % 2 ? '#a8512b' : '#f6e6c4'}"/><text x="${a + P / 2}" y="${oben ? 14 : 294}" font-size="11" font-weight="600" text-anchor="middle" fill="#fff">${n}</text>`;
    const v = s.pt[n - 1]; for (let k = 0; k < Math.abs(v); k++) t += stein(a + P / 2, oben ? 32 + k * 23 : 268 - k * 23, 11, v > 0 ? 1 : 2);
  }
  return bild(W, G, titel, t, 420);
}
export function halmaStart(titel) {
  const s = H.neueStellung(), Z = 22; let t = '';
  for (let i = 0; i < 256; i++) { const r = i >> 4, c = i & 15; t += `<rect x="${c * Z}" y="${r * Z}" width="${Z}" height="${Z}" fill="${(r + c) & 1 ? '#c99a5b' : FELD_H}"/>`; }
  s.b.forEach((v, i) => { if (v) t += stein((i & 15) * Z + Z / 2, (i >> 4) * Z + Z / 2, 8, v); });
  return bild(352, 352, titel, t);
}
export function halmaSprung(titel, { hell, dunkel, weg }) {   // Ausschnitt Zeilen 5–13, Spalten 1–9
  const Z = 40, R0 = 5, C0 = 1, m = ([r, c]) => [(c - C0) * Z + Z / 2, (r - R0) * Z + Z / 2]; let t = '';
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) t += `<rect x="${c * Z}" y="${r * Z}" width="${Z}" height="${Z}" fill="${(r + c) & 1 ? '#c99a5b' : FELD_H}"/>`;
  t += hell.map((p) => stein(...m(p), 14, 1)).join('') + dunkel.map((p) => stein(...m(p), 14, 2)).join('');
  return bild(360, 360, titel, t + pfeil(weg.map(m)));
}
export function sudoku(titel, raster, { feld, ziffer, block = [], sperren = [] } = {}) {
  const Z = 40; let t = `<rect width="360" height="360" fill="#fffaf0"/>`;
  const zelle = (i, f) => `<rect x="${(i % 9) * Z}" y="${Math.floor(i / 9) * Z}" width="${Z}" height="${Z}" fill="${f}"/>`;
  t += block.map((i) => zelle(i, '#ffe9b0')).join('') + sperren.map((i) => zelle(i, '#ffc98a')).join('');
  if (feld !== undefined) t += zelle(feld, '#ff9200');
  for (let k = 0; k <= 9; k++) { const w = k % 3 ? 1 : 3; t += `<path d="M${k * Z} 0V360M0 ${k * Z}H360" stroke="#4b3a2c" stroke-width="${w}"/>`; }
  const zahl = (i, z, f) => `<text x="${(i % 9) * Z + 20}" y="${Math.floor(i / 9) * Z + 28}" font-size="23" font-weight="600" text-anchor="middle" fill="${f}">${z}</text>`;
  [...raster].forEach((z, i) => { if (z !== '0') t += zahl(i, z, '#2a211b'); });
  if (feld !== undefined) t += zahl(feld, ziffer, '#11121a');
  return bild(360, 360, titel, t);
}
