// Glibber – Spielregeln ohne Grafik (auch für die Tests): offene Welt aus Feldern, Fressen und Wachsen,
// Stufen von der Blume bis zur Wolke, andere Glibber, Kristalle, Nachwachsen, Spielstand.
// Welteinheiten: Der Glibber startet mit Radius 10; das Bild zeigt immer SICHT × Radius in der Breite,
// dadurch wirkt der Glibber auf dem Bildschirm immer gleich groß und die Welt schrumpft um ihn herum.

export const START_R = 10, MAX_R = 240;
export const ESSEN = 0.9;       // frisst alles, dessen Radius höchstens 90 % des eigenen ist
export const WACHS = 0.025;       // wächst um 20 % der Fläche des Gefressenen
export const SICHT = 8.5;       // sichtbare Weltbreite = SICHT × r
export const HOCH = 16 / 9;     // Hochformat
export const FELD = 320;        // Kantenlänge eines Weltfelds
export const VAR = 0.15;        // Größenstreuung ±15 %
const START_FREI = 110;         // um den Startpunkt keine Hindernisse
const NACHWACHS = 40;           // Sekunden, bis Gefressenes (außer Sicht) nachwächst
const RAND = 130;               // größter Objektradius + Reserve für Abfragen über Feldgrenzen

export const ARTEN = [
  { id: 'blume', name: 'Blumen', s: 7, dichte: 0.05 },
  { id: 'pilz', name: 'Pilze', s: 12, dichte: 0.035 },
  { id: 'stein', name: 'Steine', s: 20, dichte: 0.035 },
  { id: 'busch', name: 'Büsche', s: 32, dichte: 0.045 },
  { id: 'baum', name: 'Bäume', s: 50, dichte: 0.05 },
  { id: 'haus', name: 'Häuser', s: 78, dichte: 0.07 },
  { id: 'wolke', name: 'Wolken', s: 112 },
  { id: 'kristall', name: 'Kristalle', s: 8 },
];
export const WOLKE = 6, KRISTALL = 7, STUFEN = 7;   // Stufen 0..6 = Blume .. Wolke
export const FARBEN_ANZ = 9;                        // Glibber-Farben (0 = Grün von Anfang an)

