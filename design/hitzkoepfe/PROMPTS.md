# Hitzköpfe – Bildprompt für ChatGPT

Ein Prompt für alle 11 Bilder. ChatGPT legt sie direkt im Repo auf dem Branch `hitzkoepfe` unter `design/hitzkoepfe/` ab.

**Spielidee:** Würfelspiel für 4, 6, 8 oder 10 am Handy (Hochformat). Holzfiguren laufen übers Brett nach Hause. Wer auf einem besetzten Feld landet, wirft die andere Figur raus. Die fliegt in hohem Bogen zurück und kocht vor Wut. Eigener Name und eigenes Design; keine Marken- oder Produktnamen anderer Verlage in Titel, Text oder Schlagwörtern.

**Mitspielen:** Freunde per Link oder offene Spielersuche. Kommt 30 Sekunden lang niemand dazu, füllen NPCs die freien Plätze (als Computer gekennzeichnet). Verliert jemand die Verbindung, spielt ein NPC für ihn weiter, bis er zurück ist. Der Server würfelt. Kein Chat: Fremde sehen nur die Figur, geärgert wird mit Tomate, Torte und Wecker.

**Regeln je Tischgröße** (Dauer aus einer Simulation, zügig bis gemütlich gespielt):

| Spieler | Figuren | Weg | Würfelbecher | Dauer |
|---|---|---|---|---|
| 4 | 4 | Ring mit 40 Feldern, einmal ganz herum | 1 | 27 bis 45 Min. (mit 2 Figuren 8 bis 12) |
| 6 | 3 | Ring mit 48 Feldern, Haus gegenüber nach 24 bis 28 Feldern | 1 | 13 bis 25 Min. |
| 8 | 3 | Ring mit 48 Feldern, Haus gegenüber nach 22 bis 28 Feldern | 2 gleichzeitig | 9 bis 21 Min. |
| 10 | 3 | Ring mit 60 Feldern, Haus gegenüber nach 28 Feldern | 2 gleichzeitig | 16 bis 25 Min. |

Zum Vergleich: Klassisch gerechnet (4 Figuren, ganz herum, 10 Felder je Spieler) liegt eine 10er-Partie im Mittel bei über 13 Stunden, eine 8er bei rund 5, eine 6er bei gut anderthalb.

**Brett:** zeichnet das Spiel selbst, auf dem vorhandenen Holz (`public/spiele/muehle/img/brett-holz.webp`), damit die Feldzahl immer stimmt. Bei 10 Spielern sind Felder auf einem 390 Pixel breiten Handy rund 23 Pixel groß, die Figuren rund 5 Millimeter. Deshalb hat jede Figur Farbe **und** eigene Kopfbedeckung (Farbe allein reicht auch bei Rot-Grün-Schwäche nicht). Würfelaugen zeichnet ebenfalls das Spiel.

| Nr. | Datei | Format | Im Spiel |
|---|---|---|---|
| 1–5 | hk-figuren-1 … -5.png | 1536 × 1024, transparent, 4 × 2 | zehn Figuren: steht, jubelt, fliegt raus, kocht |
| 6 | hk-dinge.png | 1536 × 1536, transparent, 3 × 3 | Würfelbecher, leere Würfelseite, Häuschen, Wecker, NPC-Zeichen, Wurfsachen |
| 7 | hk-klatscher.png | 1536 × 1536, transparent, 2 × 2 | Tomate und Torte auf dem Bildschirm |
| 8 | hk-tisch.png | 1080 × 1920, ohne Transparenz | Untergrund im Spiel |
| 9 | hk-stube.png | 1080 × 1920, ohne Transparenz | Menü und Warteraum |
| 10 | hk-kachel.png | 1024 × 1024 | Kachel auf der Startseite, Titelbild |
| 11 | hk-social.png | 1200 × 630 | Teilen- und Einladungsvorschau |

