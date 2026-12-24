// Ausgestochen! – Regeln ohne DOM: Teig als Raster, Formen setzen und ausstechen, Reste verkneten, Bestellungen, Tagesteig, Backen, Spielstand.
// Eine Rasterzelle = eine Welteinheit. 0 = Tisch, 1 = heller Teig, 2 = Schokoteig.
import { FORMEN } from './formen.js';
import { BESTELLUNGEN } from './bestellungen.js';

export { FORMEN, BESTELLUNGEN };
export const B = 364, H = 412, MX = B / 2, MY = H / 2;      // Teigfeld
export const DREH = 24;                                       // 24 Drehungen zu je 15 Grad
export const VERLUST = 0.95;                                  // beim Kneten bleibt etwas an den Händen kleben
export const MEHRZAHL = { stern: 'Sterne', herz: 'Herzen', tanne: 'Tannen', mond: 'Monde', glocke: 'Glocken', mann: 'Lebkuchenmänner', faeustling: 'Fäustlinge', rentier: 'Rentiere', flocke: 'Schneeflocken', haus: 'Häuser', geschenk: 'Geschenke', stange: 'Zuckerstangen', stiefel: 'Stiefel', engel: 'Engel', pferd: 'Schaukelpferde', katze: 'Katzen', pilz: 'Pilze', krone: 'Kronen' };
export const KUNDEN = [['hase', 'Hase Hoppel'], ['fuchs', 'Fuchs Fiete'], ['pinguin', 'Pinguin Pino'], ['hoernchen', 'Eichhörnchen Flitz'], ['eule', 'Eule Olli'], ['baer', 'Eisbär Brummi']];

export function zufall(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- Formen als Raster
const lager = new Map();
const ringe = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
// innen = alle Zellen der Form, schnitt = Form samt Blechrand (wird aus dem Teig genommen), probe = Zellen für die schnelle Prüfung, rand = Zellen direkt daneben
export function maske(form, r) {
  const key = form + r; let m = lager.get(key); if (m) return m;
  const e = FORMEN[form].ecken, w = r * Math.PI * 2 / DREH, co = Math.cos(w), si = Math.sin(w), n = e.length / 2, X = [], Y = [];
  for (let i = 0; i < n; i++) { X.push(e[2 * i] * co - e[2 * i + 1] * si); Y.push(e[2 * i] * si + e[2 * i + 1] * co); }
  const R = 64, b = 2 * R + 1, z = new Uint8Array(b * b);
  for (let y = -R; y <= R; y++) {
    const s = []; for (let i = 0, j = n - 1; i < n; j = i++) if ((Y[i] > y) !== (Y[j] > y)) s.push(X[i] + (y - Y[i]) / (Y[j] - Y[i]) * (X[j] - X[i]));
    s.sort((p, q) => p - q); for (let i = 0; i + 1 < s.length; i += 2) for (let x = Math.ceil(s[i]); x <= Math.floor(s[i + 1]); x++) z[(y + R) * b + x + R] = 1;
  }
  const innen = [], kante = [], schnitt = [], rand = [], hat = (x, y) => Math.abs(x) <= R && Math.abs(y) <= R && z[(y + R) * b + x + R] === 1;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    if (hat(x, y)) { innen.push([x, y]); schnitt.push(x, y); if (ringe.some(([a, c]) => !hat(x + a, y + c))) kante.push([x, y]); } else if (ringe.some(([a, c]) => hat(x + a, y + c))) { schnitt.push(x, y); rand.push([x, y]); }
  }
  // Prüfreihenfolge: erst die äußersten Randpunkte, dann der übrige Rand, dann ein grobes Gitter im Inneren
  kante.sort((p, q) => (q[0] * q[0] + q[1] * q[1]) - (p[0] * p[0] + p[1] * p[1]));
  const weit = kante.filter((_, i) => i % 9 === 0), rest = kante.filter((_, i) => i % 9), gitter = innen.filter(([x, y]) => x % 4 === 0 && y % 4 === 0);
  const flach = (l) => Int16Array.from(l.flat());
  const xs = kante.map((p) => p[0]), ys = kante.map((p) => p[1]);
  m = { innen: flach(innen), schnitt: Int16Array.from(schnitt), probe: flach([...weit, ...rest, ...gitter]), rand: flach(rand.filter((_, i) => i % 3 === 0)), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), zellen: innen.length };
  lager.set(key, m); return m;
}

