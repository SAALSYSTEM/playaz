// Dino-Leiterhelden – Regeln, Level-Prüfung und Löser. Kein DOM, damit Node-Tests und Spiel dieselbe Logik nutzen.
// Fester Takt: 60 Schritte pro Sekunde. Gemessen wird in Schritten, damit Herausforderungen auf jedem Gerät gleich zählen.
export const W = 900, H = 1600, HZ = 60;
export const C = {
  walk: 300,        // Einheiten pro Sekunde
  climb: 250,
  grab: 78,         // so weit neben einer Leiter darf man stehen und sie trotzdem greifen
  edge: 24,         // Abstand zum Plattformende
  monster: 82,      // halbe Breite, die ein schlafendes Monster versperrt
  pick: 58,         // Freunde, Früchte, Hebel einsammeln
  door: 64,
  nut: 52,          // Trefferzone der Kokosnuss
  stun: 54,         // Schritte "Bonk" bis zum Rücksetzpunkt
  nudge: 16,        // Schritte, die das schnarchende Monster den Dino zurückschiebt
  warn: 66, fall: 14, hit: 12, // Kokosnuss: Schatten, Fallen, liegt am Boden
  slide: 54,        // Schritte, die die Rutsche braucht
  bw: 170,          // Breite der Fahr-Brücke
  dwell: 72,        // so lange steht die Brücke an jedem Ende still (1,2 s, genug zum Aufsteigen)
  wake: 66, warnW: 48, // Wechsel-Monster: wach, davor blinzelt es
  rise: 260, drift: 150, // Heißluftballon: steigen und seitlich treiben (Einheiten pro Sekunde)
  nbody: 200,       // so nah am Langhals-Körper wird das Blatt gefressen
  lower: 90,        // Schritte, bis der Langhals seinen Hals abgelegt hat
  hole: 40,         // Schritte durch die Zauber-Baumhöhle (hinein + heraus)
  rockR: 45, push: 70, gate: 40, // Felsbrocken: Radius, Abstand Dino–Stein beim Schieben, halbe Breite des Rankentors
  skid: 480, iceOut: 20, pile: 60, // Eis: Rutschtempo, so weit schlittert er übers Eisende hinaus; Schneehaufen: Abstand beim Anhalten
  ldwell: 120, lz: 50, lgap: 70,    // Aufzug: Halt an jedem Ende (2 s), Einstiegsbereich unten, halbe Breite des Schachts oben
  bounce: 42, sink: 180, splash: 50  // Springpilz: Sprungdauer; Seerose: so lange darf man auf einem Blatt stehen (3 s); Platsch-Pause
};
export const STORE = 'dinoleiter.v1';

export function layout(lv) {
  const n = lv.floors.length;
  if (n === 1) return { ys: [1180], gap: 300 };
  const gap = Math.min(320, (1440 - 410) / (n - 1));
  return { ys: lv.floors.map((_, i) => 1440 - i * gap), gap };
}
export const segOf = (lv, f, x) => (lv.floors[f] || []).find(([a, b]) => x >= a - 0.5 && x <= b + 0.5) || null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const arr = (lv, k) => lv[k] || [];
// Plattform-Stück unter x; ein satter Langhals verbindet die Stücke links und rechts seiner Lücke (open(i) = Hals liegt)
// (filled(q) = Grube q ist mit einem Felsbrocken gefüllt, docked(i) = Aufzug i steht oben im Schacht)
export function segAt(lv, f, x, open = () => false, filled = () => false, docked = () => false) {
  const out = [];
  for (const sg of lv.floors[f] || []) {
    const last = out[out.length - 1];
    if (last && (arr(lv, 'necks').some((n, i) => n.f === f && n.a === last[1] && n.b === sg[0] && open(i))
      || arr(lv, 'pits').some((pt, q) => pt.f === f && pt.a === last[1] && pt.b === sg[0] && filled(q))
      || arr(lv, 'lifts').some((li, i) => li.f + li.up === f && li.x - C.lgap === last[1] && li.x + C.lgap === sg[0] && docked(i))
      || arr(lv, 'ponds').some((pd) => pd.f === f && pd.a === last[1] && pd.b === sg[0]))) last[1] = sg[1]; else out.push([...sg]);
  }
  return out.find(([a, b]) => x >= a - 0.5 && x <= b + 0.5) || null;
}

// Kokosnuss-Phase: 0..period-1. Gefährlich kurz vor dem Aufprall und solange sie liegt.
export function nutPhase(nut, clock) { return (clock + (nut.offset || 0)) % nut.period; }
export function nutDanger(nut, clock) { const p = nutPhase(nut, clock); return p >= nut.period - 6 || p < C.hit; }

// Rutsche: Einstieg auf Etage f+1 bei x, Ausstieg auf Etage f seitlich versetzt (dir 1 = rechts, -1 = links).
export const slideDx = (gap) => Math.round(((gap + 30) * 1.229 - 80) / 10) * 10; // auf 10er gerundet wie das Raster des Lösers
export const slideExit = (lv, sl) => sl.x + (sl.dir || 1) * slideDx(layout(lv).gap);

// Fahr-Brücke über eine Lücke [a, b] einer Etage: pendelt in festem Takt, steht an beiden Enden kurz still.
const bridgeCycle = (br, clock) => { const P = br.period, m = (P - 2 * C.dwell) / 2; return { p: (clock + (br.offset || 0)) % P, m }; };
export function bridgeLo(br, clock) {
  const { p, m } = bridgeCycle(br, clock), D = C.dwell, travel = br.b - br.a - C.bw;
  const t = p < D ? 0 : p < D + m ? (p - D) / m : p < 2 * D + m ? 1 : 1 - (p - 2 * D - m) / m;
  return br.a + t * travel;
}
// -1: steht am linken Ende, 1: steht am rechten Ende, 0: fährt
export function bridgeDock(br, clock) {
  const { p, m } = bridgeCycle(br, clock), D = C.dwell;
  return p < D ? -1 : p >= D + m && p < 2 * D + m ? 1 : 0;
}

// Heißluftballon: unten auf Etage f bei x, steigt up Etagen durch eine Lücke und treibt dann zu to. Er fährt in beide Richtungen
// und bleibt an dem Ende stehen, an dem er angekommen ist; vom anderen Ende aus ruft man ihn (er kommt leer herüber).
export function balloonTimes(lv, bl) {
  const { gap } = layout(lv), rise = Math.round(bl.up * gap / C.rise * HZ), drift = Math.round(Math.abs(bl.to - bl.x) / C.drift * HZ);
  return { rise, drift, T: rise + drift };
}
// Korb k Schritte nach dem Start einer Fahrt zum Ende end (0 unten, 1 oben); danach steht er an diesem Ende
export function balloonAt(lv, bl, k, end = 0) {
  const { ys } = layout(lv), { rise, T } = balloonTimes(lv, bl), e = (v) => v * v * (3 - 2 * v);
  const moving = k >= 0 && k < T, q = !moving ? (end ? T : 0) : end ? k : T - k;
  return { x: q <= rise ? bl.x : bl.x + (bl.to - bl.x) * e((q - rise) / (T - rise)), y: q <= rise ? ys[bl.f] + (ys[bl.f + bl.up] - ys[bl.f]) * e(q / rise) : ys[bl.f + bl.up],
    fire: moving && end === 1, moving, end };
}
const balloonMoving = (s, i) => s.clock - s.bs[i].t0 < balloonTimes(s.lv, s.lv.balloons[i]).T;

// Langhals über der Lücke [a, b]: side 1 = Körper rechts (schaut nach links), -1 = Körper links. Gefüttert wird am Körper.
export const neckBody = (nk, x) => ((nk.side || 1) > 0 ? x >= nk.b - 0.5 && x <= nk.b + C.nbody : x <= nk.a + 0.5 && x >= nk.a - C.nbody);
export const neckOpen = (s, i) => s.nfed[i] >= 0 && s.clock - s.nfed[i] >= C.lower;

// Zauber-Baumhöhlen: zwei Höhlen gleicher Farbe c (0 blau, 1 rot, 2 gelb) gehören zusammen
export const holePartner = (lv, i) => arr(lv, 'holes').findIndex((h, j) => j !== i && h.c === lv.holes[i].c);

