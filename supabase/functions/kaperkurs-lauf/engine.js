// Kaperkurs – Piratenduell, ohne DOM.
// Dein Schiff links, die Gegner rechts. Zielen durch Zurückziehen (Richtung und Kraft), die Kugel fliegt im Bogen,
// Wind treibt sie ab, der Gegner segelt hin und her. Gegnerkugeln holt die Kartätsche aus der Luft (antippen).
// Nach jedem Sieg eine von drei Beuten. Alle drei Duelle kommt die Flotte stärker und bei anderem Wetter zurück.
// Feste Takte (1/60 s), Zufall aus dem Startwert, keine Winkelfunktionen: gleiche Eingaben ergeben überall denselben Verlauf.

export const SIM_VERSION = 1;
export const DT = 1 / 60;
export const G = 900;                                   // Schwerkraft (Welt-Einheiten/s²); Welt: x nach rechts, y nach oben, Meer bei y = 0
export const VMIN = 260, VMAX = 1160;                   // Abschusstempo bei 0 % und 100 % Zug
export const SPIELER_X = 150;
export const MUENDUNG = { x: SPIELER_X + 78, y: 92 };
export const KUGEL_R = 9;
export const TAG_DUELLE = 9;                            // Tagesfahrt: neun Duelle für alle gleich
export const TAG_LIMIT = 60 * 60 * 20;                  // höchstens 20 Minuten
export const SINK_TAKTE = 80;
export const LEBEN = 100;

// Trefferflächen relativ zur Schiffsmitte (x) und zum Wasser (y)
export const RUMPF = { l: -90, r: 86, u: -14, o: 70 };
export const TAKEL = { l: -62, r: 50, u: 70, o: 215 };
export const KERN_BREIT = 72;                           // Deck zwischen den Kastellen; Bug und Heck zählen nur als Streifschuss
export const MITTE_BREIT = 34;                          // Einschlag höchstens 34 neben der Schiffsmitte (Hauptmast, Pulverkammer) = Volltreffer

// Gegner. hp Leben, nach Takten: ladung (Nachladen), flug (Flugzeit der Kugel); weite = segelt so weit um seine Mitte (die jedes Duell anders liegt); periode = einmal hin und zurück
export const GEGNER = [
  { name: 'Rotbart', hp: 70, ladung: 200, flug: 98, weite: 130, periode: 360, salve: 1, staerke: 12 },
  { name: 'Geisterbraut', hp: 80, ladung: 180, flug: 86, weite: 160, periode: 260, salve: 1, staerke: 13, geist: [160, 20, 80, 20] },
  { name: 'Goldkrone', hp: 140, ladung: 230, flug: 104, weite: 110, periode: 320, salve: 3, staerke: 11, boss: true }
];
export const WETTER = ['ruhig', 'nebel', 'sturm', 'nacht'];
export function wetterFuer(runde) { return runde < 4 ? WETTER[runde] : ['nebel', 'sturm', 'nacht'][(runde - 4) % 3]; }

// Beute: max = wie oft wählbar
export const BEUTE = {
  kugel: { name: 'Schwere Kugeln', text: '+25 % Schaden', max: 3 },
  lader: { name: 'Schnelllader', text: '15 % schneller nachladen', max: 3 },
  kart: { name: 'Kartätsche', text: 'Abwehr lädt 20 % schneller und trifft weiter', max: 2 },
  rohr: { name: 'Fernrohr', text: 'Zielhilfe zeigt mehr von der Flugbahn', max: 2 },
  zimmer: { name: 'Zimmermann', text: '+35 Leben und 10 mehr höchstens', max: 99 },
  brand: { name: 'Brandkugeln', text: 'Volltreffer setzen den Gegner in Brand', max: 2 },
  kette: { name: 'Kettenkugeln', text: 'Treffer bremsen den Gegner kurz aus', max: 1 },
  doppel: { name: 'Doppelladung', text: 'Jeder vierte Schuss fliegt doppelt', max: 1 },
  brief: { name: 'Kaperbrief', text: '+15 % Punkte, aber Gegner +15 % Leben', max: 2 }
};
const BEUTE_IDS = Object.keys(BEUTE);