// ---------------------------------------------------------------- Teig
const UMRISS = {
  kreis: () => 1, oval: (w) => 1 / Math.hypot(Math.cos(w) / 0.86, Math.sin(w) / 1.14),
  eckig: (w) => Math.pow(Math.pow(Math.abs(Math.cos(w)) / 0.93, 4.4) + Math.pow(Math.abs(Math.sin(w)) / 1.07, 4.4), -1 / 4.4),
  bohne: (w) => 1 + 0.17 * Math.cos(2 * w + 0.4) - 0.13 * Math.cos(w - 0.6), wolke: (w) => 1 + 0.075 * Math.cos(5 * w + 0.7) + 0.05 * Math.cos(2 * w), tropfen: (w) => 1 + 0.2 * Math.cos(w + Math.PI / 2) * 0.8 + 0.07 * Math.cos(3 * w)
};
// { art, flaeche, seed, loecher, mandeln, schoko (Anteil 0..1), drehung (Umriss im Bogenmaß gedreht) }
export function neuerTeig({ art = 'kreis', flaeche, seed = 1, loecher = 0, mandeln = 0, schoko = 0, drehung = 0 }) {
  const r = zufall(seed), wellen = Array.from({ length: 4 }, (_, i) => [3 + i * 2 + Math.floor(r() * 2), r() * 6.283, 0.007 + r() * 0.012]);
  const f = (w) => { let q = (UMRISS[art] || UMRISS.kreis)(w - drehung); for (const [n, p, a] of wellen) q *= 1 + a * Math.cos(n * w + p); return q; };
  let sum = 0; for (let i = 0; i < 720; i++) { const q = f(i * Math.PI / 360); sum += q * q; }
  // Umriss mittig ins Teigfeld rücken (Bohne und Tropfen sind schief)
  const R = Math.sqrt(flaeche / (sum / 720 * Math.PI)), g = new Uint8Array(B * H), kontur = []; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
  for (let i = 0; i < 360; i++) { const w = i * Math.PI / 180, q = R * f(w), x = Math.cos(w) * q, y = Math.sin(w) * q; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
  const mx = MX - (a0 + a1) / 2, my = MY - (b0 + b1) / 2;
  for (let i = 0; i < 180; i++) { const w = i * Math.PI / 90, q = R * f(w); kontur.push([mx + Math.cos(w) * q, my + Math.sin(w) * q]); }
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { const dx = x - mx, dy = y - my; if (Math.hypot(dx, dy) < R * f(Math.atan2(dy, dx))) g[y * B + x] = 1; }
  const t = { g, art, seed, kontur, mandeln: [], bisse: [], schnitte: [], schoko: null, flaeche: 0, flaeche0: 0 };
  if (schoko > 0) { // Trennlinie so verschieben, dass der Anteil stimmt
    const w = r() * 6.283, nx = Math.cos(w), ny = Math.sin(w); let a = -R * 1.3, b = R * 1.3; const ges = zaehle(g);
    for (let i = 0; i < 14; i++) { const m = (a + b) / 2; let n = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < B; x += 2) if (g[y * B + x] && (x - mx) * nx + (y - my) * ny > m) n += 4; if (n / ges > schoko) a = m; else b = m; }
    const d = (a + b) / 2; t.schoko = { nx, ny, d, mx, my }; for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) if (g[y * B + x] && (x - mx) * nx + (y - my) * ny > d) g[y * B + x] = 2;
  }
  for (let i = 0; i < loecher; i++) { // Naschstelle am Rand: drei Bögen wie von einem Biss
    const w = r() * 6.283, q = R * f(w) * (0.94 + r() * 0.08), x = mx + Math.cos(w) * q, y = my + Math.sin(w) * q, tx = -Math.sin(w), ty = Math.cos(w);
    for (const s of [-1, 0, 1]) { const bx = x + tx * s * 15 - Math.cos(w) * (s ? 0 : 6), by = y + ty * s * 15 - Math.sin(w) * (s ? 0 : 6); t.bisse.push([bx, by, 14]); scheibe(g, bx, by, 14); }
  }
  for (let i = 0; i < mandeln; i++) for (let v = 0; v < 60; v++) { // Mandeln: liegen mit Abstand im Teig und dürfen nicht getroffen werden
    const w = r() * 6.283, q = R * Math.sqrt(r()) * 0.86, x = mx + Math.cos(w) * q, y = my + Math.sin(w) * q; if (!g[Math.round(y) * B + Math.round(x)] || t.mandeln.some((m) => Math.hypot(m[0] - x, m[1] - y) < 58)) continue;
    t.mandeln.push([x, y, r() * 6.283]); scheibe(g, x, y, 8.5); break;
  }
  t.flaeche = t.flaeche0 = zaehle(g); return t;
}
const zaehle = (g) => { let n = 0; for (let i = 0; i < g.length; i++) if (g[i]) n++; return n; };
function scheibe(g, x, y, r) { for (let b = Math.ceil(y - r); b <= y + r; b++) for (let a = Math.ceil(x - r); a <= x + r; a++) if (a >= 0 && a < B && b >= 0 && b < H && Math.hypot(a - x, b - y) <= r) g[b * B + a] = 0; }

