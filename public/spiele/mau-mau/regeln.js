// Mau-Mau – Regeln und Ablauf eines Tischs, ohne Netz und ohne Bildschirm.
// Dieselbe Datei läuft im Browser (gegen Computer) und im Worker (src/mau-mau.js, Live-Runden), damit beide immer gleich entscheiden.
// Am Tisch sitzen die zehn Figuren aus Hitzköpfe.
import { FIGUREN, NAMEN, WURFSACHEN, saubererName } from '../hitzkoepfe/regeln.js';
export { FIGUREN, NAMEN, WURFSACHEN, saubererName };

// Eine Karte ist eine Zahl: 0…31 das erste Blatt, 32…63 das zweite (ab vier Spielern, damit der Stapel auch nach vielen Siebenern reicht).
export const FARBEN = ['herz', 'karo', 'pik', 'kreuz'];
export const WERTE = ['7', '8', '9', '10', 'B', 'D', 'K', 'A'];
export const SIEBEN = 0, ACHT = 1, BUBE = 4;
export const farbe = (k) => (k % 32) >> 3;
export const wert = (k) => k % 8;

export const PLATZ_MIN = 2, PLATZ_MAX = 6, OFFEN = 4;                               // offene Runden sind immer zu viert, sonst verteilen sich die Wartenden auf zu viele Tische
export const KRONEN = 3;                                                            // Jede gewonnene Runde gibt eine Krone. Wer drei hat, ist Mau-Mau-Meister, dann fangen alle neu an
const HANDKARTEN = 6;
export const ZEIT = {
  geben: 2100, legen: 480, wunsch: 650, ziehen: 420, jeKarte: 190, aussetzen: 950, // so lange dauern die Bewegungen auf dem Bildschirm
  denkAb: 750, denkBis: 1650,                                                       // Bedenkzeit der Computer
  frist: 18000, mau: 4800,                                                          // danach spielt der Computer für den Spieler; so lange kann man ein vergessenes „Mau“ nachholen oder ertappen
  suche: 30000, voll: 2500, nochmal: 9000,                                          // offene Runde: nach 30 s ohne neuen Mitspieler füllen Computer auf
  werfen: 5000, warten: 20 * 60000, spiel: 45 * 60000, nachher: 10 * 60000, leer: 60000
};

