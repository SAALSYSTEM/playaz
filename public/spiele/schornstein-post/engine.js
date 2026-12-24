// Schornstein-Post – Spielregeln ohne DOM. Der Schlitten fliegt nach rechts, Geschenke fallen in Schornsteine.
// Welt: 800 Einheiten hoch, x nach rechts, y nach unten, Hausunterkante bei BODEN. Feste Takte von 1/60 s, Zufall nur aus dem Startwert.
import { MASSE } from './masse.js';

export const H = 800, BODEN = 668, DT = 1 / 60, G = 620;
export const TYPEN = ['rot', 'blau', 'gruen'];
export const LEVELS = 24;
export const SACK = 4;                 // so viele Geschenke liegen bereit; jeder Treffer legt eins nach, sonst packen die Wichtel langsam nach
const NACHPACKEN = 1.25, PAUSE = 0.22; // Sekunden je Geschenk, Mindestabstand zweier Würfe
export const KERZEN = 5;               // Endlos-Nacht: so viele Häuser dürfen leer ausgehen
export const ZEILEN = [11, 25, 36, 49]; // Treffer in Folge, nach denen eine Zeile von „Jingle Bells“ fertig ist (dann gibt es Zauberzeit)

export const WELTEN = [
  { id: 'dorf', name: 'Winterdorf', haeuser: ['dorf-1', 'dorf-2', 'dorf-3'], hoch: null },
  { id: 'markt', name: 'Weihnachtsmarkt', haeuser: ['markt-1', 'markt-2', 'markt-3'], hoch: null },
  { id: 'stadt', name: 'Großstadt', haeuser: ['stadt-1', 'stadt-3'], hoch: 'stadt-2' },
  { id: 'nordpol', name: 'Nordpol', haeuser: ['nordpol-1', 'nordpol-2', 'nordpol-3'], hoch: null }
];

// n = Häuser, v = Flugtempo, takt = Mindestzeit zwischen zwei Schornsteinen (s), typen = Geschenkarten,
// katze/rauch/hoch = Anteil der Häuser, wind/elster/ballon/mann/glocke = Anzahl, feld = freie Strecken mit fahrenden Zielen, haken = Finale am Baum
const L = (welt, n, v, takt, typen, rest = {}) => ({ welt, n, v, takt, typen, katze: 0, rauch: 0, hoch: 0, wind: 0, elster: 0, ballon: 0, mann: 0, glocke: 0, feld: [], haken: 0, ...rest });
export const LEVEL = [
  L(0, 9, 92, 2.2, 1, { ohneSterne: true, neu: 'wurf' }),
  L(0, 11, 97, 2.1, 1, { neu: 'lenken' }),
  L(0, 13, 100, 2.1, 2, { neu: 'farben' }),
  L(0, 14, 104, 2.0, 2, { katze: 0.36, fair: 0.85, neu: 'katze' }),
  L(0, 15, 107, 1.95, 2, { rauch: 0.38, fair: 0.85, neu: 'rauch' }),
  L(0, 11, 108, 1.9, 2, { katze: 0.25, rauch: 0.2, fair: 0.8, haken: 10, neu: 'baum' }),
  L(1, 17, 112, 1.85, 2, { feld: ['lok'], glocke: 1, neu: 'lok' }),
  L(1, 18, 113, 1.85, 3, { neu: 'gruen' }),
  L(1, 19, 116, 1.8, 3, { wind: 2, neu: 'wind' }),
  L(1, 21, 120, 1.7, 3, { katze: 0.3, rauch: 0.25, fair: 0.72, glocke: 1 }),
  L(1, 21, 122, 1.65, 3, { elster: 2, feld: ['lok'], neu: 'elster' }),
  L(1, 13, 122, 1.65, 3, { katze: 0.2, fair: 0.7, elster: 1, haken: 12 }),
  L(2, 21, 124, 1.65, 2, { hoch: 0.3, neu: 'hoch' }),
  L(2, 23, 126, 1.6, 3, { hoch: 0.15, ballon: 3, neu: 'ballon' }),
  L(2, 23, 130, 1.55, 3, { hoch: 0.25, elster: 2, feld: ['lok'], glocke: 1 }),
  L(2, 26, 132, 1.5, 3, { hoch: 0.15, wind: 3, ballon: 2 }),
  L(2, 27, 136, 1.45, 3, { hoch: 0.3, katze: 0.25, rauch: 0.25, fair: 0.66, glocke: 1 }),
  L(2, 16, 136, 1.45, 3, { hoch: 0.2, ballon: 2, haken: 12, windBaum: true }),
  L(3, 26, 136, 1.45, 3, { mann: 4, neu: 'mann' }),
  L(3, 26, 140, 1.4, 3, { mann: 2, feld: ['wichtel', 'wichtel'], glocke: 1, neu: 'wichtel' }),
  L(3, 29, 144, 1.35, 3, { elster: 2, ballon: 3, rauch: 0.28, fair: 0.62 }),
  L(3, 31, 147, 1.3, 3, { wind: 3, katze: 0.28, fair: 0.6, mann: 3, glocke: 1 }),
  L(3, 33, 150, 1.25, 3, { katze: 0.18, rauch: 0.16, fair: 0.6, elster: 2, ballon: 2, mann: 2, wind: 2, feld: ['lok', 'wichtel'], glocke: 1 }),
  L(3, 20, 148, 1.3, 3, { katze: 0.18, rauch: 0.14, fair: 0.6, mann: 2, elster: 1, glocke: 1, haken: 16, windBaum: true })
];

// Hinter jedem Türchen steckt ein Bild (Name des Sprites) und ein Text
export const TUERCHEN = [
  ['g-rot', 'ein rotes Geschenk'], ['zimt', 'ein Zimtstern'], ['g-blau', 'eine blaue Dose'], ['katze', 'die Dachkatze'], ['hase', 'Hase Hoppel'], ['tier-rentier', 'das Rentier'],
  ['lok', 'die Weihnachtslok'], ['g-gruen', 'ein grüner Riesenbonbon'], ['wolke', 'die Pustewolke'], ['fuchs', 'Fuchs Fiete'], ['elster-a', 'die diebische Elster'], ['glocke', 'die Zauberglocke'],
  ['eule', 'Eule Olli'], ['ballon', 'der Heißluftballon'], ['hoernchen', 'Eichhörnchen Flitz'], ['tier-einhorn', 'das Einhorn'], ['katze-froh', 'die beschenkte Katze'], ['g-gold', 'das Goldgeschenk'],
  ['mann', 'der Schneeballwerfer'], ['wichtel', 'der Ski-Wichtel'], ['pinguin', 'Pinguin Pino'], ['tier-dino', 'der Weihnachts-Dino'], ['baer', 'Eisbär Brummi'], ['baum', 'der große Weihnachtsbaum']
];

