# Rote Welle

Ampel-Spiel im Hochformat (`/spiele/rote-welle`), Weihnachtsausgabe: verschneite Kreuzung bei Nacht. Ohne Anmeldung, Rekord auf dem Gerät (mit Konto synchronisiert).

## Spielweise

- Von vier Seiten kommen Autos, Rechtsverkehr, zwei Spuren je Straße (also mit Gegenverkehr). Tipp auf eine Straße (die Seite des Bildschirms, aus der die Autos kommen) schaltet deren Ampel zwischen Rot und Grün. Am Rechner Pfeiltasten (↓ unten, ↑ oben, ← links, → rechts).
- Start: oben/unten Grün, links/rechts Rot. Etwa jedes fünfte Auto biegt rechts ab, Linksabbieger werden mit der Zeit mehr (10 % → 26 %); sie blinken und kreuzen den Gegenverkehr.
- Vorbei ist es bei einem Zusammenstoß („Gekracht!“) oder wenn ein Auto 10 Sekunden steht („Stau!“; ab 5 Sekunden hupt es, ein Ring zeigt die Geduld).
- Punkte für jedes Auto, das durchkommt: normal 1, Laster, Tannenauto, Schneepflug 2, Geschenkwagen und Lichterbus 3, Rentierschlitten 10 (selten, ab 60 s). Neue Autos kommen erst alle 2,3 s, nach gut 2½ Minuten alle 0,9 s.
- Autos bremsen nur für Rot und für das Auto vor sich – nicht für Querverkehr. Wer bei Rot nicht mehr halten kann, fährt durch.

## Tagesverkehr (geprüfte Tagesrangliste)

- Startwert = Datum in Berlin, also für alle dieselben Autos; nach 15 Minuten wird gewertet. Es zählt die beste Runde.
- Gemeldet werden Startwert, Umschaltungen (`kodiere()`: Takte seit dem letzten Umschalten und Zufahrt) und Punkte an die Edge Function `rote-welle-lauf`; sie spielt die Runde mit derselben `engine.js` nach (`pruefeLauf()`), erlaubt sind heute und gestern.
- Datenbank: `supabase/migrations/20261214180000_rote_welle.sql` (Katalog, Tabelle `private.rote_welle_laeufe`, Wertung, Rangliste, Eintragen nur für service_role, Aufräumen). `engine.js` in der Function ist eine Kopie (`node tools/edge-sync.mjs`).

## Technik

- `engine.js` (ohne DOM): Wege als Punktlisten, Abbiegen als Viertelkreis über rationale Parameter (keine Winkelfunktionen, damit Browser und Server bitgleich rechnen), feste Takte 1/60 s, Zufall aus dem Startwert. Welt = Bildpunkte des Hintergrunds (941 × 1672). `SIM_VERSION` bei jeder Regeländerung erhöhen.
- `game.js`, `style.css`: Leinwand über den ganzen Schirm (hochkant füllend, quer so, dass alle Haltelinien sichtbar sind), Ampeln, Blinker, Geduld-Ring, Schnee, Ton (Crash aus Neon Coast, Münze/Rekord aus Kerkerlauf, Zauber aus Sternenpups, Pfeife aus Tuff-Tuff-Land, Hupe und Klick erzeugt), Musik = Neon-Coast-Radio.
- Grafiken: Hintergrund, Weihnachtsfahrzeuge, Deko, Kachel und Teilen-Vorschau von ChatGPT (`design/rote-welle/`, `python3 tools/rote-welle-assets.py`); normale Autos und Laster aus Neon Coast.
- Tests: `node --test tests/rote-welle-sim.test.mjs tests/rote-welle-pruefung.test.mjs && node --test --test-concurrency=1 tests/rote-welle-browser.test.mjs`
