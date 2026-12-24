// Schornstein-Post – Bilder laden. FERTIG schreibt tools/schornstein-post-assets.py (Name -> Datei in img/).
export const FERTIG = {'schlitten': 'schlitten.webp', 'tier-rentier': 'tier-rentier.webp', 'tier-rentier-b': 'tier-rentier-b.webp', 'tier-einhorn': 'tier-einhorn.webp', 'tier-einhorn-b': 'tier-einhorn-b.webp', 'tier-dino': 'tier-dino.webp', 'tier-dino-b': 'tier-dino-b.webp', 'g-rot': 'g-rot.webp', 'g-blau': 'g-blau.webp', 'g-gruen': 'g-gruen.webp', 'g-gold': 'g-gold.webp', 'zimt': 'zimt.webp', 'glocke': 'glocke.webp', 'katze': 'katze.webp', 'katze-froh': 'katze-froh.webp', 'mann': 'mann.webp', 'elster-a': 'elster-a.webp', 'elster-b': 'elster-b.webp', 'wolke': 'wolke.webp', 'lok': 'lok.webp', 'wichtel': 'wichtel.webp', 'ballon': 'ballon.webp', 'baum': 'baum.webp', 'haus-dorf-1': 'haus-dorf-1.webp', 'haus-dorf-1-dunkel': 'haus-dorf-1-dunkel.webp', 'haus-dorf-2': 'haus-dorf-2.webp', 'haus-dorf-2-dunkel': 'haus-dorf-2-dunkel.webp', 'haus-dorf-3': 'haus-dorf-3.webp', 'haus-dorf-3-dunkel': 'haus-dorf-3-dunkel.webp', 'himmel-dorf': 'himmel-dorf.webp', 'haus-markt-1': 'haus-markt-1.webp', 'haus-markt-1-dunkel': 'haus-markt-1-dunkel.webp', 'haus-markt-2': 'haus-markt-2.webp', 'haus-markt-2-dunkel': 'haus-markt-2-dunkel.webp', 'haus-markt-3': 'haus-markt-3.webp', 'haus-markt-3-dunkel': 'haus-markt-3-dunkel.webp', 'himmel-markt': 'himmel-markt.webp', 'haus-stadt-1': 'haus-stadt-1.webp', 'haus-stadt-1-dunkel': 'haus-stadt-1-dunkel.webp', 'haus-stadt-2': 'haus-stadt-2.webp', 'haus-stadt-2-dunkel': 'haus-stadt-2-dunkel.webp', 'haus-stadt-3': 'haus-stadt-3.webp', 'haus-stadt-3-dunkel': 'haus-stadt-3-dunkel.webp', 'himmel-stadt': 'himmel-stadt.webp', 'haus-nordpol-1': 'haus-nordpol-1.webp', 'haus-nordpol-1-dunkel': 'haus-nordpol-1-dunkel.webp', 'haus-nordpol-2': 'haus-nordpol-2.webp', 'haus-nordpol-2-dunkel': 'haus-nordpol-2-dunkel.webp', 'haus-nordpol-3': 'haus-nordpol-3.webp', 'haus-nordpol-3-dunkel': 'haus-nordpol-3-dunkel.webp', 'himmel-nordpol': 'himmel-nordpol.webp'};
// Tierfreunde kommen aus der Schneemann-Werkstatt, der kleine Tannenbaum aus Rote Welle
const FREMD = {
  hase: '../schneemann-werkstatt/img/hase_muetzchen.webp', fuchs: '../schneemann-werkstatt/img/fuchs_schal.webp', pinguin: '../schneemann-werkstatt/img/pinguin_ohrenschuetzer.webp',
  baer: '../schneemann-werkstatt/img/eisbaer_bommelmuetze.webp', hoernchen: '../schneemann-werkstatt/img/eichhoernchen_handschuhe.webp', eule: '../schneemann-werkstatt/img/eule_schal.webp',
  tanne: '../rote-welle/img/baum.webp', stern: '../schneemann-werkstatt/img/stern_gold.webp'
};
export const TIERE = ['hase', 'fuchs', 'pinguin', 'baer', 'hoernchen', 'eule'];
const lager = new Map();
export const adresse = (name) => new URL(FERTIG[name] ? './img/' + FERTIG[name] : FREMD[name], import.meta.url).href;

// Liefert { q, w, h, fertig }: q ist erst nach dem Laden zeichenbar, fertig ist das Versprechen dazu
export function bild(name) {
  let b = lager.get(name);
  if (b) return b;
  const im = new Image(); im.decoding = 'async'; im.src = adresse(name);
  b = { q: null, w: 1, h: 1, fertig: null };
  b.fertig = im.decode().then(() => { b.q = im; b.w = im.naturalWidth; b.h = im.naturalHeight; }).catch(() => { lager.delete(name); });   // beim nächsten Aufruf neu versuchen
  lager.set(name, b);
  return b;
}
export const lade = (namen, ms = 9000) => Promise.race([Promise.all(namen.map((n) => bild(n).fertig)), new Promise((r) => setTimeout(r, ms))]);
export const weltBilder = (welt, haeuser) => ['himmel-' + welt, ...haeuser.flatMap((h) => ['haus-' + h, 'haus-' + h + '-dunkel'])];
export const IMMER = ['schlitten', 'g-rot', 'g-blau', 'g-gruen', 'zimt', 'glocke', 'katze', 'katze-froh', 'mann', 'elster-a', 'elster-b', 'wolke', 'lok', 'wichtel', 'ballon', 'baum', 'tanne', 'stern', ...TIERE];
