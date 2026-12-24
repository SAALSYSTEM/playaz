// Schneeballschlacht – Regeln: zwei Mauern, Werfen, Ducken, Rutschen, die sechs Tiere, Fundstücke, Dachlawine, Turnier, Speicherstand.
// Ohne DOM und mit festen Zeitschritten, damit Tests und Duell gleich rechnen.
// x läuft quer von -1,5 bis 1,5, d längs von 0 (meine Mauer) bis 1 (Mauer drüben).
export const DT = 1 / 60, SPALTEN = 5, BREITE = 0.8, RANDX = 1.5, STARK = 3, MAX_BAELLE = 5, HERZEN = 5;
export const T = { runter: 0.13, rauf: 0.16, formen: 0.6, flicken: 0.75, pause: 0.26, schutz: 1.3, benommen: 1.05, start: 1.1, hoch: 1.35, riese: 0.95, eis: 0.62, lasch: 0.9, gefroren: 2.6, duell: 0.85, duellHoch: 1.6 };
export const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
export const spalte = (x) => klemme(Math.round(x / BREITE) + 2, 0, SPALTEN - 1), mitte = (i) => (i - 2) * BREITE;
export const wuerfel = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------- Tiere
// lugt: so weit schauen Ohren oder Mütze aus der Deckung, wenn das Tier hockt
export const TIERE = {
  hase: { name: 'Hoppel', art: 'Hase', lugt: 0.24 }, hoernchen: { name: 'Flitz', art: 'Eichhörnchen', lugt: 0.12 }, pinguin: { name: 'Pino', art: 'Pinguin', lugt: 0.12 },
  fuchs: { name: 'Fiete', art: 'Fuchs', lugt: 0.14 }, eule: { name: 'Olli', art: 'Eule', lugt: 0.1 }, baer: { name: 'Brummi', art: 'Eisbär', lugt: 0.2 }
};
export const FIGUREN = Object.keys(TIERE);
// Können je Stufe: zielen = Streuung, ausholen = sichtbare Vorwarnung, flug = Flugzeit, sieht/weicht = wie schnell und wie oft es deinem Ball ausweicht
const STUFEN = [null,
  { zielen: 0.24, ausholen: 0.8, flug: 0.95, lauer: [0.15, 0.55], pause: [0.5, 1], sieht: 0.4, weicht: 0.32, lauf: 1.8, flickt: 0.2, bogen: 0, lacht: 2 },
  { zielen: 0.17, ausholen: 0.58, flug: 0.82, lauer: [0.1, 0.4], pause: [0.35, 0.8], sieht: 0.32, weicht: 0.5, lauf: 2.3, flickt: 0.4, bogen: 0.55, lacht: 1.7 },
  { zielen: 0.1, ausholen: 0.4, flug: 0.68, lauer: [0.06, 0.28], pause: [0.2, 0.55], sieht: 0.27, weicht: 0.62, lauf: 2.8, flickt: 0.55, bogen: 0.8, lacht: 1.3 }];
const EIGEN = {
  hase: { pause: 0.72, lauer: 0.7, lauf: 1.4 }, hoernchen: { pause: 1.1, weicht: 0.8 }, pinguin: { weicht: 0.75 }, fuchs: { weicht: 1.1 },
  eule: { weicht: 1.35, lauer: 1.1 }, baer: { weicht: 0.45, pause: 1.05, lauer: 1.1, lauf: 0.75, flickt: 1.5 }
};
function koennen(art, stufe) {                                      // stufenlos zwischen den drei Stützstellen
  const s = klemme(stufe, 1, 3), i = Math.min(2, Math.floor(s)), a = STUFEN[i], b = STUFEN[i + 1], m = (x, y) => x + (y - x) * (s - i), e = EIGEN[art], k = {};
  for (const n in a) { const f = e[n] || 1; k[n] = Array.isArray(a[n]) ? a[n].map((v, j) => m(v, b[n][j]) * f) : m(a[n], b[n]) * f; }
  return k;
}

// ---------------------------------------------------------------- Turnier: drei Pokale mit je sechs Duellen
export const ORTE = [{ id: 'dorf', name: 'Dorf-Pokal' }, { id: 'wald', name: 'Wald-Pokal' }, { id: 'eisburg', name: 'Eis-Pokal' }];
const du = (g, dinge = [], o = {}) => ({ g, dinge, ...o });
export const DUELLE = [
  du([['hase', 1, 3]], [], { lehre: true }), du([['hoernchen', 1, 4]]), du([['pinguin', 1.1, 5]]), du([['fuchs', 1.2, 5]], ['kakao']), du([['eule', 1.2, 5]], ['kakao']), du([['baer', 1.3, 7]], ['kakao']),
  du([['hase', 1.5, 6]], ['schaufel', 'kakao']), du([['hoernchen', 1.6, 6]], ['riesen', 'schaufel']), du([['pinguin', 1.6, 6]], ['schlitten', 'riesen'], { mann: 0 }), du([['fuchs', 1.8, 6]], ['kakao', 'riesen'], { dach: 1 }), du([['eule', 1.7, 6]], ['schlitten', 'riesen']), du([['baer', 1.9, 9]], ['kakao', 'schlitten', 'schaufel'], { dach: 1 }),
  du([['hase', 1.6, 4], ['hoernchen', 1.6, 4]], ['eis', 'kakao']), du([['pinguin', 2.2, 7]], ['eis', 'riesen'], { dach: -1, mann: 0.35 }), du([['fuchs', 2.2, 7]], ['hund', 'schlitten'], { mann: -0.3 }), du([['eule', 1.8, 5], ['hase', 1.8, 4]], ['hund', 'kakao', 'riesen'], { mann: 0 }), du([['hoernchen', 2.1, 5], ['pinguin', 2.1, 5]], ['eis', 'hund', 'schaufel'], { dach: 1 }), du([['baer', 2.6, 12]], ['kakao', 'riesen', 'schlitten', 'hund'], { dach: -1 })
].map((d, i) => ({ nr: i + 1, ort: ORTE[Math.floor(i / 6)].id, ...d }));
export const DINGE = { kakao: 'Kakao', schaufel: 'Schaufel', riesen: 'Riesenball', eis: 'Eisball', schlitten: 'Schlitten', hund: 'Schneehund' };

