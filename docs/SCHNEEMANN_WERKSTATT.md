# Schneemann-Werkstatt

Winterspiel für Kinder ab 4 im Hochformat, Spielpfad **`/spiele/schneemann-werkstatt`**. Kugeln rollen, Schneemann stapeln, schmücken. Kein Zeitdruck, kein Scheitern.

## Ablauf eines Auftrags
1. **Wunsch:** Ein Tierfreund (Hase Hoppel, Fuchs Fiete, Pinguin Pino, Eisbär Brummi, Eichhörnchen Flitz, Eule Olli) zeigt oben in der Blase als Bilder, was sein Schneemann tragen soll. Keine Ansagen: Im Spiel laufen nur die Musik und kurze Geräusche (Vorlesen ist im Code abgeschaltet, `VORLESEN = false`).
2. **Rollen:** Finger auf den Schnee legen und wischen. Die Kugel folgt dem Finger, wird beim Rollen größer und hinterlässt eine Spur. Ist sie groß genug, springt sie auf ihren Platz. Erst der Bauch, dann der Oberkörper, dann der Kopf. Ein Finger-Hinweis erscheint, wenn 2 Sekunden lang nichts passiert.
3. **Schmücken:** Unten liegen die Teile in vier Reitern (Gesicht, Hüte, Kleidung, Spaß). **Antippen** setzt das Teil an seinen Platz, **Ziehen** auf den Schneemann ebenso (Handteile kommen in die Hand auf der Seite, auf der man loslässt). Noch einmal antippen oder vom Schneemann wegziehen nimmt es wieder ab. Ein neues Teil auf einem belegten Platz ersetzt das alte, das in die Leiste zurückfliegt. Erfüllte Wunschteile bekommen einen grünen Haken.
4. **Fertig:** Der Knopf erscheint, sobald der Wunsch erfüllt ist. Sterne: Wunsch erfüllt, Gesicht (Augen, Nase, Mund), mindestens 6 Teile. Danach gibt es immer ein **Geschenk** mit einem neuen Teil, und der Schneemann kommt in den Park.
5. **Nächster Schneemann:** Mit „Weiter“ bleibt der fertige Schneemann stehen und rutscht zur Seite, die Kamera zoomt heraus (0,52), und der nächste wird in der Mitte gerollt. Bis zu 4 Schneemänner dieser Runde stehen abwechselnd links und rechts; beim Schmücken zoomt die Kamera wieder heran. Zurück ins Menü beginnt eine neue Reihe.

Wünsche bestehen nur aus gesammelten Teilen, nie zwei auf demselben Platz und höchstens zwei Handteile. Der erste Wunsch hat ein Teil, danach 1–2, ab dem fünften Auftrag 2–3. Das zuletzt geschenkte Teil wird im nächsten Auftrag gleich gewünscht.

## Teile und Fortschritt
32 Teile, davon 8 von Anfang an (Augen, Möhrennase, Mund, Knöpfe, Ast-Arme, Bommelmütze, roter Schal, Besen). Die übrigen 24 kommen der Reihe nach aus den Geschenken (`GESCHENKE` in `engine.js`). Gesperrte Teile stehen als Schatten mit Geschenk in der Leiste. Einmal am Tag gibt es im Menü ein **Tagesgeschenk**, solange noch Teile fehlen.

Weitere Bereiche:
- **Frei bauen:** Der Schneemann steht sofort, alle gesammelten Teile, kein Wunsch, keine Sterne, kein Geschenk. Fertig stellt ihn in den Park.
- **Park:** die letzten 40 Schneemänner (bis zu 18 sichtbar, vorne mit ihrem Tierfreund).
- **Sammelalbum:** alle 32 Teile, fehlende als Schatten.
- **Foto:** Bild 720 × 1000 mit Dorfplatz und Schriftzug, über das Teilen-Menü des Handys oder als Download.

Spielstand `schneemann.v1` (`teile`, `neu`, `auftraege`, `sterne`, `gebaut`, `park[]` mit `{ b: Platz -> Teil, k: Tierfreund }`, `tag`, `letzterKunde`, `mute`, `stimme`). Läuft über den allgemeinen PlaySaal-Sync (Präfix `schneemann.`).

## Technik
- Regeln ohne Grafik: `public/spiele/schneemann-werkstatt/engine.js` (Teile, Plätze in Original-Pixeln relativ zur Bauchmitte, Ebenen, Wünsche, Sterne, Geschenke, Spielstand).
- Oberfläche: `game.js` (Canvas für Szene, Rollen, Schneemann, Park; HTML für Wunschblase, Leiste, Menüs).
- Plätze und Feinkorrekturen (`dx`, `dy`, Anker `a`) stehen im Teile-Katalog. Handteile liegen hinter den Ästen, so greifen die Zweigfinger zu; ohne Arme stehen sie neben dem Schneemann im Schnee.
- **Angezogen statt aufgelegt:** Hüte, Schals, Krawatte, Weste, Regenjacke und Tutu haben im Katalog ihre Öffnung (`loch`: Ellipse im Bild, als Anteil) und die Höhe, auf der sie sitzt (`halt`). Beim Zeichnen wird in der Öffnung der Schneemann noch einmal gezeichnet (inklusive hinterem Rand, der vordere bleibt sichtbar): Der Schal liegt so um den Hals, die Weste um den Oberkörper. Hüte werden dagegen unten geschlossen: Die Öffnung wird in der Hutfarbe (`deckel`) mit leichtem Schatten gefüllt und bekommt eine Unterkante, so sitzt der Hut auf dem Kopf. Ohrenschützer, Partyhut, Kochmütze und Fliege brauchen das nicht.
- Ton: kurze Geräusche synthetisch (Knirschen beim Rollen, Plopp, Jubel, Geschenk). Musik: drei Weihnachtslieder von Pixabay (`musik-1.mp3` „We Wish You a Merry Christmas“, `musik-2.mp3` „Leise rieselt der Schnee“, `musik-3.mp3` „Christmas Music“; 64 kbit/s, gleiche Lautheit) laufen nacheinander, Start zufällig. Sie beginnen mit der ersten Berührung, laufen in allen Bildschirmen außer der Pause, folgen dem Ton-Knopf und stoppen im Hintergrund.

## Grafiken
Alle Motive von ChatGPT (geliefert am 13.12.2026). Originale in `design/schneemann-werkstatt/` (`sprites/`, `dorfplatz.png`, `kachel.png`, `social.png`, Paket-Beschreibung `README-chatgpt.md`, Prompts `prompts.json`). Aufbereiten mit:

```sh
python3 tools/schneemann-werkstatt-assets.py
```

Das Skript verkleinert **alle Teile mit demselben Faktor** (0,75), weil ChatGPT Hüte, Gesicht und Kleidung auf die Kugelbreiten 320/240/176 px abgestimmt hat. Es schreibt `img/*.webp` samt `manifest.json` (Originalmaße) sowie Kachel `public/bilder/schneemann-werkstatt.webp` (720 × 720) und Teilen-Vorschau `public/bilder/schneemann-werkstatt-og.jpg` (1200 × 630). Neue Teile: PNG im selben Stil und Maßstab unter `design/schneemann-werkstatt/sprites/<gruppe>/<id>.png`, Eintrag in `TEILE` (und `GESCHENKE`), Skript laufen lassen.

## Tests
```sh
node --test tests/schneemann-werkstatt-sim.test.mjs
node --test --test-concurrency=1 tests/schneemann-werkstatt-browser.test.mjs
```
