# Ausgestochen!

Weihnachtsspiel ab 6 Jahren, Spielpfad **`/spiele/ausgestochen`** (Hochformat, auch Querformat und Rechner). Tiere bestellen Plätzchen: Teig ausrollen, Formen dicht an dicht ausstechen, backen, verzieren, verpacken. Kein Zeitdruck beim Ausstechen, kein Game-over.

## Spielweise

- **Ausrollen:** mit dem Finger rauf und runter wischen, das Nudelholz folgt. Antippen rollt ein Stück von selbst.
- **Ausstechen:** Finger irgendwo auf dem Teig ziehen schiebt die Form, Pfeilknöpfe drehen um 15 Grad (halten dreht weiter), zwei Finger drehen auch. Grüner Rand = passt. Fehlt nur wenig, rutscht die Form von selbst an die nächste passende Stelle (`einrasten`, bis 13 Einheiten). Was neben dem Teig läge, ist rot. Am Rechner: Pfeiltasten, Q und E oder Mausrad, Leertaste, 1–5 für die Form.
- **Reste kneten:** Passt nichts mehr, werden die Reste verknetet und neu ausgerollt. Das kostet nur den Stern „Alles aus einem Teig“. Reicht der Rest nicht mehr, kommt frischer Teig dazu, damit jede Bestellung zu schaffen ist.
- **Extra-Plätzchen:** Ist die Bestellung voll, dürfen bis zu sechs weitere aufs Blech. Sie zählen für Titel und Verzierung.
- **Ofen:** im goldgelben Bereich herausholen. Das Zeitfenster schrumpft von 1,7 auf 0,95 Sekunden.
- **Verzieren:** Antippen glasiert das ganze Plätzchen, Ziehen spritzt Linien, dazu Streusel und Belag. Neues wird mit der Zahl gebackener Plätzchen frei (`DEKO`). „Wichtel hilft“ verziert alles, was noch nackt ist, passend zur Form. Das Foto landet im Album und lässt sich teilen.
- **Drei Sterne:** geliefert, goldgelb, alles aus einem Teig. Sie werden einzeln gemerkt und können in verschiedenen Runden gesammelt werden.
- **24 Bestellungen:** 18 Formen, je Bestellung höchstens eine neue. Dazu nach und nach Naschkatze (Pfote antippen verscheucht sie), angeknabberter Teig, Mandeln im Teig, halb heller und halb dunkler Teig.
- **Tagesteig:** jeden Tag eine Form und ein Teig, für alle gleich. Wie viele passen drauf? Der Wichtel legt denselben Teig (`wichtelGen`) und ist ungefähr so gut wie ein durchschnittlicher Spieler. Herausforderung per Link: `?t=20261224&p=12`.

## Technik

| Datei | Aufgabe |
| --- | --- |
| `engine.js` | Regeln ohne DOM: Teig als Raster (eine Zelle = eine Einheit), Formen als Masken, Stechen, Kneten, Ofen, Tagesteig, Spielstand |
| `formen.js` | Umrisse der 18 Formen, **aus den Bildern gemessen** von `tools/ausgestochen-assets.py` |
| `bestellungen.js` | die 24 Bestellungen, gebaut von `tools/ausgestochen-bestellungen.mjs` (nicht von Hand ändern) |
| `szene.js` | Leinwand: Tisch, Teig mit Dicke, Förmchen aus Blech, Backblech, Katze, Ofen, Dose, Menü |
| `deko.js` | Verzieren: gemerkt werden die Handgriffe, daraus entstehen Bild, Rückgängig und Foto |
| `game.js` | Ablauf, Steuerung, Karten, Album, Speichern, Teilen |
| `ton.js` | Musik und erzeugte Klänge. Eigene Geräusche: Datei nach `sound/` legen und in `DATEIEN` eintragen, zum Beispiel `{ kneten: 'kneten.mp3', knuspern: 'knuspern.mp3' }` |
| `bilder.js` | Bildliste. Die Tiere kommen aus der Schneemann-Werkstatt |

**Schwierigkeit:** Jede Bestellung hat eine Dichte (Fläche der Formen geteilt durch Teigfläche). Dahinter steht im Werkzeug, wie oft ein Testspieler alles aus einem Teig schafft. Bestellung 1: fast immer, letzte Bestellungen: Kinder etwa jedes dritte Mal, Geübte etwa sechs von zehn. Zu jeder Bestellung ist eine Lösung in `tests/ausgestochen-loesungen.json` gespeichert.

```sh
node tools/ausgestochen-bestellungen.mjs            # neu bauen
node tools/ausgestochen-bestellungen.mjs messen 12  # Testspieler für eine Bestellung
```

Die Suche „passt noch etwas?“ läuft häppchenweise neben dem Spiel (Generatoren, wenige Millisekunden je Bild), damit nichts ruckelt.

Spielstand `ausgestochen.v1`: `sterne` (Bitfeld 1 geliefert, 2 goldgelb, 4 ein Teig), `gebacken`, `spiele`, `tage`, `siege`, `siegTag`, `musik`, `klang`, `gesehen`. Läuft über den allgemeinen PlaySaal-Sync (Präfix `ausgestochen.`). Das Album (`ausgestochen-album`, höchstens 12 Fotos) bleibt nur auf dem Gerät.

## Grafik und Ton

12 Bilder von ChatGPT in `design/ausgestochen/` (Prompt: `PROMPTS.md`). Aufbereiten (dauert einige Minuten):

```sh
python3 tools/ausgestochen-assets.py
```

Musik: „We Wish You a Merry Christmas“ von Leberch (Pixabay), 96 kbit/s, leise gemischt, weil iPhones die Lautstärke nicht regeln lassen.

## Tests

```sh
node --test tests/ausgestochen-sim.test.mjs
node --test --test-concurrency=1 tests/ausgestochen-browser.test.mjs
```

Katalog: `supabase/migrations/20261224130000_ausgestochen.sql` (einmal im SQL-Editor ausführen). Keine Rangliste, keine Edge Function.
