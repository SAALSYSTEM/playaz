// Gleich, gleich! – Regeln, Welten, Level und Fuchs Fiete (ohne DOM, auch in Node testbar).

// Welten: Motiv-IDs = Bilddateien in img/, Name = das, was vorgelesen wird
export const WELTEN = [
  { id: 'bauernhof', name: 'Bauernhof', farbe: ['#d9f2c4', '#9fd27f'], motive: [
    ['kueken', 'Küken'], ['ferkel', 'Ferkel'], ['kalb', 'Kälbchen'], ['lamm', 'Lämmchen'],
    ['ente', 'Entchen'], ['fohlen', 'Fohlen'], ['heuballen', 'Heuballen'], ['apfelbaum', 'Apfelbaum']] },
  { id: 'tierfreunde', name: 'Tierfreunde', farbe: ['#cfe9ff', '#a6d7a0'], motive: [
    ['elefant', 'Elefant'], ['panda', 'Panda'], ['frosch', 'Frosch'], ['katze', 'Katze'],
    ['loewe', 'Löwe'], ['hase', 'Hase'], ['fuchs', 'Fuchs']] },
  { id: 'kueche', name: 'Krümels Küche', farbe: ['#fff1d6', '#f6c98a'], motive: [
    ['maus', 'Maus'], ['kaese', 'Käse'], ['keks', 'Keks'], ['toast', 'Toast'],
    ['wolle', 'Wollknäuel'], ['kaetzchen', 'Kätzchen'], ['quietscheente', 'Quietscheente'], ['kuchen', 'Kuchen']] },
  { id: 'dschungel', name: 'Dino-Dschungel', farbe: ['#dff5c9', '#7cc46a'], motive: [
    ['dino', 'Dino'], ['langhals', 'Langhals'], ['dinofreund', 'Dino-Freundin'], ['blatt', 'Blatt'],
    ['mango', 'Mango'], ['kokosnuss', 'Kokosnuss'], ['baumhaus', 'Baumhaus'], ['ballon', 'Heißluftballon']] },
  { id: 'hexe', name: 'Hexenküche', farbe: ['#e7dcff', '#b49be6'], motive: [
    ['hexe', 'Hexe'], ['kater', 'Kater'], ['kuerbis', 'Kürbis'], ['pilz', 'Pilz'],
    ['fledermaus', 'Fledermaus'], ['mond', 'Mond'], ['bonbon', 'Bonbon'], ['kessel', 'Kessel']] },
  { id: 'feuerwehr', name: 'Feuerwehr', farbe: ['#ffe3d6', '#f7a98a'], motive: [
    ['feuerwehrauto', 'Feuerwehrauto'], ['feuerwehrmann', 'Feuerwehrmann'], ['katze-rot', 'Katze'], ['feuer', 'Feuer'],
    ['haus', 'Haus'], ['baum', 'Baum'], ['leiter', 'Leiter'], ['laterne', 'Laterne']] },
  { id: 'feen', name: 'Feenwelt', farbe: ['#ffe4f3', '#d9b8f0'], motive: [
    ['einhorn', 'Einhorn'], ['fee', 'Fee'], ['elf', 'Elf'], ['schmetterling', 'Schmetterling'],
    ['regenbogen', 'Regenbogen'], ['stern', 'Stern'], ['zauberstab', 'Zauberstab'], ['schloss', 'Wolkenschloss']] },
  // Reihenfolge je Welt: sechs Einstiegsmotive, drei Ergänzungen, drei Motive fürs Finale.
  { id: 'winter', name: 'Winterzauber', farbe: ['#e1faff', '#97c6f7'], motive: [
    ['gg-schneemann', 'Schneemann'], ['gg-bommelmuetze_rot', 'Bommelmütze'], ['gg-ringelschal_rot', 'Schal'],
    ['gg-eisbaer_bommelmuetze', 'Eisbär'], ['gg-schneeschaufel_rot', 'Schneeschaufel'], ['gg-kakao', 'Kakao'],
    ['gg-eule_schal', 'Eule'], ['gg-eiszapfen', 'Eiszapfen'], ['gg-reisigbesen', 'Besen'],
    ['gg-zylinder', 'Zylinder'], ['gg-ohrenschuetzer_rosa', 'Ohrenschützer'], ['gg-faeustling', 'Fausthandschuh']] },
  { id: 'hafen', name: 'Fischhafen', farbe: ['#d3faff', '#70c8e9'], motive: [
    ['gg-pinguin', 'Pinguin'], ['gg-fisch', 'Fisch'], ['gg-muenze', 'Münze'], ['gg-kescher', 'Kescher'],
    ['gg-kutter', 'Fischkutter'], ['gg-leuchtturm', 'Leuchtturm'], ['gg-moewe', 'Möwe'], ['gg-hummer', 'Hummer'],
    ['gg-poller', 'Poller'], ['gg-pose', 'Angelschwimmer'], ['gg-ring', 'Rettungsring'], ['gg-anker', 'Anker']] },
  { id: 'garten', name: 'Krümels Garten', farbe: ['#f5ffbd', '#8fdb90'], motive: [
    ['gg-schnecke', 'Schnecke'], ['gg-igel-0', 'Igel'], ['gg-kaefer-0', 'Käfer'], ['gg-kanne', 'Gießkanne'],
    ['gg-sonnenblume', 'Sonnenblume'], ['gg-stiefel', 'Gummistiefel'], ['gg-maulwurf', 'Maulwurf'], ['gg-harke', 'Harke'],
    ['gg-moehre', 'Möhre'], ['gg-kaninchen', 'Kaninchen'], ['gg-karre', 'Schubkarre'], ['gg-blume', 'Blume']] },
  { id: 'bahn', name: 'Eisenbahn', farbe: ['#d7f0ff', '#97c1e9'], motive: [
    ['gg-lok', 'Dampflok'], ['gg-bahnhof', 'Bahnhof'], ['gg-signal', 'Signal'], ['gg-koffer', 'Koffer'],
    ['gg-pfeife', 'Pfeife'], ['gg-tunnel', 'Tunnel'], ['gg-muetze', 'Schaffnermütze'], ['gg-ticket', 'Fahrkarte'],
    ['gg-glocke', 'Glocke'], ['gg-wagen', 'Waggon'], ['gg-gleis', 'Gleis'], ['gg-schranke', 'Schranke']] },
  { id: 'bau', name: 'Baustelle', farbe: ['#fff2bb', '#ffbc68'], motive: [
    ['gg-bagger', 'Bagger'], ['gg-turmkran', 'Turmkran'], ['gg-helm', 'Bauhelm'], ['gg-hammer', 'Hammer'],
    ['gg-karre', 'Schubkarre'], ['gg-kegel', 'Verkehrskegel'], ['gg-mischer', 'Betonmischer'], ['gg-kipplaster', 'Kipplaster'],
    ['gg-autokran', 'Autokran'], ['gg-lader', 'Radlader'], ['gg-raupe', 'Planierraupe'], ['gg-walze', 'Straßenwalze']] },
  { id: 'meer', name: 'Unterwasserwelt', farbe: ['#b2ffef', '#78b6ff'], motive: [
    ['gg-hai', 'Hai'], ['gg-krake', 'Krake'], ['gg-seepferd', 'Seepferdchen'], ['gg-qualle', 'Qualle'],
    ['gg-schildkroete', 'Schildkröte'], ['gg-seestern', 'Seestern'], ['gg-krabbe', 'Krabbe'], ['gg-clownfisch', 'Clownfisch'],
    ['gg-muschel', 'Muschel'], ['gg-wal', 'Wal'], ['gg-delfin', 'Delfin'], ['gg-rochen', 'Rochen']] },
  { id: 'all', name: 'Weltraum', farbe: ['#e0e0ff', '#9386ed'], motive: [
    ['gg-rakete', 'Rakete'], ['gg-astronaut', 'Astronaut'], ['gg-saturn', 'Saturn'], ['gg-ufo', 'Ufo'],
    ['gg-alien', 'Außerirdischer'], ['gg-sonne', 'Sonne'], ['gg-satellit', 'Satellit'], ['gg-teleskop', 'Teleskop'],
    ['gg-schnuppe', 'Sternschnuppe'], ['gg-sichel', 'Mond'], ['gg-erde', 'Erde'], ['gg-asteroid', 'Asteroid']] },
  { id: 'piraten', name: 'Pirateninsel', farbe: ['#fff2be', '#60d4cc'], motive: [
    ['gg-schatz', 'Schatztruhe'], ['gg-papagei', 'Papagei'], ['gg-schiff', 'Piratenschiff'], ['gg-anker', 'Anker'],
    ['gg-pirat', 'Pirat'], ['gg-karte', 'Schatzkarte'], ['gg-fernrohr', 'Fernrohr'], ['gg-insel', 'Insel'],
    ['gg-hut', 'Piratenhut'], ['gg-steuerrad', 'Steuerrad'], ['gg-kompass', 'Kompass'], ['gg-fass', 'Fass']] },
  { id: 'einsatz', name: 'Einsatzfahrzeuge', farbe: ['#e7f6ff', '#91bffa'], motive: [
    ['gg-polizei', 'Polizeiauto'], ['gg-heli', 'Hubschrauber'], ['gg-rettungshund', 'Rettungshund'], ['gg-loescher', 'Feuerlöscher'],
    ['gg-ring', 'Rettungsring'], ['gg-funk', 'Funkgerät'], ['gg-blaulicht', 'Blaulicht'], ['gg-motorrad', 'Polizeimotorrad'],
    ['gg-rettungsboot', 'Rettungsboot'], ['gg-krankenwagen', 'Krankenwagen'], ['gg-loeschwagen', 'Feuerwehrauto'], ['gg-abschlepper', 'Abschleppwagen']] },
  { id: 'obst', name: 'Obstgarten', farbe: ['#fff8b6', '#ffac99'], motive: [
    ['gg-erdbeere', 'Erdbeere'], ['gg-banane', 'Banane'], ['gg-kirschen', 'Kirschen'], ['gg-birne', 'Birne'],
    ['gg-trauben', 'Weintrauben'], ['gg-ananas', 'Ananas'], ['gg-kiwi', 'Kiwi'], ['gg-melone', 'Wassermelone'],
    ['gg-pflaume', 'Pflaume'], ['gg-apfel', 'Apfel'], ['gg-orange', 'Orange'], ['gg-pfirsich', 'Pfirsich']] },
  { id: 'ritter', name: 'Ritterburg', farbe: ['#f1e7ff', '#b69fe6'], motive: [
    ['gg-ritter', 'Ritter'], ['gg-drache', 'Drache'], ['gg-schild', 'Schild'], ['gg-krone', 'Krone'],
    ['gg-burg', 'Burg'], ['gg-ross', 'Pferd'], ['gg-fahne', 'Fahne'], ['gg-turm', 'Turm'],
    ['gg-kelch', 'Kelch'], ['gg-prinzessin', 'Prinzessin'], ['gg-koenig', 'König'], ['gg-visier', 'Ritterhelm']] },
  { id: 'glibber', name: 'Glibberland', farbe: ['#eaffba', '#7fe1ae'], motive: [
    ['gg-glibber', 'Glibber'], ['gg-kristall', 'Kristall'], ['gg-wolke', 'Wolke'], ['gg-pilz', 'Pilz'],
    ['gg-blume', 'Blume'], ['gg-haus', 'Haus'], ['gg-stein', 'Stein'], ['gg-sonne', 'Sonne'],
    ['gg-ziegel', 'Ziegelstein'], ['gg-busch', 'Busch'], ['gg-baum', 'Apfelbaum'], ['blatt', 'Blatt']] },
  { id: 'party', name: 'PlaySaal-Party', farbe: ['#fff5b9', '#ff9fc6'], motive: [
    ['fuchs', 'Fuchs'], ['maus', 'Maus'], ['hexe', 'Hexe'], ['dino', 'Dino'], ['gg-pinguin', 'Pinguin'], ['einhorn', 'Einhorn'],
    ['gg-glibber', 'Glibber'], ['gg-schneemann', 'Schneemann'], ['feuerwehrmann', 'Feuerwehrmann'],
    ['fee', 'Fee'], ['gg-ritter', 'Ritter'], ['gg-pirat', 'Pirat']] },
];