// ---------------------------------------------------------------- Aufbau
let nummer = 0;
const mauer = () => Array(SPALTEN).fill(STARK);
const koerper = (o) => ({ x: 0, zx: 0, h: 1, unten: false, herzen: HERZEN, max: HERZEN, schutz: 0, gefroren: 0, schild: 0, ...o });
export function gegner(art, stufe, herzen, x = 0) {
  return koerper({ art, stufe, herzen, max: herzen, x, zx: x, h: 0, unten: true, pose: 'lauert', holt: 0, riese: 0, benommen: 0, sperre: 0, huepf: 0, k: koennen(art, stufe), skript: null, id: ++nummer });
}
export function neuesDuell({ g = [['hase', 1, 3]], dinge = [], dach = 0, mann = null, ort = 'dorf', seed = 1, herzen = HERZEN, sturmAb = 80, lehre = false, fern = false, endlos = false } = {}) {
  const zufall = wuerfel(seed), D = {
    t: 0, phase: 'start', ort, zufall, dinge, fern, lehre, endlos, sturmAb, sturm: 0, ev: [], baelle: [], ding: null, dingT: 7 + zufall() * 4, dingNr: 0, koeder: null, hund: null, geschafft: 0, mann: mann === null ? null : neuerMann(mann),
    hier: { mauer: mauer(), dach: null, leute: [] }, drueben: { mauer: mauer(), dach: dach ? { x: dach * 1.42, da: true, t: 0 } : null, leute: [] },
    zahl: { wuerfe: 0, treffer: 0, kassiert: 0, serie: 0, beste: 0 }
  };
  D.ich = koerper({ herzen, max: Math.max(HERZEN, herzen), vorrat: 3, form: 0, flick: 0, naechster: '', steht: 0, sperre: 0, haelt: false });
  D.hier.leute = [D.ich];
  g.forEach(([art, stufe, h], i) => D.drueben.leute.push(gegner(art, stufe, h, g.length > 1 ? (i ? 0.9 : -0.9) : 0)));
  return D;
}
// Der Schneemann in der Feldmitte hält gerade Bälle auf, von beiden Seiten. Kurven und hohe Bögen kommen an ihm vorbei.
export const MANN = { stark: 4, breit: 0.36, zurueck: 13 };
export function neuerMann(x) { return { x, stark: MANN.stark, da: true, t: 9 }; }
const melde = (D, e, o) => { D.ev.push({ e, ...o, ...(D.durch ? { ball: D.durch } : null) }); };
export const lebt = (g) => g.herzen > 0;
const normal = (D) => { let s = 0; for (let i = 0; i < 4; i++) s += D.zufall(); return (s - 2) * 1.73; };      // Mittel 0, Streuung 1
const zw = (D, [a, b]) => a + D.zufall() * (b - a);
// Unsichtbarer Ausgleich: Wer hinten liegt, hat es mit etwas gemütlicheren Tieren zu tun, wer überlegen ist, mit flinkeren
export const AUSGLEICH = 0.75;
function passeAn(D, g) {
  const l = D.drueben.leute, sie = l.reduce((a, q) => a + q.herzen, 0) / l.reduce((a, q) => a + q.max, 0), ich = Math.min(1, D.ich.herzen / HERZEN);
  g.k = koennen(g.art, g.stufe + AUSGLEICH * (D.endlos ? ich - 0.7 : ich - sie));
}

