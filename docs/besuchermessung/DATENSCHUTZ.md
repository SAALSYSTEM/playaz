# Datenschutz: Risiken, offene Fragen, Alternative

Arbeitsunterlage zur unabhängigen Prüfung, **keine Rechtsberatung**. Bis zur Klärung bleibt die Messung aus.

## Kernfrage

Der täglich neue Zufallswert begrenzt die Wiedererkennung. Er beantwortet aber nicht, ob die Messung ohne Einwilligung zulässig ist. Zu prüfen sind zwei getrennte Punkte:

1. **§ 25 TDDDG:** Greift die Seite auf Informationen im Endgerät zu? Das Skript liest die Herkunftsseite und prüft den lokalen Ausschlussvermerk, danach sendet es aktiv ein Signal. IP-Adresse und Browserkennung kommen technisch bedingt mit.
2. **DSGVO:** Der Prüfwert ist bis zur Löschung ein personenbezogenes Datum. Trägt Art. 6 Abs. 1 lit. f, auch wenn Kinder betroffen sind?

Quellen: [DSK-Orientierungshilfe Digitale Dienste](https://www.datenschutz-berlin.de/fileadmin/user_upload/pdf/publikationen/DSK/orientierungshilfen/2024_DSK-OH_Digitale-Dienste.pdf), [Einordnung zur EDSA-Leitlinie 2/2023](https://www.activemind.legal/guides/edsa-reichweitenmessung/).

## Risiken

| Nr. | Risiko | Einschätzung | Maßnahme im Entwurf | Rest |
| --- | --- | --- | --- | --- |
| 1 | Einwilligung nach § 25 TDDDG nötig | hoch, ungeklärt | keine Kennung im Browser, nur grobe Herkunftsgruppe | Das aktive Signal bleibt. Vor dem Start klären. |
| 2 | Kinder als Betroffene | hoch | keine Profile, keine Verknüpfung mit Spielstand oder Konto, keine Einwilligungsabfrage an Kinder | Auch Kinderspiele bilden einen Prüfwert. Wenn das nicht trägt: Kinderseiten ausnehmen oder Variante B. |
| 3 | Berechtigtes Interesse reicht nicht | mittel | kurze Dauer, nur Summen, Widerspruch je Gerät | Abwägung muss schriftlich vorliegen. |
| 4 | Prüfwert ist am selben Tag rückrechenbar | mittel | Wer Datenbankzugriff, Zufallswert und eine IP samt Browserkennung hat, kann sie zuordnen. Zugriff nur für den Betreiber, Löschung nach Mitternacht. | bis zu gut 24 Stunden |
| 5 | Löschung fällt aus | niedrig | stündliche Aufgabe und zusätzlich beim ersten Signal des neuen Tages | Kontrollabfrage nach dem Start, danach gelegentlich |
| 6 | Kleine Zahlen lassen auf Einzelne schließen | mittel, solange wenige kommen | keine Kreuztabelle Herkunft × Spiel, nur Admin sieht Zahlen | Ein einzelner Besucher am Tag bleibt als „1“ sichtbar. |
| 7 | Ausschlussvermerk wird bei allen gelesen | niedrig | gespeichert nur auf ausdrücklichen Wunsch, dient zugleich dem Widerspruch | Einordnung als erforderlich bestätigen lassen |
| 8 | Protokolle bei Supabase | offen | Supabase erhält bei jedem Aufruf die IP-Adresse, wie schon heute. Rechenzentrum Irland, Auftragsverarbeitung laut Datenschutztext vorhanden. | Aufbewahrung der API-Protokolle prüfen |
| 9 | Datenschutztext widerspricht der Messung | sicher, wenn vergessen | Entwurf liegt bei. Heute steht dort: „Wiederkehrende oder eindeutige Besucher erfassen wir nicht.“ | Text vor dem Einschalten ersetzen |

## Fragen an die Prüfung

1. Ist das Signal mit Herkunftsgruppe ohne Einwilligung zulässig?
2. Ändert sich das auf Seiten, die sich an Kinder richten?
3. Reicht Art. 6 Abs. 1 lit. f mit Abwägung und Widerspruch je Gerät?
4. Dürfen Ausschlussvermerk und seine Abfrage als unbedingt erforderlich gelten?
5. Muss die bestehende Spielstatistik neu bewertet werden? Sie sendet ebenfalls aktiv Signale und bildet für den Missbrauchsschutz einen IP-Prüfwert mit festem Geheimwert, der bis zu zwei Tage bleibt.
6. Ist eine Datenschutz-Folgenabschätzung nötig oder genügt eine dokumentierte Vorprüfung?

## Variante B: ohne individuellen Prüfwert

Gezählt würden nur Ereignisse. `besuch_salz`, `besuch_heute` und `besuch_heute_spiel` entfallen, ebenso alle Besucherspalten.

| Frage | Variante A (gebaut) | Variante B |
| --- | --- | --- |
| Seitenaufrufe, Starts, 10/60 Sekunden je Aufruf | ja | ja |
| Abbruchquote | ja | ja, gleich |
| Eindeutige Tagesbesucher | ja, mit Unschärfe | nein |
| Conversion | aktive Besucher ÷ Besucher | je Spielseite: Aufrufe ab 10 Sekunden ÷ Aufrufe |
| Conversion nach Herkunft | ja | nur, wenn der Besucher direkt auf der Spielseite einsteigt |
| Vielspieler | verzerren wenig | zählen mehrfach |
| Personenbezug in eigenen Tabellen | bis Mitternacht | nur beim Missbrauchsschutz |
| § 25 TDDDG | offen | ebenfalls zu prüfen, weil auch hier ein Signal gesendet wird |

Umbau: In `besuch_melden` den Teil mit Prüfwerten entfernen, Einstiege von außen je Herkunft und Spiel zählen, im Admin die Besucherkacheln ausblenden. Aufrufe, Starts und Läufe werden schon heute so gezählt und blieben vergleichbar.

**Zwischenlösung:** Variante A für Erwachsenen- und Portalseiten, Variante B für `/kinderspiele` und alle Spiele der Kategorie Kinder. Die Startseite besuchen allerdings auch Kinder.

**Empfehlung:** Hält die Prüfung Variante A nicht für tragfähig, Variante B nehmen statt eines Einwilligungsbanners. Ein Banner passt nicht zu Kinderspielen, und wenige Zustimmungen machen die Zahlen unbrauchbar.
