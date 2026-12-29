// Guten Rutsch! – Bildliste (Name: Breite durch Höhe). FERTIG schreibt tools/guten-rutsch-assets.py; was dort fehlt, zeichnet platzhalter.js.
export const FERTIG = {'pitter_sitz': 0.8549, 'pitter_kurve': 0.8338, 'pitter_flug': 0.8918, 'pitter_bauch': 0.7863, 'pitter_purzel': 0.9077, 'pitter_blick': 0.6544, 'jeck_clown-sitz': 0.6807, 'jeck_clown-flug': 0.6702, 'jeck_gardist-sitz': 0.6649, 'jeck_gardist-flug': 0.7018, 'jeck_biene-sitz': 0.6755, 'jeck_biene-flug': 0.7071, 'jeck_cowboy-sitz': 0.7282, 'jeck_cowboy-flug': 0.723, 'vorn_blitz': 0.8625, 'vorn_jubel': 0.6232, 'vorn_weg': 0.9339, 'vorn_winkt': 0.6357, 'holz': 0.9813, 'blech': 1.597, 'reifen': 1.1507, 'reibekuchen': 1.2245, 'wanne': 2.069, 'sofa': 1.573, 'kam0': 1.9444, 'kam1': 1.9626, 'kam2': 1.9626, 'gold': 1.9811, 'strauss': 0.8333, 'schirm': 1.05, 'seife': 1.1732, 'ring': 1.0714, 'schwein': 0.9857, 'mann': 0.8386, 'tonnen': 1.4232, 'roller': 1.1377, 'baum': 1.4074, 'bake': 1.1875, 'saeule': 0.7295, 'auto-rot': 1.0411, 'auto-tuerkis': 0.9568, 'auto-taxi': 1.0585, 'laterne': 0.2574, 'blitzer': 0.4125, 'bude': 1.0864, 'tanne': 0.6936, 'gondel': 0.9, 'heinzel': 1.3182, 'bahn-seite': 3.0303, 'bahn-heck': 0.6689, 'pflug': 1.0494, 'haus-e1': 0.3617, 'haus-e2': 0.367, 'haus-e3': 0.3585, 'haus-e4': 0.3649, 'haus-a1': 0.2944, 'haus-a2': 0.2944, 'haus-a3': 0.2956, 'haus-a4': 0.2944, 'haus-a5': 0.2956, 'tor': 1.4803, 'martin': 0.6711, 'helios': 0.3921, 'rad': 0.945, 'dom': 0.6125, 'schloesser': 3.1508, 'himmel': 1.5};
// Figuren: Bildhöhe im Verhältnis zur sitzenden Figur. Stadttor: Breite in Metern (Durchfahrt = 8,6 m) und Höhe des Bogenansatzes
export const FIGUR_HOCH = 1.014, TOR = { breite: 16.58, ansatz: 0.245 };
const speicher = new Map();

export const adresse = (name) => FERTIG[name] ? new URL(`./img/${name}.webp`, import.meta.url).href : '';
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
