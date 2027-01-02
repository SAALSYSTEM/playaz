// Texte je Spiel für „Über das Spiel“ und die Themenseiten. EINE Zeile je Spiel; Name, Bild und Kategorien kommen aus der Kachel in public/index.html.
// ab = Altersangabe (nur wenn das Spiel selbst eine nennt), spieler = Anzeige, text = So geht's in zwei, drei Sätzen.
// Nach Änderungen: node tools/seo.mjs
const ALLEIN = '1 Spieler', BRETT = '1 gegen den Computer oder 2 an einem Gerät';
const s = (text, spieler = ALLEIN, ab = null) => ({ text, spieler, ab });

export const SPIELE = {
  'mau-mau': s('Du legst Karten mit gleicher Farbe oder gleichem Wert ab und willst als Erster keine mehr haben. Bei einer Sieben zieht der Nächste zwei Karten, bei einer Acht setzt er aus, beim Buben wünschst du dir eine Farbe. Das Kartendeck ist ein eigenes: Herz ist eine Rockband, Karo ein Rennteam, Pik eine Gruselbande, Kreuz eine Waldbande. Vergisst jemand sein „Mau“, tippst du schnell auf die Katze und ertappst ihn. Am Tisch sitzen zwei bis sechs: Freunde kommen per Link dazu, in der offenen Runde spielst du gegen echte Leute ohne Chat und ohne Namen, freie Plätze übernehmen Computer.', '1 bis 6 Spieler, live auf mehreren Geräten oder gegen Computer', 6),
  'guten-rutsch': s('Köln ist so tief verschneit, dass die Straßen zu Rutschbahnen werden. Du lenkst Pinguin Pitter mit dem Finger durch Ehrenfeld, die Altstadt, am Dom vorbei und über den Rhein, sammelst Kamelle, springst über Kuppen und weichst Schneemännern aus, denn der Räumdienst ist dir auf den Fersen. Jeden Tag rutschen alle dieselbe Strecke, und per Link forderst du Freunde heraus.', ALLEIN, 6),
  'hitzkoepfe': s('Du würfelst, bringst deine Figuren aufs Feld und führst sie als Erster in dein Haus. Triffst du dabei eine fremde Figur, fliegt sie in hohem Bogen zurück an ihren Anfang. Am Tisch sitzen 4, 6, 8 oder 10: Freunde kommen per Link dazu, in der offenen Runde spielst du gegen echte Leute ohne Chat und ohne Namen, freie Plätze übernehmen Computer.', '1 bis 10 Spieler, live auf mehreren Geräten oder gegen Computer', 6),
  'schneeballschlacht': s('Du stehst hinter deiner Schneemauer, formst Schneebälle, duckst dich und wirfst gerade, im Bogen oder hoch über die Mauer. Im Turnier warten sechs Tiere in 18 Duellen, dazu gibt es eine Endlos-Runde. Oder du schickst einen Link und spielst live gegen einen Freund, Handy gegen Handy, ohne Chat und ohne Namen.', '1 Spieler oder 2 live auf zwei Geräten', 6),
  'ausgestochen': s('Du rollst den Teig aus, drehst und schiebst Plätzchenformen dicht an dicht und stichst sie aus. Dann kommen die Plätzchen goldgelb aus dem Ofen und werden mit Guss und Streuseln verziert. 24 Bestellungen mit 18 Formen, dazu jeden Tag ein Tagesteig, der für alle gleich ist.', ALLEIN, 6),
  'schornstein-post': s('Der Weihnachtsmann fliegt mit dem Schlitten über verschneite Dächer, du lenkst mit dem Finger und wirfst das passende Geschenk in den Schornstein. Bei jedem Treffer geht am Haus die Lichterkette an. 24 Türchen in vier Welten, dazu eine Endlos-Nacht.', ALLEIN, 6),
  'tiefflug': s('Du fliegst mit einem Rettungsjet durch die Fjorde von Ikarus. Triff in 80 Sekunden mindestens 12 von 24 Energieringen und weiche roten Minen aus, um das Sprungtor für die letzte Fähre zu öffnen. Steuere mit dem Finger, der Maus oder den Pfeiltasten.'),
  'schraeglage': s('Du steuerst Geländewagen, Monstertruck und LKW nur mit Gas und Bremse über Hügel, Wippen und Brücken. In der Luft entscheidet dein Gefühl, ob das Fahrzeug auf den Rädern landet. 60 Level mit Goldzeiten.'),
  'linke-spur': s('Nachts auf der Autobahn: Überhole möglichst knapp, halte die Kombo und bring das Auto heil durch die Baustellen. Mit den Münzen tunst und lackierst du deinen Wagen in der Garage.'),
  'hochstapler': s('Tippe im richtigen Moment und setz jedes Stockwerk genau auf das darunter. Was übersteht, wird abgesägt. Drei genaue Treffer in Folge geben sogar Fläche zurück.'),
  'schwindelfrei': s('Eine Kugel rollt von allein über Stahlträger hoch über der Stadt. Ein Tipp wechselt die Richtung, daneben geht es nur nach unten.'),
  'richtfest': s('Ein Rollenspiel im Stil alter Handheld-Spiele: Fange zwölf Baumonster auf der Baustelle, trainiere dein Team und hol dir in der Baumeister-Arena drei Orden.'),
  'eiszeit': s('Die Pinguine knacken das Eis, du machst daraus Erdbeereis und verkaufst es an Eisbärbabys, Robben und Babymammuts. Mit den Münzen baust du deine Eiswelt aus. Gelaufen wird einfach mit dem Finger.'),
  'stellwerk': s('Als Fahrdienstleiter stellst du Weichen und ziehst Signale, damit jeder Zug am passenden Ziel ankommt. Drei Störungen beenden die Schicht, ein Zusammenstoß sofort. 30 Stellwerke.'),
  'blitzduell': s('Zwei Leute, zwei Geräte, fünf kurze Runden in Echtzeit: Reaktion, Gedächtnis, Tempo, Adlerauge und Zeitgefühl. Du erstellst einen Raum und schickst den Link oder den sechsstelligen Code weiter. Eine Partie dauert etwa zwei Minuten.', '2 Spieler live auf zwei Geräten'),
  'blindgekritzelt': s('Du zeichnest 15 Sekunden lang, aber deine Linie verschwindet sofort. Danach siehst du dein Werk und kannst es in eine private Galerie stellen. Freunde bekommen per Link dasselbe Motiv und stimmen ab.', 'Allein oder bis zu 30 Bilder in einer Galerie'),
  'kopfgleich': s('Beantworte sieben verrückte Fragen und schick den Link weiter. Wer mitmacht, sieht sofort, wie viele Antworten übereinstimmen. Ihr müsst nicht gleichzeitig online sein.', 'Paare, Freunde und Gruppen, zeitversetzt'),
  'riffbande': s('Verbinde mindestens drei gleiche Meerestiere mit dem Finger. Schließt du die Kette zum Ring, sammelst du alle Tiere dieser Art auf einmal. 24 Riffe mit begrenzten Zügen, aber ohne Zeitdruck.'),
  'glibber': s('Zieh den Schleim-Glibber mit dem Finger durch eine offene Welt. Er frisst alles, was kleiner ist als er: erst Blumen, dann Pilze, Büsche, Bäume, Häuser und am Ende eine Wolke. Es gibt kein Game-over.', ALLEIN, 4),
  'neonschwarm': s('Dein Raumschiff folgt dem Finger und feuert von selbst. Nach jeder Alien-Welle wählst du eins von drei Upgrades. 90 Level mit Bossen, danach wartet der Endlosmodus.'),
  'kaperkurs': s('Zurückziehen, zielen, loslassen: So feuerst du deine Schiffskanone ab. Wind und Seegang mischen mit, gegnerische Kugeln wehrst du durch Antippen ab. Nach jedem Sieg suchst du dir eine Beute aus.'),
  'rote-welle': s('Ein Tipp auf eine Straße schaltet ihre Ampel. Lass alle Autos über die verschneite Kreuzung, ohne dass es kracht oder jemand zu lange wartet. Im Tagesverkehr fahren für alle dieselben Autos.'),
  'plumpsglas': s('Lass Tiere ins Glas fallen. Berühren sich zwei gleiche, wird daraus das nächstgrößere, vom Küken bis zum Einhorn. Schluss ist, wenn das Glas überläuft. Im Tagesglas bekommen alle dieselben Tiere.'),
  'schneemann-werkstatt': s('Rolle Schneekugeln mit dem Finger groß, stapele sie und schmücke deinen Schneemann mit Mütze, Möhre, Schal oder Besen. Die Tierfreunde haben Bildwünsche, die vorgelesen werden. Kein Zeitlimit und kein Scheitern.', ALLEIN, 4),
  'fischhafen': s('Führe den Hafenpinguin mit dem Finger: Netz auswerfen, Fische holen, den wackelnden Stapel zum Tresen tragen. Mit den Münzen kommen ein größeres Netz, ein Förderband und weitere Tresen dazu. Kein Zeitdruck.', ALLEIN, 4),
  'neon-coast': s('Schnapp dir Geldkoffer, häng die Polizei ab und bring die Beute ins Versteck. Je länger du nicht sicherst, desto mehr ist der nächste Koffer wert, aber auch die Fahndung wird härter. Gesteuert wird mit Lenkleiste, Gas und Handbremse.'),
  'gleich-gleich': s('Karten aufdecken und Paare finden, die Kartennamen werden vorgelesen. Dein Kind spielt allein, gegen Fuchs Fiete oder mit dir zusammen an einem Gerät. 60 Level mit drei bis acht Paaren.', '1 allein, gegen Fuchs Fiete oder 2 an einem Gerät', 4),
  'leuchtpfad': s('Glühwürmchen Lumi zeigt einen leuchtenden Weg über die Trittsteine, dann gehen die Lichter aus. Dein Kind läuft den Weg aus dem Gedächtnis nach. Bei einem falschen Stein wird er einfach noch einmal gezeigt.', ALLEIN, 4),
  'neunmalklug': s('Sudoku mit Notizen, Tipps und vier Stufen von Leicht bis Experte. Jedes Rätsel ist eindeutig und ohne Raten lösbar. Jeden Tag gibt es außerdem ein Tages-Sudoku, das für alle gleich ist.'),
  'tuff-tuff-land': s('Male Gleise mit dem Finger, Kurven und Weichen entstehen von selbst. Dann setzt dein Kind Bahnhöfe, Bäume und Häuser, und der Zug bringt Fahrgäste von Bahnhof zu Bahnhof.', ALLEIN, 4),
  'putt-profi': s('Finger zurückziehen, zielen, loslassen: 3D-Minigolf auf 162 Bahnen mit Burg, Tunneln und Windmühle. Sterne gibt es für Par und besser. Die Tagesrunde ist für alle gleich.'),
  'schattenschritt': s('Du ziehst Feld für Feld, danach ziehen die Skelett-Wachen. Rote Felder zeigen, was sie sehen. Schleich dich vorbei, nutze Schatten und hol den Schlüssel. 24 Rätsel-Level.'),
  'letzte-bastion': s('Dein Held steht in der Mitte, Skelette stürmen aus drei Toren. Tippe in ihre Richtung, um zuzuschlagen. Nach jeder Welle wählst du eine von drei Verstärkungen.'),
  'kerkerlauf': s('Dein Held rennt von selbst: Wische zum Ausweichen, nach oben zum Springen und tippe, um Skelette zu besiegen. Mit dem Gold schaltest du neue Helden frei.'),
  'tier-ski': s('Hase, Fuchs, Pinguin oder Bär fahren von selbst bergab. Dein Kind lenkt, duckt sich unter Ästen und springt über Schanzen. Mit den Münzen kommen neue Tiere dazu.', ALLEIN, 5),
  'tiertrumpf': s('Lege eine Karte mit gleicher Farbe oder gleichem Tier ab. Wer zuerst keine Karten mehr hat, gewinnt gegen Fuchs Fiete. Drei Regelstufen, kein Zeitdruck.', '1 gegen Fuchs Fiete', 4),
  'sternenfahrt': s('Das Auto fährt von allein, dein Kind wechselt nur die Spur: mit zwei Tasten oder durch Wischen. Sterne sammeln, Hütchen ausweichen. Eine Berührung macht nur „Hoppla!“, ein Game-over gibt es nicht. 50 Level.', ALLEIN, 5),
  'hexis-zaubersuppe': s('Hexe Hexi braucht Zutaten nach einem Bildrezept. Dein Kind zählt bis drei, zieht alles in den Kessel und verzaubert am Ende Kater Kasimir. Eine falsche Zutat macht nur „Puff!“.', ALLEIN, 5),
  'sternenpups': s('Tippe eine erreichbare Wolke an, und das kleine Einhorn pupst sich mit Sternenstaub hinüber. 50 Level mit Zauberstab, Regenbogen und Schmetterlings-Taxi. Es kann nicht abstürzen und hat alle Zeit der Welt.', ALLEIN, 4),
  'ab-in-den-stall': s('Male mit dem Finger einen Weg vom Tier zu seinem Zuhause. Küken, Ferkel, Kälbchen und Fohlen laufen ihn dann entlang. Mit Bach, Brücken und Gattern, aber ohne Scheitern.', ALLEIN, 4),
  'schach': s('Schach mit allen Regeln: Rochade, en passant, Umwandlung, Matt und Remis. Du spielst gegen drei verschieden starke Computergegner oder zu zweit an einem Gerät.', BRETT),
  'halma': s('Bring deine 19 Steine auf dem 16×16-Brett als Erster in die gegenüberliegende Ecke. Sprungketten bringen dich am schnellsten voran. Drei Computerstufen oder zu zweit an einem Gerät.', BRETT),
  'backgammon': s('Würfeln, ziehen, schlagen, abtragen: der Klassiker im Hochformat fürs Handy. Du spielst gegen drei verschieden starke Computergegner oder zu zweit an einem Gerät.', BRETT),
  'dame': s('Dame auf dem 8×8-Brett mit Schlagpflicht, Mehrfachsprung und fliegender Dame. Drei Computergegner von gemütlich bis meisterlich oder zu zweit an einem Gerät.', BRETT),
  'muehle': s('Setzen, ziehen, Mühle schließen, Stein wegnehmen. Du spielst gegen Opa Willi, Tante Gisela oder Professor Mühlberg oder zu zweit an einem Gerät. Züge lassen sich zurücknehmen.', BRETT),
  'kruemel': s('Ein Jump’n’Run mit der Maus Krümel: Kochlöffel-Leitern hochklettern, Krümel sammeln, Kätzchen ausweichen. Käse macht groß, Minze macht klein. 110 Level in 12 Welten, nach einem Sturz geht es am letzten Fähnchen weiter.'),
  'ausfahrt-frei': s('Schiebe die Fahrzeuge auf dem Bauhof hin und her, bis der Betonmischer zur Ausfahrt kommt. Jedes fährt nur in Längsrichtung. 30 Level und jeden Tag ein neues Rätsel für alle.'),
  'leitungschaos': s('Tippe Rohrstücke an und drehe sie, bis das Wasser vom Hydranten zu allen Häusern fließt. 30 Level und jeden Tag ein neues Rätsel für alle.'),
  'dartfieber': s('Zwei Tipps pro Wurf: erst die Seite stoppen, dann die Höhe. Der Wind schiebt mit. Goldene Bonusziele geben drei zusätzliche Pfeile. Die Tageschallenge ist für alle gleich.'),
  'papierpilot': s('Wirf den Papierflieger vom Dach und lenke ihn durch Ringe und Aufwinde, vorbei an Bäumen und Türmen. Es zählt die Weite. Jeden Tag gibt es eine neue Strecke für alle.'),
  'punktlandung': s('Ein Zeiger kreist um einen Ring. Tippe genau dann, wenn er im Zielfeld ist. Jeder Treffer macht ihn schneller und das Ziel kleiner, ein Fehler beendet den Lauf.'),
  'seitenwechsel': s('Ein Finger, eine Regel: Tippe, um die Wand zu wechseln, und weich den Stacheln aus. Jeden Tag fahren alle denselben neuen Kurs.'),
  'wasser-marsch': s('Finger halten, und das Wasser spritzt genau dorthin. Sind alle Feuer gelöscht, holt die Drehleiter die Katzen vom Dach und aus den Fenstern. 25 Level ohne Zeitdruck und ohne Scheitern.', ALLEIN, 4),
  'jungle-runner': s('Wische dich durch den Dschungel: über Baumstämme springen, unter Ästen durchrutschen, Nashorn, Elefant und Affe ausweichen. 30 Level in fünf Welten und ein Endlosmodus.'),
  'turmschicht': s('Retro-Arcade in Pixelgrafik: Brich aus einem Stahlturm aus, schalte Leitern mit Hebeln um und häng die Jäger ab. 30 Level in zwei Bestzeit-Modi.'),
  'dino-leiterhelden': s('Lauf mit dem kleinen Dino über Leitern nach oben, sammle seine drei Freunde ein und bring sie ins Baumhaus. Nach und nach kommen Rutschen, Ballons und Zauberhöhlen dazu. 210 Level.', ALLEIN, 4),
  'geisterschloss': s('Du läufst in Ich-Perspektive durch 20 dunkle Schlossflure, sammelst Knoblauch und vertreibst damit Geister, Hexen und Spinnen.'),
  'kristallrausch': s('Grabe dich durch 20 Höhlen, sammle genug Kristalle und erreiche rechtzeitig den Ausgang. Vorsicht: Untergrabene Felsbrocken fallen.'),
  'mysupermarkt': s('Aus einem kleinen Laden wird ein 3D-Supermarkt: Ware liefern, Regale füllen, Kunden bedienen, Mitarbeiter einstellen und den Onlineversand aufbauen. 20 Meilensteine.'),
  'sprungsebi': s('Spring mit Sebi immer weiter nach oben, bevor das Hochwasser ihn einholt. Sprungfedern, bewegliche Plattformen und Jetpacks helfen. 30 Level.'),
  'zahlensturm': s('Lenke deine Gruppe durch Rechentore: Plus, Mal, Minus und Geteilt ändern sofort ihre Größe. Wer im Kopf schneller rechnet, steht am Ende mit mehr Figuren vor dem Boss. 20 Level.'),
  'hau-die-kakerlake': s('Triff die Cartoon-Kakerlaken mit dem Spielzeughammer, bevor sie die freien Sitze im Parlament besetzen. Treffer in Folge geben Kombos bis ×3. 30 Level und eine Dauersitzung.'),
  'sondengaenger': s('Geh mit dem Metalldetektor über Äcker, Burghänge und Römerlager. Deute die Signale, orte den Fund, grabe ihn aus und säubere ihn. Jeden Tag gibt es ein neues Feld.'),
  'stammvoelker': s('Mach aus zwölf Überlebenden ein Volk: Bäume fällen und nachpflanzen, Hütten bauen und Holz, Stein und Nahrung im Blick behalten.'),
  'anbiss': s('Angeln am Moorsee mit Pose, Grundmontage oder Spinnköder. Zwölf Fischarten beißen je nach Tageszeit und Wetter unterschiedlich, im Drill zählt das Gefühl für die Bremse.')
};

