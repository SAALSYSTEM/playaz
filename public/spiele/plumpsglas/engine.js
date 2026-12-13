// Plumpsglas – Regeln und Physik, ohne DOM.
// Tiere fallen in ein Glas; berühren sich zwei gleiche, plumpsen sie zum nächstgrößeren Tier zusammen.
// Zwei Einhörner werden zum Regenbogen (verschwinden, Bonus). Bleibt ein Tier zu lange über dem Rand: Glas voll.
// Fester Takt (1/60 s, 4 Teilschritte), Zufall aus dem Startwert: gleiche Abwürfe ergeben überall denselben Verlauf.

export const W = 360, H = 440;                 // Glas innen in Einheiten; y nach unten, Rand oben bei y = 0
export const DROP_Y = -54;                     // Höhe, in der das nächste Tier gehalten wird
export const TOP = -110;                       // oberste Kante der Welt (die Glaswände reichen bis hier)
export const DT = 1 / 60, SUB = 4, ITER = 3;
export const G = 2000;                         // Schwerkraft (Einheiten/s²)
export const VMAX = 1600;                      // Höchsttempo: höchstens 6,7 Einheiten je Teilschritt, kleinstes Tier r = 15
export const COOLDOWN = 0.5;                   // Sekunden bis zum nächsten Abwurf
export const SCHONZEIT = 1.2;                  // so lange darf ein neues Tier über dem Rand sein
export const VOLL = 2.5;                       // so lange über dem Rand = Glas voll
export const KOMBO_ZEIT = 1.0;                 // Verschmelzungen in diesem Abstand zählen als Kombo
export const REGENBOGEN = 100;                 // Punkte für zwei Einhörner
export const WACHSEN = 0.2;                    // so lange wächst ein neues Tier auf volle Größe

