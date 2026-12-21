# Blitzduell · Live zu zweit

Erste Live-Partie für PlaySaal. Einstieg unter /spiele/blitzduell, auf der Startseite unter Freunde, Neu und im Filter Live-Duelle. Die Kachel wird aus dem bestehenden HTML-Register übernommen. Das Spiel benötigt kein Konto und keine neue Supabase-Tabelle.

## Mitspielen

1. Zwei getrennte Geräte oder Browser verwenden. Ein Spieler erstellt einen Raum und verschickt die Einladung oder nennt den sechsstelligen Code. Den Link nur mit dem gewünschten Mitspieler teilen.
2. Spieler zwei tritt bei. Beide bestätigen „Ich bin bereit“. Der Server schickt den gemeinsamen Startzeitpunkt. Vor jeder der fünf Disziplinen laufen fünf Sekunden mit Anleitung ab.
3. Pro Runde gibt es einen Punkt oder bei Gleichstand keinen. Zwei ungültige Versuche sind ein Unentschieden. Bei Zeitvergleichen gibt es 20 ms Toleranz. Am Ende stimmen beide einer Revanche zu oder schließen den Raum.
4. Eine Revanche mischt die Aufgaben und setzt die Punkte zurück. Der Raum bleibt insgesamt 20 Minuten offen. Verlassen schließt für beide. Der Tab merkt sich nur den eigenen Wiederverbindungsschlüssel per sessionStorage. Bei Unterbrechungen den gleichen Tab verwenden. Die Spielzeit läuft während des Wiederverbindens weiter. Ein ausgefallener Spieler hat ungefähr 45 Sekunden bis zum Schließen des Raums.

## Aufbau und Ablauf

