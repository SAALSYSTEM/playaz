# Tiefflug – Operation Ikarus

[Spiel öffnen](https://playsaal.com/spiele/tiefflug) · [Social Preview](https://playsaal.com/bilder/tiefflug-og.jpg)

Eine Mission dauert 80 Sekunden zuzüglich der Schlusssequenz. Der Jet fliegt automatisch vorwärts. Mit Finger oder gedrückter Maustaste ziehst du ihn in beide Achsen. Pfeiltasten und WASD funktionieren ebenfalls. P oder Escape pausiert, M schaltet den Ton um. Beim Verlassen des Tabs pausiert der Flug.

## Ziel und Wertung

* 12 der 24 Ringe laden das Tor für die Fähre. Eine grüne Raute zeigt an, dass die aktuelle Flugbahn durch den nächsten Ring führt. Ein Ring zählt, sobald die Mitte des Jets die Ringebene innerhalb der Öffnung passiert. Die Tragflächen zählen für die Kollision nicht.
* Ein Treffer gibt 100 Punkte, im inneren Bereich 150. Je drei Treffer erhöht sich der Faktor für die nächsten Ringe bis auf ×5. Ein verfehlter Ring oder ein Minentreffer beendet die Serie.
* Ein knapper Vorbeiflug an einer Mine bringt 50 Punkte. Der dritte Minentreffer beendet den Flug. Für die Rettung gibt es 500 Punkte plus 150 je verbliebenem Schutzschild.
* In den letzten Sekunden übernimmt der Autopilot den geraden Anflug. Bei zu wenig Energie bleibt das Tor geschlossen. Der Flugbericht unterscheidet Rettung, fehlende Energie und Absturz.

## Dateien

Die Seite liegt in `public/spiele/tiefflug.html`, die Module und Medien in `public/spiele/tiefflug/`.

| Datei | Aufgabe |
| --- | --- |
| `mission.js` | Flugphysik, Ringe und Minen, zeitgenaue Kollisionen und Wertung. Simulationsschritte bis 10 ms. |
| `spiel.js` | Eingabe, HUD, Pausen, Ergebnis, Bestwert und Teilen. |
| `welt.js` | Kamera, Projektion, Effekte, Fähre und Tor. Reduzierte Bewegung wird berücksichtigt. |
| `modelle.js` | Dreiecksnetze für Jet, Fähre und Minen. Three.js r128 aus dem vorhandenen PlaySaal-Bestand für Geometrie, Normalen und Transformationen. Eigener Software-Rasterizer mit Tiefenpuffer auf einem Canvas. |
| `meer.js` | Perspektivische Wasserfläche und prozedurales Höhenfeld für die Felsen. Zwei reduzierte Auflösungsstufen bei hohen Bildzeiten. |
| `klang.js`, `ikarus.mp3` | Stereomusik, Triebwerk, Warnungen und Effekte. Audio startet erst mit einer Benutzeraktion. Der Titel ist mit `python3 tools/tiefflug-musik.py` aus dem Projektstamm reproduzierbar. Dafür werden NumPy, SciPy und ffmpeg mit libmp3lame benötigt. |
| `intro.webp`, `ikarus.webp` | Titelmotiv und Himmelspanorama, für dieses Spiel mit ChatGPT erstellt. |
| `spiel.css`, `*.woff` | Hoch- und Querformat. Lokale Schriften Manrope, Barlow Condensed und DM Mono mit den zugehörigen OFL-Lizenzen. |

## Einbindung

* Die Kachel in `public/index.html` steht unter Neu in Action und Geschicklichkeit. `tools/seo-daten.mjs` führt den Text und den Eintrag in der Gesamtübersicht. `node tools/seo.mjs` erzeugt Empfehlungen, strukturierte Daten, Übersichten, Sitemap und den Text für KI-Assistenten.
* WhatsApp, Open Graph und X verwenden die feste Spieladresse und `public/bilder/tiefflug-og.jpg` mit 1200 × 630 Pixeln. Das Ergebnis wird als Begleittext geteilt. Es werden keine Spielstände in der URL übertragen. Die Kachel hat eigene WebP-Fassungen mit 720 und 480 Pixeln.
* Der Bestwert liegt unter `tiefflug.v1` im lokalen Speicher, die Tonwahl unter `tiefflug.ton`. `playsaal.zuletzt` und der Spielstand-Umzug sind eingebunden. Die Mission funktioniert unabhängig von einem Konto. Es gibt keine Online-Rangliste und keine neue API.

## Prüfen

```sh
node --test tests/tiefflug-sim.test.mjs tests/seo.test.mjs tests/regeln.test.mjs
node tools/domain.mjs
```

Der Simulationstest fährt die Strecke bei 10, 24, 30, 60 und 120 Bildern pro Sekunde mit Zielpunkten und Tastensteuerung ab. Er prüft die freie Ringfläche, 11 und 12 Treffer, Schildverlust und die Social-Metadaten samt JPEG-Maßen. Im Browser zusätzlich Ton, Pause, Ziehen, Hoch- und Querformat, Neustart sowie das Teilen auf dem Zielgerät prüfen.