// ---------------------------------------------------------------- Meine Bewegungen
export function halte(D, an) { if (D.phase === 'ende') return; const i = D.ich; if (an && !i.haelt) { i.form = 0; i.flick = 0; } i.haelt = an; }
export function rutsche(D, x) { D.ich.zx = klemme(x, -RANDX, RANDX); }
// ziel: Stelle drüben; hoch: hoher Bogen; drall: Kurve (-1 bis 1); tempo: 0 bis 1; lasch: angetippt statt gewischt; ding: auf das Fundstück gezielt
export function wirf(D, { ziel, hoch = false, drall = 0, tempo = 0.5, lasch = false, ding = false }) {
  const i = D.ich;
  if (D.phase !== 'kampf' || i.sperre > 0 || i.gefroren > 0 || !lebt(i)) return null;
  if (!i.vorrat && !i.naechster) { melde(D, 'leer'); return null; }
  let art = hoch ? 'hoch' : 'flach', dauer = hoch ? T.hoch : lasch ? T.lasch : 0.78 - 0.28 * klemme(tempo, 0, 1);
  if (i.naechster) { art = i.naechster; dauer = T[art === 'riesen' ? 'riese' : 'eis']; i.naechster = ''; hoch = false; } else i.vorrat--;
  if (D.fern) dauer = art === 'hoch' ? T.duellHoch : art === 'riesen' ? 1.15 : T.duell - (lasch ? -0.1 : 0.12 * klemme(tempo, 0, 1));
  let x1 = ziel;
  if (ding && D.ding && art !== 'hoch') { x1 = 2 * dingX(D, dauer * 0.5) - i.x; drall = 0; } else {
    // Zielhilfe: zieht den Ball ein Stück zum nächsten Tier
    let nah = null;
    for (const g of D.drueben.leute) if (lebt(g) && (hoch || g.h > 0.4)) { const a = Math.abs(g.x - x1); if (a < 0.62 && (!nah || a < Math.abs(nah.x - x1))) nah = g; }
    if (nah) x1 += (nah.x - x1) * (hoch ? 0.5 : 0.62);
  }
  x1 = klemme(x1, -2.4, 2.4); i.sperre = T.pause; i.steht = 0.26; D.zahl.wuerfe++;
  const b = { id: ++nummer, von: 'ich', art, x0: i.x + 0.12, x1, drall: klemme(drall, -1, 1), t: 0, dauer, ding: !!(ding && D.ding && art !== 'hoch') };
  D.baelle.push(b); melde(D, 'wurf', { von: 'ich', art, b });
  return b;
}
export function reibe(D, weg) { const i = D.ich; if (i.gefroren > 0) { i.gefroren = Math.max(0, i.gefroren - weg); if (!i.gefroren) melde(D, 'aufgetaut'); } }

// ---------------------------------------------------------------- Flugbahn
export const KURVE = 0.95;
export function lage(b) {
  const u = Math.min(1, b.t / b.dauer), bogen = 4 * u * (1 - u);
  return { u, d: b.von === 'ich' ? u : 1 - u, x: b.x0 + (b.x1 - b.x0) * u + b.drall * KURVE * Math.sin(Math.PI * u), hoch: bogen * (b.art === 'hoch' ? 2.7 : b.art === 'riesen' ? 0.75 : 0.34) };
}
// Wohin rutschen, wenn ein Ball von oben kommt? -1 links, 1 rechts
export const flucht = (D, b) => b.x1 >= D.ich.x ? (D.ich.x - 0.9 < -RANDX ? 1 : -1) : D.ich.x + 0.9 > RANDX ? -1 : 1;
export const dingX = (D, voraus = 0) => D.ding ? D.ding.x + Math.sin((D.ding.t + voraus) * 1.1 + D.ding.p) * D.ding.weite : 0;

// ---------------------------------------------------------------- Einschlag auf einer Seite. Gilt für beide Mauern gleich.
function brich(D, S, x, wucht) {
  const c = spalte(x), seite = S === D.hier ? 'hier' : 'drueben';
  if (Math.abs(x) > SPALTEN * BREITE / 2 || !S.mauer[c]) return false;
  S.mauer[c] = Math.max(0, S.mauer[c] - wucht); melde(D, 'mauer', { seite, c, x, stark: S.mauer[c], wucht });
  return true;
}
function treffer(D, S, p, art, x, schaden, wer) {
  const seite = S === D.hier ? 'hier' : 'drueben';
  if (p.schild > 0) { p.schild -= art === 'riesen' ? p.schild : 1; melde(D, 'schild', { seite, p, x, rest: p.schild }); return 'schild'; }
  if (p.riese > 0) { schaden++; p.riese = 0; melde(D, 'rums', { p }); }
  p.herzen = Math.max(0, p.herzen - schaden); p.schutz = T.schutz;
  if (art === 'eis' && lebt(p)) p.gefroren = T.gefroren;
  if (S === D.hier) { D.zahl.kassiert += schaden; D.zahl.serie = 0; if (!D.fern) lache(D, wer); } else { p.benommen = art === 'eis' ? T.gefroren : T.benommen; p.pose = 'getroffen'; p.skript = null; p.lacht = 0; p.holt = 0; D.zahl.treffer++; D.zahl.serie++; D.zahl.beste = Math.max(D.zahl.beste, D.zahl.serie); }
  melde(D, 'treffer', { seite, p, art, x, schaden, herzen: p.herzen, serie: D.zahl.serie });
  if (!lebt(p)) melde(D, 'besiegt', { seite, p });
  return 'treffer';
}
// Wer dich trifft, lacht erst einmal: Zeit zum Freiwischen und eine gute Gelegenheit zurückzuwerfen
function* lachen(D, g) { g.unten = false; g.riese = 0; g.holt = 0; g.rutscht = 0; g.pose = 'lauert'; g.lacht = g.k.lacht; g.zx = g.x; while ((g.lacht -= DT) > 0) yield; g.lacht = 0; }
function lache(D, wer) { for (const g of D.drueben.leute) if (lebt(g) && g.benommen <= 0 && g.gefroren <= 0) { if (g === wer || g.h > 0.5) g.skript = lachen(D, g); else { g.skript = (function* () { yield* warte(g.k.lacht); })(); } } }
export function einschlag(D, S, b) {
  const seite = S === D.hier ? 'hier' : 'drueben', x = b.x1, da = S.leute.filter((p) => lebt(p) && p.schutz <= 0);
  const nah = (r, f = () => true) => da.filter((p) => Math.abs(p.x - x) < r && f(p)).sort((a, c) => Math.abs(a.x - x) - Math.abs(c.x - x))[0];
  if (b.art === 'hoch') {
    if (S.dach && S.dach.da && Math.abs(S.dach.x - x) < 0.5) {                       // Hoher Ball aufs Vordach: die Schneehaube rutscht ab
      S.dach.da = false; S.dach.t = 0; const p = da.find((q) => Math.abs(q.x - S.dach.x) < 0.62); melde(D, 'dach', { seite, x: S.dach.x, traf: !!p });
      return p ? treffer(D, S, p, 'dach', S.dach.x, 2, b.wer) : 'dach';
    }
    const p = nah(0.55); if (p) return treffer(D, S, p, 'hoch', x, 1, b.wer);
    melde(D, 'daneben', { seite, x, art: 'hoch' }); return 'daneben';
  }
  if (S === D.drueben && D.koeder && D.koeder.h > 0.5 && Math.abs(D.koeder.x - x) < 0.42 && !nah(0.3, (q) => q.h > 0.45)) { D.koeder.t = 0; melde(D, 'koeder', { x: D.koeder.x }); return 'koeder'; }
  if (b.art === 'riesen') {
    const p = nah(0.85); for (const [dx, w] of [[0, 2], [-BREITE, 1], [BREITE, 1]]) brich(D, S, x + dx, w);
    if (p) return treffer(D, S, p, 'riesen', x, 2, b.wer);
    melde(D, 'daneben', { seite, x, art: 'riesen' }); return 'daneben';
  }
  const p = nah(0.5, (q) => q.h > 0.45 || !S.mauer[spalte(q.x)]); if (p) return treffer(D, S, p, b.art, x, 1, b.wer);
  if (brich(D, S, x, 1)) return 'mauer';
  melde(D, 'daneben', { seite, x, art: b.art }); return 'daneben';
}