// ---------------------------------------------------------------- Helfer
export function rng(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return h >>> 0; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const sichtB = (r) => SICHT * r;
export const sichtH = (r) => SICHT * r * HOCH;
export const tempo = (r) => 22 + 5.2 * r;
export const essbar = (r, s) => s <= r * ESSEN;
// Stufe i ist offen, sobald die kleinsten Dinge dieser Art essbar sind; ganz, wenn alle es sind
export const offenAb = (i) => ARTEN[i].s * (1 - VAR) / ESSEN;
export const ganzAb = (i) => ARTEN[i].s * (1 + VAR) / ESSEN;
export function offeneStufen(r) { let n = 0; while (n < STUFEN && r >= offenAb(n)) n++; return n; }
// Fortschritt zur nächsten Stufe (0..1); 1, wenn alle offen sind
export function fortschritt(r) {
  const n = offeneStufen(r); if (n >= STUFEN) return 1;
  const a = n === 0 ? 0 : Math.max(START_R, offenAb(n - 1)), b = offenAb(n);
  return Math.max(0, Math.min(1, (r - a) / (b - a)));
}

// ---------------------------------------------------------------- Welt
function rauschParameter(seed) {
  const r = rng(seed ^ 0x5eed5eed);
  const f = () => [0.0011 + r() * 0.001, r() * 6.283, 0.0011 + r() * 0.001, r() * 6.283, 0.0008 + r() * 0.0008, r() * 6.283, 0.0009 + r() * 0.0008, r() * 6.283];
  return [f(), f()];
}
const rauschen = (a, x, y) => (Math.sin(x * a[0] + a[1]) + Math.sin(y * a[2] + a[3]) + Math.sin((x * 0.6 + y * 0.8) * a[4] + a[5]) + Math.sin((x * 0.8 - y * 0.6) * a[6] + a[7])) / 4;

// Landschaft an einem Punkt: Dorf (Häuser, Hecken), Wald (Bäume, Pilze), sonst Wiese (Blumen, Steine)
export function landschaft(g, x, y) {
  const nah = 1 - sm(160, 420, Math.hypot(x, y));            // rund um den Start: Wiese
  const dorf = sm(0.05, 0.32, rauschen(g.rf[0], x, y)) * (1 - nah);
  const wald = sm(-0.02, 0.28, rauschen(g.rf[1], x, y)) * (1 - dorf) * (1 - nah);
  return { nah, dorf, wald };
}
function anteil(L, t) {
  switch (t) {
    case 0: return 0.35 + 0.65 * Math.max(L.nah, 1 - L.wald);
    case 1: return Math.min(1, 0.3 + 0.6 * L.wald + 0.5 * L.nah);
    case 2: return 0.4 + 0.4 * (1 - L.wald) * (1 - L.dorf);
    case 3: return 0.3 + 0.35 * L.wald + 0.35 * L.dorf;
    case 4: return 0.12 + 0.88 * L.wald;
    case 5: return 0.05 + 0.95 * L.dorf;
    default: return 1;
  }
}
function feldErzeugen(g, cx, cy) {
  const key = cx + ',' + cy, r = rng(hash(cx, cy, g.seed)), objs = [], gross = [];
  const x0 = cx * FELD, y0 = cy * FELD;
  for (let t = 5; t >= 0; t--) {
    const a = ARTEN[t], n = a.dichte * FELD * FELD / (a.s * a.s);
    const anz = Math.floor(n) + (r() < n - Math.floor(n) ? 1 : 0);
    for (let i = 0; i < anz; i++) {
      const x = x0 + r() * FELD, y = y0 + r() * FELD, s = a.s * (1 - VAR + 2 * VAR * r()), v = r(), z = r();
      if (z > anteil(landschaft(g, x, y), t)) continue;
      if (t >= 2 && x * x + y * y < (START_FREI + s) ** 2) continue;
      let frei = true;
      for (const o of gross) if ((o.x - x) ** 2 + (o.y - y) ** 2 < ((o.s + s) * 0.72) ** 2) { frei = false; break; }
      if (!frei) continue;
      const o = { id: key + ':' + objs.length, t, x, y, s, v };
      objs.push(o); if (t >= 1) gross.push(o);
    }
  }
  if (r() < 0.45) {   // ab und zu ein Kristall
    const x = x0 + r() * FELD, y = y0 + r() * FELD, v = r();
    if (!gross.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < (o.s + 10) ** 2)) objs.push({ id: key + ':k', t: KRISTALL, x, y, s: ARTEN[KRISTALL].s, v });
  }
  return { key, cx, cy, objs };
}
export function feld(g, cx, cy) {
  const key = cx + ',' + cy; let f = g.felder.get(key);
  if (!f) { f = feldErzeugen(g, cx, cy); g.felder.set(key, f); }
  return f;
}
// alle noch vorhandenen Bodenobjekte, die das Rechteck berühren
export function objekteIn(g, x0, y0, x1, y1, fn) {
  const a = Math.floor((x0 - RAND) / FELD), b = Math.floor((x1 + RAND) / FELD), c = Math.floor((y0 - RAND) / FELD), d = Math.floor((y1 + RAND) / FELD);
  for (let cy = c; cy <= d; cy++) for (let cx = a; cx <= b; cx++) {
    for (const o of feld(g, cx, cy).objs) {
      if (o.x + o.s < x0 || o.x - o.s > x1 || o.y + o.s < y0 || o.y - o.s > y1 || g.weg.has(o.id)) continue;
      fn(o);
    }
  }
}

// ---------------------------------------------------------------- Spiel
export function neueWelt(seed = (Math.random() * 2 ** 31) | 0, lauf = null) {
  const g = {
    seed: seed | 0, rf: rauschParameter(seed | 0), felder: new Map(), weg: new Map(),
    p: { x: 0, y: 0, r: START_R, vx: 0, vy: 0, stoss: 0 },
    rivalen: [], wolken: [], ev: [], nr: 0,
    zeit: 0, happs: 0, kristalle: 0, geschafft: false, offen: 0, gegessen: new Array(ARTEN.length).fill(0),
    rnd: rng((seed | 0) * 7 + 1), pflege: 0, rivalTimer: 6, stossZeit: -9,
  };
  if (lauf) {
    g.p.x = Number(lauf.x) || 0; g.p.y = Number(lauf.y) || 0;
    g.p.r = Math.min(MAX_R, Math.max(START_R, Number(lauf.r) || START_R));
    g.happs = Math.max(0, lauf.happs | 0); g.zeit = Math.max(0, Number(lauf.zeit) || 0); g.geschafft = !!lauf.geschafft;
  }
  g.offen = offeneStufen(g.p.r);
  for (let i = 0; i < 3; i++) wolkeNeu(g, true);
  return g;
}
export function laufDaten(g) {
  return { seed: g.seed, x: Math.round(g.p.x), y: Math.round(g.p.y), r: Math.round(g.p.r * 100) / 100, happs: g.happs, zeit: Math.round(g.zeit), geschafft: g.geschafft };
}

