# Fischhafen

Hafenspiel für Kinder ab 4 im Hochformat, Spielpfad **`/spiele/fischhafen`**. Vorbild ist der Fisch-Abschnitt einer Whiteout-Survival-Werbung, übertragen in die PlaySaal-Pinguinwelt mit eigenen Grafiken.

## Ablauf (zwei Gesten)
1. **Winde antippen** (oder ins Wasser tippen): Der Hafenpinguin läuft zur Winde, das Netz fährt im Bogen um einen Teil des Schwarms, zieht sich zusammen und kommt mit den zappelnden Fischen an den Kai. Am Sortiertisch springen die Portionen einzeln in den Korb, der Stapel wächst und wackelt.
2. **Gast antippen** (oder den Tresen, die rechte Hälfte oder den Pinguin mit dem Stapel): Der Pinguin trägt den Stapel zum Tresen, die Gäste nehmen die Portionen einzeln, pro Portion hüpft eine Münze in die Kasse, der nächste Gast rückt nach.

Erster Fang ab dem Tipp: rund 5 Sekunden. Kein Zeitlimit, kein Game-over. Tut das Kind ein paar Sekunden nichts, zeigt ein gelber Pfeil auf die nächste Stelle (in der allerersten Runde nach 1 Sekunde).

## Wirtschaft
| | |
|---|---|
| Portionen pro Fang | 4, mit großem Netz 6 |
| Münzen | 1 Hafenmünze je verkaufter Portion |
| Großes Netz | 8 Münzen (nach zwei Lieferungen), Bodenfeld neben der Winde |
| Förderband | 18 Münzen (nach drei Lieferungen mit großem Netz), Bodenfeld zwischen Sortiertisch und Tresen |

Mit Förderband fahren die Portionen einzeln zum Tresen und werden ohne Tipp verkauft; jeden Fang löst das Kind weiter selbst aus (die Winde ist sofort wieder bereit).

**Währung:** PlaySaal hat keine portalweite Shop-Währung (Casino-Coins gehören nur zu Rocket Reels/Roulette/Hold'em und sind ab 18). Die Hafenmünzen werden deshalb lokal im Spiel verwaltet.

## Robustheit
- Alle Regeln in `public/spiele/fischhafen/engine.js` (ohne Grafik, `tick(dt)` + drei Eingaben). Tippen außerhalb der passenden Phase wird ignoriert: Doppeltipps brechen nichts ab, jede Portion zahlt genau eine Münze.
- Spielstand `fischhafen.v1` (`muenzen`, `netz`, `band`, `offen`, `faenge`, `verkauft`, `mute`) wird nach jedem Fang, jeder Münze und jedem Kauf geschrieben. Portionen im Korb bzw. auf dem Band (`offen`) sind nach dem Neuladen wieder da. Cloud-Sync über den Präfix `fischhafen.` (Katalog-SQL `supabase/migrations/20261129090000_fischhafen.sql`).

## Bedienung
- Handy: Tippen, große Trefferflächen, kein Scrollen, Zoom gesperrt. Zurück-Knopf oben links (zur Spieleauswahl), Ton-Knopf oben rechts.
- Rechner: Maus wie Tippen; **Leertaste/Enter** = nächste sinnvolle Aktion, **W/1/←** Winde, **G/2/→** Gast, **K/B/3** Ausbau kaufen, **M** Ton.

## Grafiken und Ton
Alle 17 Motive stammen von ChatGPT (Originale in `design/fischhafen/fh-*.png`, geliefert am 29.11.2026); fehlt eins, zeichnet das Spiel einen Platzhalter. Neue ChatGPT-Bilder nach `design/fischhafen/PROMPTS.md` erzeugen, als `design/fischhafen/fh-<name>.png` ablegen, dann `python3 tools/fischhafen-assets.py` (WebP nach `public/spiele/fischhafen/img/`, Eintrag in `bilder.js`). Die Hafenszene wird im Spielraster 400 × 720 verankert, die Uferkante im Code (`kanteY`) folgt dem gelieferten Bild; Lageplan als Referenz: `design/fischhafen/ref-layout.png`.

Kachel (`public/bilder/fischhafen.webp`, 720 × 720) und Teilen-Vorschau (`public/bilder/fischhafen-og.jpg`, 1200 × 630, Titel in Fredoka): `node tools/fischhafen-cover.mjs` – nimmt `fh-kachel.png`/`fh-social.png`, falls vorhanden, sonst einen gezeichneten Szenenausschnitt.

Hintergrundlied `fischhafen/musik.mp3` (Pixabay „The Mountain – Kids Loop“, 64 kbit/s, Schleife): startet mit dem ersten Tipp, folgt dem Ton-Knopf, pausiert im Hintergrund. Platscher, Münze und Pinguin-Quieken sind Pixabay-Aufnahmen (`platsch.mp3`, `muenze.mp3`, `pinguin.mp3`, gekürzt, mono); Wurf, Netz zuziehen, Portion und Kauf werden synthetisch erzeugt.

## Tests
```sh
node --test tests/fischhafen-sim.test.mjs
node --test --test-concurrency=1 tests/fischhafen-browser.test.mjs
```
