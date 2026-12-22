# Besuchermessung

Stand 22.12.2026, Branch `besuchermessung`. **Ausgeschaltet** (`AN = false` in `public/assets/besuche.js`), SQL nicht ausgeführt. Freigabe erst nach der Datenschutzprüfung: [DATENSCHUTZ.md](besuchermessung/DATENSCHUTZ.md).

## Was gemessen wird

| Kennzahl | Regel |
| --- | --- |
| Seitenaufrufe | Seite wurde sichtbar geöffnet. Hintergrundtabs und Vorladen zählen erst beim Anzeigen. |
| Tagesbesucher | Verschiedene Prüfwerte (IP + Browserkennung + Zufallswert des Tages) an einem Kalendertag in Berlin. Browser, keine Personen. |
| Summierte Tagesbesucher | Summe über mehrere Tage. Wer an drei Tagen kommt, zählt dreimal. So im Admin beschriftet. |
| Spielstarts | Erste Eingabe auf einer Spielseite, je Aufruf einmal. Klick auf einen Link zählt nicht. |
| Aktiv ab 10 / 60 Sekunden | Tagesbesucher, die in **einem** Spielaufruf so viel aktive Zeit erreichen. Mehrere kurze Aufrufe werden nicht addiert. |
| Aktive Zeit | Seite sichtbar und Eingabe in den letzten 15 Sekunden. Je Sekundenschritt höchstens 2 Sekunden, damit schlafende Tabs nichts gutschreiben. |
| Conversion | Aktive Tagesbesucher ÷ Tagesbesucher, für 10 und 60 Sekunden. Gesamt, je Herkunft und je Spiel (dort ÷ Besucher dieser Spielseite). |
| Abbruchquote | Spielstarts ohne 10 aktive Sekunden ÷ Spielstarts. Laufende Spiele gelten bis dahin als Abbruch. |
| Herkunft | Gruppe des ersten gezählten Aufrufs am Tag: Google, Bing, andere Suche, KI-Suche, Social Media, Einladung, andere Website, direkt/unbekannt. |

**Nicht vorhanden:** Wiedererkennung über den Tag hinaus, neue/wiederkehrende Besucher, Kreuztabelle Herkunft × Spiel. Die Kreuztabelle fehlt absichtlich: Bei wenigen Besuchern beschriebe jede Zelle fast eine Person, und die Spielzeilen wären mit dem Besucher verknüpft.

**Vergleiche:** Tag, 7 und 30 Tage bis zu einem wählbaren Enddatum (Vorgabe: gestern), jeweils mit dem gleich langen Zeitraum direkt davor. Kein Vergleich für den laufenden Tag oder wenn die Vorperiode den ersten Messtag oder frühere Tage enthält. Prozent erst ab 30 Tagesbesuchern in der Vorperiode. 30 Tage sind kein Kalendermonat.

## Ablauf

1. `tools/seo.mjs` bindet `besuche.js` auf Startseite, Themenseiten, Ratgebern und allen Spielseiten ein. Admin, Konto, Impressum und Datenschutz zählen nicht.
2. Das Skript sendet höchstens vier Signale je Aufruf: `aufruf`, `start`, `a10`, `a60`. Inhalt: Art, Spielkennung, Herkunftsgruppe. Keine Wiederholung bei Netzfehlern (lieber ein fehlender als ein doppelter Wert).
3. `public.besuch_melden` bildet den Prüfwert, zählt und speichert Summen.
4. `private.besuch_aufraeumen` löscht Zufallswert und Prüfwerte früherer Tage: stündlich zur Minute 7 (pg_cron) und zusätzlich beim ersten Signal eines neuen Tages. Summen nach 400 Tagen.
5. `public.admin_besuche` liefert dem Admin-Reiter „Besucher“ nur Summen.

| Tabelle (`private`) | Inhalt | Dauer |
| --- | --- | --- |
| `besuch_salz` | Zufallswert des Tages | bis kurz nach Mitternacht |
| `besuch_heute` | Prüfwert, Herkunftsgruppe, aktiv 10/60 ja/nein | bis kurz nach Mitternacht |
| `besuch_heute_spiel` | eigener Prüfwert je Spiel (mit anderen Zeilen nicht verknüpft), aktiv 10/60 | bis kurz nach Mitternacht |
| `besuch_tag`, `besuch_quelle`, `besuch_spiel` | Summen | 400 Tage |
| `rate_limits` (vorhanden) | Zähler gegen Missbrauch mit Tages-Prüfwert der IP | rund 1 Tag |

Schutz: höchstens 600 Signale in 10 Minuten und 300 neue Besucher am Tag je IP-Adresse. Große gemeinsame Netze (Schule, Mobilfunk) können dadurch gedeckelt werden.

