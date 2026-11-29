# Fischhafen – Bildprompts für ChatGPT

Reihenfolge einhalten: **zuerst Bild 1 (Hafenpinguin)**. Das fertige Bild 1 ist danach bei fast allen anderen Bildern die Stilreferenz.
Alle fertigen Dateien als PNG in `design/fischhafen/` legen und danach ausführen:

```sh
python3 tools/fischhafen-assets.py     # wandelt in WebP um und trägt die Bilder ins Spiel ein
node tools/fischhafen-cover.mjs        # Kachel + Teilen-Vorschau (Titel „Fischhafen“ in Fredoka wird automatisch gesetzt)
```

Fehlt ein Bild, zeichnet das Spiel weiter seinen eigenen Platzhalter. Beim Spielen wird kein Bilddienst gebraucht.

Referenzdateien im Repo:
- `design/eiszeit/04_tiere.jpg` – PlaySaal-Pinguine (Gesichtsform, Augen, Proportionen)
- `design/fischhafen/ref-layout.png` – Lageplan der Szene im Spiel (1080 × 1920)

| Nr. | Datei | Format | Zielpfad | anhängen |
|---|---|---|---|---|
| 1 | fh-pinguin.png | 1024 × 1024, transparent | design/fischhafen/ | design/eiszeit/04_tiere.jpg |
| 2 | fh-pinguin-lauf.png | 1024 × 1024, transparent | design/fischhafen/ | fh-pinguin.png |
| 3 | fh-pinguin-kurbel.png | 1024 × 1024, transparent | design/fischhafen/ | fh-pinguin.png |
| 4 | fh-gast.png | 1024 × 1024, transparent | design/fischhafen/ | fh-pinguin.png |
| 5 | fh-gast-winkt.png | 1024 × 1024, transparent | design/fischhafen/ | fh-gast.png |
| 6 | fh-hafen.png | 1024 × 1792 (9:16), ohne Transparenz | design/fischhafen/ | ref-layout.png + fh-pinguin.png |
| 7 | fh-winde.png | 1024 × 1024, transparent | design/fischhafen/ | fh-hafen.png |
| 8 | fh-winde-gross.png | 1024 × 1024, transparent | design/fischhafen/ | fh-winde.png |
| 9 | fh-tisch.png | 1024 × 1024, transparent | design/fischhafen/ | fh-hafen.png |
| 10 | fh-tresen.png | 1024 × 1024, transparent | design/fischhafen/ | fh-hafen.png |
| 11 | fh-fisch.png | 1024 × 1024, transparent | design/fischhafen/ | fh-hafen.png |
| 12 | fh-portion.png | 1024 × 1024, transparent | design/fischhafen/ | fh-hafen.png |
| 13 | fh-muenze.png | 1024 × 1024, transparent | design/fischhafen/ | fh-hafen.png |
| 14 | fh-feld-netz.png | 1024 × 1024, transparent | design/fischhafen/ | fh-winde-gross.png |
| 15 | fh-feld-band.png | 1024 × 1024, transparent | design/fischhafen/ | fh-portion.png |
| 16 | fh-social.png | 1536 × 1024 (Querformat), ohne Transparenz | design/fischhafen/ | fh-pinguin.png + fh-hafen.png |
| 17 | fh-kachel.png | 1024 × 1024, ohne Transparenz | design/fischhafen/ | fh-pinguin.png + fh-hafen.png |

---

## 1 · fh-pinguin.png – Hafenpinguin (Stilreferenz für alles Weitere)
Anhängen: `design/eiszeit/04_tiere.jpg`

```
Zeichne einen einzelnen freundlichen Hafenpinguin für ein illustriertes Kinderspiel. Übernimm Gesichtsform, große glänzende Augen, rosige Wangen, orangen Schnabel, orange Füße und die rundlichen Proportionen aus der angehängten PlaySaal-Pinguinreferenz (weicher, plüschiger 3D-Look wie dort). Er trägt eine petrolfarbene Wollmütze (#137A86) mit dickem gelbem Bommel (#FFD21C) und hält mit beiden Flossen einen kleinen leeren geflochtenen Tragekorb vor dem Bauch, leicht zur Blickrichtung versetzt. Zeige den ganzen Körper von leicht schräg oben in Dreiviertelansicht, nach rechts gewandt. Beide Füße stehen auf derselben Grundlinie. Klare Silhouette, weiche gemalte Formen, auch bei 64 Pixeln Höhe gut erkennbar. Quadratisches Bild 1024 × 1024, Figur mittig mit etwas Rand. Transparenter Hintergrund mit echtem Alphakanal. Keine Schrift, kein Boden, kein Schatten.
```

