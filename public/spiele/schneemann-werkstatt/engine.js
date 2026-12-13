// Schneemann-Werkstatt – Regeln ohne Grafik: Teile, Plätze am Schneemann, Wünsche der Tierfreunde,
// Sterne, Geschenke, Park und Spielstand. Läuft im Browser und in Node (Tests).

export const STORE = 'schneemann.v1';

// Kugeln (Mitte in Original-Pixeln, bezogen auf die Mitte der Bauchkugel; Radien = halbe sichtbare Breite)
export const KUGELN = [
  { id: 'schneekugel_bauch', name: 'Bauch', r: 160, y: 0 },
  { id: 'schneekugel_oberkoerper', name: 'Oberkörper', r: 120, y: -224 },
  { id: 'schneekugel_kopf', name: 'Kopf', r: 88, y: -390 }
];
const KO = -390, OB = -224;

// Reiter in der Werkzeugleiste
export const REITER = [
  { id: 'gesicht', name: 'Gesicht', icon: 'moehrennase' },
  { id: 'huete', name: 'Hüte', icon: 'bommelmuetze_rot' },
  { id: 'kleidung', name: 'Kleidung', icon: 'ringelschal_rot' },
  { id: 'dinge', name: 'Spaß', icon: 'luftballon_rot' }
];

// Plätze am Schneemann. a = Anker: c Mitte, b unten, t oben; x/y in Original-Pixeln.
export const PLAETZE = {
  umhang: { a: 't', x: 0, y: -352 },
  arme: { a: 'c', x: 0, y: OB - 18 },
  oberteil: { a: 'c', x: 0, y: OB + 14 },
  knoepfe: { a: 'c', x: 0, y: OB + 10 },
  tutu: { a: 'c', x: 0, y: -84 },
  hals: { a: 't', x: 0, y: -338 },
  augen: { a: 'c', x: 0, y: KO - 18 },
  nase: { a: 'c', x: 38, y: KO + 8 },
  mund: { a: 'c', x: 0, y: KO + 42 },
  bart: { a: 'c', x: 4, y: KO + 30 },
  brille: { a: 'c', x: 0, y: KO - 18 },
  hut: { a: 'b', x: 0, y: KO - 36 },
  hand_l: { a: 'c', x: -236, y: OB - 22 },
  hand_r: { a: 'c', x: 236, y: OB - 22 }
};
// Zeichenreihenfolge von hinten nach vorn
export const EBENEN = ['umhang', 'hand_l', 'hand_r', 'arme', 'kugel0', 'kugel1', 'oberteil', 'knoepfe', 'tutu', 'kugel2', 'hals', 'augen', 'nase', 'mund', 'bart', 'brille', 'hut'];

