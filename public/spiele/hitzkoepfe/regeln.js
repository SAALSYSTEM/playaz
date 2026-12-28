// Hitzköpfe – Regeln und Ablauf eines Tischs, ohne Netz und ohne Bildschirm.
// Dieselbe Datei läuft im Browser (gegen Computer) und im Worker (src/hitzkoepfe.js, Live-Runden), damit beide immer gleich entscheiden.
export const FIGUREN = ['rot', 'blau', 'gelb', 'gruen', 'orange', 'lila', 'tuerkis', 'pink', 'weiss', 'schwarz'];
export const NAMEN = { rot: 'Frieda', blau: 'Knut', gelb: 'Bodo', gruen: 'Trude', orange: 'Olli', lila: 'Zora', tuerkis: 'Timo', pink: 'Pia', weiss: 'Carlo', schwarz: 'Paula' };
export const WURFSACHEN = ['tomate', 'torte', 'blumen', 'wecker'];

// s = Felder je Spieler auf dem Ring, weg = Felder bis zum eigenen Haus, k = Figuren (kurze und lange Partie), becher = so viele Würfelbecher gehen herum.
// Zu viert geht es klassisch einmal ganz herum. Ab sechs liegt das Haus gegenüber: Ganz herum und mit einem Becher würde eine Partie zu zehnt viele Stunden dauern.
export const TISCHE = {
  4: { s: 10, weg: 40, becher: 1, k: { kurz: 2, lang: 4 } },
  6: { s: 8, weg: 29, becher: 1, k: { kurz: 2, lang: 3 } },
  8: { s: 6, weg: 28, becher: 2, k: { kurz: 2, lang: 3 } },
  10: { s: 6, weg: 28, becher: 2, k: { kurz: 2, lang: 3 } }
};
export const ZEIT = {
  wuerfel: 950, ohne: 700, schritt: 150, raus: 420, rauswurf: 1250, heim: 450,     // so lange dauern die Bewegungen auf dem Bildschirm
  wurfAb: 450, wurfBis: 950, zugAb: 350, zugBis: 850,                              // Bedenkzeit der Computer
  wurfFrist: 12000, zugFrist: 15000,                                               // danach zieht der Computer für den Spieler
  suche: 30000, voll: 2500,                                                        // offene Runde: nach 30 s ohne neuen Mitspieler füllen Computer auf
  werfen: 5000, warten: 20 * 60000, spiel: 90 * 60000, nachher: 10 * 60000, leer: 60000
};

let rnd = Math.random;
export function setzeZufall(f) { rnd = f || Math.random; }                          // nur für Tests
const zufall = (a, b) => a + rnd() * (b - a), wahl = (l) => l[Math.floor(rnd() * l.length)];
function mische(l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
function wurf() {                                                                   // fairer Würfel aus dem Zufallsgenerator des Systems
  if (rnd !== Math.random || !globalThis.crypto?.getRandomValues) return 1 + Math.floor(rnd() * 6);
  const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] > 251); return 1 + b[0] % 6;
}

