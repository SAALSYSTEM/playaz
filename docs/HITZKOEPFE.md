# Hitzköpfe

Würfelspiel zum Rauswerfen ab 6 Jahren, Spielpfad **`/spiele/hitzkoepfe`** (Hochformat, auch Querformat und Rechner). Am Tisch sitzen 4, 6, 8 oder 10: **mit Freunden per Link**, **in offener Runde gegen echte Leute** oder **allein gegen Computer**. Eigener Name, eigene Figuren und eigene Bretter.

## Spielweise

- **Würfeln:** Becher gedrückt halten (er klappert), loslassen, fertig. Antippen reicht auch, am Rechner die Leertaste.
- **Rauskommen:** Eine Figur steht schon auf dem Startfeld, die übrigen kommen mit einer 6 heraus. Eine 6 bringt immer noch einen Wurf. Ist nichts zu bewegen, gibt es drei Versuche. Solange noch jemand wartet, muss das Startfeld geräumt werden.
- **Rauswerfen:** Wer genau auf eine fremde Figur zieht, schickt sie im hohen Bogen zurück. Sie landet mit rotem Kopf und schimpft. Im Haus ist jede Figur sicher, übersprungen wird dort nicht.
- **Gewinnen:** Wer als Erster alle Figuren im Haus hat. Die anderen werden nach Fortschritt gereiht, niemand muss zu Ende spielen.
- **Ärgern:** Oben auf einen Kopf tippen und Tomate, Torte, Blumen oder Wecker werfen (alle fünf Sekunden). Wer rausfliegt, bekommt den Knopf „Rache!“. Computer werfen zurück.
- Gibt es nur einen Zug, zieht die Figur von selbst. Gewählt wird durch Antippen der Figur oder des markierten Zielfelds, am Rechner auch mit den Zifferntasten.

| Tisch | Weg zum Haus | Figuren kurz / lang | Würfelbecher | Dauer kurz / lang |
| --- | --- | --- | --- | --- |
| 4 | einmal ganz herum (40 Felder) | 2 / 4 | 1 | etwa 8 / 25 Minuten |
| 6 | Haus gegenüber (29) | 2 / 3 | 1 | etwa 9 / 17 Minuten |
| 8 | Haus gegenüber (28) | 2 / 3 | 2 | etwa 7 / 13 Minuten |
| 10 | Haus gegenüber (28) | 2 / 3 | 2 | etwa 8 / 15 Minuten |

Warum die Anpassungen: Mit klassischen Regeln dauert eine Partie zu zehnt im Mittel etwa 13 Stunden (nachgerechnet). Kürzere Wege, weniger Figuren und zwei Becher, die gleichzeitig wandern, bringen das auf eine Viertelstunde. Beide Becher landen nie beim selben Spieler.

## Wer sitzt am Tisch

- **Mitspieler suchen:** kurze Partie, ohne Namen und ohne Chat. Kommt 30 Sekunden lang niemand dazu, füllen Computer auf; jeder neue Mitspieler setzt die Uhr zurück. Wer allein wartet, darf sofort starten. Bis 150 Sekunden nach dem Start rückt der Nächste, der sucht, für einen Computer nach.
- **Mit Freunden:** Link oder sechsstelliger Code. Wer den Tisch aufgemacht hat, startet. Freie Plätze übernehmen Computer, Nachzügler lösen sie auch mitten in der Partie ab. Danach „Revanche!“ am selben Tisch.
- **Gegen Computer:** läuft ganz im Browser, mit Pause und schnellerem Tempo.
- **Wer trödelt oder verschwindet:** 12 Sekunden zum Würfeln, 15 zum Wählen. Nach zwei verpassten Fristen spielt der Computer weiter, bis man sich wieder rührt. Bricht die Verbindung ab, bleibt der Platz reserviert.
- Computer sind am Robotersymbol zu erkennen. Jede der zehn Figuren hat ein eigenes Temperament (`ART` in `regeln.js`): Pia jagt gern, Trude ist vorsichtig, Olli zieht drauflos.