// Passt die Form hier ganz auf den Teig? sorte 0 = egal, aber einfarbig. Liefert die Teigsorte oder 0
export function passt(t, form, r, x, y, sorte = 0) {
  const m = maske(form, r), g = t.g; x = Math.round(x); y = Math.round(y);
  if (x + m.x0 < 0 || x + m.x1 >= B || y + m.y0 < 0 || y + m.y1 >= H) return 0;
  const p = m.probe, i0 = y * B + x, v = g[i0 + p[1] * B + p[0]]; if (!v || sorte && v !== sorte) return 0;
  for (let i = 2; i < p.length; i += 2) if (g[i0 + p[i + 1] * B + p[i]] !== v) return 0;
  return v;
}
// Rutscht von selbst an die nächste passende Stelle, wenn nur wenig fehlt
const SPIRALE = (() => { const l = []; for (let y = -18; y <= 18; y++) for (let x = -18; x <= 18; x++) if (Math.hypot(x, y) <= 18) l.push([x, y, Math.hypot(x, y)]); return l.sort((a, b) => a[2] - b[2]); })();
export function einrasten(t, form, r, x, y, sorte = 0, radius = 13) {
  for (const [a, b, d] of SPIRALE) { if (d > radius) break; const v = passt(t, form, r, x + a, y + b, sorte); if (v) return { x: Math.round(x + a), y: Math.round(y + b), r, sorte: v, weit: d }; }
  return null;
}
export function schneide(t, form, r, x, y) {
  const m = maske(form, r).schnitt; x = Math.round(x); y = Math.round(y); t.schnitte.push([form, r, x, y]);
  for (let i = 0; i < m.length; i += 2) { const a = x + m[i], b = y + m[i + 1]; if (a >= 0 && a < B && b >= 0 && b < H && t.g[b * B + a]) { t.g[b * B + a] = 0; t.flaeche--; } }
}
// Die beiden Suchen laufen im Spiel häppchenweise (je Bild ein paar Millisekunden), in Werkzeug und Tests am Stück
export function durch(gen) { let r; do r = gen.next(); while (!r.done); return r.value; }
const hohl = new Set(['mond', 'stange', 'flocke']);          // Schwerpunkt liegt neben oder knapp in der Form: Mitte nicht vorab prüfen
// Gibt es überhaupt noch einen Platz? Erst grob, dann genau
export function* irgendwoGen(t, form, sorte = 0) {
  if (t.flaeche < maske(form, 0).zellen) return null;
  const mitte = !hohl.has(form);
  for (const s of [4, 1]) for (let r = 0; r < DREH; r++) {
    const m = maske(form, r);
    for (let y = -m.y0; y < H - m.y1; y += s) { for (let x = -m.x0; x < B - m.x1; x += s) { if (mitte && !t.g[y * B + x]) continue; const v = passt(t, form, r, x, y, sorte); if (v) return { x, y, r, sorte: v }; } if (s === 1 && y % 24 === 0) yield; }
    yield;
  }
  return null;
}
export const irgendwo = (t, form, sorte) => durch(irgendwoGen(t, form, sorte));
// Bester Platz: schmiegt sich am engsten an Ränder und Löcher (für den Tipp und zum Bau der Bestellungen)
export function* besterPlatzGen(t, form, { sorte = 0, schritt = 3, drehschritt = 2, rnd = null, rausch = 0.12, start = 0 } = {}) {
  let best = null, wert = -1; const mitte = !hohl.has(form);
  for (let r = start; r < DREH; r += drehschritt) {
    const m = maske(form, r), q = m.rand;
    for (let y = -m.y0; y < H - m.y1; y += schritt) for (let x = -m.x0; x < B - m.x1; x += schritt) {
      if (mitte && !t.g[y * B + x]) continue;
      const v = passt(t, form, r, x, y, sorte); if (!v) continue;
      let k = 0; for (let i = 0; i < q.length; i += 2) { const a = x + q[i], b = y + q[i + 1]; if (a < 0 || a >= B || b < 0 || b >= H || t.g[b * B + a] !== v) k++; }
      const w = k / (q.length / 2) + (rnd ? rnd() * rausch : 0); if (w > wert) { wert = w; best = { x, y, r, sorte: v, kontakt: k / (q.length / 2) }; }
    }
    yield;
  }
  return best;
}
export const besterPlatz = (t, form, o) => durch(besterPlatzGen(t, form, o));
// Reste zusammenkneten und neu ausrollen; heller und dunkler Teig bleiben getrennt. dazu = frischer Teig obendrauf [hell, dunkel]
export function kneten(t, seed, dazu = [0, 0]) {
  let hell = 0, dunkel = 0; for (let i = 0; i < t.g.length; i++) if (t.g[i] === 1) hell++; else if (t.g[i] === 2) dunkel++;
  hell = hell * VERLUST + dazu[0]; dunkel = dunkel * VERLUST + dazu[1]; const fl = hell + dunkel, n = neuerTeig({ art: fl > 60000 ? 'eckig' : fl > 30000 ? 'oval' : 'kreis', flaeche: fl, seed, schoko: dunkel > 300 ? dunkel / fl : 0 });
  n.flaeche0 = t.flaeche0; return n;
}

