# Spieltests in /admin

Der Reiter Spieltests ist Teil der bestehenden Adminoberfläche. Nach der Prüfung ist_admin lädt er bei Auswahl die beiden vorhandenen, öffentlich erreichbaren Summen unter /api/kopfgleich/stats und /api/kritzel/stats. Das betrifft ausschließlich die Anzeige. Kein neuer Zugriff auf Konten, Listen oder Bilder. Die beiden Schnittstellen bleiben öffentlich. Keine Supabase- oder Worker-Migration.

Die Zeitfilter der allgemeinen Auswertung ändern diese beiden Gesamtwerte nicht. Beim Verlassen des Reiters stoppt die Aktualisierung. Bei sichtbarem Reiter werden die Daten jede Minute sowie manuell neu geladen. Fehler werden pro Spiel angezeigt. Fehlende Daten sind keine Nullwerte.

Gemessen werden für KOPFGLEICH die freiwillig bestätigten externen Erstbesuche (newcomers) und für Blind gekritzelt aktive Seitenaufrufe (views). Fortschritt und zeitanteiliges Ziel verwenden die echten Start- und Endzeiten aus den Antworten. Der Tagesbedarf entspricht der aufgerundeten Restmenge geteilt durch verbleibende 24-Stunden-Tage inklusive Tagesbruchteilen. Abschlussquote ist done geteilt durch starts und bleibt ohne Runden leer. Ab dem zweiten Tag vergleicht der Status den Stand mit dem linearen Soll. Es gibt keine Hochrechnung auf eindeutige Nutzer.

Nur in der Darstellung für die ursprünglichen Startzeitpunkte werden die bekannten technischen Testläufe vom 20.12.2026 abgezogen. Über „Technische Proberunden einbeziehen“ sind die Rohwerte sichtbar. Beide Hauptkennzahlen bleiben unverändert.

Beim späteren Abbau eines Spiels in public/assets/admin.js den betreffenden Eintrag aus tests entfernen, das zugehörige Kartenelement in public/admin.html und die Erläuterung sowie den UI-Test anpassen. Das andere Spiel und die allgemeine Adminauswertung erhalten.

Lokaler Test mit Playwright und Chromium über node --test tests/admin-spieltests.test.mjs. CHROMIUM kann das Browser-Binary vorgeben. Die Anmeldung und Antworten werden lokal simuliert. Der Test spricht keine echten Administratorkonten an.
