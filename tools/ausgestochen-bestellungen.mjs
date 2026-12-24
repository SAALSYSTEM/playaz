#!/usr/bin/env node
// Ausgestochen!: die 24 Bestellungen bauen. Zu jeder Liste von Formen gehört eine Dichte (Fläche der Formen geteilt durch Teigfläche): je höher, desto enger.
// Das Werkzeug rechnet daraus den Teig und sucht mit Neustarts eine Lösung, bei der alles aus einem Teig passt. Findet es keine, bricht es ab.
//   node tools/ausgestochen-bestellungen.mjs             alle bauen (einige Minuten), schreibt bestellungen.js und tests/ausgestochen-loesungen.json
//   node tools/ausgestochen-bestellungen.mjs 7,12        nur diese neu suchen
//   node tools/ausgestochen-bestellungen.mjs messen 7    Testspieler: wie oft reicht ein Teig? (Kind = bester aus 4 Zufallsplätzen, geübt = aus 25)
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
const ziel = new URL('../public/spiele/ausgestochen/bestellungen.js', import.meta.url), loes = new URL('../tests/ausgestochen-loesungen.json', import.meta.url);
if (!existsSync(ziel)) writeFileSync(ziel, 'export const BESTELLUNGEN = [];\n');
const E = await import('../public/spiele/ausgestochen/engine.js');

// Formen [Form, Anzahl, Sorte (1 hell, 2 Schoko)], Teigart, Dichte, dazu Naschstellen, Mandeln, Schokohälfte, Besuche der Katze, neue Form.
// Dahinter: So oft schafft ein Kind / ein geübter Testspieler alles aus einem Teig (gemessen mit je 60 Läufen, Zwischenwerte geschätzt).
const L = [
  { formen: [['stern', 3]], art: 'kreis', dichte: 0.34, neu: 'stern' },                                                                                      // 97 / 97
  { formen: [['stern', 2], ['herz', 2]], art: 'oval', dichte: 0.42, neu: 'herz' },                                                                            // 88 / 100
  { formen: [['tanne', 3], ['herz', 2]], art: 'kreis', dichte: 0.46, neu: 'tanne' },                                                                          // 85 / 100
  { formen: [['mond', 5]], art: 'oval', dichte: 0.48, neu: 'mond' },                                                                                         // 75 / 90
  { formen: [['glocke', 3], ['stern', 3]], art: 'eckig', dichte: 0.44, katze: 1, neu: 'glocke' },                                                             // 83 / 98
  { formen: [['mann', 4], ['herz', 2]], art: 'kreis', dichte: 0.46, katze: 1, neu: 'mann' },                                                                  // 67 / 97
  { formen: [['faeustling', 4], ['mond', 2]], art: 'wolke', dichte: 0.51, neu: 'faeustling' },                                                                // 66 / 84
  { formen: [['haus', 3], ['tanne', 3]], art: 'eckig', dichte: 0.495, loecher: 1, neu: 'haus' },                                                              // 58 / 79
  { formen: [['stange', 6]], art: 'oval', dichte: 0.49, loecher: 1, neu: 'stange' },                                                                          // 60 / 83
  { formen: [['pilz', 4], ['stern', 3]], art: 'bohne', dichte: 0.49, katze: 1, neu: 'pilz' },                                                                 // 56 / 86
  { formen: [['geschenk', 2], ['herz', 2], ['stange', 2]], art: 'eckig', dichte: 0.49, mandeln: 2, neu: 'geschenk' },                                         // 71 / 84
  { formen: [['rentier', 4], ['glocke', 2]], art: 'kreis', dichte: 0.48, loecher: 1, katze: 1, neu: 'rentier' },                                              // 50 / 78
  { formen: [['katze', 3, 1], ['herz', 3, 2]], art: 'kreis', dichte: 0.43, schoko: true, neu: 'katze' },                                                      // 78 / 85
  { formen: [['stiefel', 4], ['stern', 3]], art: 'tropfen', dichte: 0.47, mandeln: 2, neu: 'stiefel' },                                                       // 56 / 80
  { formen: [['krone', 4], ['mond', 3]], art: 'wolke', dichte: 0.47, loecher: 2, katze: 1, neu: 'krone' },                                                    // 46 / 74
  { formen: [['engel', 4, 1], ['stern', 3, 2]], art: 'eckig', dichte: 0.43, schoko: true, katze: 1, neu: 'engel' },                                           // 42 / 69
  { formen: [['pferd', 4], ['stange', 3]], art: 'bohne', dichte: 0.5, mandeln: 2, neu: 'pferd' },                                                             // 40 / 70
  { formen: [['flocke', 4], ['mond', 3]], art: 'kreis', dichte: 0.45, loecher: 1, katze: 2, neu: 'flocke' },                                                  // 41 / 65
  { formen: [['mann', 3], ['tanne', 3], ['stern', 3]], art: 'eckig', dichte: 0.48, katze: 1 },                                                                // 30 / 73
  { formen: [['haus', 2, 2], ['pilz', 3, 1], ['stange', 2, 1]], art: 'oval', dichte: 0.51, schoko: true, loecher: 1 },                                        // 37 / 61
  { formen: [['krone', 3], ['stiefel', 3], ['mond', 2]], art: 'tropfen', dichte: 0.5, mandeln: 3, katze: 1 },                                                 // 38 / 72
  { formen: [['rentier', 3], ['flocke', 2], ['herz', 3]], art: 'wolke', dichte: 0.485, loecher: 2, katze: 2 },                                                // 29 / 61
  { formen: [['engel', 3, 1], ['glocke', 2, 1], ['tanne', 3, 2]], art: 'eckig', dichte: 0.46, schoko: true, mandeln: 2, katze: 1 },                           // 37 / 60
  { formen: [['stern', 2], ['tanne', 2], ['rentier', 2], ['mann', 2], ['mond', 2]], art: 'kreis', dichte: 0.49, loecher: 1, mandeln: 2, katze: 2 }            // 39 / 59
];
const flaeche = (l, s) => l.formen.filter((f) => !s || f[2] === s).reduce((a, [f, n]) => a + n * E.maske(f, 0).zellen, 0);
function angaben(nr) { const l = L[nr - 1], a = flaeche(l); return { art: l.art, flaeche: Math.round(a / l.dichte), seed: nr * 17 + 3, ...(l.loecher ? { loecher: l.loecher } : {}), ...(l.mandeln ? { mandeln: l.mandeln } : {}), ...(l.schoko ? { schoko: Math.round(flaeche(l, 2) / a * 1000) / 1000 } : {}) }; }
const liste = (nr) => L[nr - 1].formen.flatMap(([form, n, sorte]) => Array.from({ length: n }, () => ({ form, sorte: sorte || 0 })));
function packe(teig, teile, seed) {
  const r = E.zufall(seed), t = { ...teig, g: teig.g.slice(), flaeche: teig.flaeche, schnitte: [] }, wege = [];
  for (const x of teile.map((q) => ({ ...q, w: E.maske(q.form, 0).zellen * (0.7 + r() * 0.6) })).sort((a, b) => b.w - a.w)) { const p = E.besterPlatz(t, x.form, { sorte: x.sorte, schritt: 3, drehschritt: 2, start: Math.floor(r() * 2), rnd: r }) || E.irgendwo(t, x.form, x.sorte); if (!p) return null; E.schneide(t, x.form, p.r, p.x, p.y); wege.push([x.form, p.r, p.x, p.y, p.sorte]); }
  return wege;
}
function spieler(nr, k, seed) { // legt jede Form an den besten aus k zufälligen passenden Plätzen
  const r = E.zufall(seed), t = E.neuerTeig(angaben(nr)), teile = liste(nr).sort(() => r() - 0.5);
  for (const x of teile) { let best = null, wert = -1, n = 0; for (let v = 0; v < 6000 && n < k; v++) { const d = Math.floor(r() * E.DREH), p = E.einrasten(t, x.form, d, 30 + r() * (E.B - 60), 30 + r() * (E.H - 60), x.sorte); if (!p) continue; n++; const m = E.maske(x.form, d).rand; let c = 0; for (let i = 0; i < m.length; i += 2) { const a = p.x + m[i], b = p.y + m[i + 1]; if (a < 0 || a >= E.B || b < 0 || b >= E.H || t.g[b * E.B + a] !== p.sorte) c++; } if (c > wert) { wert = c; best = p; } } best = best || E.irgendwo(t, x.form, x.sorte); if (!best) return false; E.schneide(t, x.form, best.r, best.x, best.y); }
  return true;
}
if (process.argv[2] === 'messen') { const nr = Number(process.argv[3] || 1); for (const [name, k] of [['Kind', 4], ['geübt', 25]]) { let n = 0; for (let s = 0; s < 30; s++) if (spieler(nr, k, nr * 1000 + s)) n++; console.log(`Bestellung ${nr}, ${name}: ${Math.round(n / 0.3)} % aus einem Teig`); } process.exit(0); }

