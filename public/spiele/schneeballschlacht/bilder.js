// Schneeballschlacht – Bilder laden. FERTIG und TIERE schreibt tools/schneeballschlacht-assets.py.
export const FERTIG = {'tier-hase': 'tier-hase.webp', 'tier-fuchs': 'tier-fuchs.webp', 'tier-pinguin': 'tier-pinguin.webp', 'tier-hoernchen': 'tier-hoernchen.webp', 'tier-eule': 'tier-eule.webp', 'tier-baer': 'tier-baer.webp', 'jubel-hase': 'jubel-hase.webp', 'jubel-fuchs': 'jubel-fuchs.webp', 'jubel-pinguin': 'jubel-pinguin.webp', 'jubel-hoernchen': 'jubel-hoernchen.webp', 'jubel-eule': 'jubel-eule.webp', 'jubel-baer': 'jubel-baer.webp', 'hand-formt': 'hand-formt.webp', 'hand-ball': 'hand-ball.webp', 'hand-leer': 'hand-leer.webp', 'hand-riese': 'hand-riese.webp', 'ball': 'ball.webp', 'riesenball': 'riesenball.webp', 'eisball': 'eisball.webp', 'koeder': 'koeder.webp', 'schaufel': 'schaufel.webp', 'kakao': 'kakao.webp', 'schlitten': 'schlitten.webp', 'dachschnee': 'dachschnee.webp', 'hund': 'hund.webp', 'klatscher-1': 'klatscher-1.webp', 'klatscher-2': 'klatscher-2.webp', 'klatscher-3': 'klatscher-3.webp', 'klatscher-4': 'klatscher-4.webp', 'mauer': 'mauer.webp', 'schanze': 'schanze.webp', 'wald': 'wald.webp', 'eisburg': 'eisburg.webp', 'titel': 'titel.webp', 'mann-rumpf': 'mann-rumpf.webp', 'mann-kopf': 'mann-kopf.webp'};
// Maße der Tierbilder: vier gleich breite Posen nebeneinander (lauert, holt aus, hat geworfen, getroffen); x = Körpermitte in der Zelle
export const TIERE = {'hase': {'w': 348, 'h': 387, 'x': 165}, 'fuchs': {'w': 346, 'h': 406, 'x': 168}, 'pinguin': {'w': 350, 'h': 356, 'x': 171}, 'hoernchen': {'w': 348, 'h': 339, 'x': 172}, 'eule': {'w': 352, 'h': 372, 'x': 153}, 'baer': {'w': 344, 'h': 423, 'x': 157}};
const DORF = '../schneemann-werkstatt/img/dorfplatz.webp';                 // Platz 1 ist der Dorfplatz aus der Schneemann-Werkstatt
const lager = new Map();
export const adresse = (name) => new URL(name === 'dorf' ? DORF : './img/' + FERTIG[name], import.meta.url).href;
// Liefert { q, w, h, fertig }: q ist erst nach dem Laden zeichenbar, fertig ist das Versprechen dazu
export function bild(name) {
  let b = lager.get(name);
  if (b) return b;
  const im = new Image(); im.decoding = 'async'; im.src = adresse(name);
  b = { q: null, w: 1, h: 1, fertig: null };
  b.fertig = im.decode().then(() => { b.q = im; b.w = im.naturalWidth; b.h = im.naturalHeight; }).catch(() => { lager.delete(name); });
  lager.set(name, b);
  return b;
}
export const lade = (namen, ms = 9000) => Promise.race([Promise.all(namen.map((n) => bild(n).fertig)), new Promise((r) => setTimeout(r, ms))]);