// ---------------------------------------------------------------- Zufall (ganzzahlig, überall gleich)
function zufall(st) {
  let a = (st.rng = (st.rng + 0x6d2b79f5) | 0);
  a = Math.imul(a ^ (a >>> 15), 1 | a);
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
const zwischen = (st, a, b) => a + (b - a) * zufall(st);

// ---------------------------------------------------------------- Neues Spiel
export function neu(seed = (Math.random() * 2 ** 31) | 0, tag = false) {
  const st = {
    v: SIM_VERSION, seed: seed | 0, rng: seed | 0, tag: !!tag, t: 0, over: false, grund: '',
    phase: 'kampf', warte: 0, score: 0, hp: LEBEN, hpMax: LEBEN, duell: 0, runde: 0, versenkt: 0, dublonen: 0,
    laden: 0, kartLaden: 0, schuesse: 0, treffer: 0, voll: 0, abwehr: 0, serie: 0, besteSerie: 0,
    stufen: {}, schaden: 1, ladezeit: 66, kartzeit: 96, kartR: 70, vorschau: 20, punkteMal: 1, gegnerMal: 1,
    kugeln: [], treibgut: [], zuege: [], wahl: [], letzte: null, ev: [],
    g: null, wind: 0, wetter: 'ruhig'
  };
  naechstesDuell(st);
  return st;
}

function naechstesDuell(st) {
  st.duell++;
  st.runde = Math.floor((st.duell - 1) / 3);
  const art = (st.duell - 1) % 3, typ = GEGNER[art], r = st.runde;
  const hp = Math.round(typ.hp * (1 + 0.4 * r) * st.gegnerMal);
  const mitte = Math.round(zwischen(st, 690, 770));
  st.g = {
    art, name: typ.name, hp, hpMax: hp, x: mitte, bahn: [Math.max(560, mitte - typ.weite), Math.min(900, mitte + typ.weite)], uhr: Math.floor(zufall(st) * typ.periode), bremse: 0,
    ladung: Math.round(typ.ladung * Math.max(0.55, 1 - 0.08 * r)),
    naechster: 120 + Math.floor(zufall(st) * 30),
    salve: typ.salve + (r >= 1 ? 1 : 0) + (r >= 3 ? 1 : 0),
    fehler: Math.max(20, 78 - 12 * r),
    staerke: Math.min(38, typ.staerke + 3 * r),
    brand: 0, brandSchaden: 0, geistUhr: 0, wut: false, unversehrt: true, start: st.t
  };
  st.g.x = gegnerX(st);
  st.wetter = wetterFuer(r);
  st.wind = neuerWind(st);
  st.windUhr = 240;
  st.treibUhr = 260 + Math.floor(zufall(st) * 180);
  st.kugeln = []; st.treibgut = []; st.laden = Math.max(st.laden, 20);
  st.phase = 'kampf';
  st.ev.push({ t: 'duell', duell: st.duell, name: typ.name, boss: !!typ.boss, wetter: st.wetter, runde: r });
}

// Wind: nie ganz still, mit jeder Runde stärker
function neuerWind(st) {
  const wmax = Math.min(200, 90 + 35 * st.runde);
  return Math.round((zufall(st) < 0.5 ? -1 : 1) * zwischen(st, 0.25, 1) * wmax);
}

// ---------------------------------------------------------------- Bewegung des Gegners (Glättung ohne Winkelfunktionen)
function gegnerX(st, vorlauf = 0) {
  const g = st.g, typ = GEGNER[g.art], [a, b] = g.bahn, p = typ.periode * (g.wut ? 0.7 : 1);
  const u = ((g.uhr + vorlauf) % p) / p, w = u < 0.5 ? u * 2 : 2 - u * 2;   // hin und zurück
  const s = w * w * (3 - 2 * w);
  return a + (b - a) * s;
}
// Wo der Gegner in n Takten ist (ohne Bremse) – für Test-Bots
export const gegnerXNach = (st, n) => gegnerX(st, n);
// Geisterbraut: fest, verblasst, Geist (Kugeln fliegen durch), erscheint wieder
export function geistZustand(st) {
  const g = st.g, gz = GEGNER[g.art].geist;
  if (!gz) return { durch: false, alpha: 1 };
  const lang = st.runde >= 2 ? 30 : 0, len = gz[0] + gz[1] + gz[2] + lang + gz[3];
  const u = g.geistUhr % len;
  if (u < gz[0]) return { durch: false, alpha: 1 };
  if (u < gz[0] + gz[1]) { const f = (u - gz[0]) / gz[1]; return { durch: f > 0.5, alpha: 1 - 0.8 * f }; }
  if (u < gz[0] + gz[1] + gz[2] + lang) return { durch: true, alpha: 0.2 };
  const f = (u - gz[0] - gz[1] - gz[2] - lang) / gz[3];
  return { durch: f < 0.5, alpha: 0.2 + 0.8 * f };
}

// ---------------------------------------------------------------- Eingaben
// Schuss: vx, vy ganzzahlig in Welt-Einheiten/s (aus dem Zurückziehen)
export function kannSchiessen(st) { return st.phase === 'kampf' && !st.over && st.laden <= 0; }
export function schuss(st, vx, vy) {
  vx = Math.round(vx); vy = Math.round(vy);
  if (!kannSchiessen(st) || !(vx > 0) || vy < -300 || vx * vx + vy * vy > (VMAX + 2) * (VMAX + 2)) return false;
  st.zuege.push(['s', st.t, vx, vy]);
  st.schuesse++;
  st.laden = st.ladezeit;
  const nr = st.schuesse;
  st.kugeln.push({ von: 1, x: MUENDUNG.x, y: MUENDUNG.y, vx, vy, alter: 0, spur: [] });
  if (st.stufen.doppel && nr % 4 === 0) st.kugeln.push({ von: 1, x: MUENDUNG.x, y: MUENDUNG.y, vx: Math.round(vx * 0.94), vy: Math.round(vy * 1.05), alter: 0, spur: [], zwilling: true });
  st.ev.push({ t: 'schuss', x: MUENDUNG.x, y: MUENDUNG.y });
  return true;
}
// Abwehr: Tipp bei (x, y) in Welt-Koordinaten; trifft die nächste Gegnerkugel im Umkreis
export function kannAbwehren(st) { return st.phase === 'kampf' && !st.over && st.kartLaden <= 0; }
export function abwehr(st, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (!kannAbwehren(st) || Math.abs(x) > 5000 || Math.abs(y) > 5000) return false;
  st.zuege.push(['a', st.t, x, y]);
  st.kartLaden = st.kartzeit;
  let best = null, bd = st.kartR * st.kartR;
  for (const k of st.kugeln) {
    if (k.von !== -1 || k.alter < 0) continue;
    const dx = k.x - x, dy = k.y - y, d = dx * dx + dy * dy;
    if (d <= bd) { bd = d; best = k; }
  }
  if (best) {
    best.weg = true;
    st.abwehr++;
    punkte(st, 30);
    st.ev.push({ t: 'abwehr', x: best.x, y: best.y, p: Math.round(30 * st.punkteMal) });
  } else st.ev.push({ t: 'abwehrDaneben', x, y });
  return true;
}
// Beute wählen (0..2)
export function waehle(st, i) {
  if (st.phase !== 'beute' || !(i >= 0 && i < st.wahl.length)) return false;
  st.zuege.push(['w', st.t, i]);
  const id = st.wahl[i];
  st.stufen[id] = (st.stufen[id] || 0) + 1;
  if (id === 'kugel') st.schaden += 0.25;
  else if (id === 'lader') st.ladezeit = Math.round(st.ladezeit * 0.85);
  else if (id === 'kart') { st.kartzeit = Math.round(st.kartzeit * 0.8); st.kartR += 10; }
  else if (id === 'rohr') st.vorschau += 12;
  else if (id === 'zimmer') { st.hpMax += 10; st.hp = Math.min(st.hpMax, st.hp + 35); }
  else if (id === 'brief') { st.punkteMal += 0.15; st.gegnerMal += 0.15; }
  st.wahl = [];
  naechstesDuell(st);
  return true;
}
function beuteAuswahl(st) {
  const pool = BEUTE_IDS.filter((id) => (st.stufen[id] || 0) < BEUTE[id].max);
  const out = [];
  if (st.hp < st.hpMax * 0.6) { out.push('zimmer'); pool.splice(pool.indexOf('zimmer'), 1); }
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(zufall(st) * pool.length), 1)[0]);
  return out;
}