const aus = existsSync(loes) ? JSON.parse(readFileSync(loes, 'utf8')) : {}, stimmt = (nr) => { const a = aus[nr]; if (!a || JSON.stringify(a.teig) !== JSON.stringify(angaben(nr))) return false; const t = E.neuerTeig(a.teig); for (const [f, r, x, y, s] of a.wege) { if (E.passt(t, f, r, x, y, s) !== s) return false; E.schneide(t, f, r, x, y); } return a.wege.length === liste(nr).length; };
for (const nr of process.argv[2] ? process.argv[2].split(',').map(Number) : L.map((_, i) => i + 1)) {
  if (stimmt(nr)) { console.log(`Bestellung ${nr}: Lösung stimmt noch`); continue; } const teig = E.neuerTeig(angaben(nr)), t0 = Date.now(); let w = null, i = 0; while (!w && i < 80) w = packe(teig, liste(nr), nr * 1000 + i++); if (!w) throw new Error(`Bestellung ${nr}: keine Lösung, Dichte senken`);
  aus[nr] = { teig: angaben(nr), wege: w }; console.log(`Bestellung ${nr}: ${w.length} Plätzchen, Teig ${teig.flaeche}, Lösung im ${i}. Anlauf, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
writeFileSync(loes, JSON.stringify(aus) + '\n');
const js = (o) => '{ ' + Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ') + ' }', f = (l) => '[' + l.map((x) => '[' + x.map((y) => typeof y === 'string' ? `'${y}'` : y).join(', ') + ']').join(', ') + ']';
writeFileSync(ziel, `// Bestellungen, gebaut und auf Lösbarkeit geprüft von tools/ausgestochen-bestellungen.mjs (nicht von Hand ändern).\n// formen = [Form, Anzahl, Sorte: 1 hell, 2 Schoko], teig = Angaben für neuerTeig(), katze = Besuche der Katze, neu = neue Form\nexport const BESTELLUNGEN = [\n${L.map((l, i) => `  { formen: ${f(l.formen)}, teig: ${js(aus[i + 1].teig)}, katze: ${l.katze || 0}${l.neu ? `, neu: '${l.neu}'` : ''} }`).join(',\n')}\n];\n`);