export const TIERE = [
  { id: 'kueken', name: 'Küken', r: 16, farbe: '#FFE58A' },
  { id: 'kruemel', name: 'Krümel', r: 22, farbe: '#FFD3B8' },
  { id: 'frosch', name: 'Frosch', r: 28, farbe: '#C4EEA3' },
  { id: 'hase', name: 'Hase', r: 35, farbe: '#FBD6EA' },
  { id: 'katze', name: 'Katze', r: 42, farbe: '#FFD4A3' },
  { id: 'fuchs', name: 'Fuchs', r: 50, farbe: '#FFBE8F' },
  { id: 'ferkel', name: 'Ferkel', r: 58, farbe: '#FFC9D6' },
  { id: 'panda', name: 'Panda', r: 68, farbe: '#E2EAF1' },
  { id: 'loewe', name: 'Löwe', r: 80, farbe: '#FFDE96' },
  { id: 'elefant', name: 'Elefant', r: 94, farbe: '#CFDDF4' },
  { id: 'einhorn', name: 'Einhorn', r: 111, farbe: '#EBDCFF' }
];
export const LETZTES = TIERE.length - 1;
// Punkte für das Entstehen von Stufe k: 1, 3, 6, 10 … 55
export const PUNKTE = TIERE.map((_, k) => (k * (k + 1)) / 2);
// Was ins Glas fallen kann: Küken bis Katze, die kleinen öfter
const WURF = [1, 1, 1, 1, 1];
const WURF_SUMME = WURF.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- Zufall (mulberry32, Zustand im Spielstand)
function rnd(st) {
  let t = (st.rng = (st.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function ziehe(st) {
  // Die ersten Würfe sind klein, damit der Einstieg leicht ist
  const max = Math.min(WURF.length, 2 + Math.floor(st.drops / 2));
  const summe = WURF.slice(0, max).reduce((a, b) => a + b, 0);
  let x = rnd(st) * summe;
  for (let k = 0; k < max; k++) { x -= WURF[k]; if (x < 0) return k; }
  return 0;
}

export function neu(seed = (Math.random() * 2 ** 31) | 0) {
  const st = {
    v: 1, seed: seed | 0, rng: seed | 0, t: 0, score: 0, bodies: [], nid: 1,
    held: 0, next: 0, cool: 0, danger: 0, over: false,
    combo: 0, comboT: 0, best: 0, merges: 0, drops: 0, regenbogen: 0, zuege: []
  };
  st.held = ziehe(st); st.drops = 1; st.next = ziehe(st); st.drops = 0;
  return st;
}

export const radius = (s) => TIERE[s].r;
export const zielX = (st, x) => { const r = TIERE[st.held].r; return Math.min(W - r, Math.max(r, x)); };
export const bereit = (st) => !st.over && st.cool <= 0;

function body(st, s, x, y, vx = 0, vy = 0) {
  return { id: st.nid++, s, x, y, vx, vy, r: TIERE[s].r, r0: TIERE[s].r, g: 1, age: 0, ang: 0, w: 0, px: x, py: y };
}

// Tier abwerfen. x wird auf 0,1 gerundet (so lässt sich ein Lauf aus den Zügen exakt nachspielen).
export function abwerfen(st, x) {
  if (!bereit(st)) return false;
  const s = st.held, r = TIERE[s].r;
  x = Math.round(Math.min(W - r, Math.max(r, x)) * 10) / 10;
  const b = body(st, s, x, DROP_Y);
  b.ang = 0;
  st.bodies.push(b);
  st.zuege.push([st.t, x]);
  st.drops++;
  st.held = st.next;
  st.next = ziehe(st);
  st.cool = COOLDOWN;
  return true;
}

// Ein Takt (1/60 s). Liefert Ereignisse für Ton und Bild.
export function schritt(st) {
  if (st.over) return [];
  const ev = [];
  st.t++;
  if (st.cool > 0) st.cool = Math.max(0, st.cool - DT);
  if (st.comboT > 0) { st.comboT -= DT; if (st.comboT <= 0) { st.comboT = 0; st.combo = 0; } }
  const h = DT / SUB;
  for (let sub = 0; sub < SUB; sub++) {
    const B = st.bodies;                       // nach jedem Verschmelzen ein neues Feld
    for (const b of B) {
      if (b.g < 1) { b.g = Math.min(1, b.g + h / WACHSEN); const e = 1 - (1 - b.g) * (1 - b.g); b.r = b.r0 + (TIERE[b.s].r - b.r0) * e; }
      b.px = b.x; b.py = b.y; b.c = false; b.unten = false;
      b.vy += G * h;
      b.x += b.vx * h; b.y += b.vy * h;
    }
    let merges = null;
    for (let it = 0; it < ITER; it++) {
      for (let i = 0; i < B.length; i++) {
        const a = B[i];
        for (let j = i + 1; j < B.length; j++) {
          const b = B[j];
          const rr = a.r + b.r, dx = b.x - a.x;
          if (dx > rr || dx < -rr) continue;
          const dy = b.y - a.y;
          if (dy > rr || dy < -rr) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          if (it === 0 && a.s === b.s && !a.m && !b.m) {
            a.m = b.m = true;
            (merges || (merges = [])).push([a, b]);
            continue;
          }
          if (a.m && b.m && a.s === b.s) continue;
          let d = Math.sqrt(d2), nx, ny;
          if (d < 1e-6) { nx = 0; ny = 1; d = 0; } else { nx = dx / d; ny = dy / d; }
          const ov = rr - d, ma = a.r * a.r, mb = b.r * b.r, ia = mb / (ma + mb), ib = ma / (ma + mb);
          a.x -= nx * ov * ia; a.y -= ny * ov * ia;
          b.x += nx * ov * ib; b.y += ny * ov * ib;
          a.c = b.c = true;
          if (ny > 0.35) a.unten = true; else if (ny < -0.35) b.unten = true;
        }
      }
      for (const b of B) {
        if (b.x - b.r < 0) { b.x = b.r; b.c = true; }
        else if (b.x + b.r > W) { b.x = W - b.r; b.c = true; }
        if (b.y + b.r > H) { b.y = H - b.r; b.c = true; b.unten = true; }
        if (b.y - b.r < TOP) b.y = TOP + b.r;
      }
    }
    // Geschwindigkeit aus der Bewegung, sanfte Reibung, Rollen
    for (const b of B) {
      let vx = (b.x - b.px) / h, vy = (b.y - b.py) / h;
      const v2 = vx * vx + vy * vy;
      if (v2 > VMAX * VMAX) { const f = VMAX / Math.sqrt(v2); vx *= f; vy *= f; }
      if (b.unten) vx *= 0.992;
      if (b.c) { vx *= 0.998; vy *= 0.998; }
      b.vx = vx; b.vy = vy;
      if (b.unten) b.w += (vx / b.r - b.w) * 0.2; else b.w *= 0.998;
      b.ang += b.w * h;
      if (b.ang > Math.PI) b.ang -= 2 * Math.PI; else if (b.ang < -Math.PI) b.ang += 2 * Math.PI;
    }
    if (merges) verschmelzen(st, merges, ev);
  }
  // Glas voll?
  let drueber = false;
  for (const b of st.bodies) {
    b.age += DT;
    if (b.age > SCHONZEIT && b.y - b.r < 0) drueber = true;
  }
  if (drueber) st.danger += DT; else st.danger = Math.max(0, st.danger - DT * 2);
  if (st.danger >= VOLL) { st.over = true; ev.push({ t: 'voll', score: st.score }); }
  return ev;
}

function verschmelzen(st, paare, ev) {
  const weg = new Set();
  for (const [a, b] of paare) {
    weg.add(a); weg.add(b);
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    st.merges++;
    st.combo = st.comboT > 0 ? st.combo + 1 : 1;
    st.comboT = KOMBO_ZEIT;
    const kombo = Math.min(st.combo, 5);
    if (a.s === LETZTES) {
      const p = REGENBOGEN * kombo;
      st.score += p; st.regenbogen++;
      ev.push({ t: 'regenbogen', x, y, p, kombo: st.combo });
      continue;
    }
    const s = a.s + 1, basis = PUNKTE[s], p = basis + Math.floor(basis * 0.5 * (kombo - 1));
    st.score += p;
    const n = body(st, s, x, y, (a.vx + b.vx) / 2, Math.min(0, (a.vy + b.vy) / 2));
    // Startgröße so, dass das neue Tier keinen Nachbarn überlappt (sonst würde es ihn wegschießen);
    // danach wächst es in WACHSEN Sekunden sanft auf die volle Größe.
    let r0 = Math.max(a.r, b.r);
    for (const o of st.bodies) {
      if (o === a || o === b || weg.has(o)) continue;
      const frei = Math.hypot(o.x - x, o.y - y) - o.r;
      if (frei < r0) r0 = frei;
    }
    r0 = Math.max(4, Math.min(r0, x, W - x, H - y));
    n.r0 = n.r = r0; n.g = 0;
    n.px = n.x - n.vx * (DT / SUB); n.py = n.y - n.vy * (DT / SUB);
    n.ang = (a.ang + b.ang) / 2; n.w = 0;
    st.bodies.push(n);
    const neuBest = s > st.best;
    if (neuBest) st.best = s;
    ev.push({ t: 'plumps', s, x, y, p, kombo: st.combo, neuBest });
  }
  st.bodies = st.bodies.filter((b) => !weg.has(b));
  for (const b of st.bodies) b.m = false;
}

// ---------------------------------------------------------------- Speichern eines laufenden Spiels
const ZAHL = (x) => typeof x === 'number' && Number.isFinite(x);
export function sichern(st) {
  return {
    v: 1, seed: st.seed, rng: st.rng, t: st.t, score: st.score, nid: st.nid, held: st.held, next: st.next, cool: st.cool,
    danger: st.danger, combo: st.combo, comboT: st.comboT, best: st.best, merges: st.merges, drops: st.drops,
    regenbogen: st.regenbogen, zuege: st.zuege.slice(),
    bodies: st.bodies.map((b) => [b.id, b.s, b.x, b.y, b.vx, b.vy, b.r, b.r0, b.g, b.age, b.ang, b.w])
  };
}
export function laden(o) {
  try {
    if (!o || o.v !== 1 || !Array.isArray(o.bodies) || o.bodies.length > 300) return null;
    const st = neu(o.seed | 0);
    for (const k of ['rng', 't', 'score', 'nid', 'held', 'next', 'cool', 'danger', 'combo', 'comboT', 'best', 'merges', 'drops', 'regenbogen']) {
      if (!ZAHL(o[k])) return null;
      st[k] = o[k];
    }
    if (!(st.held >= 0 && st.held < 5 && st.next >= 0 && st.next < 5 && st.best >= 0 && st.best <= LETZTES)) return null;
    st.zuege = Array.isArray(o.zuege) ? o.zuege.filter((z) => Array.isArray(z) && ZAHL(z[0]) && ZAHL(z[1])).slice(0, 100000) : [];
    st.bodies = [];
    for (const a of o.bodies) {
      if (!Array.isArray(a) || a.length !== 12 || !a.every(ZAHL)) return null;
      const [id, s, x, y, vx, vy, r, r0, g, age, ang, w] = a;
      if (!(Number.isInteger(s) && s >= 0 && s <= LETZTES)) return null;
      if (x < 0 || x > W || y < TOP || y > H || r <= 0 || r > 200) return null;
      st.bodies.push({ id, s, x, y, vx, vy, r, r0, g, age, ang, w, px: x, py: y });
    }
    return st;
  } catch { return null; }
}

// ---------------------------------------------------------------- Spielstand (Rekord, Statistik)
export function ladeStand(json) {
  const leer = { v: 1, rekord: 0, spiele: 0, best: 0, regenbogen: 0, musik: true, lauf: null };
  let o; try { o = JSON.parse(json); } catch { return leer; }
  if (!o || typeof o !== 'object' || o.v !== 1) return leer;
  const n = (x, max) => (Number.isFinite(x) && x >= 0 ? Math.min(Math.floor(x), max) : 0);
  return {
    v: 1, rekord: n(o.rekord, 1e9), spiele: n(o.spiele, 1e7), best: n(o.best, LETZTES), regenbogen: n(o.regenbogen, 1e6),
    musik: o.musik !== false, lauf: o.lauf && typeof o.lauf === 'object' ? o.lauf : null
  };
}

// Für spätere Prüfung (Rangliste): Lauf aus Startwert und Zügen nachspielen
export function nachspielen(seed, zuege, maxT = 60 * 60 * 120) {
  const st = neu(seed);
  let i = 0;
  while (!st.over && st.t < maxT) {
    while (i < zuege.length && zuege[i][0] === st.t) { abwerfen(st, zuege[i][1]); i++; }
    if (i >= zuege.length && st.cool <= 0 && st.bodies.every((b) => Math.abs(b.vy) < 1 && Math.abs(b.vx) < 1)) break;
    schritt(st);
  }
  return st;
}
