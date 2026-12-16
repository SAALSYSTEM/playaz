# NEONSCHWARM – Neon-Weltraum-Shooter

Stand: 16.12.2026 (90 Level) · Adresse: `/spiele/neonschwarm` · Spielstand: `localStorage` → `neonschwarm.v1` (Ton aus: `neonschwarm.muted`) · Kategorien: Action, Geschicklichkeit

Galaga-Prinzip mit modernem Aufbau: Alien-Formationen fliegen in Bögen ein, einzelne stürzen sich auf das Schiff, nach jeder Welle wählt man eins von drei Upgrades. Hochformat, Handy und Rechner.

## Spielen

- **Steuerung:** Finger irgendwo aufsetzen und ziehen, das Schiff folgt relativ (Faktor 1,3), der Finger verdeckt es also nicht. Geschossen wird automatisch. Am Rechner Pfeiltasten/WASD, Leertaste = Nova, P/Esc = Pause, 1–3 = Upgrade wählen.
- **Schild:** 3 Punkte, jeder Treffer kostet einen, danach 1,8 s Schutz. Kugeln in der Nähe verschwinden beim Treffer.
- **Nova:** lädt durch Abschüsse (Nova-Lader beschleunigt), Knopf unten rechts: alle Kugeln weg, 5 Schaden an allen Gegnern, 28 am Boss.
- **Overdrive:** seltene blaue Kapsel (4,5 % je Abschuss), 6,5 s fast doppelte Feuerrate.
- **Kombo:** Abschüsse innerhalb von 1,5 s zählen weiter, alle 8 steigt der Multiplikator (bis ×5). Abschuss im Sturzflug ×1,5.

## Gegner

| Art | Bild | Leben | Punkte | Verhalten |
|---|---|---|---|---|
| Libelle | cyan | 1 | 50 | Sturzflug in Schlangenlinie |
| Stachler | rot | 1 | 80 | Kamikaze, lenkt auf das Schiff |
| Krabbe | magenta | 3 | 120 | schießt gezielt (Formation und Sturzflug) |
| Panzerkäfer | grün | 6 | 200 | stürzt selten, Dreifachschuss ab mittlerer Stufe |

**Neu ab Sektor 4** (je Sektor einer, danach gemischt; Endlos ab Welle 11 alle 5 Wellen einer):

| Art | Grafik | Leben | Punkte | Verhalten |
|---|---|---|---|---|
| Schildkäfer | schild | 4 | 220 | Schild (5 × Panzerung) schluckt gerade Schüsse, schräge Fächerschüsse, Raketen und Nova gehen vorbei; Schildbalken über dem Gegner |
| Teiler | teiler | 3 | 150 | platzt in zwei schnelle Hälften (teilchen), die schräg nach unten schießen |
| Minenleger | minen | 3 | 160 | legt alle 3–4,6 s eine langsam fallende Mine (2 Treffer, 20 Punkte), Berührung kostet Schild |
| Phantom | phantom | 2 | 180 | verschwindet (0,6 s nicht zu treffen), ein Schimmer zeigt den Ort, taucht nah am Schiff im Sturzflug auf |
| Strahler | strahler | 5 | 250 | 1 s rote Warnlinie, dann 0,7 s senkrechter Strahl; höchstens zwei gleichzeitig, nur oben in der Formation |
| Brutmutter | brut | 8 | 300 | heilt abwechselnd Nachbarn (+30 %) und setzt zwei Brutdrohnen aus, die das Schiff verfolgen |

**Wächter** (Level x5, Endlos alle 5 Wellen) und **Boss** (Level x0, Endlos alle 10): Fächer, gezielte Salven, ab halber Energie Spirale; schickt Stachler als Eskorte. Der leuchtende Kern nimmt 1,6-fachen Schaden. Namen: Schwarmmutter, Vex-Königin, Kernkaiserin (Grafik boss), Frostkoloss und Frostkoloss Mk II (Sektor 4/5: Eisring aus großen, langsamen Splittern, Eskorte teils Teilerhälften), Sonnenschlund und Glutschlund (Sektor 6/7: schwenkender Glutstrahl aus dem Maul, Minen aus den Flanken), Thronwächterin und Schwarmthron (Sektor 8/9: Doppelspirale, Eskorte Brutdrohnen). Wächter = kleinere Version der Sektor-Bossgrafik. Endlos wechselt die vier Bossgrafiken ab.

## Upgrades

Fächerschuss (bis 5 Schüsse; Seitenschüsse treffen nur halb so hart), Schnellfeuer (5 Stufen, je −13 % Abstand), Plasma (+35 % Schaden je Stufe), Durchschlag (2), Drohne (2 Begleiter), Raketen (3, zielsuchend), Schild +1 (3), Reparatur (nur mit Schaden; bei 1 Schild immer im Angebot), Nova-Lader (2). Ist alles voll: Sternenstaub (+1.000).

