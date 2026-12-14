// Rote Welle – Verkehr an der Kreuzung, ohne DOM.
// Von vier Seiten kommen Autos (Rechtsverkehr, zwei Spuren je Straße, also mit Gegenverkehr). Der Spieler schaltet
// je Zufahrt die Ampel zwischen Rot und Grün. Manche biegen ab (Linksabbieger kreuzen den Gegenverkehr).
// Zusammenstoß = vorbei, ein Auto wartet zu lange (Stau, Hupkonzert) = vorbei. Jedes Auto, das durchkommt, gibt Punkte.
// Feste Takte (1/60 s), Zufall aus dem Startwert, keine Winkelfunktionen: gleiche Eingaben ergeben überall denselben Verlauf.

export const BILD_W = 941, BILD_H = 1672;              // Welt = Bildpunkte des Hintergrunds
export const BOX = { x0: 350, x1: 588, y0: 694, y1: 922 };
export const MITTE = { x: 469, y: 808 };
export const DT = 1 / 60;
export const HUPEN = 5, GEDULD = 10;                    // Sekunden Warten: ab 5 wird gehupt, bei 10 ist Stau
export const ABSTAND = 16;                              // Mindestlücke zwischen zwei Autos
export const ACC = 420, BREMS = 650, BREMS_MAX = 1500;  // px/s²
export const SIM_VERSION = 1;
export const TAG_LIMIT = 60 * 60 * 15;                  // Tagesverkehr: nach 15 Minuten wird gewertet

// Zufahrten: 0 = von unten (fährt nach oben), 1 = von oben, 2 = von links, 3 = von rechts
export const NAMEN = ['unten', 'oben', 'links', 'rechts'];
const DIR = [[0, -1], [0, 1], [1, 0], [-1, 0]];
const SPUR = [530, 410, 870, 756];                      // Spurlinie je Fahrtrichtung (x senkrecht, y waagrecht)
const RAUS = 260;                                       // so weit außerhalb des Bildes beginnen und enden die Wege
const START = [[530, BILD_H + RAUS], [410, -RAUS], [-RAUS, 870], [BILD_W + RAUS, 756]];
const EIN = [[530, BOX.y1], [410, BOX.y0], [BOX.x0, 870], [BOX.x1, 756]];
const HALT = [1094, 528, 200, 740];                     // Fahrzeugfront darf bei Rot nicht über diese Linie
export const WEG_BIS_HALT = [START[0][1] - HALT[0], HALT[1] - START[1][1], HALT[2] - START[2][0], START[3][0] - HALT[3]];
const GEWICHT_ZUFAHRT = [3, 3, 2, 2];

// Fahrzeuge: b = Breite im Bild, l = Länge, v = Höchsttempo (px/s), p = Punkte, w = Häufigkeit, ab = erst ab Sekunde
export const TYPEN = [
  { id: 'flitzer', bild: 'nc:auto-flitzer', b: 66, l: 118, v: 330, p: 1, w: 9 },
  { id: 'limo', bild: 'nc:auto-limo', b: 66, l: 132, v: 300, p: 1, w: 8 },
  { id: 'muscle', bild: 'nc:auto-muscle', b: 66, l: 129, v: 320, p: 1, w: 8 },
  { id: 'pickup', bild: 'nc:auto-pickup', b: 66, l: 140, v: 290, p: 1, w: 8 },
  { id: 'sport', bild: 'nc:auto-sport', b: 66, l: 137, v: 340, p: 1, w: 6 },
  { id: 'super', bild: 'nc:auto-super', b: 70, l: 121, v: 360, p: 1, w: 4 },
  { id: 'suv', bild: 'nc:auto-suv', b: 66, l: 130, v: 290, p: 1, w: 8 },
  { id: 'taxi', bild: 'nc:auto-taxi', b: 66, l: 130, v: 310, p: 1, w: 8 },
  { id: 'van', bild: 'nc:auto-van', b: 62, l: 136, v: 280, p: 1, w: 7 },
  { id: 'lkw', bild: 'nc:auto-lkw', b: 70, l: 158, v: 220, p: 2, w: 5, ab: 20 },
  { id: 'geschenk', bild: 'geschenk', b: 66, l: 129, v: 280, p: 3, w: 7 },
  { id: 'tanne', bild: 'tanne', b: 66, l: 122, v: 300, p: 2, w: 6 },
  { id: 'bus', bild: 'bus', b: 66, l: 163, v: 210, p: 3, w: 4, ab: 30 },
  { id: 'pflug', bild: 'pflug', b: 74, l: 130, v: 170, p: 2, w: 3, ab: 40 },
  { id: 'schlitten', bild: 'schlitten', b: 66, l: 196, v: 400, p: 10, w: 1, ab: 60 }
];