// ---------------------------------------------------------------- Punkte und Treffer
function punkte(st, n) { st.score += Math.round(n * st.punkteMal); }
export const serienFaktor = (serie) => 1 + 0.5 * Math.min(4, Math.floor(serie / 2));

function trifftSchiff(cx, x, y) {
  const r = KUGEL_R;
  if (x >= cx + RUMPF.l - r && x <= cx + RUMPF.r + r && y >= RUMPF.u - r && y <= RUMPF.o + r) return 'rumpf';
  if (x >= cx + TAKEL.l - r && x <= cx + TAKEL.r + r && y >= TAKEL.u && y <= TAKEL.o + r) return 'takel';
  return null;
}
function gegnerSchaden(st, n, x, y, art) {
  const g = st.g;
  if (st.phase !== 'kampf') return;
  g.hp = Math.max(0, g.hp - n);
  st.ev.push({ t: 'treffer', x, y, n, art });
  if (GEGNER[g.art].boss && !g.wut && g.hp < g.hpMax / 2) { g.wut = true; g.ladung = Math.round(g.ladung * 0.85); st.ev.push({ t: 'wut' }); }
  if (g.hp <= 0) versenkt(st);
}
function versenkt(st) {
  const g = st.g, boss = !!GEGNER[g.art].boss, sek = Math.floor((st.t - g.start) / 60);
  st.versenkt++;
  const basis = (200 + 100 * st.runde) * (boss ? 2 : 1), tempo = Math.max(0, 300 - 10 * sek), heil = g.unversehrt ? 200 : 0;
  punkte(st, basis + tempo + heil);
  st.dublonen += boss ? 50 : 20;
  st.hp = Math.min(st.hpMax, st.hp + 10);
  st.ev.push({ t: 'versenkt', x: g.x, boss, basis: Math.round(basis * st.punkteMal), tempo: Math.round(tempo * st.punkteMal), heil: Math.round(heil * st.punkteMal) });
  st.phase = 'sinkt'; st.warte = SINK_TAKTE;
  for (const k of st.kugeln) if (k.von === -1) k.weg = true;
}
function spielerTreffer(st, k) {
  const wo = trifftSchiff(SPIELER_X, k.x, k.y);
  if (!wo) return false;
  const n = wo === 'rumpf' ? st.g.staerke : Math.round(st.g.staerke * 0.6);
  st.hp = Math.max(0, st.hp - n);
  st.g.unversehrt = false;
  st.ev.push({ t: 'getroffen', x: k.x, y: k.y, n });
  if (st.hp <= 0) { st.phase = 'untergang'; st.warte = SINK_TAKTE; st.ev.push({ t: 'untergang' }); }
  return true;
}

