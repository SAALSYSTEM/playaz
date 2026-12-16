// Neonschwarm – Regeln ohne DOM: Schiff, Alien-Formationen, Sturzflüge, Bosse, Upgrades, Nova, Punkte.
// Fester Takt (60 Hz) und eigener Zufall mit Startwert: derselbe Startwert und dieselben Eingaben ergeben dasselbe Spiel.
// Das hält eine spätere geprüfte Tagesrangliste offen (Server spielt nach), ohne dass heute etwas davon nötig ist.

export const W = 360, H = 640, DT = 1 / 60, SIM_VERSION = 3;
export const LEVELS = 90;
// bild: Bossgrafik, bg: Hintergrund, neu: Gegner, den der Sektor einführt
export const SEKTOREN = [
  { name: 'Orion-Rand', boss: 'Schwarmmutter', farbe: '#8b5cf6', bild: 'mutter', bg: 'weltraum' },
  { name: 'Nebel von Vex', boss: 'Vex-Königin', farbe: '#14b8a6', bild: 'mutter', bg: 'weltraum' },
  { name: 'Schwarmkern', boss: 'Kernkaiserin', farbe: '#ef4444', bild: 'mutter', bg: 'weltraum' },
  { name: 'Eisring von Kryos', boss: 'Frostkoloss', farbe: '#38bdf8', bild: 'frost', bg: 'eis', neu: 'schild' },
  { name: 'Trümmerfeld', boss: 'Frostkoloss Mk II', farbe: '#f59e0b', bild: 'frost', bg: 'weltraum', neu: 'teiler' },
  { name: 'Sonnenkorona', boss: 'Sonnenschlund', farbe: '#f97316', bild: 'sonne', bg: 'glut', neu: 'minen' },
  { name: 'Leerenriss', boss: 'Glutschlund', farbe: '#a855f7', bild: 'sonne', bg: 'weltraum', neu: 'phantom' },
  { name: 'Kristallnebel', boss: 'Thronwächterin', farbe: '#22d3ee', bild: 'thron', bg: 'eis', neu: 'strahler' },
  { name: 'Schwarmthron', boss: 'Schwarmthron', farbe: '#ec4899', bild: 'thron', bg: 'glut', neu: 'brut' }
];
// Reihenfolge, in der die neuen Gegner dazukommen (Sektor 4–9, im Endlosmodus ab Welle 11 alle 5 Wellen einer)
export const NEUE = ['schild', 'teiler', 'minen', 'phantom', 'strahler', 'brut'];

// Alien-Arten: Lebenspunkte, Punkte, Trefferradius
export const ALIENS = {
  cyan: { name: 'Libelle', hp: 1, pts: 50, r: 14, w: 34 },
  red: { name: 'Stachler', hp: 1, pts: 80, r: 13, w: 32 },
  magenta: { name: 'Krabbe', hp: 3, pts: 120, r: 15, w: 36 },
  green: { name: 'Panzerkäfer', hp: 6, pts: 200, r: 16, w: 38 },
  schild: { name: 'Schildkäfer', hp: 4, pts: 220, r: 16, w: 40, schild: 5 },     // Schild schluckt gerade Schüsse
  teiler: { name: 'Teiler', hp: 3, pts: 150, r: 16, w: 38 },                     // platzt in zwei kleine
  teilchen: { name: 'Teilerhälfte', hp: 1, pts: 40, r: 9, w: 15 },
  minen: { name: 'Minenleger', hp: 3, pts: 160, r: 16, w: 40 },                  // legt Minen
  phantom: { name: 'Phantom', hp: 2, pts: 180, r: 15, w: 42 },                   // teleportiert sich
  strahler: { name: 'Strahler', hp: 5, pts: 250, r: 16, w: 42 },                 // Laser mit Warnlinie
  brut: { name: 'Brutmutter', hp: 8, pts: 300, r: 17, w: 42 },                  // heilt und setzt Drohnen aus
  brutling: { name: 'Brutdrohne', hp: 1, pts: 30, r: 9, w: 22 }
};

export const UPGRADES = {
  facher: { name: 'Fächerschuss', text: 'Ein Schuss mehr im Fächer', max: 4, icon: '✦' },
  tempo: { name: 'Schnellfeuer', text: 'Feuert 20 % schneller', max: 5, icon: '»' },
  plasma: { name: 'Plasma', text: 'Jeder Schuss trifft härter', max: 4, icon: '◆' },
  durch: { name: 'Durchschlag', text: 'Schüsse fliegen durch einen Gegner mehr', max: 2, icon: '➹' },
  drohne: { name: 'Drohne', text: 'Eine Begleitdrohne schießt mit', max: 2, icon: '◉' },
  rakete: { name: 'Raketen', text: 'Zielsuchende Raketen', max: 3, icon: '➶' },
  schild: { name: 'Schild +1', text: 'Ein Schildpunkt mehr (und aufgefüllt)', max: 3, icon: '⬡' },
  reparatur: { name: 'Reparatur', text: 'Schild ganz auffüllen', max: 99, icon: '✚' },
  nova: { name: 'Nova-Lader', text: 'Die Nova lädt schneller', max: 2, icon: '✺' },
  bonus: { name: 'Sternenstaub', text: '+1.000 Punkte', max: 99, icon: '★' }
};