## 2 · fh-pinguin-lauf.png – Laufhaltung
Anhängen: `fh-pinguin.png`

```
Bearbeite die angehängte Figur: derselbe Hafenpinguin mit petrolfarbener Mütze, gelbem Bommel und leerem Tragekorb, jetzt mitten im Watschelschritt – der linke Fuß ist leicht angehoben, der Körper neigt sich ein wenig nach vorn, der Korb bleibt vor dem Bauch. Gleiche Größe, gleiche Blickrichtung nach rechts, gleiche Kamera und dieselbe Standlinie wie im Original. Transparenter Hintergrund mit echtem Alphakanal, 1024 × 1024. Keine Schrift, kein Boden, kein Schatten.
```

## 3 · fh-pinguin-kurbel.png – Arbeitshaltung an der Winde
Anhängen: `fh-pinguin.png`

```
Bearbeite die angehängte Figur: derselbe Hafenpinguin, jetzt in Arbeitshaltung, als würde er kräftig eine Kurbel drehen – beide Flossen nach vorn gestreckt, Körper leicht nach hinten gelehnt, fröhlich-angestrengter Blick. Der leere Tragekorb hängt an einem Riemen über der Schulter auf dem Rücken. Gleiche Größe, gleiche Kamera, dieselbe Standlinie, nach rechts gewandt. Transparenter Hintergrund mit echtem Alphakanal, 1024 × 1024. Keine Kurbel, keine Schrift, kein Boden, kein Schatten.
```

## 4 · fh-gast.png – wartender Gast
Anhängen: `fh-pinguin.png`

```
Zeichne im exakt gleichen Stil wie der angehängte Hafenpinguin einen zweiten, etwas kleineren Pinguin als Gast eines Fischstands: gelbe Wollmütze mit hellgelbem Bommel und roter Strickschal. Er wartet geduldig und freundlich, Flossen locker am Körper, ganzer Körper in Dreiviertelansicht von leicht schräg oben, nach links gewandt. Beide Füße auf einer Grundlinie. Transparenter Hintergrund mit echtem Alphakanal, 1024 × 1024. Keine Schrift, kein Boden, kein Schatten.
```

## 5 · fh-gast-winkt.png – Gast winkt
Anhängen: `fh-gast.png`

```
Bearbeite die angehängte Figur: derselbe Gast-Pinguin mit gelber Mütze und rotem Schal hebt jetzt eine Flosse hoch und winkt fröhlich, Schnabel offen wie beim Rufen. Gleiche Größe, gleiche Kamera, dieselbe Standlinie, nach links gewandt. Transparenter Hintergrund mit echtem Alphakanal, 1024 × 1024. Keine Sprechblase, keine Schrift, kein Boden, kein Schatten.
```

## 6 · fh-hafen.png – Hafenszene (nur Umgebung)
Anhängen: `ref-layout.png` und `fh-pinguin.png`

```
Illustriere einen gemütlichen Polarhafen für ein Kinderspiel im Hochformat 9:16 (1024 × 1792), im Malstil des angehängten Pinguins. Übernimm die Aufteilung exakt aus dem angehängten Lageplan: feste Kamera von leicht schräg oben; im oberen Teil tiefes türkisblaues Wasser mit viel freier ruhiger Fläche für einen Fischschwarm und den Bogen eines großen Netzes; die Uferkante verläuft genau wie im Lageplan diagonal von links unten (etwa auf halber Bildhöhe) nach rechts oben und ist mit einem dicken Holzbalken und ein paar verschneiten Pollern eingefasst. Darunter ein breiter, heller Holzkai aus Planken, die parallel zur Kante liegen. Am linken Ufer bleibt Platz für eine Netzwinde, in der Mitte für einen kurzen Laufweg, rechts für einen Ausgabetresen mit einer kleinen Warteschlange. Unten schließt eine niedrige Palisade aus verschneiten Holzpfählen ab. Warme Holztöne, etwas Schnee an den Rändern, zwei, drei kleine Eisschollen oben im Wasser, weiches Tageslicht. Male nur die Umgebung: keine Figuren, keine Fische, kein Netz, keine Winde, kein Tisch, kein Tresen, kein Förderband – die Objekte im Lageplan zeigen nur ihre spätere Position. Keine Schrift oder Bedienoberfläche.
```

