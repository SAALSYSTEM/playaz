// Dauerhafte IDs = Zeilenposition. Optionen in der Reihenfolge Abenteuer, Herz, Plan.
// Beim Spielen wird die Anzeige für beide Seiten identisch gemischt.
export const topics=['Kopfkino','Wir zwei','Jackpot','Abenteuer','Typisch du','Feierabend'];
const rows=`
Eine Superkraft für immer. Welche nimmst du?|🦅 Fliegen|🧠 Gedanken lesen|⏸️ Zeit anhalten
Dein Kühlschrank spricht. Was fragst du zuerst?|👽 Woher kommst du?|🥹 Magst du mich?|🥛 Ist die Milch noch gut?
Ein Tier übernimmt deinen Job. Wer kriegt ihn?|🐙 Krake|🐶 Labrador|🦉 Eule
Du darfst auf einer Wolke parken. Was stellst du drauf?|🎢 Achterbahn|🛏️ Riesenbett|🔭 Sternwarte
Ein Knopf ändert dein Leben. Welcher ist deiner?|🎲 Zufall|⏪ Nochmal erleben|↩️ Rückgängig
Du wachst als Geist auf. Dein erster Streich?|🎹 Klavier spielen|👋 Im Spiegel winken|🔑 Schlüssel verstecken
Du bekommst ein winziges Haustier. Welches?|🐉 Drache|🦄 Einhorn|🤖 Roboter
Ein Tag unsichtbar. Wohin schleichst du dich?|🚀 Raumstation|🎤 Backstage|🏦 Tresorraum
Dein Leben bekommt eine Tonspur. Was läuft?|🎸 Gitarrensolo|🎻 Filmmusik|🎙️ Sportkommentar
Du kannst einen Geruch auf Knopfdruck erzeugen.|🌧️ Sommerregen|🍪 Frische Kekse|☕ Morgenkaffee
Du darfst eine Tür in deiner Wohnung verzaubern.|🪐 Neuer Planet|🏝️ Privatstrand|🛒 Supermarkt
Dein Schatten hat einen eigenen Willen. Was macht er?|💃 Tanzt|🫶 Formt Herzen|🕵️ Beobachtet alle
Du schrumpfst auf fünf Zentimeter. Dein Fahrzeug?|🪲 Käfer|🐹 Hamster|🚂 Modellbahn
Etwas regnet statt Wasser vom Himmel. Was darf es sein?|🎉 Konfetti|🍿 Popcorn|🪙 Münzen
Ein Dino zieht nebenan ein. Was machst du?|🦖 Draufreiten|🥬 Füttern|📸 Beweisfoto
Welches Möbelstück soll dich überallhin fahren?|🛁 Badewanne|🛋️ Sofa|🪑 Bürostuhl
Du hast einen Klon für einen Tag. Was macht ihr?|🎭 Leute verwirren|🎮 Gegeneinander spielen|🧽 Arbeit teilen
Jedes Mal, wenn du niest, passiert etwas. Was?|🎆 Feuerwerk|🌸 Blumen blühen|💡 Licht geht an
Welche Sprache sprichst du ab morgen fließend?|👾 Alien|🐱 Katzisch|💻 Jede Programmiersprache
Ein Zauberhut liefert täglich eine Sache. Was ziehst du heraus?|🎁 Überraschung|💌 Liebesbrief|🎫 Gratis-Ticket
Dein neues Lachen klingt wie ein Tier. Welches?|🐬 Delfin|🐷 Ferkel|🦆 Ente
Du darfst den Mond umgestalten. Wie sieht er aus?|🪩 Discokugel|🙂 Smiley|🕰️ Uhr
Was wäre dein völlig nutzloses Talent?|🤸 Rückwärtssalto im Schlaf|🐦 Mit Tauben flirten|🍚 Reiskörner zählen
Ein Aufzug hat drei Knöpfe. Welchen drückst du?|♾️ Unendlich|🌅 Schönster Moment|🔮 Morgen
Was soll bei deinem Auftritt automatisch passieren?|🌪️ Wind im Haar|👏 Applaus|🚪 Türen gehen auf
Ihr strandet am Bahnhof. Der nächste Zug kommt in drei Stunden.|🗺️ Stadt erkunden|🍰 Ins Café|🃏 Karten spielen
Ein Freund zieht um. Was übernimmst du?|🚚 Transporter fahren|🍕 Essen besorgen|📦 Kisten beschriften
Ihr verpasst den letzten Bus. Was jetzt?|🚶 Nachtwanderung|🛋️ Bei Freunden schlafen|🚕 Taxi teilen
Was wäre euer legendärer Teamname?|🔥 Brandgefahr|🧇 Waffelherzen|🦊 Schlaue Füchse
Jemand hat Liebeskummer. Was bringst du mit?|🎤 Karaoke-Mikro|🍫 Schokolade|🧩 Ablenkungsspiel
Ein freier Samstag zu zweit. Was machen wir?|🧗 Klettern|🧺 Picknick|🧑‍🍳 Kochkurs
Du planst eine Überraschung. Was wird es?|🎟️ Konzert|📷 Fotoalbum|🗓️ Ein freier Tag
Zwei Stunden Autofahrt. Wer bist du?|🎶 DJ|🍬 Snackverteiler|🧭 Navi
Was schickst du am liebsten in den Gruppenchat?|😂 Memes|🐾 Tierbilder|📍 Treffpunkt
Du darfst eine Sache über mich erfahren.|🫣 Peinlichste Story|💭 Größter Traum|🕵️ Erstes Urteil über mich
Bei einem Streit im Freundeskreis bist du zuerst wer?|🎭 Stimmungsmacher|🤝 Vermittler|⚖️ Schiedsrichter
Euer Song läuft im Supermarkt. Was tust du?|🕺 Loslegen|🎵 Mitsummen|📱 Song speichern
Du bekommst einen riesigen Blumenstrauß. Was machst du?|🌷 Weiterverteilen|💐 Auf den Tisch stellen|📖 Blüten pressen
Ein Freund kocht richtig schlecht. Was sagst du?|😅 Bestellen wir Pizza?|🥰 Danke fürs Kochen!|🧂 Da fehlt Salz.
Was ist für dich das schönste Kompliment?|⭐ Du traust dich was.|💛 Du verstehst mich.|💡 Du hast die besten Ideen.
Ihr dürft ein Jahr zusammen etwas lernen. Was?|🏄 Surfen|💃 Tanzen|🗣️ Eine Sprache
Deine Freunde stehen spontan vor der Tür. Was passiert?|🎊 Party starten|☕ Kaffee aufsetzen|🧹 Erst mal aufräumen
Ihr baut ein Baumhaus. Was muss unbedingt rein?|🪢 Seilrutsche|🛏️ Hängematte|🔐 Geheime Falltür
Eine Person kommt immer zu spät. Deine Strategie?|🚶 Schon mal los|🙂 Einfach warten|⌚ Frühere Uhrzeit nennen
Ihr habt euch verlaufen. Was sagst du?|🌍 Cool, Neuland!|🍦 Erst mal Eis?|🗺️ Gib mir die Karte.
Welche Nachricht freut dich am meisten?|🎫 Ich hab Tickets!|💬 Musste an dich denken.|✅ Hab ich schon erledigt.
Zusammen im Escape Room. Was machst du zuerst?|🗝️ Alles ausprobieren|🙌 Team motivieren|🔎 Hinweise sortieren
Was wäre eure gemeinsame Tradition?|🚆 Jährlicher Blindtrip|🥐 Sonntagsfrühstück|🎲 Fester Spieleabend
Du darfst einer Person eine Stunde schenken. Wem?|🎸 Deinem Idol|🧡 Deinem Lieblingsmenschen|🪞 Deinem jüngeren Ich
Ein fremder Hund folgt euch. Was machst du?|🏃 Mit ihm laufen|🐕 Streicheln|🏷️ Halsband prüfen
Eine Million Euro. Was gönnst du dir zuerst?|🌍 Weltreise|🏠 Haus für die Familie|📈 Finanzielle Freiheit
Ein Leben lang kostenlos. Was wählst du?|✈️ Flüge|🍝 Restaurantbesuche|🏡 Wohnen
Du findest 20 Euro in deiner Winterjacke.|🎰 Los kaufen|🍩 Jemanden einladen|👛 Einstecken
Du bekommst einen Privatservice. Welchen?|🚁 Pilot|👨‍🍳 Privatkoch|🧹 Reinigungskraft
Du gewinnst eine Insel. Was baust du zuerst?|🎡 Freizeitpark|🏖️ Strandbar|☀️ Solaranlage
Ein Laden gehört dir für zehn Minuten. Welcher?|🏎️ Autohaus|💎 Juwelier|💻 Elektronikmarkt
Wofür würdest du freiwillig mehr bezahlen?|🎢 Adrenalin|🛏️ Komfort|⏱️ Zeitersparnis
Ein goldener Schlüssel öffnet eine Tür.|🏰 Schloss|🌴 Villa am Meer|🏦 Bankschließfach
Du hast 100 Euro und musst sie heute ausgeben.|🎯 Neues Hobby|🥘 Essen für alle|👟 Gute Schuhe
Welche Sammlung würdest du gern erben?|🏍️ Oldtimer|🎨 Gemälde|🪙 Goldmünzen
Welches Luxusproblem hättest du am liebsten?|🛥️ Yacht zu groß|🎉 Zu viele Einladungen|🏘️ Zu viele Häuser
Du darfst einen Raum anbauen. Was wird es?|🎳 Bowlingbahn|🎬 Heimkino|📚 Bibliothek
Was ist für dich echter Luxus?|🗺️ Morgen einfach weg|🫂 Viel Zeit füreinander|⏰ Nie wieder Wecker
Ein Jahr bezahlte Auszeit. Was machst du?|🚐 Roadtrip|🌱 Garten anlegen|🎓 Etwas Neues lernen
Du darfst ein Geschäft eröffnen. Welches?|🎮 Spielhalle|🧁 Konditorei|📕 Buchladen
Welche Rechnung soll für immer verschwinden?|⛽ Tanken|🛒 Lebensmittel|⚡ Strom
Ein Wunsch wird erfüllt, aber erst in zehn Jahren.|🚀 Flug ins All|🏡 Ein Zuhause am See|💰 Früher Ruhestand
Welchen Automaten stellst du in deinen Flur?|🎁 Überraschungspakete|🍦 Softeis|☕ Espressobar
Was würdest du am ehesten ersteigern?|🎸 Legendäre Gitarre|🧸 Spielzeug von früher|⌚ Seltene Uhr
Eine Jahreskarte deiner Wahl. Wohin geht’s?|🎢 Achterbahnpark|🧖 Therme|🚆 Alle Züge
Du kannst eine Erfindung finanzieren. Welche?|🌀 Teleporter|🐕 Tierübersetzer|🧺 Wäschefalter
Du hast Geld für ein verrücktes Bett.|🚀 Schwebebett|☁️ Wolkenbett|🌡️ Perfekte Temperatur
Du darfst ein Gebäude in deiner Stadt stiften.|🛹 Skatehalle|🐈 Tierheim|🔬 Forschungslabor
Welche Währung würdest du einführen?|✨ Mutpunkte|💞 Gute Taten|🕒 Minuten
Welche Kiste nimmst du ohne reinzusehen?|🏴‍☠️ Piratenschatz|📷 Erinnerungen|💶 Garantiert 500 Euro
Die Zombies kommen. Wo versteckst du dich?|🏰 Burg|🛒 Supermarkt|🔨 Baumarkt
Du bist allein auf einer Insel. Ein Gegenstand ist erlaubt.|🛶 Boot|📻 Radio|🗡️ Taschenmesser
Im Wald leuchtet eine Tür. Was tust du?|🚪 Durchgehen|👋 Anklopfen|👣 Spuren suchen
Eine Raumkapsel landet im Garten. Deine Reaktion?|👽 Einsteigen|🍵 Tee anbieten|📹 Filmen
Ein Vulkan bricht im Film aus. Welches Fahrzeug nimmst du?|🏍️ Motorrad|🚐 Kleinbus|🚁 Hubschrauber
Du darfst eine versunkene Welt erkunden.|🤿 Tiefsee|🏛️ Antike Stadt|🦕 Urzeit
Du musst eine Nacht im Museum verbringen. Wo schläfst du?|🦴 Unter dem Dino|🖼️ Bei den Bildern|🛡️ Hinter den Rüstungen
Der Strom fällt für einen Abend aus. Was holst du?|🔦 Taschenlampe|🕯️ Kerzen|🔋 Powerbank
Eine Schatzkarte zeigt drei Wege. Welchen gehst du?|🌋 Über den Vulkan|🌳 Durch den Wald|🌊 Am Fluss entlang
Welches Tier begleitet dich auf einer Expedition?|🦅 Adler|🐕 Hund|🐪 Kamel
Ein Drache bewacht die Brücke. Dein Plan?|🏃 Vorbeisprinten|🍗 Mit Essen locken|🧩 Rätsel stellen
Du hörst ein Geräusch im Keller. Was nimmst du mit?|🏏 Baseballschläger|🐕 Den Hund|💡 Taschenlampe
Eine Zeitmaschine steht bereit. Wohin reist du?|🦖 Zu den Dinos|📼 In deine Kindheit|🏙️ Ins Jahr 2200
Wie kommst du über eine tiefe Schlucht?|🪂 Gleitschirm|🌉 Hängebrücke|🚠 Seilbahn
Eine alte Flaschenpost treibt vorbei. Was steht drin?|🗺️ Schatzkoordinaten|❤️ Liebeserklärung|🔢 Geheimcode
Welches Versteck würde niemand finden?|🌊 Unterwasserhöhle|📚 Hinter dem Bücherregal|🧱 Im doppelten Boden
Eine Woche ohne Handy. Wo bist du am liebsten?|🥾 In den Bergen|🏝️ Auf einer Insel|🏡 Zu Hause
Du bist Kapitän eines Schiffes. Wohin geht’s?|🧊 Antarktis|🐠 Karibik|⚓ Nächster Hafen
Was darf in deinem geheimen Hauptquartier nie fehlen?|🎯 Trainingsraum|🍿 Snacklager|🖥️ Kontrollzentrum
Ein Riese fragt nach dem Weg. Wie hilfst du?|🧗 Auf die Schulter steigen|🤗 Mitgehen|🗺️ Karte zeichnen
Du hörst nachts ein Klopfen am Zelt. Was machst du?|⛺ Aufmachen|🗣️ „Wer ist da?“ rufen|🤫 Ganz still sein
In welcher Welt würdest du eine Woche überleben wollen?|🏴‍☠️ Pirateninsel|🧚 Feenwald|🤖 Roboterstadt
Du hast eine magische Rüstung. Was kann sie?|⚡ Superspeed|🩹 Heilen|🛡️ Alles abwehren
Im Labyrinth gibt es drei Hinweise. Wem vertraust du?|🧭 Bauchgefühl|🦜 Sprechender Papagei|➡️ Pfeile an der Wand
Welche Prüfung traust du dir am ehesten zu?|🪂 Fallschirmsprung|🎤 Vor 1.000 Leuten singen|♟️ Schach gegen einen Profi
Du betrittst eine Party. Wohin zuerst?|🪩 Tanzfläche|👋 Bekannte suchen|🥨 Buffet prüfen
Was motiviert dich am meisten?|🏆 Herausforderung|👏 Anerkennung|✅ Fortschritt
Du hast einen schlechten Tag. Was hilft?|🏃 Auspowern|🫂 Umarmung|🎧 Ruhe
Dein perfektes Tempo am Morgen?|🚀 Sofort los|😴 Noch fünf Minuten|📋 Feste Routine
Dein Leben als Film. Welches Genre?|💥 Action|🥰 Romantik|🕵️ Krimi
Womit würdest du eine Talentshow gewinnen?|🎭 Improvisieren|🤣 Leute aufmuntern|🧠 Wissen
Was nervt dich am meisten?|🐌 Langeweile|🙄 Unhöflichkeit|⌛ Unpünktlichkeit
Du hast ein leeres Notizbuch. Was kommt rein?|✏️ Kritzeleien|📖 Tagebuch|☑️ Listen
Was ist dein Lieblingsplatz im Auto?|🏎️ Am Steuer|🎵 Beifahrersitz|😴 Hinten für mich
Du bist eine Wetterlage. Welche?|🌩️ Gewitter|🌞 Sonnenschein|🌤️ Leichte Brise
Du bist ein Knopf auf der Fernbedienung.|⏩ Vorspulen|🔁 Wiederholen|🔇 Stumm
Du bekommst eine mysteriöse Einladung.|🎉 Sofort zusagen|💬 Wer kommt noch?|🔍 Erst mal googeln
Bei welchem Spiel wirst du ehrgeizig?|🏓 Tischtennis|🎤 Lieder erraten|♟️ Schach
Dein idealer Arbeitsplatz?|🌍 Überall unterwegs|🫖 Gemütliches Café|🖥️ Eigenes Büro
Was willst du besser können?|🎸 Gitarre spielen|👂 Zuhören|🧮 Kopfrechnen
Du hast eine Stunde geschenkt bekommen.|🚲 Rausgehen|☎️ Jemanden anrufen|🛌 Schlaf nachholen
Der letzte Keks liegt auf dem Teller.|😋 Schnell nehmen|💞 Teilen|🤔 Erst mal abwarten
Wie packst du für eine Reise?|🎒 Fünf Minuten vorher|🧳 Viel zu viel|📝 Nach Liste
Du bist ein Brettspiel. Welche Regel gilt?|🎲 Noch mal würfeln|🤝 Alle gewinnen|📐 Keine Ausnahmen
Was würdest du am liebsten abstellen?|🚦 Rote Ampeln|😤 Schlechte Laune|📨 Spam
Du hörst deinen Lieblingssong. Was passiert?|🎙️ Laut mitsingen|🥹 Erinnerungen kommen|🔁 Direkt auf Repeat
Welche Farbe hat deine Energie heute?|🧡 Orange|💜 Violett|💙 Blau
Welches Motto passt am ehesten zu dir?|🔥 Einfach machen|💛 Gemeinsam geht’s besser|🔍 Erst mal schauen
Eine Entscheidung steht an. Wer hat das letzte Wort?|🪙 Münzwurf|❤️ Herz|🧠 Kopf
Was ist deine heimliche Stärke?|🎬 Spontane Einfälle|🤗 Menschen lesen|🗂️ Chaos ordnen
Ein Essen für den Rest deines Lebens. Welches?|🌮 Tacos|🍕 Pizza|🍝 Nudeln
Welche Beilage verdient die Hauptrolle?|🌶️ Jalapeños|🍟 Pommes|🥔 Kartoffeln
Ein Wochenende in Europa. Wohin?|🛵 Rom|🥐 Paris|🚲 Amsterdam
Ein Tag am Meer. Was machst du?|🏄 Wellenreiten|☀️ Sonnenbaden|🐚 Muscheln suchen
Welches Frühstück gewinnt?|🥞 Pancakes|🥐 Croissant|🥣 Müsli
Es ist 23 Uhr. Was bestellst du noch?|🥙 Döner|🍣 Sushi|🍔 Burger
Ein freier Abend im Dezember. Wohin?|⛸️ Eisbahn|🎄 Weihnachtsmarkt|🔥 An den Kamin
Welches Dessert geht immer?|🍨 Eisbecher|🍫 Schokokuchen|🍮 Pudding
Du darfst für immer nur eine Soße benutzen.|🌶️ Chili|🥫 Ketchup|🧄 Knoblauch
Dein Traumurlaub beginnt morgen.|🎒 Rucksacktour|🌴 Strandhotel|🏔️ Berghütte
Was ist der beste Platz im Kino?|🖥️ Ganz vorn|🍿 Letzte Reihe|🎯 Exakt mittig
Welche Hausarbeit würdest du sofort abschaffen?|🧼 Fenster putzen|👕 Wäsche falten|🍽️ Abwasch
Ein Tag im Freizeitpark. Wohin zuerst?|🎢 Achterbahn|💦 Wildwasserbahn|🎡 Riesenrad
Deine Pizza braucht noch einen Belag.|🍍 Ananas|🧀 Extra Käse|🍄 Pilze
Welches Getränk rettet den Nachmittag?|🧊 Eiskaffee|🍫 Kakao|🍵 Tee
Plötzlich schneit es. Dein erster Gedanke?|🛷 Schlitten fahren|⛄ Schneemann bauen|🧤 Wo sind meine Handschuhe?
Ein langer Flug. Welcher Platz?|🪟 Fenster|👫 Neben Freunden|🚶 Gang
Wie endet ein guter Sonntag?|🌇 Sonnenuntergang draußen|📺 Serie auf dem Sofa|📚 Buch im Bett
Du darfst eine Jahreszeit verdoppeln.|🌞 Sommer|🌷 Frühling|🍂 Herbst
Du kannst nur noch einen Snack ins Kino mitnehmen.|🧀 Nachos|🍿 Süßes Popcorn|🥨 Salzbrezeln
Was landet zuerst im Einkaufswagen?|🆕 Etwas Unbekanntes|🍓 Lieblingsobst|🍞 Brot
Ein Souvenir darf mit. Was kaufst du?|👒 Verrückter Hut|🧲 Kühlschrankmagnet|☕ Tasse
Wie isst du dein Ei am liebsten?|🍳 Spiegelei|🥚 Weich gekocht|🧂 Rührei
Die perfekte Unterkunft für eine Nacht?|🌲 Baumhaus|🌠 Glasiglu|🏨 Luxushotel
Der Wecker klingelt morgen ausnahmsweise nicht. Was passiert?|🌄 Früh raus zum Ausflug|🛌 Bis mittags schlafen|⏰ Trotzdem pünktlich wach
`.trim().split('\n');
export const questions=rows.map((row,id)=>{
  const [title,...choices]=row.split('|');
  return {title,choices,topic:topics[Math.floor(id/25)]};
});
export function draw(seed){
  let x=seed||123;
  function take(n){x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x*n/4294967296)}
  const chosen=topics.map((_,i)=>25*i+take(25));
  let extra;
  do extra=take(rows.length);while(chosen.includes(extra));
  chosen.push(extra);
  return Array.from({length:7},()=>chosen.splice(take(chosen.length),1)[0]);
}
export function order(id){
  return [[0,2,1],[1,0,2],[2,1,0],[1,2,0],[2,0,1],[0,1,2]][(id*7+Math.floor(id/6))%6];
}