const FACHER = [[0], [-3, 3], [-8, 0, 8], [-12, -4, 4, 12], [-16, -8, 0, 8, 16]];
const PLAYER_R = 9;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- Zufall (mulberry32)
export function zufall(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rnd(st) {
  st.r = (st.r + 0x6D2B79F5) | 0;
  let t = Math.imul(st.r ^ (st.r >>> 15), 1 | st.r);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- Level
// Kampagne: 3 Sektoren × 10 Level. Level 5 eines Sektors endet mit dem Wächter, Level 10 mit dem Sektor-Boss.
// Ab Sektor 4 bringt jeder Sektor einen neuen Gegner; die Grundschwierigkeit setzt bei 0,7 wieder ein und steigt bis 1,1.
export function grundstufe(n) { return n <= 30 ? (n - 1) / 29 : 0.7 + 0.4 * (n - 31) / 59; }
export function level(n) {
  const sektor = Math.floor((n - 1) / 10), i = ((n - 1) % 10) + 1;
  const d = grundstufe(n);
  const neu = Math.max(0, sektor - 2);
  const anzahl = 2 + (i >= 4 ? 1 : 0) + (i >= 8 ? 1 : 0);
  const wellen = [];
  for (let w = 0; w < anzahl; w++) wellen.push(welle(d + w * 0.03, w, n * 7919 + w * 31, sektor, neu, NEUE[neu - 1]));
  const boss = i === 10 ? { gross: true, sektor } : i === 5 ? { gross: false, sektor } : null;
  return { n, sektor, i, d, wellen, boss, name: SEKTOREN[sektor].name + ' ' + i };
}

// Endlos: Welle k wird stetig schwerer, alle 5 Wellen ein Wächter, alle 10 ein großer Boss.
export function endlosWelle(k) {
  const d = Math.min(2.5, (k - 1) / 20);
  const sektor = Math.floor((k - 1) / 10) % SEKTOREN.length;
  const neu = clamp(Math.floor((k - 6) / 5), 0, NEUE.length);
  if (k % 5 === 0) return { d, boss: { gross: k % 10 === 0, sektor, stufe: k, bild: ['mutter', 'frost', 'sonne', 'thron'][(k / 5 - 1) % 4] }, sektor };
  return { d, ...welle(d, k % 5, 104729 + k * 613, Math.min(sektor, 2), neu, NEUE[neu - 1]), sektor };
}

// Eine Formation: Reihen mit Alien-Arten, dazu Tempo, Sturzflug- und Schussrate.
function welle(d, w, seed, sektor, neu = 0, fokus = null) {
  const r = zufall(seed);
  const cols = d > 0.45 ? 7 : 6;
  const rows = clamp(2 + Math.floor(d * 2.6) + (w >= 1 ? 1 : 0), 2, 5);
  const reihen = [];
  for (let y = 0; y < rows; y++) {
    const reihe = [];
    const oben = y === 0, unten = y === rows - 1;
    for (let x = 0; x < cols; x++) {
      let t;
      const z = r();
      if (oben) t = d < 0.12 ? 'magenta' : z < 0.35 + d * 0.35 ? 'green' : 'magenta';
      else if (unten) t = z < 0.08 + d * 0.22 && d > 0.05 ? 'red' : 'cyan';
      else t = z < 0.18 + d * 0.2 ? 'red' : z < 0.55 + sektor * 0.08 ? 'magenta' : 'cyan';
      if (d < 0.04 && !oben) t = z < 0.85 ? 'cyan' : 'magenta';
      reihe.push(t);
    }
    reihen.push(reihe);
  }
  // Neue Gegner einstreuen: der Sektor-Neuling häufiger, die früheren seltener
  if (neu > 0) {
    const zahl = { strahler: 0, brut: 0 };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const z = r();
      let t = null;
      if (fokus && z < (fokus === 'minen' ? 0.13 : 0.22)) t = fokus;
      else if (z < 0.22 + 0.04 * neu) t = NEUE[Math.floor(r() * neu)];
      if (!t) continue;
      if ((t === 'strahler' || t === 'brut') && (y > 1 || zahl[t] >= 2)) continue;   // nur oben, höchstens zwei
      if (t === 'schild' && y === rows - 1) continue;
      if (t in zahl) zahl[t]++;
      reihen[y][x] = t;
    }
  }
  const extra = 1 + Math.max(0, d - 1.25) * 0.9;     // nur Endlos jenseits von Welle 26
  return {
    reihen,
    stil: r() < 0.5 ? 'seite' : 'oben',
    sturz: lerp(2.6, 0.85, clamp(d, 0, 1.25) / 1.25) / extra,
    schuss: lerp(1.9, 0.7, clamp(d, 0, 1.25) / 1.25) / extra,
    kugel: 150 + 95 * Math.min(d, 1.25) + 50 * Math.max(0, d - 1.25),
    tempo: 1 + 0.35 * Math.min(d, 1.25) + 0.15 * Math.max(0, d - 1.25)
  };
}

// ---------------------------------------------------------------- Neues Spiel
export function neu({ modus = 'level', lvl = 1, seed = 1, gott = false } = {}) {
  const st = {
    v: SIM_VERSION, modus, lvl, seed, r: seed | 0, gott,
    tick: 0, t: 0, phase: 'kampf', welleNr: 0, wellenGesamt: 0, def: null, sektor: 0,
    p: { x: W / 2, y: H - 90, hp: 3, maxHp: 3, inv: 0, feuer: 0, drohne: 0, rakete: 1.2 },
    up: { facher: 0, tempo: 0, plasma: 0, durch: 0, drohne: 0, rakete: 0, schild: 0, reparatur: 0, nova: 0, bonus: 0 },
    gegner: [], schuesse: [], kugeln: [], raketen: [], drops: [], boss: null,
    score: 0, combo: 0, letzterKill: -9, mult: 1, bestCombo: 0, kills: 0,
    nova: 0, novas: 0, overdrive: 0, treffer: 0, welleT: 0, start: 1.4,
    form: { t: 0 }, sturzT: 2, schussT: 1.5, ev: [], angebot: null, nextId: 1, bosseBesiegt: 0,
    minen: [], schildeGebrochen: 0
  };
  if (modus === 'level') {
    st.def = level(lvl);
    st.sektor = st.def.sektor;
    st.wellenGesamt = st.def.wellen.length + (st.def.boss ? 1 : 0);
  }
  starteWelle(st);
  // Ab Level 8 gibt es Startausrüstung: je 7 Level ein Upgrade mehr, vor der ersten Welle gewählt
  st.startWahl = modus === 'level' ? Math.min(5, Math.floor((lvl - 1) / 7)) : 0;
  if (st.startWahl > 0) { st.phase = 'wahl'; st.angebot = angebot(st); }
  return st;
}

function ev(st, t, extra) { st.ev.push(extra ? { t, ...extra } : { t }); }

function aktuelleWelle(st) {
  if (st.modus === 'endlos') return endlosWelle(st.welleNr + 1);
  const def = st.def;
  if (st.welleNr < def.wellen.length) return { ...def.wellen[st.welleNr], d: def.d };
  return { d: def.d, boss: def.boss, sektor: def.sektor, kugel: 150 + 95 * def.d };
}

function starteWelle(st) {
  const w = aktuelleWelle(st);
  const dd = Math.min(w.d, 1.25), mehr = Math.max(0, w.d - 1.25);
  st.w = { tempo: 1 + 0.35 * dd + 0.15 * mehr, kugel: 150 + 95 * dd + 50 * mehr, sturz: 2, schuss: 1.5, ...w };
  st.welleT = 0; st.form.t = 0;
  st.sektor = w.sektor ?? st.sektor;
  st.druck = druck(st);
  st.panzer = st.modus === 'endlos' ? 1 + 0.09 * st.welleNr : 1 + 1.0 * st.def.d + 0.15 * st.welleNr;
  st.sturzT = 2.5; st.schussT = 1.8; st.start = 1.4;
  st.gegner = []; st.boss = null;
  if (w.boss) {
    const b = w.boss, gross = b.gross;
    const stufe = st.modus === 'endlos' ? b.stufe : 0;
    let hp = gross ? (st.modus === 'endlos' ? 170 + 26 * stufe : 170 + 95 * b.sektor) : (st.modus === 'endlos' ? 80 + 16 * stufe : 75 + 45 * b.sektor);
    const s = gross ? 1 : 0.72;
    hp = Math.round(hp * (1 + 0.06 * ausbau(st)));
    const bild = b.bild || SEKTOREN[b.sektor].bild;
    const m = BOSSMASS[bild];
    st.boss = {
      gross, sektor: b.sektor, bild, x: W / 2, y: -160, w: m.w * s, h: m.h * s, kern: m.kern, hp, maxHp: hp, t: 0, rein: 2.6,
      phaseT: 0, a: 0, flash: 0, eskorte: gross ? 8 : 10, schuss: 0, d: w.d, spezial: 3
    };
    ev(st, 'bossAnflug', { gross });
    return;
  }
  const cols = w.reihen[0].length, rows = w.reihen.length;
  let i = 0;
  for (let y = 0; y < rows; y++) {
    const seite = y % 2 === 0 ? -1 : 1;
    for (let x = 0; x < cols; x++) {
      const typ = w.reihen[y][x], A = ALIENS[typ];
      const g = {
        id: st.nextId++, typ, hp: Math.round(A.hp * st.panzer), maxHp: Math.round(A.hp * st.panzer), sx: x - (cols - 1) / 2, sy: y,
        x: -60, y: -60, zustand: 'warten', warte: 0.35 + y * 1.0 + x * 0.1 + (w.stil === 'oben' ? (x % 2) * 0.05 : 0),
        t: 0, seite: w.stil === 'oben' ? (x < cols / 2 ? -1 : 1) : seite, stil: w.stil, flash: 0, schuesse: 0
      };
      if (typ === 'schild') g.schild = g.maxSchild = Math.round(A.schild * st.panzer);
      // Zeitgeber der Sonderfähigkeiten, versetzt, damit nicht alle gleichzeitig loslegen
      if (typ === 'minen' || typ === 'phantom' || typ === 'strahler' || typ === 'brut') g.faehig = 3 + rnd(st) * 4;
      st.gegner.push(g);
      i++;
    }
  }
}

// Bossgrafiken: Größe in der Welt und Lage des leuchtenden Kerns (Anteil der Höhe, von der Mitte aus)
const BOSSMASS = {
  mutter: { w: 290, h: 195, kern: -0.06 },
  frost: { w: 300, h: 195, kern: -0.045 },
  sonne: { w: 296, h: 196, kern: -0.05 },
  thron: { w: 296, h: 196, kern: -0.03 }
};

// Wie stark das Schiff schon ausgebaut ist (Reparatur und Sternenstaub zählen nicht)
function ausbau(st) { let n = 0; for (const k of ['facher', 'tempo', 'plasma', 'durch', 'drohne', 'rakete', 'schild', 'nova']) n += st.up[k]; return n; }
// Druck: je mehr Upgrades, desto öfter Sturzflüge und Schüsse – der Schwarm wächst mit
function druck(st) { return 1 + 0.09 * ausbau(st); }

function slot(st, g) {
  const f = st.form.t;
  const atem = 1 + 0.05 * Math.sin(f * 1.3);
  return { x: W / 2 + Math.sin(f * 0.7) * 20 + g.sx * 44 * atem, y: 92 + g.sy * 38 * (1 + 0.03 * Math.sin(f * 1.3)) };
}

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
  };
}