// ---------------------------------------------------------------- Gegner feuert (genau berechneter Bogen plus Streuung)
function gegnerFeuert(st) {
  const g = st.g, typ = GEGNER[g.art];
  for (let i = 0; i < g.salve; i++) {
    const fehler = (zufall(st) + zufall(st) + zufall(st) - 1.5) * g.fehler * 1.15;
    const ziel = SPIELER_X + fehler + (i - (g.salve - 1) / 2) * 34;
    const T = (typ.flug + i * 9 + Math.floor(zufall(st) * 12)) / 60;
    const x0 = g.x - 74, y0 = 92, zy = 36;
    const vx = (ziel - x0 - 0.5 * st.wind * T * T) / T, vy = (zy - y0 + 0.5 * G * T * T) / T;
    st.kugeln.push({ von: -1, x: x0, y: y0, vx, vy, alter: -i * 14, spur: [] });
  }
  st.ev.push({ t: 'feuer', x: g.x - 74, y: 92, n: g.salve });
}

// ---------------------------------------------------------------- Ein Takt. Ereignisse landen in st.ev (die Oberfläche holt sie ab).
export function schritt(st) {
  if (st.over || st.phase === 'beute') return;
  st.t++;
  if (st.tag && st.t >= TAG_LIMIT) { ende(st, 'zeit'); return; }
  if (st.phase === 'sinkt' || st.phase === 'untergang') {
    if (--st.warte > 0) return;
    if (st.phase === 'untergang') { ende(st, 'gesunken'); return; }
    if (st.tag && st.duell >= TAG_DUELLE) { punkte(st, st.hp * 5); st.ev.push({ t: 'heimkehr', hp: st.hp }); ende(st, 'geschafft'); return; }
    st.wahl = beuteAuswahl(st); st.phase = 'beute'; st.ev.push({ t: 'beute' });
    return;
  }
  const g = st.g;
  if (st.laden > 0) st.laden--;
  if (st.kartLaden > 0) st.kartLaden--;
  // Wind: bei Sturm alle vier Sekunden Böen
  if (st.wetter === 'sturm' || st.runde >= 4) {
    if (--st.windUhr <= 0) { st.windUhr = 240; st.wind = neuerWind(st); st.ev.push({ t: 'boe', wind: st.wind }); }
  }
  // Gegner segelt, brennt, verblasst
  g.uhr += g.bremse > 0 ? 0.4 : 1; if (g.bremse > 0) g.bremse--;
  g.geistUhr++;
  g.x = gegnerX(st);
  if (g.brand > 0) { g.brand--; if (g.brand % 20 === 0) gegnerSchaden(st, g.brandSchaden, g.x, 60, 'brand'); if (st.phase !== 'kampf') return; }
  // Wer trödelt, wird beschossen: je länger das Duell, desto schneller lädt der Gegner, nach 25 s mit einer Kugel mehr
  const dauer = st.t - g.start;
  if (dauer === 1500) { g.salve++; st.ev.push({ t: 'ungeduldig', name: g.name }); }
  if (--g.naechster <= 0) { gegnerFeuert(st); g.naechster = Math.round(g.ladung * Math.max(0.5, 1 - dauer / 2400)) + Math.floor(zufall(st) * 40); }
  // Treibgut: Pulverfass nahe am Gegner, Schatztruhe in der Mitte
  if (--st.treibUhr <= 0) {
    st.treibUhr = 420 + Math.floor(zufall(st) * 240);
    const fass = zufall(st) < 0.6;
    const x = fass ? g.x - 150 - Math.floor(zufall(st) * 70) : 400 + Math.floor(zufall(st) * 200);
    st.treibgut.push({ art: fass ? 'fass' : 'truhe', x, v: (zufall(st) < 0.5 ? -1 : 1) * (8 + Math.floor(zufall(st) * 14)), leben: 540 });
  }
  for (const t of st.treibgut) { t.x += t.v * DT; t.leben--; }
  st.treibgut = st.treibgut.filter((t) => t.leben > 0 && !t.weg);
  // Kugeln
  const geist = geistZustand(st);
  for (const k of st.kugeln) {
    if (k.weg) continue;
    k.alter++;
    if (k.alter <= 0) continue;
    k.vx += st.wind * DT; k.vy -= G * DT;
    k.x += k.vx * DT; k.y += k.vy * DT;
    if (k.von === 1) {
      if (k.alter % 3 === 0) k.spur.push(Math.round(k.x), Math.round(k.y));
      // Treibgut
      for (const t of st.treibgut) {
        if (!t.weg && k.y < 46 && k.y > -6 && k.x > t.x - 30 && k.x < t.x + 30) {
          t.weg = true; k.weg = true;
          if (t.art === 'fass') {
            punkte(st, 60); st.ev.push({ t: 'fass', x: t.x, y: 20, p: Math.round(60 * st.punkteMal) });
            if (Math.abs(g.x - t.x) < 190) gegnerSchaden(st, Math.round(30 * st.schaden), g.x, 40, 'fass');
          } else { punkte(st, 150); st.dublonen += 25; st.ev.push({ t: 'truhe', x: t.x, y: 20, p: Math.round(150 * st.punkteMal) }); }
          break;
        }
      }
      if (k.weg) { st.letzte = { spur: k.spur, x: k.x, y: k.y }; if (st.phase !== 'kampf') break; continue; }
      const wo = geist.durch ? null : trifftSchiff(g.x, k.x, k.y);
      if (wo === 'takel') {                      // durchs Segel: kleiner Schaden, die Kugel fliegt weiter
        if (!k.takel) {
          k.takel = true;
          const p = Math.round(10 * st.punkteMal);
          punkte(st, 10);
          st.ev.push({ t: 'segel', x: k.x, y: k.y, p });
          gegnerSchaden(st, Math.round(3 * st.schaden), k.x, k.y, 'segel');
          if (st.phase !== 'kampf') break;
        }
      } else if (wo) {
        k.weg = true;
        st.treffer++; st.serie++; st.besteSerie = Math.max(st.besteSerie, st.serie);
        // Von oben aufs Deck = voller Schaden (mittschiffs Volltreffer); seitlich an die Bordwand, Bug oder Heck = Streifschuss
        const streif = k.y - k.vy * DT <= RUMPF.o + KUGEL_R || Math.abs(k.x - g.x) > KERN_BREIT, voll = !streif && Math.abs(k.x - g.x) <= MITTE_BREIT;
        if (voll) st.voll++;
        const n = Math.round((voll ? 32 : streif ? 4 : 16) * st.schaden);
        const p = Math.round((voll ? 100 : streif ? 10 : 50) * serienFaktor(st.serie));
        punkte(st, p);
        st.dublonen += voll ? 5 : 2;
        if (st.stufen.kette) g.bremse = 120;
        if (voll && st.stufen.brand) { g.brand = 180; g.brandSchaden = st.stufen.brand >= 2 ? 8 : 5; }
        st.letzte = { spur: k.spur, x: k.x, y: k.y, treffer: true };
        st.ev.push({ t: 'punkte', x: k.x, y: k.y, p: Math.round(p * st.punkteMal), voll, streif, serie: st.serie });
        gegnerSchaden(st, n, k.x, k.y, voll ? 'voll' : streif ? 'streif' : 'rumpf');
        if (st.phase !== 'kampf') break;
        continue;
      }
      if (k.y <= 0) {
        k.weg = true;
        if (!k.zwilling) st.serie = 0;
        st.letzte = { spur: k.spur, x: k.x, y: 0 };
        st.ev.push({ t: 'platsch', x: k.x, y: 0, durch: geist.durch && Math.abs(k.x - g.x) < 110 });
      } else if (k.x > 2200 || k.x < -600) k.weg = true;
    } else {
      if (spielerTreffer(st, k)) { k.weg = true; if (st.phase !== 'kampf') break; continue; }
      if (k.y <= 0) { k.weg = true; st.ev.push({ t: 'platsch', x: k.x, y: 0, gegner: true }); }
      else if (k.x < -600 || k.x > 2200) k.weg = true;
    }
  }
  st.kugeln = st.kugeln.filter((k) => !k.weg);
}

