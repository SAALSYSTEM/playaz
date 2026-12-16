// Neonschwarm – Prüf-Pilot für Tests und Abstimmung: zielt unter Gegner und weicht Kugeln aus.
// node tools/neonschwarm-bot.mjs            → spielt alle 30 Level einmal (mit und ohne Unverwundbarkeit) und zeigt Zeiten
import * as E from '../public/spiele/neonschwarm/engine.js';

export function botEingabe(st, schwach = 0) {
  const p = st.p;
  // Ziel: der niedrigste Gegner bzw. der Boss
  let zielX = E.W / 2;
  let tief = -1e9;
  for (const g of st.gegner) { if (g.zustand === 'warten' || g.y < 0) continue; if (g.y > tief) { tief = g.y; zielX = g.x; } }
  if (st.boss && st.boss.rein <= 0) zielX = st.boss.x;
  if (st.drops.length) zielX = st.drops[0].x;
  let bestX = p.x, bestY = p.y, bestW = 1e18;
  const ys = [E.H - 60, E.H - 110, E.H - 40];
  for (let x = 20; x <= E.W - 20; x += 10) {
    for (const y of ys) {
      let gefahr = 0;
      for (const k of st.kugeln) {
        for (let t = 0; t <= 0.5; t += 0.1) {
          const kx = k.x + k.vx * t, ky = k.y + k.vy * t;
          const px = p.x + (x - p.x) * Math.min(1, t * 6), py = p.y + (y - p.y) * Math.min(1, t * 6);
          const d2 = (kx - px) ** 2 + (ky - py) ** 2;
          if (d2 < 32 * 32) gefahr += (1 - t) * 1000 / (1 + d2 / 60);
        }
      }
      for (const m of st.minen) {
        for (let t = 0; t <= 0.6; t += 0.1) {
          const d2 = (m.x - x) ** 2 + (m.y + m.vy * t - y) ** 2;
          if (d2 < 30 * 30) gefahr += 800 / (1 + d2 / 60);
        }
      }
      for (const g of st.gegner) {
        if (g.laser && g.laser.t > 0.5 && Math.abs(x - g.x) < 28) gefahr += 4000;
        if (g.zustand === 'blink' && (g.zx - x) ** 2 + (g.zy - y) ** 2 < 60 * 60) gefahr += 300;
      }
      for (const g of st.gegner) {
        if (g.zustand !== 'sturz') continue;
        for (let t = 0; t <= 0.6; t += 0.1) {
          const gx = g.x + (g.vx || 0) * t, gy = g.y + 180 * t;
          const d2 = (gx - x) ** 2 + (gy - y) ** 2;
          if (d2 < 48 * 48) gefahr += 600 / (1 + d2 / 100);
        }
      }
      if (st.boss && st.boss.rein <= 0 && Math.abs(x - st.boss.x) < st.boss.w * 0.5 && y < st.boss.y + st.boss.h * 0.6) gefahr += 5000;
      const w = gefahr * (1 - schwach) + Math.abs(x - zielX) * 0.6 + Math.abs(x - p.x) * 0.15 + Math.abs(y - (E.H - 60)) * 0.2;
      if (w < bestW) { bestW = w; bestX = x; bestY = y; }
    }
  }
  return { x: bestX, y: bestY, nova: st.nova >= 1 && (st.kugeln.length > 12 || (st.boss && st.boss.rein <= 0)) };
}

// Spielt ein Level oder Endlos bis zum Ende; wählt immer das erste Upgrade (oder ein bestimmtes).
export function spiele(opts, { maxSek = 600, wahl = () => 0, schwach = 0 } = {}) {
  const st = E.neu(opts);
  while (st.t < maxSek) {
    if (st.phase === 'wahl') { E.waehle(st, wahl(st)); continue; }
    if (st.phase !== 'kampf') break;
    E.step(st, botEingabe(st, schwach));
    st.ev.length = 0;
    if (opts.modus === 'endlos' && opts.bisWelle && st.welleNr >= opts.bisWelle) break;
  }
  return st;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (let n = 1; n <= E.LEVELS; n++) {
    const g = spiele({ lvl: n, seed: n, gott: true });
    const b = spiele({ lvl: n, seed: n });
    console.log(String(n).padStart(2), 'gott', g.phase, g.t.toFixed(0) + 's', '| bot', b.phase, b.t.toFixed(0) + 's', 'treffer', b.treffer, 'score', b.score, 'wellen', b.welleNr + '/' + b.wellenGesamt);
  }
  const e = spiele({ modus: 'endlos', seed: 3 }, { maxSek: 1500 });
  console.log('endlos bot: welle', e.welleNr, 'score', e.score, e.t.toFixed(0) + 's');
}
