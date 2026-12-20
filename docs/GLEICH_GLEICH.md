# Gleich, gleich!

Paare-Suchspiel für Kinder ab 4 (`/spiele/gleich-gleich`). Handy im Hochformat, auch Tablet und Rechner. Ohne Anmeldung, ohne Zeitdruck, kein Scheitern. Name bewusst nicht „Memory“ (Marke von Ravensburger).

## Spielweise

- Zwei Karten antippen. Gleiches Bild = Paar, bleibt aufgedeckt liegen (blass, mit Ring in der Farbe des Finders), man ist nochmal dran. Sonst drehen sich beide nach kurzer Pause wieder um.
- Drei Arten (im Menü, gemerkt): **Allein** (Sterne nach Fehlversuchen: höchstens so viele wie Paare = 3, bis doppelt so viele = 2, sonst 1), **Gegen Fiete** (gewonnen 3, unentschieden 2, verloren 1 Stern), **Zu zweit** an einem Gerät (Spieler 1 orange, Spieler 2 blau, keine Sterne).
- 60 Level in 20 Welten. Die ersten 21 Level behalten ihre bisherigen Motive und Regeln. Bauernhof (3/4/6 Paare), Tierfreunde (4/6/6), Krümels Küche (4/6/8), Dino-Dschungel (6/6/8), Hexenküche, Feuerwehr, Feenwelt (je 6/8/8). In den ersten sieben Welten werden die Motive aus der ganzen Welt gezogen. Die Positionen werden in allen Welten neu gemischt.
- Ein Level ist frei, sobald das vorige mindestens einen Stern hat (allein oder gegen Fiete).

## Erweiterung ab Level 22

| Level | Welt | Level | Welt |
| --- | --- | --- | --- |
| 22–24 | Winterzauber | 43–45 | Pirateninsel |
| 25–27 | Fischhafen | 46–48 | Einsatzfahrzeuge |
| 28–30 | Krümels Garten | 49–51 | Obstgarten |
| 31–33 | Eisenbahn | 52–54 | Ritterburg |
| 34–36 | Baustelle | 55–57 | Glibberland |
| 37–39 | Unterwasserwelt | 58–60 | PlaySaal-Party |
| 40–42 | Weltraum | | |

In jeder neuen Welt gibt es zwölf Motive und drei Runden. Die Reihenfolge in `WELTEN` ist Teil des Leveldesigns.

1. Zum Einstieg werden die ersten sechs Motive gemischt.
2. Fünf bekannte Motive werden mit den Motiven 7–9 kombiniert.
3. Das Leitmotiv und vier zufällige Motive aus 2–9 ergänzen die drei neuen Motive 10–12. Auf der Baustelle stehen acht Maschinen fest. Nur die Kartenpositionen wechseln dort im Finale.

Dadurch erscheinen alle zwölf Motive im Lauf einer Welt. Die letzten beiden Runden unterscheiden sich immer in mindestens drei Motiven. Bei weiteren Welten die bestehenden IDs und Levelnummern beibehalten, neue Welten hinten ergänzen und genau zwölf Motive mit eindeutigen Namen angeben. Wiederverwendete Bild-IDs brauchen dieselbe Ansage in allen Welten.

### Sammelalbum

Allein und gegen Fiete gibt es bis zu 180 Sterne. Sobald alle drei Level einer Welt mindestens einen Stern haben, zeigt das Album das Leitmotiv als goldenen Sticker. Antippen startet das erste offene, noch ungespielte Level der Welt oder bei vollständigen Welten deren erste Runde. Gesperrte Welten zeigen einen Hinweis. Zu zweit entstehen weiterhin keine Sterne.

`sticker(best, wi)` berechnet die Freischaltung aus den bisherigen Bestwerten. Kein neuer Speicherschlüssel und keine Datenbankänderung. Bei einem durchgehend abgeschlossenen Altstand mit 21 Leveln erscheinen sieben Sticker und der Startknopf führt zu Level 22.

### Lernspiele

Sieben unabhängige Einzelübungen sind von Anfang an frei. Tierfamilien, Schattenpaare, zusammengehörige Dinge, Mengen von eins bis sechs, Farben und Tierlaute haben je sechs Paare. Bei den Tierlauten zeigt die Karte Lautschrift wie „Mäh“. Bei aktiviertem Vorlesen spricht die Browserstimme den Laut. Es gibt keine Tonaufnahmen von Tieren. Beim Merkmeister sind acht Paare zu Beginn 4,5 Sekunden sichtbar. Danach läuft die Runde ohne Zeitlimit.

`lernen.js` liefert die Vorderseiten. Die gemeinsame Paar-ID `m` entscheidet über Treffer, `front` steuert Darstellung und Ansage. `uebung()` setzt Level 0 und den Einzelmodus nur für die Runde. Die Modusauswahl und `best` bleiben unberührt. Die normale Levelauswahl enthält ausschließlich die 60 Hauptlevel.

## Fuchs Fiete