// Stall: Zugtiere und Glitzerspuren für gesammelte Zimtsterne
export const STALL = {
  tier: [['rentier', 'Rentier', 0], ['einhorn', 'Einhorn', 120], ['dino', 'Dino', 320]],
  spur: [['gold', 'Goldstaub', 0], ['flocken', 'Schneeflocken', 60], ['regenbogen', 'Regenbogen', 180], ['herzen', 'Herzen', 240]]
};

export function zufall(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const klemme = (v, a, b) => v < a ? a : v > b ? b : v;
const glatt = (t) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- Aufbau
let nr = 0;
function haus(st, id, x, spiegel, wunsch) {
  const m = MASSE[id];
  return { nr: nr++, art: 'haus', id, x, vx: 0, w: m.w, h: m.h, spiegel, sx: spiegel ? m.w - m.sx : m.sx, sy: m.sy, sr: m.sr, wunsch, bedient: false, vorbei: false, licht: 0, katze: null, rauch: null };
}
export const oeffnung = (z) => ({ x: z.x + z.sx, y: BODEN - z.sy });
// Dachhöhe (y) an einer Weltposition; außerhalb des Hauses null
export function dach(z, x) {
  const p = MASSE[z.id].profil; let u = (x - z.x) / z.w;
  if (u < 0 || u > 1) return null;
  if (z.spiegel) u = 1 - u;
  const i = u * (p.length - 1), a = Math.floor(i), f = i - a;
  return BODEN - (p[a] * (1 - f) + p[Math.min(p.length - 1, a + 1)] * f);
}

function wunschNeu(st, typen) {
  let w = Math.floor(st.rnd() * typen);
  if (typen > 1 && st.letzte.length === 2 && st.letzte[0] === w && st.letzte[1] === w) w = (w + 1 + Math.floor(st.rnd() * (typen - 1))) % typen;
  st.letzte.push(w); if (st.letzte.length > 2) st.letzte.shift();
  return w;
}

// Takte von Katze und Rauch in Sekunden
const KATZE = { seite: 1.35, hopp: 0.34, oben: 0.85, halb: 2.88, drauf: 1.69 };
const RAUCH = { T: 3.3, stoss: 1.35, vorher: 0.45 };
const nachher = (T, wann, phase) => { const t = (phase - wann) % T; return t < 0 ? t + T : t; };   // Startwert, damit zur Zeit „wann“ gerade „phase“ ist

// Ein weiteres Haus rechts anbauen. c = Level-Einstellungen (Endlos: laufend angepasst)
function hausAnbauen(st, c) {
  const W = WELTEN[c.welt];
  let id = c.hoch && W.hoch && st.rnd() < c.hoch && st.letztesHaus !== W.hoch ? W.hoch : W.haeuser[Math.floor(st.rnd() * W.haeuser.length)];
  if (id === st.letztesHaus && id !== W.hoch) id = W.haeuser[(W.haeuser.indexOf(id) + 1) % W.haeuser.length];
  st.letztesHaus = id;
  const z = haus(st, id, 0, st.rnd() < 0.5, wunschNeu(st, c.typen));
  // Mindestabstand zwischen zwei Schornsteinen, damit jeder Wurf zu schaffen ist
  let x = st.bauX + 22 + st.rnd() * 46;
  const min = st.letzterSchlot + c.v * c.takt;
  if (x + z.sx < min) x = min - z.sx;
  z.x = x; st.letzterSchlot = x + z.sx; st.bauX = x + z.w;
  const istHoch = id === W.hoch, r = st.rnd(), fair = st.rnd() < (c.fair ?? 0.65), streu = st.rnd();
  // Zeitpunkt, zu dem ein Geschenk aus normaler Flughöhe ankommt: Dort ist der Schornstein meist frei („fair“),
  // sonst gerade eben noch besetzt – dann kurz warten und den Schlitten etwas zurückziehen.
  const an = (z.x + z.sx - st.kam - startX(st) + 8) / c.v;
  if (!istHoch && r < c.katze) z.katze = { t: nachher(KATZE.halb, an, fair ? 0.4 + streu * 0.7 : -0.12 + streu * 0.2), seite: st.rnd() < 0.5 ? -1 : 1, satt: 0 };
  else if (r < c.katze + c.rauch) z.rauch = { t: nachher(RAUCH.T, an, fair ? 1.9 + streu * 0.9 : 1.32 + streu * 0.2) };
  st.ziele.push(z); st.gesamt++;
  // Wegpunkt der idealen Flugbahn (für Zimtsterne und Ballons)
  const oben = BODEN - z.h;
  const y = klemme(150 + st.rnd() * 190, 118, Math.max(130, oben - 96));
  st.weg.push({ x: x + z.sx, y });
  return z;
}

function feldAnbauen(st, c, art) {
  const x0 = st.bauX + 60, len = 640;
  st.felder.push({ x0, x1: x0 + len, art, da: false });
  st.bauX = x0 + len; st.letzterSchlot = Math.max(st.letzterSchlot, st.bauX - 80);
}

function sterneStreuen(st, von, dichte) {
  for (let i = Math.max(1, von); i < st.weg.length; i++) {
    const a = st.weg[i - 1], b = st.weg[i];
    if (b.x - a.x > 520 || st.rnd() > dichte) continue;
    const n = klemme(Math.floor((b.x - a.x) / 44), 3, 6);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; st.sterne.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * glatt(t), da: true }); }
  }
}