function wachsen(g, s, faktor = 1) {
  // am Anfang wächst er schneller, damit die ersten Stufen schnell kommen
  const p = g.p, schub = 1 + 1.2 * Math.max(0, 1 - (p.r - START_R) / 30);
  p.r = Math.min(MAX_R, Math.sqrt(p.r * p.r + WACHS * schub * faktor * s * s));
  const n = offeneStufen(p.r);
  if (n > g.offen) { g.offen = n; g.ev.push({ art: 'stufe', i: n - 1 }); }
}
function essen(g, o) {
  const p = g.p;
  if (o.t === WOLKE) g.wolken.splice(g.wolken.indexOf(o), 1);
  else g.weg.set(o.id, { z: g.zeit, x: o.x, y: o.y });
  g.happs++; g.gegessen[o.t]++;
  if (o.t === KRISTALL) { g.kristalle++; p.r = Math.min(MAX_R, p.r * 1.06); wachsen(g, o.s); }
  else wachsen(g, o.s);
  g.ev.push({ art: 'happs', o });
  if (o.t === WOLKE && !g.geschafft) { g.geschafft = true; g.ev.push({ art: 'riese' }); }
}
// schiebt einen Glibber aus einem festen Ding heraus; true, wenn er es berührt
function abprallen(k, o, kr = 0.7) {
  const dx = k.x - o.x, dy = k.y - o.y, d = Math.hypot(dx, dy), min = k.r * kr + o.s * 0.5;
  if (d >= min) return false;
  const nx = d > 1e-6 ? dx / d : 1, ny = d > 1e-6 ? dy / d : 0;
  k.x = o.x + nx * min; k.y = o.y + ny * min;
  const vn = k.vx * nx + k.vy * ny; if (vn < 0) { k.vx -= vn * nx; k.vy -= vn * ny; }
  return true;
}
function bewegen(k, dt, dir, v) {
  const f = 1 - Math.exp(-9 * dt);
  k.vx += (dir.x * v - k.vx) * f; k.vy += (dir.y * v - k.vy) * f;
  k.x += k.vx * dt; k.y += k.vy * dt;
}

function wolkeNeu(g, irgendwo = false) {
  const p = g.p, R = sichtH(p.r) * 0.8 + 500, a = g.rnd() * Math.PI * 2;
  const d = irgendwo ? R * (0.35 + g.rnd() * 0.65) : R * (0.85 + g.rnd() * 0.15);
  // bevorzugt gegen den Wind (Wind weht nach rechts), damit sie herüberziehen
  const x = p.x + (irgendwo ? Math.cos(a) * d : -Math.abs(Math.cos(a)) * d), y = p.y + Math.sin(a) * d;
  g.wolken.push({ id: 'w' + (++g.nr), t: WOLKE, x, y, s: ARTEN[WOLKE].s * (1 - VAR + 2 * VAR * g.rnd()), v: g.rnd() });
}
function rivaleNeu(g) {
  const p = g.p, a = g.rnd() * Math.PI * 2, d = sichtH(p.r) * 0.62 + p.r * 2;
  const r = Math.max(START_R * 0.8, p.r * (0.5 + g.rnd() * 0.8));
  g.rivalen.push({ id: ++g.nr, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r, vx: 0, vy: 0, farbe: 1 + Math.floor(g.rnd() * (FARBEN_ANZ - 2)), ziel: null, denk: 0, modus: 'futter', stoss: 0 });
}
function naechstes(g, k, radius, minS = 0, sperre = null) {
  let best = null, bd = Infinity;
  objekteIn(g, k.x - radius, k.y - radius, k.x + radius, k.y + radius, (o) => {
    if (!essbar(k.r, o.s) || (o.s < minS && o.t !== KRISTALL) || (sperre && sperre.has(o.id))) return;
    const d = (o.x - k.x) ** 2 + (o.y - k.y) ** 2; if (d < bd) { bd = d; best = o; }
  });
  return best;
}
// Ziel für den Hinweis-Pfeil und den Test-Bot: lohnendes Futter in der Nähe, sobald möglich die nächste Wolke
export function naechstesFutter(g, sperre = null) {
  const p = g.p;
  if (essbar(p.r, ARTEN[WOLKE].s * (1 - VAR))) {
    let w = null, wd = Infinity;
    for (const o of g.wolken) if (essbar(p.r, o.s) && !(sperre && sperre.has(o.id))) { const d = dist(o, p); if (d < wd) { wd = d; w = o; } }
    if (w) return w;
  }
  const R = sichtH(p.r);
  return naechstes(g, p, R * 0.7, p.r * 0.3, sperre) || naechstes(g, p, R * 1.6, p.r * 0.3, sperre) || naechstes(g, p, R * 0.8, 0, sperre) || naechstes(g, p, R * 2.2, 0, sperre);
}
// liegt gerade essbares Futter im Bild?
export function futterImBild(g) {
  const p = g.p, b = sichtB(p.r) / 2, h = sichtH(p.r) / 2; let ja = false;
  objekteIn(g, p.x - b, p.y - h, p.x + b, p.y + h, (o) => { if (!ja && essbar(p.r, o.s) && o.s >= p.r * 0.15) ja = true; });
  if (!ja) for (const o of g.wolken) if (essbar(p.r, o.s) && Math.abs(o.x - p.x) < b && Math.abs(o.y - p.y) < h) ja = true;
  return ja;
}