```
Erstelle nacheinander 11 einzelne Bilder für das Browser-Brettspiel „Hitzköpfe“ (ab 6 Jahren, 4 bis 10 Spieler) und lege sie direkt im GitHub-Repo SAALSYSTEM/playaz auf dem vorhandenen Branch „hitzkoepfe“ im Ordner design/hitzkoepfe/ ab (PNG, genau die Dateinamen unten). Mach sonst nichts: keinen Code ändern, keine anderen Dateien anlegen oder löschen, nicht auf main pushen, keinen Pull Request.

Darum geht es: Ein Würfelspiel am Familientisch. Kleine Holzfiguren laufen übers Brett nach Hause. Wer auf einem besetzten Feld landet, wirft die andere Figur raus. Die fliegt in hohem Bogen zurück an den Anfang und kocht vor Wut. Alles ist frech und lustig, niemand tut sich weh.

Stil für alle Bilder, passend zu deinen Bildern für „Schneeballschlacht“ im selben Repo (design/schneeballschlacht/sb-tiere-1.png und sb-kachel.png): hochwertiger, weicher 2D-Cartoon, runde freundliche Formen, weiche dunkelbraune Konturen, sanft gemalte Schatten, kräftige Farben, warmes Lampenlicht von links oben. Holz so warm wie auf design/muehle/kachel.png. Eigenständiges Design, keine Ähnlichkeit mit bekannten Spielen, Spielfiguren oder Marken. Keine Schrift, keine Zahlen, keine Logos, kein Wasserzeichen. Nur Bild 11 bekommt Schrift.

Für die Bilder 1 bis 7 gilt: echter transparenter Alphakanal (kein Schachbrett, kein weißer Rand), kein Hintergrund, kein Boden, kein Schlagschatten. Jedes Motiv liegt mittig in seinem eigenen, gleich großen Feld mit mindestens 25 Pixel Abstand zum Feldrand. Nichts überlappt, nichts ist abgeschnitten.

Die zehn Figuren (für die Bilder 1 bis 5, 10 und 11): lackierte Spielkegel aus Holz mit breitem rundem Standfuß, kegelförmigem Körper, kurzen Ärmchen und ohne Beine. Der große runde Kopf ist aus hellem Naturholz und hat ein ausdrucksstarkes Comic-Gesicht. Kopf und Kopfbedeckung zusammen sind etwa halb so hoch wie die ganze Figur. Körper und Kopfbedeckung haben dieselbe kräftige Farbe. Im Spiel sind die Figuren nur etwa 5 Millimeter groß, deshalb muss man jede allein an Farbe und Umriss sofort erkennen: große, klare Kopfbedeckung, keine kleinteiligen Details.
- Rot (#E02B2B): Feuerwehrfrau mit großem Feuerwehrhelm und braunem Zopf
- Blau (#1B6FF0): Kapitän mit flacher Kapitänsmütze und braunem Backenbart
- Gelb (#FFD21C): Bauarbeiter mit rundem Bauhelm und Zahnlücke
- Grün (#2F9E44): Oma mit Filzhut, langer Feder, grauem Dutt und runder Brille
- Orange (#FF8A00): Junge mit verkehrt herum aufgesetzter Schirmmütze und Sommersprossen
- Lila (#A038C8): Zauberin mit hohem, spitzem Zauberhut
- Türkis (#1CC4C4): Taucher mit großer Taucherbrille auf der Stirn und Schnorchel
- Pink (#FF6BB3): Punkerin mit hohem pinkem Irokesenkamm statt Hut
- Weiß (#F7F4EC): Koch mit hoher, bauschiger Kochmütze und Zwirbelbart
- Schwarz (#2B2B36): Piratin mit breitem Dreispitz und Augenklappe

Aufbau der Bilder 1 bis 5: 1536 × 1024, transparent, Bogen mit 4 Spalten und 2 Reihen. Jede Reihe zeigt viermal genau dieselbe Figur, ganz zu sehen, von vorn und leicht von oben. Größe, Kopfgröße und Standhöhe sind in allen Feldern und auf allen fünf Bögen gleich. Spalte 1: steht ruhig da, freches Grinsen, Arme eng am Körper. Spalte 2: jubelt mit hochgerissenen Armen und strahlt, steht dabei auf dem Standfuß. Spalte 3: fliegt raus, ganze Figur um etwa 25 Grad nach rechts gekippt, Augen und Mund weit aufgerissen, Arme rudern, die Kopfbedeckung hebt ein kleines Stück ab. Spalte 4: kocht vor Wut, Kopf knallrot, Backen aufgeblasen, Augenbrauen zusammengezogen, Fäuste geballt, links und rechts schießt je ein weißes Dampfwölkchen mit klarer Kontur aus den Ohren.

1) hk-figuren-1.png – obere Reihe Rot, untere Reihe Blau.

2) hk-figuren-2.png – obere Reihe Gelb, untere Reihe Grün.

3) hk-figuren-3.png – obere Reihe Orange, untere Reihe Lila.

4) hk-figuren-4.png – obere Reihe Türkis, untere Reihe Pink.

5) hk-figuren-5.png – obere Reihe Weiß, untere Reihe Schwarz.

6) hk-dinge.png – 1536 × 1536, transparent, Bogen mit 3 Spalten und 3 Reihen. Oben: (1) Würfelbecher aus braunem Leder, steht aufrecht, leicht von oben gesehen, leer, (2) derselbe Becher zum Auskippen gekippt, Öffnung nach rechts unten, leer, (3) eine einzelne quadratische Würfelseite genau von oben, cremeweiß mit runden Ecken, völlig leer, ohne Punkte. Mitte: (4) kleines Holzhäuschen mit offener Tür, von vorn und leicht von oben, komplett in neutralem Hellgrau, weil das Spiel es einfärbt, (5) klingelnder Wecker mit zwei Glocken, Zifferblatt ohne Zahlen, (6) Kopf eines freundlichen kleinen Blechroboters. Unten: (7) reife Tomate, (8) Sahnetorte auf einem Pappteller, (9) kleiner bunter Blumenstrauß.

7) hk-klatscher.png – 1536 × 1536, transparent, Bogen mit 2 Spalten und 2 Reihen: oben zwei verschiedene zerplatzte Tomaten, unten zwei verschiedene zerplatzte Sahnetorten, als wären sie direkt vor dem Gesicht auf eine Glasscheibe geklatscht. In der Mitte dick und deckend, außen sternförmig verspritzt. Die Tomaten sind hellrot mit gelben Kernen und grünen Blättchen, eindeutig Gemüse. Jeder Klatscher füllt sein Feld fast ganz aus. Keine Glasscheibe, keine Risse.

Für die Bilder 8 und 9 gilt: 1080 × 1920, Hochformat, ohne Transparenz. Keine Figuren, keine Würfel, kein Spielbrett, die kommen später vom Spiel.

8) hk-tisch.png – dunkler Holztisch genau von oben mit dem warmen Lichtkreis einer Lampe. Die ganze Mitte ist leer und ruhig, dort liegt später das Brett. Nur ganz oben und ganz unten ragen ein paar Dinge vom Spieleabend ins Bild: eine Schale Salzbrezeln, zwei Gläser Limo, Kekse. Insgesamt so dunkel, dass ein helles Holzbrett darauf gut zu sehen ist.

9) hk-stube.png – gemütliches Spielzimmer am Abend. Obere Hälfte: Hängelampe, Regal mit bunten Spieleschachteln ohne Schrift, Fenster mit Sternenhimmel. Untere Hälfte: große, runde, leere Tischplatte, leicht von oben gesehen, ruhig und glatt. Dort erscheinen später die Mitspieler.

10) hk-kachel.png – 1024 × 1024, ohne Transparenz, ohne Schrift: Titelbild am Spieltisch. Gelb landet mit frechem Grinsen auf einem runden Feld eines hellen Holzbretts. Rot fliegt in hohem Bogen raus, groß und direkt auf den Betrachter zu, Kopf knallrot, Dampf aus den Ohren, Helm hebt ab. Klein dahinter lachen Blau, Lila und Weiß. Vorn rollt ein großer cremeweißer Würfel, oben genau sechs Punkte in zwei Dreierreihen. Voller Schwung, lustig, auch klein sofort erkennbar.

11) hk-social.png – 1200 × 630, ohne Transparenz: Dieselbe Szene im Querformat. Rechts Rot, Gelb, die lachenden Figuren und der Würfel, links ruhiger dunkler Hintergrund mit dem großen Schriftzug „Hitzköpfe“ in dicken, runden, verspielten Buchstaben, Farbverlauf von Gelb nach Orange mit dunklem Rand. Aus den beiden Punkten des ö steigt Dampf auf. Darunter klein: „Setz dich dazu!“. Genau so geschrieben, sonst kein Text, alles mit Abstand zum Bildrand.

Prüfe am Ende: 11 PNG-Dateien mit genau diesen Namen im Ordner design/hitzkoepfe/ auf dem Branch hitzkoepfe, Bilder 1 bis 7 mit echter Transparenz, und jede Figur hat überall dieselbe Farbe und Kopfbedeckung. Falls du nicht ins Repo schreiben kannst, gib mir stattdessen eine ZIP mit genau diesen Dateinamen.
```