**Der Schwarm wächst mit (seit 16.12.2026):** Jedes Upgrade (außer Reparatur/Sternenstaub) macht Sturzflüge, Schüsse und Bossfeuer 9 % häufiger, Bosse bekommen 6 % mehr Energie. Gegner sind gepanzert: Kampagne × (1 + Level-Stufe + 0,15 je Welle im Level), Endlos × (1 + 0,09 je Welle). Ab mittlerer Stufe schießen gelegentlich auch Libellen und Stachler. Vorher wurde das Spiel mit vielen Upgrades zu leicht (Feedback: „nur noch Feuerschüsse, keine Herausforderung“).

## Kampagne und Endlos

- 90 Level in 9 Sektoren (Orion-Rand, Nebel von Vex, Schwarmkern, Eisring von Kryos, Trümmerfeld, Sonnenkorona, Leerenriss, Kristallnebel, Schwarmthron), 2–4 Wellen plus Wächter/Boss. Level 1–30 unverändert; ab Level 31 setzt die Grundstufe bei 0,7 wieder ein und steigt bis 1,1, dafür kommen die neuen Gegner. Hintergrund je Sektor: Weltraum, Eis (4, 8) oder Glut (6, 9). Upgrades gelten nur im laufenden Level. Ab Level 8 Startausrüstung: je 7 Level ein Upgrade vor der ersten Welle (höchstens 5).
- Levelauswahl zeigt je Level Sterne und Bestwert; Herausforderung und Endedialog nennen den eigenen Bestwert im Level.
- Sterne: 3 ohne Treffer, 2 mit einem, sonst 1. Bonus am Ende: 500 je Schildpunkt, 2.000 ohne Treffer. Das nächste Level ist frei, sobald das vorige geschafft ist.
- Endlos: Wellen werden stetig schwerer (ab Welle 26 noch schneller und dichter), Rekord und beste Welle werden gespeichert. Das Menü zeigt Sterne, „Punkte Level“ (Summe der Level-Bestwerte) und „Rekord Endlos“.
- 16 Auszeichnungen (Menü), u. a. für Frostkoloss (Level 40), Sonnenschlund (60), Schwarmthron (90), 10 gebrochene Schilde in einem Level, alle 270 Sterne.
- Teilen/Herausfordern: `?l=Level&p=Punkte` bzw. `?r=Punkte&w=Welle`. Das Menü zeigt dann das Ziel mit „Annehmen“.

## Technik

| Datei | Inhalt |
|---|---|
| `public/spiele/neonschwarm.html` | Seite, Menüs, HUD, Dialoge, SEO |
| `public/spiele/neonschwarm/engine.js` | Regeln ohne DOM: fester 60-Hz-Takt, eigener Zufall mit Startwert, Level, Wellen, Bosse, Upgrades |
| `public/spiele/neonschwarm/game.js` | Leinwand (Neon-Glow über vorgezeichnete Sprites, additive Funken, Ringe, Wackeln), Steuerung, Ton, Spielstand, Teilen |
| `tools/neonschwarm-bot.mjs` | Prüf-Pilot (zielt und weicht aus), `node tools/neonschwarm-bot.mjs` zeigt alle 90 Level |
| `tools/neonschwarm-assets.py` | ChatGPT-Originale aus `design/neonschwarm/` und der Erweiterungs-ZIP `ChatGPT/Neonschwarm_Erweiterung.zip` (bleibt dort) → WebP, Kachel, Teilen-Vorschau |

Kein Zoomen auf dem iPhone: Nova löst schon beim Aufsetzen aus, Doppeltipp und Zwei-Finger-Gesten werden abgefangen.

Die Regeln sind deterministisch (gleicher Startwert + gleiche Eingaben = gleiches Spiel). Eine geprüfte Tagesrangliste („Tagesschwarm“) ließe sich wie bei Plumpsglas später ergänzen, ohne die Regeln umzubauen.

**Töne (Pixabay, vom Nutzer geliefert), einmalig mit ffmpeg geschnitten:** `musik.mp3` (Starfleet Command, normale Wellen), `boss-musik.mp3` (Star-Wars-Style Battle Music, Bosse), `laser.mp3` (Sci-Fi Blaster Shot, 0,3 s, gedrosselt), `explosion.mp3` (Explosion Sound Effect, 1,1 s), `treffer.mp3` (Massive Explosion 2, 2 s), `boss-explosion.mp3` (Nuclear Explosion, 4,5 s), `boss-anflug.mp3` (Massive Building), `powerup.mp3` (Video Game Power Up, 1,3 s). Gegnerschüsse und Raketen sind kurze erzeugte Töne.

**Grafiken (ChatGPT):** Schiff, vier Aliens, Boss, Weltraum (mit Spiegelbild nahtlos), Kachel, Teilen-Vorschau. Erweiterung: 6 Aliens + Mine, Teilerhälfte, Brutdrohne, 3 Bosse (Frostkoloss, Sonnenschlund, Schwarmthron), Hintergründe Eis und Glut (schon nahtlos).

Tests: `node --test tests/neonschwarm-sim.test.mjs && node --test --test-concurrency=1 tests/neonschwarm-browser.test.mjs` (Bildschirmfotos: `NEON_BILDER=1`).
