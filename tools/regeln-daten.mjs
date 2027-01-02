// Regelseiten /regeln und /regeln/<spiel>. tools/seo.mjs baut daraus die Seiten.
// Aufbau: kurz (Antwort in wenigen Sätzen) → Abschnitte → Streitfragen. Gibt es Hausregeln, steht dabei, wie PlaySaal es hält.
import * as B from './regeln-bilder.mjs';
import * as D from '../public/spiele/dame/engine.js';
const L = B.LAGE;
const fig = (svg, text) => `<figure>${svg}<figcaption>${text}</figcaption></figure>`;
const ol = (...x) => `<ol>${x.map((s) => `<li>${s}</li>`).join('')}</ol>`, ul = (...x) => `<ul>${x.map((s) => `<li>${s}</li>`).join('')}</ul>`;
const p = (...x) => x.map((s) => `<p>${s}</p>`).join('');

export const STAND = '2026-12-22';
export const REGELN_START = {
  pfad: 'regeln', h1: 'Spielregeln einfach erklärt', kurz: 'Spielregeln',
  titel: 'Spielregeln einfach erklärt: Mühle, Dame, Schach | PlaySaal',
  beschreibung: 'Spielregeln kurz und mit Bildern erklärt: Mühle, Dame, Schach, Backgammon, Halma, Mau-Mau und Sudoku. Mit Antworten auf die typischen Streitfragen.',
  intro: 'Hier findest du die Regeln der Klassiker, kurz erklärt und mit Schaubildern. Dazu die Fragen, über die am Tisch gern gestritten wird. Jedes Spiel kannst du danach gleich kostenlos im Browser ausprobieren.'
};
// tabelle: [Spieler, Material, Ziel, Glück]
export const REGELN = [
  {
    pfad: 'regeln/muehle', spiel: 'muehle', name: 'Mühle',
    titel: 'Mühle Regeln: Setzen, Ziehen, Springen einfach erklärt | PlaySaal',
    beschreibung: 'Mühle-Regeln mit Bildern: neun Steine, drei Phasen, Mühle schließen, Zwickmühle. Plus: Wann darf man springen, welche Steine sind geschützt?',
    h1: 'Mühle: Spielregeln einfach erklärt',
    kurz: 'Mühle spielt man zu zweit mit je neun Steinen. Erst setzt ihr eure Steine abwechselnd auf das Brett, dann zieht ihr sie entlang der Linien. Drei eigene Steine in einer Reihe sind eine Mühle. Dafür nimmst du dem Gegner einen Stein weg. Wer nur noch zwei Steine hat oder nicht mehr ziehen kann, hat verloren.',
    tabelle: ['2', '9 Steine je Seite, Brett mit 24 Punkten', 'Gegner auf 2 Steine bringen oder einsperren', 'nein'],
    teile: [
      ['Die drei Phasen', ol('<b>Setzen:</b> Ihr legt abwechselnd je einen Stein auf einen freien Punkt, bis alle 18 Steine auf dem Brett sind. Schon jetzt zählt jede Mühle.', '<b>Ziehen:</b> Danach schiebt ihr abwechselnd einen Stein auf einen freien Nachbarpunkt. Gezogen wird nur entlang der Linien, nie schräg.', '<b>Springen:</b> Wer nur noch drei Steine hat, darf mit einem davon auf jeden freien Punkt springen. Der andere zieht normal weiter, solange er mehr als drei Steine hat.')],
      ['Mühle schließen und Stein wegnehmen', fig(B.muehle('Mühlebrett: Hell hat oben drei Steine in einer Reihe', { hell: [0, 1, 2, 10], dunkel: [4, 13, 16, 21], leuchten: [[0, 1, 2]] }), 'Drei helle Steine in einer Reihe: Mühle. Hell nimmt einen dunklen Stein vom Brett.')
        + ul('Eine Mühle sind drei eigene Steine nebeneinander auf einer Linie, waagerecht oder senkrecht.', 'Für jede neu geschlossene Mühle nimmst du einen gegnerischen Stein vom Brett. Er kommt nicht zurück.', 'Steine in einer geschlossenen Mühle sind geschützt. Nur wenn alle gegnerischen Steine in Mühlen stehen, darfst du auch dort zugreifen.', 'Du darfst eine Mühle öffnen und im nächsten Zug wieder schließen. Das zählt jedes Mal neu.', 'Schließt du mit einem Zug zwei Mühlen auf einmal, nimmst du bei PlaySaal trotzdem nur einen Stein.')],
      ['Die Zwickmühle', fig(B.muehle('Zwickmühle: Ein heller Stein pendelt zwischen zwei Mühlen', { hell: L.muehleZwick.hell, dunkel: [10, 13, 16, 19, 21], leuchten: [[0, 1, 2]], zug: [L.muehleZwick.von, L.muehleZwick.nach] }), 'Der mittlere Stein pendelt zwischen den beiden Reihen und schließt mit jedem Zug eine Mühle.')
        + p('Bei der Zwickmühle öffnet ein Stein eine Mühle und schließt im selben Zug eine andere. Du brauchst dafür nur fünf Steine und nimmst danach Zug für Zug einen Stein. Dagegen hilft oft nur, den Weg des Pendelsteins rechtzeitig zu besetzen.')],
      ['Wann ist das Spiel zu Ende?', ul('<b>Gewonnen</b> hat, wer den Gegner auf zwei Steine bringt.', '<b>Gewonnen</b> hat auch, wer alle Steine des Gegners so einsperrt, dass er nicht mehr ziehen kann.', '<b>Unentschieden</b> endet es bei PlaySaal, wenn dieselbe Stellung in der Zugphase zum dritten Mal vorkommt oder beide 50 Züge lang keinen Stein nehmen.')],
      ['Drei Tipps für Anfänger', ul('Setz früh auf Punkte mit vier Nachbarn, also die Kreuzungen auf dem mittleren Quadrat. Von dort bist du beweglich.', 'Jag beim Setzen nicht jeder Mühle hinterher. Wer sich dabei einsperrt, verliert in der Zugphase.', 'Verteil deine Steine auf alle drei Quadrate, statt sie in einer Ecke zu sammeln.')]
    ],
    fragen: [
      ['Darf man bei Mühle schräg ziehen?', 'Nein. Gezogen wird nur entlang der Linien, und eine schräge Dreierreihe zählt nicht als Mühle.'],
      ['Muss man mit drei Steinen springen?', 'Nein, du darfst. Ein normaler Zug auf einen Nachbarpunkt ist weiter erlaubt.'],
      ['Darf man einen Stein aus einer Mühle nehmen?', 'Nur, wenn der Gegner keinen Stein außerhalb einer Mühle hat.'],
      ['Muss man eine Mühle schließen?', 'Nein, niemand zwingt dich dazu. Schließt du sie aber, nimmst du auch einen Stein.']
    ]
  },
  {
    pfad: 'regeln/dame', spiel: 'dame', name: 'Dame',
    titel: 'Dame Regeln: Schlagpflicht, Rückwärtsschlagen, Dame | PlaySaal',
    beschreibung: 'Dame-Regeln mit Bildern: Aufstellung, Ziehen, Schlagpflicht, Mehrfachsprung und was die Dame darf. Mit den häufigsten Streitfragen und Varianten.',
    h1: 'Dame: Spielregeln einfach erklärt',
    kurz: 'Dame spielt man zu zweit auf einem Brett mit 8 mal 8 Feldern und je zwölf Steinen. Die Steine ziehen schräg vorwärts auf den dunklen Feldern. Gegnerische Steine schlägst du, indem du sie überspringst. Schlagen ist Pflicht. Wer die letzte Reihe erreicht, bekommt eine Dame. Verloren hat, wer nicht mehr ziehen kann.',
    tabelle: ['2', '12 Steine je Seite, Brett mit 8×8 Feldern', 'Alle Steine schlagen oder einsperren', 'nein'],
    teile: [
      ['Aufstellung', fig(B.dame('Damebrett in der Startaufstellung', D.neueStellung().b), 'Startaufstellung: je zwölf Steine auf den dunklen Feldern der ersten drei Reihen.')
        + p('Das Brett liegt so, dass jeder links unten ein dunkles Eckfeld vor sich hat. Gespielt wird nur auf den dunklen Feldern. Hell beginnt, danach zieht ihr abwechselnd.')],
      ['Ziehen und schlagen', ul('Ein einfacher Stein zieht ein Feld schräg vorwärts auf ein freies Feld.', 'Steht schräg daneben ein gegnerischer Stein und ist das Feld dahinter frei, springst du darüber und schlägst ihn.', 'Kannst du nach der Landung gleich weiterschlagen, musst du das im selben Zug tun.')
        + fig(B.dame('Mehrfachsprung: Ein heller Stein schlägt zwei dunkle Steine', D.aus(L.dameKette.felder).b, L.dameKette.weg), 'Mehrfachsprung: Der helle Stein schlägt zwei Steine in einem Zug.')],
      ['Schlagpflicht', p('Kannst du schlagen, musst du schlagen. Hast du mehrere Möglichkeiten, darfst du bei PlaySaal frei wählen, auch wenn ein anderer Schlag mehr Steine brächte. In manchen Regeln gilt dagegen der Mehrheitsschlag, dann ist die längste Schlagfolge Pflicht.')],
      ['Darf ein einfacher Stein rückwärts schlagen?', fig(B.dame('Ein heller Stein schlägt schräg rückwärts', D.aus(L.dameZurueck.felder).b, L.dameZurueck.weg), 'Bei PlaySaal erlaubt: Der helle Stein schlägt rückwärts.')
        + p('Darüber wird am häufigsten gestritten, denn beides kommt vor. Bei PlaySaal schlagen einfache Steine vorwärts und rückwärts, ziehen dürfen sie nur vorwärts. Andere Regelhefte erlauben das Schlagen nur vorwärts. Einigt euch vor der ersten Partie.')],
      ['Die Dame', p('Endet der Zug eines Steins auf der letzten Reihe, wird er zur Dame. Man legt dafür einen zweiten Stein obendrauf. Die Dame zieht schräg in alle Richtungen beliebig weit. Beim Schlagen darf sie auf jedem freien Feld hinter dem geschlagenen Stein landen. Landet ein Stein mitten in einer Schlagfolge auf der letzten Reihe und muss noch weiterschlagen, bleibt er ein einfacher Stein.')],
      ['Ende des Spiels', ul('<b>Verloren</b> hat, wer keinen Stein mehr hat oder keinen Zug mehr machen kann.', '<b>Unentschieden</b> endet es bei PlaySaal, wenn dieselbe Stellung zum dritten Mal vorkommt oder beide 25 Züge lang nur mit Damen ziehen, ohne zu schlagen.')],
      ['Drei Tipps für Anfänger', ul('Lass deine hinterste Reihe möglichst lange stehen. So kommt der Gegner schwerer zu einer Dame.', 'Nutz die Schlagpflicht: Oft lohnt es sich, einen Stein zu opfern und danach zwei zu schlagen.', 'Zieh Steine nebeneinander vor. Ein Stein mit Deckung dahinter lässt sich nicht überspringen.')]
    ],
    fragen: [
      ['Muss man bei Dame schlagen?', 'Ja, das Schlagen ist Pflicht. In manchen Familien durfte der Gegner einen Stein, der nicht geschlagen hat, vom Brett „pusten“. Bei PlaySaal gibt es das nicht, das Spiel lässt nur den Schlagzug zu.'],
      ['Wie weit darf die Dame ziehen?', 'Beliebig weit schräg, solange die Felder frei sind. Über eigene Steine darf sie nicht springen.'],
      ['Wer fängt bei Dame an?', 'Hell beginnt. Wer Hell bekommt, lost ihr aus und wechselt danach ab.'],
      ['Was ist bei der internationalen Dame anders?', 'Sie wird auf 10 mal 10 Feldern mit je 20 Steinen gespielt, und es gilt der Mehrheitsschlag.']
    ]
  },
  {
    pfad: 'regeln/schach', spiel: 'schach', name: 'Schach',
    titel: 'Schachregeln einfach erklärt: Figuren, Rochade, Matt | PlaySaal',
    beschreibung: 'Schachregeln für Anfänger mit Bildern: Aufstellung, Züge aller Figuren, Rochade, en passant, Schachmatt und Patt verständlich erklärt.',
    h1: 'Schach: Spielregeln für Anfänger',
    kurz: 'Schach spielt man zu zweit mit je 16 Figuren auf 64 Feldern. Weiß beginnt, dann zieht ihr abwechselnd. Jede Figur zieht anders. Ziel ist das Schachmatt: Der gegnerische König wird angegriffen und kann dem Angriff nicht mehr entkommen. Der König selbst wird nie geschlagen.',
    tabelle: ['2', '16 Figuren je Seite, Brett mit 8×8 Feldern', 'Den gegnerischen König matt setzen', 'nein'],
    teile: [
      ['Aufstellung', fig(B.schach('Schachbrett in der Startaufstellung', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), 'Startaufstellung. Rechts unten liegt ein helles Feld, die Dame steht auf ihrer eigenen Farbe.')
        + p('Auf der hinteren Reihe stehen von außen nach innen Turm, Springer und Läufer, in der Mitte Dame und König. Davor stehen acht Bauern. Merkhilfe: Die weiße Dame steht auf einem weißen Feld, die schwarze auf einem schwarzen.')],
      ['So ziehen die Figuren', ul('<b>König:</b> ein Feld in jede Richtung, aber nie auf ein angegriffenes Feld.', '<b>Dame:</b> beliebig weit gerade oder schräg.', '<b>Turm:</b> beliebig weit gerade.', '<b>Läufer:</b> beliebig weit schräg. Er bleibt immer auf seiner Feldfarbe.', '<b>Springer:</b> zwei Felder gerade und eins zur Seite. Nur er darf über andere Figuren springen.', '<b>Bauer:</b> ein Feld vorwärts, vom Startfeld aus auch zwei. Er schlägt schräg vorwärts, nicht geradeaus.')
        + p('Geschlagen wird, indem du auf das Feld einer gegnerischen Figur ziehst. Eine Schlagpflicht gibt es nicht.')],
      ['Rochade', fig(B.schach('Rochade: König und Turm', L.schachRochade, [['e1', 'g1', -44], ['h1', 'f1', 18]]), 'Kurze Rochade: Der König zieht zwei Felder zum Turm, der Turm springt auf die andere Seite.')
        + p('Die Rochade bringt den König in Sicherheit und ist der einzige Zug mit zwei Figuren. Sie geht nur, wenn') + ul('König und Turm in dieser Partie noch nicht gezogen haben,', 'zwischen ihnen keine Figur steht,', 'der König nicht im Schach steht und kein angegriffenes Feld überquert oder betritt.')],
      ['Sonderzüge der Bauern', ul('<b>Umwandlung:</b> Erreicht ein Bauer die letzte Reihe, wird er zu Dame, Turm, Läufer oder Springer. Du darfst wählen, auch wenn du deine Dame noch hast.', '<b>En passant:</b> Zieht ein Bauer zwei Felder vor und landet direkt neben einem gegnerischen Bauern, darf dieser ihn schlagen, als wäre er nur ein Feld gezogen. Das geht nur im unmittelbar nächsten Zug.')],
      ['Schach, Matt und Patt', p('Wird der König angegriffen, steht er im <b>Schach</b>. Du musst das Schach sofort beenden: König wegziehen, eine Figur dazwischenstellen oder den Angreifer schlagen. Geht nichts davon, ist es <b>matt</b> und die Partie verloren.')
        + fig(B.schach('Schachmatt auf der Grundreihe', L.schachMatt), 'Matt: Der weiße Turm greift den König an, die eigenen Bauern versperren den Weg.')
        + p('Beim <b>Patt</b> steht der König nicht im Schach, der Spieler am Zug hat aber keinen erlaubten Zug mehr. Dann endet die Partie unentschieden.')
        + fig(B.schach('Patt: Schwarz am Zug kann nicht ziehen', L.schachPatt), 'Patt: Schwarz ist am Zug, steht nicht im Schach und kann trotzdem nicht ziehen.')],
      ['Wann endet eine Partie unentschieden?', ul('bei Patt', 'wenn dieselbe Stellung zum dritten Mal vorkommt', 'wenn 50 Züge lang weder ein Bauer gezogen noch eine Figur geschlagen wurde', 'wenn das Material für ein Matt nicht mehr reicht, zum Beispiel König gegen König')],
      ['Drei Tipps für Anfänger', ul('Zieh am Anfang einen Bauern in die Mitte und hol dann Springer und Läufer ins Spiel.', 'Rochiere früh, damit dein König sicher steht.', 'Frag dich vor jedem Zug, was der letzte Zug des Gegners bedroht.')]
    ],
    fragen: [
      ['Wer fängt beim Schach an?', 'Immer Weiß.'],
      ['Darf der König schlagen?', 'Ja, wenn er danach nicht im Schach steht. Er schlägt wie er zieht, ein Feld in jede Richtung.'],
      ['Was ist der Unterschied zwischen Matt und Patt?', 'Bei Matt steht der König im Schach und kann nicht entkommen, die Partie ist verloren. Bei Patt steht er nicht im Schach, es gibt aber keinen erlaubten Zug. Das ist ein Unentschieden.'],
      ['Darf man mehrere Damen haben?', 'Ja. Jeder Bauer, der die letzte Reihe erreicht, darf zur Dame werden.']
    ]
  },
  {
    pfad: 'regeln/backgammon', spiel: 'backgammon', name: 'Backgammon',
    titel: 'Backgammon Regeln: Aufstellung, Würfeln, Auswürfeln | PlaySaal',
    beschreibung: 'Backgammon-Regeln mit Bild der Aufstellung: Zugrichtung, Pasch, Schlagen, Bar und Auswürfeln. Mit Antworten auf typische Fragen für Einsteiger.',
    h1: 'Backgammon: Spielregeln einfach erklärt',
    kurz: 'Backgammon spielt man zu zweit mit je 15 Steinen und zwei Würfeln. Ihr zieht eure Steine in entgegengesetzter Richtung über 24 Punkte ins eigene Heimfeld und würfelt sie dort hinaus. Einzelne Steine des Gegners kannst du schlagen, sie müssen dann von vorn beginnen. Wer zuerst alle Steine draußen hat, gewinnt.',
    tabelle: ['2', '15 Steine je Seite, 2 Würfel, 24 Punkte', 'Alle Steine zuerst hinauswürfeln', 'ja, Würfel'],
    teile: [
      ['Aufstellung', fig(B.backgammon('Backgammonbrett in der Startaufstellung'), 'Startaufstellung, Nummern aus Sicht von Hell. Hell zieht von 24 nach 1, Dunkel umgekehrt.')
        + p('Jeder zählt die Punkte aus seiner Sicht. Dein Heimfeld sind die Punkte 1 bis 6. So stehen deine 15 Steine:') + ul('2 Steine auf Punkt 24', '5 Steine auf Punkt 13', '3 Steine auf Punkt 8', '5 Steine auf Punkt 6')],
      ['Würfeln und ziehen', p('Zu Beginn würfelt jeder mit einem Würfel. Wer höher wirft, fängt an und zieht mit beiden Zahlen. Danach würfelt ihr abwechselnd mit zwei Würfeln.')
        + ul('Jede Zahl ist ein eigener Zug. Du kannst zwei Steine ziehen oder einen Stein nacheinander mit beiden Zahlen.', 'Bei einem <b>Pasch</b> ziehst du die Zahl viermal.', 'Betreten darfst du freie Punkte, eigene Punkte und Punkte mit nur einem gegnerischen Stein. Ab zwei gegnerischen Steinen ist der Punkt gesperrt.', 'Du musst so viele Würfelzahlen nutzen wie möglich. Geht nur eine von beiden, dann die höhere.')],
      ['Schlagen und wieder einsetzen', p('Landest du auf einem Punkt mit genau einem gegnerischen Stein, schlägst du ihn. Er kommt auf die Bar, den Steg in der Mitte. Wer dort einen Stein hat, muss ihn zuerst wieder ins gegnerische Heimfeld einsetzen und darf vorher nichts anderes ziehen. Sind die gewürfelten Punkte gesperrt, setzt du aus.')],
      ['Auswürfeln', p('Stehen alle 15 Steine in deinem Heimfeld, darfst du sie hinauswürfeln. Mit einer Vier nimmst du einen Stein von Punkt 4 heraus. Ist der Punkt leer und steht dahinter noch ein Stein, musst du mit diesem ziehen. Ist die Zahl höher als dein hinterster belegter Punkt, nimmst du einen Stein von diesem Punkt. Wirst du dabei noch geschlagen, muss der Stein erst wieder ins Heimfeld zurück.')],
      ['Gewinn, Gammon und Backgammon', ul('<b>Einfacher Sieg:</b> Der Gegner hat schon mindestens einen Stein draußen.', '<b>Gammon:</b> Der Gegner hat noch keinen Stein draußen. Das zählt doppelt.', '<b>Backgammon:</b> Der Gegner hat keinen Stein draußen und noch einen auf der Bar oder in deinem Heimfeld. Das zählt dreifach.')
        + p('Auf vielen Brettern liegt ein Verdopplungswürfel, mit dem man den Einsatz einer Partie erhöht. Bei PlaySaal gibt es ihn nicht.')],
      ['Drei Tipps für Anfänger', ul('Lass möglichst keine einzelnen Steine in Reichweite des Gegners stehen.', 'Bau mehrere besetzte Punkte nebeneinander. So eine Mauer hält gegnerische Steine auf.', 'Hol deine zwei hintersten Steine früh nach vorn, bevor sie eingesperrt sind.')]
    ],
    fragen: [
      ['Muss man bei Backgammon ziehen?', 'Ja, solange ein Zug möglich ist. Nur wenn keine Zahl geht, setzt du aus.'],
      ['Darf man mit einem Stein beide Zahlen ziehen?', 'Ja, wenn auch der Zwischenpunkt nicht gesperrt ist.'],
      ['Wie oft zieht man bei einem Pasch?', 'Viermal. Bei zwei Dreien ziehst du also viermal drei Punkte.'],
      ['Wann darf man Steine hinauswürfeln?', 'Erst wenn alle 15 Steine in deinem Heimfeld stehen und keiner auf der Bar liegt.']
    ]
  },
  {
    pfad: 'regeln/halma', spiel: 'halma', name: 'Halma',
    titel: 'Halma Regeln: Aufstellung, Springen und Ziel erklärt | PlaySaal',
    beschreibung: 'Halma-Regeln mit Bildern: Aufstellung mit 19 Steinen, Ziehen, Sprungketten und Ziel. Mit Unterschied zu Sternhalma und typischen Streitfragen.',
    h1: 'Halma: Spielregeln einfach erklärt',
    kurz: 'Bei Halma bringst du alle deine Steine aus deiner Ecke in die gegenüberliegende Ecke. Ein Stein zieht ein Feld weit in jede Richtung oder springt über andere Steine, auch mehrmals hintereinander. Geschlagen wird nicht. Wer zuerst alle Steine im Ziel hat, gewinnt.',
    tabelle: ['2 oder 4', '19 Steine je Seite, Brett mit 16×16 Feldern', 'Alle Steine zuerst in die andere Ecke bringen', 'nein'],
    teile: [
      ['Aufstellung', fig(B.halmaStart('Halmabrett in der Startaufstellung für zwei'), 'Aufstellung für zwei: je 19 Steine in gegenüberliegenden Ecken.')
        + p('Zu zweit stellt jeder 19 Steine in seine Ecke, in Reihen von 5, 5, 4, 3 und 2. Zu viert spielt man mit je 13 Steinen, dann ist jede Ecke besetzt. Bei PlaySaal spielst du zu zweit oder gegen den Computer.')],
      ['Ziehen und springen', ul('Pro Zug bewegst du genau einen Stein.', '<b>Ziehen:</b> ein Feld auf ein freies Nachbarfeld, gerade oder schräg.', '<b>Springen:</b> über einen direkt benachbarten Stein auf das freie Feld dahinter. Ob es dein Stein ist oder ein fremder, spielt keine Rolle.', 'Nach einem Sprung darfst du mit demselben Stein weiterspringen und dabei die Richtung wechseln.', 'Ziehen und Springen im selben Zug geht nicht.')
        + fig(B.halmaSprung('Sprungkette: Ein heller Stein springt dreimal', L.halma), 'Sprungkette: Drei Sprünge in einem Zug, erst über einen eigenen, dann über zwei fremde Steine.')],
      ['Ziel und Ende', p('Gewonnen hat, wer alle Steine in der gegenüberliegenden Ecke hat. Wer Steine einfach zu Hause stehen lässt, könnte das Spiel blockieren. Darum gilt bei PlaySaal zusätzlich: Ist dein Ziel komplett voll und stehen mindestens 17 deiner Steine darin, hast du auch gewonnen.')],
      ['Drei Tipps für Anfänger', ul('Bau dir eine Leiter aus Steinen mit je einem freien Feld dazwischen. Darüber springst du in einem Zug quer übers Brett.', 'Nimm auch die hinteren Steine früh mit. Nachzügler kosten am Ende viele Züge.', 'Nutz fremde Steine als Sprungbrett und stell dich dem Gegner nicht unnötig als Brücke hin.')]
    ],
    fragen: [
      ['Muss man bei Halma springen?', 'Nein. Du darfst immer auch nur ein Feld ziehen und eine Sprungkette jederzeit beenden.'],
      ['Werden übersprungene Steine geschlagen?', 'Nein, alle Steine bleiben auf dem Brett.'],
      ['Was ist der Unterschied zwischen Halma und Sternhalma?', 'Halma spielt man auf einem quadratischen Brett zu zweit oder zu viert. Sternhalma hat ein sternförmiges Brett und geht mit bis zu sechs Personen. Das Prinzip aus Ziehen und Springen ist gleich.'],
      ['Woher kommt der Name Halma?', 'Halma ist das griechische Wort für Sprung.']
    ]
  },
  {
    pfad: 'regeln/mau-mau', spiel: 'mau-mau', name: 'Mau-Mau', seit: '2027-01-02', stand: '2027-01-02',
    titel: 'Mau-Mau Regeln: 7, 8, Bube und „Mau“ einfach erklärt | PlaySaal',
    beschreibung: 'Mau-Mau-Regeln kurz erklärt: austeilen, ablegen, was 7, 8 und Bube bewirken und wann man „Mau“ ruft. Mit Hausregeln und typischen Streitfragen.',
    h1: 'Mau-Mau: Spielregeln einfach erklärt',
    kurz: 'Bei Mau-Mau legt ihr reihum Karten ab, die in Farbe oder Wert zur obersten Karte passen. Wer nicht kann, zieht eine Karte. Bei einer Sieben zieht der Nächste zwei Karten, bei einer Acht setzt er aus, mit einem Buben wünschst du dir eine Farbe. Wer nur noch eine Karte hat, ruft „Mau“. Gewonnen hat, wer als Erster alle Karten los ist.',
    tabelle: ['2 bis 6', '32 Karten (Skatblatt), ab vier Personen besser zwei Blätter', 'Als Erster alle Karten ablegen', 'ja'],
    teile: [
      ['Vorbereitung', ul('Mischt die Karten und gebt jedem gleich viele, üblich sind fünf oder sechs. Bei PlaySaal bekommt jeder sechs.', 'Der Rest kommt verdeckt als Stapel in die Mitte. Die oberste Karte legt ihr offen daneben.', 'Mit einem einzigen Skatblatt wird der Stapel in größeren Runden schnell leer. PlaySaal nimmt deshalb ab vier Personen zwei Blätter, also 64 Karten.')],
      ['So läuft ein Zug', fig(B.karten('Auf Herz 9 passen Herz König, Pik 9 und Kreuz Bube, Pik König passt nicht', L.mauMau.oben, [...L.mauMau.passt.map((k) => [k, 'passt']), ...L.mauMau.passtNicht.map((k) => [k, 'passt nicht'])]), 'Offen liegt Herz 9. Herz König hat dieselbe Farbe, Pik 9 denselben Wert. Ein Bube geht fast immer.')
        + ol('Leg eine Karte ab, die dieselbe Farbe oder denselben Wert hat wie die oberste offene Karte.', 'Passt nichts, zieh eine Karte vom Stapel. Kannst du sie legen, darfst du das sofort tun.', 'Danach ist der Nächste im Uhrzeigersinn dran.', 'Ist der Stapel leer, mischt ihr die abgelegten Karten neu. Nur die oberste bleibt liegen.')],
      ['Die Sonderkarten', ul('<b>Sieben:</b> Der Nächste zieht zwei Karten und ist damit fertig. Hat er selbst eine Sieben, darf er sie stattdessen legen. Dann muss der Übernächste vier Karten nehmen, danach sechs, dann acht.', '<b>Acht:</b> Der Nächste setzt aus. Zu zweit bist du also gleich noch einmal dran.', '<b>Bube:</b> Er passt auf jede Karte außer auf einen anderen Buben. Wer ihn legt, wünscht sich eine Farbe. Der Nächste legt dann diese Farbe oder zieht.', 'Ganz am Anfang liegt bei PlaySaal nie eine Sonderkarte offen. So beginnt niemand gleich mit Strafkarten.')],
      ['„Mau“ und „Mau-Mau“', p('Legst du deine vorletzte Karte, rufst du laut „Mau“. Mit der letzten Karte rufen viele „Mau-Mau“ und haben gewonnen. Vergisst du das „Mau“ und ein anderer merkt es, ziehst du zur Strafe eine Karte. Merkt es keiner, hast du Glück gehabt.', 'Online tippst du dafür auf die Katze. Auf dieselbe Katze tippst du auch, wenn du jemanden ertappst.')],
      ['Hausregeln: vorher kurz absprechen', ul('<b>Bube auf Bube:</b> „Bube auf Bube stinkt“, sagen die einen, also verboten. Andere erlauben es. PlaySaal spielt ohne.', '<b>Sieben auf Sieben:</b> Bei manchen zieht der Nächste immer, auch wenn er eine Sieben hätte. PlaySaal erlaubt das Weitergeben.', '<b>Nach dem Strafziehen:</b> Mal darf man danach noch legen, mal nicht. Bei PlaySaal ist dann der Nächste dran.', '<b>Weitere Sonderkarten:</b> In manchen Runden darf man nach einem Ass gleich noch eine Karte legen, oder die Neun passt auf jede Karte. Bei PlaySaal sind Ass und Neun normale Karten.')],
      ['Drei Tipps für Anfänger', ul('Heb dir einen Buben für den Schluss auf. Er passt fast immer und rettet dich, wenn sonst nichts geht.', 'Wünsch dir die Farbe, von der du selbst die meisten Karten hast.', 'Behalt im Blick, wie viele Karten dein Nachbar noch hat. Hat er nur noch eine oder zwei, ist jetzt der richtige Moment für deine Sieben oder Acht.')]
    ],
    fragen: [
      ['Darf man Bube auf Bube legen?', 'Das ist Hausregel. Bei PlaySaal nicht, nach dem Motto „Bube auf Bube stinkt“.'],
      ['Wann muss man „Mau“ sagen?', 'Wenn du deine vorletzte Karte ablegst, also nur noch eine auf der Hand behältst.'],
      ['Darf man mit einer Sieben, einer Acht oder einem Buben gewinnen?', 'Bei PlaySaal ja. Die letzte Karte darf jede sein, die passt.'],
      ['Muss man legen, wenn man könnte?', 'Nein. Du darfst auch freiwillig eine Karte ziehen, etwa um einen Buben aufzuheben.'],
      ['Kann man Mau-Mau zu zweit spielen?', 'Ja. Dann reicht ein Skatblatt mit 32 Karten, und eine Acht bringt dir sofort noch einen Zug.']
    ]
  },
  {
    pfad: 'regeln/sudoku', spiel: 'neunmalklug', name: 'Sudoku',
    titel: 'Sudoku Regeln und Tipps: so löst du es ohne Raten | PlaySaal',
    beschreibung: 'Sudoku-Regeln in drei Sätzen und die wichtigsten Lösungswege mit Beispiel: einzige Zahl, einziges Feld und Notizen. Für Einsteiger erklärt.',
    h1: 'Sudoku: Regeln und Lösungstipps',
    kurz: 'Fülle das Raster so, dass in jeder Zeile, in jeder Spalte und in jedem der neun 3-mal-3-Blöcke die Ziffern 1 bis 9 je genau einmal stehen. Einige Ziffern sind vorgegeben und bleiben stehen. Rechnen musst du nicht, es zählt nur Logik.',
    tabelle: ['1', 'Raster mit 9×9 Feldern', 'Alle Felder richtig füllen', 'nein'],
    teile: [
      ['Die Regeln', ul('Das Raster hat 9 Zeilen, 9 Spalten und 9 Blöcke mit je 3 mal 3 Feldern.', 'In jeder Zeile, jeder Spalte und jedem Block kommt jede Ziffer von 1 bis 9 genau einmal vor.', 'Die vorgegebenen Ziffern darfst du nicht ändern.', 'Ein richtig gebautes Sudoku hat genau eine Lösung.')],
      ['Lösungsweg 1: das einzige Feld', fig(B.sudoku('Sudoku-Beispiel: Die 8 im mittleren Block', L.sudoku.raster, { feld: L.sudoku.feld, ziffer: L.sudoku.ziffer, block: [30, 31, 32, 39, 40, 41, 48, 49, 50], sperren: L.sudoku.zeugen }), 'Wohin kommt die 8 im mittleren Block? Die vier markierten Achten lassen nur ein Feld übrig.')
        + p('Such dir eine Ziffer, die schon oft vorkommt, und einen Block, in dem sie noch fehlt. Streich in Gedanken alle Zeilen und Spalten, in denen die Ziffer schon steht. Bleibt im Block nur ein Feld übrig, gehört sie dorthin. Im Bild sperren zwei Achten die unteren beiden Zeilen des Blocks und zwei weitere die mittlere und rechte Spalte.')],
      ['Lösungsweg 2: die einzige Zahl', p('Schau dir ein einzelnes Feld an und streich alle Ziffern, die in seiner Zeile, seiner Spalte oder seinem Block schon stehen. Bleibt nur eine übrig, trag sie ein. Das klappt besonders gut in fast vollen Zeilen und Blöcken.')],
      ['Lösungsweg 3: Paare', p('Stehen in zwei Feldern einer Zeile, einer Spalte oder eines Blocks nur dieselben zwei Möglichkeiten, gehören diese beiden Ziffern dorthin. Aus allen anderen Feldern dieser Zeile, Spalte oder dieses Blocks kannst du sie streichen. Dafür brauchst du Notizen.')],
      ['So kommst du schneller voran', ul('Fang mit der Ziffer an, die am häufigsten vorgegeben ist.', 'Schreib bei schweren Rätseln kleine Notizen in die Felder und streich sie laufend.', 'Rate nicht. Ein falsch geratenes Feld fällt oft erst viel später auf.')]
    ],
    fragen: [
      ['Muss man für Sudoku rechnen können?', 'Nein. Die Ziffern sind nur Zeichen, man könnte auch neun Bilder nehmen.'],
      ['Müssen auch die Diagonalen stimmen?', 'Beim normalen Sudoku nicht. Das gilt nur für die Variante X-Sudoku.'],
      ['Wie viele Vorgaben braucht ein Sudoku mindestens?', 'Mindestens 17. Mit weniger Vorgaben gibt es immer mehr als eine Lösung oder gar keine.'],
      ['Wo kann ich täglich ein neues Sudoku spielen?', 'In Neunmalklug auf PlaySaal. Dort gibt es jeden Tag ein Sudoku, das für alle gleich ist, und freie Rätsel in vier Stufen.']
    ]
  }
];