// ---------------------------------------------------------------- Fundstücke
export function bekommt(D, wer, typ) {
  const ich = wer === 'ich', S = ich ? D.hier : D.drueben, p = S.leute.find(lebt); if (!p) return;
  if (typ === 'kakao') p.herzen = Math.min(p.max, p.herzen + 1);
  if (typ === 'schaufel') S.mauer = mauer();
  if (typ === 'schlitten') p.schild = 2;
  if (typ === 'riesen' || typ === 'eis') p.naechster = typ;
  if (typ === 'hund') { D.hund = { t: 0, von: ich ? 'ich' : 'drueben', geholt: false }; }
  melde(D, 'ding', { typ, wer, p });
}
export function neuesDing(D, typ, x, p, weite, id) { D.ding = { typ, x, p, weite, id, t: 0 }; melde(D, 'dingDa', { typ }); }
function dingTakt(D) {
  if (D.ding) { D.ding.t += DT; if (D.ding.t > 11) { D.ding = null; melde(D, 'dingWeg'); } return; }
  if (!D.dinge.length || D.fern || D.sturm) return;
  if ((D.dingT -= DT) > 0) return;
  D.dingT = 9 + D.zufall() * 5; let typ = D.dinge[Math.floor(D.zufall() * D.dinge.length)];
  if (typ === 'kakao' && D.ich.herzen >= D.ich.max) typ = D.dinge[(D.dinge.indexOf(typ) + 1) % D.dinge.length];
  if (typ === 'kakao' && D.ich.herzen >= D.ich.max) return;
  if (D.mann && D.mann.da) neuesDing(D, typ, D.mann.x + (D.zufall() < 0.5 ? -0.85 : 0.85), D.zufall() * 6, 0.12, ++D.dingNr); else neuesDing(D, typ, (D.zufall() - 0.5) * 0.8, D.zufall() * 6, 0.25 + D.zufall() * 0.45, ++D.dingNr);
}
export function trifftMann(D, b) {
  const m = D.mann, wucht = b.art === 'riesen' ? m.stark : 1; m.stark -= wucht; if (b.art !== 'riesen') b.weg = true; melde(D, 'mann', { id: b.id, von: b.von, stark: m.stark, x: m.x });
  if (m.stark <= 0) { m.da = false; m.t = 0; }
}
function hundTakt(D) {
  const h = D.hund; if (!h) return; h.t += DT;
  if (!h.geholt && h.t > 1.05) {
    h.geholt = true;
    if (h.von === 'ich') { D.ich.vorrat = Math.min(MAX_BAELLE, D.ich.vorrat + 3); for (const g of D.drueben.leute) { g.leer = 3.2; if (!D.fern) { g.skript = null; g.pose = 'lauert'; g.riese = 0; } } } else { D.ich.vorrat = 0; }
    melde(D, 'hund', { von: h.von });
  }
  if (h.t > 2.4) D.hund = null;
}