- src/worker.js routet nur /spiele/blitzduell und /api/blitzduell/* zum Modul src/blitzduell.js. wrangler.jsonc registriert BLITZ, Klasse BlitzRaum, SQLite-Migration blitz-v1. Frühere Migrationen anderer Spiele beibehalten.
- POST create und join mit Spitznamen geben Code und separaten zufälligen Platzschlüssel zurück. Pro Code ein Durable Object. Raumcodes dürfen öffentlich im Einladungslink stehen, Platzschlüssel gehören ausschließlich in die Nachrichten. Die Vorschau enthält keine Spielernamen, Raumseiten tragen noindex. Die Kapazität ist zwei. Keine Zuschauer oder offene Spielersuche.
- WebSocket ws?code=… mit hello als erster Nachricht. Der Server bestätigt Zustände, reagiert auf ready, tap und leave und misst die Laufzeit per Probe und Antwort. Keine frei wählbaren Punkte oder Zeiten. Die Wiederverbindung ersetzt den alten Socket des Platzes. Falls WebSockets ausfallen, wechseln zwei erfolglose Verbindungen zum HTTPS-Ersatz POST sync. Unter HTTPS sind zusätzliche Verzögerungen möglich.
- Der Server speichert den Zustand, begrenzt Nachrichten, verwirft veraltete Züge und prüft Reihenfolgen. Ein Alarm entfernt abgelaufene Räume. Für die Spiellogik ist src/blitz-regeln.js zuständig. Räume und Zähler auf anderen Hostnamen laufen getrennt von playsaal.com.
- Die Oberfläche in public/assets/blitzduell/spiel.mjs zeigt servergesteuerte Spielstände, lokale Animationen und schnelle Zielwechsel. raum.mjs bündelt Verbindungsaufbau, Wiederverbindung und Schätzung der Serverzeit. Spielanleitung und Suchmetadaten stehen in public/spiele/blitzduell.html. Kachel und Linkvorschau liegen unter public/bilder/blitzduell*.
- Im Adminbereich unter Spiele steht die Auswertung seit Veröffentlichung. Die öffentliche Schnittstelle /api/blitzduell/stats liefert nur Summen. rooms und joined zählen Räume bzw. zweite Plätze. started enthält beide Bereitschaftserklärungen je Partie einschließlich Revanchen. completed zählt vollständige Partien, draws die Unentschieden am Ende und rematches die gestarteten Revanchen. Keine eindeutigen Nutzer und keine Verbindung zu den zwei befristeten Spieltests.

## Disziplinen

- Reaktion. Der Server hält den zufälligen Zeitpunkt bis zum Signal zurück. Er berücksichtigt die gemessene Netzlaufzeit begrenzt. Ein Tipp vor Grün oder unter 70 ms gewerteter Reaktionszeit ist ein Fehlstart.
- Gedächtnis. Sechs nummerierte Farben, jeweils 600 ms. Ein Fehler stoppt die Eingabe. Zuerst zählt die Zahl korrekter Felder, bei zwei vollständigen Folgen die Zeit.
- Tempo. Identische Zielfolge für beide Spieler, zehn Sekunden, keine zwei identischen aufeinanderfolgenden Felder. Der Server prüft Index, Zielfeld und Mindestabstand.
- Adlerauge. Ein abweichendes Zeichen in einem Feld aus 25 Zeichen, ein Versuch.
- Zeitgefühl. Ab Ende des Countdowns fünf Sekunden schätzen. Der geringere absolute Fehler gewinnt.

Es ist ein Freizeitspiel. Übertragungszeiten, Bildwiederholrate, Touch-Latenz und wechselnde Verbindungsqualität können Ergebnisse beeinflussen. Die Regeln ersetzen keinen Schutz für Wettbewerbe mit Geldpreisen.

## Prüfen

Node 24, Wrangler 4, Playwright und Chromium. Mit npx wrangler dev --local --port 8787 starten. In einem zweiten Terminal BLITZ_LOCAL=http://127.0.0.1:8787 node --test tests/blitzduell.test.mjs tests/admin-spieltests.test.mjs ausführen. Optional CHROMIUM auf eine vorhandene Browserdatei setzen. Ohne BLITZ_LOCAL laufen nur Regeltests für das Duell. Die Integration umfasst zwei separate Browserkontexte, einen abgewiesenen dritten Spieler, Neuladen, alle Runden, gleiche Endstände, Revanche und einen Beitritt über Code mit deaktivierten WebSockets. Tests verwenden ausschließlich localhost.

## Menü Freunde (2026-12-21)

- Nur `public/index.html`: Der bisher deaktivierte Menüpunkt „Freunde“ öffnet jetzt ein responsives Menü mit Blitzduell (Vorschaubild, Hinweis auf zwei Live-Spieler, direkter Link zu `/spiele/blitzduell`). Auch der Footer verlinkt auf Blitzduell statt „Bald“.
- Die Menükarte ist absichtlich keine `.kachel`: Sie wird nicht als zusätzliches Spiel in Suche, Favoriten, Hot/Neu oder Kategorie-Filtern registriert und bleibt auch unabhängig vom Neu-Zeitraum erreichbar. Weitere Freundespiele können später als zusätzliche Links im selben Menü ergänzt werden.
- Ein erneuter Klick, Escape, Klick außerhalb oder die Wahl von Hot/Neu/Suche schließt das Menü; beim Öffnen erhält der Spiellink den Fokus, Escape gibt den Fokus an „Freunde“ zurück. ARIA-Status und Sichtbarkeit werden gemeinsam aktualisiert.
- Keine Änderung an der Spielseite, Spielregeln, Räumen, WebSockets, API, Statistiken, Datenbank oder anderen Spielen.

### Abnahme des Menüs

Chromium/Playwright: Desktop 1440 × 900, Mobil 390 × 844 und schmales Mobilformat 320 × 640 (beide mit Touch-Emulation). Geänderte Startseite vor dem Push mit bestehenden Live-Assets geprüft. In allen drei Formaten: Menü öffnet/schließt, Karte und Bild sichtbar, kein horizontaler Überlauf, Escape mit Fokusrückgabe, Wechsel zwischen Suche/Neu und Freunde, vorhandene Neu-Kachel weiterhin vorhanden und Klick auf Blitzduell führt zur vorhandenen Spiellobby. Screenshots aller drei Ansichten visuell kontrolliert. Keine physischen Geräte oder erneute Mehrspieler-Partie für diese reine Navigationsänderung getestet.