export function neu({ modus = 'level', lvl = 1, seed = 1, breite = 370 } = {}) {
  const endlos = modus === 'endlos';
  const c = endlos ? endlosWerte(0) : { ...LEVEL[lvl - 1] };
  const st = {
    modus, lvl, c, rnd: zufall(endlos ? seed : 7919 * lvl + 13), zufallUi: zufall(seed + 5),
    phase: 'flug', t: 0, kam: 0, v: c.v, W: breite, welt: c.welt,
    s: { x: 0, y: 240, zx: 0, zy: 240, vx: 0, vy: 0, wackel: 0, stumm: 0 },
    sack: SACK, packT: 0, wurfT: 0, typen: c.typen,
    ziele: [], pakete: [], sterne: [], glocken: [], ballons: [], maenner: [], baelle: [], elstern: [], winde: [], felder: [],
    wind: 0, windStaerke: 0,
    serie: 0, besteSerie: 0, punkte: 0, treffer: 0, falsch: 0, daneben: 0, gesamt: 0, volltreffer: 0, zimt: 0, zauber: 0, bonus: 0, verpasst: 0,
    kerzen: KERZEN, baum: null, ev: [],
    weg: [], letzte: [], letztesHaus: '', letzterSchlot: 0, bauX: 0
  };
  st.s.x = st.s.zx = startX(st);
  st.bauX = Math.max(430, breite + 60); st.letzterSchlot = st.bauX;
  if (endlos) { st.stufe = 0; nachschub(st); } else {
    const felder = c.feld.map((art, i) => ({ art, nach: Math.round(c.n * (i + 1) / (c.feld.length + 1)) }));
    for (let i = 0; i < c.n; i++) {
      hausAnbauen(st, c);
      for (const f of felder) if (f.nach === i + 1) feldAnbauen(st, c, f.art);
    }
    ausstatten(st, c, 0);
    st.ende = st.bauX + 150;
  }
  return st;
}
const startX = (st) => klemme(st.W * 0.35, 110, 250);
export function grenzen(st) {
  if (st.phase === 'baum') return { x0: 44, x1: st.W - 44, y0: 104, y1: 176 };
  return { x0: 62, x1: Math.max(150, Math.min(st.W * 0.68, 440)), y0: 100, y1: 372 };
}

// Zimtsterne, Glocken, Ballons, Elstern, Wind und Schneemänner auf die Strecke verteilen
function ausstatten(st, c, ab) {
  const hs = st.ziele.filter((z) => z.art === 'haus').slice(ab);
  if (!c.ohneSterne) sterneStreuen(st, ab, 0.62);
  const stelle = (i, n) => { const j = klemme(Math.round((hs.length - 1) * (i + 0.6 + st.rnd() * 0.5) / (n + 0.4)), 1, hs.length - 1); return j; };
  for (let i = 0; i < c.glocke; i++) { const w = st.weg[ab + stelle(i, c.glocke)]; st.glocken.push({ x: w.x + 34, y: Math.max(126, w.y - 40), da: true }); }
  for (let i = 0; i < c.ballon; i++) { const w = st.weg[ab + stelle(i, c.ballon)]; st.ballons.push({ x: w.x + 60, y0: 214, y: 214, a: 62 + st.rnd() * 26, p: st.rnd() * 6.28, r: 34 }); }
  for (let i = 0; i < c.elster; i++) { const w = st.weg[ab + stelle(i, c.elster)]; st.elstern.push({ start: w.x, da: false, zustand: 'wartet', x: 0, y: 0, t: 0 }); }
  for (let i = 0; i < c.wind; i++) { const a = hs[stelle(i, c.wind)]; st.winde.push({ x0: a.x - 40, x1: a.x + c.v * 4.2, gemeldet: false }); }
  let gesetzt = 0;
  for (let i = 1; i < hs.length && gesetzt < c.mann; i++) {
    const luecke = hs[i].x - (hs[i - 1].x + hs[i - 1].w);
    if (luecke >= 34 && st.rnd() < 0.55 + (i / hs.length) * 0.45) { st.maenner.push({ x: hs[i - 1].x + hs[i - 1].w + luecke / 2, zustand: 'wartet', t: 0 }); gesetzt++; }
  }
}

// ---------------------------------------------------------------- Endlos-Nacht
export function endlosWerte(haeuser) {
  const s = Math.floor(haeuser / 14), welt = s % 4, h = Math.min(1, haeuser / 140), mehr = Math.max(0, haeuser - 140);
  const w = { welt, n: 14, v: 100 + 78 * Math.pow(h, 0.72) + Math.min(60, mehr * 0.15), takt: 2.0 - 0.98 * Math.pow(h, 0.7), typen: haeuser < 14 ? 1 : haeuser < 34 ? 2 : 3,
    katze: 0, rauch: 0, hoch: welt === 2 ? 0.22 : 0, wind: 0, elster: 0, ballon: 0, mann: 0, glocke: s % 2 ? 1 : 0, feld: [], haken: 0 };
  if (s >= 1) { w.katze = 0.14 + 0.12 * h; }
  if (s >= 2) { w.rauch = 0.12 + 0.14 * h; w.ballon = welt === 2 ? 2 : 1; }
  if (s >= 3) { w.elster = 1; w.mann = welt === 3 ? 3 : 1; w.wind = 1; }
  if (s >= 5) { w.elster = 2; w.wind = 2; w.ballon = 2; }
  if (s % 3 === 1) w.feld = [welt === 3 ? 'wichtel' : 'lok'];
  return w;
}
function nachschub(st) {
  while (st.bauX < st.kam + st.W + 1500) {
    const c = endlosWerte(st.gesamt);
    st.weg.length = 0;
    st.abschnitte = st.abschnitte || [];
    st.abschnitte.push({ x: st.bauX - 80, c });
    const start = st.ziele.length;
    for (let i = 0; i < c.n; i++) { hausAnbauen(st, c); if (c.feld.length && i === 7) feldAnbauen(st, c, c.feld[0]); }
    ausstatten({ ...st, ziele: st.ziele.slice(start) }, c, 0);   // die Listen (Sterne, Ballons …) sind dieselben wie in st
  }
}

// ---------------------------------------------------------------- Vorhersage: Wo landet ein jetzt geworfenes Geschenk?
const WURF_VY = 40;
function wurfStart(st) {
  const baum = st.phase === 'baum';
  return { x: st.kam + st.s.x - 8, y: st.s.y + 20, vx: (baum ? 0 : st.v) + klemme(st.s.vx, -160, 160) * (baum ? 0.25 : 0.35), vy: WURF_VY };
}
const fallzeit = (dy) => dy <= 0 ? 0 : (-WURF_VY + Math.sqrt(WURF_VY * WURF_VY + 2 * G * dy)) / G;
const windA = (st) => -150 * st.windStaerke;
export function vorhersage(st) {
  const w = wurfStart(st), a = windA(st);
  const lande = (y) => { const t = fallzeit(y - w.y); return { t, x: w.x + w.vx * t + 0.5 * a * t * t }; };
  let y = 440, p = lande(y), best = null, dBest = 1e9;
  for (const z of st.ziele) {
    if (z.vorbei || z.bedient) continue;
    const o = oeffnung(z), q = lande(o.y), d = Math.abs(o.x + z.vx * q.t - q.x);
    if (d < dBest) { dBest = d; best = z; p = q; y = o.y; }
  }
  const treffer = best && dBest <= best.sr + 11;
  return { x: p.x, y, t: p.t, ziel: best, dx: dBest, treffer: !!treffer };
}