function ende(st, grund) { st.over = true; st.grund = grund; st.phase = 'ende'; st.ev.push({ t: 'ende', grund, score: st.score }); }

// Vorschau der eigenen Flugbahn (die ersten n Takte), für die Zielhilfe
export function vorschau(st, vx, vy, takte = st.vorschau) {
  const out = []; let x = MUENDUNG.x, y = MUENDUNG.y; vx = Math.round(vx); vy = Math.round(vy);
  for (let i = 1; i <= takte; i++) { vx += st.wind * DT; vy -= G * DT; x += vx * DT; y += vy * DT; if (i % 2 === 0) out.push(x, y); if (y < 0) break; }
  return out;
}
// Zug (Bildschirm: zurückziehen) → Abschuss. dx, dy in Bildpunkten (Start minus aktuell, y nach unten), voll = Pixel für 100 %
export function zugZuSchuss(dx, dy, voll) {
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < voll * 0.06 || dx <= 0) return null;
  const kraft = Math.min(1, len / voll), v = VMIN + kraft * (VMAX - VMIN);
  let ux = dx / len, uy = -dy / len;
  if (uy < -0.25) { uy = -0.25; ux = Math.sqrt(1 - uy * uy); }
  return { vx: Math.round(ux * v), vy: Math.round(uy * v), kraft };
}