// ---------------------------------------------------------------- Wege (einmal berechnet, ohne sin/cos)
// Weg = Punktliste mit Längen. Abbiegen = Viertelkreis über rationale Parameter (exakt reproduzierbar).
function dirIndex(dx, dy) { return dx === 0 ? (dy < 0 ? 0 : 1) : dx > 0 ? 2 : 3; }
function baueWeg(a, wende) {        // wende: 0 geradeaus, 1 rechts, 2 links
  const [dx, dy] = DIR[a];
  const pts = [START[a].slice(), EIN[a].slice()];
  let ex = dx, ey = dy, last = EIN[a];
  if (wende) {
    const side = wende === 1 ? [-dy, dx] : [dy, -dx];  // rechts bzw. links vom Fahrer (y zeigt nach unten)
    const ziel = dirIndex(side[0], side[1]);
    const R = dx === 0 ? Math.abs(EIN[a][1] - SPUR[ziel]) : Math.abs(EIN[a][0] - SPUR[ziel]);
    const C = [EIN[a][0] + side[0] * R, EIN[a][1] + side[1] * R];
    const N = 14;
    for (let k = 1; k <= N; k++) {
      const t = k / N, c = (1 - t * t) / (1 + t * t), s = (2 * t) / (1 + t * t);
      pts.push([C[0] - side[0] * R * c + dx * R * s, C[1] - side[1] * R * c + dy * R * s]);
    }
    ex = side[0]; ey = side[1]; last = pts[pts.length - 1];
  }
  // geradeaus bis hinter den Bildrand
  const weit = ex !== 0 ? (ex > 0 ? BILD_W + RAUS - last[0] : last[0] + RAUS) : (ey > 0 ? BILD_H + RAUS - last[1] : last[1] + RAUS);
  pts.push([last[0] + ex * weit, last[1] + ey * weit]);
  const L = [0], U = [];
  for (let i = 1; i < pts.length; i++) {
    const ddx = pts[i][0] - pts[i - 1][0], ddy = pts[i][1] - pts[i - 1][1], d = Math.sqrt(ddx * ddx + ddy * ddy);
    L.push(L[i - 1] + d); U.push([ddx / d, ddy / d]);
  }
  return { a, wende, pts, L, U, len: L[L.length - 1] };
}
export const WEGE = [0, 1, 2, 3].map((a) => [0, 1, 2].map((w) => baueWeg(a, w)));

// Punkt und Richtung bei Weglänge s (vor dem Anfang und hinter dem Ende geradlinig verlängert)
export function punkt(weg, s) {
  const { pts, L, U } = weg;
  let i;
  if (s <= 0) i = 0;
  else if (s >= weg.len) i = U.length - 1;
  else { i = 0; while (L[i + 1] < s) i++; }
  const u = U[i], d = s - L[i];
  return [pts[i][0] + u[0] * d, pts[i][1] + u[1] * d, u[0], u[1]];
}