// ---------------------------------------------------------------- Bestellung
export function neueBestellung(nr) {
  const b = BESTELLUNGEN[nr - 1], plaetze = [];
  for (const [form, n, sorte] of b.formen) for (let i = 0; i < n; i++) plaetze.push({ form, sorte: sorte || 0, da: 0 });
  return { modus: 'bestellung', nr, b, kunde: KUNDEN[(nr - 1) % KUNDEN.length], teig: neuerTeig({ ...b.teig }), plaetze, extra: [], runde: 1, fertigRunde: 0, stiche: 0, seed: b.teig.seed };
}
export const offen = (st) => st.plaetze.filter((p) => !p.da).length;
export const auswahl = (st) => st.modus === 'tagesteig' ? st.angebot : [...new Map(st.plaetze.map((p) => [p.form + p.sorte, { form: p.form, sorte: p.sorte }])).values()];
export const EXTRA_MAX = 6;
// Ausstechen. Liefert null, wenn es nicht passt, sonst { art, platz, sorte }
export function stich(st, form, r, x, y, sorte = 0) {
  const v = passt(st.teig, form, r, x, y, sorte); if (!v) return null;
  if (st.modus === 'tagesteig') return tagesStich(st, form, r, x, y, v);
  const platz = st.plaetze.findIndex((p) => !p.da && p.form === form && (!p.sorte || p.sorte === v));
  if (platz < 0 && st.extra.length >= EXTRA_MAX) return null;
  schneide(st.teig, form, r, x, y); st.stiche++;
  if (platz >= 0) { st.plaetze[platz].da = v; if (!offen(st) && !st.fertigRunde) st.fertigRunde = st.runde; return { art: 'bestellt', platz, sorte: v, fertig: !offen(st) }; }
  st.extra.push({ form, sorte: v }); return { art: 'extra', platz: st.extra.length - 1, sorte: v, fertig: !offen(st) };
}
export function gestohlen(st, zufallswert) { const da = st.plaetze.map((p, i) => p.da ? i : -1).filter((i) => i >= 0); if (!da.length) return -1; const i = da[Math.floor(zufallswert * da.length)]; st.plaetze[i].da = 0; return i; }
// Kneten. Reicht der Rest für keine fehlende Form mehr, kommt frischer Teig dazu, damit jede Bestellung zu schaffen ist
export function neuKneten(st) {
  const alt = st.teig, seed = st.seed + 101 * ++st.runde; st.teig = kneten(alt, seed); st.zugabe = false;
  for (let i = 1; i <= 12 && offen(st) && !nochMoeglich(st); i++) { const p = st.plaetze.find((q) => !q.da); st.teig = kneten(alt, seed, p.sorte === 2 ? [0, 5000 * i] : [5000 * i, 0]); st.zugabe = true; }
}
// Welche der noch fehlenden Formen passt noch? (null = nichts, dann hilft nur Kneten)
export function* nochMoeglichGen(st) {
  const l = st.modus === 'tagesteig' ? st.angebot : [...new Map(st.plaetze.filter((p) => !p.da).map((p) => [p.form + p.sorte, p])).values()];
  for (const p of l) { const w = yield* irgendwoGen(st.teig, p.form, p.sorte); if (w) return { form: p.form, ...w }; }
  return null;
}
export const nochMoeglich = (st) => durch(nochMoeglichGen(st));
export function* tippGen(st, form, sorte) { return (yield* besterPlatzGen(st.teig, form, { sorte, schritt: 2, drehschritt: 1 })) || (yield* irgendwoGen(st.teig, form, sorte)); }

