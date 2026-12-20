# KOPFGLEICH auf PlaySaal

Stand 20.12.2026. Ziel des Experiments sind 1.000 neu gewonnene Spieler in den ersten 30 × 24 Stunden, ausgehend von fünf persönlichen Einladungen. Kein bezahlter Traffic. Die Weiterleitung ist freiwillig.

## Ablauf

1. /spiele/kopfgleich im normalen Browser öffnen. Jetzt spielen oder Tagesrunde wählen. Sieben Entscheidungen treffen.
2. Optional einen Spitznamen eintragen. „Meinen Link erstellen“ und „WhatsApp“ oder „Link kopieren“ auswählen. Derselbe Link mit ?c=… geht an alle fünf Empfänger.
3. Der Einladungslink liefert nur Fragennummern und Alias. Erst nach den Antworten liefert der Server den Vergleich. Freunde können sich eintragen und direkt eine eigene Herausforderung erstellen.
4. Unter „Meine Listen“ die Ergebnisse aktualisieren oder die Einladung samt Liste entfernen. Der Besitzerzugang bleibt lokal im jeweiligen Browser. Beim Löschen der Browserdaten geht er verloren. Die öffentliche Einladung enthält diesen Schlüssel nie.

## Code und Betrieb

- public/spiele/kopfgleich.html enthält statische deutsche Spielbeschreibung, FAQ, Canonical, Open Graph und VideoGame-Daten. Der Worker setzt für ?c=… noindex und den Alias in der Vorschau. Die Bilder liegen unter public/bilder/kopfgleich*.
- public/assets/kopfgleich/ enthält UI, Darstellung und 150 feste Fragen. Je 25 pro Thema. Die drei Antwortpositionen sind Abenteuer, Herz, Plan. Die Identität jeder Frage hängt an ihrer Position, daher vorhandene Zeilen und Antworten nicht umsortieren. Tageswechsel in Europe/Berlin. Nur Unterhaltung.
- Die Kachel unter Neu registriert das Spiel auch in Alle Spiele. Kein Supabase-Schreibzugriff, kein separates Konto, keine API-Schlüssel. Wenn der Test gelingt, später in games pflegen oder die Neu-Sortierung nachziehen. Spielstände der anderen Spiele bleiben unberührt.
- src/worker.js leitet genau die Spielseite und /api/kopfgleich/* an src/kopfgleich.js. wrangler.jsonc registriert das SQLite-Durable-Object KopfSpiel. Die Produktionsinstanz launch-v1 gilt nur für playsaal.com. Andere Hosts haben getrennte Testinstanzen. Keine zusätzlichen Bindings manuell anlegen.
- Info und aggregierte Statistik sind öffentlich. Die Liste erfordert c und owner im POST-Body. Vornamen sind optional, Fantasienamen empfohlen. Keine clientseitige Punktübergabe. Je Runde ein Eintrag, max. 100 pro Liste, 300 Starts pro Minute je Instanz. Kein professioneller Betrugsschutz. Die Rangliste ist freiwillig und eignet sich nicht für Gewinnspiele.
- Der einstündige Lauf speichert Quelle als Kategorie, Frage-IDs und Trefferzahl. Antworten des Einladenden werden erst bei Linkerstellung gespeichert. Links und zugehörige Listen verfallen nach 30 Tagen. Ein Alarm bereinigt stündlich.

## Auswertung und Rückbau

GET https://playsaal.com/api/kopfgleich/stats liefert launch und end als Unix-Millisekunden ab erster API-Anfrage. starts, done, links, shares sind Runden, Abschlüsse, erstellte Links und Runden mit ausgelöstem Teilen oder Kopieren. shares beweist keinen Versand. sources enthält freiwillig bestätigte Erstbesuche nach invite, direct, search, ai und other. Maßstab ist newcomers, die Summe dieser Angaben. Nur fertige externe Runden ab drei Sekunden, keine internen Verweise. Pro Browser wird nach Zustimmung ein lokaler Vermerk bis Testende ausgewertet. Fehlender Referrer, verschiedene Browser, gelöschter Speicher und ausgelassene Antworten verhindern eine exakte Personenzählung. Technische Tests nie als Erstbesuch bestätigen.

Ab end werden keine Zähler mehr erhöht. Unter 1.000 setzt der Alarm oder nächste Abruf closed, löscht Einladungen, Runden und Listen und sperrt das Spielen. Nur die aggregierten Summen bleiben zur Abnahme bestehen. Bei mindestens 1.000 läuft das Spiel weiter. Für die endgültige Entfernung unter 1.000 nach Ergebnissicherung nur die KOPFGLEICH-Dateien, Kachel, Sitemap-Zeile, spezifischen Datenschutzhinweise, Worker-Import, Export, Routing und Binding zurückbauen. Die ursprüngliche Migration kopf-v1 behalten und eine weitere Migration mit tag kopf-v2 und deleted_classes für KopfSpiel anhängen, um die Daten der Klasse zu entfernen. Vorher aktuellen main prüfen, neuere Änderungen anderer Spiele erhalten. Kein pauschales Zurücksetzen des Branches.

## Lokale Prüfung

Node 24, Wrangler 4 und Playwright mit Chromium. Im ersten Terminal npx wrangler dev --local --port 8787 starten. Im zweiten Terminal KOPF_LOCAL=http://127.0.0.1:8787 node --test tests/kopfgleich.test.mjs ausführen. CHROMIUM kann optional auf eine vorhandene Chromium-Datei zeigen. Ohne KOPF_LOCAL laufen nur Daten-, Zähler- und Zeitgrenzentests. Die Browserprüfung arbeitet mit zwei getrennten Profilen, Linkweitergabe, 86 und 100 Prozent, Rangliste, Löschung und Tagesrunde. Die lokale Simulation testet die Grenze 999/1.000.
