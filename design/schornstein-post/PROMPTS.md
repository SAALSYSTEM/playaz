# Schornstein-Post – Bildprompt für ChatGPT

Ein Prompt für alle 16 Bilder. ChatGPT legt sie direkt im Repo auf dem Branch `schornstein-post` unter `design/schornstein-post/` ab.
Danach:

```sh
python3 tools/schornstein-post-assets.py   # schneidet die Bögen, erzeugt die dunklen Häuser, schreibt WebP
```

Fehlt ein Bild, zeichnet das Spiel seinen eigenen Platzhalter. Die Häuser gibt es nur beleuchtet: Das Werkzeug rechnet daraus die dunkle Fassung, damit beide deckungsgleich sind.

| Nr. | Datei | Format | Im Spiel |
|---|---|---|---|
| 1 | sp-schlitten.png | 1536 × 1024, transparent | Spieler |
| 2 | sp-zugtiere.png | 1536 × 1024, transparent, 3 × 2 | Rentier, Einhorn, Dino, je zwei Laufbilder |
| 3 | sp-geschenke.png | 1536 × 1024, transparent, 3 × 2 | drei Geschenke, Goldgeschenk, Zimtstern, Zauberglocke |
| 4 | sp-stoerenfriede.png | 1536 × 1024, transparent, 3 × 2 | Katze (2), Schneemann, Elster (2), Pustewolke |
| 5 | sp-unterwegs.png | 1536 × 1024, transparent, 3 × 1 | Lok, Wichtel mit Korb, Heißluftballon |
| 6 | sp-baum.png | 1024 × 1536, transparent | großer Baum im Finale jeder Welt |
| 7–10 | sp-haeuser-dorf / -markt / -stadt / -nordpol.png | 1536 × 1024, transparent, 3 × 1 | je drei Häuser pro Welt |
| 11–14 | sp-himmel-dorf / -markt / -stadt / -nordpol.png | 1536 × 1024, ohne Transparenz | Hintergrund pro Welt |
| 15 | sp-kachel.png | 1024 × 1024 | Kachel auf der Startseite, Titelbild |
| 16 | sp-social.png | 1200 × 630 | Teilen-Vorschau |

