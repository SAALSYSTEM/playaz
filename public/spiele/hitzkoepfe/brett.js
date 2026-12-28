// Hitzköpfe – das Brett: Anordnung der Felder für 4, 6, 8 und 10, Zeichnung, Figuren und ihre Bewegungen.
// Platz v = 0 ist immer unten (dort sitzt, wer auf das Handy schaut), die anderen folgen im Uhrzeigersinn.
import { TISCHE } from './regeln.js';
import { adresse, bild, ZELLE } from './bilder.js';

export const FARBE = {
  rot: ['#e02b2b', '#8f1414', '#ffb3a8'], blau: ['#1b6ff0', '#0d3c94', '#a9ccff'], gelb: ['#ffd21c', '#b07d00', '#fff0a6'], gruen: ['#2f9e44', '#155c26', '#b2ecbf'], orange: ['#ff8a00', '#a84c00', '#ffd3a1'],
  lila: ['#a038c8', '#5a1577', '#e7bcf7'], tuerkis: ['#1cc4c4', '#0b7070', '#b0f4f1'], pink: ['#ff6bb3', '#ab2168', '#ffd2e7'], weiss: ['#f7f4ec', '#9a8f7a', '#ffffff'], schwarz: ['#33333f', '#0e0e14', '#a9a9b8']
};
const TAU = Math.PI * 2, klemme = (v, a, b) => Math.max(a, Math.min(b, v)), abstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------------------------------------------------------------- Anordnung (Mitte = 0, 0)
function kreuz(k, bw, bh) {                                                          // zu viert: Kreuz auf einem Raster von 11 x 11
  const p = Math.min(bw, bh) / 11.7, g = { p, r: p * 0.43, ring: [], haus: [], basis: [], teller: [{ x: 0, y: 0, r: p * 0.62 }], form: { art: 'kreuz', hb: p * 5.72, hh: p * 5.72 } };
  const weg = [[-1, 5], [-1, 4], [-1, 3], [-1, 2], [-1, 1], [-2, 1], [-3, 1], [-4, 1], [-5, 1], [-5, 0]];
  for (let v = 0; v < 4; v++) {
    const dreh = ([x, y]) => { for (let i = 0; i < v; i++) [x, y] = [-y, x]; return { x: x * p, y: y * p }; };
    for (const q of weg) g.ring.push(dreh(q)); g.haus.push([4, 3, 2, 1].slice(0, k).map((y) => dreh([0, y])));
    const m = dreh([-3.62, 3.62]), a = k > 2 ? 0.62 : 0.6, l = k > 2 ? [[-a, -a], [a, -a], [-a, a], [a, a]] : [[-a, 0], [a, 0]];
    g.basis.push({ ...m, r: p * (k > 2 ? 1.62 : 1.4), plaetze: l.map(([x, y]) => ({ x: m.x + x * p, y: m.y + y * p })) });
  }
  return g;
}
function kurve(A, B, E) {                                                            // Form zwischen Ellipse (E = 2) und Rechteck, nach Bogenlänge abgetastet
  const n = 720, P = [], L = [0];
  for (let i = 0; i < n; i++) { const t = TAU * i / n, c = Math.cos(t), s = Math.sin(t); P.push([A * Math.sign(c) * Math.abs(c) ** (2 / E), B * Math.sign(s) * Math.abs(s) ** (2 / E)]); }
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { U: L[n], an(u) {                                                          // Punkt und Richtung nach außen an der Bogenlänge u
    u = ((u % L[n]) + L[n]) % L[n]; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= u) lo = m; else hi = m; }
    const a = P[lo], b = P[(lo + 1) % n], q = (u - L[lo]) / Math.max(1e-9, L[lo + 1] - L[lo]), x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q;
    const v = P[(lo - 15 + n) % n], w = P[(lo + 16) % n], dx = w[0] - v[0], dy = w[1] - v[1], l = Math.hypot(dx, dy); return { x, y, nx: dy / l, ny: -dx / l };
  } };
}
// Sechs bis zehn: Der Weg läuft außen herum und macht vor jedem Haus einen Schlenker nach außen. Häuser und Startplätze liegen innen, die Würfelmulde in der Mitte.
// Wie stark Häuser und Startplätze zur Mitte zeigen statt senkrecht nach innen, wird durchprobiert: Es gewinnt, was am wenigsten drängelt.
function runde(n, k, bw, bh) {
  const T = TISCHE[n], s = T.s, innen = s - 3, takt = innen + 1, halb = (innen - 1) / 2, enger = n === 8 && k > 2 ? 0.92 : 1; let beste = null;
  for (const e of [2.5, 2.9, 3.4]) {
    let p = 30, A = 0, B = 0, K = null;
    for (let i = 0; i < 12; i++) { A = bw / 2 - p * 0.98; B = Math.min(bh / 2 - p * 0.98, A * 1.7); A = Math.min(A, B * 1.7); K = kurve(A, B, e); p = Math.min(K.U / (n * takt) * enger, Math.min(A, B) * 0.27); }
    const eng = K.U / (n * takt), r = p * 0.43, h = p * 0.94, u0 = K.U / 4, br = p * (k > 2 ? 0.84 : 0.78);
    const ort = (u, tief, m) => { const q = K.an(u), l = Math.hypot(q.x, q.y); let dx = q.nx * (1 - m) + q.x / l * m, dy = q.ny * (1 - m) + q.y / l * m; const d = Math.hypot(dx, dy); dx /= d; dy /= d; return { x: q.x - dx * tief, y: q.y - dy * tief, dx, dy }; };
    for (const mh of [0.5, 0.65, 0.8, 0.95]) for (const mb of [0, 0.35, 0.7, 1]) for (const tb of k > 2 ? [1.44, 1.56] : [1.38, 1.5]) {
      const g = { p, r, ring: [], haus: Array(n), basis: [], form: { art: 'rund', e, hb: A + p * 0.92, hh: B + p * 0.92 } }, ziel = Math.floor((T.weg - 1) / s);
      for (let v = 0; v < n; v++) {
        const m = u0 + v * takt * eng, o = m + (halb + 1) * eng;
        for (let j = halb; j < innen; j++) g.ring.push(ort(m + (j - halb) * eng, h / 2, mh));           // ab dem Startfeld in der Mitte der inneren Reihe
        for (let j = -1; j <= 1; j++) g.ring.push(ort(o + j * eng, -h / 2, mh));
        for (let j = 0; j < halb; j++) g.ring.push(ort(m + (takt - halb + j) * eng, h / 2, mh));
        const b = ort(m, h / 2 + p * tb, mb), a = p * 0.405; g.basis.push({ x: b.x, y: b.y, r: br, plaetze: (k > 2 ? [[0, -0.98], [-0.9, 0.56], [0.9, 0.56]] : [[-0.86, 0], [0.86, 0]]).map(([x, y]) => ({ x: b.x + x * a, y: b.y + y * a })) });
        g.haus[(v - ziel + n) % n] = Array.from({ length: k }, (_, j) => ort(o, -h / 2 + (j + 1) * p * 0.97, mh));   // Das Haus gehört dem Platz, dessen Weg hier endet
      }
      const l = luft(g), m = mitte(g), z = Math.min(l.felder, 0.05) * 30 + Math.min(l.basis, 0.07) * 30 + Math.min(m.hb, m.hh) / p * 0.3 + p / Math.min(bw, bh) * 18; if (!beste || z > beste.z) beste = { z, g, m };
    }
  }
  const { g, m } = beste, quer = m.hb > m.hh, lang = Math.max(m.hb, m.hh), kurz = Math.min(m.hb, m.hh); g.mulde = { hb: m.hb * 0.95, hh: m.hh * 0.95 };
  const tr = Math.min(kurz * 0.92, lang * 0.45, g.p * 1.8); g.teller = T.becher === 1 ? [{ x: 0, y: 0, r: Math.min(kurz * 0.9, g.p * 1.8) }] : [1, -1].map((v) => ({ x: quer ? -v * lang * 0.44 : 0, y: quer ? 0 : v * lang * 0.44, r: tr }));
  return g;
}
function mitte(g) {                                                                  // größte freie Ellipse in der Mitte
  const l = [...g.ring.map((q) => [q, g.r]), ...g.haus.flat().map((q) => [q, g.r]), ...g.basis.map((q) => [q, q.r])]; let best = { hb: 1, hh: 1 };
  for (const v of [0.45, 0.55, 0.7, 1, 1.4, 1.8, 2.2]) { let a = 1e9; for (const [q, r] of l) { const d = Math.hypot(q.x, q.y), x = q.x * (1 - r * 1.06 / d), y = q.y * (1 - r * 1.06 / d); a = Math.min(a, Math.hypot(x, y / v)); } if (a * a * v > best.hb * best.hh) best = { hb: a, hh: a * v }; }
  return best;
}
export function anordnung(n, k, bw, bh) { return n === 4 ? kreuz(k, bw, bh) : runde(n, k, bw, bh); }
// Kleinster Abstand zwischen zwei Feldern in Feldbreiten (für die Prüfung in tests/hitzkoepfe-sim.test.mjs)
export function luft(g) {
  const l = [...g.ring.map((q) => [q, g.r]), ...g.haus.flat().map((q) => [q, g.r])], b = g.basis.map((q) => [q, q.r]); let eng = 9;
  for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) eng = Math.min(eng, (abstand(l[i][0], l[j][0]) - l[i][1] - l[j][1]) / g.p);
  let basis = 9; for (const [q, r] of b) { for (const [w, s] of l) basis = Math.min(basis, (abstand(q, w) - r - s) / g.p); for (const [w, s] of b) if (w !== q) basis = Math.min(basis, (abstand(q, w) - r - s) / g.p); }
  return { felder: eng, basis };
}