// Alle Teile. mit = Wunschtext („Ich wünsche mir einen Schneemann mit …“), dx/dy = Feinkorrektur am Platz.
// loch = Öffnung im Bild [Mitte x, Mitte y, Radius x, Radius y, Höhe oben (Faktor, für den hinteren Rand)] als Anteil der Bildgröße (Hutöffnung, Schalschlaufe,
// Halsausschnitt): Dort scheint der Schneemann durch, das Teil sitzt also wirklich am Kopf/Hals. halt = Höhe der
// Öffnungsmitte in Original-Pixeln (bezogen auf die Bauchmitte). deckel = Farbe, mit der ein Hut unten geschlossen wird.
export const TEILE = {
  kohleaugen_paar: { name: 'Kohleaugen', mit: 'Kohleaugen', platz: 'augen', reiter: 'gesicht', start: true },
  moehrennase: { name: 'Möhrennase', mit: 'einer Möhrennase', platz: 'nase', reiter: 'gesicht', start: true },
  kohlemund: { name: 'Lachmund', mit: 'einem lachenden Mund', platz: 'mund', reiter: 'gesicht', start: true },
  knoepfe_dreiergruppe: { name: 'Knöpfe', mit: 'Kohleknöpfen', platz: 'knoepfe', reiter: 'gesicht', start: true },
  astarme: { name: 'Ast-Arme', mit: 'Ast-Armen', platz: 'arme', reiter: 'gesicht', start: true, bild: 'astarm_rechts' },
  schnurrbart: { name: 'Schnurrbart', mit: 'einem Schnurrbart', platz: 'bart', reiter: 'gesicht' },
  sonnenbrille: { name: 'Sonnenbrille', mit: 'einer Sonnenbrille', platz: 'brille', reiter: 'gesicht' },
  brille_rund: { name: 'Runde Brille', mit: 'einer runden Brille', platz: 'brille', reiter: 'gesicht' },

  bommelmuetze_rot: { name: 'Bommelmütze', mit: 'einer roten Bommelmütze', platz: 'hut', reiter: 'huete', start: true, loch: [0.494, 0.862, 0.38, 0.098, 1.6], halt: -446, deckel: '#d63a3c', dx: 2 },
  zylinder: { name: 'Zylinder', mit: 'einem Zylinder', platz: 'hut', reiter: 'huete', loch: [0.5, 0.826, 0.375, 0.091], halt: -446, deckel: '#2a2a33' },
  kochtopf_hut: { name: 'Kochtopf', mit: 'einem Kochtopf als Hut', platz: 'hut', reiter: 'huete', loch: [0.5, 0.816, 0.339, 0.116], halt: -446, deckel: '#aeb2ba' },
  krone: { name: 'Krone', mit: 'einer Krone', platz: 'hut', reiter: 'huete', loch: [0.5, 0.824, 0.321, 0.083], halt: -446, deckel: '#f4b82a' },
  ohrenschuetzer_rosa: { name: 'Ohrenschützer', mit: 'rosa Ohrenschützern', platz: 'hut', reiter: 'huete', a: 'c', dy: 6 },
  kochmuetze: { name: 'Kochmütze', mit: 'einer Kochmütze', platz: 'hut', reiter: 'huete', dy: 8 },
  strohhut_blume: { name: 'Strohhut', mit: 'einem Strohhut', platz: 'hut', reiter: 'huete', loch: [0.5, 0.775, 0.393, 0.118], halt: -446, deckel: '#f2b62f' },
  partyhut: { name: 'Partyhut', mit: 'einem Partyhut', platz: 'hut', reiter: 'huete', dy: 0 },
  weihnachtsmuetze_gruen: { name: 'Weihnachtsmütze', mit: 'einer grünen Weihnachtsmütze', platz: 'hut', reiter: 'huete', loch: [0.575, 0.84, 0.37, 0.1, 1.7], halt: -446, deckel: '#f0e2c4', dx: -16 },

  ringelschal_rot: { name: 'Roter Schal', mit: 'einem roten Schal', platz: 'hals', reiter: 'kleidung', start: true, loch: [0.496, 0.143, 0.313, 0.064, 3.4], halt: -316 },
  sternenschal_blau: { name: 'Sternenschal', mit: 'einem blauen Sternenschal', platz: 'hals', reiter: 'kleidung', loch: [0.486, 0.143, 0.296, 0.054, 3.6], halt: -316 },
  strickschal_gruen: { name: 'Grüner Schal', mit: 'einem grünen Schal', platz: 'hals', reiter: 'kleidung', loch: [0.508, 0.143, 0.32, 0.057, 3.4], halt: -316 },
  fliege_rot: { name: 'Fliege', mit: 'einer roten Fliege', platz: 'hals', reiter: 'kleidung', a: 'c', dy: 54 },
  krawatte_gestreift: { name: 'Krawatte', mit: 'einer Krawatte', platz: 'hals', reiter: 'kleidung', loch: [0.503, 0.107, 0.377, 0.05, 3.2], halt: -314 },
  weste_rot: { name: 'Weste', mit: 'einer roten Weste', platz: 'oberteil', reiter: 'kleidung', loch: [0.5, 0.131, 0.321, 0.082, 2.4], halt: -318 },
  regenjacke_gelb: { name: 'Regenjacke', mit: 'einer gelben Regenjacke', platz: 'oberteil', reiter: 'kleidung', loch: [0.5, 0.159, 0.207, 0.068, 2.6], halt: -318 },
  superheldenumhang_blau: { name: 'Umhang', mit: 'einem Superhelden-Umhang', platz: 'umhang', reiter: 'kleidung' },
  tutu_rosa: { name: 'Tutu', mit: 'einem rosa Tutu', platz: 'tutu', reiter: 'kleidung', loch: [0.5, 0.145, 0.25, 0.069, 2.6], halt: -128 },

  reisigbesen: { name: 'Besen', mit: 'einem Besen', platz: 'hand', reiter: 'dinge', start: true, dy: 40 },
  schneeschaufel_rot: { name: 'Schaufel', mit: 'einer Schaufel', platz: 'hand', reiter: 'dinge', dy: 40 },
  laterne: { name: 'Laterne', mit: 'einer Laterne', platz: 'hand', reiter: 'dinge', a: 't', dy: -12 },
  luftballon_rot: { name: 'Luftballon', mit: 'einem Luftballon', platz: 'hand', reiter: 'dinge', a: 'b', dy: 14 },
  zuckerstange: { name: 'Zuckerstange', mit: 'einer Zuckerstange', platz: 'hand', reiter: 'dinge', dy: 30 },
  gitarre: { name: 'Gitarre', mit: 'einer Gitarre', platz: 'hand', reiter: 'dinge', dy: 44 }
};
export const TEIL_IDS = Object.keys(TEILE);
export const START_TEILE = TEIL_IDS.filter((k) => TEILE[k].start);
// Reihenfolge der Geschenke (jeder fertige Auftrag schenkt das nächste Teil)
export const GESCHENKE = [
  'zylinder', 'sonnenbrille', 'schneeschaufel_rot', 'sternenschal_blau', 'krone', 'luftballon_rot', 'weste_rot',
  'partyhut', 'laterne', 'fliege_rot', 'kochtopf_hut', 'schnurrbart', 'superheldenumhang_blau', 'zuckerstange',
  'ohrenschuetzer_rosa', 'strickschal_gruen', 'gitarre', 'kochmuetze', 'regenjacke_gelb', 'brille_rund',
  'tutu_rosa', 'strohhut_blume', 'krawatte_gestreift', 'weihnachtsmuetze_gruen'
];