// Felsbrocken: frei (st 0), liegt fest auf Druckplatte p (st 1) oder füllt Grube q (st 2). Ein Rankentor ist offen, solange auf
// einer seiner Druckplatten ein Stein liegt. Der Dino ist zu leicht für die Platte.
export const freshRocks = (lv) => arr(lv, 'rocks').map((r) => ({ x: r.x, st: 0, p: -1, q: -1 }));
export const pitFilled = (rk, q) => rk.some((r) => r.st === 2 && r.q === q);
export const plateDown = (rk, p) => rk.some((r) => r.st === 1 && r.p === p);
export const gateOpen = (lv, rk, g) => arr(lv, 'plates').some((pl, p) => pl.gate === g && plateDown(rk, p));
// Geschlossene Tore begrenzen den Lauf innerhalb eines Plattform-Stücks
function gateClamp(lv, f, x, rk, seg, a, b) {
  arr(lv, 'gates').forEach((g, k) => {
    if (g.f !== f || g.x < seg[0] || g.x > seg[1] || gateOpen(lv, rk, k)) return;
    if (x <= g.x) b = Math.min(b, g.x - C.push); else a = Math.max(a, g.x + C.push);
  });
  return [a, b];
}
// Stein i rollt Richtung nr: bleibt an Toren und anderen Steinen hängen, rastet auf einer Druckplatte ein, fällt in eine Grube
// oder kullert über eine Kante und liegt dann wieder an seinem Startplatz (back).
export function rollRock(lv, rk, i, nr, tol = 20) {
  const R = lv.rocks[i], r = rk[i], d = Math.sign(nr - r.x);
  if (!d) return r;
  arr(lv, 'gates').forEach((g, k) => { if (g.f === R.f && !gateOpen(lv, rk, k) && d * (g.x - r.x) > 0) { const lim = g.x - d * (C.gate + C.rockR); if (d * (nr - lim) > 0) nr = lim; } });
  rk.forEach((o, j) => { if (j === i || o.st === 2 || lv.rocks[j].f !== R.f || d * (o.x - r.x) <= 0) return; const lim = o.x - d * 2 * C.rockR; if (d * (nr - lim) > 0) nr = lim; });
  if (d * (nr - r.x) <= 0) return r;
  let best = -1, bd = Infinity;
  arr(lv, 'plates').forEach((pl, p) => { if (pl.f !== R.f || plateDown(rk, p)) return; const t = d * (pl.x - r.x); if (t >= -0.5 && d * (pl.x - nr) <= tol && t < bd) { bd = t; best = p; } });
  if (best >= 0) return { x: lv.plates[best].x, st: 1, p: best, q: -1 };
  const seg = segAt(lv, R.f, r.x, () => false, (q) => pitFilled(rk, q)), end = d > 0 ? seg[1] : seg[0];
  if (d * (nr - end) >= 10 - tol) {
    const q = arr(lv, 'pits').findIndex((pt, k) => pt.f === R.f && (d > 0 ? pt.a === end : pt.b === end) && !pitFilled(rk, k));
    if (q >= 0) return { x: (lv.pits[q].a + lv.pits[q].b) / 2, st: 2, p: -1, q };
    return { x: R.x, st: 0, p: -1, q: -1, back: true };
  }
  return { x: nr, st: 0, p: -1, q: -1 };
}
// Dino läuft auf Etage f von x nach nx und schiebt dabei Steine. Liefert das erreichte nx und die neuen Steine.
// tol: Fangbereich von Platte und Kante; das Spiel nimmt etwas mehr als der Löser, damit kleine Ungenauigkeiten nichts ändern
export function pushRocks(lv, f, x, nx, rk, open = () => false, tol = 20) {
  const dir = Math.sign(nx - x);
  if (!dir) return { nx, rk };
  let out = rk;
  arr(lv, 'rocks').forEach((R, i) => {
    const r = out[i];
    if (R.f !== f || r.st !== 0) return; // auf der Platte eingerastet oder in der Grube: man läuft vorbei bzw. darüber
    const face = r.x - dir * C.push;
    if (!(dir * (x - face) <= 0.5 && dir * (nx - face) > 0)) return;
    const seg = segAt(lv, f, r.x, open, (q) => pitFilled(out, q));
    if (!seg || x < seg[0] - 0.5 || x > seg[1] + 0.5) return;
    const nr = rollRock(lv, out, i, nx + dir * C.push, tol);
    if (nr === r) { nx = face; return; }
    out = out.map((o, j) => (j === i ? nr : o));
    if (nr.st !== 2 && !nr.back) nx = dir > 0 ? Math.min(nx, nr.x - C.push) : Math.max(nx, nr.x + C.push);
  });
  return { nx, rk: out };
}

// Eis: Bereiche [a, b] einer Etage. Wer darauf losläuft, schlittert, bis ein Schneehaufen, das Plattformende oder
// das Eisende (plus C.iceOut) kommt. Schneehaufen sind kleine Wände.
export const iceAt = (lv, f, x) => arr(lv, 'ice').find((r) => r.f === f && x >= r.a && x <= r.b) || null;
function pileClamp(lv, f, x, a, b) {
  for (const p of arr(lv, 'piles')) { if (p.f !== f) continue; if (x <= p.x) b = Math.min(b, p.x - C.pile); else a = Math.max(a, p.x + C.pile); }
  return [a, b];
}
const skidLim = (lv, f, x, dir, lo, hi) => { const r = iceAt(lv, f, x); return dir > 0 ? Math.min(hi, r.b + C.iceOut) : Math.max(lo, r.a - C.iceOut); };