// ---------------------------------------------------------------- Tagesteig: jeden Tag eine Form und ein Teig. Wie viele passen drauf?
export const tagesSeed = (d = new Date()) => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); return Number(p.replaceAll('-', '')); };
export function tagesForm(seed) { // alle 18 Formen kommen gemischt dran, bevor sich eine wiederholt; auch über die Runden hinweg nie zweimal hintereinander
  const tag = Math.round(Date.UTC(Math.floor(seed / 10000), Math.floor(seed / 100) % 100 - 1, seed % 100) / 864e5), n = Object.keys(FORMEN).length, runde = Math.floor(tag / n);
  const misch = (k) => { const l = Object.keys(FORMEN), r = zufall(k * 7919 + 5); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const l = misch(runde); if (l[0] === misch(runde - 1)[n - 1]) [l[0], l[1]] = [l[1], l[0]]; return l[tag % n];
}
export function neuerTagesteig(seed) {
  const r = zufall(seed), form = tagesForm(seed), art = ['kreis', 'oval', 'eckig', 'bohne', 'wolke', 'tropfen'][Math.floor(r() * 6)], q = r(), o = { art, flaeche: Math.min(104000, Math.max(86000, FORMEN[form].flaeche * 21)), seed: seed % 99991, loecher: q > 0.4 && q < 0.72 ? 2 : 0, mandeln: q >= 0.72 ? 2 : 0, drehung: art === 'bohne' ? Math.PI / 2 : 0 };
  let teig = neuerTeig(o); const weite = (i) => { const l = teig.kontur.map((p) => p[i]); return Math.max(...l) - Math.min(...l); }, k = Math.min(1, (B - 6) / weite(0), (H - 6) / weite(1)); if (k < 1) teig = neuerTeig({ ...o, flaeche: Math.floor(o.flaeche * k * k) });   // ragt er über das Feld, wird er kleiner
  return { modus: 'tagesteig', seed, form, teig, angebot: [{ form, sorte: 0 }], fertig: [], runde: 1, stiche: 0, genutzt: 0 };
}
function tagesStich(st, form, r, x, y, v) { schneide(st.teig, form, r, x, y); st.stiche++; st.fertig.push(form); st.genutzt += maske(form, 0).zellen; return { art: 'tag', platz: 0, sorte: v, fertig: false }; }
// Der Wichtel legt zum Vergleich denselben Teig: ordentlich, aber zu schlagen
export function* wichtelGen(seed) {
  const { teig: t, form } = neuerTagesteig(seed), r = zufall(seed + 1); let n = 0;
  while (n < 60) { const p = (yield* besterPlatzGen(t, form, { schritt: 5, drehschritt: 3, start: n % 3, rnd: r, rausch: 0.6 })) || (yield* irgendwoGen(t, form)); if (!p) return n; schneide(t, form, p.r, p.x, p.y); n++; }
  return n;
}
export const ausbeute = (st) => Math.round(100 * (st.modus === 'tagesteig' ? st.genutzt : st.plaetze.concat(st.extra.map((e) => ({ ...e, da: 1 }))).reduce((a, p) => a + (p.da ? maske(p.form, 0).zellen : 0), 0)) / st.teig.flaeche0);

// ---------------------------------------------------------------- Backen: 0 roh … 1 goldgelb … 2 dunkel
export function ofen(nr) { const s = Math.min(1, (nr - 1) / 23); return { gold: 3.4 - 0.5 * s, fenster: 1.7 - 0.75 * s, dunkel: 6.6 - 0.9 * s }; }
export function braeune(o, t) { return t < o.gold ? t / o.gold : 1 + Math.min(1, Math.max(0, t - o.gold - o.fenster) / (o.dunkel - o.gold - o.fenster)); }
export function backErgebnis(o, t) { return t < o.gold - 0.12 ? 'blass' : t <= o.gold + o.fenster + 0.12 ? 'gold' : 'dunkel'; }
export const sterneFuer = (st, back) => [!offen(st), back === 'gold', !offen(st) && st.fertigRunde === 1];   // geliefert, goldgelb, alles aus einem Teig

// ---------------------------------------------------------------- Verzierung: wird mit der Zahl gebackener Plätzchen freigeschaltet
export const DEKO = [['guss-weiss', 'Weißer Guss', 0], ['streu-bunt', 'Bunte Streusel', 0], ['guss-rosa', 'Rosa Guss', 8], ['linse', 'Schokolinse', 18], ['guss-gruen', 'Grüner Guss', 30], ['kirsche', 'Kirsche', 45], ['streu-perlen', 'Zuckerperlen', 62], ['mandel', 'Mandel', 80], ['streu-schoko', 'Schokostreusel', 100]];
export const RANG = [[0, 'Teignascher'], [15, 'Krümel-Lehrling'], [40, 'Keksgeselle'], [80, 'Backstubenheld'], [140, 'Plätzchenmeister'], [220, 'Weihnachtsbäcker-Legende']];
export const rang = (n) => RANG.filter(([a]) => n >= a).pop()[1];

export function ladeStand(text) {
  let d = null; try { d = JSON.parse(text); } catch { d = null; }
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const zahl = (v, m = 1e7) => { const n = Math.floor(Number(v)); return n > 0 ? Math.min(m, n) : 0; }, sterne = {};
  if (d.sterne && typeof d.sterne === 'object') for (let i = 1; i <= BESTELLUNGEN.length; i++) { const v = Math.floor(Number(d.sterne[i])); if (v >= 1 && v <= 7) sterne[i] = v | 1; }   // Bitfeld: 1 geliefert, 2 goldgelb, 4 aus einem Teig
  const tage = {}; if (d.tage && typeof d.tage === 'object') for (const [k, v] of Object.entries(d.tage)) if (/^20\d{6}$/.test(k) && zahl(v, 99)) tage[k] = zahl(v, 99);
  for (const k of Object.keys(tage).sort().slice(0, -30)) delete tage[k];
  return { sterne, gebacken: zahl(d.gebacken), spiele: zahl(d.spiele), tage, siege: zahl(d.siege, 9999), siegTag: zahl(d.siegTag, 1e8), musik: d.musik !== false, klang: d.klang !== false, gesehen: Array.isArray(d.gesehen) ? d.gesehen.filter((x) => typeof x === 'string').slice(0, 40) : [] };
}
export const sternZahl = (v) => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1);
export function freigeschaltet(save) { let n = 1; while (n < BESTELLUNGEN.length && save.sterne[n]) n++; return n; }