- Sieht jede aufgedeckte Karte, merkt sie sich aber nur mit einer festen Wahrscheinlichkeit je Welt (20 % im Bauernhof bis 50 % in der Feenwelt, danach 45 %). Er nutzt nur sein Gedächtnis und offen liegende Karten (Test: verdeckte, ungesehene Motive tauschen ändert seinen Zug nicht).
- Abgestimmt mit einem Kind-Modell, das sich die Hälfte merkt: Das Kind gewinnt in allen Welten öfter als Fiete, Fiete gewinnt aber regelmäßig (`tests/gleich-gleich-sim.test.mjs`).

## Bedienung

- Vorlesen (Standard an): Name jeder aufgedeckten Karte, „Gleich, gleich!“ beim Paar, wer dran ist. Browser-Sprachausgabe auf Deutsch; ohne deutsche Stimme bleibt das Spiel stumm, ohne Sprach-API ist der Knopf ausgeblendet.
- Ton: kleine selbst erzeugte Klänge (WebAudio), Schalter oben (`gleichgleich.muted`).
- Kartengröße und Spaltenzahl rechnet `raster()` aus dem freien Platz (3:4-Karten, keine leere Reihe). Geprüft: 16 Karten ohne Scrollen von 320×568 bis 1280×720, Karten mindestens 58 px breit.
- Bewegung reduzieren: keine Dreh- und Sternanimationen.

## Speichern

- `gleichgleich.v1` = `{ v: 1, best: { level: sterne }, modus, voice }`, beim Laden streng geprüft. Runden sind kurz, eine laufende Runde wird nicht gespeichert.
- Mit PlaySaal-Konto synchronisiert `playsaal.js` den Präfix `gleichgleich.` (Katalog: `supabase/migrations/20261107090000_gleich_gleich.sql`, vom Betreiber auszuführen). Ohne Anmeldung erscheint ab 2 geschafften Leveln im Menü (und nach Level 2, 5, 10, 15, 21, 30, 45, 60) der Hinweis „Sterne sichern“.

## Grafik

- Die ursprünglichen 55 Motive stammen aus vorhandenen PlaySaal-Spielen (Ab in den Stall, Tiertrumpf, Krümel, Dino-Leiterhelden, Hexis Zaubersuppe, Wasser Marsch!, Sternenpups), Fiete aus Tiertrumpf. `python3 tools/gleich-gleich-assets.py` schneidet sie zu (Sprite-Blätter: erstes Bild), stellt sehr schmale Motive schräg und schreibt `public/spiele/gleich-gleich/img/*.webp`.
- Neu von ChatGPT (geliefert 07.11.2026, in `design/gleich-gleich/`): Kartenrückseite, Kachel (`public/bilder/gleich-gleich.webp`), Teilen-Vorschau (`public/bilder/gleich-gleich-og.jpg`). Dasselbe Skript wandelt sie um.

Für die Erweiterung liegen 150 zusätzliche transparente WebP-Dateien mit dem Präfix `gg-` im Spielordner. 25 Motive lassen sich aus Schneemann-Werkstatt, Fischhafen, Krümel und Glibber mit dem bestehenden Asset-Skript neu erzeugen. Die übrigen 125 sind eigenständige fertige Karten aus fünf generierten Motivbögen. Diese WebP-Dateien sind die Originale im Repository und müssen beim Neuaufbau erhalten bleiben. Das Skript überschreibt sie nicht.

## Dateien und Prüfung

- `engine.js`: Welten, Level, Regeln, Fiete, Sterne, Raster, Laden. Kein DOM.
- `lernen.js` enthält die sieben Aufgaben und alle Zuordnungen.
- `game.js`, `style.css`: Oberfläche, Vorlesen, Ton, Speichern, Konto-Hinweis.
- `node --test tests/gleich-gleich-sim.test.mjs && node --test --test-concurrency=1 tests/gleich-gleich-browser.test.mjs`


### Prüfstand der Erweiterung

Die Node-Simulation prüft auch den Übergang von 21 auf 60 Level, die zwölf Motive jeder neuen Welt, die Sticker und alle Lernspiele. Für den Modus gegen Fiete werden 400 Partien je Stichprobenwelt simuliert. Für die Baustelle lag die Zahl der Siege bei 50 % Merkfähigkeit im ersten Test gleichauf. Mit 45 % in den neuen Welten gewinnt das Kind-Modell in den geprüften Welten häufiger als Fiete.

Die Browser-Tests prüfen zusätzlich den Übergang zu Level 22, die erste neue Belohnung, den Abschluss von Level 60 und alle Übungen. In der Entwicklungsumgebung fehlte das Chromium-Programm. Die Bedienabläufe wurden mit einem simulierten DOM geprüft. Vor Veröffentlichung den Browser-Test mit installiertem Playwright-Chromium ausführen und auf einem kleinen Handy insbesondere Menü, Album, Tierlaute und die Vorschau des Merkmeisters ansehen.
