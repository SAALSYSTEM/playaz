# Schneeballschlacht – Bildprompt für ChatGPT

Ein Prompt für alle 12 Bilder. ChatGPT legt sie direkt im Repo auf dem Branch `schneeballschlacht` unter `design/schneeballschlacht/` ab.

**Spielidee:** Handy gegen Handy, jeder hinter seiner Schneemauer, Blick aus den eigenen Augen. Finger halten = ducken und Schneebälle formen, loslassen = aufstehen, wischen = werfen (im Bogen mit Drall, hoch als Lupfer über die Mauer). Ein Treffer klatscht auf den Bildschirm und muss weggewischt werden. Mauern bröckeln dort, wo der Ball trifft (rechnet das Spiel). Allein geht es gegen sechs Tiere, zu zweit per Link; dann sieht jeder den anderen als sein gewähltes Tier.

| Nr. | Datei | Format | Im Spiel |
|---|---|---|---|
| 1–3 | sb-tiere-1 / -2 / -3.png | 1536 × 1024, transparent, 4 × 2 | sechs Gegner: lauern, ausholen, werfen, getroffen |
| 4 | sb-jubel.png | 1536 × 1024, transparent, 3 × 2 | Sieger auf der Ergebniskarte |
| 5 | sb-haende.png | 1536 × 1024, transparent, 2 × 2 | eigene Fäustlinge |
| 6 | sb-mauern.png | 1536 × 1024, transparent, 1 × 2 | Mauer des Gegners, eigene Mauer |
| 7 | sb-dinge.png | 1536 × 1536, transparent, 3 × 3 | Bälle, Köder, Schaufel, Kakao, Schlitten, Dachschnee, Hund |
| 8 | sb-klatscher.png | 1536 × 1536, transparent, 2 × 2 | Schnee auf dem Bildschirm |
| 9 | sb-wald.png | 9:16, ohne Transparenz | zweiter Ort |
| 10 | sb-eisburg.png | 9:16, ohne Transparenz | dritter Ort |
| 11 | sb-kachel.png | 1024 × 1024 | Kachel auf der Startseite, Titelbild |
| 12 | sb-social.png | 1200 × 630 | Teilen- und Einladungsvorschau |

Der erste Ort ist der vorhandene Dorfplatz aus der Schneemann-Werkstatt.

