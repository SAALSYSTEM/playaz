// Testspieler für die Schneeballschlacht: drei Könnensstufen mit Reaktionszeit, Zielfehler und Pausen fürs Freiwischen.
import * as E from '../public/spiele/schneeballschlacht/engine.js';
export const SPIELER = {                                            // etwa 6 Jahre, 8 bis 9 Jahre, geübt
  klein: { reakt: 0.65, duckt: 0.62, rutscht: 0.28, ziel: 0.5, zielzeit: 1.0, blind: 2.2, pause: 0.8, vorrat: 2, hoch: 0.04, ding: 0.25 },
  mittel: { reakt: 0.52, duckt: 0.74, rutscht: 0.45, ziel: 0.4, zielzeit: 0.75, blind: 1.8, pause: 0.6, vorrat: 3, hoch: 0.08, ding: 0.45 },
  geuebt: { reakt: 0.4, duckt: 0.85, rutscht: 0.68, ziel: 0.27, zielzeit: 0.5, blind: 1.3, pause: 0.36, vorrat: 4, hoch: 0.15, ding: 0.7 }
};
// Steht der Schneemann in der Bahn, wirft ein geübter Spieler im Bogen, ein kleiner merkt es nur manchmal
function bogen(D, ziel, klug, r) { if (!D.mann || !D.mann.da) return 0; const m = (D.ich.x + 0.12 + ziel) / 2 - D.mann.x; return Math.abs(m) < 0.42 && r() < klug ? (m < 0 ? -1 : 1) * 0.65 : 0; }
export function spieler(D, art, seed) {
  const s = SPIELER[art], r = E.wuerfel(seed ^ 0x5bd1e995), n = () => (r() + r() + r() - 1.5) * 1.15 * 1.73 / 1.5;
  const gesehen = new Map(); let blind = 0, sperre = 0.5, sammeln = false, oben = new Map(), weg = null, dingWill = null;
  return () => {
    for (const e of D.ev) if (e.e === 'treffer' && e.seite === 'hier') { blind = s.blind; }
    D.ev.length = 0; const i = D.ich; if (i.gefroren > 0) { E.reibe(D, E.DT * (art === 'klein' ? 0.4 : 1)); return; }
    if (blind > 0) { blind -= E.DT; if (blind > 0) { if (art === 'klein') E.halte(D, false); return; } }
    let gefahr = false; weg = null;
    const merke = (k, p) => { let g = gesehen.get(k); if (!g) { g = { t: D.t, ja: r() < p }; gesehen.set(k, g); } return D.t - g.t >= s.reakt && g.ja; };
    for (const b of D.baelle) if (b.von === 'drueben') {
      if (b.art === 'hoch' || b.art === 'riesen') { if (Math.abs(b.x1 - i.x) < 0.95 && merke(b, s.rutscht)) weg = b; } else if (Math.abs(b.x1 - i.x) < 0.6 && merke(b, s.duckt)) gefahr = true;
    }
    for (const g of D.drueben.leute) { const h = g.pose === 'holt' && E.lebt(g); if (!h) gesehen.delete(g); else if (merke(g, s.duckt * (g.riese ? 0.3 : 0.8))) gefahr = true; if (g.h > 0.6 && g.benommen <= 0 && E.lebt(g)) { if (!oben.has(g)) oben.set(g, D.t); } else if (g.h < 0.3) oben.delete(g); }
    if (weg) { E.halte(D, true); const l = i.x - 1.05, m = i.x + 1.05, zu = weg.x1 >= i.x ? (weg.x1 - 1.05 >= -E.RANDX ? weg.x1 - 1.05 : m) : (weg.x1 + 1.05 <= E.RANDX ? weg.x1 + 1.05 : l); E.rutsche(D, zu); return; }
    if (!i.vorrat && !i.naechster) sammeln = true; if (i.vorrat >= s.vorrat) sammeln = false;
    if (gefahr || sammeln) {
      E.halte(D, true); if (!D.hier.mauer[E.spalte(i.x)] && art !== 'klein') { const heil = [0, 1, 2, 3, 4].filter((c) => D.hier.mauer[c]).sort((a, b) => Math.abs(E.mitte(a) - i.x) - Math.abs(E.mitte(b) - i.x))[0]; if (heil !== undefined) E.rutsche(D, E.mitte(heil)); }
      return;
    }
    E.halte(D, false); if ((sperre -= E.DT) > 0) return;
    if (D.ding && !dingWill) dingWill = { id: D.ding.id, ja: r() < s.ding, t: D.t }; if (!D.ding) dingWill = null;
    if (dingWill?.ja && D.t - dingWill.t > s.zielzeit * 2) { sperre = s.pause; dingWill.t = D.t; const treff = r() > s.ziel; E.wirf(D, { ziel: 0, ding: treff, tempo: 0.5 }); return; }
    const da = [...oben].filter(([g, t]) => D.t - t >= s.zielzeit && g.schutz <= 0).sort((a, b) => a[1] - b[1])[0];
    if (da) { sperre = s.pause; const ziel = da[0].x + n() * s.ziel; E.wirf(D, { ziel, tempo: 0.5, drall: bogen(D, ziel, s.hoch * 5 + 0.2, r) }); } else if (r() < s.hoch * E.DT * 4) { const g = D.drueben.leute.find(E.lebt); if (g) { sperre = s.pause * 2; E.wirf(D, { ziel: g.x + n() * s.ziel, hoch: true }); } }
  };
}
export function duell(art, opt, seed, max = 240) {
  const D = E.neuesDuell({ ...opt, seed }), s = spieler(D, art, seed); while (D.phase !== 'ende' && D.t < max) { s(); E.takt(D); } return D;
}