// Seitentitel und Beschreibung, wo die Spielseite selbst nur den Namen nennt. Überschreibt <title> und (falls gesetzt) die Beschreibung,
// nicht den Text geteilter Links. Bewusst ohne KOPFGLEICH, Blitzduell, Blind gekritzelt und Riffbande (laufende Tests).
export const META = {
  'anbiss': ['Anbiss: Angelspiel in 3D, kostenlos im Browser | PlaySaal'],
  'eiszeit': ['Eiszeit: 3D-Pinguinspiel für Kinder, kostenlos | PlaySaal'],
  'hochstapler': ['Hochstapler: Turm bauen, Stockwerke stapeln | PlaySaal', 'Turmbau-Spiel mit einem Finger: Setz jedes Stockwerk genau auf das darunter. Was übersteht, wird abgesägt. Kostenlos im Browser, ohne Anmeldung.'],
  'linke-spur': ['Linke Spur: 3D-Autobahnrennen im Browser | PlaySaal', '3D-Autobahnrennen bei Nacht: knapp überholen, Kombos halten, Baustellen überstehen und das Auto in der Garage tunen. Kostenlos und ohne Anmeldung.'],
  'richtfest': ['Richtfest: Monster fangen im Retro-Rollenspiel | PlaySaal', 'Retro-Rollenspiel auf der Baustelle: Fange zwölf Baumonster, trainiere dein Team und hol dir in der Arena drei Orden. Kostenlos im Browser.'],
  'schwindelfrei': ['Schwindelfrei: 3D-Kugelspiel mit einem Finger | PlaySaal', 'Eine Kugel rollt über Stahlträger hoch über der Stadt. Ein Tipp wechselt die Richtung. 3D-Geschicklichkeitsspiel, kostenlos und ohne Anmeldung.'],
  'sondengaenger': ['Sondengänger: Schatzsuche mit Metalldetektor | PlaySaal'],
  'sprungsebi': ['SprungSebi: Jump’n’Run gegen das Hochwasser | PlaySaal', 'Spring immer weiter nach oben, bevor das Hochwasser dich einholt. 30 Level mit Sprungfedern und Jetpacks, kostenlos und ohne Anmeldung.'],
  'stammvoelker': ['Stammvölker: Aufbauspiel in 3D im Browser | PlaySaal'],
  'stellwerk': ['Stellwerk: Weichen stellen als Fahrdienstleiter | PlaySaal'],
  'schraeglage': ['SCHRÄGLAGE: Physik-Fahrspiel mit 60 Leveln | PlaySaal'],
  'zahlensturm': ['ZAHLENSTURM: Kopfrechnen-Spiel als 3D-Lauf | PlaySaal'],
  'mysupermarkt': ['MySupermarkt: Supermarkt-Spiel in 3D | PlaySaal'],
  'turmschicht': ['Turmschicht: Retro-Kletterspiel mit 30 Leveln | PlaySaal'],
  'kruemel': ['Krümel – Die große Käsejagd: Jump’n’Run | PlaySaal'],
  'glibber': ['Glibber – Friss dich groß! Spiel für Kinder ab 4 | PlaySaal'],
  'neunmalklug': ['Neunmalklug: Sudoku online, jeden Tag neu | PlaySaal'],
  'muehle': ['Mühle online: gegen Computer oder zu zweit | PlaySaal'],
  'dame': ['Dame online: gegen Computer oder zu zweit | PlaySaal'],
  'schach': ['Schach online: gegen Computer oder zu zweit | PlaySaal'],
  'backgammon': ['Backgammon online: gegen Computer oder zu zweit | PlaySaal'],
  'halma': ['Halma online: gegen Computer oder zu zweit | PlaySaal']
};

