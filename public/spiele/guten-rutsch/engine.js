// Guten Rutsch! – Regeln ohne DOM: Strecke aus dem Startwert, Rutschphysik, Räumdienst, Jecke, Extras, Test-Spieler.
// Feste Takte (1/60 s), Zufall nur aus dem Startwert: gleiche Strecke + gleiche Eingaben = gleicher Lauf.
// Koordinaten: s = Meter entlang der Straße, x = quer (links negativ), y = Höhe. u = Tempo entlang des Hangs (m/s).

export const TAKT = 1 / 60, G = 24, W = 5.5, RAND = 2.4, XMAX = W + RAND - 0.5;
export const SPUREN = [-4.4, -2.2, 0, 2.2, 4.4];
const DOMFLUG = 0.6;                                          // am Dom ist die Schwerkraft kleiner: der große Sprung schwebt
const RAD = 0.55;                                            // halbe Breite des Schlittens für Treffer

export function zufall(a) {
  a |= 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const tagesSeed = (d) => { const t = String(d); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- Stadtteile
export const VEEDEL = [
  { id: 'ehrenfeld', name: 'Ehrenfeld', lang: 540 },
  { id: 'ring', name: 'Am Stadttor', lang: 440 },
  { id: 'altstadt', name: 'Altstadt', lang: 540 },
  { id: 'dom', name: 'Am Dom', lang: 330 },
  { id: 'bruecke', name: 'Rheinbrücke', lang: 430 },
  { id: 'rheinpark', name: 'Rheinpark', lang: 440 }
];
export const RUNDE = VEEDEL.reduce((a, v) => a + v.lang, 0);
let ab = 0; for (const v of VEEDEL) { v.ab = ab; ab += v.lang; }
export const DOM = VEEDEL[3].ab;
export function ort(s) {
  const runde = Math.max(0, Math.floor(s / RUNDE)), r = s - runde * RUNDE; let i = VEEDEL.length - 1;
  while (i > 0 && VEEDEL[i].ab > r) i--;
  return { i, runde, id: VEEDEL[i].id, name: VEEDEL[i].name, ab: runde * RUNDE + VEEDEL[i].ab, bis: runde * RUNDE + VEEDEL[i].ab + VEEDEL[i].lang };
}

// ---------------------------------------------------------------- Hindernisse: halbe Breite, halbe Länge, Höhe, Art des Aufpralls
export const DINGE = {
  mann: { w: 0.7, l: 0.5, h: 1.9, weich: true },
  baum: { w: 1.35, l: 0.5, h: 0.75, weich: true },
  tonnen: { w: 1.25, l: 0.5, h: 1.35 },
  roller: { w: 0.95, l: 0.5, h: 0.6 },
  bake: { w: 1.45, l: 0.35, h: 1.15 },
  saeule: { w: 0.75, l: 0.75, h: 3.6 },
  auto: { w: 0.95, l: 1.9, h: 1.5 },
  tanne: { w: 0.6, l: 0.6, h: 4.5 }
};
const NIEDRIG = ['baum', 'roller'], HART = ['tonnen', 'bake', 'saeule'];

// ---------------------------------------------------------------- Strecke
// Steigungen stehen an Knoten und werden weich verbunden; Höhe = Summe der Steigungen. Die Straße fällt immer weiter ab.
export function strecke(seed) {
  // Drei getrennte Zufallsreihen (Gelände, Kurven, Hindernisse): So ist die Strecke gleich, egal wie weit jemand vorausschaut
  const wuerfel = (n) => { const r = zufall(seed ^ n); return { r, wahl: (a) => a[Math.floor(r() * a.length)], zw: (a, b) => a + (b - a) * r() }; };
  const { r, wahl, zw } = wuerfel(0), berg = wuerfel(0x9e3779b9), bogenR = wuerfel(0x7f4a7c15);
  let kap = 4096, H = new Float64Array(kap), M = new Float64Array(kap), A = new Float64Array(kap), X = new Float64Array(kap), Z = new Float64Array(kap), n = 0;
  const kn = [[0, -0.1], [9, -0.12], [26, -0.58], [70, -0.56], [92, 0.06], [104, 0.1]];       // Startrampe
  const kurs = [[0, 0], [70, 0]];
  const dinge = [], kamelle = [], schanzen = [], bahnen = [], eis = [], blitzer = [], tore = [], doeme = [];
  let reihe = 74, pfad = 0, naechsterBlitz = 176, naechstesExtra = 210, schweinAb = 900, letzteArt = '';
  const wege = [[0, 0]];                                     // freier Weg für Jecke und Test-Spieler

  const letzter = () => kn[kn.length - 1];
  const k = (ds, m) => kn.push([letzter()[0] + ds, m]);
  function huegel() {                                         // ein Stück Gelände anhängen, passend zum Stadtteil
    const { r, wahl, zw } = berg, s = letzter()[0], o = ort(s + 12), stufe = Math.min(1, s / 5200);
    if (o.id === 'ring' && !tore.some((t) => t > o.ab)) {     // Stadttor: gut sichtbar am Ende eines ruhigen Hangs
      k(16, -0.34); k(78, -0.32); tore.push(letzter()[0] - 6); k(26, -0.36); return;
    }
    if (o.id === 'dom' && !doeme.some((d) => d.s > o.ab)) {   // Domplatte: langer Anlauf, große Schanze, freie Landung
      k(14, -0.5); k(66, -0.54); k(18, 0.2); k(9, 0.4); doeme.push({ s: letzter()[0], kurs: null }); k(5, -0.45); k(26, -0.64); k(96, -0.6); k(30, -0.12); return;
    }
    if (o.id === 'bruecke') { k(9, -zw(0.22, 0.28)); k(zw(20, 28), -zw(0.2, 0.28)); k(14, 0.08); k(5, 0.12); return; }
    if (o.id === 'altstadt' && r() < 0.42 && o.bis - s > 150 && letzteArt !== 'bahn') {         // eingeschneite Straßenbahn: Rampe hoch, übers Dach
      letzteArt = 'bahn'; k(18, -0.3); const a = letzter()[0] + 20, spur = wahl([-2.2, 0, 2.2]), wagen = r() < 0.5 ? 2 : 3;
      bahnen.push({ a, b: a + wagen * 11, x: spur, wagen, rampe: 17, h: 3.3, w: 1.5 }); k(26 + wagen * 11 + 24, -0.3); return;
    }
    letzteArt = '';
    const q = r();
    if (q < 0.62 + 0.1 * stufe) { k(zw(8, 11), -zw(0.5, 0.6)); k(zw(34, 52), -zw(0.5, 0.62)); k(zw(17, 22), zw(0.08, 0.14)); k(zw(6, 10), zw(0.12, 0.2 + 0.05 * stufe)); }   // große Welle: Sprung
    else if (q < 0.82) { k(18, -0.38); k(zw(34, 60), -zw(0.34, 0.42)); }                                                                                                        // langer Hang
    else { k(9, -0.46); k(16, -0.44); k(13, 0.04); k(4, 0.08); k(9, -0.5); k(20, -0.48); k(15, 0.05); k(5, 0.1); }                                                              // Doppelwelle
  }
  function kurve() {
    const { r, zw } = bogenR, [s, a] = kurs[kurs.length - 1], o = ort(s + 40);
    while (letzter()[0] < s + 520) huegel();                  // die Domschanze muss feststehen, bevor die Kurve dorthin geplant wird
    if (o.id === 'dom') {                                     // gerade auf den Dom zu, nach dem Sprung links vorbei
      const d = doeme.find((e) => e.s > o.ab);
      if (s < d.s + 14) { kurs.push([d.s + 14, a]); d.kurs = a; } else { kurs.push([s + 95, a - 0.62]); kurs.push([o.bis + 30, a - 0.62]); } return;
    }
    if (o.id === 'bruecke') { kurs.push([o.bis, a]); return; }
    const ziel = klemm(zw(-0.6, 0.6), a - 0.55, a + 0.55), l = zw(55, 110); kurs.push([s + l, ziel]); if (r() < 0.5) kurs.push([s + l + zw(15, 40), ziel]);
  }
  const weich = (liste, s, i) => { const [a, va] = liste[i], [b, vb] = liste[i + 1]; let t = klemm((s - a) / (b - a), 0, 1); t = t * t * (3 - 2 * t); return va + (vb - va) * t; };
  let ik = 0, iw = 0;
  function gelaende(bis) {
    while (letzter()[0] < bis + 8) huegel();
    while (kurs[kurs.length - 1][0] < bis + 8) kurve();
    if (bis + 4 >= kap) { kap *= 2; [H, M, A, X, Z] = [H, M, A, X, Z].map((f) => { const g = new Float64Array(kap); g.set(f); return g; }); }
    while (n < bis) {
      const i = n + 1; while (kn[ik + 1][0] < i) ik++; while (kurs[iw + 1][0] < i) iw++;
      if (n === 0) { M[0] = kn[0][1]; A[0] = 0; }
      const im = kn[ik][0] > i - 0.5 && ik > 0 ? ik - 1 : ik;
      M[i] = weich(kn, i, ik); const mitte = weich(kn, i - 0.5, im); H[i] = H[i - 1] + (M[i - 1] + 4 * mitte + M[i]) / 6;
      A[i] = weich(kurs, i, iw); const am = (A[i] + A[i - 1]) / 2; X[i] = X[i - 1] + Math.sin(am); Z[i] = Z[i - 1] - Math.cos(am); n = i;
    }
  }
  const T = {
    seed, dinge, kamelle, schanzen, bahnen, eis, blitzer, tore, doeme, wege,
    h(s) { if (s < 0) return H[0] + s * M[0]; if (s + 2 > n) gelaende(Math.ceil(s) + 40); const i = Math.floor(s), t = s - i, a = H[i], b = H[i + 1], p = M[i], q = M[i + 1], t2 = t * t, t3 = t2 * t; return a * (2 * t3 - 3 * t2 + 1) + p * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + q * (t3 - t2); },
    m(s) { if (s < 0) return M[0]; if (s + 2 > n) gelaende(Math.ceil(s) + 40); const i = Math.floor(s); return M[i] + (M[i + 1] - M[i]) * (s - i); },
    lage(s) { if (s < 0) return { x: 0, z: -s, a: 0 }; if (s + 2 > n) gelaende(Math.ceil(s) + 40); const i = Math.floor(s), t = s - i; return { x: X[i] + (X[i + 1] - X[i]) * t, z: Z[i] + (Z[i + 1] - Z[i]) * t, a: A[i] + (A[i + 1] - A[i]) * t }; },
    // Boden an einer Stelle: Straße + Schneewehe am Rand + Schanze oder Bahndach. m = Steigung in Fahrtrichtung, auf = was darauf steht
    boden(s, x, aus) {
      const d = Math.abs(x) - W; let y = T.h(s) + (d > 0 ? 1.35 * (d / RAND) ** 2 : 0), m = T.m(s), auf = 0;
      for (let i = bahnen.length - 1; i >= 0; i--) { const b = bahnen[i]; if (s > b.b) break; if (s < b.a - b.rampe || Math.abs(x - b.x) > b.w) continue; if (s < b.a) { const t = (s - b.a + b.rampe) / b.rampe; y += b.h * t; m += b.h / b.rampe; auf = 1; } else { y += b.h; auf = 2; } }
      for (let i = schanzen.length - 1; i >= 0; i--) { const b = schanzen[i]; if (s > b.b) break; if (s < b.a || Math.abs(x - b.x) > b.w) continue; const l = b.b - b.a, t = (s - b.a) / l; y += b.h * t * t; m += 2 * b.h * t / l; auf = 3; }
      aus.y = y; aus.m = m; aus.auf = auf; return aus;
    },
    weg(s) { while (wege[wege.length - 1][0] < s) T.bis(s + 60); let i = wege.length - 1; while (i > 0 && wege[i][0] > s) i--; const [a, x] = wege[i], b = wege[i + 1]; return b ? x + (b[1] - x) * klemm((s - a) / (b[0] - a), 0, 1) : x; },
    bis(ziel) { while (reihe < ziel) reiheBauen(); }
  };

  // Ist die Stelle 1,1 Sekunden vorher zu sehen? (Blick aus 2,6 m Höhe über die Kuppe)
  function sichtbar(s, d = 31) { const a = T.h(s - d) + 2.6, b = T.h(s) + 0.5; for (let q = 3; q < d; q += 3) if (a + (b - a) * q / d < T.h(s - d + q) + 0.05) return false; return true; }
  const kam = (s, x, y = 0.55, art = 0) => kamelle.push({ s, x, y: T.h(s) + y, art });
  // Kamelle in der Flugbahn über einer Kuppe: zeigt, wie weit der Sprung trägt
  function bogen(s0, x0, x1, v = 27, m0 = T.m(s0), y0 = T.h(s0)) {
    const c = Math.cos(Math.atan(m0)), vh = v * c; let vy = v * Math.sin(Math.atan(m0)), y = y0, s = s0, i = 0; const pkt = [];
    for (;;) { s += vh * TAKT; y += vy * TAKT; vy -= G * TAKT; if (y <= T.h(s) || s > s0 + 150) break; if (++i % 6 === 0) pkt.push([s, y]); }
    if (pkt.length < 5) return s;
    pkt.forEach(([a, b], j) => { if (j > 0 && j < pkt.length - 1) kamelle.push({ s: a, x: x0 + (x1 - x0) * j / pkt.length, y: b + 0.6, art: j % 3 }); });
    return s;
  }
  // Drei Reihen über die Domplatte. Beim Absprung rücken sie in die Bahn, die Pitter wirklich fliegt (bahnLegen).
  function dombogen(dom) {
    const c = Math.cos(Math.atan(0.4)), vh = 37 * c; let vy = 37 * 0.4 * c, y = T.h(dom.s), s = dom.s;
    for (let i = 1; s < dom.s + 142; i++) { s += vh * TAKT; vy -= G * DOMFLUG * TAKT; y += vy * TAKT; if (i % 8 === 0) for (const v of [-2.6, 0, 2.6]) kamelle.push({ s, x: v * (0.3 + 0.7 * (s - dom.s) / 142), y: Math.max(T.h(s) + 0.55, y + 0.6), art: i / 8 % 3, dom }); }
  }
  function setze(typ, x, s) { dinge.push({ typ, x, s, ...DINGE[typ], nr: dinge.length }); }
  function reiheBauen() {
    const s = reihe, o = ort(s), hart = Math.min(1, s / 3800); gelaende(Math.ceil(s) + 240);
    let schritt = 31 - 9 * hart + zw(-2, 3);
    const frueher = pfad, weite = 3 + 1.8 * hart; pfad = klemm(pfad + zw(-weite, weite), -4.3, 4.3);
    const tor = tore.find((t) => Math.abs(t - s) < 34), dom = doeme.find((d) => s > d.s - 46 && s < d.s + 150), bahn = bahnen.find((b) => s > b.a - b.rampe - 24 && s < b.b + 16);
    if (tor) pfad = 0;
    if (bahn) pfad = bahn.x;
    if (dom) pfad = klemm(pfad, -1.5, 1.5);
    wege.push([s, pfad]);
    // Blitzer: am Ende eines Hangs, wo man schnell ist
    if (s > naechsterBlitz && T.m(s) < -0.3 && !bahn && !dom && !tor) { blitzer.push({ s: s + 6, x: r() < 0.5 ? -6.9 : 6.9, name: o.name }); naechsterBlitz = s + zw(560, 720); }
    if (tor) {
      const t = tor; if (!dinge.some((d) => d.typ === 'torwand' && Math.abs(d.s - t) < 1)) for (const v of [-1, 1]) dinge.push({ typ: 'torwand', x: v * 7.4, s: t, w: 3.2, l: 1.6, h: 12, nr: dinge.length });
      for (let i = 0; i < 6; i++) kam(s + i * 2.4, 0, 0.55, i % 3);
      reihe += schritt; return;
    }
    if (dom) {
      if (s < dom.s && !dom.fertig) {
        dom.fertig = true; eis.push({ a: dom.s - 27, b: dom.s - 1, x: 0, w: 4.6 });          // Eis auf der ganzen Schanze: hier fliegt jeder
        for (let i = 0; i < 5; i++) kam(dom.s - 40 + i * 2.6, 0, 0.55, i % 3);
        dombogen(dom);
      }
      reihe = Math.max(s + 20, s < dom.s ? dom.s + 2 : s + 24); return;
    }
    if (bahn) {
      if (!bahn.fertig) {
        bahn.fertig = true; for (let q = bahn.a - bahn.rampe + 3, i = 0; q < bahn.b - 1; q += 2.6, i++) { const auf = q < bahn.a ? bahn.h * (q - bahn.a + bahn.rampe) / bahn.rampe : bahn.h; kam(q, bahn.x, auf + 0.55, i % 3); }
        kam(bahn.b - 3, bahn.x, bahn.h + 0.6, 3);
        for (const v of SPUREN) if (Math.abs(v - bahn.x) > 2.3 && r() < 0.5) setze(wahl(['mann', 'baum', 'tonnen']), v, zw(bahn.a + 4, bahn.b - 4));
      }
      reihe = Math.max(s + 14, bahn.b + 14); return;
    }
    // Extras auf dem freien Weg
    let extra = '';
    if (s > naechstesExtra) {
      extra = wahl(['seife', 'schirm', 'ring', 'seife', 'schirm']); if (s > schweinAb && r() < 0.4) { extra = 'schwein'; schweinAb = s + 1500; }
      kamelle.push({ s: s + 4, x: klemm(pfad + zw(-1, 1), -4.2, 4.2), y: T.h(s + 4) + 0.8, art: extra }); naechstesExtra = s + zw(210, 330);
    }
    // Kuppe voraus? Dann Kamelle in die Flugbahn legen
    let kuppe = 0; for (let q = s; q < s + schritt; q += 1) if (T.m(q) > 0 && T.m(q + 1) <= 0) { kuppe = q; break; }
    if (kuppe && r() < 0.75) bogen(kuppe - 1, frueher + (pfad - frueher) * (kuppe - s) / schritt, klemm(pfad + zw(-1.5, 1.5), -4, 4), 26);
    // Hindernisreihe: der freie Weg bleibt immer offen (Abstand je nach Breite des Hindernisses)
    const luft = 0.75 - 0.4 * hart, passt = (typ, v) => Math.abs(v - pfad) > DINGE[typ].w + RAD + luft, q = r(), park = o.id === 'rheinpark', leer = o.id === 'bruecke';
    const nimm = (v) => {
      let l = r() < 0.3 ? ['mann'] : r() < 0.4 ? NIEDRIG : HART; if (park && r() < 0.7) l = ['tanne']; else if (Math.abs(v) > 4 && !park && !leer && r() < 0.55) l = ['auto'];
      let typ = wahl(l); if (!passt(typ, v)) typ = 'saeule'; if (park && typ === 'saeule') typ = 'tanne'; return passt(typ, v) ? typ : '';
    };
    if (s > 80 && T.m(s) < 0.1 && sichtbar(s)) {
      if (q < 0.12 + 0.05 * hart && !kuppe && T.m(s + 14) < -0.2) {                                 // Schanze auf dem freien Weg, dahinter eine Sperre über die ganze Breite
        schanzen.push({ a: s - 7, b: s, x: pfad, w: 1.7, h: 1.75 });
        for (const v of SPUREN) setze(Math.abs(v - pfad) > 1.2 ? wahl(['bake', 'tonnen']) : 'baum', v, s + 8 + r());
        bogen(s, pfad, pfad, 26, T.m(s) + 0.5, T.h(s) + 1.75); schritt += 12;
      } else {
        if (q < 0.27) { const v = wahl(SPUREN.filter((w) => Math.abs(w - pfad) < 3.4)); eis.push({ a: s - 4, b: s + 12, x: v, w: 1.25 }); }                 // Eisbahn: schnell, aber dicht an Hindernissen
        const zu = [...SPUREN]; for (let i = 4; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [zu[i], zu[j]] = [zu[j], zu[i]]; }
        let menge = 1 + Math.floor(r() * 1.6 + 2.3 * hart * r() + 0.35 * Math.min(1, s / 1200));
        for (const v of zu) { if (!menge) break; const typ = nimm(v); if (!typ) continue; const x = typ === 'auto' ? Math.sign(v) * 4.9 : v; if (!passt(typ, x)) continue; setze(typ, x, s + zw(-1.2, 1.2)); menge--; }
      }
    }
    if (!extra && !kuppe && q > 0.3) { const l = 4 + Math.floor(r() * 5), art = r() < 0.05 ? 3 : r() < 0.08 ? 4 : -1; for (let i = 0; i < l; i++) { const t = i / l, a = s - schritt * 0.5 + i * 2.3; if (a > 30) kam(a, frueher + (pfad - frueher) * klemm(0.5 + t * 0.5, 0, 1), 0.55, art >= 0 && i === l - 1 ? art : i % 3); } }
    reihe += schritt;
  }
  gelaende(260); return T;
}

// ---------------------------------------------------------------- Lauf
export const AUSRUESTUNG = {                                 // vier Stufen, bezahlt mit Kamelle; auf der Tagesstrecke gilt für alle Stufe 0
  schal: { name: 'Omas Schal', text: 'Mehr Schwung beim Start', werte: [0, 2, 4, 6, 8] },
  seife: { name: 'Schmierseife', text: 'Flutscht länger', werte: [3, 3.6, 4.2, 4.8, 5.5] },
  schirm: { name: 'Regenschirm', text: 'Fängt länger Kamelle', werte: [7, 8.5, 10, 11.5, 13] }
};
export const JECKE = ['clown', 'gardist', 'biene', 'cowboy'];
export const ANFANG = 5;                                     // hier steht die Schleuder

export function neu({ seed = 1, ausr = {}, jecke = true, weg = null } = {}) {
  const T = weg || strecke(seed); T.bis(200);
  const st = {
    T, seed, ausr: { schal: ausr.schal | 0, seife: ausr.seife | 0, schirm: ausr.schirm | 0 }, r: zufall(seed ^ 0x5bd1e995), t: 0, phase: 'start', ev: [],
    s: ANFANG, x: 0, vx: 0, y: T.h(ANFANG), u: 0, m: T.m(ANFANG), luft: false, vh: 0, vy: 0, tLuft: 0, leicht: 1, tauch: false, salto: 0, salti: 0, auf: 0,
    purzel: 0, schutz: 0, turbo: 0, schirm: 0, ring: 0, schwein: 0, kam: 0, serie: 0, tSerie: 0, spitze: 0, blitz: null, blitze: 0, ueberholt: 0, saltiSumme: 0, dach: 0, sauber: 0, rums: 0, jeckT: 0,
    pflug: { s: -34, v: 0 }, jecke: [], iD: 0, iK: 0, iB: 0, domT: false, ort: 0, _b: { y: 0, m: 0, auf: 0 }, _c: { y: 0, m: 0, auf: 0 }
  };
  if (jecke) [[-3.7, 1], [3.7, 0], [-1.9, 2], [1.9, 3]].slice(0, 3).forEach(([x, i], n) => st.jecke.push(jeck(st, i, ANFANG + 1.5 + n * 0.6, x)));
  st.naechsterJeck = 250;
  return st;
}
const jeck = (st, art, s, x) => ({ art: JECKE[art], s, x, vx: 0, y: st.T.h(s), u: 0, luft: false, vh: 0, vy: 0, ziel: x, eigen: 17 + 4 * st.r(), wackel: st.r() * 6, seite: st.r() < 0.5 ? -1 : 1, vorbei: false, weg: false, purzel: 0 });

export const kmh = (st) => (st.luft ? st.vh : st.u) * 3.6;
export const meter = (st) => Math.max(0, Math.floor(st.s - ANFANG));
export const abstand = (st) => Math.max(0, st.s - st.pflug.s - 3.4);

export function start(st, kraft) {                           // kraft 0..1 = wie weit der Schal gespannt war
  if (st.phase !== 'start') return;
  st.phase = 'fahrt'; st.u = 11 + 13 * klemm(kraft, 0, 1) + AUSRUESTUNG.schal.werte[st.ausr.schal] * klemm(kraft, 0, 1); st.kraft = kraft;
  st.jecke.forEach((j, i) => { j.u = 15 + i * 2.4; });
  st.ev.push({ t: 'los', kraft });
}

function extra(st, art) {
  if (art === 'seife') { st.turbo = AUSRUESTUNG.seife.werte[st.ausr.seife]; } else if (art === 'schirm') st.schirm = AUSRUESTUNG.schirm.werte[st.ausr.schirm]; else if (art === 'ring') st.ring = 1; else if (art === 'schwein') st.schwein = 1;
}

// ein = { x: gewünschte Querposition (m), hoch, runter }
export function schritt(st, ein) {
  st.ev = []; if (st.phase !== 'fahrt') return st;
  const T = st.T, dt = TAKT, ev = st.ev, b = st._b; st.t += dt; T.bis(st.s + 280);
  for (const f of ['turbo', 'schirm', 'schutz', 'purzel']) if (st[f] > 0) { st[f] = Math.max(0, st[f] - dt); if (!st[f] && f !== 'schutz' && f !== 'purzel') ev.push({ t: 'aus', art: f }); }
  if (st.tSerie > 0 && (st.tSerie -= dt) <= 0) st.serie = 0;

  // Quer: folgt weich dem Finger, in der Luft träger, beim Purzeln gar nicht
  const ziel = st.purzel > 0.25 ? st.x : klemm(ein && ein.x != null ? ein.x : st.x, -XMAX, XMAX), steif = st.luft ? 34 : 118, vmax = st.luft ? 9 : 14;
  st.vx += klemm((ziel - st.x) * steif - st.vx * (st.luft ? 11 : 20.5), -150, 150) * dt; st.vx = klemm(st.vx, -vmax, vmax);
  let nx = klemm(st.x + st.vx * dt, -XMAX, XMAX);
  const vorX = st.x;

  if (st.luft) {
    st.tLuft += dt; if (st.tLuft > 0.13 && st.tLuft - dt <= 0.13) ev.push({ t: 'ab', v: st.vh });
    if (ein && ein.runter && !st.tauch) { st.tauch = true; st.vy = Math.min(st.vy, 0) - 7; ev.push({ t: 'tauch' }); }
    if (ein && ein.hoch && !st.tauch && !st.salto) { st.salto = 0.0001; ev.push({ t: 'salto' }); }
    if (st.salto) { st.salto += dt / 0.62; if (st.salto >= 1) { st.salto = 0; st.salti++; st.saltiSumme++; ev.push({ t: 'saltoFertig', n: st.salti }); } }
    st.vy -= G * st.leicht * (st.tauch ? 2.3 : 1) * dt; st.vh = Math.max(4, st.vh - st.vh * st.vh * 0.0011 * dt); st.s += st.vh * dt; st.y += st.vy * dt; st.x = nx;
    T.boden(st.s, st.x, b);
    if (st.y <= b.y) landen(st, b);
  } else {
    const c = 1 / Math.sqrt(1 + st.m * st.m), glatt = T.eis.some((e) => st.s > e.a && st.s < e.b && Math.abs(st.x - e.x) < e.w), bruecke = ort(st.s).id === 'bruecke';
    let mu = st.turbo ? 0.06 : 0.16, cw = st.turbo ? 0.0042 : 0.0054; if (bruecke) { mu *= 0.25; cw *= 0.55; }
    st.u += (-G * st.m * c - mu * G * c - cw * st.u * st.u + (st.turbo ? 4.5 : 0) + (glatt ? 15 : 0) - Math.max(0, st.u - 40) * 1.1) * dt; if (Math.abs(st.x) > W) st.u -= st.u * 0.5 * dt;
    if (!st.purzel && st.u < 14) st.u += 17 * dt;               // strampelt sich nach einem Rums wieder frei, auch bergauf
    st.u = Math.max(5.5, st.u);
    if (glatt && !st.glatt) ev.push({ t: 'eis' }); st.glatt = glatt;
    if (ein && ein.hoch && !st.purzel) { abheben(st, c, 8.2); ev.push({ t: 'hops' }); } else {
      const ns = st.s + st.u * c * dt, frei = st.y + st.u * st.m * c * dt - 0.5 * G * dt * dt;
      T.boden(ns, nx, b);
      if (b.y - st.y > 0.8 + st.u * 0.02) { nx = vorX; st.vx *= -0.35; T.boden(ns, nx, b); if (!st.schramm) ev.push({ t: 'schramm' }); st.schramm = 1; } else st.schramm = 0;
      st.s = ns; st.x = nx;
      if (frei > b.y + 1e-4) { const m = st.m; st.y = frei; abheben(st, c, 0, m); } else { st.y = b.y; st.m = b.m; }
      if (!st.luft) { if (b.auf === 2 && st.auf !== 2) { st.dach++; ev.push({ t: 'dach' }); } st.auf = b.auf; }
    }
  }
  st.spitze = Math.max(st.spitze, kmh(st));

  sammeln(st); if (treffer(st)) return st;
  jecken(st);
  // Blitzer
  const bl = T.blitzer[st.iB]; if (bl && st.s >= bl.s) { st.iB++; const v = Math.round(kmh(st)); if (v > 50) { st.blitze++; const plus = Math.floor((v - 50) / 6); st.kam += plus; if (!st.blitz || v > st.blitz.v) st.blitz = { v, name: bl.name, m: meter(st), runde: ort(st.s).runde }; ev.push({ t: 'blitz', v, plus, x: bl.x, name: bl.name }); } }
  const o = ort(st.s); if (o.i !== st.ort) { st.ort = o.i; ev.push({ t: 'ort', i: o.i, runde: o.runde, name: o.name }); }
  const dom = T.doeme.find((d) => st.s > d.s && st.s < d.s + 40); if (dom && !dom.gelaeutet) { dom.gelaeutet = true; ev.push({ t: 'dom' }); }

  // Räumdienst: wird mit der Strecke schneller, fällt aber nie weit zurück
  const p = st.pflug, soll = pflugTempo(st.s); if (st.t > 1.2) p.v += klemm(soll - p.v, -6 * dt, 9 * dt); p.s += p.v * dt; p.s = Math.max(p.s, st.s - 58 - 38 * Math.exp(-st.s / 1800));
  if (p.s >= st.s - 3.4) {
    if (st.schwein) { st.schwein = 0; p.s = st.s - 58; p.v = soll * 0.7; st.turbo = Math.max(st.turbo, 2.2); st.purzel = 0; st.schutz = 2.2; ev.push({ t: 'schweinGehabt' }); } else { st.phase = 'ende'; ev.push({ t: 'ende' }); }
  }
  return st;
}
// Wasserspiegel unter der Brücke: fällt mit dem Hang und bleibt überall mindestens 8 m unter der Fahrbahn
export function rhein(T, ab, bis) {
  const a = T.h(ab), b = T.h(bis), linie = (s) => a + (b - a) * (s - ab) / (bis - ab); let tief = -5; for (let s = ab; s <= bis; s++) tief = Math.min(tief, T.h(s) - linie(s));
  return (s) => linie(s) + tief - 8;
}
export const pflugTempo = (s) => Math.min(38, 19.5 + 8 * (1 - Math.exp(-s / 450)) + s / 1000);

function bahnLegen(st, dom) {
  let s = st.s, y = st.y, vh = st.vh, vy = st.vy;
  for (const k of st.T.kamelle) if (k.dom === dom && k.s > st.s) { while (s < k.s) { vy -= G * DOMFLUG * TAKT; vh = Math.max(4, vh - vh * vh * 0.0011 * TAKT); s += vh * TAKT; y += vy * TAKT; } k.ziel = Math.max(st.T.h(k.s) + 0.55, y + 0.6); }
}
function abheben(st, c, extraHoch, m = st.m) { st.luft = true; st.vh = st.u * c; st.vy = st.u * m * c + extraHoch; st.tLuft = 0; st.tauch = false; st.salto = 0; st.salti = 0; st.auf = 0; const dom = st.T.doeme.find((d) => Math.abs(d.s - st.s) < 7); st.leicht = dom ? DOMFLUG : 1; if (dom) bahnLegen(st, dom); }
function landen(st, b) {
  const c = 1 / Math.sqrt(1 + b.m * b.m), sin = b.m * c, wucht = st.vh * sin - st.vy * c, lang = st.tLuft;
  st.u = klemm(st.vh * c + st.vy * sin, 5.5, 54); st.luft = false; st.y = b.y; st.m = b.m;
  let art = 'normal';
  if (st.salto > 0.12 && st.salto < 0.86) { art = 'purzel'; st.u *= 0.62; st.purzel = 0.8; }
  else if (lang > 0.4) {
    if (wucht < (st.tauch ? 15 : 6.5) && b.m < -0.2) { art = st.tauch ? 'flutsch' : 'sauber'; st.u += st.tauch ? 4.5 : 2.6; st.sauber++; } else if (wucht > 15) { art = 'platsch'; st.u *= 0.84; }
    if (st.salti || st.salto >= 0.86) { const n = st.salti + (st.salto >= 0.86 ? 1 : 0); if (st.salto >= 0.86) st.saltiSumme++; const plus = n * (n + 1) / 2 * 5; st.kam += plus; st.u += 1.6 * n; st.ev.push({ t: 'trick', n, plus }); }
  }
  if (lang > 0.13) st.ev.push({ t: 'land', art, wucht, lang }); st.salto = 0; st.salti = 0; st.tauch = false;
  if (b.auf === 2 && st.auf !== 2) { st.dach++; st.ev.push({ t: 'dach' }); } st.auf = b.auf;
}

// Wo setzt er auf, wenn er so weiterfliegt? (für Landekreis und Hinweise)
export function landepunkt(st) {
  if (!st.luft) return null; let s = st.s, y = st.y, vy = st.vy; const g = G * st.leicht * (st.tauch ? 2.3 : 1), dt = 0.025;
  for (let i = 0; i < 200; i++) { vy -= g * dt; s += st.vh * dt; y += vy * dt; if (y <= st.T.h(s)) return { s, m: st.T.m(s), t: i * dt }; }
  return null;
}

function sammeln(st) {
  const K = st.T.kamelle, weit = st.schirm > 0; while (st.iK < K.length && K[st.iK].s < st.s - 9) st.iK++;
  if (st.luft && st.leicht < 1) for (let i = st.iK; i < K.length; i++) if (K[i].ziel) K[i].y += (K[i].ziel - K[i].y) * 0.12;
  for (let i = st.iK; i < K.length && K[i].s < st.s + 12; i++) {
    const k = K[i]; if (k.weg) continue;
    const ds = k.s - st.s, dx = k.x - st.x, dy = k.y - (st.y + 0.8), zug = weit && typeof k.art === 'number';
    if (zug ? ds > -4 && ds < 7 && Math.abs(dx) < 9 && Math.abs(dy) < 5.5 : Math.abs(ds) < 1.05 && Math.abs(dx) < 1.25 && Math.abs(dy) < 1.7) {
      k.weg = true;
      if (typeof k.art === 'string') { extra(st, k.art); st.ev.push({ t: 'extra', art: k.art, k }); continue; }
      const wert = k.art === 3 ? 10 : k.art === 4 ? 5 : 1; st.kam += wert; st.serie++; st.tSerie = 1.4; st.ev.push({ t: 'kam', wert, serie: st.serie, k, zug });
    }
  }
}
function treffer(st) {
  const D = st.T.dinge; while (st.iD < D.length && D[st.iD].s < st.s - 60) st.iD++;
  if (st.schutz > 0) return false;
  for (let i = st.iD; i < D.length; i++) {
    const d = D[i]; if (d.s > st.s + 40) break; if (d.um || Math.abs(d.s - st.s) > d.l + 0.4 || Math.abs(d.x - st.x) > d.w + RAD) continue;
    if (st.y > st.T.h(d.s) + d.h * 0.92) { if (!d.drueber) { d.drueber = true; st.ev.push({ t: 'drueber', d }); } continue; }
    if (d.typ !== 'torwand') d.um = true;
    const ring = st.ring && !d.weich;
    if (d.typ === 'torwand') st.vx = -Math.sign(d.x) * 9;
    if (d.weich) { st.u *= st.turbo ? 0.95 : 0.74; if (st.luft) st.vh *= 0.85; st.ev.push({ t: 'weich', d }); if (st.schutz <= 0) st.schutz = 0.35; return false; }
    if (ring || st.turbo > 0 && d.typ !== 'torwand' && d.typ !== 'auto') { if (ring) st.ring = 0; st.u *= 0.9; st.schutz = 1; st.ev.push({ t: 'boing', d, ring }); return false; }
    const weg = Math.min(st.kam, 8); st.kam -= weg; if (!st.rums) st.bisRums = meter(st); st.rums++; st.serie = 0;
    if (st.luft) { st.vh *= 0.3; st.vy = Math.max(st.vy, 3); } else st.u *= 0.22;
    st.purzel = 0.85; st.schutz = 1.5; st.salto = 0; st.salti = 0; st.turbo = 0; if (d.typ !== 'torwand') st.vx = (st.x < d.x ? -1 : 1) * 5;
    st.ev.push({ t: 'rums', d, weg }); return false;
  }
  return false;
}
// Mitrutscher: folgen dem freien Weg, lassen sich überholen und anrempeln
function jecken(st) {
  const T = st.T, c = st._c, vor = st.jecke.length;
  if (st.s > st.naechsterJeck && vor < 4) { const s = st.s + 125; T.bis(s + 90); st.jecke.push(jeck(st, Math.floor(st.r() * 4), s, klemm(T.weg(s) + 1.5 - 3 * st.r(), -4.4, 4.4))); st.jecke[vor].u = 20; st.naechsterJeck = st.s + 190 + 160 * st.r(); }
  for (const j of st.jecke) {
    const ich = j.s < st.s + 200, dt = TAKT; if (!ich) continue;
    j.wackel += dt; j.purzel = Math.max(0, j.purzel - dt);
    let w = T.weg(j.s + 13) + j.seite * 1.3 + Math.sin(j.wackel * 0.8) * 0.5; if (Math.abs(j.s - st.s) < 14 && Math.abs(w - st.x) < 2.2) { const q = Math.sign(j.x - st.x) || j.seite; w = st.x + q * 2.4; if (Math.abs(w) > 5.2) w = st.x - q * 2.4; } j.ziel = klemm(w, -5.2, 5.2); j.vx += klemm((j.ziel - j.x) * 22 - j.vx * 8, -50, 50) * dt; j.x = klemm(j.x + j.vx * dt, -XMAX, XMAX);
    if (j.luft) { j.vy -= G * dt; j.s += j.vh * dt; j.y += j.vy * dt; const y = T.h(j.s); if (j.y <= y) { const m = T.m(j.s), k = 1 / Math.sqrt(1 + m * m); j.u = Math.max(8, j.vh * k + j.vy * m * k); j.luft = false; j.y = y; } } else {
      const m = T.m(j.s), k = 1 / Math.sqrt(1 + m * m); j.u += (-G * m * k - 1.8 - 0.0088 * j.u * j.u) * dt * 0.7 + (j.eigen - j.u) * 0.55 * dt; j.u = Math.max(7, j.u);
      const ns = j.s + j.u * k * dt, frei = j.y + j.u * m * k * dt - 0.5 * G * dt * dt, y = T.boden(ns, j.x, c).y; if (y - j.y < 0.9) { if (frei > y + 1e-4) { j.luft = true; j.vh = j.u * k; j.vy = j.u * m * k; j.y = frei; } else j.y = y; } else j.y = T.h(ns); j.s = ns;
    }
    if (!j.vorbei && st.s > j.s + 0.6) { j.vorbei = true; if (st.t > 2.5) { const knapp = Math.abs(j.x - st.x) < 2.1; st.ueberholt++; st.kam += knapp ? 5 : 3; st.ev.push({ t: 'ueberholt', knapp, art: j.art }); } }
    if (Math.abs(j.s - st.s) < 1.5 && Math.abs(j.x - st.x) < 1.35 && Math.abs(j.y - st.y) < 1.4 && !j.stoss) { const v = Math.sign(st.x - j.x) || 1; st.vx = v * 7; j.vx = -v * 8; j.stoss = 170; j.purzel = 0.5; if (st.s < j.s) { st.u *= 0.93; j.u *= 1.12; } st.ev.push({ t: 'rempler', art: j.art, x: (st.x + j.x) / 2 }); }
    if (j.stoss) j.stoss--;
    if (j.s < st.pflug.s + 3.5 && !j.weg) { j.weg = true; if (st.s - j.s < 60) st.ev.push({ t: 'jeckWeg', art: j.art }); }
  }
  st.jecke = st.jecke.filter((j) => !j.weg && j.s > st.s - 90);
}

// ---------------------------------------------------------------- Aufträge
export const AUFTRAEGE = [
  ['meter', 300, 'Rutsche 300 Meter weit', 20], ['kam', 25, 'Sammle 25 Kamelle in einer Fahrt', 20], ['spitze', 100, 'Werde 100 km/h schnell', 20],
  ['ueberholt', 3, 'Überhole 3 Jecke in einer Fahrt', 25], ['sauber', 3, 'Lande 3-mal sauber am Hang', 25], ['meter', 700, 'Rutsche durch das Stadttor', 30],
  ['salti', 1, 'Lande einen Salto', 30], ['kam', 60, 'Sammle 60 Kamelle in einer Fahrt', 30], ['dach', 1, 'Rutsch über ein Bahndach', 35],
  ['blitz', 110, 'Lass dich mit 110 km/h blitzen', 35], ['meter', DOM + 90, 'Rutsche bis zum Dom', 50], ['ueberholt', 7, 'Überhole 7 Jecke in einer Fahrt', 40],
  ['salti', 3, 'Lande 3 Salti in einer Fahrt', 45], ['kam', 120, 'Sammle 120 Kamelle in einer Fahrt', 45], ['ohneRums', 900, 'Rutsche 900 Meter ohne Rums', 50],
  ['meter', DOM + 340, 'Rutsche auf die Rheinbrücke', 60], ['sauber', 10, 'Lande 10-mal sauber am Hang', 50], ['blitz', 125, 'Lass dich mit 125 km/h blitzen', 55],
  ['dach', 3, 'Rutsch über 3 Bahndächer', 60], ['meter', RUNDE, 'Rutsche einmal durch ganz Köln', 100], ['salti', 6, 'Lande 6 Salti in einer Fahrt', 70],
  ['kam', 220, 'Sammle 220 Kamelle in einer Fahrt', 80], ['ohneRums', 2000, 'Rutsche 2.000 Meter ohne Rums', 90], ['ueberholt', 15, 'Überhole 15 Jecke in einer Fahrt', 80],
  ['meter', 4000, 'Rutsche 4.000 Meter weit', 120], ['blitz', 140, 'Lass dich mit 140 km/h blitzen', 100], ['meter', RUNDE * 2, 'Rutsche bis in die Nacht', 200]
];
export function wert(st, art) {
  switch (art) { case 'meter': return meter(st); case 'ohneRums': return st.rums ? st.bisRums || 0 : meter(st); case 'spitze': return Math.floor(st.spitze); case 'salti': return st.saltiSumme; case 'blitz': return st.blitz ? st.blitz.v : 0; default: return st[art] || 0; }
}

// ---------------------------------------------------------------- Spielstand
export const LEER = { v: 1, rekord: 0, tag: null, kam: 0, spiele: 0, gesamt: 0, figur: 'pitter', figuren: ['pitter'], schlitten: 'holz', schlittenDa: ['holz'], spur: 'ringel', spuren: ['ringel'], ausr: { schal: 0, seife: 0, schirm: 0 }, auftrag: 0, erledigt: 0, orte: [], blitz: 0, seed: 0, gelernt: [], musik: true, klang: true };
export const BUEDCHEN = {
  schlitten: [['holz', 'Omas Holzschlitten', 0], ['blech', 'Backblech', 120], ['reifen', 'Gummireifen', 250], ['reibekuchen', 'Reibekuchen', 450], ['wanne', 'Badewanne', 700], ['sofa', 'Omas Sofa', 1100]],
  figur: [['pitter', 'Pitter', 0], ['clown', 'Clown', 300], ['biene', 'Biene', 500], ['cowboy', 'Cowboy', 800], ['gardist', 'Gardist', 1200]],
  spur: [['ringel', 'Ringel', 0], ['blau', 'Eisblau', 80], ['konfetti', 'Konfetti', 220], ['regenbogen', 'Regenbogen', 400], ['gold', 'Gold', 900]],
  ausr: [60, 150, 320, 600]
};
export function ladeStand(text) {
  const g = structuredClone(LEER); let d = null; try { d = JSON.parse(text); } catch { /* leer oder kaputt */ }
  if (!d || typeof d !== 'object') return g;
  const zahl = (v, max = 1e9) => Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0;
  for (const f of ['rekord', 'kam', 'spiele', 'gesamt', 'erledigt', 'blitz', 'seed']) g[f] = zahl(d[f], 4294967295);
  g.auftrag = zahl(d.auftrag, AUFTRAEGE.length);
  for (const [feld, liste, art] of [['figur', 'figuren', 'figur'], ['schlitten', 'schlittenDa', 'schlitten'], ['spur', 'spuren', 'spur']]) {
    const ids = BUEDCHEN[art].map((e) => e[0]); g[liste] = [...new Set([ids[0], ...(Array.isArray(d[liste]) ? d[liste].filter((e) => ids.includes(e)) : [])])]; if (g[liste].includes(d[feld])) g[feld] = d[feld];
  }
  if (d.ausr) for (const f of Object.keys(g.ausr)) g.ausr[f] = zahl(d.ausr[f], 4);
  if (d.tag && typeof d.tag === 'object' && /^\d{4}-\d\d-\d\d$/.test(d.tag.d)) g.tag = { d: d.tag.d, m: zahl(d.tag.m) };
  g.orte = Array.isArray(d.orte) ? d.orte.filter((e) => Number.isInteger(e) && e >= 0 && e < 6) : []; g.gelernt = Array.isArray(d.gelernt) ? d.gelernt.filter((e) => typeof e === 'string').slice(0, 20) : [];
  g.musik = d.musik !== false; g.klang = d.klang !== false; return g;
}

// ---------------------------------------------------------------- Test-Spieler: schaut voraus, weicht aus, reagiert verzögert. fehler = Anteil verschlafener Reihen
export function bot({ seed = 5, reaktion = 0.3, fehler = 0.05, tricks = 0.3, tauchen = 0.7, zittern = 0.3, plan = 0.12, wissen = 0.1 } = {}) {
  const r = zufall(seed); let ziel = 0, denk = 0, blind = new Map(), trick = 0, tauch = 0;
  return (st) => {
    const T = st.T, ein = { x: ziel, hoch: false, runter: false }, v = st.luft ? st.vh : st.u; T.bis(st.s + 280);
    if (st.luft && st.tLuft < 0.03) { trick = r() < tricks ? 0.12 : 0; tauch = r() < tauchen ? 1 : 0; }
    if (st.luft) {
      // Wo landet er ohne und mit Bauchklatscher? Lieber auf den Hang als in die Senke
      const flug = (g, vy) => { let s = st.s, y = st.y, t = 0; while (y > T.h(s) && t < 4) { vy -= g * 0.03; s += st.vh * 0.03; y += vy * 0.03; t += 0.03; } return [T.m(s), t]; };
      const [m1, t1] = flug(G * st.leicht, st.vy); if (trick && st.tLuft > trick && t1 > 0.95 && !st.salto && !st.tauch) { ein.hoch = true; trick = 0; }
      if (tauch && !st.tauch && !st.salto && st.tLuft > 0.25) { const [m2] = flug(G * 2.3 * st.leicht, Math.min(st.vy, 0) - 7); if (m1 > -0.2 && m2 < -0.3) ein.runter = true; }
    }
    if ((denk -= TAKT) > 0) return ein; denk = plan * (0.7 + 0.6 * r());
    const weit = v * 1.5 + 6, kosten = (x) => {
      let k = Math.abs(x - T.weg(st.s + v * 0.7)) * wissen + Math.abs(x - st.x) * 0.35;
      for (let i = st.iD; i < T.dinge.length; i++) { const d = T.dinge[i]; if (d.s > st.s + weit) break; if (d.um || d.s < st.s + 0.5) continue; if (!blind.has(d.nr)) blind.set(d.nr, r() < fehler ? 1 : 0); if (blind.get(d.nr) || d.s > st.s + weit - v * reaktion) continue; const luecke = Math.abs(d.x - x) - d.w - 0.75; if (luecke < 0) k += (d.weich ? 14 : 40) * (1.6 - (d.s - st.s) / weit); else if (luecke < 0.4) k += 3; const zeit = (d.s - st.s) / Math.max(8, v), weg = Math.abs(x - st.x); if (luecke < 0 && zeit > 0.2 && weg / 9 < zeit) k += 4; }
      for (let i = st.iK; i < T.kamelle.length; i++) { const e = T.kamelle[i]; if (e.s > st.s + weit * 0.8) break; if (!e.weg && e.s > st.s && Math.abs(e.x - x) < 1.1 && e.y - T.h(e.s) < 2.5) k -= typeof e.art === 'string' ? 5 : 0.8; }
      return k;
    };
    let best = 1e9; for (let x = -5; x <= 5.01; x += 0.5) { const k = kosten(x); if (k < best) { best = k; ziel = x; } }
    ziel += (r() + r() - 1) * zittern; ein.x = ziel; return ein;
  };
}