## Technik

| Datei | Aufgabe |
| --- | --- |
| `regeln.js` | Regeln, Computer und Ablauf eines Tischs, ohne DOM und Netz. **Läuft im Browser und im Worker**, damit beide immer gleich entscheiden |
| `brett.js` | Anordnung der Felder für jede Tischgröße und jeden Bildschirm (`anordnung`, `luft` misst Abstände), Leinwand, Figuren, Flug beim Rauswurf |
| `game.js` | Menü, Warteraum, Partie, Werfen, Ende. Spielt Nachrichten je Becher nacheinander ab und gleicht danach mit dem Stand ab |
| `netz.js` | Quelle der Partie: `Solo` (Browser) oder `Leitung` (WebSocket mit Wiederverbinden) |
| `wuerfel.js`, `ton.js`, `sprueche.js`, `bilder.js` | 3D-Würfel, Klänge, Ausrufe, Bildliste |

Bilder: ChatGPT, Vorlage in `design/hitzkoepfe/PROMPTS.md`, zugeschnitten von `tools/hitzkoepfe-assets.py`. Würfelklang: „Dry Dices“ (freesound_community, Pixabay), geschnitten von `tools/hitzkoepfe-klang.py`. Musik vorläufig „Cheerful Game Zoo“ von Denis Pavlov (Pixabay), gemeinsame Datei mit „Ab in den Stall!“. Eigenes Lied: Datei nach `sound/` legen und `MUSIK` in `ton.js` ändern. Eigener Teekessel: `kessel: 'kessel.mp3'` in `DATEIEN` eintragen.

**Speicher:** `hitzkoepfe.v1` (Figur, Name, Siege, Rauswürfe; mit Konto abgeglichen). Der Platz am Tisch liegt nur im Tab (`sessionStorage`, `hitzkoepfe.tisch`).

## Live-Tische

- `src/hitzkoepfe.js` (Cloudflare, Klasse `HitzTisch`, Bindung `HITZ`, Migration `hitz-v1`): ein Objekt je Tisch, eines vermittelt offene Runden, eines zählt. Gewürfelt wird auf dem Server. Keine Tabelle in Supabase.
- `POST /api/hitzkoepfe/neu`, `/rein` und `/suche` geben Code und geheimen Platzschlüssel zurück, danach WebSocket `/api/hitzkoepfe/ws?code=…` mit `hallo` als erster Nachricht. `GET /offen` zeigt, wo jemand wartet, `GET /stats` liefert nur Summen.
- Der Server schickt nach jeder Änderung den ganzen Stand (knapp 1 KB) und die Ereignisse. Verpasst ein Handy etwas, stellt der nächste Stand das Brett richtig.
- Ein Tisch wird gelöscht, wenn niemand mehr da ist, spätestens 90 Minuten nach dem letzten Start. Adressen mit `?tisch=` stehen auf noindex.

## Prüfen

- `node --test tests/hitzkoepfe-sim.test.mjs` (Regeln, Brett auf sieben Bildschirmen, ganze Partien mit Dauer, Tischablauf)
- `node --test tests/hitzkoepfe-browser.test.mjs` (ganze Partie mit dem Finger, Rauswurf, Werfen, acht Bildschirmgrößen, Tastatur, ohne Server)
- `npx wrangler dev --local --port 8787`, dann `HITZ_LOCAL=http://127.0.0.1:8787 node --test tests/hitzkoepfe-tisch.test.mjs` (drei Handys an einem Tisch, offene Runde mit 30 Sekunden)

Testhilfen: `?schnell` (kein Ton, keine Hinweise), `window.__hk`.

**Einmalig nach dem Veröffentlichen:** SQL aus `supabase/migrations/20261228120000_hitzkoepfe.sql` im SQL Editor ausführen (Katalog, Favoriten, Spielstand im Konto).
