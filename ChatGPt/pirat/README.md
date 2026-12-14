# Kaperkurs · Piratenduell

![Startbildschirm von Kaperkurs](vorschau.webp)

Einzelspieler für PlaySaal. Versenke Rotbart, die Geisterbraut und den Boss Goldkrone. Nach jedem dritten Duell kehrt die Flotte stärker zurück. Wie lange hält dein Schiff durch?

## Start

Öffne `index.html` aus diesem Ordner in einem aktuellen Browser. Alternativ im Ordner `python3 -m http.server 8080` starten und [localhost](http://localhost:8080/) öffnen. Alle Spielressourcen liegen hier. Das Spiel benötigt weder Build noch Konto oder externe Bibliotheken.

Dieser Ordner liegt außerhalb von `public/`. Die Integration in die PlaySaal-Startseite und eine serverseitige Rangliste sind offen. Rekord und Tonwahl speichert der Browser nach Möglichkeit lokal unter `kaperkurs.v1.best` und `kaperkurs.v1.sound`. Eine laufende Fahrt endet beim Neuladen.

## Spielen

| Aktion | Handy oder Maus | Tastatur |
| --- | --- | --- |
| Zielen und feuern | Feuer oder Spielfläche halten, bei Gold loslassen | Leertaste halten und loslassen |
| Abwehren | Schild kurz vor dem Einschlag drücken | F |
| Pause | Pausensymbol | Esc oder P |

- Die goldene Flugbahn berücksichtigt die Bewegung des Gegners. Treffer nahe der Mitte des Rumpfs bringen mehr Punkte. Jeder dritte Treffer in Folge verursacht zusätzlichen Schaden. Ein Fehlschuss beendet die Serie.
- Ein Block innerhalb der letzten 225 Millisekunden vor dem Einschlag löst einen Konter aus. Ein rechtzeitig gesetzter Schild kann beide Geschosse des Bosses abfangen.
- Ein Sieg gibt bis zu 10 Leben zurück. Wähle anschließend eine von drei Verbesserungen. Sie gelten für die laufende Fahrt. Ab 35 Prozent Lebensverlust steht die Werft zur Wahl.
- Versenkte Schiffe geben 250 Bonuspunkte, der Boss 600. Der Beutezug erhöht die Punktzahl künftiger Aktionen.

## Technik und Tests

`engine.js` enthält die Simulation, `szene.js` zeichnet die Szene und `spiel.js` verbindet Eingaben, Ton, Menüs und Spielzustand. Die Bucht und das Sprite-Sheet sind eigens erzeugte Spielgrafiken, das Logo ist eine lokale Vektorgrafik. Die Klänge entstehen per Web Audio.

Im Spielordner mit Node.js 22 oder neuer ausführen

```sh
node --test engine.test.cjs
```

Der optionale Browsertest benötigt Playwright mit Chromium und simuliert Eingaben über Touch und Tastatur. Falls bereits ein anderer Chromium installiert ist, kann die Umgebungsvariable `CHROMIUM` auf dessen ausführbare Datei zeigen.

```sh
node --test browser.test.cjs
```

## Prüfauftrag für Claude

Prüfe Kaperkurs in `ChatGPt/pirat/` unabhängig als Spieleentwickler und QA-Tester. Lass die Dateien unverändert. Starte die Tests, spiele selbst bis zum ersten Boss und prüfe eine Niederlage mit Neustart. Teste Hochformat, kleines Querformat und Desktop. Trenne eigene Beobachtungen, Testergebnisse und Vermutungen.

Bewerte Einstieg, Spielgefühl, Steuerung, Fairness, Wiederspielwert, Grafik, Ton, Performance und Codequalität jeweils von 1 bis 10. Was motiviert nach drei Duellen zu einer weiteren Runde? Kann eine einzige Strategie das Spiel dauerhaft dominieren? Nenne reproduzierbare Fehler mit Schweregrad und Fundstelle. Priorisiere die fünf wirksamsten Änderungen nach Nutzen und Aufwand. Vergleiche mit der Struktur bestehender PlaySaal-Spiele und benenne die offenen Schritte für eine Veröffentlichung. Schließe mit einem begründeten Gesamturteil. Keine Änderungen, Commits oder Deployments.