export const KUNDEN = {
  hase_muetzchen: { name: 'Hase Hoppel' },
  fuchs_schal: { name: 'Fuchs Fiete' },
  pinguin_ohrenschuetzer: { name: 'Pinguin Pino' },
  eisbaer_bommelmuetze: { name: 'Eisbär Brummi' },
  eichhoernchen_handschuhe: { name: 'Eichhörnchen Flitz' },
  eule_schal: { name: 'Eule Olli' }
};
export const KUNDEN_IDS = Object.keys(KUNDEN);

// Teile, die nie gewünscht werden (gehören ohnehin dazu)
const NIE_WUNSCH = new Set(['kohleaugen_paar', 'kohlemund', 'knoepfe_dreiergruppe']);
export const PARK_MAX = 40;
export const STERN_TEILE = 6;   // so viele Teile für den dritten Stern

// ---------- Bauen ----------
export const neuerBau = () => ({});
// Platzname eines Teils am Schneemann; Handteile wählen eine freie Hand (oder die zum Finger nähere)
export function platzFuer(bau, id, seite = 0) {
  const t = TEILE[id]; if (!t) return null;
  if (t.platz !== 'hand') return t.platz;
  if (seite < 0) return 'hand_l';
  if (seite > 0) return 'hand_r';
  if (bau.hand_r === id) return 'hand_r';
  if (bau.hand_l === id) return 'hand_l';
  if (!bau.hand_r) return 'hand_r';
  if (!bau.hand_l) return 'hand_l';
  return 'hand_r';
}
// Teil anlegen: gibt { platz, weg } zurück (weg = ersetztes Teil oder null)
export function anlegen(bau, id, seite = 0) {
  const platz = platzFuer(bau, id, seite); if (!platz) return null;
  // dasselbe Handteil in die andere Hand: alte Hand frei machen
  for (const h of ['hand_l', 'hand_r']) if (h !== platz && bau[h] === id) delete bau[h];
  const weg = bau[platz] && bau[platz] !== id ? bau[platz] : null;
  bau[platz] = id;
  return { platz, weg };
}
export function abnehmen(bau, platz) { const id = bau[platz] || null; delete bau[platz]; return id; }
export const teileAm = (bau) => Object.values(bau).filter((id) => TEILE[id]);
export const traegt = (bau, id) => teileAm(bau).includes(id);