// Eigene Themenseiten. Auswahl bewusst von Hand. Casino-Spiele haben keine Kachel und stehen auf keiner davon (nur per direktem Link, noindex).
const K4 = ['dino-leiterhelden', 'gleich-gleich', 'schneemann-werkstatt', 'wasser-marsch', 'tuff-tuff-land', 'ab-in-den-stall', 'sternenpups', 'tiertrumpf', 'leuchtpfad', 'fischhafen', 'glibber'];
export const THEMEN = [
  {
    pfad: 'kinderspiele', kurz: 'Kinderspiele', kinder: true,
    titel: 'Kostenlose Kinderspiele ohne Werbung und Anmeldung | PlaySaal',
    beschreibung: '24 kostenlose Kinderspiele fürs Handy, Tablet und den PC. Ohne Werbung, ohne Anmeldung, ohne Käufe. Mit klarer Altersangabe ab 4, ab 5 und ab 6 Jahren.',
    h1: 'Kinderspiele ohne Werbung',
    intro: 'Diese kostenlosen Kinderspiele öffnest du im Browser und gibst das Handy weiter. Es gibt keine Werbung, keine Käufe und keine Anmeldung. Die Spiele ab 4 sind bewusst einfach gehalten und lassen sich meist mit einem Finger bedienen.',
    gruppen: [
      { titel: 'Ab 4 Jahren', text: 'Große Flächen, einfache Gesten und kein Zeitdruck.', spiele: K4 },
      { titel: 'Ab 5 Jahren', text: 'Etwas mehr Tempo oder erste Zahlen.', spiele: ['sternenfahrt', 'hexis-zaubersuppe', 'tier-ski'] },
      { titel: 'Ab 6 Jahren', text: 'Lenken, zielen, würfeln, Karten legen und im richtigen Moment tippen.', spiele: ['mau-mau', 'guten-rutsch', 'hitzkoepfe', 'schneeballschlacht', 'schornstein-post', 'ausgestochen'] },
      { titel: 'Für etwas geübtere Kinder', text: 'Hier braucht es mehr Geschick oder Planung. Spiel die erste Runde am besten zusammen.', spiele: ['kruemel', 'eiszeit', 'plumpsglas', 'riffbande'] }
    ],
    fragen: [
      ['Kosten die Spiele etwas?', 'Nein. Es gibt keine Käufe, keine Abos und keine Werbung. Münzen und Sterne verdient dein Kind nur im Spiel.'],
      ['Braucht mein Kind ein Konto?', 'Nein. Der Fortschritt bleibt im Browser des Geräts gespeichert. Ein freiwilliges Konto ist erst ab 16 Jahren möglich.'],
      ['Welches Spiel passt für den Anfang?', 'Für Vierjährige empfehlen wir Ab in den Stall! oder Wasser Marsch!. Beide funktionieren mit einem Finger, und man kann nicht verlieren.'],
      ['Können wir zusammen spielen?', 'Ja. Gleich, gleich! hat einen Modus für zwei an einem Gerät. Dino-Leiterhelden und Schneemann-Werkstatt machen auch zusammen auf dem Sofa Spaß. Die Schneeballschlacht geht live von Handy zu Handy: nur per Link, ohne Chat und ohne Namen. Bei Hitzköpfe sitzen vier bis zehn am Tisch, mit Freunden per Link oder gegen Computer, bei Mau-Mau zwei bis sechs. Unter „Mitspieler suchen“ trefft ihr dort auch Unbekannte, ebenfalls ohne Chat und ohne Namen.']
    ]
  },
  {
    pfad: 'spiele-zu-zweit', kurz: 'Spiele zu zweit',
    titel: 'Spiele zu zweit online ohne Anmeldung & Werbung | PlaySaal',
    beschreibung: 'Kostenlose Online-Spiele für zwei: live auf zwei Handys, zeitversetzt per Link oder gemeinsam an einem Gerät. Ohne App, Werbung und Anmeldung.',
    h1: 'Online-Spiele zu zweit',
    intro: 'Ob ihr nebeneinandersitzt oder in verschiedenen Städten: Hier findet ihr kostenlose Online-Spiele für zwei, ohne Werbung und ohne Anmeldung. Eine App braucht ihr nicht.',
    gruppen: [
      { titel: 'Live auf zwei Geräten', text: 'Einer erstellt den Raum, der andere öffnet den Link. Ihr spielt gleichzeitig.', spiele: ['blitzduell', 'schneeballschlacht', 'mau-mau', 'hitzkoepfe'] },
      { titel: 'Zeitversetzt per Link', text: 'Ihr müsst nicht gleichzeitig online sein. Gut für Fernbeziehungen und volle Kalender.', spiele: ['kopfgleich', 'blindgekritzelt'] },
      { titel: 'Zusammen an einem Gerät', text: 'Handy oder Tablet in die Mitte legen und abwechselnd ziehen.', spiele: ['muehle', 'dame', 'schach', 'backgammon', 'halma', 'gleich-gleich'] }
    ],
    fragen: [
      ['Welches Spiel geht auf zwei verschiedenen Handys?', 'Blitzduell, die Schneeballschlacht, Mau-Mau und Hitzköpfe laufen live auf zwei Geräten. Mau-Mau geht auch ganz zu zweit, bei Hitzköpfe übernehmen Computer die freien Plätze am Tisch. KOPFGLEICH und Blind gekritzelt spielt ihr nacheinander, jeder auf seinem eigenen Handy.'],
      ['Was passt für Paare auf Distanz?', 'KOPFGLEICH zeigt, wie ähnlich ihr antwortet, und dauert etwa 30 Sekunden. Wenn ihr gerade beide Zeit habt, nehmt Blitzduell.'],
      ['Kann ich auch ohne Mitspieler üben?', 'Ja. Mühle, Dame, Schach, Backgammon und Halma haben drei verschieden starke Computergegner.']
    ]
  },
  {
    pfad: 'whatsapp-spiele', kurz: 'WhatsApp-Spiele',
    titel: 'Online-Spiele mit Freunden ohne Anmeldung, per Link | PlaySaal',
    beschreibung: 'Kostenlose Online-Spiele mit Freunden: Link in die WhatsApp-Gruppe schicken und im Browser spielen. Ohne App, ohne Werbung, ohne Anmeldung.',
    h1: 'Online-Spiele mit Freunden per Link',
    intro: 'Du spielst eine Runde, schickst den Link in die WhatsApp-Gruppe oder einen anderen Chat, und deine Freunde steigen direkt im Browser ein. Das geht kostenlos, ohne Werbung und ohne Anmeldung. Niemand muss etwas installieren.',
    gruppen: [
      { titel: 'Für die ganze Gruppe', text: 'Jeder spielt, wann er Zeit hat. Danach vergleicht ihr.', spiele: ['blindgekritzelt', 'kopfgleich'] },
      { titel: 'Alle gleichzeitig an einem Tisch', text: 'Tischlink in den Chat, und alle spielen live mit: bis zu sechs bei Mau-Mau, bis zu zehn bei Hitzköpfe.', spiele: ['mau-mau', 'hitzkoepfe'] },
      { titel: 'Eins gegen eins', text: 'Raumlink in den Chat, und wer zuerst tippt, spielt gegen dich.', spiele: ['blitzduell', 'schneeballschlacht'] },
      { titel: 'Schlag meinen Rekord', text: 'Hier teilst du dein Ergebnis per Link und forderst die anderen heraus.', spiele: ['guten-rutsch', 'plumpsglas', 'putt-profi', 'neonschwarm', 'turmschicht', 'neunmalklug'] }
    ],
    fragen: [
      ['Wie funktioniert das in WhatsApp?', 'Du tippst im Spiel auf Teilen und wählst deinen Chat. Die anderen öffnen den Link, das Spiel startet im Browser.'],
      ['Wie viele können mitmachen?', 'Bei Blind gekritzelt passen bis zu 30 Bilder in eine Galerie. Bei KOPFGLEICH öffnen alle denselben Link. Bei Mau-Mau sitzen bis zu sechs am Tisch, bei Hitzköpfe bis zu zehn. Blitzduell und die Schneeballschlacht sind für genau zwei Personen.'],
      ['Wer sieht unsere Ergebnisse?', 'Nur wer den Link hat. Links lassen sich aber weiterleiten. Teilt deshalb nichts Privates. Galerien bei Blind gekritzelt laufen nach sieben Tagen ab.']
    ],
    mehr: [['/tipps/whatsapp-challenges', '4 WhatsApp-Challenges für Gruppen'], ['/tipps/zeichenspiele', '5 Zeichenspiele für Freunde'], ['/tipps/blindzeichnen-ideen', '50 Aufgaben zum Blindzeichnen']]
  },
  {
    pfad: 'brettspiele', kurz: 'Brettspiele',
    titel: 'Brettspiele online: Mühle, Dame, Schach kostenlos | PlaySaal',
    beschreibung: 'Mühle, Dame, Schach, Backgammon und Halma kostenlos im Browser: gegen den Computer in drei Stärken oder zu zweit an einem Gerät. Ohne Anmeldung.',
    h1: 'Brettspiele online spielen',
    intro: 'Mühle, Dame, Schach, Backgammon und Halma laufen direkt im Browser, am Handy im Hochformat oder am Computer. Du spielst gegen einen von drei Computergegnern oder zu zweit an einem Gerät. Angefangene Partien bleiben gespeichert. Für größere Runden gibt es Hitzköpfe und Mau-Mau: Dort würfeln vier bis zehn oder spielen zwei bis sechs Leute online am selben Tisch.',
    gruppen: [
      { titel: 'Schnell gelernt', text: 'Die Regeln passen in ein paar Sätze, eine Partie dauert nicht lange.', spiele: ['muehle', 'dame'] },
      { titel: 'Zum Vorausdenken', text: 'Hier gewinnt, wer weiter plant als der andere.', spiele: ['schach', 'halma'] },
      { titel: 'Mit Würfelglück', text: 'Glück gehört dazu, gute Züge zählen trotzdem.', spiele: ['hitzkoepfe', 'backgammon'] },
      { titel: 'Mit Karten', text: 'Der Klassiker für zwischendurch, mit eigenem Kartendeck.', spiele: ['mau-mau'] }
    ],
    fragen: [
      ['Wie stark sind die Computergegner?', 'Es gibt drei. Opa Willi spielt gemütlich und macht absichtlich Fehler, Tante Gisela ist geübt, Professor Mühlberg spielt so stark, wie es in etwa einer Sekunde Bedenkzeit geht. Bei ihm lassen sich Züge nicht zurücknehmen.'],
      ['Welche Regeln gelten bei Mühle?', 'Jeder hat neun Steine. Erst wird gesetzt, dann gezogen, mit drei Steinen darf man springen. Wer eine Mühle schließt, nimmt einen gegnerischen Stein. Steine in einer geschlossenen Mühle sind geschützt, solange es andere gibt.'],
      ['Gibt es bei Dame Schlagpflicht?', 'Ja. Hast du mehrere Schläge zur Wahl, darfst du frei entscheiden, musst einen Mehrfachsprung aber zu Ende führen. Die Dame zieht und schlägt beliebig weit.'],
      ['Kann ich online gegen andere spielen?', 'Ja, bei Hitzköpfe und Mau-Mau: mit Freunden per Link oder in einer offenen Runde. Mühle, Dame, Schach, Backgammon und Halma spielt ihr zu zweit an einem Gerät.']
    ],
    mehr: [['/regeln', 'Spielregeln einfach erklärt'], ['/spiele/blitzduell', 'Blitzduell: live auf zwei Handys']]
  },
  {
    pfad: 'raetselspiele', kurz: 'Rätselspiele',
    titel: 'Rätselspiele kostenlos: Sudoku, Logik und Denkspiele | PlaySaal',
    beschreibung: 'Kostenlose Rätsel und Denkspiele im Browser: Sudoku, Schiebe- und Rohr-Rätsel, Weichen stellen und mehr. Ohne App, ohne Werbung, ohne Anmeldung.',
    h1: 'Rätsel und Denkspiele',
    intro: 'Sudoku, Schiebe-Rätsel, Rohre drehen oder Züge aufs richtige Gleis bringen: Diese Denkspiele startest du ohne App und ohne Anmeldung im Browser.',
    gruppen: [
      { titel: 'Logik mit Tagesrätsel', text: 'Jeden Tag ein neues Rätsel, das für alle gleich ist. Dazu freie Rätsel oder 30 feste Level.', spiele: ['neunmalklug', 'ausfahrt-frei', 'leitungschaos'] },
      { titel: 'Planen und vorausdenken', text: 'Ein falscher Schritt hat Folgen. Schau erst, dann zieh.', spiele: ['schattenschritt', 'stellwerk', 'kristallrausch'] },
      { titel: 'Kopfrechnen und Kombinieren', text: 'Für zwischendurch, wenn es etwas schneller gehen darf.', spiele: ['zahlensturm', 'plumpsglas'] }
    ],
    fragen: [
      ['Sind die Sudokus ohne Raten lösbar?', 'Ja. Jedes Sudoku in Neunmalklug hat genau eine Lösung und lässt sich allein mit Logik lösen. Es gibt vier Stufen von Leicht bis Experte.'],
      ['Welches Rätsel hat keinen Zeitdruck?', 'Schattenschritt läuft Zug um Zug, dort wartet alles auf dich. Auch in den Leveln von Ausfahrt frei und Leitungschaos zählen für die Sterne die Züge, nicht die Zeit. In den Tagesranglisten spielt die Zeit eine Rolle.'],
      ['Gibt es Rätsel für Kinder?', 'Ja, zum Beispiel Gleich, gleich! und Leuchtpfad ab 4 Jahren oder Ausgestochen! ab 6. Du findest sie auf der Seite mit den Kinderspielen.']
    ],
    mehr: [['/regeln/sudoku', 'Sudoku: Regeln und Lösungstipps']]
  },
  {
    pfad: 'autospiele', kurz: 'Autospiele',
    titel: 'Autospiele kostenlos: Rennen und Fahrspiele im Browser | PlaySaal',
    beschreibung: 'Kostenlose Autospiele im Browser: Autobahnrennen, Verfolgungsjagd, Physik-Fahrspiel und ein Autospiel für Kinder ab 5. Ohne App, ohne Anmeldung.',
    h1: 'Autospiele für Handy und PC',
    intro: 'Über die Autobahn rasen, die Polizei abhängen, einen Monstertruck über Wippen balancieren oder eine Kreuzung in den Griff bekommen: Diese Autospiele starten sofort im Browser.',
    gruppen: [
      { titel: 'Tempo', text: 'Schnelle Runden, bei denen Risiko belohnt wird.', spiele: ['linke-spur', 'neon-coast'] },
      { titel: 'Gefühl und Übersicht', text: 'Hier zählt das richtige Timing mehr als Vollgas.', spiele: ['schraeglage', 'rote-welle'] },
      { titel: 'Für Kinder ab 5 Jahren', text: 'Das Auto fährt von allein, und es gibt kein Game-over.', spiele: ['sternenfahrt'] }
    ],
    fragen: [
      ['Welches Autospiel passt für Kinder?', 'Neon Coast – Sternenfahrt ist für Kinder ab 5 Jahren gemacht. Die Verfolgungsjagd Neon Coast – Fluchtwagen empfehlen wir ab 12 Jahren.'],
      ['Kann ich mein Auto tunen?', 'Ja. In Linke Spur kaufst du Tuning und Lackierungen in der Garage. Die Münzen dafür verdienst du beim Fahren, mit echtem Geld kann man nichts kaufen.'],
      ['Funktioniert die Steuerung am Handy?', 'Ja. Alle Autospiele lassen sich mit den Fingern steuern. Linke Spur, Schräglage und Fluchtwagen kannst du am Computer auch mit der Tastatur fahren.']
    ]
  },
  {
    pfad: 'taegliche-spiele', kurz: 'Tagesspiele',
    titel: 'Tägliche Rätsel kostenlos: jeden Tag neu | PlaySaal',
    beschreibung: 'Jeden Tag ein neues Sudoku, neue Rätsel und neue Strecken, für alle gleich. Kostenlos im Browser und ohne Anmeldung spielbar.',
    h1: 'Tägliche Rätsel und Spiele',
    intro: 'Hier findest du kostenlose tägliche Rätsel und Spiele ohne Werbung und Anmeldung. Jeden Tag wartet eine neue Aufgabe, und alle bekommen dieselbe. So könnt ihr eure Ergebnisse fair vergleichen, auch wenn ihr zu verschiedenen Zeiten spielt.',
    gruppen: [
      { titel: 'Tagesrätsel', text: 'Einmal am Tag knobeln.', spiele: ['neunmalklug', 'ausfahrt-frei', 'leitungschaos'] },
      { titel: 'Tagesstrecken', text: 'Alle laufen, fliegen oder suchen heute auf derselben Strecke.', spiele: ['papierpilot', 'kerkerlauf', 'seitenwechsel', 'punktlandung', 'sondengaenger'] },
      { titel: 'Tagesrunden', text: 'Dieselben Bahnen, Autos, Tiere oder Gegner für alle.', spiele: ['putt-profi', 'dartfieber', 'plumpsglas', 'rote-welle', 'kaperkurs', 'letzte-bastion', 'neon-coast'] }
    ],
    fragen: [
      ['Wann gibt es die neue Aufgabe?', 'In der Regel um Mitternacht deutscher Zeit.'],
      ['Brauche ich ein Konto?', 'Zum Spielen nicht. Ohne Konto bleibt dein Ergebnis auf deinem Gerät. Für die Tagesranglisten brauchst du ein kostenloses Konto, das ab 16 Jahren möglich ist.'],
      ['Wie fair sind die Ranglisten?', 'Der Server prüft jedes Ergebnis, bevor es in eine Tagesrangliste kommt. Sondengänger hat ein Tagesfeld, aber keine Rangliste.']
    ]
  },
  {
    // Vollständige Übersicht: jedes Spiel mit Kachel genau einmal (tools/seo.mjs prüft das). Neues Spiel hier einsortieren.
    pfad: 'alle-spiele', kurz: 'Spiele', alles: true,
    titel: 'Kostenlose Browserspiele ohne Werbung: alle Spiele | PlaySaal',
    beschreibung: 'Alle kostenlosen Browserspiele auf PlaySaal in einer Übersicht, mit kurzer Erklärung, Spielerzahl und Altersangabe. Ohne App, Werbung und Anmeldung.',
    h1: 'Alle kostenlosen Browserspiele',
    intro: 'Hier stehen alle Spiele mit einer kurzen Erklärung. Alle sind kostenlos und laufen ohne App, ohne Werbung und ohne Anmeldung auf Handy, Tablet und Computer.',
    gruppen: [
      { titel: 'Für Kinder', text: 'Altersangaben stehen beim Spiel. Mehr dazu auf der Seite mit den Kinderspielen.', spiele: [...K4, 'sternenfahrt', 'hexis-zaubersuppe', 'tier-ski', 'guten-rutsch', 'schneeballschlacht', 'schornstein-post', 'ausgestochen', 'kruemel', 'eiszeit', 'plumpsglas', 'riffbande'] },
      { titel: 'Mit Freunden per Link', text: 'Live oder zeitversetzt auf mehreren Geräten.', spiele: ['mau-mau', 'hitzkoepfe', 'blitzduell', 'blindgekritzelt', 'kopfgleich'] },
      { titel: 'Rätsel und Denkspiele', text: 'Logik, Planung und Kopfrechnen.', spiele: ['neunmalklug', 'ausfahrt-frei', 'leitungschaos', 'schattenschritt', 'stellwerk', 'kristallrausch', 'zahlensturm'] },
      { titel: 'Brettspiele', text: 'Gegen den Computer oder zu zweit an einem Gerät.', spiele: ['muehle', 'dame', 'schach', 'backgammon', 'halma'] },
      { titel: 'Autos und Rennen', text: 'Fahren, Überholen, Balancieren.', spiele: ['linke-spur', 'neon-coast', 'schraeglage', 'rote-welle'] },
      { titel: 'Action', text: 'Schnelle Runden mit Gegnern, Wellen und Bossen.', spiele: ['tiefflug', 'neonschwarm', 'kaperkurs', 'letzte-bastion', 'kerkerlauf', 'geisterschloss', 'hau-die-kakerlake', 'turmschicht'] },
      { titel: 'Geschicklichkeit', text: 'Timing und eine ruhige Hand.', spiele: ['hochstapler', 'schwindelfrei', 'punktlandung', 'seitenwechsel', 'putt-profi', 'dartfieber', 'papierpilot', 'jungle-runner', 'sprungsebi'] },
      { titel: 'Abenteuer und Aufbau', text: 'Zum Dranbleiben über mehrere Tage.', spiele: ['richtfest', 'anbiss', 'sondengaenger', 'stammvoelker', 'mysupermarkt'] }
    ],
    fragen: [
      ['Muss ich etwas herunterladen?', 'Nein. Jedes Spiel startet direkt im Browser.'],
      ['Bleibt mein Spielstand erhalten?', 'Ja, in deinem Browser auf diesem Gerät. Wer möchte, sichert ihn ab 16 Jahren zusätzlich mit einem kostenlosen Konto.']
    ]
  }
];

