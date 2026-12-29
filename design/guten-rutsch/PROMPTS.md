# Guten Rutsch! – Bildprompt für ChatGPT

Ein Prompt für alle 16 Bilder. ChatGPT legt sie direkt im Repo auf dem Branch `guten-rutsch` unter `design/guten-rutsch/` ab.
Danach:

```sh
python3 tools/guten-rutsch-assets.py   # schneidet die Bögen und Häuser aus, schreibt WebP
```

Fehlt ein Bild, zeichnet das Spiel seinen eigenen Platzhalter.

**Spielidee:** Köln ist so zugeschneit, dass die Straßen steile Rutschbahnen sind. Pinguin Pitter saust hinunter, sammelt Kamelle und flüchtet vor dem Räumdienst, der ihm den Schnee unter dem Schlitten wegräumt. Eigener Name, eigene Figur, eigene Bilder.

**Warum die Häuser genau von vorn sein müssen:** Das Spiel ist echtes 3D. Die Fassaden werden als Bild an die Straßenseiten gestellt und am Hang mitgekippt. Perspektive, Fluchtlinien oder Seitenwände im Bild würden dabei falsch aussehen. Figuren und Hindernisse stehen als Bild in der Szene und zeigen immer zur Kamera, die hinter dem Pinguin leicht von oben schaut.

| Nr. | Datei | Format | Im Spiel |
|---|---|---|---|
| 1 | gr-pitter.png | 1536 × 1024, transparent, 3 × 2 | Spieler von hinten, sechs Haltungen |
| 2 | gr-pitter-vorn.png | 1536 × 1536, transparent, 2 × 2 | Blitzerfoto, Jubel, abgeräumt, Menü |
| 3 | gr-jecke.png | 1536 × 1024, transparent, 4 × 2 | vier Mitrutscher, später freischaltbar |
| 4 | gr-schlitten.png | 1536 × 1024, transparent, 3 × 2 | sechs Rutschgeräte |
| 5 | gr-sachen.png | 1536 × 1536, transparent, 3 × 3 | Kamelle und Extras |
| 6 | gr-hindernisse.png | 1536 × 1536, transparent, 3 × 3 | Hindernisse und geparkte Autos |
| 7 | gr-strasse.png | 1536 × 1024, transparent, 3 × 2 | Straßenrand |
| 8 | gr-fahrzeuge.png | 1536 × 1536, transparent | Straßenbahn (als 3D-Kasten beklebt), Räumfahrzeug |
| 9 | gr-haeuser-ehrenfeld.png | 1536 × 1024, transparent, 4 Häuser | Straßenzug 1 |
| 10 | gr-haeuser-altstadt.png | 1536 × 1024, transparent, 5 Häuser | Straßenzug 2 |
| 11 | gr-wahrzeichen.png | 1536 × 1536, transparent, 2 × 2 | Stadttor zum Durchrutschen, Kirche, Leuchtturm, Riesenrad |
| 12 | gr-dom.png | 1024 × 1536, transparent | von Anfang an am Horizont, erstes großes Ziel |
| 13 | gr-schloesser.png | 1536 × 512, transparent | Geländer auf der Rheinbrücke |
| 14 | gr-himmel.png | 1536 × 1024, ohne Transparenz | Himmel (Abend und Nacht färbt das Spiel um) |
| 15 | gr-kachel.png | 1024 × 1024 | Kachel auf der Startseite, Titelbild |
| 16 | gr-social.png | 1200 × 630 | Teilen-Vorschau |

