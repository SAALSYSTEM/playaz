# Räume aus KI-Assistenten (ChatGPT, Claude)

Ein Assistent kann Spiele für mehrere Personen vorschlagen und einen Raum reservieren. Alle öffnen denselben Link. Adresse der Schnittstelle: **`https://playsaal.com/mcp`** (MCP, ohne Anmeldung).

## Werkzeuge

- **`spiele_finden`**: Spiele nach Personenzahl und Art (`live`, `zeitversetzt`, `ein_geraet`). Kinderspiele fehlen bewusst: OpenAI lässt keine Apps zu, die sich ausdrücklich an Kinder unter 13 richten.
- **`raum_erstellen`**: reserviert einen Raum für Hitzköpfe (2 bis 10 Personen), Mau-Mau (2 bis 6), Schneeballschlacht oder Blitzduell (je 2).

## Technik

- `src/ki.js`: MCP-Server ohne Sitzung und ohne Abhängigkeiten. Fassung 2026-07-28 und die älteren mit `initialize`. Neues Spiel: Eintrag in `SPIELE`, mit Raum zusätzlich in `RAEUME`.
- `src/reserviert.js`: Reservierung im Durable Object des Raums. Sie gilt 24 Stunden. Der Raum entsteht erst, wenn der Erste ihn betritt. Ist er verlassen oder abgelaufen, öffnet derselbe Link einen neuen. Höchstens 20 Reservierungen je Minute und Spiel.
- Zähler: `ki` in `/api/hitzkoepfe/stats`, `/api/mau-mau/stats`, `/api/schneeball/stats` und `/api/blitzduell/stats` (reservierte Räume, keine Personen).
- Datenschutz: Abschnitt „Räume über KI-Assistenten“ in `public/datenschutz.html`.

## Ausprobieren

- Claude: Anpassen → Connectors → eigenen Connector mit der Adresse `/mcp` hinzufügen. ChatGPT: im Entwicklermodus als App hinzufügen. Dann zum Beispiel fragen: „Was kann ich mit drei Freunden online spielen?“
- Vorschau-Adressen funktionieren genauso und geben Links auf sich selbst aus.

## Prüfen

`npx wrangler dev --local --port 8787`, dann `KI_LOCAL=http://127.0.0.1:8787 node --test tests/ki.test.mjs` (Protokoll, Eingaben, Reservierung, zwei Handys über einen Link).
