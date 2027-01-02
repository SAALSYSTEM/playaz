// Mau-Mau – Bildadressen. Eigene Bilder schreibt tools/mau-mau-assets.py aus design/mau-mau/, Figuren, Wurfsachen und Spielzimmer kommen aus Hitzköpfe.
const HITZ = /^(figur-|kopf-|klatscher-|roboter|tomate|torte|blumen|wecker|stube)/;
export const adresse = (name) => new URL(`${HITZ.test(name) ? '../hitzkoepfe' : '.'}/img/${name}.webp?v=1`, import.meta.url).href;
const lager = new Map();
function bild(name) {
  let b = lager.get(name); if (!b) { const im = new Image(); im.decoding = 'async'; im.src = adresse(name); b = im.decode().catch(() => { lager.delete(name); }); lager.set(name, b); } return b;
}
export const lade = (namen, ms = 6000) => Promise.race([Promise.all(namen.map(bild)), new Promise((r) => setTimeout(r, ms))]);
// Farben der Figuren (hell, dunkel) wie in Hitzköpfe
export const FARBE = {
  rot: ['#e02b2b', '#8f1414'], blau: ['#1b6ff0', '#0d3c94'], gelb: ['#ffd21c', '#b07d00'], gruen: ['#2f9e44', '#155c26'], orange: ['#ff8a00', '#a84c00'],
  lila: ['#a038c8', '#5a1577'], tuerkis: ['#1cc4c4', '#0b7070'], pink: ['#ff6bb3', '#ab2168'], weiss: ['#f7f4ec', '#9a8f7a'], schwarz: ['#33333f', '#0e0e14']
};
