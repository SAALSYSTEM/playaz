# Mau-Mau – Bildprompt für ChatGPT

Ein Prompt für alle 9 Bilder. ChatGPT legt sie direkt im Repo auf dem Branch `mau-mau` unter `design/mau-mau/` ab.

**Spielidee:** Mau-Mau für 2 bis 6 am Handy (Hochformat), mit Freunden per Link, in offener Runde oder gegen Computer. Am Tisch sitzen die Figuren aus Hitzköpfe. Das Kartendeck ist ein eigenes: Jede Farbe ist eine Bande. Maskottchen ist eine Katze mit Sonnenbrille, weil man bei der letzten Karte „Mau!“ rufen muss.

**Karten:** Format 2:3. Zahlen, Buchstaben, Farbzeichen, Rahmen und Hintergrund zeichnet das Spiel selbst, damit alles scharf ist und nichts verschrieben wird. Gemalt werden nur die Figuren. Farben auch bei Rot-Grün-Schwäche unterscheidbar: verschieden hell und immer mit eigenem Zeichen.

| Nr. | Datei | Format | Im Spiel |
|---|---|---|---|
| 1–4 | mm-herz, mm-karo, mm-pik, mm-kreuz.png | 1536 × 1536, transparent, 3 × 2 | je Farbe: Bube, Dame, König, Ass, Sieben (zwei ziehen), Acht (aussetzen) |
| 5 | mm-katze.png | 1536 × 1024, transparent, 3 × 2 | Mau-Knopf, Ausruf, Sieg, „Mau vergessen“, Geben, Warten |
| 6 | mm-rueckseite.png | 1024 × 1536 | Kartenrücken |
| 7 | mm-tisch.png | 1080 × 1920 | Untergrund im Spiel |
| 8 | mm-kachel.png | 1024 × 1024 | Kachel auf der Startseite, Titelbild |
| 9 | mm-social.png | 1200 × 630 | Teilen- und Einladungsvorschau |