// ---------------------------------------------------------------- Zufall
function rnd(st) {
  let t = (st.rng = (st.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function waehle(st, gewichte) {
  let summe = 0; for (const g of gewichte) summe += g;
  let x = rnd(st) * summe;
  for (let i = 0; i < gewichte.length; i++) { x -= gewichte[i]; if (x < 0) return i; }
  return gewichte.length - 1;
}

export function neu(seed = (Math.random() * 2 ** 31) | 0, limit = 0) {
  return {
    v: 1, seed: seed | 0, rng: seed | 0, limit: limit | 0, t: 0, score: 0, durch: 0, over: false, grund: '', ort: null,
    gruen: [true, true, false, false], autos: [], nid: 1, naechst: 1.2, warteschlange: [0, 0, 0, 0], zuege: [], spezial: 0
  };
}

// Ampel einer Zufahrt umschalten
export function schalten(st, a) {
  if (st.over || !(a >= 0 && a < 4)) return false;
  st.gruen[a] = !st.gruen[a];
  st.zuege.push([st.t, a]);
  return true;
}

export const intervall = (sek) => Math.max(0.9, 2.3 - sek * 0.009);

function kreise(auto) {              // Kreise für den Zusammenstoß, entlang des Weges
  const r = auto.b * 0.4, n = Math.max(2, Math.ceil(auto.l / (2 * r))), out = [];
  const hinten = -auto.l / 2 + r, schritt = (auto.l - 2 * r) / (n - 1);
  for (let k = 0; k < n; k++) { const p = punkt(auto.weg, auto.s + hinten + k * schritt); out.push(p[0], p[1]); }
  return { r, out };
}

// Lücke zum nächsten Auto davor (gleiche Zufahrt, oder gleiche Richtung nach dem Einbiegen); Infinity = frei
function luecke(st, me, pm) {
  let best = Infinity;
  for (const o of st.autos) {
    if (o === me) continue;
    const po = punkt(o.weg, o.s - o.l / 2);                      // Heck des anderen
    const rx = po[0] - pm[0], ry = po[1] - pm[1];
    const vor = rx * pm[2] + ry * pm[3];
    if (vor <= 0) continue;
    const seit = rx * pm[3] - ry * pm[2];
    if (seit > 34 || seit < -34) continue;
    if (o.a !== me.a) {
      const pz = punkt(o.weg, o.s);
      if (pz[2] * pm[2] + pz[3] * pm[3] < 0.9) continue;          // Querverkehr bremst niemand – dafür ist die Ampel da
    }
    const g = vor - me.l / 2;
    if (g < best) best = g;
  }
  return best;
}

// Ein Takt. Ereignisse: neu, durch, hupe, crash, stau, zeit
export function schritt(st) {
  if (st.over) return [];
  const ev = [];
  st.t++;
  const sek = st.t * DT;
  // Neue Autos
  st.naechst -= DT;
  if (st.naechst <= 0) {
    st.warteschlange[waehle(st, GEWICHT_ZUFAHRT)]++;
    st.naechst = intervall(sek) * (0.7 + 0.6 * rnd(st));
  }
  for (let a = 0; a < 4; a++) {
    if (!st.warteschlange[a]) continue;
    let hinterster = null;
    for (const o of st.autos) if (o.a === a && (!hinterster || o.s < hinterster.s)) hinterster = o;
    const typ = TYPEN[waehle(st, TYPEN.map((t) => (t.ab && sek < t.ab ? 0 : t.w)))];
    const platz = hinterster ? hinterster.s - hinterster.l / 2 - typ.l / 2 : Infinity;
    if (platz < ABSTAND + 4) continue;                         // Zufahrt voll – das Auto wartet außerhalb
    const links = Math.min(0.26, 0.1 + sek * 0.0015), rechts = 0.18;
    const z = rnd(st), wende = z < links ? 2 : z < links + rechts ? 1 : 0;
    const v = Math.min(typ.v, hinterster ? Math.sqrt(2 * BREMS * Math.max(0, platz - ABSTAND)) : typ.v, hinterster ? hinterster.v + 80 : typ.v);
    const auto = { id: st.nid++, a, typ: TYPEN.indexOf(typ), wende, weg: WEGE[a][wende], s: 0, v, vmax: typ.v, b: typ.b, l: typ.l, p: typ.p, warte: 0, hupe: 0 };
    st.autos.push(auto);
    st.warteschlange[a]--;
    if (typ.p >= 10) st.spezial++;
    ev.push({ t: 'neu', id: auto.id, typ: typ.id, a });
  }
  // Fahren
  for (const c of st.autos) {
    const pm = punkt(c.weg, c.s + c.l / 2);
    let lim = c.vmax;
    const front = c.s + c.l / 2, halt = WEG_BIS_HALT[c.a];
    if (!st.gruen[c.a] && front <= halt + 1) {
      const g = halt - front;
      if (g >= (c.v * c.v) / (2 * BREMS_MAX) - 2) lim = Math.min(lim, Math.sqrt(2 * BREMS * Math.max(0, g)));
    }
    const g2 = luecke(st, c, pm);
    if (g2 < Infinity) lim = Math.min(lim, Math.sqrt(2 * BREMS * Math.max(0, g2 - ABSTAND)));
    if (c.v < lim) c.v = Math.min(lim, c.v + ACC * DT); else c.v = Math.max(lim, c.v - BREMS_MAX * DT);
    c.s += c.v * DT;
    if (c.v < 15) c.warte += DT; else c.warte = Math.max(0, c.warte - 3 * DT);
    if (c.warte >= HUPEN && c.hupe <= 0) { c.hupe = 2; const p = punkt(c.weg, c.s); ev.push({ t: 'hupe', id: c.id, x: p[0], y: p[1] }); }
    if (c.hupe > 0) c.hupe -= DT;
  }
  // Zusammenstoß?
  const K = st.autos.map(kreise);
  for (let i = 0; i < st.autos.length && !st.over; i++) {
    for (let j = i + 1; j < st.autos.length; j++) {
      const A = K[i], B = K[j], rr = A.r + B.r;
      const ax = A.out[0], bx = B.out[0];
      if (Math.abs(ax - bx) > 400 || Math.abs(A.out[1] - B.out[1]) > 400) continue;
      let hit = false;
      for (let p = 0; p < A.out.length && !hit; p += 2) {
        for (let q = 0; q < B.out.length; q += 2) {
          const dx = A.out[p] - B.out[q], dy = A.out[p + 1] - B.out[q + 1];
          if (dx * dx + dy * dy < rr * rr) { hit = true; st.ort = [(A.out[p] + B.out[q]) / 2, (A.out[p + 1] + B.out[q + 1]) / 2]; break; }
        }
      }
      if (hit) { st.over = true; st.grund = 'crash'; ev.push({ t: 'crash', x: st.ort[0], y: st.ort[1], score: st.score }); break; }
    }
  }
  if (st.over) return ev;
  // Durch? Stau?
  const bleiben = [];
  for (const c of st.autos) {
    if (c.s - c.l / 2 > c.weg.len) {
      st.score += c.p; st.durch++;
      const p = punkt(c.weg, c.weg.len - RAUS);
      ev.push({ t: 'durch', id: c.id, typ: TYPEN[c.typ].id, p: c.p, x: p[0], y: p[1] });
    } else bleiben.push(c);
  }
  st.autos = bleiben;
  for (const c of st.autos) {
    if (c.warte >= GEDULD) {
      const p = punkt(c.weg, c.s);
      st.over = true; st.grund = 'stau'; st.ort = [p[0], p[1]];
      ev.push({ t: 'stau', x: p[0], y: p[1], a: c.a, score: st.score });
      break;
    }
  }
  if (!st.over && st.limit && st.t >= st.limit) { st.over = true; st.grund = 'zeit'; ev.push({ t: 'zeit', score: st.score }); }
  return ev;
}

// ---------------------------------------------------------------- Spielstand
export function ladeStand(json) {
  const leer = { v: 1, rekord: 0, spiele: 0, autos: 0, musik: true, tag: 0, tagBest: 0 };
  let o; try { o = JSON.parse(json); } catch { return leer; }
  if (!o || typeof o !== 'object' || o.v !== 1) return leer;
  const n = (x, max) => (Number.isFinite(x) && x >= 0 ? Math.min(Math.floor(x), max) : 0);
  return {
    v: 1, rekord: n(o.rekord, 1e9), spiele: n(o.spiele, 1e7), autos: n(o.autos, 1e9), musik: o.musik !== false,
    tag: Number.isInteger(o.tag) && o.tag >= 20260101 && o.tag <= 29991231 ? o.tag : 0, tagBest: n(o.tagBest, 1e9)
  };
}

// ---------------------------------------------------------------- Tagesverkehr und Prüfung (Server spielt nach)
export function berlinTag(jetzt = new Date(), tage = 0) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(jetzt.getTime() + tage * 86400000));
  return Number(p.replace(/-/g, ''));
}
// Züge kompakt: "Abstand in Takten.Zufahrt" je Umschalten, mit ";" getrennt (z. B. "95.2;40.0")
export function kodiere(zuege) {
  let t0 = 0; const out = [];
  for (const [t, a] of zuege) { out.push((t - t0) + '.' + a); t0 = t; }
  return out.join(';');
}
export function dekodiere(text) {
  if (typeof text !== 'string' || text.length > 150000) return null;
  if (!text) return [];
  const z = []; let t = 0;
  for (const teil of text.split(';')) {
    const m = /^(\d{1,6})\.([0-3])$/.exec(teil);
    if (!m) return null;
    t += Number(m[1]);
    if (t > TAG_LIMIT) return null;
    z.push([t, Number(m[2])]);
  }
  return z;
}
export function pruefeLauf(lauf) {
  const z = dekodiere(lauf && lauf.zuege);
  if (!z) return { ok: false, grund: 'zuege' };
  const st = neu(lauf.seed | 0, TAG_LIMIT);
  let i = 0;
  while (!st.over) {
    if (i < z.length && z[i][0] < st.t) return { ok: false, grund: 'zug' };
    while (i < z.length && z[i][0] === st.t) { schalten(st, z[i][1]); i++; }
    schritt(st);
  }
  if (i < z.length) return { ok: false, grund: 'zuege' };
  if (st.score !== lauf.punkte) return { ok: false, grund: 'punkte' };
  return { ok: true, punkte: st.score, autos: st.durch, takte: st.t, grund: st.grund };
}
