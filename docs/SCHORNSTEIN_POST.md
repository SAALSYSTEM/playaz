# Schornstein-Post

Weihnachtsspiel ab 6 Jahren, Spielpfad **`/spiele/schornstein-post`** (Hochformat, auch Querformat und Rechner). Der Weihnachtsmann fliegt von links nach rechts über verschneite Häuser, das Kind lenkt und wirft das passende Geschenk in den Schornstein. Kein Game-over in den Türchen.

## Spielweise

- **Lenken:** Finger irgendwo aufsetzen und ziehen, der Schlitten folgt. Am Rechner Pfeiltasten oder WASD.
- **Werfen:** Geschenke-Knöpfe unten (1 bis 3 Farben, am Rechner Tasten 1–3). Solange es nur ein Geschenk gibt, reicht ein Tipp in den Himmel. Der **Zielstern** zeigt, wo ein jetzt geworfenes Geschenk landet; gelb = trifft. Er lässt sich in der Pause ausschalten.
- **Wunsch:** Die Blase am Haus zeigt das passende Geschenk. Ein falsches springt wieder heraus. Bei einem Treffer geht das Licht an: von der Öffnung aus breitet es sich über das Haus aus, die Lichterkette funkelt, ein Tierfreund jubelt.
- **Serie:** Jeder Treffer in Folge spielt den nächsten Ton von „Jingle Bells“ (gemeinfrei, 1857) in der Tonart der Musik. Ist eine Zeile fertig (nach 11, 25, 36, 49 Treffern), gibt es 6,5 Sekunden Zauberzeit: Jedes Geschenk trifft von selbst. Dasselbe bringt die Zauberglocke. Multiplikator bis ×5.
- **Störenfriede:** Dachkatze (sitzt zeitweise auf dem Schornstein), heiße Luft, Pustewolke, diebische Elster (antippen verscheucht sie), Heißluftballons, Schneeballwerfer, Hochhäuser. Dazu Lok und Ski-Wichtel als fahrende Ziele mit dreifachen Punkten.
- **24 Türchen** in vier Welten (Winterdorf, Weihnachtsmarkt, Großstadt, Nordpol). Jedes zweite bringt etwas Neues, eine Karte erklärt es beim ersten Mal. Türchen 6, 12, 18 und 24 enden am großen Baum: leuchtende Stellen mit dem passenden Geschenk treffen.
- **Sterne:** 1 ab der Hälfte der Häuser, 2 ab drei Viertel, 3 ab 95 % und höchstens 2 Fehlwürfen (plus einem je 12 Häuser).
- **Endlos-Nacht:** fünf Kerzen, jedes leer ausgegangene Haus löscht eine, 15 Treffer in Folge zünden eine wieder an. Tempo und Störenfriede steigen, alle 14 Häuser wechselt die Welt.
- **Stall:** Zimtsterne aus dem Flug kaufen Einhorn, Dino und Glitzerspuren. Kein echtes Geld.
- **Herausforderung per Link:** `?l=Türchen&p=Punkte` oder `?h=Häuser` (Endlos-Nacht).

## Technik

| Datei | Aufgabe |
| --- | --- |
| `engine.js` | Regeln ohne DOM: feste Takte (1/60 s), Zufall nur aus dem Startwert, Level (`LEVEL`), Endlos-Werte, Baum, Sterne, Spielstand, Test-Spieler `bot()` |
| `masse.js` | Hausgrößen, Schornsteinöffnung und Dachkante, **aus den Bildern gemessen** (nicht von Hand ändern) |
| `szene.js` | Leinwand: Himmel, Häuser mit Lichtwelle, Schlitten, Störenfriede, Baum, Effekte |
| `game.js` | Menü, Kalender, Stall, Karten, Steuerung, Speichern, Teilen |
| `ton.js` | Musik und erzeugte Klänge. Eigene Geräusche: Datei nach `sound/` legen und in `DATEIEN` eintragen. `hoho` (Lachen beim Losfliegen und am fertigen Baum) ist da, `jubel` (Kinderjubel) wird noch erzeugt |
| `bilder.js` | Bildliste (`FERTIG` schreibt das Werkzeug). Tierfreunde kommen aus der Schneemann-Werkstatt, die Tanne aus Rote Welle |

Katze und Rauch laufen im Takt. Beim Bau des Levels wird der Takt so gelegt, dass der Schornstein bei normalem Flug meist frei ist (`fair`), sonst nur kurz besetzt. Der Mindestabstand der Schornsteine ist `v * takt`. Dadurch sind alle Türchen fehlerfrei zu schaffen, der Test prüft das.

Spielstand `schornstein.v1`: `sterne`, `best`, `tueren`, `zimt`, `tiere`, `tier`, `spuren`, `spur`, `rekordHaeuser`, `rekord`, `hilfe`, `musik`, `klang`, `gesehen`. Läuft über den allgemeinen PlaySaal-Sync (Präfix `schornstein.`).

## Grafik und Ton

16 Bilder von ChatGPT in `design/schornstein-post/` (Prompt: `PROMPTS.md`). Aufbereiten:

```sh
python3 tools/schornstein-post-assets.py
```

Das Werkzeug schneidet die Bögen, misst die Schornsteine und rechnet zu jedem beleuchteten Haus die dunkle Fassung. Musik: „Snowflakes Shake Tonight“ von Lilex (Pixabay), 96 kbit/s, wird auch von der Schneeballschlacht benutzt. Lachen: „Santa Claus Laugh“ von Universfield (Pixabay).

## Tests

```sh
node --test tests/schornstein-post-sim.test.mjs
node --test --test-concurrency=1 tests/schornstein-post-browser.test.mjs
```

Katalog: `supabase/migrations/20261224090000_schornstein_post.sql` (einmal im SQL-Editor ausführen). Keine Rangliste, keine Edge Function.
