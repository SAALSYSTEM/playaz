// Kopiert die Spiellogik (SCHRÄGLAGE, SEITENWECHSEL, PUNKTLANDUNG, PAPIERPILOT, DARTFIEBER, LEITUNGSCHAOS, AUSFAHRT FREI, KERKERLAUF, LETZTE BASTION, ROCKET REELS, ROULETTE, TEXAS HOLD'EM, PUTT-PROFI, NEUNMALKLUG, NEON COAST, PLUMPSGLAS, ROTE WELLE, KAPERKURS) in die Edge Functions (sie brauchen dieselben Dateien wie der Browser).
// node tools/edge-sync.mjs         kopiert
// node tools/edge-sync.mjs --check prüft nur, ob die Kopien aktuell sind (Exit-Code 1, wenn nicht)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FUNKTIONEN = [
  { quelle: 'public/spiele/schraeglage', ziel: 'supabase/functions/schraeglage-lauf', dateien: ['sim.js', 'levels.js', 'det.js', 'planck.js'] },
  { quelle: 'public/spiele/seitenwechsel', ziel: 'supabase/functions/seitenwechsel-lauf', dateien: ['sim.js'] },
  { quelle: 'public/spiele/punktlandung', ziel: 'supabase/functions/punktlandung-lauf', dateien: ['sim.js'] },
  { quelle: 'public/spiele/papierpilot', ziel: 'supabase/functions/papierpilot-lauf', dateien: ['sim.js', 'strecke.js'] },
  { quelle: 'public/spiele/dartfieber', ziel: 'supabase/functions/dartfieber-lauf', dateien: ['sim.js'] },
  { quelle: 'public/spiele/leitungschaos', ziel: 'supabase/functions/leitungschaos-lauf', dateien: ['sim.js'] },
  { quelle: 'public/spiele/ausfahrt-frei', ziel: 'supabase/functions/ausfahrt-lauf', dateien: ['sim.js', 'raetsel.js'] },
  { quelle: 'public/spiele/kerkerlauf', ziel: 'supabase/functions/kerkerlauf-lauf', dateien: ['logik.js'] },
  { quelle: 'public/spiele/letzte-bastion', ziel: 'supabase/functions/bastion-lauf', dateien: ['logik.js'] },
  { quelle: 'public/spiele/rocket-reels', ziel: 'supabase/functions/rocket-reels', dateien: ['engine.js'] },
  { quelle: 'public/spiele/roulette', ziel: 'supabase/functions/rocket-reels', dateien: ['roulette.js'] },
  { quelle: 'public/spiele/texas-holdem', ziel: 'supabase/functions/rocket-reels', dateien: ['poker.js'] },
  { quelle: 'public/spiele/putt-profi', ziel: 'supabase/functions/putt-profi-runde', dateien: ['logik.js', 'bahnen.js', 'teile.js'] },
  { quelle: 'public/spiele/neunmalklug', ziel: 'supabase/functions/neunmalklug-lauf', dateien: ['sim.js'] },
  { quelle: 'public/spiele/neon-coast', ziel: 'supabase/functions/neon-coast-lauf', dateien: ['tagesnacht.js', 'engine.js', 'welt.js', 'daten.js', 'bilder.js', 'det.js'] },
  { quelle: 'public/spiele/plumpsglas', ziel: 'supabase/functions/plumpsglas-lauf', dateien: ['engine.js'] },
  { quelle: 'public/spiele/rote-welle', ziel: 'supabase/functions/rote-welle-lauf', dateien: ['engine.js'] },
  { quelle: 'public/spiele/kaperkurs', ziel: 'supabase/functions/kaperkurs-lauf', dateien: ['engine.js'] }
];
let veraltet = 0;
for (const fn of FUNKTIONEN) for (const f of fn.dateien) {
  const a = readFileSync(join(ROOT, fn.quelle, f), 'utf8'); let b = ''; try { b = readFileSync(join(ROOT, fn.ziel, f), 'utf8'); } catch (e) {}
  if (a === b) continue;
  if (process.argv.includes('--check')) { console.error('Veraltet: ' + fn.ziel + '/' + f); veraltet++; } else { writeFileSync(join(ROOT, fn.ziel, f), a); console.log('Kopiert: ' + fn.ziel + '/' + f); }
}
if (veraltet) process.exit(1);