**Eigene Zugriffe:** Admin → Besucher → „Dieses Gerät nicht mitzählen“, je Browser einmal. Außerdem zählen nicht: andere Adressen als playsaal.com (Vorschau, lokal), `?playsaal-test`, automatische Browser, bekannte Bots, „Do Not Track“, „Global Privacy Control“. Der Ausschluss gilt nur für diese Messung.

## Was unverändert bleibt

- `statistik_melden`, `admin_statistik`, `stat_daily`, `stat_seen` und die Hot-Berechnung. Ein Test vergleicht alle vorhandenen Datenbankfunktionen vor und nach der Migration.
- `src/*` und damit KOPFGLEICH (Ziel 1.000, Auswertung 19.01.2027), Blind gekritzelt (Ziel 5.000, bis 18.02.2027) und Blitzduell.
- Spielregeln und Spielstände aller Spiele.

Riffbande kommt als weiteres Spiel in Spielstatistik, Favoriten und Konto-Spielstände (`20261222080000_riffbande.sql`). Die Zählregeln bleiben gleich, die Gesamtsummen enthalten ab dann auch Riffbande. Das Spiel bekommt dasselbe seitliche PlaySaal-Menü wie die anderen. Vergangene Tage werden nicht nachgetragen.

## Verbrauch und Kosten

Annahme je Tagesbesucher: 4 Seitenaufrufe, 2 Starts, 2-mal 10 Sekunden, 1-mal 60 Sekunden = 9 Signale. Größen sind geschätzt, nicht im Betrieb gemessen.

| Summierte Tagesbesucher im Monat | Supabase-Aufrufe | Datenverkehr bei 1 KB je Antwort | Zusätzliche Worker-Aufrufe bei Cloudflare | Zusatzkosten |
| --- | --- | --- | --- | --- |
| 1.000 | 9.000 | 9 MB | 0 | 0 € |
| 10.000 | 90.000 | 90 MB | 0 | 0 € |
| 100.000 | 900.000 | 900 MB | 0 | 0 € |

- **Cloudflare:** Neu sind nur statische Dateien (`besuche.js`, auf einzelnen Seiten auch die Konfiguration). Statische Dateien sind [kostenlos und unbegrenzt](https://developers.cloudflare.com/workers/platform/pricing/). Die Meldungen gehen direkt an Supabase. Das kostenlose Kontingent von 100.000 Worker-Aufrufen am Tag verbrauchen weiterhin nur die Freundespiele und einzelne Vorschauseiten; danach beginnt der Tarif bei 5 US-Dollar im Monat.
- **Supabase:** [Kostenlos](https://supabase.com/pricing) sind 500 MB Datenbank (am 21.12.2026 belegt: 14 MB), 5 GB Datenverkehr und unbegrenzte API-Aufrufe. 400 Tage Summen sind höchstens rund 28.000 Zeilen, geschätzt 5 MB. Pro kostet ab 25 US-Dollar im Monat und wird durch die Messung nicht nötig.
- **Rechenlast:** nicht unter hoher Last getestet. Vor sechsstelligen Besucherzahlen im Supabase-Dashboard prüfen.

## Einschalten, in dieser Reihenfolge

1. Datenschutzprüfung abschließen, Text aus `docs/besuchermessung/datenschutz-entwurf.html` nach `public/datenschutz.html` übernehmen.
2. In Supabase `20261222080000_riffbande.sql`, dann `20261222081000_besuchermessung.sql` ausführen. Unter Integrations → Cron muss `playsaal-besuch-aufraeumen` stehen.
3. Branch auf main bringen (Messung weiter aus), eigene Geräte im Admin ausschließen.
4. `AN = true` setzen und auf main bringen.
5. Am Folgetag prüfen: `select (select count(*) from private.besuch_heute where day < (now() at time zone 'Europe/Berlin')::date) + (select count(*) from private.besuch_salz where day < (now() at time zone 'Europe/Berlin')::date);` muss 0 ergeben.

Der erste Tag ist unvollständig. Der erste 7-Tage-Vergleich ist nach 14 weiteren vollständigen Tagen möglich.

**Ausschalten:** `AN = false`. **Entfernen:** `select cron.unschedule('playsaal-besuch-aufraeumen');`, danach die Tabellen `private.besuch_*` und die drei Funktionen löschen.

## Tests

```
node --test tests/seo.test.mjs
PGLITE_PATH=… node --test tests/besuche-db.test.mjs
node --test --test-concurrency=1 tests/besuche-browser.test.mjs
node --test --test-concurrency=1 tests/riffbande-browser.test.mjs
```

Nicht getestet: echte Supabase-Umgebung (pg_cron, tatsächliche Kopfzeilen), echte Handys, Last. In `tests/db.test.mjs` scheitern 7 Prüfungen, dieselben 7 auch auf main (veraltete Erwartungen).
