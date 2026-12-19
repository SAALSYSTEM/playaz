# Riffbande – Übergabe an Claude

Riffbande ist ein eigenständiges Kettenspiel für eine Person. Ein Durchlauf hat 24 Level mit je einem bis drei Sternen. Das Spiel hat kein Zeitlimit. Auf dem Handy ist das Hochformat vorgesehen. Auf flachen Querformaten stehen die Bedienelemente neben dem Brett.

**Einstieg** · [Spiel öffnen](https://playsaal.com/spiele/riffbande) oder lokal `public/spiele/riffbande.html` direkt im Browser öffnen. Ein Build ist nicht erforderlich.

## Umfang des ersten Commits

| Neue Datei | Inhalt |
| --- | --- |
| `public/spiele/riffbande.html` | Vollständiges Spiel, eingebettetes CSS, SVG-Grafiken, Web Audio, Spiellogik und Oberfläche |
| `tests/riffbande-sim.test.mjs` | Regeltests und reproduzierbare Drei-Sterne-Lösungen |
| `tests/riffbande-browser.test.mjs` | Bedienung, Anzeige, Speicher und kompletter Durchlauf in Chromium |
| `docs/RIFFBANDE.md` | Diese Übergabe |

Alle vier Dateien sind neu. Bestehende Dateien, insbesondere Portal, Worker, andere Spiele und Tests, blieben unverändert. Es gibt keine externen Assets, Bibliotheken, API-Aufrufe oder Änderungen an der Infrastruktur. Die vorhandene statische Auslieferung von PlaySaal übernimmt die HTML-Datei.

## So spielt man

1. Oben stehen Level, Restziele und verbleibende Züge. Das erste Level verlangt sechs Krabben und sechs Seesterne innerhalb von acht Zügen.
2. Mindestens drei Tiere derselben Art durch Ziehen verbinden. Alle acht Nachbarfelder sind erlaubt. Ein Schritt zurück macht die letzte Auswahl rückgängig. Loslassen löst eine gültige Kette aus. Ein abgebrochener oder zu kurzer Zug kostet nichts.
3. Für einen Ring mindestens vier verschiedene Felder verbinden und zum ersten Feld zurückkehren. Ein Ring entfernt alle Tiere dieser Art auf dem Brett. Ein erneuter Besuch eines anderen Feldes ist unzulässig.
4. Ab Level 9 gibt es in ausgewählten Leveln Blasen. Jede Blase bleibt an ihrer Position, bis das Tier dort durch Kette oder Ring entfernt wird. Tiere darüber rutschen nach. Neue Tiere kommen von oben.
5. Sind alle Zähler und Blasen bei null, ist das Level gewonnen. Auch der letzte Zug kann gewinnen. Ein Rest von mindestens 30 Prozent des ursprünglichen Zugbudgets, aufgerundet, bringt drei Sterne. Ein übriger Zug reicht für zwei Sterne. Sonst gibt es einen Stern. Gewertet wird die beste Leistung je Level.

Die Glühbirne markiert kostenlos einen möglichen Weg mit Zahlen. Bei einem Ring nach der letzten Zahl zur 1 zurückziehen. Hinweise können wiederholt werden. Die Auswahl ist lokal optimiert und garantiert nach frei gewählten Zügen keinen Sieg. Von jedem frischen Levelstart aus ergibt die getestete Folge der Tipps drei Sterne.

Mit Tab das Feld fokussieren. Pfeiltasten bewegen die Markierung, die Leertaste wählt ein Feld, die Rücktaste entfernt den letzten Schritt, Eingabe sammelt und Esc verwirft die Auswahl. Das Menü enthält den Neustart. Die Levelanzeige öffnet die Auswahl freigespielter Riffe.

## Technische Orientierung

- Im ersten Skript `#engine` steht `Reef`. Es ist frei von Browserzugriffen. Der Simulationstest liest diesen Block direkt ein. Beim Umbenennen des Blocks den Test anpassen.
- `levels` definiert pro Zeile Zugbudget, Artenzahl, Zielmengen nach Art und Anzahl der Blasen. Arten 0 bis 4 stehen für Krabbe, Seestern, Krake, Kugelfisch und Schildkröte. Die 5 dient nur der Blasenanzeige. Das 6 × 6 große Brett ist zeilenweise von 0 bis 35 indiziert. Levelnummern beginnen bei 1.
- `newGame` nutzt einen festen Startwert je Level mit `offsets`. Level 1 hat ein von Hand gesetztes Startbrett. `valid` prüft Ketten. `play` verändert den Zustand nur bei gültigen Zügen, rechnet Ziele ab und liefert entfernte Felder und Fallhöhen für die Animation. `ensureMove` erzeugt bei einem blockierten Feld eine zusammenhängende Dreiergruppe.
- `hint` sucht begrenzt tief ab jedem Startfeld. Blasen und offene Ziele erhöhen den Wert eines Wegs. `state` entscheidet über Sieg oder Niederlage, `stars` bewertet die Restzüge.
- Das zweite Skript erzeugt die Figuren, die Wortmarke und das Riff aus SVG-Formen. `sample` ergänzt Zwischenpunkte bei schnellen Wischgesten. `add` und `collect` bedienen Touch, Maus und Tastatur. Während der Animation verhindert `busy` weitere Züge. Reduzierte Bewegung wird berücksichtigt.
- Web Audio wird erst nach einer Bedienaktion gestartet. Fehlt die Audio-API, bleibt das Spiel stumm spielbar.

## Lokaler Spielstand

Das Spiel schreibt ausschließlich den Schlüssel `riffbande.v1` in den lokalen Browserspeicher. Beispiel nach der ersten Dreierkette mit deaktiviertem Ton.

```json
{
  "level": 1,
  "history": [[0, 7, 14]],
  "records": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  "sound": false
}
```

`history` enthält nur gültige abgeschlossene Züge des aktuellen Versuchs. Beim Laden rekonstruiert `load` den Stand über `newGame` und `play`. Ein Sieg schaltet das nächste Level frei. Ein Neustart behält die Sterne. Bei gesperrtem Speicher bleibt der Fortschritt nur für die Sitzung erhalten. Es gibt keine Cloud-Synchronisierung.

**Bei Änderungen an Leveln, Zufallsfolge oder Regeln** die Kompatibilität der Zugfolgen beachten. Bei geänderter Levelzahl bisherige Sterne explizit übernehmen und ergänzen. Andernfalls verwirft die aktuelle Längenprüfung das alte Array. Bei inkompatiblen Änderungen eine Migration oder eine neue Speicherversion vorsehen.

## Tests aus dem Projektstamm

```sh
node --test tests/riffbande-sim.test.mjs
node --test --test-concurrency=1 tests/riffbande-browser.test.mjs
```

Für den zweiten Befehl müssen Playwright und Chromium installiert sein. Playwright wird lokal oder global aufgelöst. Mit `CHROMIUM_PATH` lässt sich ein vorhandener Chromium-Browser auswählen. Der Test liefert die lokale HTML-Datei unter einer abgefangenen Testadresse aus. Er braucht weder Wrangler noch einen laufenden Server.

Der Simulationstest prüft alle 24 Lösungen einschließlich Wiederholung, ungültige Wege, Ringe, Blasen, Restzüge und abweichende Züge. Der Browsertest deckt neun Bildschirmgrößen von 320 × 568 bis 1920 × 1080 ab, simuliert Touch einschließlich Abbruch, prüft Tonumschaltung, Speicher und Tastatur und zieht alle 24 Lösungen über die sichtbaren Tipps mit der Maus. Die automatisierten Tests decken keine echten iOS-Geräte oder die produktive Cloudflare-Auslieferung ab.

## Offene Integration ins Portal

Das Spiel ist direkt über die Spieladresse erreichbar, sobald der Cloudflare-Build veröffentlicht wurde. Im Katalog fehlt die Kachel, weil die bisherigen Projektdateien unverändert bleiben sollten. Diese Schritte erst bei einem separaten Auftrag zur Portal-Integration umsetzen.

1. Den aktuellen Katalog und die Startseite prüfen. Eine Kachel für `/spiele/riffbande` mit eigener Vorschaugrafik ergänzen. Kurztextvorschlag – „Verbinde Meerestiere, schließe Ringe und knacke die Blasen in 24 Riffen.“
2. Die bestehende Behandlung von `playsaal.zuletzt`, Sitemap, Vorschaubild und Suchfiltern mit einem aktuellen Spiel abgleichen.
3. Für den Spielstand-Umzug das Präfix `riffbande` in der Liste `SPIELE` in `public/assets/umzug.js` berücksichtigen. Für Konto-Synchronisierung die aktuelle Anleitung in `docs/KONTEN.md` prüfen.
4. Den Weg von der Kachel zum Spiel, den Rückweg und einen echten Touch-Durchlauf in Safari testen.

Tagesaufgaben, Ranglisten, Eisfelder, Bomben und Spezialtiere sind mögliche Erweiterungen und gehören nicht zu dieser Version.