// ---------------------------------------------------------------- Wie die Tiere kämpfen: kleine Drehbücher, die Schritt für Schritt laufen
function* warte(s) { for (let t = s; t > 0; t -= DT) yield; }
function* laufe(g, x) { g.zx = klemme(x, -RANDX, RANDX); while (Math.abs(g.x - g.zx) > 0.03) yield; }
function platz(D, g, fern = 0.5) {                                 // neues Versteck: lieber hinter heiler Mauer, nicht beim anderen Tier
  const wahl = []; let summe = 0;
  for (let i = 0; i < SPALTEN; i++) {
    const x = klemme(mitte(i), -RANDX, RANDX) + (D.zufall() - 0.5) * 0.3; if (Math.abs(x - g.x) < fern || D.drueben.leute.some((q) => q !== g && lebt(q) && Math.abs(q.zx - x) < 0.95)) continue;
    const w = 0.25 + D.drueben.mauer[i]; summe += w; wahl.push([klemme(x, -RANDX, RANDX), w]);
  }
  let r = D.zufall() * summe; for (const [x, w] of wahl) { r -= w; if (r <= 0) return x; } return wahl.length ? wahl[0][0] : g.x;
}
function* versteck(D, g, faktor = 1) {
  g.unten = true; g.riese = 0; if (g.pose !== 'geworfen') g.pose = 'lauert'; yield* warte(0.16); g.pose = 'lauert';
  yield* laufe(g, platz(D, g)); const c = spalte(g.x);
  for (let n = 0; n < 2 && D.drueben.mauer[c] < STARK && D.zufall() < g.k.flickt; n++) { yield* warte(0.7); D.drueben.mauer[c] = Math.min(STARK, D.drueben.mauer[c] + 1); melde(D, 'flick', { seite: 'drueben', c }); }
  yield* warte(zw(D, g.k.pause) * faktor); while (g.leer > 0) yield;
}
function* hoch(D, g) { g.unten = false; g.pose = 'lauert'; melde(D, 'taucht', { p: g }); while (g.h < 1) yield; }
function schiess(D, g, { art = 'flach', dx = 0, drall = 0, flug = 1 } = {}) {
  const i = D.ich, streu = normal(D) * g.k.zielen, dauer = art === 'hoch' ? 1.95 - 0.17 * g.stufe : art === 'riesen' ? 1.5 - 0.12 * g.stufe : g.k.flug * flug;
  if (D.mann && D.mann.da && art !== 'hoch' && !drall && g.stufe >= 1.5) { const m = (g.x + 0.28 + i.x + dx + streu) / 2 - D.mann.x; if (Math.abs(m) < MANN.breit + 0.06) drall = (m < 0 ? -1 : 1) * (0.5 + 0.2 * D.zufall()); }
  const b = { id: ++nummer, von: 'drueben', wer: g, art, x0: g.x + 0.28, x1: klemme(i.x + dx + streu * (art === 'hoch' ? 0.7 : 1), -1.9, 1.9), drall, t: 0, dauer };
  D.baelle.push(b); g.pose = 'geworfen'; D.letzter = D.t; D.letzterWer = g; melde(D, 'wurf', { von: 'drueben', art, b, p: g });
}
// Zu zweit holt immer nur ein Tier aus. Wer lange nur hockt, bekommt einen hohen Bogen über die Mauer.
const besetzt = (D, g) => D.drueben.leute.some((q) => q !== g && lebt(q) && (q.pose === 'holt' || q.riese > 0)) || D.drueben.leute.length > 1 && D.t - (D.letzter || 0) < 0.55 && D.letzterWer !== g;
function* wurf(D, g, o = {}) {
  while (besetzt(D, g)) yield;
  if (!o.art && D.hockt > 1 && oft(D, g.k.bogen)) o = { ...o, art: 'hoch' };
  const dauer = Math.max(0.2, g.k.ausholen * (o.eil || 1)); g.pose = 'holt'; melde(D, 'holt', { p: g });
  for (let t = 0; t < dauer; t += DT) { g.holt = t / dauer; yield; }
  g.holt = 0; schiess(D, g, o); yield* warte(o.nach ?? 0.32);
}
function* riesenwurf(D, g) {                                       // lange Vorwarnung; wer ihn dabei trifft, lässt den Ball auf ihn selbst fallen
  while (besetzt(D, g)) yield;
  const dauer = 1.75 - 0.2 * g.stufe; g.pose = 'holt'; melde(D, 'riese', { p: g });
  for (let t = 0; t < dauer; t += DT) { g.riese = Math.max(0.01, t / dauer); yield; }
  g.riese = 0; schiess(D, g, { art: 'riesen' }); yield* warte(0.7);
}
function* finte(D, g) { g.pose = 'holt'; melde(D, 'holt', { p: g }); yield* warte(g.k.ausholen * 0.7); g.pose = 'lauert'; yield* warte(0.3); }
const oft = (D, p) => D.zufall() < p;
function* kontra(D, g) { melde(D, 'brummt', { p: g }); g.unten = false; yield* warte(0.1); yield* wurf(D, g, { eil: 0.7 }); }