// ---------------------------------------------------------------- Spielstand
export const SCHIFFE = [
  { name: 'Blauer Löwe', preis: 0 },
  { name: 'Rote Bandana', preis: 400 },
  { name: 'Grüner Spuk', preis: 1000 },
  { name: 'Goldene Krone', preis: 2000 }
];
export function ladeStand(json) {
  const leer = { v: 1, rekord: 0, spiele: 0, versenkt: 0, besteFahrt: 0, dublonen: 0, schiffe: [0], schiff: 0, musik: true, tag: 0, tagBest: 0 };
  let o; try { o = JSON.parse(json); } catch { return leer; }
  if (!o || typeof o !== 'object' || o.v !== 1) return leer;
  const n = (x, max) => (Number.isFinite(x) && x >= 0 ? Math.min(Math.floor(x), max) : 0);
  const schiffe = Array.isArray(o.schiffe) ? [...new Set([0, ...o.schiffe.filter((i) => Number.isInteger(i) && i >= 0 && i < SCHIFFE.length)])].sort() : [0];
  return {
    v: 1, rekord: n(o.rekord, 1e9), spiele: n(o.spiele, 1e7), versenkt: n(o.versenkt, 1e7), besteFahrt: n(o.besteFahrt, 1e5),
    dublonen: n(o.dublonen, 1e9), schiffe, schiff: schiffe.includes(o.schiff) ? o.schiff : 0, musik: o.musik !== false,
    tag: Number.isInteger(o.tag) && o.tag >= 20260101 && o.tag <= 29991231 ? o.tag : 0, tagBest: n(o.tagBest, 1e9)
  };
}

