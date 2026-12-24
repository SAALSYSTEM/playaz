// Ausgestochen! – Zeichnen: Tisch, Teig mit Dicke, Förmchen aus Blech, Plätzchen, Backblech, Katze, Ofen, Dose, Girlande im Menü, Mehl und Funken.
import { FORMEN, DREH } from './engine.js';
import { bild } from './bilder.js';

const TAU = Math.PI * 2;
export const klemme = (v, a, b) => Math.min(b, Math.max(a, v)), misch = (a, b, u) => a + (b - a) * u;
export const sanft = (u) => u * u * (3 - 2 * u), auslauf = (u) => 1 - (1 - u) ** 3, feder = (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
export const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const wuerfel = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- Formen und Plätzchen
const pfade = new Map();
export function pfad(form) {
  let p = pfade.get(form); if (p) return p;
  const e = FORMEN[form].ecken; p = new Path2D(); p.moveTo(e[0], e[1]); for (let i = 2; i < e.length; i += 2) p.lineTo(e[i], e[i + 1]); p.closePath(); pfade.set(form, p); return p;
}
function maleForm(c, form, w, x, y, s) { c.translate(x, y); c.rotate(w); c.scale(s, s); return pfad(form); }
const bilder = new Map(), TON = { 20: '#a8714c', 21: '#8f5835', 22: '#4d2b19', 12: '#8a5023' };
// Plätzchenbild: sorte 1 hell, 2 Schoko; stand 0 roh, 1 goldgelb, 2 zu dunkel
function keksBild(form, sorte, stand) {
  const key = form + sorte + stand; if (bilder.has(key)) return bilder.get(key);
  const b = bild((stand ? 'keks-' : 'roh-') + form); if (!b.q) return null; if (sorte !== 2 && stand < 2) return b.q;
  const q = leinwand(b.w, b.h), c = q.getContext('2d'); c.drawImage(b.q, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = TON[(sorte === 2 ? 20 : 10) + stand]; c.fillRect(0, 0, q.width, q.height);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(b.q, 0, 0); bilder.set(key, q); return q;
}
// Plätzchen mittig zeichnen; s = Pixel je Einheit, stand darf Zwischenwerte haben (Farbe beim Backen)
export function keks(c, form, sorte, stand, x, y, s, w = 0, schatten = 1) {
  const [bx, by, bw, bh] = FORMEN[form].bild, a = Math.min(2, Math.floor(stand)), u = stand - a, alt = c.globalAlpha;
  if (schatten) { c.save(); c.fillStyle = 'rgba(84,42,8,.3)'; const p = maleForm(c, form, w, x + 1.4 * s * schatten, y + 3 * s * schatten, s); c.fill(p); c.restore(); }
  c.save(); maleForm(c, form, w, x, y, s); const q = keksBild(form, sorte, a);
  if (q) c.drawImage(q, bx, by, bw, bh); else { c.fillStyle = sorte === 2 ? '#8a5a3c' : '#f3cf7c'; c.fill(pfad(form)); }
  if (a < 2 && u > 0.01) { const r = keksBild(form, sorte, a + 1); if (r) { c.globalAlpha = alt * u; c.drawImage(r, bx, by, bw, bh); } }
  c.restore();
}
// Knopfbild für die Formen-Leiste
export function formBild(form, sorte, px = 132) { const q = leinwand(px, px), c = q.getContext('2d'), F = FORMEN[form].bild, s = px * 0.92 / Math.max(F[2], F[3]); keks(c, form, sorte || 1, 0, px / 2 - (F[0] + F[2] / 2) * s, px / 2 - (F[1] + F[3] / 2) * s, s, 0, 0.6); return q; }

// ---------------------------------------------------------------- Förmchen aus Blech: jede Wand einzeln nach ihrer Richtung beleuchtet
const STAHL = [[74, 82, 96], [150, 160, 176], [214, 221, 231], [255, 255, 255]];
function stahl(l) { l = klemme(l, 0, 0.999) * 3; const i = Math.floor(l), u = l - i, a = STAHL[i], b = STAHL[i + 1]; return `rgb(${a.map((v, j) => Math.round(misch(v, b[j], u))).join(',')})`; }
const RAND = { gut: ['#1f8a3b', '#8df29d', '#eafff0'], schlecht: ['#a8231c', '#ff9b8c', '#ffeae6'], ruhe: ['#5b6575', '#dfe5ee', '#ffffff'] };
export function foermchen(c, form, w, x, y, s, druck = 0, zustand = 'ruhe') {
  const e = FORMEN[form].ecken, n = e.length / 2, co = Math.cos(w) * s, si = Math.sin(w) * s, P = []; for (let i = 0; i < n; i++) P.push([x + e[2 * i] * co - e[2 * i + 1] * si, y + e[2 * i] * si + e[2 * i + 1] * co]);
  const h = (17 - 11 * druck) * s; let fl = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; fl += a[0] * b[1] - b[0] * a[1]; } const dreh = fl > 0 ? 1 : -1;
  const N = P.map((a, i) => { const b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l * dreh, -dx / l * dreh]; });
  // Richtung an den Ecken mitteln, damit das Blech rund glänzt; an spitzen Ecken bleibt die Kante
  const eck = (i, j) => { const p = N[(i + n) % n], q = N[(j + n) % n]; return p[0] * q[0] + p[1] * q[1] < 0.55 ? N[(i + n) % n] : [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const K = P.map((a, i) => { const b = P[(i + 1) % n]; return [a, b, eck(i, i - 1), eck(i, i + 1), a[1] + b[1], N[i][1] > 0]; }).sort((p, q) => p[4] - q[4]);
  const linie = (d) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1] - d) : c.moveTo(p[0], p[1] - d)); c.closePath(); };
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.save(); c.translate(2.4 * s, 4.4 * s); linie(0); c.strokeStyle = 'rgba(96,48,6,.34)'; c.lineWidth = 6 * s; c.stroke(); c.restore();   // Schatten auf dem Teig
  const hell = ([nx, ny], vorn) => (vorn ? 0.5 : 0.3) + 0.3 * Math.cos(Math.atan2(ny, nx) * 2 + 0.7) + 0.24 * Math.max(0, -nx * 0.7 + (vorn ? 0.5 : -0.2));
  for (const [a, b, na, nb, , vorn] of K) {
    const la = hell(na, vorn), lb = hell(nb, vorn); let f = stahl((la + lb) / 2); if (Math.abs(la - lb) > 0.02) { f = c.createLinearGradient(a[0], a[1], b[0], b[1]); f.addColorStop(0, stahl(la)); f.addColorStop(1, stahl(lb)); } c.fillStyle = c.strokeStyle = f; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] - h); c.lineTo(a[0], a[1] - h); c.closePath(); c.fill(); c.stroke();
  }
  linie(0); c.strokeStyle = 'rgba(70,46,20,.45)'; c.lineWidth = 0.9 * s; c.stroke();
  const [aussen, mitte, licht] = RAND[zustand]; linie(h); c.strokeStyle = aussen; c.lineWidth = 4.6 * s; c.stroke(); c.strokeStyle = mitte; c.lineWidth = 3 * s; c.stroke(); c.save(); c.translate(-0.5 * s, -0.6 * s); linie(h); c.strokeStyle = licht; c.lineWidth = 1.1 * s; c.stroke(); c.restore();
}