// ---------------------------------------------------------------- Ein Takt
export function schritt(st, ein = {}) {
  st.ev.length = 0;
  if (st.phase === 'ende') return st;
  st.t += DT;
  const s = st.s, g = grenzen(st);
  if (st.modus === 'endlos') { st.v += (endlosWerte(st.treffer + st.verpasst).v - st.v) * DT * 0.4; nachschub(st); weltWechsel(st); }
  if (st.phase === 'flug') st.kam += st.v * DT;

  // Schlitten folgt dem Ziel weich
  if (ein.zx !== undefined) { s.zx = klemme(ein.zx, g.x0, g.x1); s.zy = klemme(ein.zy, g.y0, g.y1); }
  s.zx = klemme(s.zx, g.x0, g.x1); s.zy = klemme(s.zy, g.y0, g.y1);
  const alt = { x: s.x, y: s.y }, zieh = s.wackel > 0 ? 4 : 11;
  s.x += (s.zx - s.x) * Math.min(1, DT * zieh); s.y += (s.zy - s.y) * Math.min(1, DT * zieh);
  s.vx = (s.x - alt.x) / DT; s.vy = (s.y - alt.y) / DT;
  if (s.wackel > 0) s.wackel -= DT;
  if (s.stumm > 0) s.stumm -= DT;
  if (st.zauber > 0) { st.zauber -= DT; if (st.zauber <= 0) { st.zauber = 0; st.ev.push({ t: 'zauberAus' }); } }

  // Sack füllt sich nach
  if (st.wurfT > 0) st.wurfT -= DT;
  if (st.sack < SACK) { st.packT += DT; if (st.packT >= NACHPACKEN) { st.packT = 0; st.sack++; } } else st.packT = 0;

  if (st.phase === 'flug') wetter(st);
  if (ein.tipp) tippe(st, ein.tipp);
  if (ein.wurf !== undefined && ein.wurf !== null) wirf(st, ein.wurf);

  zieleBewegen(st);
  pakete(st);
  if (st.phase === 'flug') { sammeln(st); stoerer(st); verpasstPruefen(st); flugEnde(st); }
  if (st.phase === 'baum') baumTakt(st);
  return st;
}

function weltWechsel(st) {
  for (const a of st.abschnitte) if (!a.da && st.kam + st.W * 0.5 > a.x) { a.da = true; st.typen = a.c.typen; if (a.c.welt !== st.welt) { st.welt = a.c.welt; st.ev.push({ t: 'welt', welt: st.welt }); } }
}

function wirf(st, typ) {
  if (st.wurfT > 0 || typ < 0 || typ >= st.typen) return;
  if (st.s.stumm > 0) { st.ev.push({ t: 'blockiert' }); return; }
  if (st.sack <= 0) { st.ev.push({ t: 'leer' }); return; }
  st.sack--; st.wurfT = PAUSE;
  const w = wurfStart(st), p = { nr: nr++, ...w, typ, dreh: 0, vd: 2 + st.zufallUi() * 2, zustand: 'fall', alter: 0, y0: w.y, huepf: 0, heim: null };
  if (st.zauber > 0) {
    const z = st.phase === 'baum' ? naechsterHaken(st, w.x) : st.ziele.find((q) => !q.bedient && !q.vorbei && oeffnung(q).x > st.kam + st.s.x - 30 && oeffnung(q).x < st.kam + st.W + 40 && !st.pakete.some((r) => r.heim && r.heim.ziel === q));
    if (z) { p.heim = { ziel: z, t: 0, x0: w.x, y0: w.y }; p.typ = z.wunsch ?? z.typ; }
  }
  st.pakete.push(p);
  st.ev.push({ t: 'wurf', x: p.x, y: p.y, typ: p.typ, zauber: !!p.heim });
}

function wetter(st) {
  let an = false;
  for (const w of st.winde) {
    const m = st.kam + startX(st);
    if (!w.gemeldet && m > w.x0 - st.v * 1.1) { w.gemeldet = true; st.ev.push({ t: 'windVor' }); }
    if (m > w.x0 && m < w.x1) an = true;
  }
  const ziel = an ? 1 : 0;
  if (an && !st.wind) st.ev.push({ t: 'windAn' });
  if (!an && st.wind) st.ev.push({ t: 'windAus' });
  st.wind = ziel; st.windStaerke += (ziel - st.windStaerke) * DT * 3;
}

function zieleBewegen(st) {
  for (const z of st.ziele) {
    if (z.vx) z.x += z.vx * DT;
    if (z.bedient && z.licht < 1) z.licht = Math.min(1, z.licht + DT / 0.9);
    if (z.katze) { if (z.katze.satt > 0) z.katze.satt -= DT; else z.katze.t += DT; }
    if (z.rauch) z.rauch.t += DT;
  }
  for (const f of st.felder) if (!f.da && st.kam + st.W > f.x0 + 40) {
    f.da = true;
    const m = MASSE[f.art], lok = f.art === 'lok';
    st.ziele.push({ nr: nr++, art: f.art, id: f.art, x: f.x0 + 110, vx: lok ? 38 : 62, w: m.w, h: m.h, spiegel: false, sx: m.sx, sy: m.sy, sr: m.sr, wunsch: Math.floor(st.rnd() * st.typen), bedient: false, vorbei: false, licht: 0, katze: null, rauch: null, bonus: true, runden: 0 });
    st.ev.push({ t: 'feld', art: f.art });
  }
}

// Katze: sitzt neben dem Schornstein, springt darauf, sitzt kurz im Weg und hüpft auf die andere Seite. Liefert die Pfotenhöhe.
export function katzePos(z) {
  const k = z.katze, d = z.sr + 30, K = KATZE, o = oeffnung(z);
  const wo = (sx) => { const x = klemme(o.x + sx * d, z.x + 14, z.x + z.w - 14); return { x, y: Math.min(BODEN, dach(z, x) ?? o.y + 30) }; };
  let t = k.t % (2 * K.halb), seite = k.seite;
  if (t >= K.halb) { t -= K.halb; seite = -seite; }
  const a = wo(seite), b = wo(-seite), oben = { x: o.x, y: o.y };
  const hopp = (p, q, u) => ({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u - 4 * u * (1 - u) * 30, luft: true, drauf: false });
  if (k.satt > 0) return { ...(k.oben ? oben : a), luft: false, drauf: k.oben };
  if (t < K.seite) return { ...a, luft: false, drauf: false };
  if (t < K.drauf) return hopp(a, oben, (t - K.seite) / K.hopp);
  if (t < K.drauf + K.oben) return { ...oben, luft: false, drauf: true };
  return hopp(oben, b, (t - K.drauf - K.oben) / K.hopp);
}
export const raucht = (z) => { if (!z.rauch) return 0; const t = z.rauch.t % RAUCH.T; return t < RAUCH.stoss ? 1 : t > RAUCH.T - RAUCH.vorher ? 0.35 : 0; };   // 1 = Stoß, 0.35 = Vorwarnung
// Ist der Schornstein frei, wenn ein Geschenk in „sek“ Sekunden dort ankommt? (geprüft wird auch das letzte Stück davor)
export function frei(z, sek) {
  for (const d of [0, 0.12, 0.24]) {
    const w = Math.max(0, sek - d);
    if (z.rauch) { const t = (z.rauch.t + w) % RAUCH.T; if (t < RAUCH.stoss + 0.02 || t > RAUCH.T - 0.02) return false; }
    if (z.katze) { if (z.katze.satt > w) return false; const t = (z.katze.t + w - z.katze.satt) % KATZE.halb; if (t > KATZE.seite + 0.06 && t < KATZE.halb - 0.04) return false; }
  }
  return true;
}

