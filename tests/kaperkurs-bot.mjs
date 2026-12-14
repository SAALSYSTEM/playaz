// Kaperkurs – Test-Bot (kein Test für sich): spielt wie ein Mensch mit Zielfehler, lernt aus dem letzten Schuss,
// wehrt Gegnerkugeln mit Reaktionszeit ab. Rein deterministisch (eigener Zufall), damit Tests immer gleich laufen.
export function zufall(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

export const SPIELER = {
  anfaenger: { sigma: 110, rt: 0.45, rtsd: 0.25, lapse: 0.35, feuer: 0.03, vorhalt: false, lern: 0.5 },
  normal: { sigma: 75, rt: 0.35, rtsd: 0.15, lapse: 0.18, feuer: 0.06, vorhalt: false, lern: 0.65 },
  gut: { sigma: 38, rt: 0.28, rtsd: 0.1, lapse: 0.08, feuer: 0.12, vorhalt: true, lern: 0.8 },
  profi: { sigma: 24, rt: 0.24, rtsd: 0.08, lapse: 0.04, feuer: 0.3, vorhalt: true, voraus: true, lern: 0.9 }
};
const WAHL = ['zimmer', 'kugel', 'lader', 'kart', 'brand', 'kette', 'doppel', 'rohr', 'brief'];

// x eines Schusses, wenn er im Fallen die Deckshöhe erreicht (genau wie die Engine rechnet, ohne Schiffe)
function lande(E, st, vx, vy) {
  let x = E.MUENDUNG.x, y = E.MUENDUNG.y;
  for (let i = 0; i < 400; i++) { vx += st.wind * E.DT; vy -= E.G * E.DT; x += vx * E.DT; y += vy * E.DT; if (y <= 80 && vy < 0) return { x, t: i }; }
  return { x, t: 400 };
}

// Spielt eine Fahrt. opt: { tag, seed, art, wahl (Reihenfolge), ohneAbwehr, festerSchuss: [vx, vy], streuung (Anteil), cap (Takte) }
export function fahrt(E, opt = {}) {
  const p = { ...SPIELER[opt.art || 'gut'] };
  const r = zufall((opt.seed | 0) * 31 + 7), st = E.neu(opt.seed | 0, !!opt.tag);
  const wahl = opt.wahl || WAHL, plan = new Map(), cap = opt.cap || 60 * 60 * 20;
  let korr = 0, duell = 0, px = st.g.x, gesehen = null;
  while (!st.over && st.t < cap) {
    if (st.duell !== duell) { duell = st.duell; korr = p.sigma ? gauss(r) * 80 : 0; }
    if (st.phase === 'beute') {
      let i = 0;
      for (const w of wahl) { const k = st.wahl.indexOf(w); if (k >= 0 && (w !== 'zimmer' || st.hp < st.hpMax * 0.7)) { i = k; break; } }
      E.waehle(st, i); continue;
    }
    if (st.phase === 'kampf') {
      if (!opt.ohneAbwehr) for (const k of st.kugeln) {
        if (k.von !== -1 || k.alter <= 0) continue;
        if (!plan.has(k)) plan.set(k, { wann: k.alter + Math.round((p.rt + p.rtsd * Math.abs(gauss(r))) * 60), aus: r() < p.lapse, fehler: 30 * Math.abs(gauss(r)) });
        const pl = plan.get(k);
        if (!pl.aus && k.alter >= pl.wann && E.kannAbwehren(st)) { const a = r() * 6.283; E.abwehr(st, k.x + Math.cos(a) * pl.fehler, k.y + Math.sin(a) * pl.fehler); pl.aus = true; }
      }
      if (E.kannSchiessen(st) && r() < p.feuer) {
        if (opt.festerSchuss) { const f = 1 + (opt.streuung || 0) * gauss(r), w = (opt.streuung || 0) * 0.7 * gauss(r); E.schuss(st, opt.festerSchuss[0] * f - opt.festerSchuss[1] * w, opt.festerSchuss[1] * f + opt.festerSchuss[0] * w); }
        else {
          const g = st.g, w = 0.62 + 0.2 * r(), ux = Math.cos(w), uy = Math.sin(w), fehler = gauss(r) * p.sigma * (1 + Math.abs(st.wind) / 120);
          let lo = E.VMIN, hi = E.VMAX;
          for (let it = 0; it < 30; it++) {
            const m = (lo + hi) / 2, l = lande(E, st, ux * m, uy * m), ziel = (p.voraus ? E.gegnerXNach(st, l.t) : g.x + (p.vorhalt ? (g.x - px) * l.t : 0)) + korr + fehler;
            if (l.x < ziel) lo = m; else hi = m;
          }
          E.schuss(st, ux * lo, uy * lo);
        }
      }
      px = st.g.x;
    }
    st.ev.length = 0;
    E.schritt(st);
    // Aus dem letzten Schuss lernen: wo kreuzte er die Deckshöhe? (Durch den Geist zählt nicht.)
    if (st.letzte && st.letzte !== gesehen) {
      gesehen = st.letzte;
      if (st.letzte.treffer) korr *= 0.5;
      else if (!E.geistZustand(st).durch) {
        const sp = st.letzte.spur; let x = st.letzte.x;
        for (let i = 3; i < sp.length; i += 2) if (sp[i] < 80 && sp[i - 2] >= 80) { x = sp[i - 1]; break; }
        korr -= (x - st.g.x) * p.lern;
      }
    }
  }
  return st;
}
