// Hitzköpfe – Bilder laden. Die Dateien schreibt tools/hitzkoepfe-assets.py aus design/hitzkoepfe/.
// Figurenstreifen: vier gleich breite Zellen (steht, jubelt, fliegt raus, kocht), der Fuß steht immer an derselben Stelle.
export const ZELLE = { b: 336, h: 384, fussX: 168, fussY: 376 };
const HOLZ = '../muehle/img/brett-holz.webp';                                        // dasselbe Holz wie bei Mühle, Dame und Backgammon
const lager = new Map();
export const adresse = (name) => new URL(name === 'holz' ? HOLZ : `./img/${name}.webp?v=1`, import.meta.url).href;
// Liefert { q, w, h, fertig }: q ist erst nach dem Laden zeichenbar, fertig ist das Versprechen dazu
export function bild(name) {
  let b = lager.get(name); if (b) return b;
  const im = new Image(); im.decoding = 'async'; im.src = adresse(name); b = { q: null, w: 1, h: 1, fertig: null };
  b.fertig = im.decode().then(() => { b.q = im; b.w = im.naturalWidth; b.h = im.naturalHeight; }).catch(() => { setTimeout(() => lager.delete(name), 1500); }); lager.set(name, b); return b;
}
export const lade = (namen, ms = 9000) => Promise.race([Promise.all(namen.map((n) => bild(n).fertig)), new Promise((r) => setTimeout(r, ms))]);
