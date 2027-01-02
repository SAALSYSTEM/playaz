// Mau-Mau – das eigene Kartendeck. Zahl, Farbzeichen, Rahmen und Wirkung zeichnet das Spiel (scharf in jeder Größe), die Figuren sind Bilder.
// Jede Farbe ist eine Bande: Herz die Rockband, Karo das Rennteam, Pik die Gruselbande, Kreuz die Waldbande.
import { FARBEN, WERTE, farbe, wert, SIEBEN, ACHT, BUBE } from './regeln.js';
import { adresse } from './bilder.js';

export const TON = { herz: '#e5262e', karo: '#ffb000', pik: '#7a3ff2', kreuz: '#2fa84f' };
export const FARBNAME = { herz: 'Herz', karo: 'Karo', pik: 'Pik', kreuz: 'Kreuz' };
const WERTNAME = { B: 'Bube', D: 'Dame', K: 'König', A: 'Ass' };
export const name = (k) => `${FARBNAME[FARBEN[farbe(k)]]} ${WERTNAME[WERTE[wert(k)]] || WERTE[wert(k)]}`;
export const zeichen = (f) => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#z-${f}"/></svg>`;
// Reihenfolge auf der Hand: nach Farbe und Wert, Buben ganz rechts
export const ordnung = (k) => (wert(k) === BUBE ? 100 : 0) + farbe(k) * 8 + wert(k) + k / 1000;

const WIRKUNG = { [SIEBEN]: '<em>+2</em>', [ACHT]: '<em class="zz">Zz</em>', [BUBE]: '<em class="rad"></em>' };
const BILD = { 0: '7', 1: '8', 4: 'b', 5: 'd', 6: 'k', 7: 'a' };
export function gesicht(k) {
  const f = FARBEN[farbe(k)], w = WERTE[wert(k)], b = BILD[wert(k)], ecke = `<b>${w}</b>${zeichen(f)}`;
  return `<div class="vorn ${f}${w === '10' ? ' zehn' : ''}"><i class="muster"></i>${b ? `<img class="motiv figur-${b}" alt="" src="${adresse(`${f}-${b}`)}" draggable="false" decoding="sync">` : `<img class="motiv blass" alt="" src="${adresse(`${f}-a`)}" draggable="false" decoding="sync"><span class="zahl">${w}</span>`}<span class="ecke">${ecke}${WIRKUNG[wert(k)] || ''}</span><span class="ecke gegen">${ecke}</span></div>`;
}
// Karte als Element. k = null: nur die Rückseite (Karten der anderen und der Stapel)
export function karte(k, art = 'div') {
  const e = document.createElement(art); e.className = 'karte'; if (art === 'button') e.type = 'button';
  e.innerHTML = `<div class="innen">${k === null ? '' : gesicht(k)}<div class="hinten"></div></div>`; if (k === null) e.classList.add('zu'); else { e.dataset.k = k; e.setAttribute('aria-label', name(k)); } return e;
}
export const motive = FARBEN.flatMap((f) => Object.values(BILD).map((b) => `${f}-${b}`));
