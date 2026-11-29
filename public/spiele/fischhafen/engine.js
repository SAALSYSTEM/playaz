// FISCHHAFEN – Spielregeln ohne Grafik (läuft im Browser und im Node-Test).
// Der Hafenpinguin läuft frei (Finger ziehen / Pfeiltasten). Alles passiert durch Drüberlaufen – wie in der Vorlage:
//   Angelplatz an der Winde  -> Netz wird ausgeworfen, Portionen landen auf dem Stapelplatz
//   Stapelplatz              -> Portionen wandern in den Korb (der Stapel wächst und wackelt)
//   Abgabe am Tresen         -> Portionen auf den Tresen, wartende Gäste nehmen sie und zahlen
//   Geldhaufen am Tresen     -> Münzen einsammeln
//   Ausbaufeld               -> Münzen fließen hinein, bis der Ausbau steht
// Ausbauten der Reihe nach: großes Netz -> Förderband -> Tor (zweiter Tresen) -> mehr Gäste -> Tor (dritter Tresen).
// Kein Zeitlimit, kein Game-over.

export const STORE = 'fischhafen.v1';
export const W = 400;
export const SPEED = 185;                 // Einheiten pro Sekunde
export const KORB_MAX = 12, STAPEL_MAX = 30, THEKE_MAX = 12;
export const PORTIONEN = { klein: 4, gross: 6 };
export const ZEIT = {
  aus: 1.4, zu: 0.5, ein: 1.1, sort: 0.24,  // Netz
  nehmen: 0.12, geben: 0.12,                // je Portion vom Stapel / auf den Tresen
  geld: 0.035,                              // je Münze vom Geldhaufen
  bandFahrt: 1.3, bandAbstand: 0.45,
  kaufen: 0.06,                             // je Münze ins Ausbaufeld (bei großen Preisen schneller)
  gastNehmen: 0.45, gastAnkunft: 0.9, gastTakt: 0.9, gastTaktViele: 0.4
};
export const kanteY = (x) => 344 - 0.43 * x;   // Uferkante wie im Hafenbild

// Bereiche: 0 = Hafen (immer offen), 1 und 2 hinter Toren in der Palisade.
export const BEREICHE = [
  { oben: 0, unten: 662 },
  { oben: 720, unten: 1046 },
  { oben: 1100, unten: 1426 }
];
export const ZAUN = [{ y: 690, tor: [150, 232] }, { y: 1074, tor: [150, 232] }];   // Palisaden mit Torlücke

export const ORTE = {
  winde: { x: 62, y: 362 },
  angeln: { x: 108, y: 410, r: 30 },
  tisch: { x: 160, y: 432 },
  stapel: { x: 226, y: 474, r: 30 },
  bandA: { x: 246, y: 478 }, bandB: { x: 288, y: 506 }
};
export const THEKEN = [
  { x: 304, y: 528, abgabe: { x: 250, y: 556, r: 30 }, geld: { x: 228, y: 630, r: 28 }, preis: 1, plaetze: [{ x: 352, y: 506 }, { x: 362, y: 588 }, { x: 370, y: 660 }] },
  { x: 304, y: 880, abgabe: { x: 250, y: 908, r: 30 }, geld: { x: 228, y: 986, r: 28 }, preis: 2, plaetze: [{ x: 352, y: 858 }, { x: 362, y: 940 }, { x: 370, y: 1018 }] },
  { x: 304, y: 1262, abgabe: { x: 250, y: 1290, r: 30 }, geld: { x: 228, y: 1368, r: 28 }, preis: 3, plaetze: [{ x: 352, y: 1240 }, { x: 362, y: 1322 }, { x: 370, y: 1400 }] }
];
export const AUSBAU = [
  { id: 'netz', x: 70, y: 520, preis: 8, r: 32 },
  { id: 'band', x: 120, y: 612, preis: 20, r: 32 },
  { id: 'tor1', x: 191, y: 650, preis: 40, r: 34 },
  { id: 'gaeste', x: 90, y: 860, preis: 30, r: 32 },
  { id: 'tor2', x: 191, y: 1032, preis: 80, r: 34 }
];
const START = { x: 170, y: 520 };

export function leererStand() {
  return { v: 2, muenzen: 0, aus: {}, bezahlt: {}, stapel: 0, korb: 0, theke: [0, 0, 0], geld: [0, 0, 0], faenge: 0, verkauft: 0, mute: false };
}

