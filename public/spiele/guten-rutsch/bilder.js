// Guten Rutsch! – Bildliste. FERTIG schreibt tools/guten-rutsch-assets.py; was dort fehlt, zeichnet platzhalter.js.
export const FERTIG = {};
// Figuren: Bildhöhe im Verhältnis zur sitzenden Figur. Stadttor: Breite in Metern (Durchfahrt = 8,6 m) und Höhe des Bogenansatzes
export const FIGUR_HOCH = 1, TOR = { breite: 17.2, ansatz: 0.42 };
const speicher = new Map();

export const adresse = (name) => FERTIG[name] ? new URL('./img/' + FERTIG[name], import.meta.url).href : '';
export function bild(name) {                                   // Promise: Bild oder Zeichenfläche mit width/height
  if (!speicher.has(name)) speicher.set(name, hole(name));
  return speicher.get(name);
}
async function hole(name) {
  if (FERTIG[name]) {
    const im = new Image(); im.decoding = 'async'; im.src = adresse(name);
    try { await im.decode(); return im; } catch { /* dann eben gezeichnet */ }
  }
  return (await import('./platzhalter.js')).zeichne(name);
}
export async function alsUrl(name) {                           // für <img> in Menü und Büdchen
  if (FERTIG[name]) return adresse(name);
  return (await bild(name)).toDataURL('image/png');
}