export function tick(g, dt, dir = { x: 0, y: 0 }) {
  dt = Math.min(dt, 0.05);
  g.zeit += dt;
  const p = g.p;
  // ---- Spieler bewegen
  if (p.stoss > 0) { p.stoss -= dt; dir = { x: 0, y: 0 }; }
  const len = Math.hypot(dir.x, dir.y); if (len > 1) dir = { x: dir.x / len, y: dir.y / len };
  bewegen(p, dt, dir, tempo(p.r));
  // ---- Fressen und Anstoßen
  const um = p.r + RAND, nah = [];
  objekteIn(g, p.x - um, p.y - um, p.x + um, p.y + um, (o) => nah.push(o));
  for (const o of nah) {
    if (essbar(p.r, o.s)) { if (dist(o, p) < p.r + o.s * 0.5) essen(g, o); }
    else if (abprallen(p, o) && g.zeit - (o.stoss || -9) > 0.6) { o.stoss = g.zeit; if (g.zeit - g.stossZeit > 0.4) { g.stossZeit = g.zeit; g.ev.push({ art: 'stoss', o }); } }
  }
  for (let i = g.wolken.length - 1; i >= 0; i--) {
    const o = g.wolken[i];
    o.x += 12 * dt;
    if (essbar(p.r, o.s) && dist(o, p) < p.r + o.s * 0.4) essen(g, o);
  }
  // ---- andere Glibber
  rivalenTick(g, dt);
  // ---- Pflege: Wolken und Rivalen nachfüllen, Gefressenes nachwachsen lassen, ferne Felder vergessen
  g.pflege -= dt;
  if (g.pflege <= 0) { g.pflege = 1; pflegen(g); }
}

function rivalenTick(g, dt) {
  const p = g.p, H = sichtH(p.r);
  g.rivalTimer -= dt;
  if (g.rivalTimer <= 0 && g.happs >= 8 && g.rivalen.length < 3) { g.rivalTimer = 4 + g.rnd() * 4; rivaleNeu(g); }
  for (let i = g.rivalen.length - 1; i >= 0; i--) {
    const q = g.rivalen[i], dP = dist(q, p);
    if (dP > H * 1.4 + 200) { g.rivalen.splice(i, 1); continue; }
    q.denk -= dt;
    if (q.denk <= 0) {
      q.denk = 0.6 + g.rnd() * 0.6;
      if (essbar(p.r, q.r) && dP < H * 0.45) q.modus = 'flucht';
      else {
        q.modus = 'futter';
        q.ziel = naechstes(g, q, q.r * 6 + 60, q.r * 0.2) || { x: q.x + (g.rnd() - 0.5) * q.r * 12, y: q.y + (g.rnd() - 0.5) * q.r * 12, wander: true };
      }
    }
    let dir = { x: 0, y: 0 };
    if (q.stoss > 0) q.stoss -= dt;
    else if (q.modus === 'flucht') { const d = dP || 1; dir = { x: (q.x - p.x) / d, y: (q.y - p.y) / d }; }
    else if (q.ziel) {
      if (!q.ziel.wander && g.weg.has(q.ziel.id)) q.denk = 0;
      const dx = q.ziel.x - q.x, dy = q.ziel.y - q.y, d = Math.hypot(dx, dy);
      if (d > q.r * 0.3) dir = { x: dx / d, y: dy / d }; else if (q.ziel.wander) q.denk = 0;
    }
    bewegen(q, dt, dir, tempo(q.r) * (q.modus === 'flucht' ? 0.74 : 0.6));
    // Rivalen fressen auch
    const um = q.r + RAND;
    objekteIn(g, q.x - um, q.y - um, q.x + um, q.y + um, (o) => {
      if (essbar(q.r, o.s)) {
        if (dist(o, q) < q.r + o.s * 0.2) { g.weg.set(o.id, { z: g.zeit, x: o.x, y: o.y }); q.r = Math.min(p.r * 1.5, Math.sqrt(q.r * q.r + WACHS * 0.6 * o.s * o.s)); g.ev.push({ art: 'rivaleHapps', o, q }); }
      } else abprallen(q, o);
    });
    // Begegnung mit dem Spieler
    const d = dist(q, p);
    if (d < p.r + q.r) {
      if (essbar(p.r, q.r)) {
        if (d < p.r + q.r * 0.25) { g.rivalen.splice(i, 1); g.happs++; wachsen(g, q.r, 1); g.ev.push({ art: 'rivale', q }); }
      } else {
        const nx = d > 1e-6 ? (p.x - q.x) / d : 1, ny = d > 1e-6 ? (p.y - q.y) / d : 0;
        if (essbar(q.r, p.r)) {   // großer Glibber schubst
          const v = tempo(p.r) * 1.6; p.vx = nx * v; p.vy = ny * v; p.stoss = 0.3;
          p.x = q.x + nx * (p.r + q.r); p.y = q.y + ny * (p.r + q.r);
          if (g.zeit - g.stossZeit > 0.4) { g.stossZeit = g.zeit; g.ev.push({ art: 'schubs', q }); }
        } else {                   // gleich groß: auseinander
          const ueber = (p.r + q.r - d) / 2;
          p.x += nx * ueber; p.y += ny * ueber; q.x -= nx * ueber; q.y -= ny * ueber;
          q.stoss = 0.25; q.vx = -nx * tempo(q.r) * 0.8; q.vy = -ny * tempo(q.r) * 0.8;
        }
      }
    }
  }
}

