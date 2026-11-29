// FISCHHAFEN – Spielregeln ohne Grafik (läuft im Browser und im Node-Test).
// Ablauf: Winde antippen -> Pinguin läuft hin -> Netz auswerfen, zuziehen, einholen -> Portionen springen in den Korb
// -> Gast antippen -> Pinguin bringt den Stapel zum Tresen, je Portion eine Münze -> Winde wieder bereit.
// Mit Förderband fahren die Portionen selbst zum Tresen; die Winde ist danach sofort wieder bereit.
// Alles hängt nur an tick(dt) und den drei Eingaben – ein Doppeltipp kann nichts abbrechen und nichts doppelt zahlen.

export const STORE = 'fischhafen.v1';
export const PREIS = { netz: 8, band: 18 };
export const PORTIONEN = { klein: 4, gross: 6 };
export const ZEIT = {
  hin: 0.55,        // Pinguin läuft zur Winde
  aus: 1.5,         // Netz fährt im Bogen um den Schwarm
  zu: 0.55,         // Netz zieht sich zusammen
  ein: 1.2,         // Netz kommt mit den Fischen zum Kai
  sort: 0.32,       // je Portion: vom Sortiertisch in den Korb bzw. aufs Band
  lHin: 0.8,        // mit dem Stapel zum Tresen
  geben: 0.38,      // je Portion an einen Gast
  lZurueck: 0.6,    // zurück zum Sortiertisch
  bandFahrt: 1.7,   // eine Portion fährt über das Band
  bandAbstand: 0.42 // Mindestabstand zwischen zwei Portionen auf dem Band
};

export function leererStand() {
  return { v: 1, muenzen: 0, netz: false, band: false, offen: 0, faenge: 0, verkauft: 0, mute: false };
}

// Spielstand aus localStorage-Text lesen; alles Unbekannte fällt auf sichere Werte zurück.
export function standLesen(text) {
  const s = leererStand();
  let d = null;
  try { d = JSON.parse(text); } catch { d = null; }
  if (!d || typeof d !== 'object') return s;
  const zahl = (x, max) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(max, Math.floor(Number(x)))) : 0);
  s.muenzen = zahl(d.muenzen, 1e9);
  s.netz = d.netz === true;
  s.band = d.band === true && s.netz;
  s.offen = zahl(d.offen, PORTIONEN.gross * 2);
  s.faenge = zahl(d.faenge, 1e9);
  s.verkauft = zahl(d.verkauft, 1e9);
  s.mute = d.mute === true;
  return s;
}

export function neuesSpiel(stand = leererStand()) {
  const g = {
    muenzen: stand.muenzen, netz: stand.netz, band: stand.band, faenge: stand.faenge, verkauft: stand.verkauft, mute: stand.mute,
    phase: 'bereit',       // bereit | fang | voll | liefern
    schritt: null,         // fang: hin|aus|zu|ein|sort · liefern: hin|geben|zurueck
    t: 0,                  // Zeit im aktuellen Schritt
    fangGross: false,      // Netzgröße dieses Wurfs (beim Auswerfen festgelegt)
    fangAnzahl: 0,         // Portionen dieses Wurfs
    sortiert: 0,           // davon schon in Korb/Band
    stapel: 0,             // Portionen im Korb
    gegeben: 0,            // in dieser Lieferung schon verkauft
    bandWarte: 0,          // Portionen, die noch aufs Band müssen (nach dem Laden)
    bandTeile: [],         // Portionen auf dem Band: { id, t }
    naechsteId: 1,
    zeit: 0,
    events: []
  };
  // Nicht verkaufte Portionen vom letzten Mal: im Korb (ohne Band) oder wieder aufs Band.
  if (stand.offen > 0) {
    if (g.band) g.bandWarte = stand.offen;
    else { g.stapel = stand.offen; g.phase = 'voll'; }
  }
  return g;
}

export function standVon(g) {
  // Portionen im Korb oder auf dem Band gehören dem Kind schon und kommen nach dem Neuladen wieder.
  const offen = g.stapel + g.bandTeile.length + g.bandWarte;
  return { v: 1, muenzen: g.muenzen, netz: g.netz, band: g.band, offen: Math.min(offen, PORTIONEN.gross * 2), faenge: g.faenge, verkauft: g.verkauft, mute: g.mute };
}

function ev(g, typ, daten) { g.events.push(Object.assign({ typ }, daten || {})); }
function schritt(g, phase, s) { g.phase = phase; g.schritt = s; g.t = 0; }

