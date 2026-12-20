// Freie Einzelrunden. Alle Angaben für Bild, Ansage und barrierefreie Beschriftung
// stehen auf der Vorderseite. Die Paar-ID ist davon unabhängig.
import { NAMEN } from './engine.js?v=2';

const bild = (id, name = NAMEN['gg-' + id]) => ({ bild: 'gg-' + id, name });
const motiv = (id) => ({ bild: id, name: NAMEN[id] });
const familie = [
  ['kuh', 'Kuh', 'kaelbchen', 'Kalb'], ['henne', 'Henne', 'kuekelein', 'Küken'],
  ['schaf', 'Schaf', 'laemmchen', 'Lamm'], ['pferd', 'Pferd', 'fohlenkind', 'Fohlen'],
  ['sau', 'Schwein', 'ferkelchen', 'Ferkel'], ['entenmutti', 'Ente', 'entenkind', 'Entenküken']
];
const geraeusche = [
  ['kuh', 'Kuh', 'Muuuuh'], ['schaf', 'Schaf', 'Mäh'], ['entenmutti', 'Ente', 'Quak quak'],
  ['sau', 'Schwein', 'Grunz grunz'], ['kuekelein', 'Küken', 'Piep piep'], ['henne', 'Henne', 'Gack gack']
];

export const LERNEN = {
  familie: {
    titel: 'Tierfamilien', icon: 'gg-kuh', ziel: 'Finde das Tier und sein Kind!',
    paare: familie.map(([a, x, b, y]) => [bild(a, x), bild(b, y)])
  },
  schatten: {
    titel: 'Schattenpaare', icon: 'gg-drache', ziel: 'Finde Bild und Schatten!',
    paare: ['drache', 'rakete', 'banane', 'anker', 'stiefel', 'krabbe'].map(id =>
      [bild(id), { ...bild(id), schatten: true, name: 'Schatten' }])
  },
  zusammen: {
    titel: 'Was passt?', icon: 'gg-hammer', ziel: 'Was gehört zusammen?',
    paare: [
      [motiv('feuerwehrmann'), motiv('feuerwehrauto')], [bild('kaninchen'), bild('moehre')],
      [bild('astronaut'), bild('rakete')], [bild('pirat'), bild('schiff')],
      [motiv('maus'), motiv('kaese')], [motiv('hexe'), motiv('kessel')]
    ]
  },
  zahlen: {
    titel: 'Zählen', icon: 'gg-apfel', ziel: 'Zähle die Äpfel und finde die Zahl!',
    paare: [1, 2, 3, 4, 5, 6].map(n => [
      { zahl: n, name: String(n) }, { menge: n, name: n === 1 ? 'Ein Apfel' : n + ' Äpfel' }
    ])
  },
  farben: {
    titel: 'Farben', icon: 'gg-erdbeere', ziel: 'Was hat die gleiche Farbe?',
    paare: [
      ['erdbeere', 'apfel', 'Rot'], ['banane', 'stiefel', 'Gelb'], ['birne', 'alien', 'Grün'],
      ['delfin', 'wal', 'Blau'], ['trauben', 'rochen', 'Lila'], ['kanne', 'qualle', 'Rosa']
    ].map(([a, b, farbe]) => [a, b].map(id => ({ ...bild(id), name: bild(id).name + ', ' + farbe })))
  },
  stimmen: {
    titel: 'Tierlaute', icon: 'gg-entenmutti', ziel: 'Welches Tier macht diesen Laut?',
    paare: geraeusche.map(([id, tier, laut]) => [bild(id, tier), { laut, name: laut }])
  },
  merken: {
    titel: 'Merkmeister', icon: 'gg-krone', ziel: 'Merk dir die Bilder!',
    paare: ['krone', 'wal', 'fahne', 'birne', 'sonne', 'helm', 'kanne', 'rakete'].map(id => [bild(id), bild(id)])
  }
};
