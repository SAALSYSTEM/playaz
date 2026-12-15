# Glibber – Bildprompts für ChatGPT

Ein Prompt für alle 10 Bilder. ChatGPT legt sie direkt im Repo auf dem Branch `glibber` unter `design/glibber/gl-<name>.png` ab.
Danach:

```sh
python3 tools/glibber-assets.py     # wandelt in WebP um und trägt die Bilder ins Spiel ein
node tools/glibber-cover.mjs        # Kachel + Teilen-Vorschau aus der Spielszene (Titel „Glibber“ in Fredoka)
```

Fehlt ein Bild, zeichnet das Spiel seinen eigenen Platzhalter. Der Glibber wird im Spiel in 8 Farben umgefärbt (Farbton-Drehung), Blumen in 5 und Kristalle in 3 Farben – deshalb gibt es jedes dieser Motive nur einmal.

| Nr. | Datei | Format | Im Spiel |
|---|---|---|---|
| 1 | gl-glibber.png | 1024 × 1024, transparent | Spieler und andere Glibber (umgefärbt) |
| 2 | gl-boden.png | 1024 × 1024, ohne Transparenz, nahtlos | Wiese, als Kachel wiederholt |
| 3 | gl-blume.png | 1024 × 1024, transparent | Stufe 1 |
| 4 | gl-pilz.png | 1024 × 1024, transparent | Stufe 2 |
| 5 | gl-stein.png | 1024 × 1024, transparent | Stufe 3 |
| 6 | gl-busch.png | 1024 × 1024, transparent | Stufe 4 |
| 7 | gl-baum.png | 1024 × 1024, transparent | Stufe 5 |
| 8 | gl-haus.png | 1024 × 1024, transparent | Stufe 6 |
| 9 | gl-wolke.png | 1024 × 1024, transparent | Ziel: die Wolke |
| 10 | gl-kristall.png | 1024 × 1024, transparent | Bonus |

```
Erstelle nacheinander 10 einzelne Bilder für das Kinder-Browserspiel „Glibber – friss dich groß“ und lege sie direkt im GitHub-Repo SAALSYSTEM/playaz auf dem Branch „glibber“ im Ordner design/glibber/ ab (genau die Dateinamen unten, PNG). Mach sonst nichts: keinen Code ändern, keine anderen Dateien anlegen oder löschen, nicht auf main pushen, keinen Pull Request.

Einheitlicher Stil für alle Bilder: knallbunter, fröhlicher Kinderspiel-Look, weiche gemalte 3D-Cartoon-Formen mit sanften Lichtkanten, kräftige klare Farben, dicke weiche Konturen, freundlich und rund, ohne Schrift, ohne Logo, ohne Wasserzeichen. Kamera bei allen Objekten gleich: leicht von schräg oben (Dreiviertelansicht, wie ein Spielfeld von oben schräg betrachtet), Objekt steht mittig auf einer gedachten Grundlinie, ganzes Objekt sichtbar mit etwas Rand. Freigestellte Bilder haben einen echten transparenten Alphakanal, keinen Boden, keinen Schatten, keinen Hintergrund. Alles muss auch winzig (ca. 24 Pixel hoch) noch klar erkennbar sein.

1) design/glibber/gl-glibber.png – 1024 × 1024, transparent: die Hauptfigur Glibber, ein süßer, glänzender Schleim-Klecks in leuchtendem Limettengrün (ca. #7BE04A), geformt wie ein weicher Pudding-Tropfen mit breiter, leicht flacher Unterseite und rundem Kopf. Großer glänzender Lichtreflex oben links, leicht durchscheinend wie Wackelpudding. Zwei große runde Kulleraugen mit Glanzpunkt, rosige Bäckchen, breites fröhliches Grinsen mit offenem Mund. Schaut nach vorn zum Betrachter. Nur diese eine Figur, rein grün (andere Farben erzeugt das Spiel selbst).

2) design/glibber/gl-boden.png – 1024 × 1024, ohne Transparenz: nahtlos kachelbare Graswiese direkt von oben, sattes helles Grün mit vielen kleinen Grashalmbüscheln, ein paar winzigen Kleeblättern und leichten Hell-Dunkel-Flecken. Keine Blumen, keine Steine, keine Wege, keine großen auffälligen Einzelstellen, damit die Wiederholung beim Kacheln nicht auffällt. Alle vier Kanten müssen nahtlos aneinanderpassen.

3) design/glibber/gl-blume.png – 1024 × 1024, transparent: eine einzelne fröhliche Blume mit fünf runden pinken Blütenblättern, dicker gelber Mitte, kurzem grünen Stiel und zwei Blättern. Steht aufrecht.

4) design/glibber/gl-pilz.png – 1024 × 1024, transparent: ein einzelner dicker Fliegenpilz mit rotem, rundem Hut mit weißen Punkten und cremeweißem kurzen Stiel. Kein Gesicht.

5) design/glibber/gl-stein.png – 1024 × 1024, transparent: ein einzelner runder, freundlicher grauer Findling mit etwas Moos oben, glatt und weich geformt. Kein Gesicht.

6) design/glibber/gl-busch.png – 1024 × 1024, transparent: ein einzelner runder, buschiger grüner Strauch aus mehreren weichen Blattkugeln mit ein paar roten Beeren. Etwas breiter als hoch.

7) design/glibber/gl-baum.png – 1024 × 1024, transparent: ein einzelner Laubbaum mit kurzem braunen Stamm und großer, runder, wolkiger grüner Krone, ein paar rote Äpfel darin. Deutlich höher als breit.

8) design/glibber/gl-haus.png – 1024 × 1024, transparent: ein einzelnes kleines buntes Dorfhaus mit weißen Wänden, rotem Ziegeldach, Schornstein, blauer Tür, zwei Fenstern mit Blumenkasten. Steht auf der Grundlinie, kein Garten, kein Weg.

9) design/glibber/gl-wolke.png – 1024 × 1024, transparent: eine einzelne dicke, flauschige weiße Kumuluswolke aus runden Bauschen, unten leicht bläulich schattiert, deutlich breiter als hoch. Kein Gesicht, kein Himmel.

10) design/glibber/gl-kristall.png – 1024 × 1024, transparent: ein einzelner funkelnder Zauberkristall in Lila-Türkis, mehrere Facetten, steht aufrecht, mit kleinen Glitzersternchen direkt am Kristall.

Wenn alle 10 Bilder im Ordner design/glibber/ auf dem Branch glibber liegen, bist du fertig.
```