let rnd = Math.random;
export function setzeZufall(f) { rnd = f || Math.random; }                          // nur für Tests
const zufall = (a, b) => a + rnd() * (b - a);
function ganz(n) {                                                                  // gleich wahrscheinlich 0…n-1, aus dem Zufallsgenerator des Systems
  if (rnd !== Math.random || !globalThis.crypto?.getRandomValues) return Math.floor(rnd() * n);
  const b = new Uint32Array(1), grenze = 2 ** 32 - (2 ** 32 % n); do crypto.getRandomValues(b); while (b[0] >= grenze); return b[0] % n;
}
const wahl = (l) => l[ganz(l.length)];
function mische(l) { for (let i = l.length - 1; i > 0; i--) { const j = ganz(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }

// ---------------------------------------------------------------- Spiel
// strafe = Karten, die der Nächste ziehen muss (nach Siebenern), wunsch = gewünschte Farbe nach einem Buben oder -1, aussetzen = der Nächste ist nicht dran,
// offen = wer „Mau“ vergessen hat und noch ertappt werden kann. ph: gibt, zug (legen oder ziehen), passt (gezogen, darf noch legen), tut (Bewegung läuft), aus
export function neuesSpiel(n) {
  const karten = mische([...Array(n > 3 ? 64 : 32).keys()]), hand = Array.from({ length: n }, () => karten.splice(0, HANDKARTEN));
  const i = Math.max(0, karten.findIndex((k) => ![SIEBEN, ACHT, BUBE].includes(wert(k)))), ablage = karten.splice(i, 1);   // offen liegt am Anfang nie eine Sonderkarte
  return { n, hand, stapel: karten, ablage, wunsch: -1, strafe: 0, aussetzen: false, dran: -1, naechst: -1, ph: 'gibt', ab: 0, bis: 0, zuSpaet: false, zuege: 0,
    mau: Array(n).fill(false), offen: [], sieger: -1, ertappt: Array(n).fill(0), vergessen: Array(n).fill(0), geschluckt: Array(n).fill(0) };
}
// Passt die Karte? Braucht nur, was alle sehen: Ablage, Wunsch und Strafe. So fragt auch der Bildschirm dieselbe Regel.
export function passt(G, k) {
  const oben = G.ablage.at(-1), w = wert(k); if (G.strafe) return w === SIEBEN;
  if (w === BUBE) return wert(oben) !== BUBE;                                       // Bube auf Bube stinkt
  return G.wunsch >= 0 ? farbe(k) === G.wunsch : farbe(k) === farbe(oben) || w === wert(oben);
}
export const rangliste = (G) => [...Array(G.n).keys()].sort((a, b) => G.hand[a].length - G.hand[b].length || a - b);

// ---------------------------------------------------------------- Computer: jede Figur hat ihr Temperament. Sie kennen nur ihre eigenen Karten und was offen liegt.
// jagt = spielt gern Siebener und Achter, spart = hebt Buben auf, laune = spielt drauflos, vergisst = so oft fehlt das „Mau“, merkt = so oft ertappt sie andere
const ART = {
  rot: { jagt: 1.2, spart: 1, laune: 3, vergisst: 0.12, merkt: 0.7 }, blau: { jagt: 0.7, spart: 0.8, laune: 4, vergisst: 0.26, merkt: 0.4 },
  gelb: { jagt: 0.9, spart: 0.4, laune: 7, vergisst: 0.3, merkt: 0.35 }, gruen: { jagt: 0.8, spart: 1.4, laune: 2, vergisst: 0.06, merkt: 0.9 },
  orange: { jagt: 1.3, spart: 0.3, laune: 8, vergisst: 0.3, merkt: 0.45 }, lila: { jagt: 1, spart: 1.5, laune: 1, vergisst: 0.08, merkt: 0.7 },
  tuerkis: { jagt: 0.6, spart: 0.8, laune: 5, vergisst: 0.28, merkt: 0.3 }, pink: { jagt: 1.8, spart: 0.6, laune: 4, vergisst: 0.18, merkt: 0.55 },
  weiss: { jagt: 0.8, spart: 1.2, laune: 3, vergisst: 0.14, merkt: 0.6 }, schwarz: { jagt: 1.5, spart: 1.2, laune: 3, vergisst: 0.16, merkt: 0.65 }
};
function wunschfarbe(hand) { const z = [0, 0, 0, 0]; for (const k of hand) if (wert(k) !== BUBE) z[farbe(k)]++; const m = Math.max(...z); return wahl([0, 1, 2, 3].filter((f) => z[f] === m)); }
export function denke(G, p, figur) {                                                // { k, w } oder null, wenn nichts passt
  const hand = G.hand[p], A = ART[figur] || ART.blau, eng = G.hand[(p + 1) % G.n].length <= 2 ? 3 : 1; let best = null, hoch = -1e9;
  for (const k of hand) {
    if (!passt(G, k)) continue; const w = wert(k), rest = hand.filter((x) => x !== k && wert(x) !== BUBE && farbe(x) === farbe(k)).length;
    const v = rnd() * A.laune + rest * 2 + (w === SIEBEN ? A.jagt * 3 * eng : w === ACHT ? A.jagt * 2 * eng : w === BUBE ? -A.spart * (hand.length > 2 ? 9 : 2) : 0);
    if (v > hoch) { hoch = v; best = k; }
  }
  return best === null ? null : { k: best, w: wert(best) === BUBE ? wunschfarbe(hand.filter((x) => x !== best)) : -1 };
}

// ---------------------------------------------------------------- Tisch: Plätze, Start, Züge im Takt der Uhr. Alles in T lässt sich speichern.
// In sitze stehen zuerst die Spieler der laufenden Runde (G.n Stück), dahinter Freunde, die erst bei der nächsten Runde mitspielen.
const geheim = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
export function neuerTisch({ code = '', art = 'allein', n = 4 }, now) {
  if (!Number.isInteger(n) || n < PLATZ_MIN || n > PLATZ_MAX) n = 4;
  return { code, art, n: art === 'offen' ? OFFEN : n, phase: 'warten', partie: 0, sitze: [], lfd: 0, start: 0, begonnen: 0, G: null, rang: null, letzter: 0, ev: [], spaeter: [], ablauf: now + ZEIT.warten };
}
const frei = (T) => FIGUREN.filter((f) => !T.sitze.some((s) => s.figur === f));
export const menschen = (T) => T.sitze.filter((s) => !s.npc);
export const wirt = (T) => { const l = menschen(T).sort((a, b) => a.id - b.id); return (l.find((s) => s.da) || l[0])?.id ?? -1; };
const gesteuert = (s) => s.npc || s.auto || !s.da;                                  // Hier spielt gerade der Computer
const melde = (T, e) => { T.ev.push(e); };
const sitz = (T, now, extra) => ({ id: ++T.lfd, secret: '', figur: '', name: '', npc: false, da: false, gesehen: now, auto: false, faul: 0, bereit: false, wirft: 0, siege: 0, ...extra });

export function betritt(T, { figur, name } = {}, now) {
  const neu = sitz(T, now, { secret: geheim(), name: T.art === 'offen' ? '' : saubererName(name) }), nimmFigur = () => { const l = frei(T); neu.figur = l.includes(figur) ? figur : wahl(l); };
  if (T.phase === 'warten') {
    if (T.sitze.length >= (T.art === 'freunde' ? PLATZ_MAX : T.n)) return null; nimmFigur(); T.sitze.push(neu); T.n = Math.max(T.n, T.sitze.length);
    if (T.art === 'offen') T.start = now + (T.sitze.length >= T.n ? ZEIT.voll : ZEIT.suche); return neu;
  }
  if (T.phase === 'laeuft') {                                                       // Nachrücken: Ein Mensch übernimmt den Computer mit den wenigsten Karten
    const l = T.sitze.map((s, i) => i).filter((i) => i < T.G.n && T.sitze[i].npc).sort((a, b) => T.G.hand[a].length - T.G.hand[b].length);
    if (l.length) { const i = l.find((j) => T.sitze[j].figur === figur) ?? l[0]; neu.figur = T.sitze[i].figur; T.sitze[i] = neu; melde(T, { a: 'neu', p: i }); return neu; }
  }
  if (T.art !== 'freunde' || menschen(T).length >= PLATZ_MAX) return null;          // alle Plätze besetzt: unter Freunden ab der nächsten Runde dabei
  nimmFigur(); neu.bereit = true; T.sitze.push(neu); return neu;
}
export function starte(T, now, zaehle) {
  const leute = menschen(T), meister = T.sitze.some((s) => s.siege >= KRONEN); T.n = Math.max(PLATZ_MIN, T.n, leute.length);
  const computer = T.sitze.filter((s) => s.npc).slice(0, T.n - leute.length); T.sitze = T.sitze.filter((s) => !s.npc || computer.includes(s));   // dieselben Computer bleiben sitzen
  for (const s of T.sitze) Object.assign(s, { bereit: false, auto: false, faul: 0, siege: meister ? 0 : s.siege });
  while (T.sitze.length < T.n) T.sitze.push(sitz(T, now, { figur: wahl(frei(T)), npc: true, da: true }));
  if (!T.partie) mische(T.sitze); const G = T.G = neuesSpiel(T.n), i = T.sitze.findIndex((s) => s.id === T.letzter);
  Object.assign(G, { ab: now, bis: now + ZEIT.geben, naechst: i >= 0 ? i : ganz(T.n) });                                                         // Wer zuletzt verloren hat, fängt an
  Object.assign(T, { phase: 'laeuft', partie: T.partie + 1, start: 0, begonnen: now, rang: null, spaeter: [], ev: [], ablauf: now + ZEIT.spiel }); zaehle?.('gestartet');
}
const tut = (G, now, dauer, naechst) => { G.ph = 'tut'; G.ab = now; G.bis = now + dauer; G.naechst = naechst; };
const bedenk = (T, p) => (gesteuert(T.sitze[p]) ? zufall(ZEIT.denkAb, ZEIT.denkBis) : ZEIT.frist);
function dran(T, p, now) {
  const G = T.G; G.dran = p; G.zuege++;
  if (G.aussetzen) { G.aussetzen = false; melde(T, { a: 'setztaus', p }); return tut(G, now, ZEIT.aussetzen, (p + 1) % G.n); }
  G.ph = 'zug'; G.ab = now; G.bis = now + bedenk(T, p); G.zuSpaet = false; melde(T, { a: 'dran', p });
}
function nimm(T, p, n) {                                                            // Karten vom Stapel. Ist er zu klein, wird die Ablage neu gemischt
  const G = T.G; if (G.stapel.length < n && G.ablage.length > 1) { const oben = G.ablage.pop(); G.stapel.unshift(...mische(G.ablage)); G.ablage = [oben]; melde(T, { a: 'mischt' }); }
  const k = G.stapel.splice(-n).reverse(); G.hand[p].push(...k); G.mau[p] = false; G.offen = G.offen.filter((o) => o.p !== p); return k;
}
function lege(T, p, k, w, now, zaehle) {
  const G = T.G, hand = G.hand[p], r = wert(k); hand.splice(hand.indexOf(k), 1); G.ablage.push(k); G.wunsch = r === BUBE ? w : -1; if (r === SIEBEN) G.strafe += 2; if (r === ACHT) G.aussetzen = true;
  melde(T, { a: 'legt', p, k, w: G.wunsch, rest: hand.length, strafe: G.strafe }); const dauer = ZEIT.legen + (r === BUBE ? ZEIT.wunsch : 0);
  if (!hand.length) {
    G.sieger = p; G.ph = 'aus'; G.offen = []; T.sitze[p].siege++; T.phase = 'schluss'; T.start = now + dauer + 1700; melde(T, { a: 'sieg', p, meister: T.sitze[p].siege >= KRONEN }); zaehle?.('beendet'); return;
  }
  if (hand.length === 1) mauFaellig(T, p, now); else G.mau[p] = false;
  tut(G, now, dauer, (p + 1) % G.n);
}
function zieh(T, p, now) {
  const G = T.G, n = G.strafe || 1, strafe = G.strafe > 0, k = nimm(T, p, n), da = now + ZEIT.ziehen + k.length * ZEIT.jeKarte; if (strafe) G.geschluckt[p] += k.length; G.strafe = 0;
  melde(T, { a: 'zieht', p, n: k.length, k, strafe });
  if (!strafe && G.hand[p].some((x) => passt(G, x))) { G.ph = 'passt'; G.ab = da; G.bis = da + (G.zuSpaet ? 600 : bedenk(T, p)); } else tut(G, now, da - now, (p + 1) % G.n);
}
function ruft(T, p) { const G = T.G; G.mau[p] = true; G.offen = G.offen.filter((o) => o.p !== p); melde(T, { a: 'mau', p }); }
function mauFaellig(T, p, now) {                                                    // eine Karte übrig: gerufen oder vergessen?
  const G = T.G, s = T.sitze[p]; if (G.mau[p]) return; if (gesteuert(s) && !(s.npc && rnd() < ART[s.figur].vergisst)) return ruft(T, p);
  const da = now + ZEIT.legen, o = { p, ab: da, bis: da + ZEIT.mau, fang: null, selbst: s.npc && rnd() < 0.6 ? da + zufall(2300, 4400) : 0 }, l = [...Array(G.n).keys()].filter((q) => q !== p && T.sitze[q].npc);
  if (l.length) { const q = wahl(l); if (rnd() < ART[T.sitze[q].figur].merkt * (s.npc ? 0.3 : 1)) o.fang = { q, t: da + zufall(s.npc ? 2700 : 1800, 4400) }; }   // Ein Computer passt auf, untereinander sind sie gnädiger
  G.offen.push(o);
}
function ertappe(T, von, p) { const G = T.G; G.ertappt[von]++; G.vergessen[p]++; melde(T, { a: 'ertappt', von, p, k: nimm(T, p, 1) }); if (G.ph !== 'aus') G.bis += 900; }
const darfMau = (G, i) => G.dran === i && (G.ph === 'zug' || G.ph === 'passt') && G.hand[i].length === 2 && G.hand[i].some((k) => passt(G, k));

// Lässt den Tisch bis now weiterlaufen. true: Es hat sich etwas geändert.
export function schritt(T, now, zaehle) {
  if (T.phase === 'zu') return false; let neu = false;
  const wer = menschen(T), letzte = Math.max(0, ...wer.map((s) => (s.da ? now : s.gesehen)));
  if (T.art !== 'allein' && (now >= T.ablauf || !wer.length || now - letzte > (T.phase === 'warten' && T.art === 'freunde' ? ZEIT.warten : ZEIT.leer))) { T.phase = 'zu'; return true; }
  if (T.phase === 'warten') {
    if (T.art === 'offen') { const weg = T.sitze.length; T.sitze = T.sitze.filter((s) => s.da || now - s.gesehen < 9000); if (T.sitze.length !== weg) neu = true; if (T.start && now >= T.start && T.sitze.length) { starte(T, now, zaehle); return true; } }
    return neu;
  }
  if (T.phase === 'schluss') { if (now < T.start) return false; T.phase = 'ende'; T.start = 0; T.rang = rangliste(T.G); T.letzter = T.sitze[T.rang.at(-1)].id; T.ablauf = now + ZEIT.nachher; return true; }
  if (T.phase === 'ende') { if (!T.start || now < T.start) return false; T.sitze = T.sitze.filter((s) => s.npc || s.bereit); starte(T, now, zaehle); return true; }   // offene Runde: weiter mit denen, die wollen
  const G = T.G;
  for (let i = T.spaeter.length - 1; i >= 0; i--) if (now >= T.spaeter[i].t) { const w = T.spaeter.splice(i, 1)[0]; if (T.sitze[w.von].npc) { melde(T, { a: 'wirf', von: w.von, an: w.an, was: w.was }); neu = true; } }
  for (const o of [...G.offen]) {
    if (!G.offen.includes(o)) continue;
    if (o.fang && now >= o.fang.t) { if (T.sitze[o.fang.q].npc) ertappe(T, o.fang.q, o.p); else o.fang = null; neu = true; }
    else if (o.selbst && now >= o.selbst) { ruft(T, o.p); neu = true; }
    else if (now >= o.bis) { G.offen = G.offen.filter((x) => x !== o); neu = true; }   // Glück gehabt, keiner hat es gemerkt
  }
  for (let runde = 0; runde < 60 && now >= G.bis && T.phase === 'laeuft'; runde++) {
    const t = Math.max(G.bis, now - 3000), p = G.dran; neu = true;
    if (G.ph === 'gibt' || G.ph === 'tut') { dran(T, G.naechst, t); continue; }
    const s = T.sitze[p]; if (!gesteuert(s) && !G.zuSpaet) { G.zuSpaet = true; if (++s.faul >= 2) { s.auto = true; melde(T, { a: 'auto', p }); } }
    const z = denke(G, p, s.figur); if (z) lege(T, p, z.k, z.w, t, zaehle); else zieh(T, p, t);
  }
  return neu;
}
// Nächster Zeitpunkt, an dem sich ohne Zutun etwas ändert (0 = nichts geplant)
export function naechster(T) {
  if (T.phase === 'laeuft') return Math.min(T.G.bis, ...T.spaeter.map((w) => w.t), ...T.G.offen.map((o) => Math.min(o.bis, o.fang?.t ?? Infinity, o.selbst || Infinity)));
  return T.phase === 'schluss' || T.phase === 'ende' || T.phase === 'warten' && T.art === 'offen' ? T.start : 0;
}
// Nachricht von Platz i. true: Zustand hat sich geändert.
export function nachricht(T, i, m, now, zaehle) {
  const s = T.sitze[i]; if (!s || s.npc) return false; const G = T.G, spielt = T.phase === 'laeuft' && i < G.n, ich = spielt && G.dran === i && (G.ph === 'zug' || G.ph === 'passt');
  const wach = () => { s.faul = 0; if (!s.auto) return false; s.auto = false; if (ich) G.bis = Math.max(now, G.ab) + ZEIT.frist; melde(T, { a: 'wach', p: i }); return true; };
  switch (m.type) {
    case 'figur': if (T.phase !== 'warten' || !frei(T).includes(m.f)) return false; s.figur = m.f; return true;
    case 'plaetze': if (T.phase !== 'warten' || T.art !== 'freunde' || s.id !== wirt(T) || !Number.isInteger(m.n)) return false; T.n = Math.min(PLATZ_MAX, Math.max(PLATZ_MIN, T.sitze.length, m.n)); return true;
    case 'start':                                                                    // Wirt startet; in der offenen Runde nur, wer allein wartet
      if (T.phase === 'warten' ? (T.art === 'offen' ? T.sitze.length !== 1 : s.id !== wirt(T)) : !(T.phase === 'ende' && T.art === 'freunde' && s.id === wirt(T))) return false; starte(T, now, zaehle); return true;
    case 'bereit': {
      if (T.phase !== 'ende' || s.bereit) return false; s.bereit = true; const da = menschen(T).filter((x) => x.da);
      if (da.every((x) => x.bereit)) { T.sitze = T.sitze.filter((x) => x.npc || x.bereit || T.art === 'freunde'); starte(T, now, zaehle); } else if (T.art === 'offen' && !T.start) T.start = now + ZEIT.nochmal; return true;
    }
    case 'wach': return spielt && wach();
    case 'karte': {
      if (!spielt) return false; const auf = wach(); if (!ich || !G.hand[i].includes(m.k) || !passt(G, m.k)) return auf;
      lege(T, i, m.k, [0, 1, 2, 3].includes(m.w) ? m.w : wunschfarbe(G.hand[i].filter((k) => k !== m.k)), Math.max(now, G.ab - 500), zaehle); return true;
    }
    case 'zieh': { if (!spielt) return false; const auf = wach(); if (!ich || G.ph !== 'zug') return auf; zieh(T, i, now); return true; }
    case 'behalte': { if (!spielt) return false; const auf = wach(); if (!ich || G.ph !== 'passt') return auf; tut(G, now, 150, (i + 1) % G.n); return true; }
    case 'mau': case 'fang': {                                                       // Tipp auf die Katze: das eigene „Mau“ oder jemanden ertappen, der es vergessen hat
      if (!spielt) return false; const auf = wach(), eigen = G.offen.some((o) => o.p === i), o = G.offen.find((x) => x.p !== i);
      if (eigen || m.type === 'mau' && darfMau(G, i) && !G.mau[i]) { ruft(T, i); return true; } if (o) { ertappe(T, i, o.p); return true; } if (darfMau(G, i) && !G.mau[i]) { ruft(T, i); return true; } return auf;
    }
    case 'wirf': {
      const an = m.an; if (!spielt || !Number.isInteger(an) || an < 0 || an >= G.n || an === i || !WURFSACHEN.includes(m.was) || now < s.wirft) return false; s.wirft = now + ZEIT.werfen;
      if (m.was === 'wecker' && G.dran !== an) return false; melde(T, { a: 'wirf', von: i, an, was: m.was });
      if (T.sitze[an].npc && m.was !== 'wecker' && rnd() < 0.55) T.spaeter.push({ t: now + zufall(1300, 2600), von: an, an: i, was: m.was === 'blumen' ? 'blumen' : wahl(['tomate', 'torte']) });
      return true;
    }
    case 'weg':
      if (T.phase === 'warten' || i >= (G?.n ?? 0)) T.sitze.splice(i, 1);
      else { Object.assign(s, { npc: true, secret: '', name: '', auto: false, da: true, bereit: false, siege: 0 }); melde(T, { a: 'geht', p: i }); if (ich) G.bis = Math.min(G.bis, Math.max(now, G.ab) + 900); }
      if (!menschen(T).length) T.phase = 'zu'; return true;
  }
  return false;
}
// Verbindung eines Platzes kommt oder geht: Solange niemand da ist, spielt der Computer weiter.
export function anwesend(T, i, da, now) {
  const s = T.sitze[i], G = T.G; if (!s || s.npc || s.da === da) return false; s.da = da; s.gesehen = now;
  if (T.phase === 'laeuft' && G.dran === i && (G.ph === 'zug' || G.ph === 'passt')) G.bis = da ? Math.max(now, G.ab) + ZEIT.frist : Math.min(G.bis, Math.max(now, G.ab) + 2500);
  if (da) s.auto = false; return true;
}
// Der Tisch aus Sicht von Platz i: ohne Schlüssel und ohne Karten der anderen. Erst am Ende liegen alle Hände offen.
export function sicht(T, i, now) {
  const w = wirt(T), G = T.G;
  return { code: T.code, art: T.art, n: T.n, phase: T.phase, partie: T.partie, ich: i, now, start: T.start, wirt: T.sitze.findIndex((s) => s.id === w), rang: T.phase === 'ende' ? T.rang : null,
    sitze: T.sitze.map((s) => ({ figur: s.figur, name: s.name || NAMEN[s.figur], npc: s.npc, da: s.da, auto: s.auto, bereit: s.bereit, siege: s.siege })),
    spiel: G && { n: G.n, hand: G.hand[i] || [], zahl: G.hand.map((h) => h.length), ablage: G.ablage.slice(-4), stapel: G.stapel.length, wunsch: G.wunsch, strafe: G.strafe, dran: G.dran, ph: G.ph, ab: G.ab, bis: G.bis, mau: G.mau, offen: G.offen.map((o) => ({ p: o.p, ab: o.ab, bis: o.bis })), sieger: G.sieger,
      ertappt: G.ertappt, vergessen: G.vergessen, geschluckt: G.geschluckt, haende: G.sieger >= 0 ? G.hand : null } };
}
// Was gerade passiert ist, für Platz i: Gezogene Karten sieht nur, wer sie gezogen hat.
export const ereignisse = (ev, i) => ev.map((e) => (e.k?.length !== undefined && e.p !== i ? { ...e, k: undefined } : e));