// ---------------------------------------------------------------- Ein Takt
// inp: { x, y } Ziel für das Schiff (oder null), nova: true löst die Nova aus.
export function step(st, inp = {}) {
  if (st.phase !== 'kampf') return st;
  st.tick++; st.t += DT;
  const p = st.p;
  if (st.start > 0) st.start -= DT;

  // Schiff
  if (inp && Number.isFinite(inp.x) && Number.isFinite(inp.y)) {
    const tx = clamp(inp.x, 16, W - 16), ty = clamp(inp.y, H * 0.42, H - 28);
    const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy), max = 1150 * DT;
    if (dist <= max) { p.x = tx; p.y = ty; } else { p.x += dx / dist * max; p.y += dy / dist * max; }
  }
  if (p.inv > 0) p.inv -= DT;
  if (st.overdrive > 0) st.overdrive -= DT;
  if (st.t - st.letzterKill > 1.5 && st.combo) { st.combo = 0; st.mult = 1; }

  if (inp && inp.nova && st.nova >= 1) nova(st);

  feuern(st);
  bewegeSchuesse(st);
  if (st.start <= 0 || st.boss) gegnerTakt(st);
  if (st.boss) bossTakt(st);
  kugelTakt(st);
  minenTakt(st);
  dropTakt(st);
  treffer(st);
  pruefeWelle(st);
  return st;
}

function feuern(st) {
  const p = st.p, u = st.up;
  const od = st.overdrive > 0;
  p.feuer -= DT;
  if (p.feuer <= 0) {
    p.feuer += 0.2 * Math.pow(0.87, u.tempo) * (od ? 0.55 : 1);
    if (p.feuer < 0) p.feuer = 0;
    const dmg = 1 + 0.35 * u.plasma;
    const winkel = FACHER[u.facher];
    for (const deg of winkel) {
      const a = deg * Math.PI / 180;
      const off = winkel.length === 2 ? deg * 2.3 : deg * 0.6;
      // Fächer: die Seitenschüsse treffen nur halb so hart (sonst schmilzt alles)
      const seite = winkel.length === 1 || (winkel.length % 2 === 1 && deg === 0) ? 1 : winkel.length === 2 ? 0.75 : 0.5;
      st.schuesse.push({ x: p.x + off, y: p.y - 22, vx: Math.sin(a) * 600, vy: -Math.cos(a) * 600, dmg: dmg * seite, durch: u.durch, hit: [], art: od ? 'od' : 'n' });
    }
    ev(st, 'schuss');
  }
  if (u.drohne) {
    p.drohne -= DT;
    if (p.drohne <= 0) {
      p.drohne = 0.34;
      for (let i = 0; i < u.drohne; i++) {
        const dx = (i === 0 ? -1 : 1) * 36;
        st.schuesse.push({ x: p.x + dx, y: p.y - 4, vx: 0, vy: -560, dmg: 0.7 + 0.2 * u.plasma, durch: 0, hit: [], art: 'd' });
      }
    }
  }
  if (u.rakete) {
    p.rakete -= DT;
    if (p.rakete <= 0) {
      p.rakete = 2.4 - 0.5 * u.rakete;
      const n = u.rakete >= 3 ? 2 : 1;
      for (let i = 0; i < n; i++) st.raketen.push({ x: p.x + (i ? 14 : -14), y: p.y - 8, a: -Math.PI / 2 + (i ? 0.5 : -0.5), v: 260, leben: 3, ziel: 0 });
      ev(st, 'rakete');
    }
  }
}

