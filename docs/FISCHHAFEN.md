# Fischhafen

Hafenspiel für Kinder ab 4 im Hochformat, Spielpfad **`/spiele/fischhafen`**. Vorbild ist der Fisch-Abschnitt einer Whiteout-Survival-Werbung, übertragen in die PlaySaal-Pinguinwelt mit eigenen Grafiken.

## Ablauf (wie in der Vorlage: selbst laufen, alles durch Drüberlaufen)
Der Hafenpinguin läuft frei: **Finger auflegen und ziehen** (der Joystick erscheint dort, wo der Finger aufsetzt), am Rechner **Pfeiltasten/WASD** oder Maus ziehen.

1. **Angelplatz an der Winde:** draufstellen – das Netz fährt im Bogen um den Schwarm, kommt mit den zappelnden Fischen zurück, die Portionen springen auf den **Stapelplatz** (Turm, max. 30; voll = rotes Warnzeichen). Wer stehen bleibt, wirft immer wieder aus.
2. **Stapelplatz:** drüberlaufen – Portion für Portion in den Korb (max. 12, der Stapel wackelt beim Laufen).
3. **Abgabe am Tresen:** Portionen wandern auf den Tresen (max. 12). Gäste kommen von rechts, nehmen je eine Portion und zahlen in den **Geldhaufen**.
4. **Geldhaufen:** drüberlaufen sammelt die Münzen ein.
5. **Ausbaufeld:** draufstellen – die Münzen fließen hinein, auch in Raten (Teilzahlung bleibt gespeichert).

Ausbauten der Reihe nach (immer nur das nächste Feld ist sichtbar):
| Ausbau | Preis | Wirkung |
|---|---|---|
| Großes Netz | 8 | 6 statt 4 Portionen pro Wurf |
| Förderband | 20 | bringt Portionen vom Stapel selbst zum ersten Tresen |
| Tor 1 | 40 | öffnet die Palisade: zweiter Tresen, Gäste zahlen 2 Münzen |
| Mehr Gäste | 30 | Gäste kommen schneller und greifen schneller zu |
| Tor 2 | 80 | dritter Tresen, Gäste zahlen 3 Münzen |

Ein gelber Pfeil zeigt immer auf das sinnvollste nächste Ziel (Ausbau, wenn genug Geld da ist, sonst Tresen, Geld, Stapel oder Winde); liegt es außerhalb des Bildes, steht er am Rand. Ganz am Anfang zeigt ein Finger, wie man zieht. Die Kamera folgt dem Pinguin ruhig nach unten, sobald ein Tor offen ist. Ein Test-Bot, der nur dem Pfeil folgt, baut den Hafen in rund 4 Minuten komplett aus.

**Währung:** PlaySaal hat keine portalweite Shop-Währung (Casino-Coins gehören nur zu Rocket Reels/Roulette/Hold'em und sind ab 18). Die Hafenmünzen werden lokal im Spiel verwaltet.

## Robustheit
- Alle Regeln in `public/spiele/fischhafen/engine.js` (ohne Grafik: `tick(dt, richtung)`), Orte und Preise ebenfalls dort.
- Spielstand `fischhafen.v1` mit `v: 2` (`muenzen`, `aus`, `bezahlt`, `stapel`, `korb`, `theke[]`, `geld[]`, `faenge`, `verkauft`, `mute`), gespeichert spätestens alle 1,5 s nach einer Änderung, sofort nach jedem Kauf und beim Verlassen. Alte Stände der Tipp-Version (v1) werden übernommen (Münzen, Netz, Band, offene Portionen).

## Bedienung
- Handy: Finger ziehen, keine Seiten-Scrollbewegung, Zoom gesperrt. Zurück-Knopf oben links (zur Spieleauswahl), Ton-Knopf oben rechts.
- Rechner: Pfeiltasten/WASD oder Maus ziehen, **M** Ton.

## Grafiken und Ton
Alle 17 Motive stammen von ChatGPT (Originale in `design/fischhafen/fh-*.png`, geliefert am 29.11.2026); fehlt eins, zeichnet das Spiel einen Platzhalter. Neue ChatGPT-Bilder nach `design/fischhafen/PROMPTS.md` erzeugen, als `design/fischhafen/fh-<name>.png` ablegen, dann `python3 tools/fischhafen-assets.py` (WebP nach `public/spiele/fischhafen/img/`, Eintrag in `bilder.js`). Die Hafenszene wird im Spielraster 400 × 720 verankert, die Uferkante im Code (`kanteY`) folgt dem gelieferten Bild; Lageplan als Referenz: `design/fischhafen/ref-layout.png`.

Kachel (`public/bilder/fischhafen.webp`, 720 × 720) und Teilen-Vorschau (`public/bilder/fischhafen-og.jpg`, 1200 × 630, Titel in Fredoka): `node tools/fischhafen-cover.mjs` – nimmt `fh-kachel.png`/`fh-social.png`, falls vorhanden, sonst einen gezeichneten Szenenausschnitt.

Hintergrundlied `fischhafen/musik.mp3` (Pixabay „The Mountain – Kids Loop“, 64 kbit/s, Schleife): startet mit dem ersten Tipp, folgt dem Ton-Knopf, pausiert im Hintergrund. Platscher, Münze und Pinguin-Quieken sind Pixabay-Aufnahmen (`platsch.mp3`, `muenze.mp3`, `pinguin.mp3`, gekürzt, mono); Wurf, Netz zuziehen, Portion und Kauf werden synthetisch erzeugt.

## Tests
```sh
node --test tests/fischhafen-sim.test.mjs
node --test --test-concurrency=1 tests/fischhafen-browser.test.mjs
```