// ---- Eingaben ----------------------------------------------------------------------------------------------
export function tippeWinde(g) {
  if (g.phase !== 'bereit') return false;
  g.fangGross = g.netz;
  g.fangAnzahl = g.netz ? PORTIONEN.gross : PORTIONEN.klein;
  g.sortiert = 0;
  schritt(g, 'fang', 'hin');
  ev(g, 'los');
  return true;
}

export function tippeGast(g) {
  if (g.phase !== 'voll' || g.stapel <= 0) return false;
  g.gegeben = 0;
  schritt(g, 'liefern', 'hin');
  ev(g, 'liefern');
  return true;
}

// Leertaste/Enter am Rechner: immer die gerade sinnvolle Aktion.
export function naechsteAktion(g) { return tippeWinde(g) || tippeGast(g); }

// Welches Bodenfeld ist gerade sichtbar? 'netz' -> 'band' -> keins.
export function ausbau(g) { return !g.netz ? 'netz' : !g.band ? 'band' : null; }
export function kannKaufen(g, id = ausbau(g)) { return !!id && id === ausbau(g) && g.muenzen >= PREIS[id]; }

export function kaufe(g, id = ausbau(g)) {
  if (!kannKaufen(g, id)) return false;
  g.muenzen -= PREIS[id];
  g[id] = true;
  ev(g, 'kauf', { id });
  ev(g, 'speichern');
  return true;
}

// ---- Zeit ------------------------------------------------------------------------------------------------
export function tick(g, dt) {
  dt = Math.max(0, Math.min(dt, 0.25));
  g.zeit += dt;
  g.t += dt;

  if (g.phase === 'fang') {
    if (g.schritt === 'hin' && g.t >= ZEIT.hin) { schritt(g, 'fang', 'aus'); ev(g, 'wurf'); }
    else if (g.schritt === 'aus' && g.t >= ZEIT.aus) { schritt(g, 'fang', 'zu'); ev(g, 'zu'); }
    else if (g.schritt === 'zu' && g.t >= ZEIT.zu) { schritt(g, 'fang', 'ein'); ev(g, 'ein'); }
    else if (g.schritt === 'ein' && g.t >= ZEIT.ein) { schritt(g, 'fang', 'sort'); g.faenge++; ev(g, 'gefangen', { anzahl: g.fangAnzahl }); }
    else if (g.schritt === 'sort') {
      while (g.sortiert < g.fangAnzahl && g.t >= (g.sortiert + 1) * ZEIT.sort) {
        g.sortiert++;
        if (g.band) g.bandWarte++;
        else g.stapel++;
        ev(g, 'portion', { nr: g.sortiert, aufsBand: g.band });
      }
      if (g.sortiert >= g.fangAnzahl && g.t >= g.fangAnzahl * ZEIT.sort + 0.15) {
        if (g.band) { schritt(g, 'bereit', null); }
        else { schritt(g, 'voll', null); ev(g, 'winken'); }
        ev(g, 'speichern');
      }
    }
  } else if (g.phase === 'liefern') {
    if (g.schritt === 'hin' && g.t >= ZEIT.lHin) { schritt(g, 'liefern', 'geben'); }
    else if (g.schritt === 'geben') {
      while (g.stapel > 0 && g.t >= (g.gegeben + 1) * ZEIT.geben) {
        g.stapel--; g.gegeben++; g.muenzen++; g.verkauft++;
        ev(g, 'muenze', { quelle: 'hand' });
        ev(g, 'speichern');
      }
      if (g.stapel <= 0 && g.t >= g.gegeben * ZEIT.geben + 0.2) schritt(g, 'liefern', 'zurueck');
    } else if (g.schritt === 'zurueck' && g.t >= ZEIT.lZurueck) { schritt(g, 'bereit', null); ev(g, 'bereit'); }
  }

  // Förderband: wartende Portionen nacheinander aufs Band, vorne kassieren.
  if (g.band) {
    const letzte = g.bandTeile[g.bandTeile.length - 1];
    if (g.bandWarte > 0 && (!letzte || letzte.t >= ZEIT.bandAbstand)) {
      g.bandWarte--;
      g.bandTeile.push({ id: g.naechsteId++, t: 0 });
    }
    for (const b of g.bandTeile) b.t += dt;
    while (g.bandTeile.length && g.bandTeile[0].t >= ZEIT.bandFahrt) {
      g.bandTeile.shift();
      g.muenzen++; g.verkauft++;
      ev(g, 'muenze', { quelle: 'band' });
      ev(g, 'speichern');
    }
  }
}

export function holeEvents(g) { const e = g.events; g.events = []; return e; }
