# Schneemann-Werkstatt – Spielgrafiken v2

51 statische Sprite-Motive sowie ein Spielhintergrund, ein Titelbild und eine Teilen-Vorschau für ein Kinder-Handyspiel ab 4 Jahren. Süßer, weicher 2D-Cartoon, dunkelblaue Konturen, Licht von oben links. Sprite-PNGs haben einen echten Alphakanal; Hintergrund und Marketingbilder sind vollflächig.

## Inhalt

| Sheet | Motive | Raster | Größe |
| --- | ---: | --- | --- |
| 01_schneemann | 9 | 3 × 3 | 1536 × 1536 px |
| 02_huete | 9 | 3 × 3 | 1536 × 1536 px |
| 03_kleidung | 9 | 3 × 3 | 1536 × 1536 px |
| 04_zubehoer | 9 | 3 × 3 | 1536 × 1536 px |
| 05_tierfreunde | 6 | 3 × 2 | 1536 × 1024 px |
| 06_belohnungen_menue | 9 | 3 × 3 | 1536 × 1536 px |

- `sheets/`: sechs fertige Sprite-Sheets. Jedes Rasterfeld ist 512 × 512 px groß. Reihenfolge von links nach rechts, dann von oben nach unten, wie bestellt.
- `sprites/`: alle 51 Motive zusätzlich als einzelne, zugeschnittene PNGs mit 4 px transparentem Rand.
- `metadata/`: JSON-Atlasdatei pro Sheet, mit Frame-Rechtecken und Größen.
- `manifest.json`: vollständige Liste, Dateipfade, Reihen und Spalten sowie sichtbare Bildgrößen.
- `prompts/`: verwendete Bildbeschreibungen zur späteren Fortführung des Stils.
- `backgrounds/dorfplatz_nachmittag_2x3.png`: hochformatiger Spielhintergrund, 1024 × 1536 px. Freie Schneefläche in der Mitte und in der unteren Hälfte.
- `marketing/titelbild_1x1.png`: quadratisches Titelmotiv mit Schneemann, Hase und Pinguin, 1254 × 1254 px, ohne Text.
- `marketing/teilen_vorschau_3x2.png`: Teilen-Vorschau mit Schneemann, Fuchs und Eisbär, 1536 × 1024 px, mit dem Schriftzug „Schneemann-Werkstatt“.

## Neu in v2

Das neue 3×3-Sheet enthält ein geschlossenes Geschenk, ein geöffnetes Geschenk mit Funkeln, eine Schneeflocken-Münze, einen goldenen Stern, einen grauen Bewertungsstern, ein blaues Sammelalbum, eine glitzernde Schneeflocke, einen Pokal und eine Fotokamera.

Zusätzlich enthalten sind der Dorfhintergrund und die beiden Marketingbilder. Die erneut angefragten sechs Wintertierfiguren sind bereits vollständig in `05_tierfreunde` enthalten. Die identische doppelte Hintergrundbeschreibung wurde als ein Motiv umgesetzt.

## Import ins Spiel

Einzel-PNGs können direkt als Bilder geladen werden. Alternativ die Sheets verwenden und entweder feste 512-px-Felder ausschneiden oder die JSON-Frames aus `metadata/` auslesen. JSON-Koordinaten beginnen links oben, X nach rechts und Y nach unten.

Die Frame-Rechtecke entsprechen den zugeschnittenen Einzel-PNGs. `spriteSourceSize` beschreibt ihre Position im ursprünglichen 512-px-Feld; `sourceSize` ist dieses Feld. Der Pivot ist jeweils die Feldmitte. Diese Koordinaten dienen dem Grafikimport; konkrete Andockpunkte und Ebenen beim Zusammenbauen werden im Spiel festgelegt.

Die sichtbaren Schneekugelbreiten betragen 320, 240 und 176 px, also 100 : 75 : 55. Hüte, Gesichtsteile und Kleidung sind auf diese Referenzgrößen skaliert. Beim Skalieren eines fertigen Schneemanns alle Teile gemeinsam skalieren.

Empfohlene Ebenen von hinten nach vorn: Umhang → Ast-Arme → Schneekugeln → Kleidung/Schal → Gesicht und Knöpfe → Hut → gehaltenes Zubehör. Je nach Kombination kann eine andere Ebene sinnvoll sein.

Augenpaar, Mund und Knopfgruppe sind jeweils ein Sprite. Tierfreunde sind jeweils eine einzelne Ganzkörperpose; die winkende Haltung ist statisch, ohne Animationsframes.

## Erweiterungen

Weitere Bildgruppen als neue Sheets und neue Sprite-Dateien ergänzen. Bestehende IDs und Dateinamen beibehalten, damit Verweise im Spiel gültig bleiben. Manifest und Atlasdateien bei jeder Erweiterung aktualisieren. Das Paket enthält den vollständigen Stand v1 und die Ergänzungen aus v2. Alle bisherigen 42 Einzel-Sprites sind bytegenau erhalten.

## Exportprüfung

Sechs PNG-Sheets und 51 nichtleere Einzel-PNGs. Echte Alpha-Transparenz, vollständig transparente Rasterränder und keine überlappenden Felder. Die drei zusätzlichen vollflächigen Bilder sind ebenfalls PNGs. Alle PNGs wurden eingelesen und die Abmessungen geprüft. Bilder wurden mit der integrierten Bildgenerierung erstellt; Zuschnitt, Skalierung und Rasterexport erfolgten anschließend für den Spieleimport.