function bewegeSchuesse(st) {
  for (const s of st.schuesse) { s.x += s.vx * DT; s.y += s.vy * DT; }
  st.schuesse = st.schuesse.filter((s) => s.y > -20 && s.x > -20 && s.x < W + 20 && !s.weg);
  for (const m of st.raketen) {
    m.leben -= DT;
    let ziel = st.gegner.find((g) => g.id === m.ziel && g.zustand !== 'warten' && g.hp > 0);
    if (!ziel) {
      let best = null, bd = 1e9;
      for (const g of st.gegner) { if (g.zustand === 'warten' || g.y < 0) continue; const dd = (g.x - m.x) ** 2 + (g.y - m.y) ** 2; if (dd < bd) { bd = dd; best = g; } }
      ziel = best; m.ziel = best ? best.id : 0;
    }
    let tx = null, ty = null;
    if (ziel) { tx = ziel.x; ty = ziel.y; } else if (st.boss && st.boss.rein <= 0) { tx = st.boss.x; ty = st.boss.y; }
    if (tx !== null) {
      const want = Math.atan2(ty - m.y, tx - m.x);
      let da = want - m.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      m.a += clamp(da, -5 * DT, 5 * DT);
    }
    m.v = Math.min(420, m.v + 300 * DT);
    m.x += Math.cos(m.a) * m.v * DT; m.y += Math.sin(m.a) * m.v * DT;
  }
  st.raketen = st.raketen.filter((m) => m.leben > 0 && !m.weg && m.y > -40 && m.y < H + 40 && m.x > -40 && m.x < W + 40);
}

function zielKugel(st, x, y, speed, streu = 0) {
  const p = st.p;
  const a = Math.atan2(p.y - y, p.x - x) + streu;
  st.kugeln.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 5 });
}
function kugel(st, x, y, a, speed, r = 5) { st.kugeln.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r }); }

function gegnerTakt(st) {
  const w = st.w;
  st.form.t += DT; st.welleT += DT;
  const p = st.p;
  const inForm = [];
  for (const g of st.gegner) {
    g.t += DT;
    if (g.flash > 0) g.flash -= DT;
    if (g.faehig !== undefined && (g.zustand === 'form' || g.zustand === 'sturz') && g.y > 20 && !st.boss) faehigkeit(st, g);
    if (g.zustand === 'blink') {
      // Phantom: kurz unsichtbar, dann am Schimmer wieder da und gleich im Sturzflug
      if (g.t >= 0.6) { g.x = g.zx; g.y = g.zy; sturz(st, g); ev(st, 'auftauchen', { x: g.x, y: g.y }); }
      continue;
    }
    if (g.zustand === 'warten') {
      g.warte -= DT;
      if (g.warte <= 0) {
        g.zustand = 'rein'; g.t = 0;
        if (g.stil === 'oben') g.p0 = { x: W / 2 + g.seite * 30, y: -40 };
        else g.p0 = { x: g.seite < 0 ? -40 : W + 40, y: 70 };
      }
      continue;
    }
    if (g.zustand === 'rein') {
      const dauer = 1.9 / w.tempo, s = slot(st, g);
      const k = Math.min(1, g.t / dauer);
      let c1, c2;
      if (g.stil === 'oben') { c1 = { x: W / 2 + g.seite * 150, y: H * 0.55 }; c2 = { x: W / 2 - g.seite * 40, y: H * 0.62 }; }
      else { c1 = { x: g.seite < 0 ? W * 0.8 : W * 0.2, y: H * 0.52 }; c2 = { x: g.seite < 0 ? W * 0.12 : W * 0.88, y: H * 0.34 }; }
      const q = bezier(g.p0, c1, c2, s, k);
      g.x = q.x; g.y = q.y;
      if (k >= 1) { g.zustand = 'form'; g.t = 0; }
      continue;
    }
    if (g.zustand === 'form') {
      const s = slot(st, g); g.x = s.x; g.y = s.y; inForm.push(g);
      continue;
    }
    if (g.zustand === 'sturz') {
      const vy = (STURZ[g.typ] || 175) * w.tempo;
      if (g.typ === 'red' || g.typ === 'brutling') {
        const dx = p.x - g.x;
        g.vx = clamp((g.vx || 0) + clamp(dx, -1, 1) * (g.typ === 'red' ? 420 : 300) * DT, -170, 170);
        if (g.y > p.y) g.vx *= 0.98;
        g.x += g.vx * DT;
      } else if (g.typ === 'teilchen') {
        g.x = clamp(g.x + g.vx * DT, 8, W - 8);
      } else {
        const e = Math.min(1, g.t / 1.3);
        g.x = g.x0 + (g.zx - g.x0) * e * e * (3 - 2 * e) + g.amp * Math.sin(g.t * 3.1);
      }
      g.y += vy * DT;
      if ((g.typ === 'magenta' && (g.schuesse === 0 && g.t > 0.35 || g.schuesse === 1 && g.t > 1.0)) || (g.typ === 'green' && g.schuesse === 0 && g.t > 0.5)) {
        g.schuesse++;
        if (g.y < p.y - 60) {
          if (g.typ === 'green') for (const s of [-0.28, 0, 0.28]) zielKugel(st, g.x, g.y + 10, w.kugel * 0.9, s);
          else zielKugel(st, g.x, g.y + 10, w.kugel);
          ev(st, 'gegnerSchuss');
        }
      }
      if (g.y > H + 30) {
        if (g.eskorte) { g.weg = true; continue; }
        g.zustand = 'zurueck'; g.y = -30; g.x = clamp(g.x, 20, W - 20); g.t = 0;
      }
      continue;
    }
    if (g.zustand === 'zurueck') {
      const s = slot(st, g);
      const dx = s.x - g.x, dy = s.y - g.y, d = Math.hypot(dx, dy), v = 230 * w.tempo * DT;
      if (d <= v) { g.zustand = 'form'; g.x = s.x; g.y = s.y; } else { g.x += dx / d * v; g.y += dy / d * v; }
    }
  }
  st.gegner = st.gegner.filter((g) => !g.weg);
  if (st.boss) return;

  // Sturzflüge
  const wenige = st.gegner.length <= 6;
  st.sturzT -= DT * (st.welleT > 40 ? 3 : 1) * (wenige ? 1.6 : 1);
  if (st.sturzT <= 0 && inForm.length) {
    st.sturzT = w.sturz / st.druck * (0.75 + rnd(st) * 0.5);
    const gruppe = st.welleT > 8 && rnd(st) < 0.25 + Math.min(st.w.d, 1) * 0.3 ? 2 : 1;
    for (let n = 0; n < gruppe && inForm.length; n++) {
      // Panzerkäfer stürzen selten
      let idx = Math.floor(rnd(st) * inForm.length);
      if (['green', 'strahler', 'brut'].includes(inForm[idx].typ) && rnd(st) < 0.6) idx = Math.floor(rnd(st) * inForm.length);
      const g = inForm.splice(idx, 1)[0];
      if (g.laser) continue;
      sturz(st, g);
    }
  }
  // Schüsse aus der Formation
  st.schussT -= DT;
  if (st.schussT <= 0) {
    st.schussT = w.schuss / st.druck * (0.7 + rnd(st) * 0.6);
    // ab mittlerer Stufe schießen auch Libellen und Stachler aus der Formation
    const schuetzen = inForm.filter((g) => g.typ === 'magenta' || g.typ === 'green' || (w.d > 0.5 && rnd(st) < 0.3));
    if (schuetzen.length && st.kugeln.length < 70) {
      const g = schuetzen[Math.floor(rnd(st) * schuetzen.length)];
      if (g.typ === 'green' && w.d > 0.4) for (const s of [-0.22, 0, 0.22]) zielKugel(st, g.x, g.y + 12, w.kugel * 0.85, s);
      else zielKugel(st, g.x, g.y + 12, w.kugel);
      ev(st, 'gegnerSchuss');
    }
  }
}

