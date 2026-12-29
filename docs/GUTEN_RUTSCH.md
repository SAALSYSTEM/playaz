# Guten Rutsch!

3D-Rutschspiel ab 6 Jahren, Spielpfad **`/spiele/guten-rutsch`** (Hochformat, auch Querformat und Rechner). Köln ist so tief verschneit, dass die Straßen Rutschbahnen sind. Pinguin Pitter saust auf Omas Holzschlitten los, der Räumdienst ist ihm auf den Fersen. Holt er Pitter ein, heißt es „Abgeräumt!“.

## Spielweise

- **Start:** Pitter mit dem Finger nach unten ziehen und loslassen. Omas Ringelschal zwischen zwei Laternen ist die Schleuder.
- **Lenken:** Finger irgendwo aufsetzen und ziehen. Am Rechner Pfeiltasten oder A/D, Leertaste startet, P macht Pause.
- **In der Luft:** Runterwischen landet schneller (gibt am Hang Schwung), Hochwischen macht einen Salto (gibt Kamelle, aber nur wenn er bis zur Landung fertig ist). Beim ersten Mal erklären drei Hinweise das Nötige.
- **Strecke:** Ehrenfeld, Am Stadttor, Altstadt, Am Dom, Rheinbrücke, Rheinpark. Eine Runde hat 2.720 Meter, danach geht es im Abendrot, nachts und im Morgengrauen weiter. Am Dom kommt der große Sprung über die Domplatte, der „Dicke Pitter“ läutet.
- **Hindernisse:** Schneemänner und Weihnachtsbäume bremsen nur, Tonnen, Roller, Baken, Litfaßsäulen und Autos geben einen Rums. Straßenbahnen haben eine Rampe, man rutscht über das Dach.
- **Extras:** Schmierseife (Tempo), verkehrt herum gehaltener Regenschirm (fängt Kamelle wie im Karneval), Schwimmring (schluckt einen Rums), Glücksschwein (zweite Chance: „Schwein gehabt!“).
- **Jecke:** Clown, Gardist, Biene und Cowboy rutschen mit. Überholen bringt Kamelle.
- **Blitzer:** Wer schnell genug ist, bekommt ein Blitzerfoto. Es steht auf der Endkarte und lässt sich verschicken.
- **Büdchen:** sechs Rutschgeräte, fünf Figuren, fünf Spuren und drei Ausrüstungen, alles nur für gesammelte Kamelle. Kein echtes Geld.
- **27 Aufträge** nacheinander, **Strecke des Tages** (für alle gleich, ohne Ausrüstung) und **Herausforderung per Link** `?s=Startwert&m=Meter`: Der andere fährt genau dieselbe Strecke.

## Technik

| Datei | Aufgabe |
| --- | --- |
| `engine.js` | Regeln ohne DOM in festen Takten (1/60 s): Strecke, Rutschphysik, Räumdienst, Jecke, Aufträge, Büdchen, Spielstand, Test-Spieler `bot()` |
| `szene.js` | 3D-Bild mit three.js: Straße, Häuser, Wahrzeichen, Figuren, Kamera, Tageszeiten, Foto |
| `game.js` | Menü, Steuerung, Hinweise, Anzeige, Endkarte, Büdchen, Teilen |
| `foto.js` | macht aus dem Schnappschuss das Blitzerfoto |
| `ton.js` | Musik und erzeugte Klänge |
| `bilder.js` | Bildliste mit Seitenverhältnis, schreibt das Werkzeug. Fehlt ein Bild, zeichnet `platzhalter.js` eins |

Gut zu wissen, bevor man etwas ändert:

- **Gleicher Startwert = gleiche Strecke.** Darauf bauen Tagesstrecke und Herausforderung. Gelände, Kurven und Hindernisse haben je eine eigene Zufallsreihe, damit die Strecke nicht davon abhängt, wie weit jemand vorausschaut.
- **Räumdienst:** Tempo `pflugTempo()`, er bleibt nie weiter als `58 + 38 * exp(-s / 1800)` Meter zurück. Das ist die wichtigste Stellschraube für die Schwierigkeit.
- **Domsprung:** kleinere Schwerkraft (`DOMFLUG`). Beim Absprung rücken die Kamelle in die Bahn, die Pitter wirklich fliegt (`bahnLegen`). Die Kamera hält ihn im oberen Drittel.
- **Rheinbrücke:** `rhein()` hält den Wasserspiegel überall mindestens 8 Meter unter der Fahrbahn.
- **Größen** nach einem Bildtausch in `szene.js`: `SITZ` (Rutschgeräte), `DING` (Hindernisse), `RAND` (Straßenrand), `HAUS`. Tageszeiten stehen in `ZEITEN`.
- **Laden:** Was erst nach etlichen Sekunden Fahrt auftaucht (`SPAETER`), lädt im Hintergrund nach. Vor dem ersten Bild sind es rund 2 MB.
- **Langsame Geräte:** Dauert ein Bild länger als 27 ms, zeichnet das Spiel mit weniger Bildpunkten.

Spielstand `gutenrutsch.v1`: `rekord`, `tag`, `kam`, `spiele`, `gesamt`, `figur(en)`, `schlitten(Da)`, `spur(en)`, `ausr`, `auftrag`, `orte`, `blitz`, `gelernt`, `musik`, `klang`. Läuft über den allgemeinen PlaySaal-Sync (Präfix `gutenrutsch.`).

## Grafik und Ton

16 Bilder von ChatGPT in `design/guten-rutsch/` (Prompt: `PROMPTS.md`). Aufbereiten:

```sh
python3 tools/guten-rutsch-assets.py
```

Das Werkzeug schneidet die Bögen, setzt alle Haltungen einer Figur auf denselben Sitzpunkt, misst die Durchfahrt im Stadttor und schreibt Kachel und Teilen-Bild.

Musik vorläufig aus Dino-Leiterhelden, das Quieken aus dem Fischhafen, alle anderen Klänge erzeugt `ton.js`. Eigenes Lied: `sound/musik.mp3` ablegen und `MUSIK` in `ton.js` ändern. Eigene Geräusche: in `DATEIEN` eintragen.

## Tests

```sh
node --test tests/guten-rutsch-sim.test.mjs
node --test --test-concurrency=1 tests/guten-rutsch-browser.test.mjs
```

Katalog: `supabase/migrations/20261229140000_guten_rutsch.sql` (einmal im SQL-Editor ausführen). Keine Rangliste, keine Edge Function.