```
Erstelle nacheinander 9 einzelne Bilder für das Browser-Kartenspiel „Mau-Mau“ (ab 6 Jahren, 2 bis 6 Spieler) und lege sie direkt im GitHub-Repo SAALSYSTEM/playaz auf dem vorhandenen Branch „mau-mau“ im Ordner design/mau-mau/ ab (PNG, genau die Dateinamen unten). Mach sonst nichts: keinen Code ändern, keine anderen Dateien anlegen oder löschen, nicht auf main pushen, keinen Pull Request.

Darum geht es: ein freches Kartenspiel mit einem ganz eigenen Kartendeck. Jede der vier Farben ist eine Bande mit eigener Welt: Herz ist eine Rockband, Karo ein Rennteam, Pik eine Gruselbande, Kreuz eine Waldbande. Maskottchen des Spiels ist eine coole Katze mit Sonnenbrille, denn wer nur noch eine Karte hat, muss „Mau!“ rufen. Zahlen, Buchstaben, Rahmen und Hintergrund der Karten zeichnet das Spiel selbst. Du malst nur die Figuren.

Stil für alle Bilder, passend zu deinen Bildern für „Hitzköpfe“ im selben Repo (design/hitzkoepfe/hk-figuren-1.png und hk-kachel.png): hochwertiger 2D-Cartoon, runde Formen, sanft gemalte Schatten, kräftige Farben. Hier aber cooler und frecher: dicke dunkle Konturen, lässige Posen, starker Ausdruck, helle Lichtkante in der Farbe der Bande. Eigenständiges Design, keine Ähnlichkeit mit bekannten Kartenspielen, Figuren, Marken oder echten Menschen. Keine Schrift, keine Zahlen, keine Buchstaben, keine Logos, kein Wasserzeichen. Nur Bild 9 bekommt Schrift.

Für die Bilder 1 bis 5 gilt: echter transparenter Alphakanal (kein Schachbrett, kein weißer Rand), kein Hintergrund, kein Boden, kein Schlagschatten. Jedes Motiv liegt mittig in seinem eigenen, gleich großen Feld mit mindestens 25 Pixel Abstand zum Feldrand. Nichts überlappt, nichts ist abgeschnitten.

Aufbau der Bilder 1 bis 4: 1536 × 1536, transparent, Bogen mit 3 Spalten und 2 Reihen, jedes Feld 512 × 768 im Hochformat.
Obere Reihe von links: Bube, Dame, König. Ganze Figur von vorn, großer Kopf (etwa die halbe Figurenhöhe), kleiner Körper, schaut den Betrachter an und füllt das Feld in der Höhe fast aus. Der Bube ist jung, grinst frech und schnippt mit den Fingern. Die Dame ist selbstbewusst, zieht eine Augenbraue hoch und trägt ein kleines Krönchen. Der König ist alt und breit und trägt eine große, schief sitzende Krone.
Untere Reihe von links: das Ass, das Maskottchen wirft Karten, das Maskottchen schläft. Das Ass ist keine Figur, sondern das große Farbzeichen als glänzendes, plastisches Emblem, die Form sofort und eindeutig erkennbar. Das Maskottchen ist in beiden Feldern genau dasselbe Tier: erst wirft es mit gemeinem Grinsen zwei leere, cremeweiße Spielkarten auf den Betrachter zu, dann schläft es tief und fest mit einer Schlafblase an der Nase.
Die Farbzeichen Herz, Karo, Pik und Kreuz kommen nur beim Ass vor, nirgends sonst.

1) mm-herz.png – Herz, die Rockband. Hauptfarbe Rot (#E5262E), dazu Schwarz und Silber. Bube: junger Gitarrist mit hoher roter Haartolle, Lederjacke und E-Gitarre auf dem Rücken. Dame: Sängerin mit dunkler Haut, riesigen Locken, Nietenarmband und Mikrofon. König: alter Schlagzeuger mit langem weißem Bart, ärmelloser Jeansweste und zwei Trommelstöcken. Ass: glänzendes rotes Herz mit silbernen Nieten, dahinter zwei gekreuzte Trommelstöcke. Maskottchen: kleiner Mops mit Nietenhalsband und großen Kopfhörern.

2) mm-karo.png – Karo, das Rennteam. Hauptfarbe Gelb-Orange (#FFB000), dazu Weiß und schwarz-weißes Schachbrettmuster. Bube: junger Rennfahrer mit Sommersprossen, Rennanzug und Helm unter dem Arm. Dame: Mechanikerin mit dickem blondem Zopf, Schutzbrille auf der Stirn und großem Schraubenschlüssel über der Schulter. König: rundlicher Teamchef mit Schnauzbart, Kopfhörern unter der Krone und Stoppuhr ohne Ziffern. Ass: gelb-orange glänzende Raute (auf der Spitze stehend) mit zwei kleinen Chromflügeln und einem Schachbrettstreifen. Maskottchen: kleine Schildkröte mit Rennhelm.

3) mm-pik.png – Pik, die Gruselbande. Lustig, überhaupt nicht unheimlich. Hauptfarbe Violett (#7A3FF2), dazu Nachtblau und Mondlicht. Bube: kleiner Vampir mit viel zu großem Umhang und nur einem Eckzahn. Dame: elegante Geisterdame mit hochgesteckten weißen Haaren, hohem Kragen und Fächer. König: gut gelauntes Skelett im Königsmantel. Ass: violett leuchtendes Pik aus Kristall mit zwei kleinen Fledermausflügeln. Maskottchen: kleine, runde Fledermaus, beim Schlafen in ihre Flügel gewickelt wie in eine Decke.

4) mm-kreuz.png – Kreuz, die Waldbande. Hauptfarbe Grün (#2FA84F), dazu warmes Braun und Moos. Bube: frecher Waldkobold mit Blätterhaaren, Zahnlücke und Eichelhut. Dame: Waldfee mit brauner Haut, langem geflochtenem Haar, Blüten im Krönchen und Blätterkleid. König: uralter Baumkönig mit Gesicht aus Rinde, Bart aus Moos und Krone aus Ästen. Ass: das Kreuz-Zeichen mit drei runden Blättern und kurzem Stiel, aus sattem Klee, mit Tautropfen und einem Marienkäfer. Maskottchen: kleiner Igel, beim Schlafen mit einem großen Blatt zugedeckt.

5) mm-katze.png – 1536 × 1024, transparent, Bogen mit 3 Spalten und 2 Reihen, jedes Feld 512 × 512. Überall dieselbe orange getigerte Katze (#FF9200) mit weißer Schnauze und schwarzer Sonnenbrille. Oben: (1) nur der Kopf von vorn, lässiges Grinsen, (2) nur der Kopf von vorn, ruft mit weit aufgerissenem Maul, man sieht Zunge und Zähnchen, (3) ganze Katze jubelt auf den Hinterbeinen und wirft leere Karten in die Luft. Unten: (4) ganze Katze zeigt mit der Pfote auf den Betrachter und lacht ihn aus, die Brille rutscht dabei auf die Nase, (5) ganze Katze mischt einen Kartenstapel, die Karten fliegen im Bogen von Pfote zu Pfote, (6) ganze Katze schläft eingerollt auf einem Kartenstapel.

6) mm-rueckseite.png – 1024 × 1536, Hochformat, ohne Transparenz: die Rückseite aller Spielkarten, flach von vorn. Grund Anthrazit (#11121A), darauf ein cooles, gleichmäßiges Muster aus Katzenpfoten und gezackten Blitzen in Orange (#FF9200) und etwas Gelb (#FFD21C). In der Mitte groß in einem runden Emblem der Katzenkopf mit Sonnenbrille. Das Muster läuft bis an alle Bildkanten: kein Rand, keine runden Ecken, kein Tisch, kein Schatten. Auch daumennagelgroß sofort erkennbar.

7) mm-tisch.png – 1080 × 1920, Hochformat, ohne Transparenz: Tisch genau von oben. Dunkles Holz, darauf eine große runde Spielmatte in tiefem Petrolblau, in der Mitte vom warmen Licht einer Lampe beschienen. Die Matte ist ganz leer und ruhig. Nur ganz oben und ganz unten ragen ein paar Dinge ins Bild: eine Schale Popcorn, zwei Gläser Limo, ein paar Gummibärchen. Insgesamt so dunkel, dass bunte Karten darauf leuchten. Keine Karten, keine Figuren, nichts, was nach Casino aussieht.

8) mm-kachel.png – 1024 × 1024, ohne Transparenz, ohne Schrift: Titelbild am Spieltisch. Groß in der Mitte sitzt die Katze mit Sonnenbrille, hält grinsend ihre allerletzte Karte hoch (man sieht die Rückseite aus Bild 6) und reißt das Maul auf. Um sie herum wirbeln einfarbige Karten in Rot, Gelb-Orange, Violett und Grün ohne Zahlen und Zeichen. Dahinter starren der Gitarrist, das Skelett und die Waldfee entsetzt auf ihre viel zu vollen Kartenhände. Voller Schwung, lustig, auch klein sofort erkennbar.

9) mm-social.png – 1200 × 630, ohne Transparenz: Dieselbe Szene im Querformat. Rechts die Katze, die anderen und die wirbelnden Karten, links ruhiger dunkler Hintergrund mit dem großen Schriftzug „Mau-Mau“ in dicken, runden, verspielten Buchstaben, Farbverlauf von Gelb nach Orange mit dunklem Rand, passend zum Schriftzug in design/hitzkoepfe/hk-social.png. Auf dem ersten M sitzen zwei kleine Katzenohren. Darunter klein: „Setz dich dazu!“. Genau so geschrieben, sonst kein Text, alles mit Abstand zum Bildrand.

Prüfe am Ende: 9 PNG-Dateien mit genau diesen Namen im Ordner design/mau-mau/ auf dem Branch mau-mau, Bilder 1 bis 5 mit echter Transparenz, jedes Motiv vollständig in seinem Feld, und die Katze sieht überall gleich aus. Falls du nicht ins Repo schreiben kannst, gib mir stattdessen eine ZIP mit genau diesen Dateinamen.
```