function daneben(st, p, art, x, y) {
  if (p.gezaehlt) return;
  p.gezaehlt = true; st.daneben++;
  serieWeg(st);
  st.ev.push({ t: art, x, y, typ: p.typ });
}
function serieWeg(st) { if (st.serie >= 3) st.ev.push({ t: 'serieWeg', n: st.serie }); st.serie = 0; }
export const mal = (serie) => Math.min(5, 1 + Math.floor(serie / 4));

function pakete(st) {
  const a = windA(st);
  for (const p of st.pakete) {
    p.alter += DT;
    if (p.zustand === 'schnee' || p.zustand === 'weg') continue;
    if (p.heim) { heimflug(st, p); continue; }
    const yAlt = p.y;
    p.vy += G * DT; p.vx += a * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.dreh += p.vd * DT;
    if (st.phase === 'baum') { baumPaket(st, p); continue; }
    if (!p.durch) for (const z of st.ziele) {
      const o = oeffnung(z);
      if (p.x < z.x - 60 || p.x > z.x + z.w + 60) continue;
      const dx = p.x - o.x;
      // Katze fängt, was ihr zu nahe kommt
      if (z.katze && z.katze.satt <= 0 && !z.bedient) {
        const k = katzePos(z);
        if (Math.abs(p.x - k.x) < (k.drauf ? 30 : 20) && p.y > k.y - 58 && p.y < k.y + 6 && (k.drauf || k.luft || Math.abs(dx) > z.sr)) { z.katze.satt = 2.2; z.katze.oben = k.drauf; z.katze.typ = p.typ; p.zustand = 'weg'; daneben(st, p, 'katze', k.x, k.y - 30); break; }
      }
      // Rauchstoß bläst das Geschenk wieder hoch
      if (raucht(z) === 1 && !z.bedient && Math.abs(dx) < z.sr + 12 && p.y > o.y - 74 && p.y < o.y + 6 && p.vy > 0) {
        p.vy = -330; p.vx = (z.vx || 0) + (dx < 0 ? -1 : 1) * 74; p.vd *= -2.5; p.durch = false; p.puste = (p.puste || 0) + 1;
        st.ev.push({ t: 'puff', x: p.x, y: p.y }); if (p.puste > 1) p.durch = true;
        break;
      }
      // sanfter Sog in die Öffnung (Kinder zielen nicht auf den Pixel genau)
      if (!z.bedient && p.vy > 0 && p.typ === z.wunsch && Math.abs(dx) < z.sr + 15 && p.y > o.y - 74 && p.y < o.y) {
        if (p.dxRoh === undefined) p.dxRoh = Math.abs(dx);
        p.vx += (z.vx - p.vx) * DT * 9; p.x -= dx * DT * 9;
      }
      if (yAlt < o.y && p.y >= o.y && Math.abs(p.x - o.x) <= z.sr + 3) {
        if (z.bedient || p.typ !== z.wunsch) { zurueck(st, p, z, o); break; }
        treffer(st, p, z, o); break;
      }
      const d = dach(z, p.x);
      if (d !== null && p.y >= d - 8 && p.vy > 0) {
        daneben(st, p, 'dach', p.x, d); p.huepf++;
        const m = Math.sign(p.x - (z.x + z.w / 2)) || 1;
        p.y = d - 9; p.vy = -150 / p.huepf; p.vx = (z.vx || 0) + m * (60 + 30 * p.huepf); p.vd = m * 6;
        if (p.huepf >= 2) p.durch = true;
        break;
      }
    }
    if (p.zustand === 'fall' && p.y > BODEN + 14) { p.y = BODEN + 14; p.zustand = 'schnee'; p.alter = 0; if (!p.falschZaehlt) daneben(st, p, 'schnee', p.x, p.y); st.ev.push({ t: 'plumps', x: p.x, y: p.y }); }
  }
  if (st.pakete.length) st.pakete = st.pakete.filter((p) => p.zustand !== 'weg' && p.x > st.kam - 80 && !(p.zustand === 'schnee' && p.alter > 14));
}

function zurueck(st, p, z, o) {
  p.y = o.y - 6; p.vy = -300; p.vx = (z.vx || 0) + (st.zufallUi() < 0.5 ? -1 : 1) * 86; p.vd = 9; p.durch = true; p.falschZaehlt = true;
  if (!z.bedient) { st.falsch++; }
  serieWeg(st);
  st.ev.push({ t: 'falsch', x: o.x, y: o.y, typ: p.typ, wunsch: z.wunsch, fertig: z.bedient });
}

function treffer(st, p, z, o) {
  p.zustand = 'weg'; z.bedient = true; z.licht = 0.001;
  const voll = (p.dxRoh ?? Math.abs(p.x - o.x)) <= 9, hoehe = klemme((o.y - p.y0) / 280, 0, 1);
  st.serie++; st.besteSerie = Math.max(st.besteSerie, st.serie);
  if (voll) st.volltreffer++;
  st.sack = Math.min(SACK, st.sack + 1);
  const m = mal(st.serie), pt = Math.round((100 + (voll ? 50 : 0) + Math.round(hoehe * 10) * 10) * (z.bonus ? 3 : 1)) * m;
  st.punkte += pt;
  if (z.bonus) st.bonus++; else st.treffer++;
  st.ev.push({ t: 'treffer', x: o.x, y: o.y, ziel: z, typ: p.typ, punkte: pt, voll, mal: m, serie: st.serie });
  if (ZEILEN.includes((st.serie - 1) % 49 + 1)) zauberAn(st, 'lied');
}
function zauberAn(st, grund) { st.zauber = 6.5; st.ev.push({ t: 'zauberAn', grund }); }