// Sturzflug-Tempo je Art (Pixel je Sekunde vor dem Wellentempo)
const STURZ = { red: 235, green: 120, magenta: 145, cyan: 175, schild: 135, teiler: 160, teilchen: 215, minen: 125, phantom: 190, strahler: 115, brut: 105, brutling: 150 };

// Sonderfähigkeiten der neuen Gegner
function faehigkeit(st, g) {
  const p = st.p;
  if (g.laser) {
    g.laser.t += DT;
    if (g.laser.t >= 1.75) g.laser = null;
    else if (g.laser.t >= 1.05 && !g.laser.an) { g.laser.an = true; ev(st, 'laser', { x: g.x }); }
    return;
  }
  g.faehig -= DT * st.druck;
  if (g.faehig > 0) return;
  const d = Math.min(st.w.d, 1.25);
  if (g.typ === 'minen') {
    st.minen.push({ x: g.x, y: g.y + 14, vy: 50 + 25 * d, hp: 2, t: 0 });
    g.faehig = 3 + rnd(st) * 1.6;
    ev(st, 'mine', { x: g.x, y: g.y });
  } else if (g.typ === 'phantom') {
    if (g.zustand !== 'form') { g.faehig = 1; return; }
    g.zustand = 'blink'; g.t = 0;
    g.zx = clamp(p.x + (rnd(st) - 0.5) * 170, 30, W - 30); g.zy = 140 + rnd(st) * 110;
    g.faehig = 5 + rnd(st) * 3;
    ev(st, 'blink', { x: g.x, y: g.y, zx: g.zx, zy: g.zy });
  } else if (g.typ === 'strahler') {
    const aktiv = st.gegner.filter((o) => o.laser).length;
    if (g.zustand !== 'form' || aktiv >= 2) { g.faehig = 1; return; }
    g.laser = { t: 0, an: false };
    g.faehig = 5.5 + rnd(st) * 3;
    ev(st, 'laserLaden', { x: g.x, y: g.y });
  } else if (g.typ === 'brut') {
    g.brutZ = (g.brutZ || 0) + 1;
    if (g.brutZ % 2) {
      let n = 0;
      for (const o of st.gegner) if (o !== g && !o.weg && o.hp < o.maxHp && (o.x - g.x) ** 2 + (o.y - g.y) ** 2 < 90 * 90) { o.hp = Math.min(o.maxHp, o.hp + Math.max(1, o.maxHp * 0.3)); n++; }
      if (n) ev(st, 'heilen', { x: g.x, y: g.y });
    } else {
      for (const sx of [-1, 1]) st.gegner.push({ id: st.nextId++, typ: 'brutling', hp: 1, maxHp: 1, sx: 0, sy: 0, x: g.x + sx * 14, y: g.y + 12, zustand: 'sturz', t: 0, flash: 0, schuesse: 0, eskorte: true, vx: sx * 80 });
      ev(st, 'brut', { x: g.x, y: g.y });
    }
    g.faehig = 3.4 + rnd(st) * 1.6;
  }
}

function minenTakt(st) {
  for (const m of st.minen) { m.y += m.vy * DT; m.t += DT; }
  st.minen = st.minen.filter((m) => !m.weg && m.y < H + 20);
}

function sturz(st, g) {
  g.zustand = 'sturz'; g.t = 0; g.schuesse = 0; g.vx = 0;
  g.x0 = g.x; g.zx = clamp(st.p.x + (rnd(st) - 0.5) * 80, 30, W - 30);
  g.amp = (g.typ === 'cyan' ? 50 : 30) * (rnd(st) < 0.5 ? -1 : 1);
  ev(st, 'sturz', { typ: g.typ });
}