// ---------------------------------------------------------------- Spiel: pos[p][k] = -1 Startplatz, 0…weg-1 auf dem Ring (ab eigenem Startfeld), ab weg im Haus
export function neuesSpiel(n, laenge = 'lang') {
  const t = TISCHE[n], k = t.k[laenge] || t.k.lang;
  return { n, k, s: t.s, ring: n * t.s, weg: t.weg, pos: Array.from({ length: n }, () => Array.from({ length: k }, (_, i) => (i ? -1 : 0))), becher: [], sieger: -1, runden: 0, raus: Array(n).fill(0), geflogen: Array(n).fill(0) };
}
export const feld = (G, p, q) => (p * G.s + q) % G.ring;                            // Ringfeld einer Figur
const eigene = (G, p, q) => G.pos[p].indexOf(q);
function fremde(G, p, q) {                                                          // Wer steht auf dem Feld, das Spieler p nach q Feldern erreicht?
  if (q < 0 || q >= G.weg) return null; const f = feld(G, p, q);
  for (let o = 0; o < G.n; o++) if (o !== p) for (let j = 0; j < G.k; j++) { const r = G.pos[o][j]; if (r >= 0 && r < G.weg && feld(G, o, r) === f) return [o, j]; }
  return null;
}
function ziel(G, p, k, w) {                                                         // Zielfeld oder null, wenn der Zug nicht geht
  const q = G.pos[p][k]; if (q < 0) return w === 6 && eigene(G, p, 0) < 0 ? 0 : null;
  const z = q + w; if (z >= G.weg + G.k || eigene(G, p, z) >= 0) return null;
  if (z >= G.weg) for (const r of G.pos[p]) if (r >= G.weg && r > q && r < z) return null;   // im Haus wird nicht übersprungen
  return z;
}
// Erlaubte Züge. Pflicht: mit einer 6 zuerst eine Figur herausbringen, und das Startfeld räumen, solange noch jemand wartet.
export function zuege(G, p, w) {
  const l = []; let wartet = false;
  for (let k = 0; k < G.k; k++) { const von = G.pos[p][k]; if (von < 0) { if (wartet) continue; wartet = true; } const nach = ziel(G, p, k, w); if (nach !== null) l.push({ k, von, nach, raus: fremde(G, p, nach) }); }
  const pflicht = l.filter((z) => z.von < 0); if (pflicht.length) return pflicht;
  if (wartet) { const start = l.filter((z) => z.von === 0); if (start.length) return start; }
  return l;
}
export const fertig = (G, p) => G.pos[p].every((q) => q >= G.weg);
export function ziehe(G, p, z) { if (z.raus) { G.pos[z.raus[0]][z.raus[1]] = -1; G.raus[p]++; G.geflogen[z.raus[0]]++; } G.pos[p][z.k] = z.nach; if (fertig(G, p)) G.sieger = p; }
const beweglich = (G, p) => G.pos[p].some((q) => q >= 0 && q < G.weg) || [1, 2, 3].some((w) => zuege(G, p, w).length);
export const weit = (G, p) => G.pos[p].reduce((a, q) => a + Math.max(0, q + 1), 0);
export const daheim = (G, p) => G.pos[p].filter((q) => q >= G.weg).length;
export const rangliste = (G) => [...Array(G.n).keys()].sort((a, b) => (b === G.sieger) - (a === G.sieger) || daheim(G, b) - daheim(G, a) || weit(G, b) - weit(G, a) || a - b);

// ---------------------------------------------------------------- Computer: jede Figur hat ihr Temperament (jagt gern, ist vorsichtig, würfelt drauflos)
const ART = { rot: [1.5, 0.8, 4], blau: [1, 1, 3], gelb: [0.8, 0.5, 5], gruen: [0.6, 1.7, 3], orange: [1.1, 0.4, 22], lila: [1.2, 1.2, 1], tuerkis: [0.7, 1.5, 5], pink: [1.9, 0.2, 8], weiss: [0.9, 0.9, 5], schwarz: [1.6, 0.6, 4] };
function gefahr(G, p, q) {                                                          // Wie viele Gegner könnten dieses Feld gleich erreichen?
  if (q < 0 || q >= G.weg) return 0; const f = feld(G, p, q); let n = 0;
  for (let o = 0; o < G.n; o++) if (o !== p) { for (const r of G.pos[o]) { if (r < 0 || r >= G.weg) continue; const ab = (f - feld(G, o, r) + G.ring) % G.ring; if (ab > 0 && ab < 7 && r + ab < G.weg) n++; } if (f === feld(G, o, 0) && G.pos[o].includes(-1)) n += 1.5; }
  return n;
}
export function waehle(G, p, l, figur) {
  const [jagd, vorsicht, laune] = ART[figur] || ART.blau; let best = l[0], wert = -1e9;
  for (const z of l) {
    let v = rnd() * laune + z.nach * 0.35; if (z.raus) v += jagd * (26 + G.pos[z.raus[0]][z.raus[1]] * 1.1); if (z.nach >= G.weg && z.von < G.weg) v += 24;
    v += vorsicht * (gefahr(G, p, z.von) * (4 + z.von * 0.35) - gefahr(G, p, z.nach) * (4 + z.nach * 0.35));
    if (v > wert) { wert = v; best = z; }
  }
  return best;
}

