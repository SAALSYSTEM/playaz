# Blind gekritzelt auf PlaySaal

Veröffentlicht über SAALSYSTEM/playaz, main, Cloudflare Workers Builds. Die Route /spiele/blindgekritzelt spielt ohne Konto. Das Spiel nutzt keine KI-API und keine fremden Bilderdienste.

## Bedienung

- Blind zeichnen öffnet ein zufälliges Motiv. Der erste Kontakt auf dem Blatt startet die 15 Sekunden. Die sichtbare Spur reicht beim Blindzeichnen und der Tagesaufgabe etwa 100 ms zurück. Der Modus „Andere Hand“ ist eine Spielregel auf Vertrauensbasis. Spiegelverkehrt spiegelt die X-Koordinate. „Ein Strich“ endet beim ersten Loslassen.
- Freunde herausfordern, optionalen Spitznamen wählen, Galerie erstellen und denselben Link an fünf Personen senden. Erst dieser Schritt lädt die Zeichnung hoch. Eingeladene sehen vor dem eigenen Beitrag nur die Aufgabe und den Gastgeber. Sie können stattdessen eine neue Gruppe eröffnen.
- „Galerien“ im selben Browser öffnet wieder die Liste. Der Link enthält nur die öffentliche Gruppen-ID. Das private Teilnahmetoken liegt in localStorage. Wer den Speicher löscht, verliert den privaten Zugang. Das ist ein Partyspiel, kein manipulationssicherer Wettbewerb. Links können weitergeleitet werden. Es gibt keine öffentliche Galerie.
- Je Beitrag und Kategorie ist eine änderbare Fremdstimme zulässig. Keine Selbstwahl. Keine Garantie für eine Person je Beitrag. Bei Gleichstand werden alle Führenden angezeigt. „Melden“ löscht die betreffenden Linien und den Spitznamen sofort für alle, ohne externe Meldestelle. Der Gastgeber kann Beiträge oder die Galerie löschen. Teilnehmer können ihren eigenen Eintrag entfernen. Maximal 30 Bilder. Nach 7 Tagen sperrt der Server den Zugriff, die nächste stündliche Bereinigung löscht die Daten.
- Bild und Video exportieren nur die eigene Zeichnung. Das Video ist ein ca. achtsekündiger Canvas-Mitschnitt mit 720 × 1280 Pixeln, zuerst MP4, sonst WebM falls unterstützt. Während der Aufnahme Tab offen lassen. Nach der Erstellung ist zum Teilen ein erneuter Klick nötig. PNG als Alternative. Das Betriebssystem entscheidet über Teilen oder Download.

## Dateien

- public/spiele/blindgekritzelt.html, public/assets/blindgekritzelt/ und public/bilder/blindgekritzelt* enthalten Spiel, Replay, Papierdesign, Kachel und Vorschau. Die Motivnummer ist der Index in motive.mjs. Bestehende Motive nicht umsortieren. Tageswechsel in Europe/Berlin. Die Zeitwerte in den Strichen sind relativ zum ersten Kontakt.
- public/tipps/zeichenspiele.html, whatsapp-challenges.html und blindzeichnen-ideen.html sind untereinander verlinkte statische Ratgeber. Die Spielseite enthält die Regeln als HTML, strukturierte VideoGame-Daten und ein Canonical. Individuelle Galerie-URLs haben noindex. Die WhatsApp-Vorschau enthält keine Zeichnungen. Die statische Kachel ist in public/index.html unter Neu und damit im Katalog registriert. Keine separate Supabase-Migration.
- src/worker.js leitet die Spielseite und /api/kritzel/* an src/kritzel.js. Das SQLite-Durable-Object KritzelSpiel hat ein eigenes Binding KRITZEL und die Migration kritzel-v1. Für andere Hosts werden Testinstanzen getrennt adressiert. Die Limits für Striche, Wertebereiche, Körpergröße und Rollen werden serverseitig geprüft. Keine beliebigen Datei-Uploads. Bei einem späteren Rückbau von KOPFGLEICH die gemeinsame Konfiguration inkl. Migration kritzel-v1 und alle KRITZEL-Routen erhalten.
- Datenschutz und Speicherdauer stehen in public/datenschutz.html. Erkenntnisse aus späteren Tests bitte mit Datum und Commit ergänzen.

## 60-Tage-Test

GET https://playsaal.com/api/kritzel/stats liefert launch und end als Unixzeit in Millisekunden. Der erste API-Aufruf in Produktion startet das Fenster von exakt 60 × 24 Stunden. Danach frieren die Summen ein. Kein automatischer Löschauftrag für dieses zweite Spiel.

Maßstab sind 5.000 aktive Aufrufe (views). Die erste echte Interaktion mit dem sichtbaren Dokument zählt einmal. Explizite Reloads, Linkvorschauen, erkannte Bots und automatisierte Browser bleiben außen vor. Mehrere echte Besuche derselben Person können zählen. Die Zahl ist kein Nachweis eindeutiger Menschen. Eine zufällige Kennung je Seiteninstanz dient kurz zur Deduplizierung. Ein Spielstart kann auch nach einem Reload erfolgen, daher sind die Aktivitätszähler unabhängig von views.

- playingViews zählt aktive Seiten mit mindestens einer begonnenen Zeichnung, starts alle begonnenen Bilder, done die aufgedeckten Ergebnisse. Abschlussquote = done / starts.
- rooms zählt erzeugte Einladungen, joins weitere Galeriebeiträge. shares zählt Auslösungen einschließlich kopierter Links, ohne Zustellnachweis. replays zählt gestartete Ergebniswiederholungen. mode_0 bis mode_4 folgen der Reihenfolge in motive.mjs. from_invite, from_internal, from_direct, from_search und from_other klassifizieren aktive Aufrufe. Die Herkunft kann bei fehlendem Referrer unklar sein.
- Analysen nach 7, 21 und 40 Tagen sowie Abschluss nach 60 Tagen. Bei kleinen Stichproben keine belastbare Aussage über einzelne Motive. Nie Testaufrufe künstlich als views melden.

## Test

Node 24, Wrangler 4, Playwright und Chromium. Starte npx wrangler dev --local --port 8787 in einem Terminal. Dann KRITZEL_LOCAL=http://127.0.0.1:8787 node --test tests/blindgekritzelt.test.mjs. CHROMIUM kann auf ein vorhandenes Binary zeigen. EXPORT_TEST=1 speichert Testdateien unter /tmp für ffprobe. Ohne lokale URL laufen die Daten- und Speichertests. Zum gemeinsamen Regressionstest zusätzlich KOPF_LOCAL setzen und tests/kopfgleich.test.mjs mit --test-concurrency=1 einschließen.