```
Erstelle nacheinander 16 einzelne Bilder für das 3D-Browserspiel „Guten Rutsch!“ (ab 6 Jahren) und lege sie direkt im GitHub-Repo SAALSYSTEM/playaz auf dem vorhandenen Branch „guten-rutsch“ im Ordner design/guten-rutsch/ ab (PNG, genau die Dateinamen unten). Mach sonst nichts: keinen Code ändern, keine anderen Dateien anlegen oder löschen, nicht auf main pushen, keinen Pull Request.

Darum geht es: Köln ist so tief eingeschneit, dass die Straßen steile Rutschbahnen geworden sind. Pinguin Pitter saust auf seinem Schlitten zwischen den Häusern hinunter, sammelt Kamelle (Bonbons) und flüchtet vor dem orangefarbenen Räumfahrzeug, das ihm den Schnee wegräumt. Die Kamera schaut von hinten und leicht von oben auf ihn. Alles ist lustig, niemand tut sich weh.

Stil für alle Bilder, passend zu deinen Pinguinen für „Fischhafen“ im selben Repo (design/fischhafen/fh-gast.png und fh-kachel.png): hochwertiger 3D-Animationsfilm-Look, weiche runde Formen, feine Strick-, Feder- und Holzstruktur, keine schwarzen Konturlinien, kräftige Farben, helles, klares Winterlicht von links oben. Schnee ist weiß mit hellblauen Schatten. Eigenständiges Design, keine Ähnlichkeit mit bekannten Spielen, Figuren oder Marken. Keine Schrift, keine Zahlen, keine Logos, keine Wappen, kein Wasserzeichen. Nur Bild 16 bekommt Schrift.

Für die Bilder 1 bis 13 gilt: echter transparenter Alphakanal (kein Schachbrett, kein weißer Rand), kein Hintergrund, kein Boden, kein Schlagschatten. Bei Bögen liegt jedes Motiv mittig in seinem eigenen, gleich großen Feld mit mindestens 30 Pixel Abstand zum Feldrand. Nichts überlappt, nichts ist abgeschnitten.

Pitter (für die Bilder 1, 2, 15 und 16): kleiner, kugelrunder Pinguin mit dunkelblaugrauem Rücken, weißem Bauch, orangefarbenem Schnabel und orangefarbenen Füßen. Er trägt eine rot-weiß geringelte Strickmütze mit großem weißem Bommel und einen langen, rot-weiß geringelten Strickschal. Keine Weihnachtsmütze.

1) gr-pitter.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen: Pitter sechsmal GENAU VON HINTEN und leicht von oben gesehen (etwa 20 Grad), ohne Schlitten, überall gleich groß. Man sieht Rücken, Mütze, Bommel und Schal, aber kein Gesicht (außer in Feld 6). Oben: (1) sitzt gerade, Flossen seitlich nach unten, als hielte er sich an einem Schlitten fest, die Schalenden flattern hinter ihm hoch, (2) sitzt und legt sich weit in eine Linkskurve, Körper stark nach links gekippt, rechte Flosse hoch, (3) sitzt und fliegt durch die Luft, beide Flossen weit wie Flügel ausgebreitet, Schal flattert steil nach oben. Unten: (4) liegt flach auf dem Bauch, Kopf vom Betrachter weg, Flossen eng nach hinten angelegt, die Füße zeigen zum Betrachter, (5) purzelt kopfüber, Füße oben, Flossen rudern, die Mütze ist ein kleines Stück weggerutscht, (6) sitzt genau wie in Feld 1, dreht aber den Kopf weit über die rechte Schulter zu uns nach hinten und schaut mit großen Augen erschrocken.

2) gr-pitter-vorn.png – 1536 × 1536, transparent, Bogen mit 2 Spalten und 2 Reihen: Pitter viermal von vorn, ganz zu sehen. (1) rast auf einem klassischen Holzschlitten mit rotem Sitzkissen genau auf uns zu, beide Flossen hochgerissen, Schnabel weit offen vor Begeisterung, Schal und Bommel fliegen nach hinten, (2) steht und jubelt mit beiden Flossen in der Luft, (3) sitzt verdattert in einem kleinen Schneehaufen, Schnee auf Mütze und Schnabel, Flossen ratlos zur Seite gehoben, trotzdem lustig, (4) steht und winkt fröhlich mit einer Flosse.

3) gr-jecke.png – 1536 × 1024, transparent, Bogen mit 4 Spalten und 2 Reihen: vier andere Pinguine in Karnevalskostümen, GENAU VON HINTEN und leicht von oben, ohne Schlitten, alle so groß wie Pitter, ohne Gesicht. Spalte 1: Clown mit riesiger orangefarbener Lockenperücke, kleinem grünem Hut und gelbem Rüschenkragen. Spalte 2: Gardist in grün-weißer Fantasieuniform mit breitem schwarzem Dreispitz und weißer Feder. Spalte 3: Biene mit gelb-schwarz geringeltem Anzug, kleinen Flügeln und zwei Fühlern. Spalte 4: Cowboy mit großem braunem Hut und blauem Halstuch. Obere Reihe: sitzt gerade, Flossen seitlich nach unten. Untere Reihe: derselbe Pinguin sitzt mit weit ausgebreiteten Flossen. Jeder ist schon am Umriss sofort zu erkennen.

4) gr-schlitten.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen: sechs leere Rutschgeräte ohne Figur, alle gleich breit. Oben, genau von hinten und leicht von oben, sodass man die Sitzfläche sieht: (1) klassischer Holzschlitten mit rotem Sitzkissen, (2) großes Backblech mit ein paar Plätzchenkrümeln, (3) dicker schwarzer Gummireifen mit bunten Flicken, flach liegend. Unten: (4) riesiger, goldbraun knuspriger Reibekuchen, flach liegend, leicht von oben, (5) freistehende Zinkbadewanne, waagerecht genau von hinten gesehen, sodass man nicht hineinschaut, oben quillt etwas Schaum über den Rand, (6) rotes Plüschsofa, waagerecht genau von hinten, die Rückenlehne zeigt zu uns.

5) gr-sachen.png – 1536 × 1536, transparent, Bogen mit 3 Spalten und 3 Reihen, alle Motive wirken gleich groß und haben sehr klare Umrisse, denn im Spiel sind sie oft nur 30 Pixel klein. Oben: drei eingewickelte Bonbons mit gezwirbelten Papierenden: (1) knallrot, (2) leuchtend blau, (3) gelb-grün. Mitte: (4) goldenes, funkelndes Bonbon, (5) kleiner bunter Blumenstrauß mit Papiermanschette, (6) aufgespannter rot-weißer Regenschirm, der verkehrt herum wie eine Schüssel nach oben offen ist, Griff nach oben. Unten: (7) rosa Stück Seife mit vielen Schaumblasen, (8) rosa Schwimmring mit weißen Punkten, von schräg vorn, (9) Glücksschwein aus Marzipan mit grünem Kleeblatt im Maul.

6) gr-hindernisse.png – 1536 × 1536, transparent, Bogen mit 3 Spalten und 3 Reihen, alles steht gerade, von vorn und leicht von oben (etwa 15 Grad), Unterkante gerade, dicke Schneehauben. Oben: (1) Schneemann mit bunter Narrenkappe und rot-weißem Schal, (2) drei Mülltonnen eng nebeneinander in Grau, Blau und Gelb, (3) zwei umgekippte E-Roller, die übereinanderliegen. Mitte: (4) ausgedienter Weihnachtsbaum, der quer auf der Seite liegt, mit zwei vergessenen roten Kugeln, (5) rot-weiß gestreifte Baustellen-Absperrung mit zwei gelben Warnlampen, (6) runde Litfaßsäule mit bunten Plakaten ohne Schrift. Unten drei geparkte, halb eingeschneite Autos genau von hinten, Kennzeichen leer, keine Marken: (7) kleines rotes Auto, (8) türkiser Lieferwagen, (9) cremefarbenes Taxi mit leerem Dachschild.

7) gr-strasse.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen, alles von vorn, Unterkante gerade. Oben: (1) hohe altmodische Straßenlaterne mit Tannengirlande, warmes Licht, (2) graue Blitzersäule für Geschwindigkeitskontrollen mit zwei runden Linsen und Schneehaube, (3) hölzerne Weihnachtsmarktbude mit Lichterkette und warm leuchtendem Fenster. Unten: (4) hohe, schmale, dick verschneite Tanne, (5) rote Seilbahngondel mit Aufhängung oben, leer, (6) drei jubelnde Heinzelmännchen mit bunten Zipfelmützen dicht nebeneinander, Arme hoch, Bonbons in den Händen.

8) gr-fahrzeuge.png – 1536 × 1536, transparent. Obere Bildhälfte, über die ganze Breite: ein Straßenbahnwagen in Rot und Weiß GENAU VON DER SEITE, etwa dreimal so lang wie hoch, große warm leuchtende Fenster, beide Enden senkrecht und gerade, dicke Schneedecke auf dem Dach, keine Räder sichtbar, Unterkante gerade. Unten links: dieselbe Straßenbahn GENAU VON HINTEN, große Heckscheibe, zwei rote Rücklichter, leere Zielanzeige, Seiten senkrecht, Schneedecke auf dem Dach. Unten rechts: das Räumfahrzeug GENAU VON VORN, bulliger orangefarbener Laster mit riesigem, rot-weiß gestreiftem Schneeschild, zwei leuchtenden orangefarbenen Rundumlichtern auf dem Dach und hellen Scheinwerfern, wirkt durch seine Form grimmig, hat aber kein Gesicht.

Für die Bilder 9 bis 12 gilt zusätzlich: Gebäude GENAU VON VORN, wie ein flacher Bauplan. Keine Perspektive, keine Fluchtlinien, keine Seitenwände. Alle Unterkanten gerade und auf derselben Höhe ganz unten im Bild. Weiches, gleichmäßiges Licht ohne harte Schatten auf der Fassade. Dicker Schnee auf Dächern, Simsen und Fensterbänken, viele Fenster leuchten warm. Vor den Häusern steht nichts: keine Menschen, Autos, Bäume oder Laternen.

9) gr-haeuser-ehrenfeld.png – 1536 × 1024, transparent, vier verschiedene Altbauten nebeneinander, jeder in seinem eigenen Viertel mit etwas freiem Abstand zum nächsten. Jedes Haus ist etwa zweieinhalbmal so hoch wie breit und hat genau senkrechte Seitenkanten, über die nichts hinausragt. Von links: (1) mintgrüne Gründerzeitfassade mit weißem Stuck und kleinen Balkonen, unten ein Kiosk mit bunt leuchtendem Schaufenster, (2) roter Backstein mit großen Fabrikfenstern, unten ein Café mit gestreifter Markise, (3) ockergelbes Haus mit Erker und Treppengiebel, unten ein Blumenladen, (4) altrosa Haus, auf dem ein großes buntes Wandbild mit einem Papagei zu sehen ist, unten ein Fahrradladen.

10) gr-haeuser-altstadt.png – 1536 × 1024, transparent, fünf schmale, hohe Altstadthäuser nebeneinander wie am Kölner Rheinufer, jedes in seinem eigenen Fünftel mit etwas freiem Abstand zum nächsten, spitze Giebel zur Straße, etwa dreimal so hoch wie breit, genau senkrechte Seitenkanten. Farben von links: hellblau, zartrosa, sonnengelb, weiß mit roten Fensterläden, lindgrün. Unten gemütliche Gasthäuser und kleine Läden mit warmem Licht, Tannengirlanden und Lichterketten.

11) gr-wahrzeichen.png – 1536 × 1536, transparent, Bogen mit 2 Spalten und 2 Reihen: (1) mittelalterliches Kölner Stadttor aus grauem Stein mit zwei runden Türmen und Zinnen, dazwischen ein großer, hoher Rundbogen als Durchfahrt. Die Durchfahrt ist wirklich transparent, etwa halb so breit wie das ganze Tor und reicht bis zur Unterkante. (2) die romanische Kirche Groß St. Martin mit ihrem mächtigen Vierungsturm und vier schlanken Ecktürmchen, (3) der runde Heliosturm in Köln-Ehrenfeld, ein Leuchtturm aus Backstein mit leuchtender Glaslaterne, (4) ein verschneites Riesenrad mit bunten Gondeln und Lichterketten.

12) gr-dom.png – 1024 × 1536, transparent: Die Westfassade des Kölner Doms genau von vorn, beide Türme vollständig bis zur Spitze, dunkelgrauer gotischer Stein, sehr fein und prächtig, Schnee auf allen Vorsprüngen, das große Fenster und die Portale leuchten warm. Der Dom füllt das Bild fast ganz aus.

13) gr-schloesser.png – 1536 × 512, transparent: ein Stück Brückengeländer genau von vorn, dicht an dicht behängt mit Hunderten bunter Liebesschlösser ohne Gravur, obenauf eine Schneedecke. Das Geländer reicht ohne Rand von der linken bis zur rechten Bildkante und füllt die ganze Höhe, nur über dem Schnee ist es transparent.

14) gr-himmel.png – 1536 × 1024, ohne Transparenz: strahlend blauer Winterhimmel, oben kräftig blau, nach unten immer heller, mit einigen lockeren weißen Wolken. Im unteren Viertel ganz blass im hellblauen Dunst eine weite, tief verschneite Stadt mit Dächern und Kirchtürmen bis zum Horizont, die Unterkante geht in gleichmäßiges, sehr helles Blau über. Keine Sonne, keine Vögel, kein Dom.

15) gr-kachel.png – 1024 × 1024, ohne Transparenz, ohne Schrift: Titelbild. Pitter rast auf dem Holzschlitten mit fliegendem Schal und weit offenem Schnabel direkt auf uns zu, eine steile, tief verschneite Straße zwischen bunten Kölner Altbauten hinunter. Bunte Bonbons wirbeln durch die Luft, Schnee spritzt. Hinter ihm jagt das orangefarbene Räumfahrzeug mit blinkenden Lichtern heran, darüber ragt der Kölner Dom in den strahlend blauen Himmel. Viel Tempo und Tiefe, Pitter groß im Vordergrund, auch klein sofort erkennbar.

16) gr-social.png – 1200 × 630, ohne Transparenz: Dieselbe Szene im Querformat. Rechts Pitter, das Räumfahrzeug und der Dom, links viel ruhiger blauer Himmel mit dem großen Schriftzug „Guten Rutsch!“ in zwei Zeilen („Guten“ und darunter „Rutsch!“), dicke, runde, verspielte Buchstaben in Weiß mit rotem Rand und Schneehäubchen. Darunter klein: „Schaffst du es bis zum Dom?“. Genau so geschrieben, sonst kein Text, alles mit Abstand zum Bildrand.

Prüfe am Ende: 16 PNG-Dateien mit genau diesen Namen im Ordner design/guten-rutsch/ auf dem Branch guten-rutsch, Bilder 1 bis 13 mit echter Transparenz, die Durchfahrt im Stadttor ist durchsichtig, und Pitter trägt überall dieselbe Mütze und denselben Schal. Falls du nicht ins Repo schreiben kannst, gib mir stattdessen eine ZIP mit genau diesen Dateinamen.
```