## 7–15 · einzelne Spielobjekte (gleicher Grundprompt)
Anhängen: jeweils die in der Tabelle genannte Datei. `[OBJEKT]` durch den Text darunter ersetzen.

```
Zeichne für den Polarhafen aus der angehängten Stilreferenz genau ein freigestelltes Objekt: [OBJEKT]. Leicht erhöhte Dreiviertelansicht, Licht von links oben, klare Konturen und eine Form, die auf einem kleinen Handy sofort erkennbar ist. Zeige das vollständige Objekt mittig mit transparentem Rand, 1024 × 1024. Echter Alphakanal, keine Schrift, kein Boden, kein Schatten, keine weiteren Gegenstände.
```

- **7 · fh-winde.png:** eine kleine hölzerne Netzwinde auf zwei Holzböcken mit einer Trommel, auf der helles Tau aufgewickelt ist, rechts eine Kurbel mit rotem Griff, etwas Schnee auf den Pfosten
- **8 · fh-winde-gross.png** (Anhang: fh-winde.png): dieselbe Netzwinde, aber ausgebaut – breitere Trommel mit deutlich mehr Tau, ein petrolfarbenes Metallband um die Trommel und orange Schwimmer am aufgewickelten Netz; gleiche Kamera und Grundlinie
- **9 · fh-tisch.png:** ein niedriger Sortiertisch aus hellem Holz mit einer flachen eisblauen Wanne auf der Platte, quer von der Seite gesehen
- **10 · fh-tresen.png:** ein kleiner hölzerner Ausgabetresen, längs nach hinten verlaufend (schmal und lang wie im Lageplan), vorn ein petrolfarbenes Schild mit einem gemalten Fisch, Schnee auf der Kante, oben am hinteren Ende eine kleine Holzkasse
- **11 · fh-fisch.png:** ein einzelner kleiner silberblauer Fisch, genau von oben gesehen, Kopf nach oben zeigend, schlank wie ein Hering
- **12 · fh-portion.png:** eine korallfarbene Fischportion (Lachsfilet mit hellen Fettlinien), flach liegend, so dass sich mehrere gut stapeln lassen
- **13 · fh-muenze.png:** eine dicke goldgelbe Hafenmünze (#FFD21C) mit geprägtem kleinen Fisch, leicht schräg von vorn
- **14 · fh-feld-netz.png** (Anhang: fh-winde-gross.png): ein rundes, weit aufgespanntes Fischernetz mit orangen Schwimmern und zwei silbernen Fischen darin, dazu ein kleiner petrolfarbener Pfeil nach außen – als Symbol „größeres Netz“
- **15 · fh-feld-band.png** (Anhang: fh-portion.png): ein kurzes graues Förderband mit gelben Rollenenden, auf dem zwei korallfarbene Fischportionen liegen – als Symbol „Förderband“

## 16 · fh-social.png – Teilen-Vorschau (Titel setzt das Werkzeug)
Anhängen: `fh-pinguin.png` und `fh-hafen.png`

```
Male ein Titelmotiv für das PlaySaal-Kinderspiel Fischhafen im Stil der angehängten Bilder. Der kleine Hafenpinguin mit petrolfarbener Mütze und gelbem Bommel stemmt sich auf einem verschneiten Holzsteg gegen ein gebogenes, prall gefülltes Netz. Drei silberne Fische blitzen darin in der Morgensonne. Am kleinen Holztresen im Hintergrund winkt ein Gast-Pinguin mit gelber Mütze und rotem Schal. Türkises Wasser, goldgelbe Akzente, klare Silhouetten. Querformat 1536 × 1024. Platziere Pinguin und Netz mittig rechts. Lass das linke Drittel als ruhige dunkeltürkise Wasserfläche frei für einen später gesetzten Titel. Keine generierte Schrift, keine Logos, keine Benutzeroberfläche.
```

## 17 · fh-kachel.png – Spielekachel (quadratisch, ohne Schrift)
Anhängen: `fh-pinguin.png` und `fh-hafen.png`

```
Male dasselbe Motiv als quadratische Spielekachel 1024 × 1024 für ein Kinderspiel: der Hafenpinguin mit petrolfarbener Mütze und gelbem Bommel hält vorn links einen wackelnden Stapel korallfarbener Fischportionen im Korb, oben im türkisen Wasser ein rundes Netz voller silberner Fische, rechts daneben ein winkender Gast-Pinguin mit gelber Mütze und rotem Schal. Pinguin und Netz groß und mittig, damit beides auch bei 120 Pixeln noch erkennbar ist. Keine Schrift, keine Logos, keine Benutzeroberfläche.
```
