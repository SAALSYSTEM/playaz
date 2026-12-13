# Plumpsglas

Verschmelz-Spiel im Hochformat (`/spiele/plumpsglas`), für alle ab etwa 6. Ohne Anmeldung, Rekord auf dem Gerät (mit Konto synchronisiert).

## Spielweise

- Finger aufs Glas, hin und her schieben, loslassen: Das gehaltene Tier fällt an dieser Stelle ins Glas. Am Rechner Maus oder ← → und Leertaste.
- Berühren sich zwei gleiche Tiere, plumpsen sie zum nächstgrößeren zusammen: Küken → Krümel → Frosch → Hase → Katze → Fuchs → Ferkel → Panda → Löwe → Elefant → Einhorn. Zwei Einhörner werden zum Regenbogen (verschwinden, 100 Punkte).
- Ins Glas fallen nur Küken bis Katze (gleich oft; die ersten Würfe sind klein). „Als Nächstes“ zeigt das folgende Tier.
- Punkte für das neue Tier: 1, 3, 6 … 55 (Dreieckszahlen). Kettenreaktionen innerhalb einer Sekunde zählen als Kombo: +50 % je Stufe, höchstens ×3.
- Glas voll: Liegt ein Tier länger als 2,5 Sekunden über dem orangen Rand (neue Tiere haben 1,2 Sekunden Schonzeit), ist das Spiel vorbei. Das Glas färbt sich vorher rot, der Rand blinkt.
- Die Tierkette unten zeigt, wie weit man je gekommen ist (unentdeckte Tiere als Schatten); „Neu entdeckt“ beim ersten Mal.
- Herausforderung per Link `?r=Punkte&t=Tier` (Knopf „Herausfordern“ nach dem Spiel, teilt über das Handy-Menü oder kopiert den Link).

## Tagesglas (geprüfte Tagesrangliste)

- Knopf „🏆 Tagesglas“ im Menü: Startwert = Datum in Berlin (JJJJMMTT), also für alle dieselben Tiere in derselben Reihenfolge. Nach 15 Minuten wird gewertet („Zeit um!“), die Uhr steht oben links. Beliebig viele Versuche, es zählt das beste Glas.
- Nach dem Spiel: Ist es ein neuer Tagesbestwert, schickt der Browser Startwert, Züge (kodiert, `kodiere()`) und Punkte an die Edge Function `plumpsglas-lauf`. Sie spielt das Glas mit derselben `engine.js` nach (`pruefeLauf()`: jeder Zug muss genau so möglich gewesen sein, Punkte müssen stimmen) und trägt nur bestätigte Läufe ein. Erlaubt sind heute und gestern.
- Rangliste Heute/Monat/Gesamt (`plumpsglas_rangliste`), je Spieler das beste Glas, dazu das größte erreichte Tier. Ohne Konto: Hinweis zum Anmelden, Bestwert bleibt auf dem Gerät.
- Datenbank: `supabase/migrations/20261213160000_plumpsglas_tagesglas.sql` (Tabelle `private.plumpsglas_laeufe`, Wertung, Rangliste, Eintragen nur für service_role, Aufräumen). Function: `npx supabase functions deploy plumpsglas-lauf --project-ref <ref> --no-verify-jwt`; `engine.js` dort ist eine Kopie (`node tools/edge-sync.mjs`).
- Rechenzeit: Liegt alles still (30 Takte unter 2 Einheiten/s), schläft das Glas bis zum nächsten Abwurf. Ein 15-Minuten-Glas wird so in deutlich unter einer Sekunde nachgespielt.

## Physik

- Eigene kleine Kreisphysik in `engine.js` (ohne DOM): fester Takt 1/60 s mit 4 Teilschritten, Positionskorrektur (3 Durchgänge), Höchsttempo, sanfte Reibung, Rollen fürs Bild.
- Ein neues Tier startet nur so groß, dass es keinen Nachbarn überlappt, und wächst in 0,2 s auf volle Größe – sonst würde es Nachbarn wegschießen.
- Zufall aus dem Startwert, Abwurf-Stellen auf 0,1 gerundet und als Züge mitgeschrieben: `pruefeLauf()` ergibt exakt denselben Lauf (nur `Math.sqrt`, kein `Math.hypot`, damit alle Browser bitgleich rechnen). `SIM_VERSION` bei jeder Regeländerung erhöhen.
- Schwierigkeit über den Bot im Test: Zufälliges Werfen kommt bis Fuchs/Löwe, nie bis zum Einhorn.

## Speichern

- `plumpsglas.v1` = `{ v: 1, rekord, spiele, best, regenbogen, musik, lauf, tag, tagBest, tageslauf }`, beim Laden streng geprüft. `lauf` ist das laufende Glas (nach jedem Abwurf, alle 4 s, bei Pause/Verlassen gespeichert) – nach dem Neuladen „Weiterspielen“.
- `plumpsglas.muted` = Ton aus.
- Mit PlaySaal-Konto synchronisiert `playsaal.js` den Präfix `plumpsglas.` (Katalog: `supabase/migrations/20261213150000_plumpsglas.sql`, vom Betreiber auszuführen). Ohne Anmeldung ab 2 Spielen der Hinweis „Rekord sichern“.

## Grafik und Ton

- Tiere aus vorhandenen ChatGPT-Originalen: Ab in den Stall (Küken, Ferkel), Krümel (Maus), Tiertrumpf (Frosch, Hase, Katze, Fiete, Panda, Löwe, Elefant), Sternenpups (Einhorn, Regenbogen); Hintergrund = Krümel-Küche, weichgezeichnet. `python3 tools/plumpsglas-assets.py` schneidet sie zu.
- Kachel und Teilen-Vorschau: Prompts in `design/plumpsglas/PROMPTS.md`. Bis die Bilder da sind, baut das Skript Platzhalter aus den Tierbildern.
- Klänge aus anderen Spielen (Putt-Profi, Sternenpups, Kerkerlauf, Tuff-Tuff-Land), der Plopp beim Verschmelzen ist selbst erzeugt (WebAudio, tiefer je größer). Musik: die Lieder von Krümel, Sternenpups, Fischhafen, Dino-Leiterhelden und Ab in den Stall nacheinander. Musik und Ton getrennt abschaltbar.

## Dateien und Prüfung

- `engine.js`: Tiere, Physik, Regeln, Speichern, Nachspielen. `game.js`, `style.css`: Oberfläche, Leinwand, Ton, Musik.
- `node --test tests/plumpsglas-sim.test.mjs tests/plumpsglas-pruefung.test.mjs && node --test --test-concurrency=1 tests/plumpsglas-browser.test.mjs`