// ---------------------------------------------------------------- Szene
export function Szene(cv) {
  const c = cv.getContext('2d', { alpha: false }), S = { w: 390, h: 844, dpr: 2, ruhig: false, r: {}, V: null, teil: [], flug: [], texte: [], t: 0 };
  let T = null, mehlBild = null, hinterLager = new Map(), blechLager = new Map();
  S.c = c;
  S.groesse = () => { S.w = innerWidth; S.h = innerHeight; S.dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(S.w * S.dpr); cv.height = Math.round(S.h * S.dpr); hinterLager.clear(); blechLager.clear(); };
  S.leeren = () => { S.teil.length = S.flug.length = S.texte.length = 0; };

  // ---- Hintergründe einmal je Größe vorzeichnen
  function hinter(name, an = null) {
    const key = name + S.w + 'x' + S.h; let q = hinterLager.get(key);
    if (!q) {
      const b = bild(name); if (!b.q) { c.fillStyle = name === 'tisch' ? '#e2a96a' : '#f2d9b3'; c.fillRect(0, 0, S.w, S.h); return; }
      // Breite Bildschirme: das Bild steht in der Mitte, links und rechts schließt es gespiegelt an
      q = leinwand(cv.width, cv.height); const d = q.getContext('2d'), k = Math.max(cv.height / b.h, cv.width / (b.w * 3)), W = b.w * k, H = b.h * k, y = an ? klemme(cv.height * an[1] - H * an[0], cv.height - H, 0) : (cv.height - H) / 2, x = (cv.width - W) / 2;
      d.imageSmoothingQuality = 'high'; for (const [i, spiegel] of [[-1, true], [1, true], [0, false]]) { if (i && x <= 0) continue; d.save(); if (spiegel) { d.translate(x + W * (i < 0 ? 0 : 2), y); d.scale(-1, 1); d.drawImage(b.q, 0, 0, W + 1, H); } else d.drawImage(b.q, x, y, W, H); d.restore(); }
      hinterLager.set(key, q); q.lage = { x: x / S.dpr, y: y / S.dpr, k: k / S.dpr };
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(q, 0, 0); c.restore(); return q.lage;
  }

  // ---- Backblech in jeder Größe: Ecken bleiben, Kanten werden gestreckt. Samt Schatten einmal vorgezeichnet; fliegt es, wird das Bild nur skaliert (mw, mh = gezeichnete Größe)
  const RD = 18;
  S.blech = (x, y, w, h, d = c, mw = w, mh = h) => {
    const b = bild('blech'); if (!b.q) { d.fillStyle = '#3a4258'; d.fillRect(x, y, w, h); d.fillStyle = '#ecd3a4'; d.fillRect(x + 6, y + 6, w - 12, h - 12); return; }
    const key = Math.round(mw) + 'x' + Math.round(mh); let q = blechLager.get(key);
    if (!q) {
      const a = leinwand(mw * S.dpr, mh * S.dpr), e = a.getContext('2d'), s = 120, z = Math.min(46, mh * 0.3, mw * 0.2) * S.dpr, X = [0, s, b.w - s, b.w], Y = [0, s, b.h - s, b.h], A = [0, z, a.width - z, a.width], B = [0, z, a.height - z, a.height];
      e.imageSmoothingQuality = 'high'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e.drawImage(b.q, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], A[i] - (i ? 0.5 : 0), B[j] - (j ? 0.5 : 0), A[i + 1] - A[i] + 1, B[j + 1] - B[j] + 1);
      q = leinwand((mw + 2 * RD) * S.dpr, (mh + 2 * RD) * S.dpr); const f = q.getContext('2d'); f.shadowColor = 'rgba(60,28,4,.5)'; f.shadowBlur = 12 * S.dpr; f.shadowOffsetY = 5 * S.dpr; f.drawImage(a, RD * S.dpr, RD * S.dpr); blechLager.set(key, q); if (blechLager.size > 6) blechLager.delete(blechLager.keys().next().value);
    }
    const kx = w / mw, ky = h / mh; d.drawImage(q, x - RD * kx, y - RD * ky, (mw + 2 * RD) * kx, (mh + 2 * RD) * ky);
  };
  // Plätze auf dem Blech: möglichst große Fächer
  S.faecher = (n, R, rand = [0.05, 0.12]) => {
    const x0 = R.x + Math.max(10, R.w * rand[0]), y0 = R.y + Math.max(9, R.h * rand[1]), w = R.x * 2 + R.w - 2 * x0, h = R.y * 2 + R.h - 2 * y0; let best = null;
    for (let z = 1; z <= 6; z++) { const sp = Math.ceil(n / z), s = Math.min(w / sp, h / z); if (!best || s > best.s + 0.01) best = { s, z, sp }; }
    const l = []; for (let i = 0; i < n; i++) { const z = Math.floor(i / best.sp), inZ = z < best.z - 1 || n % best.sp === 0 ? Math.min(best.sp, n - z * best.sp) : n - z * best.sp, cw = Math.min(w / best.sp, best.s * 1.25), chh = h / best.z; l.push({ x: x0 + w / 2 + (i % best.sp - (inZ - 1) / 2) * cw, y: y0 + chh * (z + 0.5), s: best.s / 100 }); }
    return l;
  };

  // ---------------------------------------------------------------- Teig
  const kontur = (d, l) => { d.beginPath(); const n = l.length; let a = l[n - 1], b = l[0]; d.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 0; i < n; i++) { a = l[i]; b = l[(i + 1) % n]; d.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } d.closePath(); };
  function kacheln(d, x0, y0, x1, y1, dunkel) {
    const b = bild('teig'); d.fillStyle = dunkel ? '#8b5a3b' : '#f7d67e'; d.fillRect(x0, y0, x1 - x0, y1 - y0); if (!b.q) return; const g = 190;
    for (let y = y0; y < y1; y += g) for (let x = x0; x < x1; x += g) d.drawImage(b.q, x, y, g + 0.6, g + 0.6);
    if (dunkel) { d.save(); d.globalCompositeOperation = 'multiply'; d.fillStyle = '#a06a46'; d.fillRect(x0, y0, x1 - x0, y1 - y0); d.restore(); }
  }
  const halb = (d, s, weit = 900) => { const { nx, ny, d: a, mx, my } = s, px = mx + nx * a, py = my + ny * a; d.beginPath(); d.moveTo(px - ny * weit, py + nx * weit); d.lineTo(px + ny * weit, py - nx * weit); d.lineTo(px + ny * weit + nx * weit, py - nx * weit + ny * weit); d.lineTo(px - ny * weit + nx * weit, py + nx * weit + ny * weit); d.closePath(); };
  // Ausschnitt so wählen, dass der Teig das Feld gut füllt
  S.sicht = (t) => {
    const xs = t.kontur.map((p) => p[0]), ys = t.kontur.map((p) => p[1]), F = S.r.feld, x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 8, y1 = Math.max(...ys) + 12, k = Math.min(F.w / (x1 - x0), F.h / (y1 - y0), 2.5);
    S.V = { k, x: F.x + F.w / 2 - (x0 + x1) / 2 * k, y: F.y + F.h / 2 - (y0 + y1) / 2 * k, x0, x1, y0, y1 };
  };
  S.zuZelle = (px, py) => [(px - S.V.x) / S.V.k, (py - S.V.y) / S.V.k];
  S.zuBild = (x, y) => [S.V.x + x * S.V.k, S.V.y + y * S.V.k];
  // Grundfläche einmal je Teig, danach nach jedem Ausstechen nur Löcher, Wände und Schatten neu
  S.teigNeu = (t) => {
    S.sicht(t); const V = S.V, q = Math.min(4, V.k * S.dpr), rand = 18, ox = V.x0 - rand, oy = V.y0 - rand, w = (V.x1 - V.x0 + 2 * rand) * q, h = (V.y1 - V.y0 + 2 * rand) * q, mach = () => leinwand(w, h);
    const lage = (d) => { d.setTransform(q, 0, 0, q, -ox * q, -oy * q); return d; };
    T = { t, q, ox, oy, w: w / q, h: h / q, lage, grund: mach(), oben: mach(), zwei: mach(), wand: mach(), fertig: mach(), dunkel: t.schoko ? mach() : null, n: 0 };
    const d = lage(T.grund.getContext('2d')); d.save(); kontur(d, t.kontur); d.clip(); kacheln(d, V.x0, V.y0, V.x1, V.y1, false);
    if (t.schoko) { d.save(); halb(d, t.schoko); d.clip(); kacheln(d, V.x0, V.y0, V.x1, V.y1, true); d.restore(); const e = lage(T.dunkel.getContext('2d')); e.save(); kontur(e, t.kontur); e.clip(); halb(e, t.schoko); e.fill(); e.restore(); }
    d.restore(); d.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of t.bisse) { d.beginPath(); d.arc(x, y, r, 0, TAU); d.fill(); } d.globalCompositeOperation = 'source-over';
    const m = bild('mandel'); for (const [x, y, w2] of t.mandeln) { d.save(); d.translate(x, y); d.rotate(w2); d.fillStyle = 'rgba(120,62,14,.35)'; d.beginPath(); d.ellipse(0.8, 1.6, 8.6, 10.6, 0, 0, TAU); d.fill(); if (m.q) d.drawImage(m.q, -8.6, -10.5, 17.2, 21); d.restore(); }
    // Mehlstaub auf dem Tisch
    const r = wuerfel(t.seed || 1); mehlBild = mach(); const f = lage(mehlBild.getContext('2d'));
    for (let i = 0; i < 26; i++) { const p = t.kontur[Math.floor(r() * t.kontur.length)], x = p[0] + (r() - 0.5) * 46, y = p[1] + (r() - 0.5) * 46, g = 14 + r() * 34, v = f.createRadialGradient(x, y, 0, x, y, g); v.addColorStop(0, `rgba(255,252,244,${0.18 + r() * 0.28})`); v.addColorStop(1, 'rgba(255,252,244,0)'); f.fillStyle = v; f.fillRect(x - g, y - g, 2 * g, 2 * g); }
    f.fillStyle = 'rgba(255,253,247,.75)'; for (let i = 0; i < 210; i++) { const p = t.kontur[Math.floor(r() * t.kontur.length)]; f.beginPath(); f.arc(p[0] + (r() - 0.5) * 70, p[1] + (r() - 0.5) * 70, 0.35 + r() * 0.9, 0, TAU); f.fill(); }
    S.teigSchnitt();
  };
  S.teigSchnitt = () => {
    const { t, q, lage, w, h } = T, voll = (d, bildchen, dx = 0, dy = 0) => { d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.drawImage(bildchen, dx, dy); d.restore(); }, W = T.oben.width, H = T.oben.height;
    const frisch = (l, op = 'source-over') => { const d = lage(l.getContext('2d')); d.globalCompositeOperation = 'source-over'; d.clearRect(T.ox, T.oy, w, h); d.globalCompositeOperation = op; return d; };
    let d = frisch(T.oben); voll(d, T.grund); d.globalCompositeOperation = 'destination-out'; d.lineJoin = 'round'; for (const [form, r, x, y] of t.schnitte) { d.save(); const p = maleForm(d, form, r * TAU / DREH, x, y, 1); d.fill(p); d.lineWidth = 1.7; d.stroke(p); d.restore(); } d.globalCompositeOperation = 'source-over';
    // Wand: dieselbe Fläche dunkler, nach unten gestapelt
    let e = frisch(T.wand); voll(e, T.oben); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#c58a35'; e.fillRect(T.ox, T.oy, w, h); if (T.dunkel) { e.globalCompositeOperation = 'source-atop'; e.fillStyle = '#5d3620'; halb(e, t.schoko); e.fill(); } e.globalCompositeOperation = 'source-over';
    // Kanten: innen unten rechts dunkler, oben links heller
    let z = frisch(T.zwei); z.fillStyle = '#000'; z.fillRect(T.ox, T.oy, w, h); z.globalCompositeOperation = 'destination-out'; voll(z, T.oben); z.globalCompositeOperation = 'source-over';
    d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-atop'; const weg = W * 2;
    d.shadowColor = 'rgba(150,86,14,.75)'; d.shadowBlur = 7 * q; d.shadowOffsetX = weg - 1.6 * q; d.shadowOffsetY = -2.6 * q; d.drawImage(T.zwei, -weg, 0);
    d.shadowColor = 'rgba(255,250,222,.95)'; d.shadowBlur = 2.4 * q; d.shadowOffsetX = weg + 1.1 * q; d.shadowOffsetY = 1.5 * q; d.drawImage(T.zwei, -weg, 0); d.restore();
    const f = frisch(T.fertig); voll(f, mehlBild); f.save(); f.setTransform(1, 0, 0, 1, 0, 0); f.shadowColor = 'rgba(88,42,6,.55)'; f.shadowBlur = 9 * q; f.shadowOffsetX = 2 * q; f.shadowOffsetY = 7 * q; f.drawImage(T.wand, 0, 0); f.restore();
    for (let i = Math.round(4.2 * q); i > 0; i -= 2) voll(f, T.wand, 0, i); voll(f, T.oben); T.n++;
  };
  S.teigDa = () => !!T;
  S.teigWeg = () => { T = null; };
  function teigBild(alpha = 1) { if (!T) return; c.save(); c.globalAlpha = alpha; const [x, y] = S.zuBild(T.ox, T.oy); c.drawImage(T.fertig, x, y, T.w * S.V.k, T.h * S.V.k); c.restore(); }

  // Teig beim Ausrollen: von der Kugel (p = 0) zum fertigen Umriss (p = 1)
  function rollTeig(t, p, wackel) {
    const V = S.V, k = V.k, mx = (V.x0 + V.x1) / 2, my = (V.y0 + V.y1) / 2, u = sanft(p), R0 = Math.sqrt(t.flaeche0 ? t.flaeche / Math.PI : 9000) * 0.5, l = t.kontur.map(([x, y], i) => { const dx = x - mx, dy = y - my, r = Math.hypot(dx, dy), w = Math.atan2(dy, dx), q = misch(R0, r, u) * (1 + Math.sin(i * 0.21 + wackel) * 0.012 * (1 - u)); return [mx + Math.cos(w) * q, my + Math.sin(w) * q]; }), dick = misch(20, 4.2, u);
    c.save(); c.translate(V.x, V.y); c.scale(k, k);
    c.save(); c.translate(3, dick + 5); kontur(c, l); c.fillStyle = 'rgba(88,42,6,.28)'; c.fill(); c.translate(0, 3); c.fillStyle = 'rgba(88,42,6,.14)'; c.fill(); c.restore();
    const lage = Math.max(2, Math.round(dick / 1.5)); for (let i = lage; i > 0; i--) { c.save(); c.translate(0, dick * i / lage); kontur(c, l); c.fillStyle = i === lage ? '#a8722a' : '#cf9640'; c.fill(); if (t.schoko) { c.clip(); halb(c, t.schoko); c.fillStyle = '#5d3620'; c.fill(); } c.restore(); }
    c.save(); kontur(c, l); c.clip(); kacheln(c, V.x0 - 4, V.y0 - 4, V.x1 + 4, V.y1 + 4, false); if (t.schoko) { c.save(); halb(c, t.schoko); c.clip(); kacheln(c, V.x0 - 4, V.y0 - 4, V.x1 + 4, V.y1 + 4, true); c.restore(); }
    const R = misch(R0, (V.x1 - V.x0) / 2, u), g = c.createRadialGradient(mx - R * 0.35, my - R * 0.42, R * 0.1, mx, my, R * 1.25); g.addColorStop(0, `rgba(255,252,230,${0.6 - 0.42 * u})`); g.addColorStop(0.55, 'rgba(255,240,190,0)'); g.addColorStop(1, `rgba(146,84,14,${0.55 - 0.3 * u})`); c.fillStyle = g; c.fillRect(V.x0 - 10, V.y0 - 10, V.x1 - V.x0 + 20, V.y1 - V.y0 + 20); c.restore(); c.restore();
  }
  function nudelholz(x, y, breite, schraeg = 0) { const b = bild('nudelholz'); if (!b.q) return; const h = breite * b.h / b.w; c.save(); c.translate(x, y); c.rotate(schraeg); c.fillStyle = 'rgba(84,40,6,.3)'; c.beginPath(); c.ellipse(3, h * 0.4, breite * 0.42, h * 0.24, 0, 0, TAU); c.fill(); c.drawImage(b.q, -breite / 2, -h / 2, breite, h); c.restore(); }

  // ---------------------------------------------------------------- Förmchen auf dem Teig
  let rot = null, hilf = null;
  function ueberstand(s) { // was neben dem Teig läge, rot zeigen
    if (!T) return; const V = S.V, q = T.q, g = 152 * q; if (!rot || rot.width !== Math.round(g)) rot = leinwand(g, g); const d = rot.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, g, g);
    d.setTransform(q, 0, 0, q, g / 2, g / 2); d.save(); d.rotate(s.r * TAU / DREH); d.fillStyle = '#ff2d2d'; d.fill(pfad(s.form)); d.restore(); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'destination-out';
    const lx = g / 2 - (s.x - T.ox) * q, ly = g / 2 - (s.y - T.oy) * q;
    if (T.dunkel && s.sorte) { // nur die gewünschte Teigsorte zählt
      if (!hilf || hilf.width !== rot.width) hilf = leinwand(rot.width, rot.width); const f = hilf.getContext('2d'); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, g, g); f.drawImage(T.oben, lx, ly); f.globalCompositeOperation = s.sorte === 2 ? 'destination-in' : 'destination-out'; f.drawImage(T.dunkel, lx, ly); d.drawImage(hilf, 0, 0);
    } else d.drawImage(T.oben, lx, ly);
    const [X, Y] = S.zuBild(s.x, s.y), G = g / q * V.k; c.save(); c.globalAlpha = 0.5 + 0.14 * Math.sin(S.t * 7); c.drawImage(rot, X - G / 2, Y - G / 2, G, G); c.restore();
  }
  function aufTeig(z) {
    const s = z.stech, V = S.V; if (!s || !s.da) return; const [X, Y] = S.zuBild(s.x, s.y), k = V.k, zustand = s.ruhe && !s.drueckt ? 'ruhe' : s.ok ? 'gut' : 'schlecht';
    c.save(); const p = maleForm(c, s.form, s.w, X, Y, k); c.fillStyle = zustand === 'gut' ? 'rgba(110,235,120,.24)' : 'rgba(255,255,255,.1)'; c.fill(p); c.restore();
    if (zustand === 'schlecht') ueberstand(s); foermchen(c, s.form, s.w, X, Y, k, s.druck, zustand);
  }
  function tippBild(p) { if (!p) return; const [X, Y] = S.zuBild(p.x, p.y), a = Math.min(1, p.t * 3); c.save(); c.globalAlpha = a * (0.86 + 0.14 * Math.sin(S.t * 8)); const q = maleForm(c, p.form, p.r * TAU / DREH, X, Y, S.V.k); c.fillStyle = 'rgba(255,222,60,.72)'; c.fill(q); c.lineWidth = 3.4 / S.V.k; c.strokeStyle = '#ffffff'; c.stroke(q); c.lineWidth = 2.4 / S.V.k; c.setLineDash([7 / S.V.k, 6 / S.V.k]); c.lineDashOffset = -S.t * 22; c.strokeStyle = '#d35f00'; c.stroke(q); c.restore(); }

  // ---------------------------------------------------------------- Bestellung auf dem Blech
  function bestellung(z) {
    const R = S.r.blech, st = z.st; if (!R || !R.w || !st) return; S.blech(R.x, R.y, R.w, R.h);
    const alle = st.modus === 'tagesteig' ? st.fertig.map((f) => ({ form: f, da: 1 })) : [...st.plaetze, ...st.extra.map((e) => ({ ...e, da: e.sorte, extra: true }))], n = Math.max(alle.length, st.modus === 'tagesteig' ? 10 : 1), F = S.faecher(n, R); z.faecher = F;
    alle.forEach((p, i) => {
      const f = F[i], unterwegs = S.flug.some((q) => q.platz === i), mitte = FORMEN[p.form].bild, s = f.s * 1.02, x = f.x - (mitte[0] + mitte[2] / 2) * s, y = f.y - (mitte[1] + mitte[3] / 2) * s, neu = p.t ? klemme((S.t - p.t) / 0.3, 0, 1) : 1;
      if (!p.extra && (!p.da || unterwegs) && st.modus !== 'tagesteig') { c.save(); const q = maleForm(c, p.form, 0, x, y, s); c.fillStyle = p.sorte === 2 ? 'rgba(92,48,22,.42)' : 'rgba(150,100,44,.2)'; c.fill(q); c.lineWidth = 1.3 / s; c.setLineDash([3.4 / s, 2.6 / s]); c.strokeStyle = p.sorte === 2 ? '#5d3620' : 'rgba(132,78,26,.85)'; c.stroke(q); c.restore(); }
      if (p.da && !unterwegs) { const hopp = 1 + 0.18 * Math.sin(neu * Math.PI); keks(c, p.form, p.da, 0, x, y, s * hopp, 0, 1.1); }
    });
  }
  S.platzMitte = (z, i) => { const f = z.faecher && z.faecher[i], st = z.st; if (!f) return null; const alle = st.modus === 'tagesteig' ? st.fertig : [...st.plaetze, ...st.extra].map((p) => p.form), m = FORMEN[alle[i]].bild, s = f.s * 1.02; return { x: f.x - (m[0] + m[2] / 2) * s, y: f.y - (m[1] + m[3] / 2) * s, s, mx: f.x, my: f.y }; };
  // Kundschaft als rundes Bild, Ohren ragen heraus
  function kunde(z) {
    const R = S.r.kunde; if (!R || !R.w || !z.kunde) return; const b = bild(z.kunde), r = Math.min(R.w, R.h) / 2 - 3, x = R.x + R.w / 2, froh = z.kundeFroh > 0 ? Math.abs(Math.sin(S.t * 11)) * 7 * Math.min(1, z.kundeFroh * 2) : 0, y = R.y + R.h - r - 3;
    let k = blechLager.get('kreis' + r); if (!k) { const m = r + 16, D2 = S.dpr; k = leinwand(2 * m * D2, 2 * m * D2); const d = k.getContext('2d'); d.scale(D2, D2); d.translate(m, m); d.save(); d.shadowColor = 'rgba(60,28,4,.45)'; d.shadowBlur = 8 * D2; d.shadowOffsetY = 3 * D2; d.fillStyle = '#c8302e'; d.beginPath(); d.arc(0, 0, r + 3, 0, TAU); d.fill(); d.restore(); const g = d.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#dff2ff'); g.addColorStop(1, '#8fc6ee'); d.fillStyle = g; d.beginPath(); d.arc(0, 0, r, 0, TAU); d.fill(); blechLager.set('kreis' + r, k); }
    c.drawImage(k, x - r - 16, y - r - 16, 2 * (r + 16), 2 * (r + 16));
    if (!b.q) return; const w = r * 1.92, h = w * b.h / b.w; c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.lineTo(x - r - 8, y - r * 2.4); c.lineTo(x + r + 8, y - r * 2.4); c.closePath(); c.clip(); c.drawImage(b.q, x - w / 2, y - r * 1.13 - froh, w, h); c.restore();
  }

  // ---------------------------------------------------------------- Katze: Kopf schaut vom Rand herein, die Pfote greift aufs Blech
  let arm = null;
  function armBild() { const b = bild('pfote'); if (arm || !b.q) return arm; const roh = leinwand(900, b.h), d = roh.getContext('2d'); d.drawImage(b.q, 0, 0, 326, b.h, 0, 0, 326, b.h); for (let x = 326; x < 900; x++) { const q = 200 + (x - 326 + 20) % 120, hoch = 146 / misch(103, 150, (q - 200) / 126); d.drawImage(b.q, q, 0, 1, b.h, x, 83 - 83 * hoch, 1.5, b.h * hoch); } arm = leinwand(940, b.h + 40); const e = arm.getContext('2d'); e.shadowColor = 'rgba(50,22,2,.42)'; e.shadowBlur = 16; e.shadowOffsetY = 10; e.drawImage(roh, 20, 10); return arm; }
  S.katzeOrt = (k) => { const re = k.seite > 0, u = sanft(klemme(k.kopf, 0, 1)), kx = re ? S.w : 0; return { kopf: { x: kx + (re ? -1 : 1) * 38 * u, y: k.ky, r: 58 }, pfote: k.greif > 0 ? { x: misch(re ? S.w + 40 : -40, k.zx, sanft(klemme(k.greif, 0, 1))), y: k.zy, r: 46 } : null }; };
  function katze(k) {
    if (!k || !k.an) return; const re = k.seite > 0, u = k.weg ? 1 - auslauf(klemme(k.weg, 0, 1)) : feder(klemme(k.kopf, 0, 1)), b = bild('katze-kopf'), br = 122, tief = br * 300 / 358;
    if (b.q) { c.save(); c.translate(re ? S.w + (1 - u) * tief : -(1 - u) * tief, k.ky + Math.sin(S.t * 3) * 2.5); c.rotate(re ? -Math.PI / 2 : Math.PI / 2); c.drawImage(b.q, -br / 2, -tief + 1, br, tief); c.restore(); }
    const a = armBild(); if (!a || k.greif <= 0) return; const v = k.weg ? klemme(k.greif, 0, 1) * (1 - auslauf(klemme(k.weg, 0, 1))) : sanft(klemme(k.greif, 0, 1)), h = 66, s = h / 170, x = misch(re ? S.w + 30 : -30, k.zx, v);
    c.save(); c.translate(x, k.zy + Math.sin(S.t * 13) * 1.6 * (1 - v)); if (!re) c.scale(-1, 1); c.drawImage(a, -34 * s * 1.6 - 20 * s, -h / 2 - 10 * s, a.width * s, a.height * s); c.restore();
    if (k.beute) { const p = k.beute; keks(c, p.form, p.sorte, 0, x + (re ? 6 : -6), k.zy + 4, p.s, 0.4, 0); }
  }

  // ---------------------------------------------------------------- Ofen
  S.ofenOrt = () => { const b = bild('ofen'), hoch = S.h > S.w * 1.05, platz = S.r.ofen, br = Math.min(platz.w, platz.h * 820 / 957), ho = br * 957 / 820, x = platz.x + (platz.w - br) / 2, y = platz.y + platz.h - ho; return { b, hoch, x, y, w: br, h: ho, fx: x + br * 0.097, fy: y + ho * 0.414, fw: br * 0.806, fh: ho * 0.373 }; };
  function ofen(z) {
    const O = S.ofenOrt(), o = z.ofen, st = z.st, alle = z.kekse; c.fillStyle = 'rgba(60,24,4,.35)'; c.beginPath(); c.ellipse(O.x + O.w / 2, O.y + O.h - 3, O.w * 0.52, O.w * 0.05, 0, 0, TAU); c.fill();
    if (O.b.q) c.drawImage(O.b.q, O.x, O.y, O.w, O.h);
    const glut = 0.5 + 0.12 * Math.sin(S.t * 5) + 0.06 * Math.sin(S.t * 13.7), n = alle.length;
    c.save(); c.beginPath(); c.roundRect ? c.roundRect(O.fx, O.fy, O.fw, O.fh, O.fw * 0.05) : c.rect(O.fx, O.fy, O.fw, O.fh); c.clip();
    if (o.offen > 0) { c.fillStyle = `rgba(255,170,60,${0.3 * o.offen})`; c.fillRect(O.fx, O.fy, O.fw, O.fh); }
    if (o.drin) {
      const F = S.faecher(n, { x: 0, y: 0, w: O.fw * 0.94, h: O.fh * 1.06 }, [0.02, 0.05]), oben = O.fy + O.fh * 0.09, st2 = 0.8;
      c.fillStyle = '#2c3142'; c.beginPath(); c.moveTo(O.fx + O.fw * 0.07, oben); c.lineTo(O.fx + O.fw * 0.93, oben); c.lineTo(O.fx + O.fw * 1.0, oben + O.fh * 0.88); c.lineTo(O.fx, oben + O.fh * 0.88); c.closePath(); c.fill(); c.fillStyle = '#d9ae74'; c.beginPath(); c.moveTo(O.fx + O.fw * 0.09, oben + 3); c.lineTo(O.fx + O.fw * 0.91, oben + 3); c.lineTo(O.fx + O.fw * 0.975, oben + O.fh * 0.86); c.lineTo(O.fx + O.fw * 0.025, oben + O.fh * 0.86); c.closePath(); c.fill();
      alle.forEach((p, i) => { const f = F[i], m = FORMEN[p.form].bild, tiefe = f.y / (O.fh * 1.06), q = f.s * (0.9 + 0.12 * tiefe) * (1 + 0.07 * Math.min(1, o.braun)), auf = o.braun > 0.12 && o.braun < 1 ? Math.sin(S.t * 6 + i) * 0.006 : 0; c.save(); c.translate(O.fx + O.fw * 0.03 + f.x, O.fy + O.fh * 0.03 + f.y * 0.9); c.scale(1 + auf, st2 - auf); keks(c, p.form, p.sorte, o.braun, -(m[0] + m[2] / 2) * q, -(m[1] + m[3] / 2) * q, q, 0, 0.8); c.restore(); });
    }
    const g = c.createRadialGradient(O.fx + O.fw / 2, O.fy + O.fh * 1.05, 5, O.fx + O.fw / 2, O.fy + O.fh * 0.7, O.fw * 0.75); g.addColorStop(0, `rgba(255,150,40,${0.42 * glut})`); g.addColorStop(1, 'rgba(120,20,0,.16)'); c.fillStyle = g; c.fillRect(O.fx, O.fy, O.fw, O.fh);
    c.globalAlpha = 0.13; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(O.fx + O.fw * 0.1, O.fy); c.lineTo(O.fx + O.fw * 0.3, O.fy); c.lineTo(O.fx + O.fw * 0.12, O.fy + O.fh); c.lineTo(O.fx - O.fw * 0.08, O.fy + O.fh); c.closePath(); c.fill(); c.restore();
    if (o.offen > 0) { c.save(); c.globalAlpha = o.offen; const g2 = c.createRadialGradient(O.fx + O.fw / 2, O.fy + O.fh / 2, 10, O.fx + O.fw / 2, O.fy + O.fh / 2, O.fw * 0.8); g2.addColorStop(0, 'rgba(255,200,90,.55)'); g2.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g2; c.fillRect(O.x - 60, O.y, O.w + 120, O.h); c.restore(); }
    // Blech fliegt hinein oder heraus
    if (o.blech) { const u = o.blech.u, B0 = o.blech.von, x = misch(B0.x, O.fx + O.fw * 0.06, u), y = misch(B0.y, O.fy + O.fh * 0.1, u) - Math.sin(u * Math.PI) * 30, w = misch(B0.w, O.fw * 0.88, u), h = misch(B0.h, O.fh * 0.8, u); S.blech(x, y, w, h, c, B0.w, B0.h); const F = S.faecher(n, { x, y, w, h }); alle.forEach((p, i) => { const f = F[i], m = FORMEN[p.form].bild, q = f.s; keks(c, p.form, p.sorte, o.braun, f.x - (m[0] + m[2] / 2) * q, f.y - (m[1] + m[3] / 2) * q, q); }); }
  }

  // ---------------------------------------------------------------- Dose zum Verschenken
  S.doseOrt = () => { const br = Math.min(S.w * 0.72, S.h * 0.44, 380); return { x: S.w / 2, y: S.h * 0.56, w: br }; };
  function dose(z) {
    const D = S.doseOrt(), p = z.packen, zu = p.zu, b = bild(zu ? 'dose' : 'dose-offen'), stoss = p.stoss > 0 ? Math.sin(p.stoss * Math.PI) * 0.05 : 0;
    c.fillStyle = 'rgba(70,30,4,.3)'; c.beginPath(); c.ellipse(D.x, D.y + D.w * 0.36, D.w * 0.52, D.w * 0.09, 0, 0, TAU); c.fill();
    if (b.q) { const w = D.w * (zu ? 0.86 : 1), h = w * b.h / b.w; c.save(); c.translate(D.x, D.y + D.w * 0.38); c.scale(1 + stoss, 1 - stoss); c.drawImage(b.q, -w / 2, -h, w, h); c.restore(); }
  }
  function figur(name, x, y, h, hopp = 0) { const b = bild(name); if (!b.q || h < 20) return; const w = h * b.w / b.h; c.fillStyle = 'rgba(70,30,4,.28)'; c.beginPath(); c.ellipse(x, y - 1, w * 0.4, w * 0.09, 0, 0, TAU); c.fill(); c.drawImage(b.q, x - w / 2, y - h - hopp, w, h); }

  // ---------------------------------------------------------------- Teilchen, Flüge, Texte
  const weg = () => S.ruhig ? 0.35 : 1;
  S.mehl = (x, y, n = 10, r = 46) => { for (let i = 0; i < n * weg(); i++) { const w = Math.random() * TAU, v = 30 + Math.random() * 90; S.teil.push({ a: 'mehl', x: x + Math.cos(w) * r * 0.5 * Math.random(), y: y + Math.sin(w) * r * 0.5 * Math.random(), vx: Math.cos(w) * v, vy: Math.sin(w) * v * 0.6 - 16, r: 5 + Math.random() * 11, t: 0, d: 0.5 + Math.random() * 0.5 }); } };
  S.funken = (x, y, n = 14, farben = ['#ffe27a', '#ffffff', '#ffb52e'], v0 = 150) => { for (let i = 0; i < n * weg(); i++) { const w = Math.random() * TAU, v = v0 * (0.4 + Math.random() * 0.8); S.teil.push({ a: 'stern', x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 50, g: 200, r: 3 + Math.random() * 5, f: farben[i % farben.length], w: Math.random() * TAU, t: 0, d: 0.6 + Math.random() * 0.6 }); } };
  S.kruemel = (x, y, n = 10, f = '#d99a3a') => { for (let i = 0; i < n * weg(); i++) { const w = Math.random() * TAU, v = 40 + Math.random() * 130; S.teil.push({ a: 'kruemel', x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 90, g: 520, r: 1.4 + Math.random() * 2.6, f, w: Math.random() * TAU, t: 0, d: 0.5 + Math.random() * 0.4 }); } };
  S.dampf = (x, y, n = 1, f = '255,255,255', gross = 1) => { for (let i = 0; i < n; i++) S.teil.push({ a: 'dampf', x: x + (Math.random() - 0.5) * 60 * gross, y, vx: (Math.random() - 0.5) * 16, vy: -34 - Math.random() * 34, r: (9 + Math.random() * 14) * gross, f, t: 0, d: 1.1 + Math.random() * 0.8 }); };
  S.herzen = (x, y, n = 6) => { for (let i = 0; i < n * weg(); i++) S.teil.push({ a: 'herz', x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 40, vy: -70 - Math.random() * 60, r: 8 + Math.random() * 8, f: ['#ff4f6d', '#ff86a0'][i % 2], t: -i * 0.07, d: 1.2 }); };
  S.konfetti = (n = 60) => { for (let i = 0; i < n * weg(); i++) S.teil.push({ a: 'konfetti', x: Math.random() * S.w, y: -20 - Math.random() * S.h * 0.3, vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 110, g: 60, r: 4 + Math.random() * 4, f: ['#ffd21c', '#ff4f6d', '#4fb4ff', '#6cc24a', '#ffffff'][i % 5], w: Math.random() * TAU, t: 0, d: 2.6 }); };
  S.text = (x, y, t, f = '#ffffff', gr = 24, d = 1.1) => { S.texte.push({ x: klemme(x, 70, S.w - 70), y: Math.max(gr + 6, y), t, f, gr, z: 0, d }); };
  function teilchen(dt) {
    S.teil = S.teil.filter((p) => (p.t += dt) < p.d); if (S.teil.length > 420) S.teil.splice(0, S.teil.length - 420);
    for (const p of S.teil) {
      if (p.t < 0) continue; if (p.g) p.vy += p.g * dt; else { p.vx *= 1 - 2 * dt; p.vy *= 1 - (p.a === 'mehl' ? 2.6 : 0.4) * dt; } p.x += p.vx * dt; p.y += p.vy * dt; const u = p.t / p.d, a = 1 - u * u; c.save(); c.translate(p.x, p.y);
      if (p.a === 'mehl') { c.globalAlpha = 0.5 * (1 - u); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(0, 0, p.r * (0.6 + u), 0, TAU); c.fill(); }
      else if (p.a === 'dampf') { c.globalAlpha = 0.34 * Math.sin(Math.min(1, u * 1.1) * Math.PI); c.fillStyle = `rgb(${p.f})`; c.beginPath(); c.arc(0, 0, p.r * (0.7 + u * 1.2), 0, TAU); c.fill(); }
      else if (p.a === 'herz') { c.globalAlpha = a; c.fillStyle = p.f; const r = p.r; c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.8, -r * 1.2, 0, -r * 0.35); c.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.2, 0, r * 0.9); c.fill(); }
      else if (p.a === 'stern') { c.globalAlpha = a; c.rotate(p.w + p.t * 5); c.fillStyle = p.f; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? p.r * 0.36 : p.r, w = i * Math.PI / 4; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.fill(); }
      else { c.globalAlpha = Math.min(1, a * 1.6); c.rotate(p.w + p.t * 6); if (p.a === 'konfetti') c.scale(1, Math.cos(p.t * 9 + p.w)); c.fillStyle = p.f; c.fillRect(-p.r, -p.r * 0.7, p.r * 2, p.r * 1.4); }
      c.restore();
    }
  }
  function fluege(dt, z) {
    for (const f of S.flug) {
      f.t += dt; if (f.t < 0) continue; const u = klemme(f.t / f.d, 0, 1), v = sanft(u), n = f.nach(z) || f.von, x = misch(f.von.x, n.x, v), y = misch(f.von.y, n.y, v) - Math.sin(u * Math.PI) * f.hoch, s = misch(f.von.s, n.s, v) * (1 + 0.22 * Math.sin(u * Math.PI)), w = misch(f.von.w || 0, n.w || 0, v);
      if (f.bild) { c.save(); c.translate(x, y); c.rotate(w); c.drawImage(f.bild, -f.bw * s / 2, -f.bh * s / 2, f.bw * s, f.bh * s); c.restore(); } else keks(c, f.form, f.sorte, f.stand || 0, x, y, s, w, 1 + 3 * Math.sin(u * Math.PI)); if (u >= 1) { f.fertig = true; f.an && f.an(); }
    }
    S.flug = S.flug.filter((f) => !f.fertig);
  }
  function texte(dt) { S.texte = S.texte.filter((p) => (p.z += dt) < p.d); for (const p of S.texte) { const u = p.z / p.d, s = u < 0.18 ? feder(u / 0.18) : 1; c.save(); c.translate(p.x, p.y - 34 * auslauf(u)); c.scale(s, s); c.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; c.font = `700 ${p.gr}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = p.gr * 0.26; c.strokeStyle = '#5b2a0c'; c.strokeText(p.t, 0, 0); c.fillStyle = p.f; c.fillText(p.t, 0, 0); c.restore(); } }
  function hand(x, y, a = 1) { c.save(); c.globalAlpha = a; c.translate(x, y); c.lineWidth = 3.4; c.strokeStyle = '#5b2a0c'; c.fillStyle = '#ffffff'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-5, 2); c.quadraticCurveTo(-6, -8, 0, -8); c.quadraticCurveTo(6, -8, 5.6, 2); c.lineTo(5.6, 16); c.quadraticCurveTo(26, 15, 26, 26); c.lineTo(24, 42); c.quadraticCurveTo(22, 52, 12, 52); c.lineTo(1, 52); c.quadraticCurveTo(-6, 52, -10, 44); c.lineTo(-21, 27); c.quadraticCurveTo(-19, 18, -10, 22); c.lineTo(-5, 27); c.closePath(); c.fill(); c.stroke(); c.restore(); }

  // ---------------------------------------------------------------- Menü: Küche, Girlande mit den gesammelten Formen, Wichtel und Katze
  const LICHTER = [[122, 40], [158, 78], [205, 60], [250, 22], [306, 14], [352, 36], [396, 70], [432, 116], [440, 180]];
  function menue(z) {
    const L = hinter('kueche', [0.752, S.h > S.w ? 0.75 : 0.7]); if (!L) return; const hoch = S.h > S.w * 1.05, theke = L.y + 1200 * L.k;
    c.save(); c.globalCompositeOperation = 'lighter'; LICHTER.forEach(([x, y], i) => { const X = L.x + x * L.k, Y = L.y + y * L.k, r = 26 * L.k * 1.6, a = 0.24 + 0.2 * Math.sin(S.t * 2.1 + i * 1.9), g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,214,120,${a})`); g.addColorStop(1, 'rgba(255,180,60,0)'); c.fillStyle = g; c.fillRect(X - r, Y - r, 2 * r, 2 * r); }); c.restore();
    const U = S.r.menue || { oben: S.h * 0.36, unten: S.h * 0.75, x0: 0, x1: S.w }, n = z.girlande.length, b = U.x1 - U.x0, hoehe = U.unten - U.oben, y0 = U.oben, dh = Math.min(hoehe * 0.16, 44), seil = (u) => y0 + Math.sin(u * Math.PI) * dh;
    c.save(); c.beginPath(); c.rect(U.x0, 0, b, S.h); c.clip(); c.lineCap = 'round'; for (const [f, d, dash] of [['rgba(70,30,6,.25)', 6, null], ['#c8302e', 4, null], ['#fff6e6', 4, [6, 9]]]) { c.save(); if (f.startsWith('rgba')) c.translate(2, 4); if (dash) c.setLineDash(dash); c.strokeStyle = f; c.lineWidth = d; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, x = U.x0 - 10 + (b + 20) * u; i ? c.lineTo(x, seil(u)) : c.moveTo(x, seil(u)); } c.stroke(); c.restore(); }
    const fh = Math.min(hoehe * (hoch ? 0.6 : 0.5), S.h * 0.32, 300), pl = Math.min(b / (n + 0.35), 150), gr = Math.max(30, Math.min(pl * 0.92, (hoehe - fh * (hoch ? 0.95 : 0.7)) * 0.8, 128)); z.girlande.forEach((g, i) => {
      const u = 0.5 + (i - (n - 1) / 2) * pl / b, x = U.x0 + u * b, y = seil(u), w = Math.sin(S.t * 1.3 + i * 1.7) * 0.07, s = gr / 100; c.save(); c.translate(x, y); c.rotate(w); c.strokeStyle = '#c8302e'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, gr * 0.17); c.stroke(); c.fillStyle = '#c8302e'; c.beginPath(); c.ellipse(-6, 1, 7, 4.2, 0.5, 0, TAU); c.ellipse(6, 1, 7, 4.2, -0.5, 0, TAU); c.fill();
      if (g.bild) c.drawImage(g.bild, -gr * 0.6, gr * 0.05, gr * 1.2, gr * 1.2); else keks(c, g.form, 1, 1, 0, gr * 0.62, s); c.restore();
    }); c.restore();
    const fuss = Math.min(U.unten + 6, theke + (S.h - theke) * 0.5), mitte = U.x0 + b / 2, ab = Math.min(b * 0.27, 330); figur('wichtel-winkt', mitte - ab, fuss, fh, Math.abs(Math.sin(S.t * 2.2)) * 5); figur('katze-keks', mitte + ab, fuss, fh * 0.72, 0);
  }

  // ---------------------------------------------------------------- Ein Bild
  S.zeichne = (z, dt) => {
    S.t += dt; c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'high';
    if (z.phase === 'menu') { menue(z); teilchen(dt); return; }
    if (z.phase === 'ofen') { hinter('kueche', [0.752, S.h > S.w ? 0.75 : 0.7]); ofen(z); teilchen(dt); fluege(dt, z); texte(dt); return; }
    hinter('tisch');
    if (z.phase === 'deko') { z.deko.zeichne(c, dt); teilchen(dt); texte(dt); return; }
    if (z.phase === 'packen') { const D = S.doseOrt(); dose(z); fluege(dt, z); const f = z.packen.froh; if (f > 0) { figur(z.kunde, S.w / 2 - Math.min(S.w * 0.27, 210), D.y - D.w * 0.02, Math.min(S.h * 0.25, 220) * feder(Math.min(1, f * 2)), Math.abs(Math.sin(S.t * 7)) * 14); figur('wichtel-jubelt', S.w / 2 + Math.min(S.w * 0.27, 210), D.y - D.w * 0.02, Math.min(S.h * 0.25, 220) * feder(Math.min(1, f * 2)), Math.abs(Math.cos(S.t * 7)) * 14); dose(z); } teilchen(dt); texte(dt); return; }
    // Backstube
    const st = z.st, V = S.V; if (st && V) {
      if (z.phase === 'rollen') { rollTeig(st.teig, z.rollen.p, S.t * 3); const p = z.rollen.pin; if (p) nudelholz(p.x, p.y, Math.min(S.r.feld.w * 1.02, (V.x1 - V.x0) * V.k * 1.18), p.w || 0); if (z.rollen.hand) hand(p.x + 10, p.y + 8, 0.95); }
      else if (z.phase === 'kneten') { const u = klemme(z.kneten.u, 0, 1), [mx, my] = S.zuBild((V.x0 + V.x1) / 2, (V.y0 + V.y1) / 2); if (T && u < 1) { c.save(); c.translate(mx, my); c.rotate(auslauf(u) * 3.4); const s = 1 - 0.72 * sanft(u); c.scale(s, s); c.translate(-mx, -my); teigBild(u < 0.6 ? 1 : klemme(1 - (u - 0.6) / 0.4, 0, 1)); c.restore(); } if (u > 0.35) { c.save(); c.globalAlpha = klemme((u - 0.35) / 0.35, 0, 1); const q = 1 + 0.1 * Math.sin(u * 22) * (1 - u); c.translate(mx, my); c.scale(q, 2 - q); c.translate(-mx, -my); const v = z.kneten.neu; rollTeig(v, 0, S.t * 3); c.restore(); } }
      else { teigBild(); tippBild(z.tipp); aufTeig(z); if (z.stechHand) hand(z.stechHand.x, z.stechHand.y, z.stechHand.a); }
      bestellung(z); kunde(z); fluege(dt, z); katze(z.katze);
    }
    teilchen(dt); texte(dt);
  };
  return S;
}