// Paare je Level (3 Level pro Welt). Fietes Gedächtnis: Wahrscheinlichkeit, sich eine aufgedeckte Karte zu merken.
const PAARE = [[3, 4, 6], [4, 6, 6], [4, 6, 8], [6, 6, 8], [6, 8, 8], [6, 8, 8], [6, 8, 8]];
const MERKEN = [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5];

export const LEVELS = [];
WELTEN.forEach((w, wi) => (PAARE[wi] ?? [6, 8, 8]).forEach((p, k) => LEVELS.push({ nr: LEVELS.length + 1, welt: wi, stufe: k + 1, paare: Math.min(p, w.motive.length), merken: MERKEN[wi] ?? 0.45 })));

export const MODI = ['allein', 'fiete', 'zwei'];
export const NAMEN = Object.fromEntries(WELTEN.flatMap((w) => w.motive));

// Kleiner fester Zufall (für Tests reproduzierbar)
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function mischen(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

// Neues Spiel. spieler: 0 = Kind (bzw. Spieler 1), 1 = Fiete (bzw. Spieler 2)
export function neu(levelNr, modus = 'allein', seed = Date.now()) {
  const lv = LEVELS[levelNr - 1]; if (!lv) throw new Error('Level fehlt: ' + levelNr);
  if (!MODI.includes(modus)) modus = 'allein';
  const r = rng(seed);
  const ids = WELTEN[lv.welt].motive.map(([id]) => id);
  let motive;
  // Die ursprünglichen Level behalten auch die Reihenfolge der Zufallsaufrufe.
  if (lv.nr <= 21) motive = mischen(ids, r).slice(0, lv.paare);
  else if (lv.stufe === 1) motive = ids.slice(0, 6);
  else if (lv.stufe === 2) motive = [...mischen(ids.slice(0, 6), r).slice(0, 5), ...ids.slice(6, 9)];
  else if (WELTEN[lv.welt].id === 'bau') motive = [ids[0], ids[1], ...ids.slice(6)];
  else motive = [ids[0], ...mischen(ids.slice(1, 9), r).slice(0, 4), ...ids.slice(9)];
  const karten = mischen(motive.flatMap((m) => [m, m]), r).map((m) => ({ m, offen: false, weg: -1 }));
  return rundenStart(levelNr, modus, karten, seed);
}

// Übungskarten teilen die Paar-ID m, können aber unterschiedliche Vorderseiten haben.
export function uebung(id, paare, seed = Date.now()) {
  const karten = mischen(paare.flatMap((paar, m) => paar.map(front => ({ m, front, offen: false, weg: -1 }))), rng(seed));
  return { ...rundenStart(0, 'allein', karten, seed), uebung: id };
}

export function sticker(best, wi) {
  const level = LEVELS.filter(l => l.welt === wi);
  return level.length > 0 && level.every(l => best[l.nr] >= 1);
}

function rundenStart(levelNr, modus, karten, seed) {
  return { level: levelNr, modus, karten, dran: 0, auf: [], paare: [0, 0], fehl: [0, 0], zuege: 0, gedaechtnis: {}, ende: false, seed: seed >>> 0 };
}

export const verdeckt = (s) => s.karten.map((k, i) => (!k.offen && k.weg < 0 ? i : -1)).filter((i) => i >= 0);
export const darf = (s, i) => !s.ende && s.auf.length < 2 && !!s.karten[i] && !s.karten[i].offen && s.karten[i].weg < 0;

// Eine Karte aufdecken. Ergebnis: 'erste' | 'paar' | 'daneben' | null (nicht erlaubt)
export function aufdecken(s, i, merkZufall = Math.random) {
  if (!darf(s, i)) return null;
  const k = s.karten[i]; k.offen = true; s.auf.push(i);
  // Fiete sieht jede aufgedeckte Karte, merkt sie sich aber nur manchmal (wie ein Kind)
  if (s.modus === 'fiete' && merkZufall() < LEVELS[s.level - 1].merken) s.gedaechtnis[i] = k.m;
  if (s.auf.length < 2) return 'erste';
  s.zuege++;
  const [a, b] = s.auf;
  if (s.karten[a].m === s.karten[b].m) {
    s.karten[a].weg = s.karten[b].weg = s.dran; s.paare[s.dran]++; s.auf = [];
    delete s.gedaechtnis[a]; delete s.gedaechtnis[b];
    if (s.karten.every((x) => x.weg >= 0)) s.ende = true;
    return 'paar';
  }
  s.fehl[s.dran]++;
  return 'daneben';
}

// Nach „daneben“: Karten wieder umdrehen, der andere ist dran (allein bleibt man dran)
export function zudecken(s) {
  for (const i of s.auf) s.karten[i].offen = false;
  s.auf = [];
  if (s.modus !== 'allein') s.dran = 1 - s.dran;
}

// Fiete wählt die nächste Karte – nur aus seinem Gedächtnis und den offen liegenden Karten
export function fieteWahl(s, r = Math.random) {
  const zu = verdeckt(s); if (!zu.length) return -1;
  const g = s.gedaechtnis, bekannt = (i) => Object.prototype.hasOwnProperty.call(g, i) && zu.includes(i);
  const unbekannt = zu.filter((i) => !bekannt(i));
  const zufall = (arr) => arr[Math.floor(r() * arr.length)];
  if (s.auf.length === 0) {
    // ein bekanntes Paar?
    const gesehen = {};
    for (const i of zu) if (bekannt(i)) { if (gesehen[g[i]] !== undefined) return gesehen[g[i]]; gesehen[g[i]] = i; }
    return unbekannt.length ? zufall(unbekannt) : zufall(zu);
  }
  const erste = s.auf[0], m = s.karten[erste].m;   // offen sichtbar
  const treffer = zu.find((i) => i !== erste && bekannt(i) && g[i] === m);
  if (treffer !== undefined) return treffer;
  const frei = unbekannt.filter((i) => i !== erste);
  return frei.length ? zufall(frei) : zufall(zu.filter((i) => i !== erste));
}

// Sterne: allein nach Fehlversuchen, gegen Fiete nach Ergebnis. Zu zweit gibt es keine Sterne.
export function sterne(s) {
  if (!s.ende || s.uebung) return 0;
  if (s.modus === 'allein') { const p = LEVELS[s.level - 1].paare, f = s.fehl[0]; return f <= p ? 3 : f <= 2 * p ? 2 : 1; }
  if (s.modus === 'fiete') return s.paare[0] > s.paare[1] ? 3 : s.paare[0] === s.paare[1] ? 2 : 1;
  return 0;
}

// Raster für n Karten im Hochformat: Spaltenzahl, die die größte Karte (3:4) ergibt
export function raster(n, breite, hoehe, luecke = 8) {
  let best = { spalten: 2, w: 0 };
  for (let sp = 2; sp <= 5; sp++) {
    const z = Math.ceil(n / sp);
    if (sp * z - n >= sp) continue;
    const w = Math.min((breite - luecke * (sp - 1)) / sp, ((hoehe - luecke * (z - 1)) / z) * 0.75);
    if (w > best.w + 0.5) best = { spalten: sp, zeilen: z, w: Math.floor(w) };
  }
  return best;
}

// Spielstand prüfen (localStorage kann alles enthalten)
export function ladeStand(roh) {
  const leer = { v: 1, best: {}, modus: 'allein', voice: true };
  let d; try { d = typeof roh === 'string' ? JSON.parse(roh) : roh; } catch { return leer; }
  if (!d || typeof d !== 'object') return leer;
  const best = {};
  if (d.best && typeof d.best === 'object') for (const [k, v] of Object.entries(d.best)) { const n = Number(k), st = Number(v); if (Number.isInteger(n) && n >= 1 && n <= LEVELS.length && st >= 1 && st <= 3) best[n] = Math.floor(st); }
  return { v: 1, best, modus: MODI.includes(d.modus) ? d.modus : 'allein', voice: d.voice !== false };
}
export const offenBis = (best) => { let n = 1; while (n < LEVELS.length && best[n]) n++; return n; };
