// Reihenfolge ist Teil der gespeicherten Einladungen. Neue Motive hinten ergänzen.
export const groups=['Tierisch','Unterwegs','Alltagshelden','Menschen','Fantasie','Lecker','Draußen','Völlig verrückt'];
export const prompts=[
'Elefant|Giraffe|Katze|Pinguin|Krokodil|Faultier|Schildkröte|Tintenfisch|Dackel|Eichhörnchen|Eule|Flamingo|Delfin|Igel|Fledermaus|Känguru|Krabbe|Kamel|Panda|Wal|Hahn|Pfau|Nashorn|Schnecke|Seepferdchen',
'Traktor|Fahrrad|Flugzeug|Segelschiff|Heißluftballon|Dampflok|Bagger|Rakete|Feuerwehrauto|U-Boot|Motorrad|Hubschrauber|Schubkarre|Rollschuh|Kutsche|Seilbahn|Leuchtturm|Wohnmobil|Schlitten|Ruderboot|Roller|Abschleppwagen|Skateboard|Riesenrad|Schatzkarte',
'Toilette|Zahnbürste|Kaffeemaschine|Gießkanne|Gitarre|Staubsauger|Regenschirm|Turnschuh|Kopfhörer|Wecker|Badewanne|Wäschekorb|Korkenzieher|Fernglas|Sonnenbrille|Schultasche|Mikrofon|Schere|Wasserkocher|Klobürste|Sofakissen|Schaukelstuhl|Schreibtischlampe|Teddybär|Kronleuchter',
'Weihnachtsmann|Pirat|Fußballspieler|Ballerina|Astronautin|Zauberer|Königin|Feuerwehrmann|Taucher|Jongleur|Detektivin|Koch mit Kochmütze|Schornsteinfeger|Schlafwandler|Schlagzeugerin|Bogenschütze|Skispringer|Zahnfee|Cowboy|Ritter|Surferin|Clown|Torwart|Friseurin|Dirigent',
'Drache|Einhorn|Außerirdischer|Meerjungfrau|Fliegender Teppich|Monster mit drei Augen|Zauberstab|Riesige Spinne|Kobold|Roboter|Spukschloss|Vampir|Hexe auf dem Besen|Schatztruhe|Schneemonster|Gespenst|Burg mit Zugbrücke|Wunschbrunnen|Fliegendes Schwein|Ufo|Zweiköpfige Schlange|Flaschengeist|Kleiner Troll|Riesenpilz mit Tür|Baumhaus im All',
'Pizzastück|Hamburger|Ananas|Pommes mit Ketchup|Eisbecher|Käse mit Löchern|Spiegelei|Croissant|Geburtstagstorte|Kokosnuss mit Strohhalm|Waffel|Brezel|Hotdog|Bananenschale|Nudeltopf|Taco|Lutscher|Teekanne|Kirschen|Wassermelone|Karotte|Popcorntüte|Donut|Zwiebel|Sushi',
'Vulkan|Schneemann|Sandburg|Sonnenblume|Palme auf einer Insel|Doppelter Regenbogen|Tannenbaum|Wasserfall|Lagerfeuer|Hängebrücke|Windmühle|Zelt|Kaktus|Berg mit Gipfelfahne|Blitz und Donner|Vogelnest|Schlitten im Schnee|Kleeblatt|Welle|Sternschnuppe|Baum mit Schaukel|Planet mit Ringen|Wolke mit Gesicht|Schneeflocke|Vogelhaus',
'Kuh auf dem Fahrrad|Tanzende Kartoffel|Katze im Bademantel|Hai mit Zahnbürste|Schnecke auf Rollschuhen|Pinguin in der Sauna|Banane mit Muskeln|Frosch mit Krone|Dino auf dem Klo|Oktopus am Schlagzeug|Hund im Heißluftballon|Toast mit Schnurrbart|Socken im Streit|Elefant im Ballettrock|Baum mit Turnschuhen|Kaktus beim Kuscheln|Flamingo auf Skiern|Huhn im Weltall|Wal in der Badewanne|Maus auf einem Motorrad|Gurke mit Sonnenbrille|Pirat mit Gummiente|Döner mit Beinen|Müde Kaffeemaschine|Giraffe im Cabrio'
].flatMap(g=>g.split('|'));
export const modes=[
 ['Blindzeichnen','Die Linie verschwindet sofort. Verlass dich auf dein Gefühl!'],
 ['Andere Hand','Zeichne mit deiner ungewohnten Hand. Die Linie bleibt sichtbar.'],
 ['Spiegelverkehrt','Du zeichnest nach rechts, der Stift geht nach links.'],
 ['Ein Strich','Sobald du loslässt, ist das Bild fertig.'],
 ['Tageschallenge','Alle zeichnen heute dasselbe Motiv mit unsichtbarer Linie.']
];
export function daily(date=new Date()){
  const berlin=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(date);
  return (Date.parse(berlin)/86400000*73+17)%prompts.length;
}
export function pick(mode,previous=-1){
  if(mode===4)return daily();
  let n;
  do n=Math.floor(Math.random()*prompts.length);while(n===previous);
  return n;
}
export const awards=['Beste Zeichnung','Lustigstes Bild','Größte Katastrophe'];
export const remarks=[
 'Der Louvre hat angerufen. Falsche Nummer.',
 'Die Ähnlichkeit ist verblüffend. Mit irgendwas.',
 'Der Stift bestreitet jede Beteiligung.',
 'Für das Original fehlt uns leider der Vergleich.',
 'Häng es an den Kühlschrank. Ganz oben.',
 'Da steckt viel Bewegung drin. Vor allem im Handgelenk.',
 'Die Kunstwelt ist noch in der Findungsphase.',
 'Das kommt ins Museum. Durch den Hintereingang.',
 'Kurz die Augen zukneifen. Jetzt passt’s!',
 'Man erkennt sofort, dass du Spaß hattest.',
 'Mutige Linienführung. Besonders die Kurven.',
 'Das Motiv hat sich kurz vor Schluss noch bewegt.'
];