function bossTakt(st) {
  const b = st.boss, w = st.w;
  b.t += DT;
  if (b.flash > 0) b.flash -= DT;
  if (b.rein > 0) {
    b.rein -= DT;
    const k = 1 - Math.max(0, b.rein) / 2.6;
    b.y = lerp(-160, 150, 1 - (1 - k) * (1 - k));
    return;
  }
  const s = b.gross ? 1 : 0.72;
  b.x = W / 2 + Math.sin(b.t * 0.55) * (W / 2 - b.w / 2 - 6);
  b.y = 150 + Math.sin(b.t * 0.9) * 14;
  const wut = b.hp < b.maxHp * 0.5;
  const zyklus = b.t % 7;
  const v = w.kugel;
  b.schuss -= DT * st.druck;
  const gx = b.w * 0.27, gy = b.y + b.h * 0.28, ky = b.y + b.kern * b.h;
  if (zyklus < 2.4) {
    if (b.schuss <= 0) {
      b.schuss = wut ? 0.6 : 0.8;
      const n = 7 + 2 * b.sektor + (b.gross ? 2 : 0), spread = 1.7;
      const seite = Math.floor(b.t / 0.8) % 2 ? -1 : 1;
      for (let i = 0; i < n; i++) kugel(st, b.x + seite * gx, gy, Math.PI / 2 - spread / 2 + spread * i / (n - 1), v * 0.85);
      ev(st, 'gegnerSchuss');
    }
  } else if (zyklus < 4.4) {
    if (b.schuss <= 0) {
      b.schuss = wut ? 0.2 : 0.3;
      zielKugel(st, b.x, b.y + b.h * 0.1, v * 1.05);
      ev(st, 'gegnerSchuss');
    }
  } else if (b.bild === 'frost') {
    // Eisring: langsame, große Splitter rundherum
    if (b.schuss <= 0) {
      b.schuss = wut ? 0.7 : 1.0;
      const n = b.gross ? 16 : 12, off = b.a += 0.2;
      for (let i = 0; i < n; i++) kugel(st, b.x, ky, off + i * Math.PI * 2 / n, v * 0.55, 7);
      ev(st, 'gegnerSchuss');
    }
  } else if (b.bild === 'sonne') {
    // Glutstrahl: schwenkender Strom aus dem Maul
    if (b.schuss <= 0) {
      b.schuss = wut ? 0.05 : 0.075;
      kugel(st, b.x, b.y + b.h * 0.18, Math.PI / 2 + Math.sin(b.t * (wut ? 4.2 : 3.2)) * 0.95, v * 0.9);
    }
  } else if (wut || b.gross) {
    if (b.schuss <= 0) {
      b.schuss = wut ? 0.07 : 0.11;
      b.a += 0.42;
      kugel(st, b.x, ky, Math.PI / 2 + Math.sin(b.a) * 1.1, v * 0.8);
      if ((wut && b.gross) || b.bild === 'thron') kugel(st, b.x, ky, Math.PI / 2 - Math.sin(b.a) * 1.1, v * 0.8);
    }
  }
  // Sonnenschlund lässt aus den Flanken Minen fallen
  if (b.bild === 'sonne') {
    b.spezial -= DT;
    if (b.spezial <= 0) { b.spezial = wut ? 2.2 : 3.2; for (const sx of [-1, 1]) st.minen.push({ x: b.x + sx * b.w * 0.38, y: b.y + b.h * 0.2, vy: 70, hp: 2, t: 0 }); ev(st, 'mine', { x: b.x, y: b.y }); }
  }
  b.eskorte -= DT;
  if (b.eskorte <= 0) {
    b.eskorte = wut ? 6 : 9;
    const art = b.bild === 'thron' ? 'brutling' : b.bild === 'frost' && rnd(st) < 0.5 ? 'teilchen' : 'red';
    for (const sx of [-1, 1]) {
      const g = { id: st.nextId++, typ: art, hp: 1, maxHp: 1, sx: 0, sy: 0, x: b.x + sx * b.w * 0.4, y: b.y + 20 * s, zustand: 'sturz', t: 0, flash: 0, schuesse: 0, eskorte: true, vx: sx * 60 };
      st.gegner.push(g);
    }
    ev(st, 'sturz', { typ: 'red' });
  }
}

function kugelTakt(st) {
  for (const k of st.kugeln) { k.x += k.vx * DT; k.y += k.vy * DT; }
  st.kugeln = st.kugeln.filter((k) => k.y < H + 20 && k.y > -40 && k.x > -20 && k.x < W + 20 && !k.weg);
}

function dropTakt(st) {
  const p = st.p;
  for (const d of st.drops) {
    d.y += 95 * DT; d.t += DT;
    if ((d.x - p.x) ** 2 + (d.y - p.y) ** 2 < 30 * 30) {
      d.weg = true; st.overdrive = 6.5; ev(st, 'powerup', { x: d.x, y: d.y });
    }
  }
  st.drops = st.drops.filter((d) => !d.weg && d.y < H + 20);
}

function punkte(st, n, x, y) {
  const v = Math.round(n * st.mult);
  st.score += v;
  return v;
}

function toetung(st, g, x, y) {
  g.weg = true; g.hp = 0;
  st.kills++;
  st.combo++; st.letzterKill = st.t;
  st.bestCombo = Math.max(st.bestCombo, st.combo);
  const alt = st.mult;
  st.mult = 1 + Math.min(4, Math.floor(st.combo / 8));
  const pts = punkte(st, ALIENS[g.typ].pts * (g.zustand === 'sturz' ? 1.5 : 1), x, y);
  st.nova = Math.min(1, st.nova + 0.045 * (1 + 0.45 * st.up.nova));
  ev(st, 'kill', { x: g.x, y: g.y, typ: g.typ, pts });
  if (st.mult > alt) ev(st, 'kombo', { mult: st.mult, x: g.x, y: g.y });
  if (!st.drops.length && st.overdrive <= 0 && !g.eskorte && rnd(st) < 0.045) st.drops.push({ x: g.x, y: g.y, t: 0 });
  if (g.typ === 'teiler') {
    const hp = Math.max(1, Math.round(st.panzer));
    for (const sx of [-1, 1]) st.gegner.push({ id: st.nextId++, typ: 'teilchen', hp, maxHp: hp, sx: 0, sy: 0, x: g.x + sx * 8, y: g.y, zustand: 'sturz', t: 0, flash: 0, schuesse: 0, eskorte: true, vx: sx * 115 });
    ev(st, 'teilen', { x: g.x, y: g.y });
  }
}

function schaden(st, g, dmg) {
  g.hp -= dmg; g.flash = 0.08;
  if (g.hp <= 0.0001) toetung(st, g, g.x, g.y);
  else ev(st, 'treffer', { x: g.x, y: g.y });
}

