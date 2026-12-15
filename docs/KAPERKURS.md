# Kaperkurs

Piratenduell im Hoch- und Querformat (`/spiele/kaperkurs`), für Jugendliche und Erwachsene. Ohne Anmeldung, Rekord, Dublonen und Schiffe auf dem Gerät (mit Konto synchronisiert). Neu gebaut am 14.12.2026 nach der Prüfung des ChatGPT-Entwurfs (`ChatGPt/pirat/`, entfernt); übernommen wurden nur Idee, Name und Grafiken.

## Spielweise

- **Zielen:** irgendwo auf dem Bildschirm aufsetzen, zurückziehen (nach links), loslassen – wie bei Putt-Profi. Länge des Zugs = Kraft (Anzeige in %), Richtung = Winkel. Die Zielhilfe zeigt nur den **Anfang** der Flugbahn (Fernrohr verlängert sie), die letzte eigene Flugbahn bleibt blass stehen, damit man nachkorrigieren kann. Wird während des Nachladens losgelassen (höchstens 0,5 s vorher), feuert die Kanone, sobald sie geladen ist.
- **Treffer:** Von oben aufs Deck zwischen den Kastellen = Treffer (16 Schaden, 50 Punkte), mittschiffs (±34) = **Volltreffer** (32, 100). Bordwand, Bug und Heck = Streifschuss (4, 10). Durchs Segel fliegt die Kugel weiter (3 Schaden, 10 Punkte). Serie: ab dem 2. Treffer in Folge ×1,5, dann ×2 … bis ×3; ein Fehlschuss beendet sie.
- **Wind** wechselt mit jedem Duell (nie ganz still, jede Runde stärker), bei Sturm alle 4 s. Der Gegner segelt um eine Mitte, die in jedem Duell woanders liegt.
- **Abwehr (Kartätsche):** eine rote Kugel antippen holt sie aus der Luft (+30). Danach lädt die Kartätsche 1,6 s; ein Tipp knapp daneben verbraucht die Ladung. Ein zweiter Finger kann abwehren, während der erste zielt.
- **Gegner:** Rotbart, Geisterbraut (wird regelmäßig zum Geist – dann fliegen Kugeln durch), Goldkrone (Boss, Salve aus drei Kugeln, tobt unter halber Kraft). Nach jedem dritten Duell kommt die Flotte stärker zurück (mehr Leben, eine Kugel mehr pro Salve, genauer, schneller) und das Wetter wechselt: ruhig → Nebel → Sturm → Nacht → im Wechsel. Wer trödelt, wird beschossen: Der Gegner lädt im Laufe des Duells schneller und feuert nach 25 s eine Kugel mehr.
- **Treibgut:** Pulverfässer nahe am Gegner explodieren (30 Schaden, wenn er nah genug ist), Schatztruhen geben 150 Punkte und 25 Dublonen.
- **Sieg:** Versenkt + Tempo-Bonus (300 − 10 je Sekunde) + Unversehrt-Bonus, +10 Leben, dann eine von drei Beuten: Schwere Kugeln, Schnelllader, Kartätsche, Fernrohr, Zimmermann (immer dabei unter 60 % Leben), Brandkugeln, Kettenkugeln, Doppelladung, Kaperbrief (+15 % Punkte, Gegner +15 % Leben). Fast alle mit Obergrenze.
- **Werft:** Dublonen aus allen Fahrten kaufen die drei Piratenschiffe als eigenes Schiff (400 / 1.000 / 2.000). Nur Aussehen, kein Vorteil.

## Tagesfahrt (geprüfte Tagesrangliste)

- Startwert = Datum in Berlin: neun Duelle für alle gleich (Wind, Gegnerplätze, Beute-Auswahl), höchstens 20 Minuten. Wer heimkehrt, bekommt 5 Punkte je übrigem Leben. Es zählt die beste Fahrt.
- Gemeldet werden Startwert, Züge (`kodiere()`: `s<Takte>.<vx>.<vy>` Schuss, `a<Takte>.<x>.<y>` Abwehr, `w<Takte>.<Wahl>` Beute) und Punkte an die Edge Function `kaperkurs-lauf`; sie spielt die Fahrt mit derselben `engine.js` nach (`pruefeLauf()`), erlaubt sind heute und gestern.
- Datenbank: `supabase/migrations/20261214210000_kaperkurs.sql` (Katalog, Tabelle `private.kaperkurs_laeufe`, Wertung, Rangliste, Eintragen nur für service_role, Aufräumen). `engine.js` in der Function ist eine Kopie (`node tools/edge-sync.mjs`).

## Balance (Bots, `tests/kaperkurs-bot.mjs`)

Freie Fahrt, Median: Anfänger 3 Duelle (gut 1 min), normal 5, gut 10 (rund 2 min), Profi mit Vorhalt 17. Tagesfahrt heimgebracht: gut etwa 70 %, Profi fast immer. Ohne Abwehr 4 Duelle. Ein immer gleicher flacher Schuss (mit der Streuung eines Daumens) erreicht etwa das Niveau „gut“ – Profis mit Vorhalt kommen deutlich weiter.

## Technik

- `engine.js` (ohne DOM): Welt in Einheiten (x nach rechts, Meer bei y = 0, Spieler bei x = 150, Gegner 560–900), feste Takte 1/60 s, Zufall aus dem Startwert, keine Winkelfunktionen. `SIM_VERSION` bei jeder Regeländerung erhöhen.
- `game.js`, `style.css`: Leinwand über den ganzen Schirm (beide Schiffe immer ganz im Bild), Bucht als Hintergrund, Schiffe aus dem Sprite-Bogen, Teilchen, Wetter (Nebelschwaden, Regen und Böen, Nacht mit Laternen), Ton per WebAudio (eigene Pixabay-Dateien in `sound/`: Kampfmusik „Pirates Action Loop“ und Kanonenschuss „Powerful Cannon Shot“; Kartätsche erzeugt; Platscher aus Fischhafen, Holz/Truhe/Münze/Kombo/Rekord aus Kerkerlauf, Crash aus Neon Coast, Horn aus Letzte Bastion, Hafenmusik und Fanfare aus Putt-Profi). Vibration bei Treffern am eigenen Schiff.
- Grafiken: Bucht, Flotte (2 × 2 Schiffe) und Logo aus dem ChatGPT-Entwurf (`design/kaperkurs/`). Kachel und Teilen-Vorschau werden daraus gebaut (`node tools/kaperkurs-cover.mjs`); liegen `design/kaperkurs/kachel.png` oder `social-preview.png` (z. B. von ChatGPT), werden diese verwendet.
- Spielstand in `kaperkurs.v1`, Ton aus in `kaperkurs.muted`. Herausforderung per Link `?r=Punkte`. Für Tests: `?schnell` (keine Wartezeiten), `?seed=`, `?debug` (Trefferflächen).
- Tests: `node --test tests/kaperkurs-sim.test.mjs tests/kaperkurs-pruefung.test.mjs && node --test --test-concurrency=1 tests/kaperkurs-browser.test.mjs`