// Seerosen-Teich: Wasserlücke [a, b] einer Etage mit Seerosenblättern (etwa 90 breit). Man läuft darüber; wer länger als C.sink
// auf demselben Blatt steht, plumpst ins Wasser und landet am letzten Rücksetzpunkt (ohne Bonk).
export const padCount = (pd) => Math.max(2, Math.round((pd.b - pd.a) / 90));
export const pondAt = (lv, f, x) => arr(lv, 'ponds').findIndex((pd) => pd.f === f && x > pd.a && x < pd.b);
export const padAt = (pd, x) => clamp(Math.floor((x - pd.a) / ((pd.b - pd.a) / padCount(pd))), 0, padCount(pd) - 1);
// Springpilz bei x auf Etage f: davor nach oben ziehen, hüpft eine Etage hoch und landet bei to (nur aufwärts)
export function jumpAt(lv, sh, q) { // q 0…1 → Position im Bogen
  const { ys } = layout(lv), y0 = ys[sh.f], y1 = ys[sh.f + 1], peak = y1 - 70;
  return { x: sh.x + (sh.to - sh.x) * q, y: (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * (2 * peak - (y0 + y1) / 2) + q * q * y1 };
}

// Lianen-Aufzug bei x zwischen Etage f (unten, auf der Plattform) und f + up (oben, in einem Schacht der Breite 2 · C.lgap).
// Fester Takt wie die Fahr-Brücke: unten halten, hochfahren, oben halten, runterfahren.
const liftCycle = (li, clock) => ({ p: (clock + (li.offset || 0)) % li.period, m: (li.period - 2 * C.ldwell) / 2 });
export const liftPhase = (li, clock) => liftCycle(li, clock).p;
// -1: steht unten, 1: steht oben, 0: fährt
export function liftDock(li, clock) { const { p, m } = liftCycle(li, clock), D = C.ldwell; return p < D ? -1 : p >= D + m && p < 2 * D + m ? 1 : 0; }
// 0 = unten … 1 = oben
export function liftPos(li, clock) {
  const { p, m } = liftCycle(li, clock), D = C.ldwell, e = (v) => v * v * (3 - 2 * v);
  return p < D ? 0 : p < D + m ? e((p - D) / m) : p < 2 * D + m ? 1 : 1 - e((p - 2 * D - m) / m);
}

// Wechsel-Monster: schläft, blinzelt kurz vor dem Aufwachen, ist dann wach und versperrt den Weg.
export const wakerPhase = (w, clock) => (clock + (w.offset || 0)) % w.period;
export const wakerAwake = (w, clock) => wakerPhase(w, clock) >= w.period - C.wake;
export const wakerWarn = (w, clock) => { const p = wakerPhase(w, clock); return p >= w.period - C.wake - C.warnW && p < w.period - C.wake; };

export function newState(lv) {
  const { gap } = layout(lv);
  return {
    lv, gap, clock: 0, time: 0, started: false, done: false, resets: 0,
    f: lv.start.f, x: lv.start.x, ladder: -1, p: 0, face: 1, speed: 0, climbing: 0,
    carry: -1, got: lv.friends.map(() => 0), order: [], fed: arr(lv, 'monsters').map(() => false),
    taken: arr(lv, 'fruits').map(() => false), on: arr(lv, 'levers').map(() => false),
    vis: lv.ladders.map((l) => !l.hidden), cp: { f: lv.start.f, x: lv.start.x },
    stun: 0, nudge: 0, nudgeV: 0, events: [], lastSnore: -999, lastLocked: -999, lastGrumble: -999,
    ride: -1, off: 0, slide: -1, sp: 0,
    fly: -1, bs: arr(lv, 'balloons').map(() => ({ end: 0, t0: -1e9 })), leaf: -1, ltaken: arr(lv, 'leaves').map(() => false), nfed: arr(lv, 'necks').map(() => -1),
    hole: -1, hp: 0, rk: freshRocks(lv), lit: arr(lv, 'lamps').map(() => false),
    skid: 0, skidTo: 0, lift: -1, liftUp: 0, gift: false, jump: -1, jp: 0, pond: -1, pad: -1, padT: 0
  };
}
export const gotAll = (s) => s.got.every(Boolean);
const ev = (s, t, extra) => s.events.push({ t, at: s.clock, ...extra });

function leaveLadder(s, f) {
  const l = s.lv.ladders[s.ladder];
  s.ladder = -1; s.p = 0; s.f = f; s.x = l.x; s.cp = { f, x: l.x }; ev(s, 'arrive');
}

// Ein Simulationsschritt. ix: -1 links … 1 rechts, iy: -1 runter … 1 hoch (Joystick, Länge ≤ 1).
export function step(s, ix = 0, iy = 0) {
  const lv = s.lv;
  const moved = s.speed > 0; // stand er im letzten Schritt still? (unten steigt nur ein, wer wartet)
  s.clock++; s.speed = 0; s.climbing = 0; s.pushing = 0;
  if (s.done) return s;
  if (s.started) s.time++;
  arr(lv, 'wakers').forEach((w, i) => { if (wakerAwake(w, s.clock) && !wakerAwake(w, s.clock - 1)) ev(s, 'wake', { m: i }); });
  if (s.stun > 0) {
    if (--s.stun === 0) { s.f = s.cp.f; s.x = s.cp.x; s.ladder = -1; s.p = 0; s.ride = -1; s.slide = -1; s.fly = -1; s.hole = -1; s.skid = 0; s.lift = -1; s.jump = -1; s.pond = -1; s.pad = -1; s.padT = 0; ev(s, 'respawn'); }
    return s;
  }
  if (!s.started && Math.hypot(ix, iy) > 0.2) s.started = true;
  if (s.slide >= 0) return slideTick(s);
  if (s.fly >= 0) return flyTick(s);
  if (s.hole >= 0) return holeTick(s);
  if (s.lift >= 0) return liftTick(s);
  if (s.jump >= 0) return jumpTick(s);
  // Aufzug fährt ab: unten nimmt er mit, wer im Korb wartet; oben jeden, der im Schacht steht
  if (s.ladder < 0) arr(lv, 'lifts').forEach((li, i) => {
    if (s.lift >= 0) return;
    const { p, m } = liftCycle(li, s.clock), D = C.ldwell;
    if (p === D && s.f === li.f && Math.abs(s.x - li.x) <= C.lz && !moved && !s.skid) { s.lift = i; s.liftUp = 1; }
    else if (s.f === li.f + li.up && Math.abs(s.x - li.x) < C.lgap && liftDock(li, s.clock) !== 1) { s.lift = i; s.liftUp = -1; }
    if (s.lift >= 0) { s.x = li.x; s.skid = 0; ev(s, 'lift', { i, up: s.liftUp > 0 }); }
  });
  if (s.lift >= 0) return s;
  if (s.skid) return skidTick(s);
  if (s.ride >= 0) s.x = bridgeLo(lv.bridges[s.ride], s.clock) + s.off; // die Brücke nimmt den Dino mit
  // Wach-Monster: wer drinsteht, wenn es aufwacht, wird sanft hinausgeschoben
  if (s.ladder < 0 && s.ride < 0) {
    for (const w of arr(lv, 'wakers')) {
      if (w.f !== s.f || !wakerAwake(w, s.clock) || Math.abs(s.x - w.x) >= C.monster) continue;
      const [lo, hi] = walkRange(s);
      s.x = clamp(s.x + (s.x < w.x ? -1 : 1) * 220 / HZ, lo, hi);
      if (s.clock - s.lastGrumble > 50) { s.lastGrumble = s.clock; ev(s, 'grumble', { m: arr(lv, 'wakers').indexOf(w) }); }
      touch(s); return s;
    }
  }
  if (s.nudge > 0) { s.nudge--; ix = 0; iy = 0; const [lo, hi] = walkRange(s); s.x = clamp(s.x + s.nudgeV / HZ, lo, hi); }

  if (s.ladder >= 0) {
    const l = lv.ladders[s.ladder];
    s.x += clamp(l.x - s.x, -9, 9);
    if (Math.abs(iy) > 0.25) {
      const k = Math.min(1, 0.35 + (Math.abs(iy) - 0.25) / 0.45);
      s.p += Math.sign(iy) * k * C.climb / HZ / s.gap; s.climbing = Math.sign(iy);
      if (s.p >= 1) leaveLadder(s, l.f + 1); else if (s.p <= 0) leaveLadder(s, l.f);
    } else if (Math.abs(ix) > 0.5 && (s.p < 0.15 || s.p > 0.85)) leaveLadder(s, s.p > 0.5 ? l.f + 1 : l.f);
    if (s.ladder >= 0) return s;
  } else {
    // Greifen: Hoch/Runter deutlich stärker als seitlich, Leiter in Reichweite
    if (s.ride < 0 && Math.abs(iy) > 0.45 && Math.abs(iy) >= Math.abs(ix) * 0.75) {
      const up = iy > 0; let best = -1, bd = Infinity;
      lv.ladders.forEach((l, i) => {
        if (!s.vis[i] || (up ? l.f !== s.f : l.f + 1 !== s.f)) return;
        const d = Math.abs(l.x - s.x); if (d <= C.grab && d < bd) { bd = d; best = i; }
      });
      if (best >= 0) { s.ladder = best; s.p = up ? 0 : 1; ev(s, 'grab'); return s; }
      // Heißluftballon: unten nach oben ziehen, oben nach unten ziehen. Steht er am anderen Ende, kommt er erst leer herüber.
      let bb = -1, bd2 = Infinity;
      arr(lv, 'balloons').forEach((bl, i) => {
        const fe = up ? bl.f : bl.f + bl.up, xe = up ? bl.x : bl.to, d = Math.abs(xe - s.x);
        if (fe === s.f && d <= C.grab && d < bd2 && !balloonMoving(s, i)) { bd2 = d; bb = i; }
      });
      if (bb >= 0) {
        const bl = lv.balloons[bb], here = up ? 0 : 1;
        if (s.bs[bb].end === here) { s.fly = bb; s.bs[bb] = { end: 1 - here, t0: s.clock }; s.x = up ? bl.x : bl.to; ev(s, 'balloon', { i: bb, up }); return s; }
        s.bs[bb] = { end: here, t0: s.clock }; ev(s, 'call', { i: bb });
      }
      if (up) { // Springpilz: draufstellen und nach oben ziehen
        let jb = -1, jd = Infinity;
        arr(lv, 'shrooms').forEach((sh, i) => { const d = Math.abs(sh.x - s.x); if (sh.f === s.f && d <= C.grab && d < jd) { jd = d; jb = i; } });
        if (jb >= 0) { s.jump = jb; s.jp = 0; s.x = lv.shrooms[jb].x; s.face = Math.sign(lv.shrooms[jb].to - s.x) || 1; ev(s, 'boing', { i: jb }); return s; }
      }
      if (up) {
        let hb = -1, hd = Infinity; // Baumhöhle: davor stehen und nach oben ziehen
        arr(lv, 'holes').forEach((h, i) => { const d = Math.abs(h.x - s.x); if (h.f === s.f && d <= C.grab && d < hd) { hd = d; hb = i; } });
        if (hb >= 0) { s.hole = hb; s.hp = 0; s.x = lv.holes[hb].x; ev(s, 'hole', { i: hb }); return s; }
      }
      if (!up) { // Rutsche: am Einstieg nach unten ziehen
        let sb = -1, sd = Infinity;
        arr(lv, 'slides').forEach((sl, i) => { const d = Math.abs(sl.x - s.x); if (sl.f + 1 === s.f && d <= C.grab && d < sd) { sd = d; sb = i; } });
        if (sb >= 0) { const sl = lv.slides[sb]; s.slide = sb; s.sp = 0; s.x = sl.x; s.face = sl.dir || 1; ev(s, 'slide', { i: sb }); return s; }
      }
    }
    const a = Math.abs(ix);
    if (a > 0.18) {
      const dir = Math.sign(ix), sp = C.walk * Math.min(1, (a - 0.18) / 0.45 + 0.2);
      s.face = dir; s.speed = sp;
      const [rlo, rhi] = walkRange(s);
      let nx = clamp(s.x + dir * sp / HZ, rlo, rhi);
      arr(lv, 'monsters').forEach((m, i) => {
        if (s.fed[i] || m.f !== s.f) return;
        const lo = m.x - C.monster, hi = m.x + C.monster;
        const side = s.x <= lo && nx > lo ? -1 : s.x >= hi && nx < hi ? 1 : 0;
        if (!side) return;
        if (s.carry >= 0) { s.fed[i] = true; ev(s, 'feed', { m: i, fruit: s.carry }); s.carry = -1; }
        else {
          nx = side < 0 ? lo : hi; s.nudge = C.nudge; s.nudgeV = side * 160;
          if (s.clock - s.lastSnore > 50) { s.lastSnore = s.clock; ev(s, 'snore', { m: i }); }
        }
      });
      arr(lv, 'wakers').forEach((w, i) => { // wach: versperrt den Weg, schiebt sanft zurück; schlafend: einfach vorbeigehen
        if (w.f !== s.f || !wakerAwake(w, s.clock)) return;
        const lo = w.x - C.monster, hi = w.x + C.monster;
        const side = s.x <= lo && nx > lo ? -1 : s.x >= hi && nx < hi ? 1 : 0;
        if (!side) return;
        nx = side < 0 ? lo : hi; s.nudge = C.nudge; s.nudgeV = side * 160;
        if (s.clock - s.lastGrumble > 50) { s.lastGrumble = s.clock; ev(s, 'grumble', { m: i }); }
      });
      // Felsbrocken: dagegenlaufen schiebt ihn (langsamer)
      let pr = pushRocks(lv, s.f, s.x, nx, s.rk, (i) => neckOpen(s, i), 25);
      if (pr.rk !== s.rk) pr = pushRocks(lv, s.f, s.x, s.x + (nx - s.x) * 0.6, s.rk, (i) => neckOpen(s, i), 25);
      if (pr.rk !== s.rk) {
        pr.rk.forEach((r, i) => {
          const o = s.rk[i]; if (r === o) return;
          if (r.back) ev(s, 'rockback', { i }); else if (r.st === 1) ev(s, 'plate', { i, p: r.p }); else if (r.st === 2) ev(s, 'pit', { i, q: r.q });
          s.rk[i] = { x: r.x, st: r.st, p: r.p, q: r.q };
        });
        s.pushing = 1;
      }
      s.x = pr.nx;
      if (iceAt(lv, s.f, s.x)) { const [lo, hi] = walkRange(s); s.skid = dir; s.skidTo = skidLim(lv, s.f, s.x, dir, lo, hi); ev(s, 'skid'); }
    }
    updateRide(s);
  }
  // Seerose: wer zu lange auf demselben Blatt steht, plumpst ins Wasser
  const pi = s.ladder < 0 ? pondAt(lv, s.f, s.x) : -1;
  if (pi >= 0) {
    const pd = lv.ponds[pi], k = padAt(pd, s.x);
    if (pi !== s.pond || k !== s.pad) { s.pond = pi; s.pad = k; s.padT = 0; }
    if (++s.padT >= C.sink) { s.stun = C.splash; s.resets++; ev(s, 'splash', { p: pi, k }); return s; }
  } else { s.pond = -1; s.pad = -1; s.padT = 0; }
  touch(s);
  return s;
}

function jumpTick(s) {
  const sh = s.lv.shrooms[s.jump];
  if (++s.jp >= C.bounce) { s.f = sh.f + 1; s.x = sh.to; s.jump = -1; s.jp = 0; s.cp = { f: s.f, x: s.x }; ev(s, 'arrive', { jump: true }); touch(s); }
  return s;
}

function slideTick(s) {
  const sl = s.lv.slides[s.slide];
  s.sp += 1 / C.slide;
  if (s.sp >= 1) { const x = slideExit(s.lv, sl); s.f = sl.f; s.x = x; s.slide = -1; s.sp = 0; s.cp = { f: sl.f, x }; ev(s, 'arrive'); touch(s); }
  return s;
}

function skidTick(s) {
  const d = s.skid; s.face = d; s.speed = C.skid;
  s.x = d > 0 ? Math.min(s.x + C.skid / HZ, s.skidTo) : Math.max(s.x - C.skid / HZ, s.skidTo);
  if (s.x === s.skidTo) { s.skid = 0; ev(s, 'skidstop'); }
  touch(s);
  return s;
}

function liftTick(s) {
  const li = s.lv.lifts[s.lift], { p, m } = liftCycle(li, s.clock), D = C.ldwell;
  if (s.liftUp > 0 ? p === D + m : p === 0) {
    s.f = s.liftUp > 0 ? li.f + li.up : li.f; s.x = li.x; s.lift = -1;
    if (s.liftUp < 0) s.cp = { f: s.f, x: s.x }; // oben steht man im Schacht: dort kein Rücksetzpunkt
    ev(s, 'arrive', { lift: true }); touch(s);
  }
  return s;
}

function holeTick(s) {
  if (++s.hp >= C.hole) {
    const o = s.lv.holes[holePartner(s.lv, s.hole)];
    s.f = o.f; s.x = o.x; s.hole = -1; s.hp = 0; s.cp = { f: o.f, x: o.x }; ev(s, 'arrive', { hole: true }); touch(s);
  }
  return s;
}

function flyTick(s) {
  const bl = s.lv.balloons[s.fly], top = s.bs[s.fly].end === 1;
  if (!balloonMoving(s, s.fly)) { s.f = top ? bl.f + bl.up : bl.f; s.x = top ? bl.to : bl.x; s.fly = -1; s.cp = { f: s.f, x: s.x }; ev(s, 'arrive', { balloon: true }); touch(s); }
  return s;
}

// Wie weit darf der Dino auf seiner Plattform (oder der Brücke) laufen? Steht die Brücke am Rand, gehört sie dazu.
function walkRange(s) {
  const lv = s.lv, bs = arr(lv, 'bridges');
  if (s.ride >= 0) {
    const br = bs[s.ride], lo = bridgeLo(br, s.clock), d = bridgeDock(br, s.clock);
    return [d === -1 ? segOf(lv, s.f, br.a)[0] + C.edge : lo + 8, d === 1 ? segOf(lv, s.f, br.b)[1] - C.edge : lo + C.bw - 8];
  }
  const seg = segAt(lv, s.f, s.x, (i) => neckOpen(s, i), (q) => pitFilled(s.rk, q), (i) => liftDock(lv.lifts[i], s.clock) === 1);
  if (!seg) return [s.x, s.x];
  let [a, b] = gateClamp(lv, s.f, s.x, s.rk, seg, seg[0] + C.edge, seg[1] - C.edge);
  [a, b] = pileClamp(lv, s.f, s.x, a, b);
  bs.forEach((br) => {
    if (br.f !== s.f) return;
    const lo = bridgeLo(br, s.clock), d = bridgeDock(br, s.clock);
    if (seg[1] === br.a && d === -1) b = lo + C.bw - 8;
    if (seg[0] === br.b && d === 1) a = lo + 8;
  });
  return [a, b];
}
function updateRide(s) {
  s.ride = -1;
  arr(s.lv, 'bridges').forEach((br, i) => {
    if (br.f !== s.f) return;
    const lo = bridgeLo(br, s.clock);
    if (s.x > lo + 0.5 && s.x < lo + C.bw - 0.5) { s.ride = i; s.off = s.x - lo; }
  });
}

function touch(s) {
  const lv = s.lv, near = (o, r) => o.f === s.f && Math.abs(o.x - s.x) < r;
  lv.friends.forEach((o, i) => { if (!s.got[i] && near(o, C.pick)) { s.got[i] = 1; s.order.push(i); s.cp = { f: s.f, x: s.x }; ev(s, 'friend', { i }); } });
  arr(lv, 'fruits').forEach((o, i) => { if (s.carry < 0 && s.leaf < 0 && !s.taken[i] && near(o, C.pick)) { s.taken[i] = true; s.carry = i; ev(s, 'fruit', { i }); } });
  arr(lv, 'leaves').forEach((o, i) => { if (s.carry < 0 && s.leaf < 0 && !s.ltaken[i] && near(o, C.pick)) { s.ltaken[i] = true; s.leaf = i; ev(s, 'leaf', { i }); } });
  arr(lv, 'necks').forEach((nk, i) => { if (s.leaf >= 0 && s.nfed[i] < 0 && nk.f === s.f && neckBody(nk, s.x)) { s.nfed[i] = s.clock; s.leaf = -1; ev(s, 'munch', { i }); } });
  arr(lv, 'lamps').forEach((o, i) => { if (!s.lit[i] && near(o, C.pick + 20)) { s.lit[i] = true; ev(s, 'lamp', { i }); } });
  if (lv.gift && !s.gift && near(lv.gift, C.pick)) { s.gift = true; ev(s, 'gift'); }
  arr(lv, 'levers').forEach((o, i) => { if (!s.on[i] && near(o, C.pick)) { s.on[i] = true; s.vis[o.ladder] = true; ev(s, 'lever', { i, ladder: o.ladder }); } });
  for (const n of arr(lv, 'nuts')) if (near(n, C.nut) && nutDanger(n, s.clock)) { s.stun = C.stun; s.resets++; ev(s, 'bonk'); return; }
  const top = lv.floors.length - 1;
  if (s.f === top && Math.abs(lv.door.x - s.x) < C.door) {
    if (gotAll(s)) { s.done = true; ev(s, 'win'); }
    else if (s.clock - s.lastLocked > 90) { s.lastLocked = s.clock; ev(s, 'locked'); }
  }
}

// ---------- Level-Prüfung ----------
export function validate(lv) {
  const err = [], n = lv.floors.length, inSeg = (f, x, m = C.edge) => { const s = segOf(lv, f, x); return s && x >= s[0] + m && x <= s[1] - m; };
  if (n < 1 || n > 6) err.push('1 bis 6 Etagen');
  lv.floors.forEach((segs, f) => { segs.forEach(([a, b], i) => { if (a < 20 || b > 880 || b - a < 120) err.push(`Etage ${f}: Segment ${a}-${b}`); if (i && a <= segs[i - 1][1] + 40) err.push(`Etage ${f}: Lücke zu klein`); }); });
  if (lv.friends.length !== 3) err.push('genau 3 Freunde');
  const pts = [['Start', lv.start], ['Tür', { f: n - 1, x: lv.door.x }], ...lv.friends.map((o) => ['Freund', o]), ...arr(lv, 'fruits').map((o) => ['Frucht', o]), ...arr(lv, 'levers').map((o) => ['Hebel', o]), ...arr(lv, 'leaves').map((o) => ['Blatt', o]), ...(lv.gift ? [['Geschenk', lv.gift]] : [])];
  for (const [k, o] of pts) if (!(o.f >= 0 && o.f < n) || !inSeg(o.f, o.x)) err.push(`${k} ${o.f}/${o.x} liegt nicht auf einer Plattform`);
  lv.ladders.forEach((l, i) => {
    if (!(l.f >= 0 && l.f < n - 1)) err.push(`Leiter ${i}: Etage`);
    else if (!inSeg(l.f, l.x) || !inSeg(l.f + 1, l.x)) err.push(`Leiter ${i} bei ${l.x}: nicht auf beiden Etagen`);
    lv.ladders.forEach((k, j) => { if (j > i && k.f === l.f && Math.abs(k.x - l.x) < 160) err.push(`Leiter ${i}/${j} zu nah`); });
  });
  arr(lv, 'levers').forEach((o, i) => { const l = lv.ladders[o.ladder]; if (!l || !l.hidden) err.push(`Hebel ${i}: braucht versteckte Leiter`); });
  lv.ladders.forEach((l, i) => { if (l.hidden && !arr(lv, 'levers').some((o) => o.ladder === i)) err.push(`Leiter ${i} versteckt ohne Hebel`); });
  arr(lv, 'slides').forEach((sl, i) => {
    const x2 = slideExit(lv, sl);
    if (!(n >= 2 && sl.f >= 0 && sl.f < n - 1)) { err.push(`Rutsche ${i}: Etage`); return; }
    if (!inSeg(sl.f + 1, sl.x)) err.push(`Rutsche ${i}: Einstieg ${sl.x} liegt nicht auf einer Plattform`);
    if (!inSeg(sl.f, x2)) err.push(`Rutsche ${i}: Ausstieg ${x2} liegt nicht auf einer Plattform`);
    lv.ladders.forEach((l, j) => { if (l.f === sl.f && Math.abs(l.x - sl.x) < 130) err.push(`Rutsche ${i}: Leiter ${j} am Einstieg zu nah`); });
    arr(lv, 'slides').forEach((k, j) => { if (j > i && k.f === sl.f && Math.abs(k.x - sl.x) < 160) err.push(`Rutsche ${i}/${j} zu nah`); });
  });
  arr(lv, 'bridges').forEach((br, i) => {
    const segs = lv.floors[br.f] || [];
    if (!segs.some(([, e]) => e === br.a) || !segs.some(([s0]) => s0 === br.b)) err.push(`Brücke ${i}: Lücke ${br.a}-${br.b} passt nicht zu den Plattformen`);
    if (!(br.b - br.a >= C.bw + 100 && br.b - br.a <= 480)) err.push(`Brücke ${i}: Lücke muss ${C.bw + 100} bis 480 breit sein`);
    if (!(br.period >= 2 * C.dwell + 140 && (br.period - 2 * C.dwell) % 2 === 0)) err.push(`Brücke ${i}: Takt`);
  });
  const ends = (f) => [...lv.ladders.filter((l) => l.f === f || l.f + 1 === f).map((l) => l.x),
    ...arr(lv, 'slides').flatMap((sl) => (sl.f + 1 === f ? [sl.x] : sl.f === f ? [slideExit(lv, sl)] : [])),
    ...arr(lv, 'balloons').flatMap((bl) => (bl.f === f ? [bl.x] : bl.f + bl.up === f ? [bl.to] : [])),
    ...arr(lv, 'holes').filter((h) => h.f === f).map((h) => h.x), ...arr(lv, 'lifts').filter((li) => li.f === f).map((li) => li.x),
    ...arr(lv, 'shrooms').flatMap((sh) => (sh.f === f ? [sh.x] : sh.f + 1 === f ? [sh.to] : []))];
  arr(lv, 'shrooms').forEach((sh, i) => {
    if (!(sh.f >= 0 && sh.f + 1 < n)) { err.push(`Springpilz ${i}: Etagen`); return; }
    if (!inSeg(sh.f, sh.x) || sh.x % 10) err.push(`Springpilz ${i}: steht nicht auf einer Plattform`);
    if (!inSeg(sh.f + 1, sh.to) || sh.to % 10) err.push(`Springpilz ${i}: Landeplatz ${sh.to} liegt nicht auf einer Plattform`);
    if (Math.abs(sh.to - sh.x) < 100 || Math.abs(sh.to - sh.x) > 240) err.push(`Springpilz ${i}: Landeplatz 100 bis 240 seitlich`);
    if ((lv.floors[sh.f + 1] || []).some(([a, b]) => a < sh.x + 60 && b > sh.x - 60)) err.push(`Springpilz ${i}: über dem Pilz ist keine Lücke`);
    lv.ladders.forEach((l, j) => { if ((l.f === sh.f && Math.abs(l.x - sh.x) < 130) || ((l.f === sh.f || l.f === sh.f + 1) && Math.abs(l.x - sh.to) < 100)) err.push(`Springpilz ${i}: Leiter ${j} zu nah`); });
    if (iceAt(lv, sh.f, sh.x) || iceAt(lv, sh.f + 1, sh.to)) err.push(`Springpilz ${i}: nicht auf Eis`);
  });
  arr(lv, 'ponds').forEach((pd, i) => {
    const segs = lv.floors[pd.f] || [];
    if (!segs.some(([, e]) => e === pd.a) || !segs.some(([a]) => a === pd.b)) { err.push(`Teich ${i}: Lücke ${pd.a}-${pd.b} passt nicht zu den Plattformen`); return; }
    if (!(pd.b - pd.a >= 160 && pd.b - pd.a <= 360)) err.push(`Teich ${i}: 160 bis 360 breit`);
    for (const [k, o] of pts) if (o.f === pd.f && o.x > pd.a - 20 && o.x < pd.b + 20) err.push(`Teich ${i}: ${k} im Wasser`);
    for (const x of ends(pd.f)) if (x > pd.a - 40 && x < pd.b + 40) err.push(`Teich ${i}: Leiter, Pilz oder Höhle zu nah`);
    for (const k of ['monsters', 'wakers', 'nuts', 'rocks', 'gates', 'necks', 'bridges', 'pits', 'ice', 'piles']) if (arr(lv, k).some((o) => o.f === pd.f)) err.push(`Teich ${i}: kein ${k} auf derselben Etage`);
    if (arr(lv, 'lifts').some((li) => li.f + li.up === pd.f && Math.abs(li.x - (pd.a + pd.b) / 2) < 300)) err.push(`Teich ${i}: Aufzug zu nah`);
  });
  arr(lv, 'ice').forEach((r, i) => {
    const sg = segOf(lv, r.f, r.a);
    if (!sg || sg !== segOf(lv, r.f, r.b) || r.a % 10 || r.b % 10 || r.b - r.a < 100) err.push(`Eis ${i}: 10er-Raster, mindestens 100 breit, auf einem Plattform-Stück`);
    arr(lv, 'ice').forEach((o, j) => { if (j > i && o.f === r.f && o.a < r.b + 80 && o.b > r.a - 80) err.push(`Eis ${i}/${j} zu nah`); });
    for (const k of ['monsters', 'wakers', 'nuts', 'rocks', 'gates', 'plates', 'necks', 'bridges', 'pits']) if (arr(lv, k).some((o) => o.f === r.f)) err.push(`Eis ${i}: kein ${k} auf derselben Etage`);
  });
  arr(lv, 'piles').forEach((p, i) => {
    if (!(p.f >= 0 && p.f < n) || !inSeg(p.f, p.x, 30) || p.x % 10) err.push(`Schneehaufen ${i}: Platz auf der Plattform`);
    for (const [k, o] of pts) if (o.f === p.f && Math.abs(o.x - p.x) < C.pile + 10) err.push(`Schneehaufen ${i}: ${k} zu nah`);
  });
  arr(lv, 'lifts').forEach((li, i) => {
    const t = li.f + li.up, segs = lv.floors[t] || [];
    if (!(li.up === 1 || li.up === 2) || !(li.f >= 0 && t < n)) { err.push(`Aufzug ${i}: Etagen`); return; }
    if (!inSeg(li.f, li.x) || li.x % 10) err.push(`Aufzug ${i}: unten keine Plattform`);
    if (!segs.some(([, e]) => e === li.x - C.lgap) || !segs.some(([a]) => a === li.x + C.lgap)) err.push(`Aufzug ${i}: oben braucht er den Schacht ${li.x - C.lgap}-${li.x + C.lgap}`);
    for (let g = li.f + 1; g < t; g++) if ((lv.floors[g] || []).some(([a, b]) => a < li.x + 90 && b > li.x - 90)) err.push(`Aufzug ${i}: auf Etage ${g} keine Lücke`);
    if (!(li.period >= 2 * C.ldwell + 120 && (li.period - 2 * C.ldwell) % 2 === 0)) err.push(`Aufzug ${i}: Takt`);
    if (iceAt(lv, li.f, li.x)) err.push(`Aufzug ${i}: nicht auf Eis`);
    for (const [k, o] of pts) if ((o.f === li.f || o.f === t) && Math.abs(o.x - li.x) < 110 && k !== 'Start') err.push(`Aufzug ${i}: ${k} zu nah`);
    for (const k of ['monsters', 'wakers', 'nuts']) if (arr(lv, k).some((o) => (o.f === li.f || o.f === t) && Math.abs(o.x - li.x) < 200)) err.push(`Aufzug ${i}: ${k} zu nah`);
  });
  arr(lv, 'piles').forEach((p, i) => { if (lv.ladders.some((l) => (l.f === p.f || l.f + 1 === p.f) && Math.abs(l.x - p.x) < C.pile + 10)) err.push(`Schneehaufen ${i}: Leiter zu nah`); });
  arr(lv, 'lifts').forEach((li, i) => lv.ladders.forEach((l, j) => { if (l.f === li.f && Math.abs(l.x - li.x) < 130) err.push(`Aufzug ${i}: Leiter ${j} zu nah`); }));
  arr(lv, 'holes').forEach((h, i) => {
    if (!(h.f >= 0 && h.f < n) || !inSeg(h.f, h.x)) err.push(`Höhle ${i}: liegt nicht auf einer Plattform`);
    if (arr(lv, 'holes').filter((o) => o.c === h.c).length !== 2) err.push(`Höhle ${i}: Farbe ${h.c} braucht genau zwei Höhlen`);
    const o = lv.holes[holePartner(lv, i)];
    if (o && o.f === h.f && Math.abs(o.x - h.x) < 200) err.push(`Höhle ${i}: Partner zu nah`);
    lv.ladders.forEach((l, j) => { if (l.f === h.f && Math.abs(l.x - h.x) < 130) err.push(`Höhle ${i}: Leiter ${j} zu nah`); });
    arr(lv, 'balloons').forEach((bl, j) => { if (bl.f === h.f && Math.abs(bl.x - h.x) < 130) err.push(`Höhle ${i}: Ballon ${j} zu nah`); });
    arr(lv, 'holes').forEach((k, j) => { if (j > i && k.f === h.f && Math.abs(k.x - h.x) < 160) err.push(`Höhle ${i}/${j} zu nah`); });
  });
  arr(lv, 'pits').forEach((pt, i) => {
    const segs = lv.floors[pt.f] || [];
    if (!segs.some(([, e]) => e === pt.a) || !segs.some(([s0]) => s0 === pt.b)) err.push(`Grube ${i}: Lücke ${pt.a}-${pt.b} passt nicht zu den Plattformen`);
    if (!(pt.b - pt.a >= 80 && pt.b - pt.a <= 140) || (pt.a + pt.b) % 20) err.push(`Grube ${i}: 80 bis 140 breit, Mitte im 10er-Raster`);
  });
  arr(lv, 'rocks').forEach((r, i) => {
    if (!(r.f >= 0 && r.f < n) || !inSeg(r.f, r.x, C.rockR) || r.x % 10) err.push(`Stein ${i}: Platz auf der Plattform`);
    if (arr(lv, 'necks').some((o) => o.f === r.f) || arr(lv, 'bridges').some((o) => o.f === r.f)) err.push(`Stein ${i}: kein Langhals und keine Brücke auf derselben Etage`);
    for (const [k, o] of pts) if (o.f === r.f && Math.abs(o.x - r.x) < C.push && k !== 'Start') err.push(`Stein ${i}: ${k} zu nah`);
    if (r.f === lv.start.f && Math.abs(lv.start.x - r.x) < C.push + 10) err.push(`Stein ${i}: Start zu nah`);
  });
  arr(lv, 'plates').forEach((pl, i) => {
    if (!(pl.f >= 0 && pl.f < n) || !inSeg(pl.f, pl.x, C.rockR) || pl.x % 10) err.push(`Druckplatte ${i}: Platz auf der Plattform`);
    if (!arr(lv, 'gates')[pl.gate]) err.push(`Druckplatte ${i}: Tor fehlt`);
  });
  arr(lv, 'gates').forEach((g, i) => {
    if (!(g.f >= 0 && g.f < n) || !inSeg(g.f, g.x, C.push)) err.push(`Tor ${i}: Platz auf der Plattform`);
    if (!arr(lv, 'plates').some((pl) => pl.gate === i)) err.push(`Tor ${i}: braucht eine Druckplatte`);
    for (const [k, o] of pts) if (o.f === g.f && Math.abs(o.x - g.x) < C.push + 10) err.push(`Tor ${i}: ${k} zu nah`);
    for (const x of ends(g.f)) if (Math.abs(x - g.x) < C.push + 10) err.push(`Tor ${i}: Leiter oder Höhle zu nah`);
  });
  arr(lv, 'lamps').forEach((o, i) => { if (!lv.night || !(o.f >= 0 && o.f < n) || !inSeg(o.f, o.x)) err.push(`Laterne ${i}: nur nachts und auf einer Plattform`); });
  arr(lv, 'balloons').forEach((bl, i) => {
    const t = bl.f + bl.up;
    if (!(bl.up === 1 || bl.up === 2) || !(bl.f >= 0 && t < n)) { err.push(`Ballon ${i}: Etagen`); return; }
    if (layout(lv).gap < 240) err.push(`Ballon ${i}: höchstens 5 Etagen`);
    if (!inSeg(bl.f, bl.x)) err.push(`Ballon ${i}: Start ${bl.x} liegt nicht auf einer Plattform`);
    if (!inSeg(t, bl.to)) err.push(`Ballon ${i}: Ziel ${bl.to} liegt nicht auf einer Plattform`);
    if (bl.x % 10 || bl.to % 10 || Math.abs(bl.to - bl.x) < 80 || Math.abs(bl.to - bl.x) > 220) err.push(`Ballon ${i}: Ziel 80 bis 220 seitlich, 10er-Raster`);
    for (let g = bl.f + 1; g <= t; g++) if ((lv.floors[g] || []).some(([a, b]) => a < bl.x + 95 && b > bl.x - 95)) err.push(`Ballon ${i}: über dem Start ist auf Etage ${g} keine Lücke`);
    lv.ladders.forEach((l, j) => { if ((l.f === bl.f && Math.abs(l.x - bl.x) < 130) || (l.f + 1 === t && Math.abs(l.x - bl.to) < 130)) err.push(`Ballon ${i}: Leiter ${j} zu nah`); });
    arr(lv, 'slides').forEach((sl, j) => { if (sl.f + 1 === t && Math.abs(sl.x - bl.to) < 130) err.push(`Ballon ${i}: Rutsche ${j} zu nah`); });
  });
  arr(lv, 'necks').forEach((nk, i) => {
    const segs = lv.floors[nk.f] || [], side = nk.side || 1;
    if (n > 5) err.push(`Langhals ${i}: höchstens 5 Etagen`);
    if (!segs.some(([, e]) => e === nk.a) || !segs.some(([s0]) => s0 === nk.b)) { err.push(`Langhals ${i}: Lücke ${nk.a}-${nk.b} passt nicht zu den Plattformen`); return; }
    if (!(nk.b - nk.a >= 140 && nk.b - nk.a <= 300)) err.push(`Langhals ${i}: Lücke muss 140 bis 300 breit sein`);
    const body = side > 0 ? segOf(lv, nk.f, nk.b) : segOf(lv, nk.f, nk.a);
    if (body[1] - body[0] < 280) err.push(`Langhals ${i}: zu wenig Platz für den Körper`);
    if (arr(lv, 'bridges').some((br) => br.f === nk.f)) err.push(`Langhals ${i}: keine Brücke auf derselben Etage`);
    const lo = side > 0 ? nk.a - 130 : nk.a - 230, hi = side > 0 ? nk.b + 230 : nk.b + 130, inZone = (x) => x > lo && x < hi;
    for (const [k, o] of pts) if (o.f === nk.f && inZone(o.x) && k !== 'Start') err.push(`Langhals ${i}: ${k} zu nah`);
    for (const x of ends(nk.f)) if (inZone(x)) err.push(`Langhals ${i}: Leiter, Rutsche oder Ballon zu nah`);
    for (const o of [...arr(lv, 'monsters'), ...arr(lv, 'wakers'), ...arr(lv, 'nuts')]) if (o.f === nk.f && o.x > lo - 90 && o.x < hi + 90) err.push(`Langhals ${i}: Hindernis zu nah`);
  });
  if (arr(lv, 'leaves').length < arr(lv, 'necks').length) err.push('zu wenige Blätter');
  arr(lv, 'monsters').forEach((m, i) => {
    if (!inSeg(m.f, m.x, 0)) err.push(`Monster ${i}: Plattform`);
    for (const [k, o] of pts) if (o.f === m.f && Math.abs(o.x - m.x) < C.monster + C.pick) err.push(`Monster ${i}: ${k} zu nah`);
    for (const x of ends(m.f)) if (Math.abs(x - m.x) < C.monster + 40) err.push(`Monster ${i}: Leiter zu nah`);
  });
  arr(lv, 'wakers').forEach((w, i) => {
    const z = C.monster + 30, seg = segOf(lv, w.f, w.x);
    if (!seg || !inSeg(w.f, w.x - z) || !inSeg(w.f, w.x + z) || segOf(lv, w.f, w.x - z) !== seg) err.push(`Wechsel-Monster ${i}: Platz auf der Plattform`);
    if (!(w.period >= 220)) err.push(`Wechsel-Monster ${i}: Takt`);
    for (const [k, o] of pts) if (o.f === w.f && Math.abs(o.x - w.x) < C.monster + C.pick + 20) err.push(`Wechsel-Monster ${i}: ${k} zu nah`);
    for (const x of ends(w.f)) if (Math.abs(x - w.x) < C.monster + 40) err.push(`Wechsel-Monster ${i}: Leiter oder Rutsche zu nah`);
  });
  if (arr(lv, 'fruits').length < arr(lv, 'monsters').length) err.push('zu wenige Früchte');
  arr(lv, 'nuts').forEach((nt, i) => {
    if (!inSeg(nt.f, nt.x) || !(nt.period >= 110)) err.push(`Nuss ${i}`);
    for (const [k, o] of pts) if (o.f === nt.f && Math.abs(o.x - nt.x) < 100) err.push(`Nuss ${i}: ${k} zu nah`);
    for (const x of ends(nt.f)) if (Math.abs(x - nt.x) < 100) err.push(`Nuss ${i}: Leiter zu nah`);
  });
  if (!lv.tip || !lv.tip.text) err.push('Tipp fehlt');
  return err;
}

// ---------- Löser ----------
// Dijkstra über Zellen (10 Einheiten) × Zustand (Freunde, Frucht, Monster, Hebel). Kokosnüsse fallen in festen Abständen
// und sind deshalb immer passierbar; der Bot im Test prüft das zusätzlich mit echter Steuerung.
// Zustandsgraph für Löser und Sackgassen-Prüfung
function graph(lv, twoWay = false) {
  const cell = 10, top = lv.floors.length - 1, { gap } = layout(lv);
  const M = arr(lv, 'monsters'), FR = arr(lv, 'fruits'), LE = arr(lv, 'levers');
  const LF = arr(lv, 'leaves'), NK = arr(lv, 'necks');
  const rkKey = (rk) => rk.map((r) => (r.st === 0 ? r.x : r.st === 1 ? 'p' + r.p : 'q' + r.q)).join('/');
  const key = (st) => [st.f, st.x, st.carry, st.got, st.taken, st.fed, st.on, st.leaf, st.lt, st.nf, rkKey(st.rk)].join(',');
  function apply(st) {
    st = { ...st };
    lv.friends.forEach((o, i) => { if (!(st.got >> i & 1) && o.f === st.f && Math.abs(o.x - st.x) < C.pick) st.got |= 1 << i; });
    FR.forEach((o, i) => { if (st.carry < 0 && st.leaf < 0 && !(st.taken >> i & 1) && o.f === st.f && Math.abs(o.x - st.x) < C.pick) { st.taken |= 1 << i; st.carry = i; } });
    LE.forEach((o, i) => { if (o.f === st.f && Math.abs(o.x - st.x) < C.pick) st.on |= 1 << i; });
    LF.forEach((o, i) => { if (st.carry < 0 && st.leaf < 0 && !(st.lt >> i & 1) && o.f === st.f && Math.abs(o.x - st.x) < C.pick) { st.lt |= 1 << i; st.leaf = i; } });
    NK.forEach((nk, i) => { if (st.leaf >= 0 && !(st.nf >> i & 1) && nk.f === st.f && neckBody(nk, st.x)) { st.nf |= 1 << i; st.leaf = -1; } });
    return st;
  }
  const start = apply({ f: lv.start.f, x: lv.start.x, carry: -1, got: 0, taken: 0, fed: 0, on: 0, leaf: -1, lt: 0, nf: 0, rk: freshRocks(lv) });
  const visible = (st, i) => !lv.ladders[i].hidden || LE.some((o, k) => o.ladder === i && (st.on >> k & 1));
  const all = (1 << lv.friends.length) - 1;
  const goal = (st) => st.f === top && st.got === all && Math.abs(lv.door.x - st.x) < C.door;
  function next(st) {
    const out = [], nOpen = (i) => st.nf >> i & 1;
    const seg = segAt(lv, st.f, st.x, nOpen, (q) => pitFilled(st.rk, q));
    if (seg) {
      let [lo, hi] = gateClamp(lv, st.f, st.x, st.rk, seg, seg[0] + C.edge, seg[1] - C.edge);
      [lo, hi] = pileClamp(lv, st.f, st.x, lo, hi);
      for (const dir of [-1, 1]) {
        let nx = clamp(st.x + dir * cell, lo, hi);
        if (nx === st.x) continue;
        let ns = { ...st, via: null }, blocked = false;
        M.forEach((m, i) => {
          if (blocked || (ns.fed >> i & 1) || m.f !== st.f) return;
          const a = m.x - C.monster, b = m.x + C.monster;
          if ((st.x <= a && nx > a) || (st.x >= b && nx < b)) { if (ns.carry >= 0) { ns.fed |= 1 << i; ns.carry = -1; } else blocked = true; }
        });
        if (blocked) continue;
        const pr = pushRocks(lv, st.f, st.x, nx, st.rk, nOpen);
        if (pr.nx === st.x) continue;
        ns.x = pr.nx; ns.rk = pr.rk.map(({ back, ...r }) => r);
        if (iceAt(lv, st.f, ns.x)) { // schlittern bis zum Halt, dabei alles einsammeln, woran er vorbeikommt
          const to = skidLim(lv, st.f, ns.x, dir, lo, hi), x0 = st.x;
          ns = apply(ns);
          while (ns.x !== to) ns = apply({ ...ns, x: dir > 0 ? Math.min(ns.x + cell, to) : Math.max(ns.x - cell, to) });
          out.push([Math.abs(cell) / C.walk + Math.abs(to - x0) / C.skid, ns]);
          continue;
        }
        out.push([Math.abs(pr.nx - st.x) / C.walk / (pr.rk !== st.rk ? 0.6 : 1), apply(ns)]);
      }
    }
    lv.ladders.forEach((l, i) => {
      if (!visible(st, i) || Math.abs(l.x - st.x) > C.grab) return;
      if (l.f === st.f) out.push([gap / C.climb + 0.1, apply({ ...st, f: l.f + 1, x: l.x, via: null })]);
      else if (l.f + 1 === st.f) out.push([gap / C.climb + 0.1, apply({ ...st, f: l.f, x: l.x, via: null })]);
    });
    // Rutsche: nur nach unten; Wechsel-Monster sind immer passierbar (der Bot wartet auf das Schlafen)
    arr(lv, 'slides').forEach((sl, i) => {
      if (sl.f + 1 === st.f && Math.abs(sl.x - st.x) <= C.grab) out.push([C.slide / HZ + 0.2, apply({ ...st, f: sl.f, x: slideExit(lv, sl), via: 's' + i })]);
      if (twoWay && sl.f === st.f && Math.abs(slideExit(lv, sl) - st.x) <= C.grab) out.push([1, apply({ ...st, f: sl.f + 1, x: sl.x, via: null })]);
    });
    // Heißluftballon: nur nach oben
    arr(lv, 'balloons').forEach((bl, i) => {
      const T = balloonTimes(lv, bl).T / HZ + 0.3; // (muss man ihn erst rufen, wartet der Bot zusätzlich)
      if (bl.f === st.f && Math.abs(bl.x - st.x) <= C.grab) out.push([T, apply({ ...st, f: bl.f + bl.up, x: bl.to, via: 'a' + i })]);
      if (bl.f + bl.up === st.f && Math.abs(bl.to - st.x) <= C.grab) out.push([T, apply({ ...st, f: bl.f, x: bl.x, via: 'a' + i })]);
    });
    // Springpilz: nur nach oben
    arr(lv, 'shrooms').forEach((sh, i) => {
      if (sh.f === st.f && Math.abs(sh.x - st.x) <= C.grab) out.push([C.bounce / HZ + 0.2, apply({ ...st, f: sh.f + 1, x: sh.to, via: 'j' + i })]);
      if (twoWay && sh.f + 1 === st.f && Math.abs(sh.to - st.x) <= C.grab) out.push([1, apply({ ...st, f: sh.f, x: sh.x, via: null })]);
    });
    // Baumhöhle: hinein und bei der Höhle gleicher Farbe heraus
    arr(lv, 'holes').forEach((h, i) => {
      if (h.f !== st.f || Math.abs(h.x - st.x) > C.grab) return;
      const o = lv.holes[holePartner(lv, i)]; out.push([C.hole / HZ + 0.2, apply({ ...st, f: o.f, x: o.x, via: 'h' + i })]);
    });
    // Aufzug: unten einsteigen und hoch; oben im Schacht aussteigen, wieder runterfahren oder hinüberlaufen, solange er hält
    arr(lv, 'lifts').forEach((li, i) => {
      const t = li.f + li.up, ride = li.period * 0.75 / HZ, L = li.x - C.lgap - C.edge, R = li.x + C.lgap + C.edge;
      if (st.f === li.f && Math.abs(st.x - li.x) <= C.lz) out.push([ride, apply({ ...st, f: t, x: li.x, via: 'l' + i })]);
      if (st.f !== t) return;
      if (st.x === li.x) {
        out.push([ride, apply({ ...st, f: li.f, x: li.x, via: 'l' + i })]);
        for (const x of [L, R]) out.push([0.4, apply({ ...st, x, via: 'L' + i })]);
      } else if (st.x === L || st.x === R) {
        out.push([li.period / 2 / HZ, apply({ ...st, x: st.x === L ? R : L, via: 'L' + i })]);
        out.push([li.period / HZ, apply({ ...st, f: li.f, x: li.x, via: 'l' + i })]);
      }
    });
    // Fahr-Brücke: von einem Lückenrand zum anderen, Kosten = im Schnitt warten + fahren
    arr(lv, 'bridges').forEach((br, i) => {
      if (br.f !== st.f || !seg) return;
      const cost = (br.period / 2 + 60) / HZ;
      if (seg[1] === br.a && st.x >= seg[1] - C.edge - 0.5) out.push([cost, apply({ ...st, x: segOf(lv, br.f, br.b)[0] + C.edge, via: 'b' + i })]);
      if (seg[0] === br.b && st.x <= seg[0] + C.edge + 0.5) out.push([cost, apply({ ...st, x: segOf(lv, br.f, br.a)[1] - C.edge, via: 'b' + i })]);
    });
    return out;
  }
  return { start, key, next, goal };
}

// Dijkstra über Zellen (10 Einheiten) × Zustand (Freunde, Frucht, Monster, Hebel, Steine …). Kokosnüsse fallen in festen Abständen
// und sind deshalb immer passierbar; der Bot im Test prüft das zusätzlich mit echter Steuerung.
export function solve(lv) {
  const { start, key, next, goal } = graph(lv);
  const dist = new Map(), prev = new Map(), heap = [];
  const push = (d, st) => { heap.push([d, st]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  dist.set(key(start), 0); push(0, start);
  while (heap.length) {
    const [d, st] = pop(), k = key(st);
    if (d > dist.get(k)) continue;
    if (goal(st)) {
      const path = []; let c = k, s = st; while (c) { path.unshift(s); const pr = prev.get(c); if (!pr) break; [c, s] = pr; }
      return { ok: true, seconds: d, path };
    }
    for (const [c, ns] of next(st)) {
      const nk = key(ns), nd = d + c;
      if (nd < (dist.get(nk) ?? Infinity)) { dist.set(nk, nd); prev.set(nk, [k, st]); push(nd, ns); }
    }
  }
  return { ok: false };
}

// Sackgassen: Zustände, die man erreichen kann, aus denen es aber nicht mehr zur Tür geht (nur Neustart hilft).
// twoWay: Ballon und Rutsche zählen in beide Richtungen – dann bleiben nur Sackgassen durch falsch geschobene Steine übrig.
export function deadEnds(lv, twoWay = false, limit = 600000) {
  const { start, key, next, goal } = graph(lv, twoWay);
  const seen = new Map([[key(start), 0]]), states = [start], edges = [], goals = [];
  for (let i = 0; i < states.length; i++) {
    if (states.length > limit) return { states: states.length, dead: -1 };
    const st = states[i]; if (goal(st)) { goals.push(i); continue; }
    const e = [];
    for (const [, ns] of next(st)) { const k = key(ns); let j = seen.get(k); if (j === undefined) { j = states.length; seen.set(k, j); states.push(ns); } e.push(j); }
    edges[i] = e;
  }
  const back = states.map(() => []); edges.forEach((e, i) => e && e.forEach((j) => back[j].push(i)));
  const ok = new Uint8Array(states.length), q = [...goals]; goals.forEach((g) => (ok[g] = 1));
  while (q.length) { const j = q.pop(); for (const i of back[j]) if (!ok[i]) { ok[i] = 1; q.push(i); } }
  let dead = 0, example = null; ok.forEach((v, i) => { if (!v) { dead++; example ??= states[i]; } });
  return { states: states.length, dead, example };
}

// Bot: spielt einen Lösungsweg mit echter Joystick-Eingabe durch die Engine. Wartet vor fallenden Kokosnüssen.
export function playPath(lv, path, maxSeconds = 300) {
  const plan = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    if (b.via && b.via[0] === 'l') plan.push({ lift: Number(b.via.slice(1)), f: b.f, x: b.x });
    else if (b.via && b.via[0] === 'L') plan.push({ lstep: Number(b.via.slice(1)), f: b.f, x: b.x });
    else if (b.via && b.via[0] === 'j') plan.push({ jump: Number(b.via.slice(1)), f: b.f, x: b.x });
    else if (b.via && b.via[0] === 'h') plan.push({ hole: Number(b.via.slice(1)), f: b.f, x: b.x });
    else if (b.via && b.via[0] === 'a') plan.push({ balloon: Number(b.via.slice(1)), f: b.f, x: b.x, dir: b.f > a.f ? 1 : -1 });
    else if (b.via && b.via[0] === 's') plan.push({ slide: Number(b.via.slice(1)), f: b.f, x: b.x });
    else if (b.via && b.via[0] === 'b') plan.push({ bridge: Number(b.via.slice(1)), dir: Math.sign(b.x - a.x), f: b.f, x: b.x });
    else if (b.f !== a.f) plan.push({ climb: b.f > a.f ? 1 : -1, f: b.f, x: b.x });
    else { const last = plan[plan.length - 1]; if (last && last.walk && last.f === b.f && Math.sign(b.x - a.x) === last.dir) last.x = b.x; else plan.push({ walk: 1, f: b.f, x: b.x, dir: Math.sign(b.x - a.x) }); }
  }
  const s = newState(lv); let k = 0, guard = 0;
  const nutWait = (dir) => arr(lv, 'nuts').some((n) => {
    if (n.f !== s.f) return false;
    const z = C.nut + 4, nx = s.x + dir * C.walk / HZ * 2;
    if (Math.abs(s.x - n.x) < z || Math.abs(nx - n.x) >= z) return false; // schon drin oder noch weit weg
    const ticks = Math.abs(n.x + dir * z - s.x) / (C.walk * 0.85) * HZ + 4;
    for (let t = 1; t <= ticks; t++) if (nutDanger(n, s.clock + t)) return true;
    return false;
  });
  // Wechsel-Monster: nur losgehen, wenn es die ganze Strecke durch seinen Bereich schläft
  const wakeWait = (dir) => arr(lv, 'wakers').some((w) => {
    if (w.f !== s.f) return false;
    const z = C.monster + 4, nx = s.x + dir * C.walk / HZ * 2;
    if (Math.abs(s.x - w.x) < z || Math.abs(nx - w.x) >= z) return false;
    const ticks = Math.ceil((2 * z + 40) / (C.walk * 0.85) * HZ) + 14;
    for (let t = 1; t <= ticks; t++) if (wakerAwake(w, s.clock + t)) return true;
    return false;
  });
  // Brücke: am Rand warten, bis sie frisch angelegt hat, aufsteigen, mitfahren, am anderen Ende absteigen
  const bridgeStep = (a) => {
    const br = lv.bridges[a.bridge], dir = a.dir, d = bridgeDock(br, s.clock), p = wakerPhase(br, s.clock), m = (br.period - 2 * C.dwell) / 2;
    const nearDock = dir > 0 ? -1 : 1, farDock = -nearDock;
    if (s.ride >= 0) {
      if (d === farDock) return dir;
      return Math.abs(s.off - (C.bw / 2)) > 6 ? Math.sign(C.bw / 2 - s.off) * 0.6 : 0;
    }
    const onNear = dir > 0 ? s.x <= br.a + 0.5 : s.x >= br.b - 0.5;
    if (!onNear) return dir;
    const edge = dir > 0 ? br.a - 20 : br.b + 20, dx = edge - s.x;
    if (Math.abs(dx) > 6 && d !== nearDock) return Math.sign(dx) * 0.9;
    const left = nearDock === -1 ? C.dwell - p : 2 * C.dwell + m - p;
    return d === nearDock && left >= 34 ? dir : (Math.abs(dx) > 6 ? Math.sign(dx) * 0.9 : 0);
  };
  // Aufzug oben: nur loslaufen, wenn er lange genug hält, um die Strecke dx zu schaffen
  const liftOk = (li, dx) => { const { p, m } = liftCycle(li, s.clock); return liftDock(li, s.clock) === 1 && 2 * C.ldwell + m - p >= Math.abs(dx) / C.walk * HZ * 1.3 + 14; };
  const toward = (dx) => Math.sign(dx) * Math.max(0.5, Math.min(1, Math.abs(dx) / 30));
  while (!s.done && s.clock < maxSeconds * HZ) {
    const a = plan[k]; let ix = 0, iy = 0;
    if (s.stun > 0) { step(s, 0, 0); continue; }
    if (s.slide >= 0 || s.fly >= 0 || s.hole >= 0 || s.skid || s.lift >= 0 || s.jump >= 0) { step(s, 0, 0); continue; }
    if (a && a.lift !== undefined) {
      const li = lv.lifts[a.lift], dx = li.x - s.x;
      if (s.f === a.f && Math.abs(s.x - a.x) < 1) { k++; continue; }
      if (Math.abs(dx) > 3 && (s.f === li.f || Math.abs(dx) < C.lgap || liftOk(li, dx))) ix = toward(dx);
      step(s, ix, 0); continue;
    }
    if (a && a.lstep !== undefined) {
      const li = lv.lifts[a.lstep], dx = a.x - s.x;
      if (Math.abs(dx) < 3) { k++; continue; }
      if (Math.abs(s.x - li.x) < C.lgap || liftOk(li, dx)) ix = toward(dx);
      step(s, ix, 0); continue;
    }
    if (!a) { ix = Math.sign(lv.door.x - s.x); if (wakeWait(ix)) ix = 0; }
    else if (a.hole !== undefined) {
      if (s.f === a.f && Math.abs(s.x - a.x) < 0.5) { k++; continue; }
      const dx = lv.holes[a.hole].x - s.x; // in Greifweite reicht (auf Eis kann man nicht genau davor anhalten)
      if (Math.abs(dx) > C.grab - 10) ix = toward(dx); else iy = 1;
    } else if (a.balloon !== undefined) {
      if (s.f === a.f) { k++; continue; }
      const bl = lv.balloons[a.balloon], dx = (a.dir > 0 ? bl.x : bl.to) - s.x;
      if (Math.abs(dx) > C.grab - 10) ix = toward(dx); else iy = a.dir; // ruft ihn und wartet, bis er da ist
    } else if (a.jump !== undefined) {
      if (s.f === a.f) { k++; continue; }
      const dx = lv.shrooms[a.jump].x - s.x;
      if (Math.abs(dx) > C.grab - 10) ix = toward(dx); else iy = 1;
    } else if (a.slide !== undefined) {
      if (s.f === a.f) { k++; continue; }
      const dx = lv.slides[a.slide].x - s.x;
      if (Math.abs(dx) > C.grab - 10) ix = toward(dx); else iy = -1;
    } else if (a.bridge !== undefined) {
      const br = lv.bridges[a.bridge];
      if (s.ride < 0 && s.f === a.f && (a.dir > 0 ? s.x >= Math.max(a.x - 3, br.b + 5) : s.x <= Math.min(a.x + 3, br.a - 5))) { k++; continue; }
      ix = bridgeStep(a);
    } else if (a.walk) {
      if (s.f !== a.f) { // nach Rücksetzer: Plan ab passender Stelle fortsetzen
        break;
      }
      const dx = a.x - s.x;
      if (Math.abs(dx) < 3) { k++; continue; }
      ix = Math.sign(dx) * Math.max(0.5, Math.min(1, Math.abs(dx) / 30));
      if (nutWait(Math.sign(dx)) || wakeWait(Math.sign(dx))) ix = 0;
    } else {
      iy = a.climb;
      if (s.ladder < 0 && s.f === a.f) { k++; continue; }
      const l = s.ladder < 0 && lv.ladders.find((o) => Math.abs(o.x - a.x) < 1 && (a.climb > 0 ? o.f === s.f : o.f + 1 === s.f));
      if (l && Math.abs(l.x - s.x) > C.grab - 6) { ix = toward(l.x - s.x); iy = 0; } // knapp außer Reichweite: näher heran
    }
    step(s, ix, iy);
    if (++guard > maxSeconds * HZ * 2) break;
  }
  return s;
}

// ---------- Spielstand ----------
export function freshSave() { return { v: 1, unlocked: 1, best: {}, mute: false, gifts: {} }; }
export function sanitizeSave(raw, count) {
  const s = freshSave();
  if (!raw || typeof raw !== 'object') return s;
  s.unlocked = Number.isInteger(raw.unlocked) ? clamp(raw.unlocked, 1, count) : 1;
  s.mute = raw.mute === true;
  if (raw.best && typeof raw.best === 'object') for (const [k, b] of Object.entries(raw.best)) {
    const n = Number(k); if (Number.isInteger(n) && n >= 1 && n <= count && b && Number.isInteger(b.t) && b.t > 0 && Number.isInteger(b.r) && b.r >= 0) s.best[n] = { t: b.t, r: b.r };
  }
  if (raw.gifts && typeof raw.gifts === 'object') for (const [k, v] of Object.entries(raw.gifts)) { const n = Number(k); if (v === 1 && Number.isInteger(n) && n >= 1 && n <= count) s.gifts[n] = 1; }
  return s;
}
// Ergebnis eintragen. t in Schritten. Liefert, ob es eine neue Bestzeit ist.
export function recordRun(save, level, t, r, count) {
  const old = save.best[level], better = !old || t < old.t || (t === old.t && r < old.r);
  if (better) save.best[level] = { t, r };
  save.unlocked = Math.max(save.unlocked, Math.min(count, level + 1));
  return better;
}
// Herausforderung: Zeit in Hundertstelsekunden (aus Schritten), Gleichstand → weniger Rücksetzer gewinnen.
export const centis = (ticks) => Math.round(ticks * 100 / HZ);
export function parseChallenge(search, count) {
  const q = new URLSearchParams(search), l = Number(q.get('l')), t = Number(q.get('t')), r = Number(q.get('r') ?? 0);
  if (!Number.isInteger(l) || l < 1 || l > count || !Number.isInteger(t) || t < 100 || t > 360000 || !Number.isInteger(r) || r < 0 || r > 999) return null;
  return { l, t, r };
}
export function beats(myTicks, myResets, ch) {
  const mine = centis(myTicks);
  return mine < ch.t || (mine === ch.t && myResets < ch.r);
}
export const fmt = (cs) => { const s = Math.floor(cs / 100), m = Math.floor(s / 60); return (m ? m + ':' + String(s % 60).padStart(2, '0') : String(s)) + ',' + String(cs % 100).padStart(2, '0') + ' s'; };
