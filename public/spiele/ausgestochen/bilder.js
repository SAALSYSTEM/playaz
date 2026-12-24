// Ausgestochen! – Bilder laden. FERTIG schreibt tools/ausgestochen-assets.py (Name -> Datei in img/).
export const FERTIG = {'teig': 'teig.webp', 'keks-stern': 'keks-stern.webp', 'roh-stern': 'roh-stern.webp', 'keks-herz': 'keks-herz.webp', 'roh-herz': 'roh-herz.webp', 'keks-tanne': 'keks-tanne.webp', 'roh-tanne': 'roh-tanne.webp', 'keks-mond': 'keks-mond.webp', 'roh-mond': 'roh-mond.webp', 'keks-glocke': 'keks-glocke.webp', 'roh-glocke': 'roh-glocke.webp', 'keks-mann': 'keks-mann.webp', 'roh-mann': 'roh-mann.webp', 'keks-faeustling': 'keks-faeustling.webp', 'roh-faeustling': 'roh-faeustling.webp', 'keks-rentier': 'keks-rentier.webp', 'roh-rentier': 'roh-rentier.webp', 'keks-flocke': 'keks-flocke.webp', 'roh-flocke': 'roh-flocke.webp', 'keks-haus': 'keks-haus.webp', 'roh-haus': 'roh-haus.webp', 'keks-geschenk': 'keks-geschenk.webp', 'roh-geschenk': 'roh-geschenk.webp', 'keks-stange': 'keks-stange.webp', 'roh-stange': 'roh-stange.webp', 'keks-stiefel': 'keks-stiefel.webp', 'roh-stiefel': 'roh-stiefel.webp', 'keks-engel': 'keks-engel.webp', 'roh-engel': 'roh-engel.webp', 'keks-pferd': 'keks-pferd.webp', 'roh-pferd': 'roh-pferd.webp', 'keks-katze': 'keks-katze.webp', 'roh-katze': 'roh-katze.webp', 'keks-pilz': 'keks-pilz.webp', 'roh-pilz': 'roh-pilz.webp', 'keks-krone': 'keks-krone.webp', 'roh-krone': 'roh-krone.webp', 'nudelholz': 'nudelholz.webp', 'handschuh': 'handschuh.webp', 'dose-offen': 'dose-offen.webp', 'dose': 'dose.webp', 'blech': 'blech.webp', 'ofen': 'ofen.webp', 'guss-weiss': 'guss-weiss.webp', 'guss-rosa': 'guss-rosa.webp', 'guss-gruen': 'guss-gruen.webp', 'streu-bunt': 'streu-bunt.webp', 'streu-perlen': 'streu-perlen.webp', 'streu-schoko': 'streu-schoko.webp', 'mandel': 'mandel.webp', 'kirsche': 'kirsche.webp', 'linse': 'linse.webp', 'wichtel-winkt': 'wichtel-winkt.webp', 'wichtel-jubelt': 'wichtel-jubelt.webp', 'wichtel-stern': 'wichtel-stern.webp', 'katze-kopf': 'katze-kopf.webp', 'pfote': 'pfote.webp', 'katze-keks': 'katze-keks.webp', 'tisch': 'tisch.webp', 'kueche': 'kueche.webp'};
// Kundschaft aus der Schneemann-Werkstatt
const FREMD = {
  hase: '../schneemann-werkstatt/img/hase_muetzchen.webp', fuchs: '../schneemann-werkstatt/img/fuchs_schal.webp', pinguin: '../schneemann-werkstatt/img/pinguin_ohrenschuetzer.webp',
  baer: '../schneemann-werkstatt/img/eisbaer_bommelmuetze.webp', hoernchen: '../schneemann-werkstatt/img/eichhoernchen_handschuhe.webp', eule: '../schneemann-werkstatt/img/eule_schal.webp'
};
const lager = new Map();
export const adresse = (name) => new URL(FERTIG[name] ? './img/' + FERTIG[name] : FREMD[name], import.meta.url).href;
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
