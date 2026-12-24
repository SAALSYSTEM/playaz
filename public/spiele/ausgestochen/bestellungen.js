// Bestellungen, gebaut und auf Lösbarkeit geprüft von tools/ausgestochen-bestellungen.mjs (nicht von Hand ändern).
// formen = [Form, Anzahl, Sorte: 1 hell, 2 Schoko], teig = Angaben für neuerTeig(), katze = Besuche der Katze, neu = neue Form
export const BESTELLUNGEN = [
  { formen: [['stern', 3]], teig: { art: 'kreis', flaeche: 39291, seed: 20 }, katze: 0, neu: 'stern' },
  { formen: [['stern', 2], ['herz', 2]], teig: { art: 'oval', flaeche: 46500, seed: 37 }, katze: 0, neu: 'herz' },
  { formen: [['tanne', 3], ['herz', 2]], teig: { art: 'kreis', flaeche: 50657, seed: 54 }, katze: 0, neu: 'tanne' },
  { formen: [['mond', 5]], teig: { art: 'oval', flaeche: 42677, seed: 71 }, katze: 0, neu: 'mond' },
  { formen: [['glocke', 3], ['stern', 3]], teig: { art: 'eckig', flaeche: 64861, seed: 88 }, katze: 1, neu: 'glocke' },
  { formen: [['mann', 4], ['herz', 2]], teig: { art: 'kreis', flaeche: 62357, seed: 105 }, katze: 1, neu: 'mann' },
  { formen: [['faeustling', 4], ['mond', 2]], teig: { art: 'wolke', flaeche: 57047, seed: 122 }, katze: 0, neu: 'faeustling' },
  { formen: [['haus', 3], ['tanne', 3]], teig: { art: 'eckig', flaeche: 60933, seed: 139, loecher: 1 }, katze: 0, neu: 'haus' },
  { formen: [['stange', 6]], teig: { art: 'oval', flaeche: 43029, seed: 156, loecher: 1 }, katze: 0, neu: 'stange' },
  { formen: [['pilz', 4], ['stern', 3]], teig: { art: 'bohne', flaeche: 70782, seed: 173 }, katze: 1, neu: 'pilz' },
  { formen: [['geschenk', 2], ['herz', 2], ['stange', 2]], teig: { art: 'eckig', flaeche: 62388, seed: 190, mandeln: 2 }, katze: 0, neu: 'geschenk' },
  { formen: [['rentier', 4], ['glocke', 2]], teig: { art: 'kreis', flaeche: 65833, seed: 207, loecher: 1 }, katze: 1, neu: 'rentier' },
  { formen: [['katze', 3, 1], ['herz', 3, 2]], teig: { art: 'kreis', flaeche: 74923, seed: 224, schoko: 0.495 }, katze: 0, neu: 'katze' },
  { formen: [['stiefel', 4], ['stern', 3]], teig: { art: 'tropfen', flaeche: 79640, seed: 241, mandeln: 2 }, katze: 0, neu: 'stiefel' },
  { formen: [['krone', 4], ['mond', 3]], teig: { art: 'wolke', flaeche: 63487, seed: 258, loecher: 2 }, katze: 1, neu: 'krone' },
  { formen: [['engel', 4, 1], ['stern', 3, 2]], teig: { art: 'eckig', flaeche: 83253, seed: 275, schoko: 0.373 }, katze: 1, neu: 'engel' },
  { formen: [['pferd', 4], ['stange', 3]], teig: { art: 'bohne', flaeche: 65188, seed: 292, mandeln: 2 }, katze: 0, neu: 'pferd' },
  { formen: [['flocke', 4], ['mond', 3]], teig: { art: 'kreis', flaeche: 68487, seed: 309, loecher: 1 }, katze: 2, neu: 'flocke' },
  { formen: [['mann', 3], ['tanne', 3], ['stern', 3]], teig: { art: 'eckig', flaeche: 82463, seed: 326 }, katze: 1 },
  { formen: [['haus', 2, 2], ['pilz', 3, 1], ['stange', 2, 1]], teig: { art: 'oval', flaeche: 67994, seed: 343, loecher: 1, schoko: 0.336 }, katze: 0 },
  { formen: [['krone', 3], ['stiefel', 3], ['mond', 2]], teig: { art: 'tropfen', flaeche: 78818, seed: 360, mandeln: 3 }, katze: 1 },
  { formen: [['rentier', 3], ['flocke', 2], ['herz', 3]], teig: { art: 'wolke', flaeche: 85175, seed: 377, loecher: 2 }, katze: 2 },
  { formen: [['engel', 3, 1], ['glocke', 2, 1], ['tanne', 3, 2]], teig: { art: 'eckig', flaeche: 86148, seed: 394, mandeln: 2, schoko: 0.32 }, katze: 1 },
  { formen: [['stern', 2], ['tanne', 2], ['rentier', 2], ['mann', 2], ['mond', 2]], teig: { art: 'kreis', flaeche: 92494, seed: 411, loecher: 1, mandeln: 2 }, katze: 2 }
];