// ---------- Wünsche ----------
// rnd: Zufallsfunktion 0..1 (Tests übergeben eine feste)
export function wunschFuer(save, rnd = Math.random) {
  const nr = save.auftraege;
  const n = nr < 1 ? 1 : nr < 4 ? 1 + (rnd() < 0.5 ? 1 : 0) : 2 + (rnd() < 0.4 ? 1 : 0);
  const pool = save.teile.filter((k) => TEILE[k] && !NIE_WUNSCH.has(k));
  const wahl = [], plaetze = new Set();
  let haende = 0;
  const passt = (k) => {
    const p = TEILE[k].platz;
    if (wahl.includes(k)) return false;
    if (p === 'hand') return haende < 2;
    return !plaetze.has(p);
  };
  const nimm = (k) => { wahl.push(k); if (TEILE[k].platz === 'hand') haende++; else plaetze.add(TEILE[k].platz); };
  if (save.neu && pool.includes(save.neu)) nimm(save.neu);   // das neue Geschenk gleich ausprobieren
  const rest = pool.slice();
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  for (const k of rest) { if (wahl.length >= n) break; if (passt(k)) nimm(k); }
  const kunden = KUNDEN_IDS.filter((k) => k !== save.letzterKunde);
  const kunde = kunden[Math.floor(rnd() * kunden.length) % kunden.length];
  return { kunde, teile: wahl };
}
export function wunschText(w) {
  const t = w.teile.map((k) => TEILE[k].mit);
  const liste = t.length > 1 ? t.slice(0, -1).join(', ') + ' und ' + t[t.length - 1] : t[0] || '';
  return `Ich wünsche mir einen Schneemann mit ${liste}!`;
}
export const wunschErfuellt = (bau, w) => !!w && w.teile.every((k) => traegt(bau, k));
export const gesichtFertig = (bau) => ['kohleaugen_paar', 'moehrennase', 'kohlemund'].every((k) => traegt(bau, k));
// 1 Stern: Wunsch, 2: Gesicht (Augen, Nase, Mund), 3: mindestens STERN_TEILE Teile
export function sterne(bau, w) {
  if (!wunschErfuellt(bau, w)) return 0;
  return 1 + (gesichtFertig(bau) ? 1 : 0) + (teileAm(bau).length >= STERN_TEILE ? 1 : 0);
}

// ---------- Fortschritt ----------
export const offeneGeschenke = (save) => GESCHENKE.filter((k) => !save.teile.includes(k));
// nächstes Geschenk auspacken: gibt die Teil-ID zurück oder null, wenn alles gesammelt ist
export function geschenkAuspacken(save) {
  const k = offeneGeschenke(save)[0] || null;
  if (k) { save.teile.push(k); save.neu = k; }
  return k;
}
// fertiger Auftrag: Sterne zählen, Schneemann in den Park
export function auftragFertig(save, bau, w) {
  const s = sterne(bau, w);
  save.auftraege++;
  save.sterne += s;
  if (w) save.letzterKunde = w.kunde;
  if (save.neu && w && w.teile.includes(save.neu)) save.neu = null;
  parkAufnehmen(save, bau, w ? w.kunde : null);
  return s;
}
export function parkAufnehmen(save, bau, kunde = null) {
  const b = {};
  for (const [p, id] of Object.entries(bau)) if (PLAETZE[p] && TEILE[id]) b[p] = id;
  save.park.push({ b, k: kunde });
  if (save.park.length > PARK_MAX) save.park.splice(0, save.park.length - PARK_MAX);
  save.gebaut++;
}
export const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const tagesgeschenkDa = (save, tag = heute()) => save.tag !== tag && offeneGeschenke(save).length > 0;

// ---------- Spielstand ----------
export const freshSave = () => ({ v: 1, teile: START_TEILE.slice(), neu: null, auftraege: 0, sterne: 0, gebaut: 0, park: [], tag: '', letzterKunde: null, mute: false, stimme: true });
export function sanitizeSave(s) {
  const f = freshSave();
  if (!s || typeof s !== 'object') return f;
  const zahl = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0);
  const teile = Array.isArray(s.teile) ? s.teile.filter((k, i, a) => TEILE[k] && a.indexOf(k) === i) : [];
  for (const k of START_TEILE) if (!teile.includes(k)) teile.unshift(k);
  const park = Array.isArray(s.park) ? s.park.filter((p) => p && typeof p.b === 'object' && p.b).map((p) => {
    const b = {}; for (const [pl, id] of Object.entries(p.b)) if (PLAETZE[pl] && TEILE[id]) b[pl] = id;
    return { b, k: KUNDEN[p.k] ? p.k : null };
  }).slice(-PARK_MAX) : [];
  return {
    v: 1, teile, neu: TEILE[s.neu] && teile.includes(s.neu) ? s.neu : null,
    auftraege: zahl(s.auftraege), sterne: zahl(s.sterne), gebaut: Math.max(zahl(s.gebaut), park.length), park,
    tag: typeof s.tag === 'string' ? s.tag.slice(0, 10) : '', letzterKunde: KUNDEN[s.letzterKunde] ? s.letzterKunde : null,
    mute: !!s.mute, stimme: s.stimme !== false
  };
}