// Faktenseite /ueber und Kurzfassung in /llms.txt. Nur Aussagen, die auf der Seite oder in der Datenschutzerklärung stehen.
export const UEBER = {
  pfad: 'ueber', h1: 'Über PlaySaal',
  titel: 'Über PlaySaal: kostenlose Browserspiele ohne Werbung',
  beschreibung: 'Was ist PlaySaal? Kosten, Anmeldung, Geräte, Altersangaben, Spielstände und Datenschutz der deutschen Browserspiele-Seite kurz erklärt.',
  intro: (n) => `PlaySaal ist eine deutschsprachige Website mit ${n} kostenlosen Browserspielen. Du öffnest ein Spiel und spielst sofort, ohne Download und ohne Konto.`,
  fakten: (n, k) => [
    ['Angebot', `${n} Spiele, davon ${k} für Kinder. Dazu Rätsel, Brettspiele, Autospiele, Action- und Geschicklichkeitsspiele sowie Spiele mit Freunden per Link`],
    ['Kosten', 'kostenlos, keine Käufe und keine Abos'],
    ['Werbung', 'keine Werbeanzeigen'],
    ['Anmeldung', 'nicht nötig. Ein freiwilliges Konto ist ab 16 Jahren möglich'],
    ['Geräte', 'Handy, Tablet und Computer mit aktuellem Browser'],
    ['Sprache', 'Deutsch'],
    ['Daten', 'keine Cookies, keine Werbe- oder Analysedienste Dritter. Anonyme Nutzungszahlen']
  ],
  fragen: [
    ['Sind die Spiele für Kinder geeignet?', 'Auf der Seite Kinderspiele stehen nur Spiele, die für Kinder gemacht oder für sie passend sind. 14 davon haben eine Altersangabe ab 4 oder ab 5 Jahren. Die übrigen Spiele auf PlaySaal richten sich an Jugendliche und Erwachsene.'],
    ['Wo wird mein Spielstand gespeichert?', 'Im Speicher deines Browsers auf deinem Gerät. Löschst du die Browserdaten, ist er weg. Mit einem kostenlosen Konto kannst du ihn zusätzlich online sichern und auf andere Geräte mitnehmen.'],
    ['Kann ich mit Freunden spielen?', 'Ja. Blitzduell läuft live auf zwei Geräten, bei Hitzköpfe würfeln bis zu zehn Leute live am selben Tisch. KOPFGLEICH und Blind gekritzelt spielt ihr zeitversetzt über einen Link. Mühle, Dame, Schach, Backgammon und Halma gehen zu zweit an einem Gerät.'],
    ['Gibt es Ranglisten?', 'Ja, in mehreren Spielen mit täglicher Aufgabe. Der Server prüft die Ergebnisse. Zum Mitmachen in der Rangliste brauchst du ein Konto, zum Spielen nicht.'],
    ['Wie erreiche ich euch?', 'Per E-Mail an hi@playsaal.com. Auf jeder Spielseite kannst du außerdem einen Fehler melden, ohne Konto.']
  ]
};