const KAMPF = {
  * hase(D, g) {                                                    // hüpft von Loch zu Loch, kurz oben, mal nur zum Gucken
    yield* versteck(D, g);
    if (g.stufe > 1.4 && oft(D, 0.35)) { yield* hoch(D, g); yield* warte(0.22); yield* versteck(D, g, 0.35); }
    yield* hoch(D, g); g.huepf = 1; yield* warte(zw(D, g.k.lauer)); yield* wurf(D, g);
    if (g.stufe > 1.4 && oft(D, 0.26 * g.stufe)) { g.huepf = 1; yield* wurf(D, g, { eil: 0.8 }); } yield* warte(0.3);
  },
  * hoernchen(D, g) {                                               // ganze Salven, danach steht es ohne Ball da
    yield* versteck(D, g); yield* hoch(D, g); yield* warte(zw(D, g.k.lauer)); const n = Math.round(g.stufe) + 1, seite = oft(D, 0.5) ? 1 : -1;
    for (let i = 0; i < n; i++) yield* wurf(D, g, { eil: i ? 0.5 : 1, dx: (i - (n - 1) / 2) * 0.42 * seite, nach: 0.14 });
    g.pose = 'geworfen'; yield* warte(1.45 - 0.2 * g.stufe);
  },
  * pinguin(D, g) {                                                 // rutscht beim Werfen an der Mauer entlang
    yield* versteck(D, g); const s = g.x > 0 ? -1 : 1; yield* hoch(D, g); yield* warte(zw(D, g.k.lauer) * 0.6);
    g.zx = klemme(g.x + s * (1.5 + D.zufall()), -RANDX, RANDX); g.rutscht = 0.5 + 0.17 * g.stufe; yield* warte(0.35 + D.zufall() * 0.3);
    const o = g.stufe > 1.4 ? { drall: s * (0.5 + D.zufall() * 0.5) } : {}; if (g.stufe > 2 && oft(D, 0.3)) o.art = 'eis'; yield* wurf(D, g, o); if (g.stufe > 1.4 && oft(D, 0.4)) yield* wurf(D, g, { eil: 0.75 });
    while (Math.abs(g.x - g.zx) > 0.05) yield; g.rutscht = 0; yield* warte(0.2);
  },
  * fuchs(D, g) {                                                   // Hut am Stock und angetäuschte Würfe
    yield* versteck(D, g);
    if (!D.koeder && oft(D, 0.34 + 0.08 * g.stufe)) { const x = platz(D, g, 0.9); if (Math.abs(x - g.x) > 0.75) { D.koeder = { x, h: 0, t: 2.6 }; melde(D, 'koederDa', { x }); yield* warte(0.75); } }
    yield* hoch(D, g); yield* warte(zw(D, g.k.lauer)); if (oft(D, 0.3 + 0.12 * g.stufe)) { yield* finte(D, g); yield* wurf(D, g, { eil: 0.62 }); } else yield* wurf(D, g);
    if (g.stufe > 2.2 && oft(D, 0.45)) yield* wurf(D, g, { art: 'hoch', eil: 0.8 }); yield* warte(0.25);
  },
  * eule(D, g) {                                                    // hohe Bögen, die auch hinter der Mauer treffen
    yield* versteck(D, g); yield* hoch(D, g); yield* warte(zw(D, g.k.lauer)); yield* wurf(D, g, { art: oft(D, 0.7) ? 'hoch' : 'flach' });
    if (g.stufe > 1.4 && oft(D, 0.45)) yield* wurf(D, g, { eil: 0.7, art: g.stufe > 2 && oft(D, 0.4) ? 'hoch' : 'flach', dx: g.stufe > 2 ? (oft(D, 0.5) ? 0.45 : -0.45) : 0 }); yield* warte(0.35);
  },
  * baer(D, g) {                                                    // Riesenbälle, viel Puste, flickt gern
    yield* versteck(D, g); yield* hoch(D, g); yield* warte(zw(D, g.k.lauer));
    if (oft(D, 0.42 + 0.05 * g.stufe)) yield* riesenwurf(D, g); else { const n = oft(D, 0.25 * g.stufe) ? 2 : 1; for (let i = 0; i < n; i++) yield* wurf(D, g, { eil: i ? 0.7 : 1.1 }); }
    if (g.stufe > 1.4 && oft(D, 0.3)) yield* wurf(D, g, { art: 'hoch' }); yield* warte(0.45);
  }
};
function* schau(D, g) {                                             // im Menü: gucken, hüpfen, ab und zu ein Ball in Richtung Bildschirm
  g.unten = true; g.pose = 'lauert'; yield* warte(0.3 + D.zufall() * 1.8); yield* hoch(D, g); if (oft(D, 0.45)) g.huepf = 1; yield* warte(1 + D.zufall() * 2.6);
  if (oft(D, 0.16) && !D.baelle.length) yield* wurf(D, g, { dx: g.x > 0 ? 0.25 : -0.25 }); yield* warte(0.5);
}
function* lehrstunde(D, g) {                                        // allererstes Duell: Hoppel wartet, bis er einmal getroffen wurde
  yield* warte(0.2); yield* hoch(D, g); while (!D.zahl.treffer) { if (g.h > 0.9 && oft(D, 0.012)) g.huepf = 1; yield; }
}
function* ersterWurf(D, g) { yield* versteck(D, g, 0.5); yield* hoch(D, g); yield* wurf(D, g); D.geworfen = true; yield* warte(0.5); }      // danach holt er sofort aus, damit jeder einmal das Ducken übt
function tierTakt(D, g) {
  if (g.schutz > 0) g.schutz -= DT; if (g.leer > 0) g.leer -= DT; if (g.huepf > 0) g.huepf = Math.max(0, g.huepf - DT / 0.42);
  if (!lebt(g)) { g.unten = true; g.h = Math.max(0, g.h - DT / 0.5); return; }
  if (g.gefroren > 0) { g.gefroren -= DT; if (g.gefroren <= 0) { g.benommen = 0; g.skript = versteck(D, g); } return; }
  if (g.benommen > 0) { g.benommen -= DT; g.rutscht = 0; if (g.benommen <= 0) { g.pose = 'lauert'; g.skript = D.schau ? null : g.art === 'baer' && oft(D, 0.2 + 0.2 * g.stufe) ? kontra(D, g) : versteck(D, g); } } else if (D.phase === 'kampf') {
    if (!g.skript) { if (!D.schau) passeAn(D, g); g.skript = D.schau ? schau(D, g) : D.lehre && !D.zahl.treffer ? lehrstunde(D, g) : D.lehre && !D.geworfen ? ersterWurf(D, g) : KAMPF[g.art](D, g); }
    for (const b of D.baelle) if (b.von === 'ich' && b.t >= g.k.sieht && !(b.gesehen || (b.gesehen = new Set())).has(g.id)) {        // sieht deinen Ball kommen
      b.gesehen.add(g.id); if (Math.abs(b.x1 - g.x) > 0.75 || D.lehre && D.zahl.treffer < 2) continue;
      if (b.art === 'hoch' || b.art === 'riesen') { if (oft(D, g.k.weicht * 0.9)) { const s = g.x > 0.6 ? -1 : g.x < -0.6 ? 1 : g.x >= b.x1 ? 1 : -1; g.zx = klemme(g.x + s * 0.95, -RANDX, RANDX); } } else if (g.h > 0.5 && g.holt < 0.55 && !g.riese && !(g.lacht > 0) && oft(D, g.k.weicht)) { g.skript = versteck(D, g, 0.6); melde(D, 'weicht', { p: g }); }
    }
    if (g.skript.next().done) g.skript = null;
  }
  const v = (g.rutscht || g.k.lauf) * DT, w = g.zx - g.x; g.vx = klemme(w, -v, v); g.x += g.vx;
  g.h = klemme(g.h + (g.unten && g.benommen <= 0 ? -DT / T.runter : DT / T.rauf), 0, 1);                        // getroffen: springt vor Schreck hoch
}