// Spielstand lesen (auch alte Stände v1 aus der Tipp-Version); alles Unbekannte fällt auf sichere Werte zurück.
export function standLesen(text) {
  const s = leererStand();
  let d = null;
  try { d = JSON.parse(text); } catch { d = null; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return s;
  const z = (x, max) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(max, Math.floor(Number(x)))) : 0);
  s.muenzen = z(d.muenzen, 1e9); s.faenge = z(d.faenge, 1e9); s.verkauft = z(d.verkauft, 1e9); s.mute = d.mute === true;
  if (d.v === 2) {
    const a = d.aus && typeof d.aus === 'object' ? d.aus : {};
    // Ausbauten nur lückenlos in Reihenfolge übernehmen
    for (const p of AUSBAU) { if (a[p.id] === true) s.aus[p.id] = true; else break; }
    const b = d.bezahlt && typeof d.bezahlt === 'object' ? d.bezahlt : {};
    for (const p of AUSBAU) if (!s.aus[p.id] && b[p.id]) s.bezahlt[p.id] = z(b[p.id], p.preis - 1);
    s.stapel = z(d.stapel, STAPEL_MAX); s.korb = z(d.korb, KORB_MAX);
    for (let i = 0; i < 3; i++) { s.theke[i] = z(Array.isArray(d.theke) ? d.theke[i] : 0, THEKE_MAX); s.geld[i] = z(Array.isArray(d.geld) ? d.geld[i] : 0, 1e6); }
  } else {
    if (d.netz === true) s.aus.netz = true;
    if (d.netz === true && d.band === true) s.aus.band = true;
    s.stapel = z(d.offen, STAPEL_MAX);
  }
  return s;
}

export function neuesSpiel(stand = leererStand()) {
  const g = {
    muenzen: stand.muenzen, aus: { ...stand.aus }, bezahlt: { ...stand.bezahlt }, stapel: stand.stapel,
    faenge: stand.faenge, verkauft: stand.verkauft, mute: stand.mute,
    spieler: { x: START.x, y: START.y, korb: stand.korb, vx: 0, vy: 0, blick: 1, laeuft: false },
    winde: { phase: 'bereit', t: 0, gross: false, anzahl: 0, sortiert: 0 },
    theken: THEKEN.map((t, i) => ({ vorrat: stand.theke[i], geld: stand.geld[i], gaeste: [], takt: 0.3 * i })),
    band: [], naechsteId: 1, zeit: 0, uhr: { nehmen: 0, geben: 0, geld: 0, kaufen: 0, voll: 0 },
    events: [], dirty: false
  };
  return g;
}

export function standVon(g) {
  const korbAufBand = g.band.length;   // Portionen auf dem Band gehören noch zum Stapel
  return {
    v: 2, muenzen: g.muenzen, aus: { ...g.aus }, bezahlt: { ...g.bezahlt }, stapel: Math.min(STAPEL_MAX, g.stapel + korbAufBand),
    korb: g.spieler.korb, theke: g.theken.map((t) => t.vorrat), geld: g.theken.map((t) => t.geld),
    faenge: g.faenge, verkauft: g.verkauft, mute: g.mute
  };
}

// ---- Hilfen ------------------------------------------------------------------------------------------------
const ev = (g, typ, d) => { g.events.push(Object.assign({ typ }, d || {})); };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const offen = (g) => 1 + (g.aus.tor1 ? 1 : 0) + (g.aus.tor2 ? 1 : 0);          // offene Bereiche
export const thekeOffen = (g, i) => i < offen(g);
export function naechsterAusbau(g) { return AUSBAU.find((p) => !g.aus[p.id]) || null; }
export const portionenProFang = (g) => (g.aus.netz ? PORTIONEN.gross : PORTIONEN.klein);
export const auf = (g, o) => dist(g.spieler, o) < o.r;

// ---- Bewegung ------------------------------------------------------------------------------------------------
function bewegen(g, dt, rx, ry) {
  const p = g.spieler;
  let len = Math.hypot(rx, ry);
  if (len > 1) { rx /= len; ry /= len; len = 1; }
  p.vx = rx * SPEED; p.vy = ry * SPEED; p.laeuft = len > 0.05;
  if (Math.abs(rx) > 0.15) p.blick = rx > 0 ? 1 : -1;
  if (!p.laeuft) return;
  const unten = BEREICHE[offen(g) - 1].unten;
  let nx = Math.max(20, Math.min(282, p.x + p.vx * dt));
  let ny = Math.max(kanteY(nx) + 34, Math.min(unten, p.y + p.vy * dt));
  // Palisaden: nur durch die Torlücke
  for (const z of ZAUN) {
    const band = (y) => y > z.y - 30 && y < z.y + 30;
    const imTor = (x) => x > z.tor[0] && x < z.tor[1];
    if (band(ny) && !imTor(nx)) {
      if (!band(p.y)) ny = p.y;                 // von außen gegen den Zaun: stehen bleiben
      else nx = Math.max(z.tor[0] + 1, Math.min(z.tor[1] - 1, nx));   // im Tor: seitlich begrenzen
    }
  }
  p.x = nx; p.y = Math.max(kanteY(nx) + 34, ny);
}