function bossSchaden(st, dmg, x, y) {
  const b = st.boss;
  if (!b || b.rein > 0 || b.hp <= 0) return;
  const kern = (x - b.x) ** 2 + (y - (b.y + b.kern * b.h)) ** 2 < (b.w * 0.11) ** 2;
  const d = dmg * (kern ? 1.6 : 1);
  b.hp -= d; b.flash = 0.06;
  st.nova = Math.min(1, st.nova + 0.0035 * d * (1 + 0.45 * st.up.nova));
  ev(st, kern ? 'kern' : 'bossTreffer', { x, y });
  if (b.hp <= 0) {
    b.hp = 0;
    const pts = punkte(st, (b.gross ? 5000 : 2500) * (1 + b.sektor * 0.5), b.x, b.y);
    st.bosseBesiegt++;
    for (const g of st.gegner) { g.weg = true; ev(st, 'kill', { x: g.x, y: g.y, typ: g.typ, pts: 0 }); }
    st.gegner = [];
    for (const k of st.kugeln) ev(st, 'kugelWeg', { x: k.x, y: k.y });
    st.kugeln = []; st.minen = [];
    ev(st, 'bossTot', { x: b.x, y: b.y, gross: b.gross, pts, bild: b.bild, sektor: b.sektor });
    st.boss = null;
  }
}

function imBoss(b, x, y, extra = 0) {
  const nx = (x - b.x) / (b.w * 0.46 + extra), ny = (y - (b.y - b.h * 0.05)) / (b.h * 0.36 + extra);
  return nx * nx + ny * ny <= 1;
}

function treffer(st) {
  const p = st.p, b = st.boss;
  // Schüsse gegen Gegner und Boss
  for (const s of st.schuesse) {
    if (s.weg) continue;
    for (const g of st.gegner) {
      if (g.weg || g.zustand === 'warten' || g.zustand === 'blink' || g.y < -10) continue;
      if (s.hit.includes(g.id)) continue;
      const r = ALIENS[g.typ].r + 4;
      if ((s.x - g.x) ** 2 + (s.y - g.y) ** 2 < r * r) {
        // Schildkäfer: gerade Schüsse prallen am Schild ab, bis er bricht – schräge Fächerschüsse kommen vorbei
        if (g.schild > 0 && Math.abs(s.vx) < 70) {
          g.schild -= s.dmg; g.flash = 0.05; s.weg = true;
          if (g.schild <= 0) { g.schild = 0; st.schildeGebrochen++; ev(st, 'schildBruch', { x: g.x, y: g.y }); }
          else ev(st, 'schildTreffer', { x: g.x, y: g.y + 12 });
          break;
        }
        schaden(st, g, s.dmg); s.hit.push(g.id);
        if (s.durch > 0) s.durch--; else { s.weg = true; break; }
      }
    }
    if (!s.weg && b && b.rein <= 0 && imBoss(b, s.x, s.y)) { bossSchaden(st, s.dmg, s.x, s.y); s.weg = true; }
    if (!s.weg) for (const m of st.minen) {
      if (m.weg || (s.x - m.x) ** 2 + (s.y - m.y) ** 2 > 13 * 13) continue;
      m.hp -= s.dmg; s.weg = true;
      if (m.hp <= 0) { m.weg = true; punkte(st, 20); ev(st, 'mineWeg', { x: m.x, y: m.y }); }
      break;
    }
  }
  st.minen = st.minen.filter((m) => !m.weg);
  st.gegner = st.gegner.filter((g) => !g.weg);
  for (const m of st.raketen) {
    for (const g of st.gegner) {
      if (g.zustand === 'warten' || g.zustand === 'blink' || g.weg) continue;
      const r = ALIENS[g.typ].r + 6;
      if ((m.x - g.x) ** 2 + (m.y - g.y) ** 2 < r * r) { schaden(st, g, 3 + 0.5 * st.up.plasma); m.weg = true; ev(st, 'raketeTreffer', { x: m.x, y: m.y }); break; }
    }
    if (!m.weg && st.boss && st.boss.rein <= 0 && imBoss(st.boss, m.x, m.y)) { bossSchaden(st, 3 + 0.5 * st.up.plasma, m.x, m.y); m.weg = true; ev(st, 'raketeTreffer', { x: m.x, y: m.y }); }
  }
  st.gegner = st.gegner.filter((g) => !g.weg);

  if (st.gott || st.phase !== 'kampf') return;
  // Kugeln und Gegner gegen das Schiff
  if (p.inv <= 0) {
    for (const k of st.kugeln) {
      const r = k.r + PLAYER_R - 2;
      if ((k.x - p.x) ** 2 + (k.y - p.y) ** 2 < r * r) { k.weg = true; getroffen(st); break; }
    }
  }
  if (p.inv <= 0) {
    for (const g of st.gegner) {
      if (g.zustand === 'warten' || g.zustand === 'blink') continue;
      const r = ALIENS[g.typ].r + PLAYER_R - 3;
      if ((g.x - p.x) ** 2 + (g.y - p.y) ** 2 < r * r) { toetung(st, g, g.x, g.y); getroffen(st); break; }
    }
    st.gegner = st.gegner.filter((g) => !g.weg);
  }
  if (p.inv <= 0 && st.boss && st.boss.rein <= 0 && imBoss(st.boss, p.x, p.y, -6)) getroffen(st);
  if (p.inv <= 0) for (const m of st.minen) {
    if ((m.x - p.x) ** 2 + (m.y - p.y) ** 2 < (10 + PLAYER_R) ** 2) { m.weg = true; ev(st, 'mineWeg', { x: m.x, y: m.y }); getroffen(st); break; }
  }
  if (p.inv <= 0) for (const g of st.gegner) {
    if (g.laser && g.laser.an && !g.weg && Math.abs(p.x - g.x) < 10 + PLAYER_R - 3 && p.y > g.y) { getroffen(st); break; }
  }
}

function getroffen(st) {
  const p = st.p;
  p.hp--; st.treffer++; p.inv = 1.8;
  st.combo = 0; st.mult = 1;
  for (const k of st.kugeln) if ((k.x - p.x) ** 2 + (k.y - p.y) ** 2 < 110 * 110) { k.weg = true; ev(st, 'kugelWeg', { x: k.x, y: k.y }); }
  st.kugeln = st.kugeln.filter((k) => !k.weg);
  ev(st, 'getroffen', { x: p.x, y: p.y, hp: p.hp });
  if (p.hp <= 0) {
    st.phase = 'zerstoert';
    ev(st, 'zerstoert', { x: p.x, y: p.y });
  }
}