```
Erstelle nacheinander 16 einzelne Bilder für das Weihnachts-Browserspiel „Schornstein-Post“ (ab 6 Jahren) und lege sie direkt im GitHub-Repo SAALSYSTEM/playaz auf dem vorhandenen Branch „schornstein-post“ im Ordner design/schornstein-post/ ab (PNG, genau die Dateinamen unten). Mach sonst nichts: keinen Code ändern, keine anderen Dateien anlegen oder löschen, nicht auf main pushen, keinen Pull Request.

Darum geht es: Der Weihnachtsmann fliegt nachts im Schlitten von links nach rechts über einen verschneiten Ort und wirft Geschenke in die Schornsteine. Alles wird genau von der Seite gesehen, wie in einem Jump'n'Run.

Stil für alle Bilder, passend zu deinen Bildern für „Rote Welle“ und „Schneemann-Werkstatt“ im selben Repo (design/rote-welle/kachel.png und design/schneemann-werkstatt/social.png): hochwertiger, weicher 2D-Cartoon, runde freundliche Formen, weiche dunkelblaue Konturen, sanft gemalte Schatten, kräftige warme Farben, glitzernder Schnee, kühles Mondlicht von links oben. Keine Schrift, keine Zahlen, keine Logos, kein Wasserzeichen. Nur Bild 16 bekommt Schrift.

Für die Bilder 1 bis 10 gilt: echter transparenter Alphakanal (kein Schachbrett, kein weißer Rand), kein Hintergrund, kein Boden, kein Schneehaufen, kein Schlagschatten. Bei Bögen liegt jedes Motiv mittig in seinem eigenen, gleich großen Feld mit mindestens 30 Pixel Abstand zum Feldrand. Nichts überlappt, nichts ist abgeschnitten.

1) sp-schlitten.png – 1536 × 1024, transparent: Der Weihnachtsmann in seinem prächtigen Schlitten, genau von der Seite, Fahrtrichtung nach rechts. Roter Schlitten mit goldenen Verzierungen und goldenen, geschwungenen Kufen, hinten ein großer praller Sack, aus dem bunte Geschenke schauen. Der Weihnachtsmann ist groß und gut zu sehen, lacht, schaut nach rechts und streckt beide Hände nach vorn, als hielte er Zügel. Zügel und Zugtiere nicht zeichnen, die kommen im Spiel dazu.

2) sp-zugtiere.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen: Drei Zugtiere im Galopp, genau von der Seite, laufen nach rechts, alle mit rotem Geschirr und goldenen Glöckchen. Spalte 1: braunes Rentier mit Geweih, dunkler Nase und grünem Schal. Spalte 2: weißes Einhorn mit goldenem Horn und bunter Mähne. Spalte 3: kleiner grüner Dino mit Weihnachtsmütze. Obere Reihe: Sprung mit weit gestreckten Beinen. Untere Reihe: dasselbe Tier in gleicher Größe, gleichen Farben und gleicher Kopfhaltung, aber mit unter dem Bauch angezogenen Beinen. Die beiden Bilder wechseln sich im Spiel als Laufbewegung ab.

3) sp-geschenke.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen. Oben: (1) rotes, würfelförmiges Geschenk mit großer goldener Schleife, (2) blaue, runde Geschenkdose mit silberner Schleife und weißen Schneeflocken, (3) grünes Geschenk in Bonbonform mit roten Schleifen an beiden Enden. Unten: (4) goldenes, funkelndes Geschenk mit lila Schleife, (5) Zimtstern mit weißem Zuckerguss, (6) goldene Zauberglocke mit roter Schleife und Glitzer. Alle sechs wirken gleich groß und haben sehr klare Umrisse. Sie müssen auch 30 Pixel klein sofort zu unterscheiden sein.

4) sp-stoerenfriede.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen. Oben: (1) freche graue Tigerkatze, sitzt, schaut nach oben und streckt beide Pfoten in die Luft, um etwas zu fangen, (2) dieselbe Katze sitzt zufrieden und umarmt ein rotes Geschenk, (3) lustiger Schneemann mit Zylinder und Schal, der mit einem Schneeball in der erhobenen Hand zum Wurf nach oben ausholt. Unten: (4) freche Elster fliegt nach links, von der Seite, Flügel ganz oben, (5) dieselbe Elster, gleiche Größe und Haltung, Flügel ganz unten, (6) pausbäckige Wolke mit Gesicht, die kräftig nach links pustet.

5) sp-unterwegs.png – 1536 × 1024, transparent, drei Motive nebeneinander, jedes in seinem Drittel: (1) kleine, kurze, knuffige rote Dampflok von der Seite, fährt nach rechts, mit Tannenkranz und Lichterkette und einem großen, oben offenen Schornstein ohne Rauch, (2) fröhlicher Wichtel mit grüner Zipfelmütze auf Skiern, fährt nach rechts, trägt auf dem Rücken einen großen, oben weit offenen Weidenkorb, (3) Heißluftballon in Rot und Weiß mit Tannengirlande und kleinem Korb, ohne Personen.

6) sp-baum.png – 1024 × 1536, transparent: Ein riesiger, prächtiger Weihnachtsbaum genau von vorn, noch ungeschmückt. Dichte dunkelgrüne Tanne mit etwas Schnee auf den Zweigen, breit und symmetrisch, sechs deutlich erkennbare Etagen, die nach unten breiter werden, die Spitze frei für einen Stern, unten ein kurzer Stamm in einem roten Kübel mit goldenem Band. Keine Kugeln, keine Lichter, kein Stern, das kommt im Spiel dazu. Der Baum füllt das Bild fast ganz aus.

Für die Bilder 7 bis 10 gilt zusätzlich: drei verschiedene Häuser nebeneinander, jedes in seinem eigenen Drittel, genau von vorn und ohne Fluchtlinien. Alle drei haben eine gerade Unterkante auf derselben Höhe ganz unten im Bild. Dicker Schnee auf dem Dach, alle Fenster leuchten hell und warm, bunte Lichterkette entlang der Dachkante, Kranz an der Tür, keine Personen, keine Schilder mit Schrift. Jedes Haus hat genau einen großen, breiten, gemauerten Schornstein, der deutlich über das Dach hinausragt. Er ist oben offen (dunkles Loch gut sichtbar), ohne Rauch, und direkt daneben steht nichts anderes.

7) sp-haeuser-dorf.png – 1536 × 1024, transparent, Winterdorf: links ein Fachwerkhaus mit rotem Dach und Schornstein auf der linken Dachseite, in der Mitte eine breite, niedrige Almhütte aus dunklem Holz mit Schornstein auf der rechten Dachseite, rechts eine kleine gelbe Bäckerei mit großem Schaufenster und Schornstein in der Mitte.

8) sp-haeuser-markt.png – 1536 × 1024, transparent, Altstadt am Weihnachtsmarkt: links ein schmales, hohes Giebelhaus in Rosa mit Schornstein in der Mitte, in der Mitte ein breites Rathaus aus warmem Stein mit Säulen und Girlanden und Schornstein auf der linken Seite, rechts ein türkiser Spielzeugladen mit rot-weiß gestreifter Markise und Schornstein auf der rechten Seite.

9) sp-haeuser-stadt.png – 1536 × 1024, transparent, Großstadt: links ein rotes Backsteinhaus mit Feuertreppe und Schornstein auf der rechten Seite, in der Mitte ein schmales blaues Hochhaus mit vielen Fenstern, das doppelt so hoch ist wie die anderen und fast die ganze Bildhöhe füllt, Schornstein mittig auf dem Flachdach, rechts eine alte Fabrik mit großen Fenstern und einem dicken Schornstein auf der linken Seite.

10) sp-haeuser-nordpol.png – 1536 × 1024, transparent, Nordpol: links ein großer Iglu aus leuchtend blauen Eisblöcken mit Schornstein in der Mitte, in der Mitte die kunterbunte Wichtel-Werkstatt mit Zuckerstangen-Säulen und Schornstein auf der rechten Seite, rechts ein Lebkuchenhaus mit Zuckerguss und Bonbons und Schornstein auf der linken Seite.

Für die Bilder 11 bis 14 gilt: Hintergrund ohne Transparenz, füllt das ganze Bild. Das Bild zieht im Spiel langsam vorbei, auf dem Handy ist immer nur etwa ein Drittel der Breite zu sehen. Deshalb überall ähnlich schön und kein einzelnes Hauptmotiv in der Mitte. Himmel in den oberen zwei Dritteln, das untere Drittel ruhig und dunkel, dort stehen später die Häuser. Keine großen Häuser im Vordergrund, keine Figuren, kein Schlitten. Dunkel und stimmungsvoll genug, dass bunte Geschenke davor gut zu sehen sind.

11) sp-himmel-dorf.png – 1536 × 1024: sternklare, tiefblaue Winternacht über einem Tal, großer goldener Vollmond links oben, verschneite Berge und Tannenwälder in der Ferne, winzige Lichter eines Dorfes.

12) sp-himmel-markt.png – 1536 × 1024: violett-blaue Nacht über einer Altstadt, in der Ferne Kirchtürme, Giebel und ein leuchtendes Riesenrad, warmer Lichtschein über den Dächern, einzelne Sterne, zarte Wolken.

13) sp-himmel-stadt.png – 1536 × 1024: nachtblaue Großstadt im Winter, in der Ferne eine Reihe Hochhäuser mit vielen kleinen erleuchteten Fenstern und eine Brücke mit Lichterketten, rosa-violetter Schimmer am Horizont, leichte Schneewolken.

14) sp-himmel-nordpol.png – 1536 × 1024: Polarnacht mit kräftigen Nordlichtern in Grün, Türkis und Violett über den ganzen Himmel, viele Sterne, in der Ferne Eisberge und glitzernde Schneehügel.

15) sp-kachel.png – 1024 × 1024, ohne Transparenz, ohne Schrift: Titelbild. Der lachende Weihnachtsmann aus Bild 1 fliegt im Schlitten mit zwei Rentieren vor einem riesigen goldenen Vollmond über verschneite Dächer. Ein rotes Geschenk mit goldener Schleife fällt mit Glitzerspur genau in einen großen Schornstein, darunter leuchtet das Haus mit bunter Lichterkette auf. Auf dem Dach sitzt die graue Katze und staunt. Viel Schwung und Tiefe, auch klein sofort erkennbar.

16) sp-social.png – 1200 × 630, ohne Transparenz: Dieselbe Szene im Querformat. Rechts Schlitten, Mond und Schornstein, links viel ruhiger Nachthimmel mit dem großen Schriftzug „Schornstein-Post“ in zwei Zeilen („Schornstein-“ und darunter „Post“), dicke, runde, verspielte Buchstaben in Weiß und Orange mit dunkler Kontur und Schneehäubchen. Darunter klein: „Bring das Dorf zum Leuchten!“. Genau so geschrieben, sonst kein Text, alles mit Abstand zum Bildrand.

Prüfe am Ende: 16 PNG-Dateien mit genau diesen Namen im Ordner design/schornstein-post/ auf dem Branch schornstein-post, Bilder 1 bis 10 mit echter Transparenz. Falls du nicht ins Repo schreiben kannst, gib mir stattdessen eine ZIP mit genau diesen Dateinamen.
```