// ---------------------------------------------------------------- Zeichnung
export function Brett(cv) {
  const c = cv.getContext('2d'), S = { w: 0, h: 0, x: 0, y: 0, g: null, n: 0, k: 0, ich: 0, farben: [], figuren: [], wahl: [], dran: [], ruhig: false, wackel: 0, luft: null };
  let dpr = 1, unten = null, tisch = null, taten = [], teile = [], jetzt = 0, gen = 0;
  const platz = (p) => (p - S.ich + S.n) % S.n;

  S.groesse = (w, h, feld) => {
    dpr = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(5.2e6 / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); S.w = w; S.h = h; S.feld = feld; unten = tisch = null; if (S.n) S.aufbau();
  };
  S.setze = (n, k, ich, farben) => { S.sofort(); S.n = n; S.k = k; S.ich = ich; S.farben = farben; S.wahl = []; S.dran = []; S.figuren = []; taten = []; teile = []; S.aufbau(); S.figuren = farben.map((f, p) => Array.from({ length: k }, (_, i) => ({ p, k: i, farbe: f, q: -1, x: 0, y: 0, z: 0, pose: 0, bis: 0, sx: 1, sy: 1, dreh: 0, gross: 1, oben: false }))); };
  S.aufbau = () => { const f = S.feld; S.g = anordnung(S.n, S.k, f.b, f.h); S.x = f.x + f.b / 2; S.y = f.y + f.h / 2; unten = null; for (const l of S.figuren) for (const q of l) if (!q.unterwegs) stelle(q); };
  // Wo steht Figur k von Spieler p nach q Feldern?
  S.ort = (p, k, q) => { const v = platz(p), g = S.g; if (q < 0) return g.basis[v].plaetze[k]; const t = TISCHE[S.n]; return q < t.weg ? g.ring[(v * t.s + q) % g.ring.length] : g.haus[v][q - t.weg]; };
  const stelle = (f) => { const o = S.ort(f.p, f.k, f.q); Object.assign(f, { x: o.x, y: o.y, z: 0, sx: 1, sy: 1, dreh: 0, gross: 1, oben: false, unterwegs: false }); };
  S.pos = (pos) => { for (let p = 0; p < S.n; p++) for (let k = 0; k < S.k; k++) { const f = S.figuren[p][k]; f.q = pos[p][k]; f.pose = f.bis ? f.pose : 0; stelle(f); } };
  S.bildschirm = (o) => ({ x: S.x + o.x, y: S.y + o.y });
  S.teller = (i) => { const t = S.g.teller[i] || S.g.teller[0]; return { x: S.x + t.x, y: S.y + t.y, r: t.r }; };
  S.basis = (p) => { const b = S.g.basis[platz(p)]; return { x: S.x + b.x, y: S.y + b.y, r: b.r }; };

  const pfadRund = (x, hb, hh, e = 2) => { x.beginPath(); for (let i = 0; i <= 180; i++) { const t = TAU * i / 180, a = Math.cos(t), b = Math.sin(t), px = hb * Math.sign(a) * Math.abs(a) ** (2 / e), py = hh * Math.sign(b) * Math.abs(b) ** (2 / e); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); };
  function pfadBrett(x, f, mehr = 0) { if (f.art === 'kreuz') { const b = f.hb + mehr, h = f.hh + mehr, r = S.g.p * 1.5 + mehr; x.beginPath(); x.moveTo(-b + r, -h); x.arcTo(b, -h, b, h, r); x.arcTo(b, h, -b, h, r); x.arcTo(-b, h, -b, -h, r); x.arcTo(-b, -h, b, -h, r); x.closePath(); } else pfadRund(x, f.hb + mehr, f.hh + mehr, f.e); }
  function scheibe(x, q, r, fuell, rand, dick = 0.1) {
    x.beginPath(); x.arc(q.x, q.y, r, 0, TAU); x.fillStyle = fuell; x.fill(); x.lineWidth = Math.max(1, r * dick * 2); x.strokeStyle = rand; x.stroke();
    x.beginPath(); x.arc(q.x, q.y, r * 0.82, Math.PI * 1.05, Math.PI * 1.75); x.lineWidth = Math.max(0.8, r * 0.1); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineCap = 'round'; x.stroke();
  }
  function maleUnten() {                                                            // Tisch, Holz, Felder: ändert sich nur bei neuer Größe
    const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const x = o.getContext('2d'); x.scale(dpr, dpr);
    const t = bild('tisch'), holz = bild('holz'); x.fillStyle = '#2a120a'; x.fillRect(0, 0, S.w, S.h);
    if (t.q) { const m = Math.max(S.w / t.w, S.h / t.h); x.drawImage(t.q, (S.w - t.w * m) / 2, (S.h - t.h * m) / 2, t.w * m, t.h * m); }
    if (S.w < S.h) for (const [y0, y1, a] of [[0, S.feld.y + 26, 0.9], [S.h, S.feld.y + S.feld.h - 14, 0.97]]) { const v = x.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, `rgba(24,7,4,${a})`); v.addColorStop(0.72, `rgba(24,7,4,${a * 0.82})`); v.addColorStop(1, 'rgba(24,7,4,0)'); x.fillStyle = v; x.fillRect(0, Math.min(y0, y1), S.w, Math.abs(y1 - y0)); }   // Köpfe und Becher sollen vor ruhigem Grund stehen
    if (!S.g) return { o, fertig: !!t.q }; const g = S.g, p = g.p, f = g.form; x.translate(S.x, S.y);
    // Holzplatte mit Kante
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = p * 0.7 * dpr; x.shadowOffsetY = p * 0.32 * dpr; pfadBrett(x, f, p * 0.1); x.fillStyle = '#4a2310'; x.fill(); x.restore();
    x.save(); x.translate(0, p * 0.13); pfadBrett(x, f, p * 0.08); x.fillStyle = '#6b3516'; x.fill(); x.restore();
    x.save(); pfadBrett(x, f); x.clip(); x.fillStyle = '#d49958'; x.fillRect(-S.w, -S.h, S.w * 2, S.h * 2);
    if (holz.q) { const m = Math.max(f.hb * 2 / holz.w, f.hh * 2 / holz.h) * 1.12; x.drawImage(holz.q, -holz.w * m / 2, -holz.h * m / 2, holz.w * m, holz.h * m); }
    const l = x.createRadialGradient(-f.hb * 0.3, -f.hh * 0.5, 0, 0, 0, Math.max(f.hb, f.hh) * 1.25); l.addColorStop(0, 'rgba(255,236,190,.38)'); l.addColorStop(0.55, 'rgba(255,220,160,.06)'); l.addColorStop(1, 'rgba(70,25,5,.4)'); x.fillStyle = l; x.fillRect(-f.hb - p, -f.hh - p, (f.hb + p) * 2, (f.hh + p) * 2); x.restore();
    pfadBrett(x, f, -p * 0.05); x.lineWidth = p * 0.1; x.strokeStyle = 'rgba(255,226,170,.5)'; x.stroke(); pfadBrett(x, f, p * 0.03); x.lineWidth = p * 0.07; x.strokeStyle = '#4a2310'; x.stroke();
    // Würfelmulde
    if (g.mulde) { x.save(); pfadRund(x, g.mulde.hb, g.mulde.hh); x.fillStyle = '#5c1518'; x.fill(); x.clip(); const m = x.createRadialGradient(0, 0, 0, 0, 0, Math.max(g.mulde.hb, g.mulde.hh)); m.addColorStop(0, 'rgba(255,120,80,.28)'); m.addColorStop(1, 'rgba(20,0,0,.5)'); x.fillStyle = m; x.fillRect(-S.w, -S.h, S.w * 2, S.h * 2); pfadRund(x, g.mulde.hb, g.mulde.hh); x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = p * 0.5 * dpr; x.shadowOffsetY = p * 0.16 * dpr; x.lineWidth = p * 0.22; x.strokeStyle = '#3a0d0d'; x.stroke(); x.restore(); pfadRund(x, g.mulde.hb, g.mulde.hh); x.lineWidth = p * 0.09; x.strokeStyle = 'rgba(255,220,160,.55)'; x.stroke(); }
    // Startplätze
    for (let v = 0; v < S.n; v++) {
      const [hell, dunkel, zart] = FARBE[S.farben[(v + S.ich) % S.n]], b = g.basis[v]; x.beginPath(); x.arc(b.x, b.y + p * 0.07, b.r, 0, TAU); x.fillStyle = 'rgba(50,18,4,.45)'; x.fill();
      x.beginPath(); x.arc(b.x, b.y, b.r, 0, TAU); x.fillStyle = hell; x.fill(); x.lineWidth = p * 0.09; x.strokeStyle = dunkel; x.stroke(); for (const q of b.plaetze) scheibe(x, q, g.r * (S.n === 4 ? 0.92 : 0.8), zart, dunkel, 0.07);
    }
    // Weg: erst die Verbindung, dann die Felder
    x.beginPath(); g.ring.forEach((q, i) => (i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y))); x.closePath(); x.lineJoin = 'round'; x.lineWidth = p * 0.3; x.strokeStyle = 'rgba(96,48,18,.6)'; x.stroke();
    for (const q of g.ring) scheibe(x, q, g.r, '#f6e8c8', '#6e3c18');
    const s = TISCHE[S.n];
    for (let v = 0; v < S.n; v++) {
      const [hell, dunkel, zart] = FARBE[S.farben[(v + S.ich) % S.n]], a = g.ring[v * s.s], b = g.ring[v * s.s + 1], w = Math.atan2(b.y - a.y, b.x - a.x);
      scheibe(x, a, g.r, hell, dunkel); x.save(); x.translate(a.x, a.y); x.rotate(w); x.beginPath(); x.moveTo(g.r * 0.5, 0); x.lineTo(-g.r * 0.3, -g.r * 0.46); x.lineTo(-g.r * 0.3, g.r * 0.46); x.closePath(); x.fillStyle = 'rgba(255,255,255,.92)'; x.fill(); x.lineWidth = g.r * 0.12; x.strokeStyle = dunkel; x.lineJoin = 'round'; x.stroke(); x.restore();
      const l2 = g.haus[v], e = g.ring[(v * s.s + s.weg - 1) % g.ring.length]; x.beginPath(); x.moveTo(e.x, e.y); for (const q of l2) x.lineTo(q.x, q.y); x.lineWidth = p * 0.34; x.strokeStyle = dunkel; x.lineCap = 'round'; x.stroke(); scheibe(x, e, g.r, '#f6e8c8', '#6e3c18');
      const h = Math.atan2(l2[0].y - e.y, l2[0].x - e.x); x.save(); x.translate(e.x, e.y); x.rotate(h); x.beginPath(); x.moveTo(-g.r * 0.25, -g.r * 0.5); x.lineTo(g.r * 0.35, 0); x.lineTo(-g.r * 0.25, g.r * 0.5); x.lineCap = x.lineJoin = 'round'; for (const [d, f] of [[0.5, dunkel], [0.27, hell]]) { x.lineWidth = g.r * d; x.strokeStyle = f; x.stroke(); } x.restore();
      for (const q of l2) { scheibe(x, q, g.r, hell, dunkel); haeuschen(x, q, g.r * 0.62, dunkel, zart); }
    }
    return { o, fertig: !!(t.q && holz.q) };
  }
  function haeuschen(x, q, r, dunkel, zart) { x.save(); x.translate(q.x, q.y + r * 0.08); x.beginPath(); x.moveTo(0, -r * 0.95); x.lineTo(r * 0.95, -r * 0.08); x.lineTo(r * 0.66, -r * 0.08); x.lineTo(r * 0.66, r * 0.72); x.lineTo(-r * 0.66, r * 0.72); x.lineTo(-r * 0.66, -r * 0.08); x.lineTo(-r * 0.95, -r * 0.08); x.closePath(); x.fillStyle = zart; x.fill(); x.lineWidth = r * 0.16; x.lineJoin = 'round'; x.strokeStyle = dunkel; x.stroke(); x.beginPath(); x.rect(-r * 0.2, r * 0.14, r * 0.4, r * 0.58); x.fillStyle = dunkel; x.fill(); x.restore(); }

  // ---------------------------------------------------------------- Bewegungen: jede liefert ein Versprechen, das am Ende eingelöst wird
  function tat(dauer, lauf, ende) { return new Promise((r) => { const t = { ab: jetzt, dauer, lauf, ende() { ende?.(); r(); } }; taten.push(t); lauf(0); }); }
  S.sofort = () => { gen++; const l = taten; taten = []; for (const t of l) { t.lauf(1); t.ende(); } };                                  // alles abbrechen, danach setzt pos() den Stand
  S.laeuft = () => taten.length > 0;
  S.laufe = async (p, k, von, nach, tempo, beiSchritt) => {
    const f = S.figuren[p][k], g = gen; f.unterwegs = true; f.pose = 0;
    for (let q = von + 1; q <= nach; q++) { const a = S.ort(p, k, q - 1), b = S.ort(p, k, q), hoch = S.g.p * (q === nach ? 0.62 : 0.42); await tat(tempo, (t) => { const s = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); f.x = a.x + (b.x - a.x) * s; f.y = a.y + (b.y - a.y) * s; f.z = Math.sin(t * Math.PI) * hoch; f.sy = 1 + Math.sin(t * Math.PI) * 0.12; f.sx = 1 - Math.sin(t * Math.PI) * 0.07; }); if (g !== gen) return; f.q = q; beiSchritt?.(q - von, q === nach); }
    f.unterwegs = false; stelle(f); platt(f);
  };
  S.heraus = async (p, k, dauer) => { const f = S.figuren[p][k], a = S.ort(p, k, -1), b = S.ort(p, k, 0), g = gen; f.unterwegs = f.oben = true; f.pose = 1; await tat(dauer, (t) => { f.x = a.x + (b.x - a.x) * t; f.y = a.y + (b.y - a.y) * t; f.z = Math.sin(t * Math.PI) * S.g.p * 1.5; f.dreh = Math.sin(t * Math.PI * 2) * 0.14; }); if (g !== gen) return; f.q = 0; f.unterwegs = f.oben = false; stelle(f); platt(f); f.pose = 1; f.bis = jetzt + 700; };
  const platt = (f) => tat(170, (t) => { const d = Math.sin(t * Math.PI) * 0.2; f.sy = 1 - d; f.sx = 1 + d * 0.8; }, () => { f.sx = f.sy = 1; });
  // Rauswurf: im hohen Bogen auf den Betrachter zu, dann zurück auf den Startplatz und kochen
  S.fliege = async (p, k, dauer, gross) => {
    const f = S.figuren[p][k], a = { x: f.x, y: f.y }, b = S.ort(p, k, -1), richtung = a.x > 0 ? -1 : 1, g = S.ruhig ? 1.2 : gross, stand = gen, hoch = S.g.p * 1.4; f.unterwegs = f.oben = true; f.pose = 2; staub(a, 9, '#fff3c4');
    if (S.luft) { f.el = document.createElement('i'); f.el.className = 'flieger'; f.el.style.cssText = `width:${ZELLE.b}px;height:${ZELLE.h}px;margin:${-ZELLE.fussY / 2}px 0 0 ${-ZELLE.fussX}px;transform-origin:${ZELLE.fussX}px ${ZELLE.fussY / 2}px;background-image:url(${adresse('figur-' + f.farbe)})`; S.luft.append(f.el); }   // eigene Ebene über den Würfeln
    // Die große Schau fliegt genau durch die Brettmitte (der Körper, nicht der Fuß), kleine Flüge bleiben näher an ihrer Strecke
    const mitte = g > 3 ? { x: -(a.x + b.x) / 2, y: 2 * (S.g.p * (0.7 + 0.84 * g) + hoch) - (a.y + b.y) / 2 } : { x: (a.x + b.x) / 2 * 0.4, y: (a.y + b.y) / 2 * 0.4 };
    await tat(dauer, (t) => { const s = t * t * (3 - 2 * t), u = 1 - s; f.x = u * u * a.x + 2 * u * s * mitte.x + s * s * b.x; f.y = u * u * a.y + 2 * u * s * mitte.y + s * s * b.y; f.z = Math.sin(t * Math.PI) * hoch; f.gross = 1 + Math.sin(Math.min(1, t * 1.08) * Math.PI) ** 0.8 * (g - 1); f.dreh = S.ruhig ? 0 : richtung * s * TAU; }, () => { f.el?.remove(); f.el = null; }); if (stand !== gen) return;
    f.q = -1; f.unterwegs = f.oben = false; stelle(f); platt(f); f.pose = 3; f.bis = jetzt + 3200; staub(b, 5, '#ffffff');
  };
  S.freut = (p, k, ms = 1100) => { const f = S.figuren[p][k]; f.pose = 1; f.bis = jetzt + ms; return tat(420, (t) => { if (!f.unterwegs) f.z = Math.abs(Math.sin(t * TAU)) * S.g.p * 0.4; }, () => { if (!f.unterwegs) f.z = 0; }); };
  S.warteBis = (ms) => tat(ms, () => {});
  function staub(q, n, farbe) { for (let i = 0; i < n; i++) { const w = Math.random() * TAU, v = S.g.p * (1.2 + Math.random() * 2.2); teile.push({ x: q.x, y: q.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v * 0.7 - S.g.p * 0.6, r: S.g.p * (0.08 + Math.random() * 0.12), t: 0, d: 0.45 + Math.random() * 0.3, farbe }); } }
  S.funkeln = (p, k) => { const f = S.figuren[p][k]; for (let i = 0; i < 16; i++) { const w = Math.random() * TAU, v = S.g.p * (1.5 + Math.random() * 3); teile.push({ x: f.x, y: f.y - S.g.p * 0.5, vx: Math.cos(w) * v, vy: Math.sin(w) * v - S.g.p, r: S.g.p * (0.09 + Math.random() * 0.1), t: 0, d: 0.7 + Math.random() * 0.5, farbe: ['#ffd21c', '#ffffff', FARBE[f.farbe][0]][i % 3], stern: true }); } };
  S.staub = staub; S.wackle = (v) => { if (!S.ruhig) S.wackel = Math.max(S.wackel, v); };

  // ---------------------------------------------------------------- Bildtakt
  function male(f) {
    const b = bild('figur-' + f.farbe), g = S.g, hoehe = (S.n === 4 ? 1.62 : 1.72) * g.p * f.gross * (f.q < 0 && !f.unterwegs ? 0.84 : 1), m = hoehe / ZELLE.fussY, boden = f.y + g.r * 0.52;
    c.beginPath(); c.ellipse(f.x, boden, g.r * 0.78 * Math.max(0.35, 1 - f.z / (g.p * 4)), g.r * 0.36 * Math.max(0.35, 1 - f.z / (g.p * 4)), 0, 0, TAU); c.fillStyle = `rgba(45,15,2,${0.42 * Math.max(0.3, 1 - f.z / (g.p * 3))})`; c.fill();
    if (f.el) { f.el.style.transform = `translate(${S.x + f.x}px,${S.y + boden - f.z + g.r * 0.12 - hoehe / 2}px) rotate(${f.dreh}rad) scale(${m})`; return; }
    if (!b.q) { c.beginPath(); c.arc(f.x, f.y - f.z - g.p * 0.3, g.r * 0.8, 0, TAU); c.fillStyle = FARBE[f.farbe][0]; c.fill(); return; }
    c.save(); c.translate(f.x, boden - f.z + g.r * 0.12); if (f.dreh) { c.translate(0, -hoehe / 2); c.rotate(f.dreh); c.translate(0, hoehe / 2); } c.scale(m * f.sx, m * f.sy); c.drawImage(b.q, f.pose * ZELLE.b, 0, ZELLE.b, ZELLE.h, -ZELLE.fussX, -ZELLE.fussY, ZELLE.b, ZELLE.h); c.restore();
  }
  S.zeichne = (dt) => {
    jetzt += dt * 1000; if (!S.g) { if (!tisch?.fertig) tisch = maleUnten(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(tisch.o, 0, 0); return; }
    for (const t of [...taten]) { const q = klemme((jetzt - t.ab) / t.dauer, 0, 1); t.lauf(q); if (q >= 1) { taten.splice(taten.indexOf(t), 1); t.ende(); } }
    if (!unten?.fertig && (!unten || (S.nach = (S.nach || 0) + dt) > 0.3)) { unten = maleUnten(); S.nach = 0; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(unten.o, 0, 0); c.setTransform(dpr, 0, 0, dpr, S.x * dpr, S.y * dpr); S.wackel = Math.max(0, S.wackel - dt * 2.4); if (S.wackel) c.translate((Math.random() - 0.5) * S.wackel * 9, (Math.random() - 0.5) * S.wackel * 9);
    const g = S.g, puls = 0.5 + 0.5 * Math.sin(jetzt / 190);
    for (const p of S.dran) { const b = g.basis[platz(p)], h = FARBE[S.farben[p]][0]; c.beginPath(); c.arc(b.x, b.y, b.r + g.p * (0.1 + puls * 0.12), 0, TAU); c.lineWidth = g.p * 0.17; c.strokeStyle = '#fff'; c.globalAlpha = 0.55 + puls * 0.45; c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(b.x, b.y, b.r + g.p * (0.22 + puls * 0.14), 0, TAU); c.lineWidth = g.p * 0.09; c.strokeStyle = h; c.stroke(); }
    for (const z of S.wahl) {                                                       // meine möglichen Züge: Zielfeld markieren
      const q = S.ort(S.ich, z.k, z.nach); c.beginPath(); c.arc(q.x, q.y, g.r * (1.05 + puls * 0.22), 0, TAU); c.lineWidth = g.p * 0.13; c.strokeStyle = z.raus ? '#ff2d1f' : '#fff'; c.stroke(); c.beginPath(); c.arc(q.x, q.y, g.r * 0.36, 0, TAU); c.fillStyle = z.raus ? '#ff2d1f' : FARBE[S.farben[S.ich]][0]; c.fill(); c.lineWidth = g.p * 0.05; c.strokeStyle = '#fff'; c.stroke();
    }
    const alle = S.figuren.flat(); for (const f of alle) if (f.bis && jetzt > f.bis && !f.unterwegs) { f.bis = 0; f.pose = 0; }
    for (const z of S.wahl) { const f = S.figuren[S.ich][z.k]; if (!f.unterwegs) f.z = Math.abs(Math.sin(jetzt / 210 + z.k)) * g.p * 0.26; c.beginPath(); c.ellipse(f.x, f.y + g.r * 0.5, g.r * (1.08 + puls * 0.16), g.r * (0.62 + puls * 0.1), 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.88)'; c.fill(); c.lineWidth = g.p * 0.1; c.strokeStyle = '#ffd21c'; c.stroke(); }
    alle.sort((a, b) => a.oben - b.oben || a.y - b.y || a.x - b.x); for (const f of alle) male(f);
    for (const t of teile) { t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vy += g.p * 5 * dt; const a = 1 - t.t / t.d; if (a <= 0) continue; c.globalAlpha = a; c.fillStyle = t.farbe; if (t.stern) { c.save(); c.translate(t.x, t.y); c.rotate(t.t * 5); c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(Math.cos(i * Math.PI / 4) * t.r * (i % 2 ? 0.9 : 2.2), Math.sin(i * Math.PI / 4) * t.r * (i % 2 ? 0.9 : 2.2)); c.closePath(); c.fill(); c.restore(); } else { c.beginPath(); c.arc(t.x, t.y, t.r * (1 + t.t), 0, TAU); c.fill(); } c.globalAlpha = 1; } teile = teile.filter((t) => t.t < t.d);
  };
  // Welcher meiner Züge ist gemeint? Figur oder Zielfeld antippen, daneben zählt noch.
  S.treffer = (px, py) => { let best = null, nah = Math.max(30, S.g.p * 1.15); for (const z of S.wahl) { const f = S.figuren[S.ich][z.k], q = S.ort(S.ich, z.k, z.nach); for (const [x, y] of [[f.x, f.y - S.g.p * 0.35], [q.x, q.y]]) { const d = Math.hypot(px - S.x - x, py - S.y - y); if (d < nah) { nah = d; best = z; } } } return best; };
  return S;
}