export function nova(st) {
  if (st.nova < 1 || st.phase !== 'kampf') return false;
  st.nova = 0; st.novas++;
  st.p.inv = Math.max(st.p.inv, 0.6);
  for (const k of st.kugeln) { st.score += 10; ev(st, 'kugelWeg', { x: k.x, y: k.y }); }
  st.kugeln = [];
  for (const m of st.minen) ev(st, 'mineWeg', { x: m.x, y: m.y });
  st.minen = [];
  ev(st, 'nova', { x: st.p.x, y: st.p.y });
  for (const g of [...st.gegner]) if (g.zustand !== 'warten' && g.zustand !== 'blink' && g.y > -10 && !g.weg) { g.laser = null; schaden(st, g, 5); }
  st.gegner = st.gegner.filter((g) => !g.weg);
  if (st.boss && st.boss.rein <= 0) bossSchaden(st, 28, st.boss.x, st.boss.y + st.boss.h * 0.2);
  return true;
}

function pruefeWelle(st) {
  if (st.phase !== 'kampf') return;
  if (st.gegner.length || st.boss) return;
  st.welleNr++;
  st.kugeln = []; st.minen = [];
  const fertig = st.modus === 'level' && st.welleNr >= st.wellenGesamt;
  if (fertig) {
    const bonus = st.p.hp * 500 + (st.treffer === 0 ? 2000 : 0);
    st.score += bonus;
    st.phase = 'geschafft';
    ev(st, 'geschafft', { bonus });
    return;
  }
  st.phase = 'wahl';
  st.angebot = angebot(st);
  ev(st, 'welle', { nr: st.welleNr });
}

// Drei verschiedene Upgrades zur Auswahl (nichts, was schon voll ist; Reparatur nur mit Schaden)
export function angebot(st) {
  const u = st.up;
  const pool = Object.keys(UPGRADES).filter((k) => {
    if (k === 'bonus') return false;
    if (k === 'reparatur') return st.p.hp < st.p.maxHp;
    return u[k] < UPGRADES[k].max;
  });
  const wahl = [];
  // Mit wenig Schild ist die Reparatur immer dabei
  if (st.p.hp === 1 && pool.includes('reparatur')) { wahl.push('reparatur'); pool.splice(pool.indexOf('reparatur'), 1); }
  while (wahl.length < 3 && pool.length) wahl.push(pool.splice(Math.floor(rnd(st) * pool.length), 1)[0]);
  while (wahl.length < 3) wahl.push('bonus');
  return wahl;
}

export function waehle(st, i) {
  if (st.phase !== 'wahl' || !st.angebot) return false;
  const k = st.angebot[i]; if (!k) return false;
  const p = st.p;
  if (k === 'schild') { st.up.schild++; p.maxHp++; p.hp = Math.min(p.maxHp, p.hp + 1); }
  else if (k === 'reparatur') { p.hp = p.maxHp; }
  else if (k === 'bonus') { st.score += 1000; }
  else st.up[k]++;
  st.angebot = null;
  if (st.startWahl > 0) {
    st.startWahl--;
    if (st.startWahl > 0) st.angebot = angebot(st); else st.phase = 'kampf';
    return true;
  }
  st.phase = 'kampf';
  starteWelle(st);
  return true;
}

export function sterne(st) {
  if (st.phase !== 'geschafft') return 0;
  return st.treffer === 0 ? 3 : st.treffer <= 1 ? 2 : 1;
}

// ---------------------------------------------------------------- Spielstand
export function ladeStand(text) {
  let d = null;
  try { d = text ? JSON.parse(text) : null; } catch { d = null; }
  const leer = { sterne: {}, best: {}, rekord: 0, welle: 0, spiele: 0, bosse: 0, musik: true, awards: [] };
  if (!d || typeof d !== 'object') return leer;
  const out = { ...leer };
  if (d.sterne && typeof d.sterne === 'object') for (const [k, v] of Object.entries(d.sterne)) { const n = parseInt(k, 10), s = Number(v); if (n >= 1 && n <= LEVELS && s >= 1 && s <= 3) out.sterne[n] = Math.floor(s); }
  if (d.best && typeof d.best === 'object') for (const [k, v] of Object.entries(d.best)) { const n = parseInt(k, 10), s = Number(v); if (n >= 1 && n <= LEVELS && s > 0) out.best[n] = Math.floor(s); }
  for (const k of ['rekord', 'welle', 'spiele', 'bosse']) { const v = Number(d[k]); if (Number.isFinite(v) && v > 0) out[k] = Math.floor(v); }
  if (d.musik === false) out.musik = false;
  if (Array.isArray(d.awards)) out.awards = d.awards.filter((a) => typeof a === 'string').slice(0, 40);
  return out;
}

export function freigeschaltet(save) {
  let n = 1;
  while (n < LEVELS && save.sterne[n]) n++;
  return n;
}

// ---------------------------------------------------------------- Auszeichnungen
export const AWARDS = [
  { id: 'erster', name: 'Erster Schwarm', text: 'Level 1 geschafft', icon: '🚀' },
  { id: 'kratzer', name: 'Ohne Kratzer', text: 'Ein Level ohne Treffer (3 Sterne)', icon: '🛡️' },
  { id: 'waechter', name: 'Wächterjäger', text: 'Einen Wächter besiegt', icon: '👾' },
  { id: 'sektor1', name: 'Orion befreit', text: 'Die Schwarmmutter besiegt', icon: '🌌' },
  { id: 'sektor2', name: 'Nebel gelichtet', text: 'Die Vex-Königin besiegt', icon: '🌀' },
  { id: 'sektor3', name: 'Schwarmbrecher', text: 'Die Kernkaiserin besiegt', icon: '👑' },
  { id: 'kombo', name: 'Kettenreaktion', text: 'Kombo ×5 erreicht', icon: '⚡' },
  { id: 'nova', name: 'Supernova', text: '5 Gegner mit einer Nova', icon: '✺' },
  { id: 'endlos10', name: 'Dauerfeuer', text: 'Endlos: Welle 10 erreicht', icon: '🔥' },
  { id: 'endlos25', name: 'Unaufhaltsam', text: 'Endlos: Welle 25 erreicht', icon: '💫' },
  { id: 'voll', name: 'Vollausbau', text: 'Ein Upgrade auf Maximum', icon: '⭐' },
  { id: 'frost', name: 'Eisbrecher', text: 'Den Frostkoloss besiegt (Level 40)', icon: '🧊' },
  { id: 'sonne', name: 'Sonnenfinsternis', text: 'Den Sonnenschlund besiegt (Level 60)', icon: '☀️' },
  { id: 'schilde', name: 'Schildknacker', text: '10 Schilde in einem Level gebrochen', icon: '🛡' },
  { id: 'thron', name: 'Thronsturz', text: 'Den Schwarmthron besiegt (Level 90)', icon: '👑' },
  { id: 'alleSterne', name: 'Sternenflotte', text: 'Alle 270 Sterne gesammelt', icon: '🏆' }
];