function heimflug(st, p) {
  const h = p.heim; h.t += DT / 0.62;
  const z = h.ziel, o = st.baum && st.phase === 'baum' ? { x: st.baum.x + z.dx, y: z.y } : oeffnung(z);
  const u = Math.min(1, h.t), hoch = Math.min(h.y0, o.y) - 60;
  p.x = h.x0 + (o.x - h.x0) * glatt(u); p.y = (1 - u) * (1 - u) * h.y0 + 2 * (1 - u) * u * hoch + u * u * o.y; p.dreh += 7 * DT;
  if (u >= 1) { p.dxRoh = 99; if (st.phase === 'baum') hakenTreffer(st, p, z); else if (z.bedient) p.zustand = 'weg'; else treffer(st, p, z, o); }
}

function verpasstPruefen(st) {
  for (const z of st.ziele) {
    if (z.vorbei || z.bedient) continue;
    if (oeffnung(z).x + (z.vx || 0) * 0.6 < st.kam + 8 && !st.pakete.some((p) => p.zustand === 'fall' && !p.gezaehlt && Math.abs(p.x - oeffnung(z).x) < 40)) {
      z.vorbei = true; if (z.bonus) continue;
      st.verpasst++; serieWeg(st);
      if (st.modus === 'endlos') { st.kerzen--; st.ev.push({ t: 'kerze', n: st.kerzen }); if (st.kerzen <= 0) { fertig(st); return; } } else st.ev.push({ t: 'verpasst' });
    }
  }
  if (st.modus === 'endlos') {
    st.ziele = st.ziele.filter((z) => z.x + z.w > st.kam - 40);
    st.sterne = st.sterne.filter((q) => q.x > st.kam - 40);
    if (st.serie && st.serie % 15 === 0 && st.kerzen < KERZEN && st.kerzeBei !== st.treffer) { st.kerzeBei = st.treffer; st.kerzen++; st.ev.push({ t: 'kerzePlus', n: st.kerzen }); }
  }
}

function sammeln(st) {
  const x = st.kam + st.s.x, y = st.s.y;
  for (const q of st.sterne) if (q.da && Math.abs(q.x - x - 18) < 58 && Math.abs(q.y - y) < 36) { q.da = false; st.zimt++; st.punkte += 10; st.ev.push({ t: 'stern', x: q.x, y: q.y }); }
  for (const q of st.glocken) if (q.da && Math.abs(q.x - x - 18) < 60 && Math.abs(q.y - y) < 44) { q.da = false; zauberAn(st, 'glocke'); st.ev.push({ t: 'glocke', x: q.x, y: q.y }); }
}

function rums(st, art, x, y) {
  const s = st.s; if (s.wackel > 0) return;
  s.wackel = 0.9; s.stumm = art === 'ball' ? 0.8 : 0.55; serieWeg(st);
  const weg = Math.min(4, st.zimt); st.zimt -= weg;
  st.ev.push({ t: 'rums', art, x, y, zimt: weg });
}

function stoerer(st) {
  const s = st.s, x = st.kam + s.x, y = s.y;
  for (const b of st.ballons) {
    b.p += DT * 1.1; b.y = b.y0 + Math.sin(b.p) * b.a;
    if (Math.hypot(b.x - x - 14, b.y - y) < b.r + 26) { rums(st, 'ballon', b.x, b.y); s.zy = klemme(y + (y < b.y ? -80 : 80), 100, 372); }
  }
  // Hohe Häuser: nicht dagegen fliegen
  for (const z of st.ziele) if (z.h > 330 && x + 40 > z.x && x - 30 < z.x + z.w && y + 26 > BODEN - z.h + 30) { rums(st, 'haus', x + 30, y); s.zy = BODEN - z.h - 40; s.y -= 120 * DT; }
  for (const m of st.maenner) {
    if (m.zustand === 'wartet' && m.x - x < 270 && m.x - x > 60) { m.zustand = 'holt'; m.t = 0; st.ev.push({ t: 'mann', x: m.x }); }
    if (m.zustand === 'holt') { m.t += DT; if (m.t > 0.6) {
      m.zustand = 'fertig'; m.t = 0;
      const T = 0.95, x0 = m.x - 8, y0 = BODEN - 74, zx = x + st.v * T + 12;
      st.baelle.push({ x: x0, y: y0, vx: (zx - x0) / T, vy: (y - y0 - 0.5 * 420 * T * T) / T, da: true });
      st.ev.push({ t: 'ballWurf', x: x0, y: y0 });
    } }
  }
  for (const b of st.baelle) if (b.da) {
    b.vy += 420 * DT; b.x += b.vx * DT; b.y += b.vy * DT;
    if (Math.hypot(b.x - x - 8, b.y - y) < 32) { b.da = false; rums(st, 'ball', b.x, b.y); }
    if (b.y > BODEN) b.da = false;
  }
  st.baelle = st.baelle.filter((b) => b.da);
  for (const e of st.elstern) {
    if (e.zustand === 'wartet' && x > e.start) { e.zustand = 'fliegt'; e.x = st.kam + st.W + 50; e.y = 130 + st.rnd() * 160; e.t = 0; st.ev.push({ t: 'elsterKommt' }); }
    if (e.zustand === 'fliegt') {
      e.t += DT; e.x += (st.v - 118) * DT; e.y += klemme(y - 20 - e.y, -1, 1) * 46 * DT;
      if (Math.hypot(e.x - x + 14, e.y - y + 12) < 36) { e.zustand = 'sitzt'; e.t = 0; serieWeg(st); st.ev.push({ t: 'elsterKlaut' }); }
      if (e.x < st.kam - 60) e.zustand = 'fertig';
    } else if (e.zustand === 'sitzt') { e.t += DT; e.x = x - 26; e.y = y - 34; s.stumm = Math.max(s.stumm, 0.1); if (e.t > 3.2) flucht(st, e, false); }
    else if (e.zustand === 'flieht') { e.t += DT; e.x += (st.v + 150) * DT; e.y -= 190 * DT; if (e.y < -60) e.zustand = 'fertig'; }
  }
}
function flucht(st, e, getippt) { e.zustand = 'flieht'; e.t = 0; st.s.stumm = 0; if (getippt) { st.zimt += 5; st.punkte += 100; } st.ev.push({ t: 'elsterFlieht', x: e.x, y: e.y, getippt }); }
function tippe(st, p) { for (const e of st.elstern) if ((e.zustand === 'fliegt' || e.zustand === 'sitzt') && Math.hypot(e.x - p.x, e.y - p.y) < 62) { flucht(st, e, true); return true; } return false; }
export const elsterNah = (st, x, y) => st.elstern.some((e) => (e.zustand === 'fliegt' || e.zustand === 'sitzt') && Math.hypot(e.x - x, e.y - y) < 62);

