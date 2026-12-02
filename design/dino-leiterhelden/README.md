# Dino-Leiterhelden – Grafikpaket

Die PNGs haben einen echten Alphakanal. Die JPGs sind deckende Hintergrundbilder.
Alle Maße entsprechen dem Grafikbriefing; die Quelldateien sind für die spätere
WebP-Konvertierung gedacht. Es wurden keine Spielassets unter `public/` geändert.

## Sprites

- `dino-held.png`: 8 Spalten × 2 Reihen, 256 × 256 je Feld. Oben: Stehen 0–1,
  Laufen 2–7. Unten: Klettern 0–3, Jubeln 4–5, benommen 6, Tragen 7.
- `freund-tuerkis.png`, `freund-rosa.png`, `freund-gelb.png`: 4 × 2,
  256 × 256 je Feld. Oben: Rufen 0–1, Laufen 2–3. Unten: Klettern 0–1,
  Jubeln 2–3.
- `schlafmonster.png`: 4 × 1, 384 × 256 je Feld: schlafen A/B,
  wach, Frucht essen. Das Monster blickt wie bestellt nach links.
- `hebel.png`: 2 × 1, 128 × 128: aus, an.
- `tuer.png`: 2 × 1, 160 × 224: geschlossen, offen.
- `effekte.png`: 4 × 1, 128 × 128: Staub, Sterne, Herz, Glitzer.
- `icons.png`: 8 × 1, 128 × 128: Pause, Neustart, Ton an, Ton aus,
  Uhr, Teilen, Weiter, Levelraster.

Bei allen Dino-Feldern liegt der tiefste sichtbare Pixel auf derselben Linie,
16 Pixel über dem unteren Zellrand (Alpha-Schwelle 64). Die Figuren stehen
horizontal mittig; rechts gerichtete Ansichten werden im Spiel gespiegelt.

`plattform.png` und `gelaender.png` sind horizontal, `leiter.png` vertikal
kachelbar. Ihre jeweils gegenüberliegenden äußeren Pixelreihen stimmen überein.
`plattform-ende.png` ist das linke Ende; das rechte wird im Spiel gespiegelt.

Die drei Hintergründe zeigen dieselbe Szene bei Tag, am Nachmittag und am
Abend. Die gezeichneten Animationsposen sind für die technische Umsetzung
vorbereitet; Bewegungen und Größen im fertigen Spiel auf dem Telefon prüfen.

## Level 31–60

- `rutsche.png`: 1 Bild, 360 × 293, oben links Einstieg, unten rechts Ausstieg; im Spiel für Rutschen
  nach links gespiegelt.
- `bruecke.png`: 1 Bild, 384 × 115, Baumstamm mit Seilen und Moos; wird 170 Einheiten breit gezeichnet.
- `wechselmonster.png`: 4 × 1, 384 × 256 je Feld, orange, Blick nach links: schlafen A/B, blinzelt
  (Warnung), wach. Gleiche Fußlinie wie `schlafmonster.png`.

Die Dateien sind aus den ChatGPT-Originalen zugeschnitten und bereinigt (Rauschpixel entfernt, auf die
Zielgrößen skaliert). Ein zweiter, flacherer Brückenentwurf wurde nicht verwendet.

## Level 61–90

- `heissluftballon.png`: 2 × 1, 320 × 448 je Feld: wartet (Brenner aus), steigt (Flamme). Korbboden 16 px über
  dem Zellrand, Korbrand bei y = 336 (das Spiel zeichnet den Korbrand vor dem Dino noch einmal).
- `langhals.png`: 3 × 1, 512 × 512 je Feld, Blick nach links: hungrig, frisst, freut sich. Am Schwanz rechtsbündig,
  Füße 16 px über dem Zellrand.
- `langhals-bruecke.png`: 1504 × 339, gleicher Maßstab wie `langhals.png` (Feld-x + 1000 = Brücken-x). Das Spiel
  zerlegt es in Kopf, Halsstück (passend zur Lücke gekürzt, geneigt) und Körper; Maße stehen in `NB` in `game.js`.
- `blatt.png`: 128 × 128.

Zugeschnitten und bereinigt aus den ChatGPT-Originalen (Rauschpixel entfernt, Randsaum eingefärbt, skaliert).

## Level 91–150

- `baumhoehle.png`: 3 × 1, 384 × 384 je Feld: Ring blau, rot, gelb. Boden 16 px über dem Zellrand.
- `felsbrocken.png`: 256 × 256, wird im Spiel beim Rollen gedreht.
- `druckplatte.png`: 2 × 1, 192 × 96: oben, gedrückt (Blatt leuchtet).
- `rankentor.png`: 2 × 1, 256 × 384: zu, offen. Das offene Feld ist aus den beiden einzelnen Pfosten des ChatGPT-Bilds
  zusammengesetzt, an die Stelle der Pfosten im geschlossenen Tor.
- `laterne.png`: 2 × 1, 192 × 256: dunkel, leuchtet. Pfahl 16 px über dem Zellrand.
- `hintergrund-4.jpg`: Nacht-Version der Szene, 1080 × 1920 (aus 941 × 1672 hochskaliert).

## Level 151–180 (Winter)

- `hintergrund-5.jpg`: verschneite Version der Szene, 1080 × 1920 (aus 941 × 1672 hochskaliert).
- `eisplatte.png`: 948 × 96, kachelbar (das ChatGPT-Bild einmal gespiegelt angehängt), Holz so dick wie `plattform.png`.
- `schneehaufen.png`: 256 × 192, Unterkante 16 px über dem Rand.
- `aufzug.png`: 320 × 384, Korbboden 16 px über dem Rand; Korbrand ab y = 290 (wird vor dem Dino noch einmal gezeichnet).
- `geschenk.png`: 128 × 128.

## Level 181–210 (Lagune)

- `hintergrund-6.jpg`: Lagunen-Szene, 1080 × 1920.
- `springpilz.png`: 2 × 1, 512 × 256: normal, gestaucht (beim Absprung). Fuß bei y = 240.
- `seerose.png`: 2 × 1, 512 × 128: schwimmt, sinkt (ab der Hälfte der Stehzeit). Unterkante bei y = 124.
- `muschel.png`: 128 × 128, ersetzt in Lagunen-Leveln das Geschenk.
- Das Wasser im Teich zeichnet das Spiel selbst.