// ---------------------------------------------------------------- Ein Zeitschritt
export const unten = (D) => { const i = D.ich; return i.haelt && i.steht <= 0 && i.gefroren <= 0; };
export function takt(D) {
  D.t += DT; const i = D.ich;
  if (D.phase === 'start' && D.t >= T.start) { D.phase = 'kampf'; melde(D, 'los'); }
  // Ich
  if (i.sperre > 0) i.sperre -= DT; if (i.steht > 0) i.steht -= DT; if (i.schutz > 0) i.schutz -= DT;
  if (i.gefroren > 0) { i.gefroren -= DT; if (i.gefroren <= 0) { i.gefroren = 0; melde(D, 'aufgetaut'); } }
  const duckt = unten(D); if (duckt !== i.unten) { i.unten = duckt; melde(D, duckt ? 'duckt' : 'steht'); }
  i.h = klemme(i.h + (duckt ? -DT / T.runter : DT / T.rauf), 0, 1);
  D.hockt = duckt ? (D.hockt || 0) + DT : 0;
  const w = duckt ? i.zx - i.x : 0; i.vx = klemme(w, -3.4 * DT, 3.4 * DT); i.x += i.vx; if (!duckt) i.zx = i.x;
  if (duckt && i.h < 0.3 && D.phase !== 'ende') {
    if (i.vorrat < MAX_BAELLE) { if ((i.form += DT / T.formen) >= 1) { i.form = 0; i.vorrat++; melde(D, 'geformt', { n: i.vorrat }); } } else {
      const c = spalte(i.x); i.form = 0; if (D.hier.mauer[c] < STARK) { if ((i.flick += DT / T.flicken) >= 1) { i.flick = 0; D.hier.mauer[c]++; melde(D, 'flick', { seite: 'hier', c }); } } else i.flick = 0;
    }
  }
  // Drüben
  if (!D.fern) for (const g of D.drueben.leute) tierTakt(D, g);
  if (D.koeder) { const k = D.koeder; k.t -= DT; k.h = klemme(k.h + (k.t > 0 ? DT / 0.2 : -DT / 0.16), 0, 1); if (k.t <= 0 && k.h <= 0) D.koeder = null; }
  for (const S of [D.hier, D.drueben]) if (S.dach && !S.dach.da && (S.dach.t += DT) > 15) { S.dach.da = true; melde(D, 'dachVoll', { seite: S === D.hier ? 'hier' : 'drueben' }); }
  // Bälle
  if (D.mann) { D.mann.t += DT; if (!D.mann.da && D.mann.t > MANN.zurueck) { D.mann = neuerMann(D.mann.x); D.mann.t = 0; melde(D, 'mannDa'); } }
  for (const b of D.baelle) {
    if (b.weg) continue; const vor = b.t / b.dauer; b.t += DT; const u = b.t / b.dauer;
    if (D.mann && D.mann.da && vor < 0.5 && u >= 0.5 && b.art !== 'hoch' && !(D.fern && b.von !== 'ich') && Math.abs(lage(b).x - D.mann.x) < MANN.breit) { trifftMann(D, b); if (b.weg) continue; }
    if (D.ding && vor < 0.5 && u >= 0.5 && b.art !== 'hoch' && b.art !== 'riesen' && !(D.fern && b.von !== 'ich') && Math.abs(lage(b).x - dingX(D)) < 0.36) {
      const { typ, id } = D.ding; b.weg = true; melde(D, 'dingTreffer', { typ, id, von: b.von, b: b.id }); if (!D.fern) { D.ding = null; bekommt(D, b.von, typ); } continue;
    }
    if (u < 1) continue;
    if (b.von === 'ich') { if (D.fern) { b.wartet = true; if (b.t > b.dauer + 1.2) b.weg = true; } else { b.weg = true; einschlag(D, D.drueben, b); } } else { b.weg = true; D.durch = b.fern || 0; einschlag(D, D.hier, b); D.durch = 0; }
  }
  if (D.baelle.some((b) => b.weg)) D.baelle = D.baelle.filter((b) => !b.weg);
  dingTakt(D); hundTakt(D);
  if (D.phase !== 'kampf') return D;
  // Schneesturm: nach langer Zeit bröckeln beide Mauern, damit jedes Duell ein Ende findet
  if (D.schau) return D;
  if (!D.sturm && D.t > D.sturmAb) { D.sturm = 1; D.sturmT = 0; melde(D, 'sturm'); }
  if (D.sturm && (D.sturmT += DT) > 4) { D.sturmT = 0; for (const S of D.fern ? [D.hier] : [D.hier, D.drueben]) { const voll = S.mauer.map((v, k) => [v, k]).filter(([v]) => v); if (voll.length) brich(D, S, mitte(voll[Math.floor(D.zufall() * voll.length)][1]), 1); } }
  if (D.fern) return D;
  if (!lebt(i)) { D.phase = 'ende'; D.sieg = false; melde(D, 'ende', { sieg: false }); } else if (!D.drueben.leute.some(lebt)) {
    if (D.endlos) { D.geschafft++; melde(D, 'naechster', { n: D.geschafft }); D.drueben.leute = [naechstesTier(D)]; } else { D.phase = 'ende'; D.sieg = true; melde(D, 'ende', { sieg: true }); }
  }
  return D;
}