function flugEnde(st) {
  if (st.modus === 'endlos') return;
  if (st.kam + st.s.x < st.ende || st.pakete.some((p) => p.zustand === 'fall' && !p.gezaehlt)) return;
  if (st.c.haken) baumStart(st); else fertig(st);
}
function fertig(st) { st.phase = 'ende'; st.ev.push({ t: 'ende' }); }

// ---------------------------------------------------------------- Finale: der große Baum
// Haken als Anteile am Baumbild (0..1), von oben nach unten
const HAKEN = [[0.5, 0.17], [0.38, 0.27], [0.62, 0.27], [0.5, 0.36], [0.3, 0.42], [0.7, 0.42], [0.42, 0.5], [0.6, 0.52], [0.22, 0.57], [0.78, 0.57], [0.5, 0.62], [0.34, 0.68], [0.66, 0.68], [0.16, 0.73], [0.84, 0.73], [0.5, 0.78]];
export const BAUM = { w: 330, h: 470, y: BODEN + 34 };
function baumStart(st) {
  st.phase = 'baum';
  const n = st.c.haken, wahl = HAKEN.slice(0, 16);
  for (let i = wahl.length - 1; i > 0; i--) { const j = Math.floor(st.rnd() * (i + 1)); [wahl[i], wahl[j]] = [wahl[j], wahl[i]]; }
  const br = Math.min(BAUM.w, st.W - 30), k = br / BAUM.w;
  st.baum = { x: st.kam + st.W / 2, k, zeit: 14 + n * 2.6, zeitMax: 14 + n * 2.6, fertigT: 0, da: 0, n, wind: 0,
    haken: wahl.slice(0, n).map(([fx, fy], i) => ({ i, dx: (fx - 0.5) * br, y: BAUM.y - BAUM.h * k * (1 - fy), typ: Math.floor(st.rnd() * st.typen), an: false, aktiv: false, t: 0 })) };
  st.baum.haken.forEach((h, i) => { h.wunsch = h.typ; h.aktiv = i < 2; });
  st.windStaerke = 0; st.wind = 0;
  st.ev.push({ t: 'baumStart' });
}
function naechsterHaken(st, x) { return st.baum.haken.filter((h) => h.aktiv && !h.an && !st.pakete.some((p) => p.heim && p.heim.ziel === h)).sort((a, b) => Math.abs(st.baum.x + a.dx - x) - Math.abs(st.baum.x + b.dx - x))[0]; }
function hakenTreffer(st, p, h) {
  if (h.an) { p.zustand = 'weg'; return; }
  p.zustand = 'weg'; h.an = true; h.aktiv = false; h.t = 0; st.baum.da++; st.sack = Math.min(SACK, st.sack + 1);
  st.serie++; st.besteSerie = Math.max(st.besteSerie, st.serie);
  const m = mal(st.serie), pt = 150 * m; st.punkte += pt;
  st.ev.push({ t: 'haken', x: st.baum.x + h.dx, y: h.y, typ: p.typ, punkte: pt, mal: m, serie: st.serie });
  const n = st.baum.haken.find((q) => !q.an && !q.aktiv); if (n) n.aktiv = true;
  if (ZEILEN.includes((st.serie - 1) % 49 + 1)) zauberAn(st, 'lied');
}
function baumPaket(st, p) {
  if (!p.durch) for (const h of st.baum.haken) {
    if (h.an || !h.aktiv) continue;
    const dx = st.baum.x + h.dx - p.x, dy = h.y - p.y;
    if (p.typ === h.typ && Math.abs(dx) < 34 && dy > 0 && dy < 80) p.x += dx * DT * 7;
    if (Math.abs(dx) < 23 && Math.abs(dy) < 18) {
      if (p.typ === h.typ) hakenTreffer(st, p, h);
      else { p.vy = -200; p.vx = (dx > 0 ? -1 : 1) * 90; p.durch = true; p.falschZaehlt = true; st.falsch++; serieWeg(st); st.ev.push({ t: 'falsch', x: p.x, y: p.y, typ: p.typ, wunsch: h.typ, baum: true }); }
      return;
    }
  }
  if (p.y > BODEN + 40) { p.zustand = 'schnee'; p.alter = 0; if (!p.falschZaehlt) daneben(st, p, 'schnee', p.x, p.y); st.ev.push({ t: 'plumps', x: p.x, y: p.y }); }
}
function baumTakt(st) {
  const b = st.baum;
  for (const h of b.haken) if (h.aktiv) h.t += DT;
  if (st.c.windBaum) { b.wind += DT; const an = b.wind % 7 > 4.2 ? 1 : 0; if (an !== st.wind) { st.wind = an; st.ev.push({ t: an ? 'windAn' : 'windAus' }); } st.windStaerke += (an * 0.7 - st.windStaerke) * DT * 3; }
  if (b.fertigT > 0) { b.fertigT += DT; if (b.fertigT > 3.4) fertig(st); return; }
  if (b.da >= b.n) { b.fertigT = 0.01; st.punkte += Math.round(b.zeit) * 20; st.ev.push({ t: 'baumFertig', zeit: Math.round(b.zeit) }); return; }
  b.zeit -= DT;
  if (b.zeit <= 0) { b.zeit = 0; b.fertigT = 0.01; st.ev.push({ t: 'baumZeit' }); }
}

// ---------------------------------------------------------------- Wertung und Spielstand
export function anteil(st) { const g = st.gesamt + (st.baum ? st.baum.n : st.c.haken || 0); return g ? (st.treffer + (st.baum ? st.baum.da : 0)) / g : 0; }
export const fehlwuerfe = (st) => st.daneben + st.falsch;
export const erlaubt = (st) => 2 + Math.floor((st.gesamt + (st.c.haken || 0)) / 12);          // so viele Fehlwürfe sind für 3 Sterne noch drin
export function sterneFuer(st) { const a = anteil(st); return a >= 0.95 && fehlwuerfe(st) <= erlaubt(st) ? 3 : a >= 0.75 ? 2 : a >= 0.5 ? 1 : 0; }

