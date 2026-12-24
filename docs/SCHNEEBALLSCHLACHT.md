# Schneeballschlacht

Winterspiel ab 6 Jahren, Spielpfad **`/spiele/schneeballschlacht`** (Hochformat, auch Querformat und Rechner). Zwei Schneemauern, dahinter wird geduckt, geformt und geworfen. Allein gegen sechs Tiere oder **live gegen einen Freund, Handy gegen Handy per Link**. Nicht an Weihnachten gebunden.

## Spielweise

- **Halten** duckt und formt Schneebälle (bis fünf). Ist der Vorrat voll, wird die Mauer an dieser Stelle geflickt. **Ziehen** rutscht dabei an der Mauer entlang.
- **Wischen** wirft: zum Tier hin = gerade, über das Tier hinaus in den Himmel = hoher Bogen, im Bogen gewischt = Kurve. Antippen wirft auch, aber langsamer. Schnippen aus der Deckung wirft sofort.
- **Gerade Bälle** treffen, wer steht. Wer hockt, ist geschützt, solange dort Mauer steht (fünf Abschnitte, je drei Treffer). **Hohe Bögen** treffen auch hinter der Mauer: zur Seite rutschen.
- **Getroffen:** Schnee klebt auf der Scheibe und wird weggewischt (schmilzt nach etwa sechs Sekunden von selbst). Das Tier, das getroffen hat, lacht erst einmal und ist dabei ein gutes Ziel.
- **Tiere:** Hoppel hüpft, Flitz wirft Salven, Pino rutscht beim Werfen, Fiete täuscht an und hält einen Hut am Stock hoch, Olli wirft hohe Bögen, Brummi hebt Riesenbälle (trifft man ihn dabei, fällt der Ball auf ihn).
- **Unterwegs:** goldene Blase treffen (Kakao, Schaufel, Riesenball, Eisball, Schlitten als Schild, Hund klaut Bälle), Schneemann in der Feldmitte (hält gerade Bälle auf), Vordach mit Schneehaube (hoher Bogen darauf löst die Lawine aus), nach langer Zeit ein Schneesturm, der beide Mauern bröckeln lässt.
- **Turnier:** 18 Duelle in drei Pokalen. Drei Sterne bei höchstens einem verlorenen Herz, zwei bei höchstens drei. Nach jeder Niederlage im selben Duell ein Extra-Herz und etwas gemütlichere Tiere (bis viermal).
- **Endlos:** ein Tier nach dem anderen, die Herzen bleiben. Herausforderung per Link: `?n=7`.

## Technik

| Datei | Aufgabe |
| --- | --- |
| `engine.js` | Regeln ohne DOM, feste Zeitschritte: beide Seiten, Flugbahnen, Einschlag, Tiere als kleine Drehbücher (`KAMPF`), Fundstücke, Turnier, Spielstand |
| `szene.js` | Leinwand mit echter Tiefe (`punkt(x, Höhe, d)`), sackende Mauern, Schnee- und Eisschicht zum Wegwischen, Wetter, Zeigehilfen |
| `game.js` | Ablauf, Fingergesten, Einführung mit Zeitlupe (`LEHREN`), Karten, Wertung, Speichern, Teilen |
| `duell.js` | Handy gegen Handy, wird erst bei Bedarf geladen |
| `ton.js` | Musik und erzeugte Klänge. Musik: „Snowflakes Shake Tonight“ von Lilex (Pixabay), gemeinsame Datei mit der Schornstein-Post. `MUSIK = ''` schaltet auf die erzeugte Wintermelodie ohne Weihnachtsbezug um. Eigene Geräusche nach `sound/` legen und in `DATEIEN` eintragen (`klatsch`, `lachen`) |
| `bilder.js` | Bildliste. Schneidet und schreibt `tools/schneeballschlacht-assets.py` aus `design/schneeballschlacht/` |

**Schwierigkeit:** `tests/schneeballschlacht-spieler.mjs` enthält drei Testspieler. Siegquote beim ersten Versuch (etwa 6 Jahre / 8 bis 9 Jahre / geübt): Duell 1: 100/100/100 %, Duell 6: 83/100/100 %, Duell 12: 41/95/100 %, Duell 18: 0/50/96 %. Mit der Hilfe nach Niederlagen braucht der jüngste Testspieler im letzten Pokal etwa drei bis sechs Versuche je Duell. Zusätzlich passt sich das Können der Tiere unauffällig an den Zwischenstand an (`AUSGLEICH`).

**Speicher:** `schneeballschlacht.v1` (wird mit Konto abgeglichen). Der Platz in einem Raum liegt nur im Tab (`sessionStorage`, `schneeball.raum`).

## Handy gegen Handy

- `src/schneeball.js` (Cloudflare, Klasse `SchneeRaum`, Bindung `SCHNEE`, Migration `schnee-v1`) verwaltet Räume, `src/schnee-regeln.js` den Ablauf. Eigene Räume und Zähler, unabhängig vom Blitzduell. Keine Tabelle in Supabase.
- `POST /api/schneeball/neu` und `/rein` geben sechsstelligen Code und geheimen Platzschlüssel zurück, danach WebSocket `/api/schneeball/ws?code=…` mit `hallo` als erster Nachricht. Kein Chat, keine Namen, keine fremden Mitspieler.
- **Jedes Handy rechnet seine eigene Seite** und entscheidet, ob es getroffen wurde. So gibt es kein „Ich war doch schon unten“. Der Raum leitet Bewegungen (`z`), Würfe (`w`), Ereignisse (`e`), Schneemann (`m`) und Fundstücke (`f`) geprüft weiter, führt Runden und Siege und vergibt Fundstücke an den Ersten. Alle x-Werte werden beim Empfang gespiegelt.
- Zwei Rundensiege gewinnen. Jede Runde spielt an einem anderen Ort, mit Schneemann oder Vordächern. Ab 52 Sekunden kommt der Sturm.
- Bricht die Verbindung ab, wartet der Raum bis zu 45 Sekunden, dann beginnt die Runde neu. Wer die Seite neu lädt, bekommt seinen Platz zurück. `GET /api/schneeball/stats` liefert nur Summen.

## Prüfen

- `node --test tests/schneeballschlacht-sim.test.mjs` (Regeln, Schwierigkeit, Raum)
- `node --test tests/schneeballschlacht-browser.test.mjs` (Gesten, Einführung, Bildschirmgrößen)
- `npx wrangler dev --local --port 8787`, dann `SCHNEE_LOCAL=http://127.0.0.1:8787 node --test tests/schneeballschlacht-duell.test.mjs` (zwei Handys)

Testhilfen: `?schnell` (kein Ton, keine Karten, keine Wartezeiten), `window.__back`.

**Einmalig nach dem Veröffentlichen:** SQL aus `supabase/migrations/20261224190000_schneeballschlacht.sql` im SQL Editor ausführen (Katalog, Favoriten, Spielstand im Konto).