// ---------------------------------------------------------------- Tisch: Plätze, Start, Züge im Takt der Uhr. Alles in T lässt sich speichern.
const geheim = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const saubererName = (s) => (typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12) : '');
export function neuerTisch({ code = '', art = 'allein', n = 4, laenge = 'lang' }, now) {
  if (!Object.hasOwn(TISCHE, n)) n = 4;
  return { code, art, n, laenge: art === 'offen' || laenge === 'kurz' ? 'kurz' : 'lang', phase: 'warten', partie: 0, sitze: [], nr: 0, lfd: 0, start: 0, G: null, ev: [], spaeter: [], ablauf: now + ZEIT.warten };
}
const frei = (T) => FIGUREN.filter((f) => !T.sitze.some((s) => s.figur === f));
export const menschen = (T) => T.sitze.filter((s) => !s.npc);
export const wirt = (T) => { const l = menschen(T).sort((a, b) => a.id - b.id); return (l.find((s) => s.da) || l[0])?.id ?? -1; };
const gesteuert = (s) => s.npc || s.auto || !s.da;                                  // Hier spielt gerade der Computer
const melde = (T, e) => { T.ev.push(e); };

export function betritt(T, { figur, name } = {}, now) {
  const sauber = T.art === 'offen' ? '' : saubererName(name), neu = { id: ++T.lfd, secret: geheim(), name: sauber, npc: false, da: false, gesehen: now, auto: false, faul: 0, bereit: false, wirft: 0 };
  if (T.phase === 'ende' && T.art === 'freunde') Object.assign(T, { phase: 'warten', G: null, sitze: menschen(T), ablauf: now + ZEIT.warten });   // zurück in den Warteraum
  if (T.phase === 'warten') {
    if (T.sitze.length >= T.n) return null; const l = frei(T); neu.figur = l.includes(figur) ? figur : wahl(l); T.sitze.push(neu);
    if (T.art === 'offen') T.start = now + (T.sitze.length >= T.n ? ZEIT.voll : ZEIT.suche); return neu;
  }
  if (T.phase === 'laeuft') {                                                       // Nachrücken: Ein Mensch übernimmt einen Computer
    const l = T.sitze.map((s, i) => i).filter((i) => T.sitze[i].npc); if (!l.length) return null;
    const i = T.sitze.findIndex((s) => s.npc && s.figur === figur) >= 0 ? T.sitze.findIndex((s) => s.npc && s.figur === figur) : l.sort((a, b) => weit(T.G, b) - weit(T.G, a))[0];
    neu.figur = T.sitze[i].figur; T.sitze[i] = neu; melde(T, { a: 'neu', p: i }); return neu;
  }
  return null;
}
export function starte(T, now, zaehle) {
  T.sitze = menschen(T);
  for (const s of T.sitze) Object.assign(s, { bereit: false, auto: false, faul: 0 });
  while (T.sitze.length < T.n) { const f = wahl(frei(T)); T.sitze.push({ id: ++T.lfd, secret: '', figur: f, name: '', npc: true, da: true, gesehen: now, auto: false, faul: 0, bereit: false, wirft: 0 }); }
  mische(T.sitze); T.G = neuesSpiel(T.n, T.laenge); T.phase = 'laeuft'; T.partie++; T.start = 0; T.spaeter = []; T.ev = []; T.ablauf = now + ZEIT.spiel;
  const erster = Math.floor(rnd() * T.n); for (let c = 0; c < TISCHE[T.n].becher; c++) dran(T, c, (erster + c * T.n / 2) % T.n, now + 1700); zaehle?.('gestartet');
}
function dran(T, c, p, now, versuche) {
  const s = T.sitze[p], frist = gesteuert(s) ? zufall(ZEIT.wurfAb, ZEIT.wurfBis) : ZEIT.wurfFrist;
  T.G.becher[c] = { p, ph: 'wurf', ab: now, bis: now + frist, v: versuche ?? (beweglich(T.G, p) ? 1 : 3), w: 0, opt: [], zuSpaet: false }; T.G.runden++;
  melde(T, { a: 'dran', c, p, v: T.G.becher[c].v });
}
function weiter(T, c, now) {                                                        // Becher wandert. Sitzt dort schon der andere Becher, wird gewartet.
  const G = T.G, b = G.becher[c], q = (b.p + 1) % T.n; if (G.becher.some((x, j) => j !== c && x && x.p === q && x.ph !== 'stau')) { b.ph = 'stau'; b.ab = now; b.bis = now + 400; return; }
  dran(T, c, q, now);
}
function werfe(T, c, now) {
  const b = T.G.becher[c], s = T.sitze[b.p]; b.w = wurf(); b.v--; const l = zuege(T.G, b.p, b.w), da = now + ZEIT.wuerfel; b.opt = l.map((z) => z.k); b.ab = da;
  if (l.length > 1) { b.ph = 'zug'; b.bis = da + (gesteuert(s) || b.zuSpaet ? zufall(ZEIT.zugAb, ZEIT.zugBis) : ZEIT.zugFrist); } else { b.ph = 'gleich'; b.bis = da + (l.length ? 150 : ZEIT.ohne); }
  melde(T, { a: 'wurf', c, p: b.p, w: b.w, opt: b.opt });
}
function setze(T, c, z, now, zaehle) {
  const G = T.G, b = G.becher[c], opfer = z.raus; ziehe(G, b.p, z);
  const dauer = (z.von < 0 ? ZEIT.raus : ZEIT.schritt * (z.nach - z.von)) + (opfer ? ZEIT.rauswurf : 0) + (z.nach >= G.weg ? ZEIT.heim : 0);
  melde(T, { a: 'zug', c, p: b.p, k: z.k, von: z.von, nach: z.nach, raus: opfer || undefined, n: ++T.nr });
  if (opfer && T.sitze[opfer[0]].npc && rnd() < 0.3) T.spaeter.push({ t: now + dauer + zufall(500, 1800), von: opfer[0], an: b.p, was: rnd() < 0.6 ? 'tomate' : 'torte' });
  if (G.sieger >= 0) { b.ph = 'aus'; for (const x of G.becher) x.ph = 'aus'; T.phase = 'schluss'; T.start = now + dauer + 900; melde(T, { a: 'sieg', p: b.p }); zaehle?.('beendet'); return; }
  b.ph = 'zieht'; b.bis = now + dauer; b.opt = [];
  for (const [j, x] of G.becher.entries()) if (j !== c && x.ph === 'zug') {          // Der andere Becher hat vielleicht gerade seine Figur verloren
    const l = zuege(G, x.p, x.w); x.opt = l.map((y) => y.k); if (!l.length) { x.ph = 'gleich'; x.bis = Math.max(x.ab, now) + ZEIT.ohne; }
  }
}
function nachDemZug(T, c, now) {                                                    // Bei einer 6 noch einmal, ohne Zug eventuell ein weiterer Versuch
  const b = T.G.becher[c]; if (b.w === 6) return dran(T, c, b.p, now, 1); if (b.ph === 'gleich' && b.v > 0) return dran(T, c, b.p, now, b.v); weiter(T, c, now);
}
// Lässt den Tisch bis now weiterlaufen. true: Es hat sich etwas geändert.
export function schritt(T, now, zaehle) {
  if (T.phase === 'zu') return false; let neu = false;
  const wer = menschen(T), letzte = Math.max(0, ...wer.map((s) => (s.da ? now : s.gesehen)));
  if (T.art !== 'allein' && (now >= T.ablauf || !wer.length || now - letzte > (T.phase === 'warten' && T.art === 'freunde' ? ZEIT.warten : ZEIT.leer))) { T.phase = 'zu'; return true; }
  if (T.phase === 'warten') {
    if (T.art === 'offen') { const weg = T.sitze.length; T.sitze = T.sitze.filter((s) => s.da || now - s.gesehen < 9000); if (T.sitze.length !== weg) neu = true; if (T.start && now >= T.start && T.sitze.length) { starte(T, now, zaehle); return true; } }
    return neu;
  }
  if (T.phase === 'schluss') { if (now < T.start) return false; T.phase = 'ende'; T.rang = rangliste(T.G); T.ablauf = now + ZEIT.nachher; return true; }
  if (T.phase !== 'laeuft') return false;
  for (let i = T.spaeter.length - 1; i >= 0; i--) if (now >= T.spaeter[i].t) { const w = T.spaeter.splice(i, 1)[0]; if (T.sitze[w.von].npc) { melde(T, { a: 'wirf', von: w.von, an: w.an, was: w.was }); neu = true; } }
  for (let runde = 0; runde < 40; runde++) {
    let tat = false;
    for (const [c, b] of T.G.becher.entries()) {
      if (now < b.bis || T.phase !== 'laeuft') continue; const t = Math.max(b.bis, now - 3000), s = T.sitze[b.p]; tat = neu = true;
      if (b.ph === 'wurf' || b.ph === 'zug') { if (!gesteuert(s) && !b.zuSpaet) { b.zuSpaet = true; if (++s.faul >= 2) { s.auto = true; melde(T, { a: 'auto', p: b.p }); } } }
      if (b.ph === 'wurf') werfe(T, c, t);
      else if (b.ph === 'zug') { const l = zuege(T.G, b.p, b.w); setze(T, c, waehle(T.G, b.p, l, s.figur), t, zaehle); }
      else if (b.ph === 'gleich') { const l = zuege(T.G, b.p, b.w); if (l.length) setze(T, c, l.length > 1 ? waehle(T.G, b.p, l, s.figur) : l[0], t, zaehle); else nachDemZug(T, c, t); }
      else if (b.ph === 'zieht') nachDemZug(T, c, t);
      else if (b.ph === 'stau') weiter(T, c, t);
    }
    if (!tat) break;
  }
  return neu;
}
// Nächster Zeitpunkt, an dem sich ohne Zutun etwas ändert (0 = nichts geplant)
export function naechster(T) {
  if (T.phase === 'laeuft') return Math.min(...T.G.becher.map((b) => b.bis), ...T.spaeter.map((w) => w.t));
  return T.phase === 'schluss' || T.phase === 'warten' && T.art === 'offen' ? T.start : 0;
}
// Nachricht von Platz i. true: Zustand hat sich geändert.
export function nachricht(T, i, m, now, zaehle) {
  const s = T.sitze[i]; if (!s || s.npc) return false; const G = T.G, meiner = G ? G.becher.findIndex((b) => b.p === i) : -1, b = meiner >= 0 ? G.becher[meiner] : null;
  const wach = () => { s.faul = 0; if (!s.auto) return false; s.auto = false; if (b && (b.ph === 'wurf' || b.ph === 'zug')) b.bis = now + (b.ph === 'wurf' ? ZEIT.wurfFrist : ZEIT.zugFrist); melde(T, { a: 'wach', p: i }); return true; };
  switch (m.type) {
    case 'figur': if (T.phase !== 'warten' || !frei(T).includes(m.f)) return false; s.figur = m.f; return true;
    case 'name': if (T.phase === 'laeuft' || T.art !== 'freunde') return false; s.name = saubererName(m.t); return true;
    case 'start':                                                                    // Wirt startet; in der offenen Runde nur, wer allein wartet
      if (T.phase === 'warten' ? (T.art === 'offen' ? T.sitze.length !== 1 : s.id !== wirt(T)) : !(T.phase === 'ende' && T.art === 'freunde' && s.id === wirt(T))) return false; starte(T, now, zaehle); return true;
    case 'bereit':
      if (T.phase !== 'ende' || T.art === 'offen') return false; s.bereit = true; if (menschen(T).filter((x) => x.da).every((x) => x.bereit)) starte(T, now, zaehle); return true;
    case 'wach': return T.phase === 'laeuft' && wach();
    case 'wurf': { if (T.phase !== 'laeuft') return false; const auf = wach(); if (b?.ph !== 'wurf') return auf; werfe(T, meiner, Math.max(now, b.ab - 600)); return true; }   // Ein früher Wurf zählt immer, sonst stünde der Becher still
    case 'zug': {
      if (T.phase !== 'laeuft') return false; const auf = wach(); if (b?.ph !== 'zug') return auf; const z = zuege(G, i, b.w).find((x) => x.k === m.k); if (!z) return auf; setze(T, meiner, z, Math.max(now, b.ab - 700), zaehle); return true;
    }
    case 'wirf': {
      const an = m.an; if (T.phase !== 'laeuft' || !Number.isInteger(an) || an < 0 || an >= T.n || an === i || !WURFSACHEN.includes(m.was) || now < s.wirft) return false; s.wirft = now + ZEIT.werfen;
      if (m.was === 'wecker' && !G.becher.some((x) => x.p === an)) return false; melde(T, { a: 'wirf', von: i, an, was: m.was });
      if (T.sitze[an].npc && m.was !== 'wecker' && rnd() < 0.55) T.spaeter.push({ t: now + zufall(1300, 2600), von: an, an: i, was: m.was === 'blumen' ? 'blumen' : wahl(['tomate', 'torte']) });
      return true;
    }
    case 'weg':
      if (T.phase === 'warten') T.sitze.splice(i, 1); else { Object.assign(s, { npc: true, secret: '', name: '', auto: false, da: true, bereit: false }); melde(T, { a: 'geht', p: i }); if (b && (b.ph === 'wurf' || b.ph === 'zug')) b.bis = Math.min(b.bis, Math.max(now, b.ab) + 700); }
      if (!menschen(T).length) T.phase = 'zu'; return true;
  }
  return false;
}
// Verbindung eines Platzes kommt oder geht: Solange niemand da ist, spielt der Computer weiter.
export function anwesend(T, i, da, now) {
  const s = T.sitze[i]; if (!s || s.npc || s.da === da) return false; s.da = da; s.gesehen = now;
  if (T.phase === 'laeuft') for (const b of T.G.becher) if (b.p === i && (b.ph === 'wurf' || b.ph === 'zug')) b.bis = da ? now + (b.ph === 'wurf' ? ZEIT.wurfFrist : ZEIT.zugFrist) : Math.min(b.bis, Math.max(now, b.ab) + 2500);
  if (da) s.auto = false; return true;
}
// Der Tisch aus Sicht von Platz i, ohne Schlüssel der anderen
export function sicht(T, i, now) {
  const w = wirt(T);
  return { code: T.code, art: T.art, n: T.n, laenge: T.laenge, phase: T.phase, partie: T.partie, ich: i, now, start: T.start, wirt: T.sitze.findIndex((s) => s.id === w),
    sitze: T.sitze.map((s) => ({ figur: s.figur, name: s.name || NAMEN[s.figur], npc: s.npc, da: s.da, auto: s.auto, bereit: s.bereit })), rang: T.phase === 'ende' ? T.rang : null,
    spiel: T.G && { n: T.G.n, k: T.G.k, s: T.G.s, ring: T.G.ring, weg: T.G.weg, pos: T.G.pos, sieger: T.G.sieger, raus: T.G.raus, geflogen: T.G.geflogen, becher: T.G.becher.map((b) => ({ p: b.p, ph: b.ph, w: b.w, v: b.v, opt: b.opt, ab: b.ab, bis: b.bis })) } };
}