// ---------------------------------------------------------------- Dauerschneeball: ein Tier nach dem anderen, die eigenen Herzen bleiben
export function naechstesTier(D) {
  const n = D.geschafft, vor = D.drueben.leute[0]?.art, wahl = FIGUREN.slice(0, klemme(2 + n, 2, 6)).filter((a) => a !== vor), art = n && n % 6 === 5 ? 'baer' : wahl[Math.floor(D.zufall() * wahl.length)];
  const g = gegner(art, 1 + n * 0.11, art === 'baer' ? 4 : n < 3 ? 2 : 3, 0); g.skript = (function* () { yield* warte(1.5); })(); D.sturmAb = D.t + 60; D.sturm = 0;
  D.dingT = Math.min(D.dingT, 3); return g;
}
export const neuerDauerlauf = (seed) => { const D = neuesDuell({ g: [['hase', 1, 2]], dinge: ['kakao', 'schaufel', 'riesen', 'kakao', 'schlitten', 'eis', 'hund'], ort: 'eisburg', seed, endlos: true, sturmAb: 60 }); return D; };

// Nach jeder Niederlage im selben Duell (bis dreimal): ein Extra-Herz, und die Tiere werfen gemütlicher
export const mitHilfe = (d, n) => ({ ...d, herzen: HERZEN + n, g: d.g.map(([a, s, h]) => [a, Math.max(1, s - 0.22 * n), h]) });

// ---------------------------------------------------------------- Wertung und Speicherstand
export const sterneFuer = (D) => !D.sieg ? 0 : D.zahl.kassiert <= 1 ? 3 : D.zahl.kassiert <= 3 ? 2 : 1;       // nach verlorenen Herzen, damit Extra-Herzen keine Sterne schenken
export const leererStand = () => ({ v: 1, sterne: {}, rekord: 0, treffer: 0, spiele: 0, siege: 0, duelle: 0, gesehen: [], figur: 'hase', musik: true, klang: true });
export function ladeStand(text) {
  const s = leererStand(); let r; try { r = JSON.parse(text); } catch { return s; } if (!r || typeof r !== 'object' || Array.isArray(r)) return s;
  const zahl = (v, max = 1e7) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0;
  if (r.sterne && typeof r.sterne === 'object') for (let n = 1; n <= DUELLE.length; n++) { const v = zahl(r.sterne[n], 3); if (!v) break; s.sterne[n] = v; }      // Duelle nur der Reihe nach
  for (const k of ['rekord', 'treffer', 'spiele', 'siege', 'duelle']) s[k] = zahl(r[k]);
  if (Array.isArray(r.gesehen)) s.gesehen = [...new Set(r.gesehen.filter((x) => typeof x === 'string' && x.length < 24))].slice(0, 60);
  if (figurenFrei(s).includes(r.figur)) s.figur = r.figur; s.musik = r.musik !== false; s.klang = r.klang !== false;
  return s;
}
export const freigeschaltet = (s) => Math.min(DUELLE.length, Object.keys(s.sterne).length + 1);
export const sterneSumme = (s) => Object.values(s.sterne).reduce((a, v) => a + v, 0);
// Figuren für das Duell Handy gegen Handy: zwei von Anfang an, die anderen nach dem ersten Sieg gegen sie
export const figurenFrei = (s) => ['hase', 'pinguin', ...['hoernchen', 'fuchs', 'eule', 'baer'].filter((a) => s.sterne[DUELLE.find((d) => d.g[0][0] === a).nr])];
export function verbuche(s, n, D) {
  const k = sterneFuer(D), alt = s.sterne[n] || 0; s.spiele++; s.treffer += D.zahl.treffer; if (!D.sieg) return { sterne: 0, neu: false };
  s.siege++; if (n <= freigeschaltet(s) && k > alt) s.sterne[n] = k; return { sterne: k, neu: !alt };
}
