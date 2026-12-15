# Glibber

Kinderspiel ab 4 im Hochformat, Spielpfad **`/spiele/glibber`**. Ein kleiner Schleim-Glibber frisst sich durch eine offene, bunte Welt und wird dabei immer größer.

## Spielprinzip
- **Finger auflegen und ziehen** (der Joystick erscheint dort, wo der Finger aufsetzt), am Rechner **Pfeiltasten/WASD**, **M** schaltet den Ton.
- Alles, was kleiner ist als der Glibber (Radius ≤ 90 % des eigenen), wird beim Berühren gefressen. Der Glibber wächst um einen Teil der Fläche des Gefressenen (am Anfang schneller).
- Größere Dinge sind feste Hindernisse; sie wackeln beim Anstoßen.
- Stufen: **Blumen → Pilze → Steine → Büsche → Bäume → Häuser → Wolke**. Die Leiste oben zeigt, was schon geht (Häkchen = alle Größen dieser Art), und füllt sich bis zur nächsten Stufe. Neue Stufe = Banner, Klang, Konfetti.
- **Ziel:** eine Wolke fressen. Wolken ziehen als Schatten über die Wiese, werden ab mittlerer Größe sichtbar und sinken herab, sobald der Glibber sie fressen kann; dann zeigt ein gelber Pfeil zur nächsten Wolke.
- **Riesen-Glibber:** nach der ersten Wolke – Fanfare, neue Glibber-Farbe (wird gleich angelegt), danach „Neue Welt“ (wieder klein, neue Landschaft) oder „Weiter fressen“.
- **Andere Glibber** (ab 8 Happs, höchstens 3 in der Nähe) fressen ebenfalls. Kleinere tragen einen gelben Punkt und fliehen – man kann sie fressen. Größere schubsen nur weg; man verliert nie etwas.
- **Kristalle** (selten): Funkeln und ein kleiner Wachstumsschub, werden gezählt.
- Gelber Hinweis-Pfeil, wenn eine Weile nichts Lohnendes im Bild liegt.
- Kein Zeitlimit, kein Game-over. Ein Bot schafft eine Welt in rund 1½ Minuten, Kinder brauchen etwa 3 bis 5.

## Welt
Unendliche Welt aus Feldern (320 × 320), jedes Feld wird aus Welt-Seed und Feldkoordinate immer gleich erzeugt. Zwei weiche Rauschfelder verteilen Dörfer (Häuser, Hecken), Wälder (Bäume, Pilze) und Wiesen (Blumen, Steine); rund um den Start nur Wiese ohne Hindernisse. Gefressenes wächst nach 40 s nach, wenn es außer Sicht ist. Die Kamera zeigt immer 8,5 × Glibber-Radius in der Breite, dadurch bleibt der Glibber gleich groß und die Welt schrumpft um ihn herum.

## Spielstand
`glibber.v1`: `farbe`, `farben[]` (freigeschaltet, 0 = Grün, 8 = Regenbogen), `welten` (Riesen-Glibber), `kristalle`, `happs`, `rekord` (größter Radius), `ton`, `lauf` (`seed`, `x`, `y`, `r`, `happs`, `zeit`, `geschafft`). Gespeichert alle 2 s, beim Verlassen und nach dem Riesen-Glibber. Andere Glibber und gefressene Dinge werden nicht gespeichert (die Welt ist nach dem Neuladen wieder voll).

## Grafiken und Ton
10 Motive von ChatGPT (`design/glibber/gl-*.png`, Prompt: `design/glibber/PROMPTS.md`), bis dahin gezeichnete Platzhalter. Danach `python3 tools/glibber-assets.py` (WebP nach `public/spiele/glibber/img/`, Eintrag in `bilder.js`) und `node tools/glibber-cover.mjs` (Kachel `public/bilder/glibber.webp`, Teilen-Vorschau `public/bilder/glibber-og.jpg`). Der Glibber wird für 8 Farben und den Regenbogen per Farbton-Drehung umgefärbt, Blumen in 5, Kristalle in 3 Farben.

Musik: Kinderlieder aus Fischhafen, Sternenpups, Ab in den Stall, Dino-Leiterhelden und Krümel. Klänge aus Kerkerlauf (neue Stufe), Sternenpups (Kristall, Wolke, anderer Glibber), Putt-Profi (Anstoßen, Fanfare); das Happs-Geräusch wird erzeugt (hoch für kleine, tief für große Bissen).

## Tests
```sh
node --test tests/glibber-sim.test.mjs
node --test --test-concurrency=1 tests/glibber-browser.test.mjs
```