```
Erstelle nacheinander 12 einzelne Bilder für das Winter-Browserspiel „Schneeballschlacht“ (ab 6 Jahren) und lege sie direkt im GitHub-Repo SAALSYSTEM/playaz auf dem vorhandenen Branch „schneeballschlacht“ im Ordner design/schneeballschlacht/ ab (PNG, genau die Dateinamen unten). Mach sonst nichts: keinen Code ändern, keine anderen Dateien anlegen oder löschen, nicht auf main pushen, keinen Pull Request.

Darum geht es: Zwei Spieler liefern sich eine lustige Schneeballschlacht. Man schaut aus den eigenen Augen über die eigene Schneemauer hinweg. Gegenüber steht ein Tier hinter seiner Mauer und wirft zurück. Niemand tut sich weh, alles ist fröhlich und frech.

Stil für alle Bilder, passend zu deinen Bildern für „Schneemann-Werkstatt“ im selben Repo (design/schneemann-werkstatt/social.png und dorfplatz.png): hochwertiger, weicher 2D-Cartoon, runde freundliche Formen, weiche dunkelblaue Konturen, sanft gemalte Schatten, kräftige Farben, Licht von links oben. Schnee ist weiß mit hellblauen Schatten, damit er auch vor hellem Grund gut zu erkennen ist. Keine Schrift, keine Zahlen, keine Logos, kein Wasserzeichen. Nur Bild 12 bekommt Schrift.

Für die Bilder 1 bis 8 gilt: echter transparenter Alphakanal (kein Schachbrett, kein weißer Rand), kein Hintergrund, kein Boden, kein Schlagschatten, keine herumfliegenden Schneebrocken. Bei Bögen liegt jedes Motiv mittig in seinem eigenen, gleich großen Feld mit mindestens 25 Pixel Abstand zum Feldrand. Nichts überlappt, nichts ist abgeschnitten, außer wo es ausdrücklich dabeisteht.

Für die Bilder 1 bis 4 gilt zusätzlich: Es sind genau die sechs Tiere aus design/schneemann-werkstatt/sprites/05_tierfreunde/ mit denselben Farben, Gesichtern, Mützen und Schals: hase_muetzchen.png, fuchs_schal.png, pinguin_ohrenschuetzer.png, eichhoernchen_handschuhe.png, eule_schal.png, eisbaer_bommelmuetze.png.

Aufbau der Bilder 1 bis 3: 1536 × 1024, transparent, Bogen mit 4 Spalten und 2 Reihen. Jede Reihe zeigt viermal dasselbe Tier genau von vorn, vom Kopf bis zur Hüfte, unten waagerecht gerade abgeschnitten. Kopfgröße, Kopfhöhe und Standort sind in allen vier Feldern gleich. Geworfen wird immer mit dem Arm auf der rechten Bildseite, die Arme bleiben ganz im Feld. Spalte 1: lauert, grinst frech nach vorn und hält einen Schneeball mit beiden Pfoten vor der Brust. Spalte 2: holt aus, Wurfarm mit Schneeball weit nach oben hinter den Kopf, Blick entschlossen nach vorn. Spalte 3: hat gerade geworfen, Wurfarm nach vorn gestreckt, Pfote offen und leer, Mund vor Eifer offen. Spalte 4: getroffen, ein Schneeball klebt zerplatzt mitten im Gesicht, Augen zugekniffen, Schnee auf Mütze und Schultern, sieht komisch und verdutzt aus, nicht traurig.

1) sb-tiere-1.png – obere Reihe Hase, untere Reihe Fuchs.

2) sb-tiere-2.png – obere Reihe Pinguin, untere Reihe Eichhörnchen.

3) sb-tiere-3.png – obere Reihe Eule (wirft mit dem Flügel), untere Reihe Eisbär.

4) sb-jubel.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen: jedes der sechs Tiere einmal im ganzen Körper von vorn, springt vor Freude in die Luft und reißt beide Arme hoch. Oben Hase, Fuchs, Pinguin, unten Eichhörnchen, Eule, Eisbär. Alle gleich groß.

5) sb-haende.png – 1536 × 1024, transparent, Bogen mit 2 Spalten und 2 Reihen: eigene Hände aus der Ich-Perspektive, wie man sie selbst vor sich sieht. Dicke rote Strickfäustlinge mit weißer Schneeflocke, dazu ein Stück Ärmel einer blauen Winterjacke. Die Arme kommen von unten ins Feld und sind dort gerade abgeschnitten. Oben: (1) beide Fäustlinge formen zwischen sich einen Schneeball, (2) nur der rechte Fäustling hält einen fertigen Schneeball wurfbereit hoch. Unten: (3) derselbe rechte Fäustling direkt nach dem Wurf, nach vorn gestreckt, offen und leer, (4) beide Fäustlinge stemmen einen riesigen Schneeball in die Höhe.

6) sb-mauern.png – 1536 × 1024, transparent, zwei Schneemauern übereinander, jede in ihrer eigenen Bildhälfte. Oben: Mauer des Gegners genau von vorn, breit und hüfthoch, aus gestapelten, rundlichen Schneeblöcken, Oberkante leicht unregelmäßig, abgerundete Enden, gerade Unterkante, unbeschädigt. Unten: die eigene Mauer von hinten und ganz nah, geht über die ganze Bildbreite bis an beide Ränder und bis zum unteren Rand, oben eine weiche, dicke Schneekante mit Handabdrücken.

7) sb-dinge.png – 1536 × 1536, transparent, Bogen mit 3 Spalten und 3 Reihen. Oben: (1) runder, fest gepresster Schneeball, (2) Riesenschneeball mit eingerolltem Zweig und Blatt, (3) magischer Schneeball aus blau funkelndem Eiskristallschnee. Mitte: (4) Köder: alter schwarzer Zylinder und roter Schal auf einem Holzstock, unten gerade abgeschnitten, (5) kleine rote Schneeschaufel, (6) dampfende Tasse Kakao mit Marshmallows. Unten: (7) Holzschlitten hochkant von vorn, wie ein Schutzschild, (8) breite, dicke Schneehaube wie auf einer Dachkante, oben rund, unten gewellt mit kurzen Eiszapfen, (9) frecher kleiner brauner Hund mit grünem Halstuch, springt mit offenem Maul nach oben, um etwas zu fangen.

8) sb-klatscher.png – 1536 × 1536, transparent, Bogen mit 2 Spalten und 2 Reihen: vier verschiedene große Schneeklatscher, als wäre ein Schneeball direkt vor dem Gesicht auf eine Glasscheibe geknallt. In der Mitte dick, weiß und deckend mit hellblauen Schatten, außen sternförmig verspritzt mit einzelnen Klümpchen. Jeder füllt sein Feld fast ganz aus. Keine Glasscheibe, keine Risse.

Für die Bilder 9 und 10 gilt: Hochformat 9:16 (zum Beispiel 1080 × 1920), ohne Transparenz, gleicher Aufbau wie design/schneemann-werkstatt/dorfplatz.png: Horizont im oberen Drittel, Kulisse nur oben links und rechts, darunter eine freie, ruhige Schneefläche bis zum unteren Rand. Keine Figuren, keine Mauern.

9) sb-wald.png – verschneite Waldlichtung im goldenen Abendlicht, hohe Tannen, kleine Blockhütte mit warm leuchtenden Fenstern, rosa-oranger Himmel, erste Sterne.

10) sb-eisburg.png – klare Winternacht mit grün-violettem Polarlicht, große Eisburg mit Türmen und Laternen, Schneefläche hell genug, dass bunte Tiere davor gut zu sehen sind.

11) sb-kachel.png – 1024 × 1024, ohne Transparenz, ohne Schrift: Titelbild am hellen Wintertag im Dorf. Ein großer Schneeball fliegt genau auf den Betrachter zu, dahinter hat der Fuchs lachend hinter seiner Schneemauer gerade geworfen. Neben ihm schauen vom Eisbären nur die blaue Bommelmütze und zwei freche Augen über die Mauer. An zwei Bildecken klebt schon Schnee wie auf einer Scheibe. Voller Schwung, lustig, auch klein sofort erkennbar.

12) sb-social.png – 1200 × 630, ohne Transparenz: Dieselbe Szene im Querformat. Rechts Fuchs, Eisbär, Mauer und der heranfliegende Schneeball, links ruhiger Winterhimmel mit dem großen Schriftzug in zwei Zeilen „Schneeball-“ und „schlacht“, dicke, runde, verspielte Buchstaben wie aus Schnee mit dunkelblauem Rand. Darunter klein: „Traust du dich?“. Genau so geschrieben, sonst kein Text, alles mit Abstand zum Bildrand.

Prüfe am Ende: 12 PNG-Dateien mit genau diesen Namen im Ordner design/schneeballschlacht/ auf dem Branch schneeballschlacht, Bilder 1 bis 8 mit echter Transparenz. Falls du nicht ins Repo schreiben kannst, gib mir stattdessen eine ZIP mit genau diesen Dateinamen.
```