export function ladeStand(text) {
  let d = null; try { d = JSON.parse(text); } catch { d = null; }
  d = d && typeof d === 'object' ? d : {};
  const obj = (o, max) => { const r = {}; if (o && typeof o === 'object') for (let i = 1; i <= LEVELS; i++) { const v = Math.floor(Number(o[i])); if (v > 0) r[i] = Math.min(max, v); } return r; };
  const zahl = (v, m = 1e9) => { const n = Math.floor(Number(v)); return n > 0 ? Math.min(m, n) : 0; };
  const liste = (l, art) => { const ids = STALL[art].map((q) => q[0]), r = Array.isArray(l) ? ids.filter((i) => l.includes(i)) : []; return r.includes(ids[0]) ? r : [ids[0], ...r]; };
  const s = { sterne: obj(d.sterne, 3), best: obj(d.best, 1e8), tueren: Array.isArray(d.tueren) ? [...new Set(d.tueren.map(Number))].filter((n) => n >= 1 && n <= LEVELS) : [],
    zimt: zahl(d.zimt, 1e7), geliefert: zahl(d.geliefert), spiele: zahl(d.spiele), rekord: zahl(d.rekord), rekordHaeuser: zahl(d.rekordHaeuser, 1e6),
    tiere: liste(d.tiere, 'tier'), spuren: liste(d.spuren, 'spur'), tier: 'rentier', spur: 'gold',
    hilfe: d.hilfe !== false, musik: d.musik !== false, klang: d.klang !== false, gesehen: Array.isArray(d.gesehen) ? d.gesehen.filter((x) => typeof x === 'string').slice(0, 40) : [] };
  if (s.tiere.includes(d.tier)) s.tier = d.tier;
  if (s.spuren.includes(d.spur)) s.spur = d.spur;
  return s;
}
export function freigeschaltet(save) { let n = 1; while (n < LEVELS && save.sterne[n]) n++; return n; }

// ---------------------------------------------------------------- Test-Spieler
// Sucht für das nächste Haus den Wurfzeitpunkt, an dem der Schornstein frei ist (dafür rückt er den Schlitten vor oder zurück).
// streuung = Zeitfehler beim Tippen (s), reaktion = Verzögerung (s), farbfehler = Anteil falscher Farben, klug = Anteil der Würfe, bei denen er auf Katze und Rauch achtet
export function bot({ streuung = 0, reaktion = 0, farbfehler = 0, klug = 1, seed = 3, lenkt = true } = {}) {
  const r = zufall(seed), normal = () => { let a = 0; for (let i = 0; i < 6; i++) a += r(); return (a - 3) / 0.707; };
  let plan = null; const fertig = new Set();
  return (st) => {
    const ein = {}, s = st.s;
    const e = st.elstern.find((k) => k.zustand === 'fliegt' && k.t > 0.7 + reaktion || k.zustand === 'sitzt' && k.t > 0.4 + reaktion); if (e) ein.tipp = { x: e.x, y: e.y };
    if (st.phase === 'baum') {
      const b = st.baum, x = st.kam + s.x;
      for (const k of b.haken) if (k.geworfen > 0) k.geworfen -= DT;
      const h = b.haken.filter((k) => k.aktiv && !k.an && k.t > 0.15 + reaktion && !(k.geworfen > 0)).sort((p, q) => Math.abs(b.x + p.dx - x) - Math.abs(b.x + q.dx - x))[0];
      if (h && !b.fertigT) {
        const w = wurfStart(st), t = fallzeit(h.y - w.y);
        ein.zx = b.x + h.dx - st.kam + 8 - 0.5 * windA(st) * t * t; ein.zy = 150;
        if (Math.abs(s.x - ein.zx) < 7 + streuung * 90 && Math.abs(s.vx) < 50 && st.sack > 0 && st.wurfT <= 0) { ein.wurf = r() < farbfehler ? (h.typ + 1) % st.typen : h.typ; h.geworfen = 1.5; }
      }
      return ein;
    }
    let zy = 235; const x = st.kam + s.x;
    if (lenkt) {
      const q = st.sterne.find((k) => k.da && k.x > x + 24 && k.x < x + 190); if (q) zy = q.y;
      for (const z of st.ziele) if (z.h > 330 && z.x < x + 280 && z.x + z.w > x - 50) zy = Math.min(zy, BODEN - z.h - 64);
      for (const b of st.ballons) if (b.x > x - 40 && b.x < x + 200) { const oben = b.y0 - b.a - b.r - 34, unten = b.y0 + b.a + b.r + 34; zy = unten < 372 && !st.ziele.some((z) => z.h > 330 && Math.abs(z.x - b.x) < 260) ? unten : Math.max(100, oben); }
      for (const b of st.baelle) if (Math.abs(b.x - x) < 150) zy = b.y > s.y ? 104 : 340;
    }
    ein.zx = startX(st); ein.zy = zy;
    if (!plan) {
      const z = st.ziele.filter((k) => !k.bedient && !k.vorbei && !fertig.has(k.nr) && oeffnung(k).x > x + 10).sort((p, q) => oeffnung(p).x - oeffnung(q).x)[0];
      if (z && oeffnung(z).x < st.kam + st.W + 60) plan = { z, typ: r() < farbfehler ? (z.wunsch + 1) % st.typen : z.wunsch, fehler: normal() * streuung, klug: r() < klug, t: 0 };
    }
    if (plan) {
      const z = plan.z, o = oeffnung(z), T = fallzeit(o.y - s.y - 20), g = grenzen(st), v = st.v - z.vx, zug = 0.5 * windA(st) * T * T;
      // In tau Sekunden muss der Schlitten bei sx(tau) stehen, damit das Geschenk trifft
      const sx = (tau) => o.x + z.vx * T - st.kam - v * tau - st.v * T - zug + 8;
      let best = null;
      for (let tau = 0; tau < 3.4; tau += 0.05) {
        const q = sx(tau); if (q > g.x1 - 4 || q < g.x0 + 4) continue;
        if (plan.klug && !frei(z, tau + T)) continue;
        const k = Math.abs(q - startX(st)) + (Math.abs(q - s.x) > tau * 260 + 6 ? 500 : 0);
        if (!best || k < best.k) best = { k, tau, q };
      }
      if (best) ein.zx = best.q;
      const jetzt = Math.abs(sx(0) - s.x);
      const dran = sx(0) - s.x <= plan.fehler * v + 3;
      if (dran && (!plan.klug || frei(z, T) || sx(0) < g.x0 + 12)) {
        if (st.sack > 0 && s.stumm <= 0 && st.wurfT <= 0) { ein.wurf = plan.typ; fertig.add(z.nr); plan = null; } else if (jetzt > 60) { fertig.add(z.nr); plan = null; }
      } else if (sx(0) < g.x0 - 30) { fertig.add(z.nr); plan = null; }
    }
    return ein;
  };
}