// ---------------------------------------------------------------- Tagesfahrt und Prüfung (Server spielt nach)
export function berlinTag(jetzt = new Date(), tage = 0) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(jetzt.getTime() + tage * 86400000));
  return Number(p.replace(/-/g, ''));
}
// Züge kompakt, mit ";" getrennt: s<Takte seit letztem Zug>.<vx>.<vy> · a<Takte>.<x>.<y> · w<Takte>.<Wahl>
export function kodiere(zuege) {
  let t0 = 0; const out = [];
  for (const z of zuege) { out.push(z[0] + (z[1] - t0) + '.' + z.slice(2).join('.')); t0 = z[1]; }
  return out.join(';');
}
export function dekodiere(text) {
  if (typeof text !== 'string' || text.length > 150000) return null;
  if (!text) return [];
  const z = []; let t = 0;
  for (const teil of text.split(';')) {
    const m = /^([saw])(\d{1,6})\.(-?\d{1,5})(?:\.(-?\d{1,5}))?$/.exec(teil);
    if (!m || (m[1] === 'w') !== (m[4] === undefined)) return null;
    t += Number(m[2]);
    if (t > TAG_LIMIT) return null;
    z.push(m[1] === 'w' ? ['w', t, Number(m[3])] : [m[1], t, Number(m[3]), Number(m[4])]);
  }
  return z;
}
export function pruefeLauf(lauf) {
  const z = dekodiere(lauf && lauf.zuege);
  if (!z) return { ok: false, grund: 'zuege' };
  const st = neu(lauf.seed | 0, true);
  let i = 0, schutz = 0;
  while (!st.over) {
    if (i < z.length && z[i][1] < st.t) return { ok: false, grund: 'zug' };
    while (i < z.length && z[i][1] === st.t) {
      const e = z[i++];
      const ok = e[0] === 's' ? schuss(st, e[2], e[3]) : e[0] === 'a' ? abwehr(st, e[2], e[3]) : waehle(st, e[2]);
      if (!ok) return { ok: false, grund: 'zug' };
    }
    if (st.phase === 'beute') { if (i >= z.length || z[i][0] !== 'w') return { ok: false, grund: 'beute' }; if (++schutz > 50) return { ok: false, grund: 'beute' }; continue; }
    st.ev.length = 0;
    schritt(st);
  }
  if (i < z.length) return { ok: false, grund: 'zuege' };
  if (st.score !== lauf.punkte) return { ok: false, grund: 'punkte' };
  return { ok: true, punkte: st.score, duelle: st.versenkt, takte: st.t, grund: st.grund };
}