function pflegen(g) {
  const p = g.p, H = sichtH(p.r), R = H * 0.8 + 500;
  for (let i = g.wolken.length - 1; i >= 0; i--) if (dist(g.wolken[i], p) > R * 1.5) g.wolken.splice(i, 1);
  let nahe = 0; for (const w of g.wolken) if (dist(w, p) < R) nahe++;
  if (nahe < 4) wolkeNeu(g);
  const R2 = (H * 0.75 + 120) ** 2;
  for (const [id, w] of g.weg) if (g.zeit - w.z > NACHWACHS && (w.x - p.x) ** 2 + (w.y - p.y) ** 2 > R2) g.weg.delete(id);
  if (g.felder.size > 700) {
    const weit = (H * 2.5 + FELD * 2) ** 2;
    for (const [k, f] of g.felder) if (((f.cx + 0.5) * FELD - p.x) ** 2 + ((f.cy + 0.5) * FELD - p.y) ** 2 > weit) g.felder.delete(k);
  }
}

// ---------------------------------------------------------------- Spielstand (glibber.v1)
export function neuerStand() {
  return { v: 1, farbe: 0, farben: [0], welten: 0, kristalle: 0, happs: 0, rekord: START_R, ton: true, lauf: null };
}
export function ladeStand(txt) {
  const s = neuerStand(); let d = null;
  try { d = JSON.parse(txt); } catch { return s; }
  if (!d || typeof d !== 'object') return s;
  const zahl = (x, max = 1e9) => Math.max(0, Math.min(max, Math.floor(Number(x) || 0)));
  s.welten = zahl(d.welten); s.kristalle = zahl(d.kristalle); s.happs = zahl(d.happs);
  s.rekord = Math.max(START_R, Math.min(MAX_R, Number(d.rekord) || START_R));
  s.ton = d.ton !== false;
  if (Array.isArray(d.farben)) s.farben = [...new Set([0, ...d.farben.map((x) => x | 0).filter((x) => x >= 0 && x < FARBEN_ANZ)])].sort((a, b) => a - b);
  s.farbe = s.farben.includes(d.farbe | 0) ? d.farbe | 0 : 0;
  if (d.lauf && typeof d.lauf === 'object' && Number.isFinite(Number(d.lauf.seed))) s.lauf = { ...d.lauf };
  return s;
}
// nach jedem Riesen-Glibber: nächste noch gesperrte Farbe (in fester Reihenfolge), sonst -1
export function farbeFreischalten(s) {
  for (let i = 1; i < FARBEN_ANZ; i++) if (!s.farben.includes(i)) { s.farben.push(i); s.farben.sort((a, b) => a - b); return i; }
  return -1;
}