// Wohin soll man als Nächstes laufen? (Hinweis-Pfeil und Test-Bot)
export function naechstesZiel(g) {
  const p = g.spieler, nb = naechsterAusbau(g);
  if (nb && g.muenzen >= nb.preis - (g.bezahlt[nb.id] || 0)) return { art: 'ausbau', ...nb };
  if (p.korb > 0) {
    let beste = null;
    for (let i = offen(g) - 1; i >= 0; i--) { const t = g.theken[i]; if (t.vorrat < THEKE_MAX && (!beste || t.vorrat < beste.vorrat - 2)) beste = { i, vorrat: t.vorrat }; }
    if (beste) return { art: 'abgabe', theke: beste.i, ...THEKEN[beste.i].abgabe };
  }
  const geld = g.theken.map((t, i) => ({ i, n: t.geld })).filter((x) => thekeOffen(g, x.i) && x.n > 0).sort((a, b) => b.n - a.n)[0];
  if (geld && (geld.n >= 4 || (g.stapel === 0 && g.winde.phase !== 'bereit'))) return { art: 'geld', theke: geld.i, ...THEKEN[geld.i].geld };
  if (g.stapel > 0 && p.korb < KORB_MAX && !(g.aus.band && offen(g) === 1)) return { art: 'stapel', ...ORTE.stapel };
  if (g.winde.phase === 'bereit' && g.stapel + portionenProFang(g) <= STAPEL_MAX) return { art: 'angeln', ...ORTE.angeln };
  if (geld) return { art: 'geld', theke: geld.i, ...THEKEN[geld.i].geld };
  if (g.stapel > 0 && p.korb < KORB_MAX) return { art: 'stapel', ...ORTE.stapel };
  return { art: 'angeln', ...ORTE.angeln };
}
// Richtung zum Ziel mit Umweg durch die Torlücke, falls ein Zaun dazwischen liegt
export function wegpunkt(g, ziel) {
  const p = g.spieler;
  for (const z of ZAUN) {
    const pOben = p.y < z.y, zOben = ziel.y < z.y;
    if (pOben !== zOben) {
      const mitte = (z.tor[0] + z.tor[1]) / 2;
      if (Math.abs(p.x - mitte) > 20 || Math.abs(p.y - z.y) > 48) return { x: mitte, y: z.y + (pOben ? -40 : 40) };
      return { x: mitte, y: z.y + (pOben ? 60 : -60) };
    }
  }
  return ziel;
}

// ---- Zeit ------------------------------------------------------------------------------------------------
export function tick(g, dt, eingabe = { x: 0, y: 0 }) {
  dt = Math.max(0, Math.min(dt, 0.1));
  g.zeit += dt;
  bewegen(g, dt, eingabe.x || 0, eingabe.y || 0);
  const p = g.spieler, u = g.uhr;
  for (const k in u) u[k] = Math.max(0, u[k] - dt);

  // Winde: auf dem Angelplatz stehen startet den nächsten Wurf
  const w = g.winde;
  if (w.phase === 'bereit' && auf(g, ORTE.angeln)) {
    if (g.stapel + portionenProFang(g) <= STAPEL_MAX) {
      w.phase = 'aus'; w.t = 0; w.gross = !!g.aus.netz; w.anzahl = portionenProFang(g); w.sortiert = 0;
      ev(g, 'wurf');
    } else if (u.voll === 0) { u.voll = 2; ev(g, 'stapelVoll'); }
  } else if (w.phase !== 'bereit') {
    w.t += dt;
    if (w.phase === 'aus' && w.t >= ZEIT.aus) { w.phase = 'zu'; w.t = 0; ev(g, 'zu'); }
    else if (w.phase === 'zu' && w.t >= ZEIT.zu) { w.phase = 'ein'; w.t = 0; ev(g, 'ein'); }
    else if (w.phase === 'ein' && w.t >= ZEIT.ein) { w.phase = 'sort'; w.t = 0; g.faenge++; ev(g, 'gefangen', { anzahl: w.anzahl }); }
    else if (w.phase === 'sort') {
      while (w.sortiert < w.anzahl && w.t >= (w.sortiert + 1) * ZEIT.sort) { w.sortiert++; g.stapel = Math.min(STAPEL_MAX, g.stapel + 1); ev(g, 'portion', { nr: w.sortiert }); }
      if (w.sortiert >= w.anzahl && w.t >= w.anzahl * ZEIT.sort + 0.1) { w.phase = 'bereit'; w.t = 0; g.dirty = true; ev(g, 'bereit'); }
    }
  }

  // Stapelplatz -> Korb
  if (auf(g, ORTE.stapel) && g.stapel > 0 && p.korb < KORB_MAX && u.nehmen === 0) {
    g.stapel--; p.korb++; u.nehmen = ZEIT.nehmen; g.dirty = true; ev(g, 'aufnehmen', { korb: p.korb });
  }
  // Korb -> Tresen, Geldhaufen -> Münzen
  for (let i = 0; i < offen(g); i++) {
    const t = g.theken[i], T = THEKEN[i];
    if (p.korb > 0 && t.vorrat < THEKE_MAX && dist(p, T.abgabe) < T.abgabe.r && u.geben === 0) {
      p.korb--; t.vorrat++; u.geben = ZEIT.geben; g.dirty = true; ev(g, 'abgeben', { theke: i });
    }
    if (t.geld > 0 && dist(p, T.geld) < T.geld.r && u.geld === 0) {
      const n = Math.min(t.geld, Math.max(1, Math.floor(t.geld / 15)));
      t.geld -= n; g.muenzen += n; u.geld = ZEIT.geld; g.dirty = true; ev(g, 'einsammeln', { theke: i, n });
    }
  }
  // Ausbaufeld: Münzen fließen hinein
  const nb = naechsterAusbau(g);
  if (nb && g.muenzen > 0 && dist(p, nb) < nb.r && u.kaufen === 0) {
    const fehlt = nb.preis - (g.bezahlt[nb.id] || 0);
    const n = Math.min(fehlt, g.muenzen, Math.max(1, Math.floor(nb.preis / 20)));
    g.muenzen -= n; g.bezahlt[nb.id] = (g.bezahlt[nb.id] || 0) + n; u.kaufen = ZEIT.kaufen; g.dirty = true;
    ev(g, 'einzahlen', { id: nb.id, n });
    if (g.bezahlt[nb.id] >= nb.preis) { delete g.bezahlt[nb.id]; g.aus[nb.id] = true; ev(g, 'kauf', { id: nb.id }); }
  }

  // Förderband: Stapel -> erster Tresen
  if (g.aus.band) {
    const letzte = g.band[g.band.length - 1];
    const unterwegs = g.band.length;
    if (g.stapel > 0 && g.theken[0].vorrat + unterwegs < 6 && (!letzte || letzte.t >= ZEIT.bandAbstand)) { g.stapel--; g.band.push({ id: g.naechsteId++, t: 0 }); }
    for (const b of g.band) b.t += dt;
    while (g.band.length && g.band[0].t >= ZEIT.bandFahrt) { g.band.shift(); g.theken[0].vorrat++; g.dirty = true; ev(g, 'bandAnkunft'); }
  }

  // Gäste: kommen nach, nehmen eine Portion, zahlen in den Geldhaufen
  const takt = g.aus.gaeste ? ZEIT.gastTaktViele : ZEIT.gastTakt;
  for (let i = 0; i < offen(g); i++) {
    const t = g.theken[i];
    t.takt -= dt;
    if (t.gaeste.length < 3 && t.takt <= 0) { t.gaeste.push({ id: g.naechsteId++, da: 0, nimmt: 0 }); t.takt = takt; ev(g, 'gastKommt', { theke: i }); }
    for (const q of t.gaeste) q.da += dt;
    const vorne = t.gaeste[0];
    if (vorne && vorne.da >= ZEIT.gastAnkunft && t.vorrat > 0) {
      vorne.nimmt += dt * (g.aus.gaeste ? 1.6 : 1);
      if (vorne.nimmt >= ZEIT.gastNehmen) {
        t.gaeste.shift(); t.vorrat--; t.geld += THEKEN[i].preis; g.verkauft++; g.dirty = true;
        ev(g, 'verkauf', { theke: i, gast: vorne.id, preis: THEKEN[i].preis });
      }
    }
  }
}

export function holeEvents(g) { const e = g.events; g.events = []; return e; }
