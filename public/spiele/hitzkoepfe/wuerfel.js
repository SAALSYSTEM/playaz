// Hitzköpfe – ein Würfel aus sechs Flächen. Gegenüberliegende Seiten ergeben sieben. Er rollt immer so aus, dass die gewürfelte Zahl vorne liegt.
const AUGEN = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[29, 25], [29, 50], [29, 75], [71, 25], [71, 50], [71, 75]] };
const LAGE = { 1: '', 6: 'rotateY(180deg)', 2: 'rotateY(90deg)', 5: 'rotateY(-90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)' };       // wo die Fläche am Würfel sitzt
const ZEIGE = { 1: '', 6: 'rotateY(180deg)', 2: 'rotateY(-90deg)', 5: 'rotateY(90deg)', 3: 'rotateX(-90deg)', 4: 'rotateX(90deg)' };      // so gedreht liegt sie vorne
export const augen = (w) => `<svg viewBox="0 0 100 100" aria-hidden="true">${AUGEN[w].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${w === 1 ? 13 : 10.5}"/>`).join('')}</svg>`;

export function Wuerfel(eltern) {
  const el = document.createElement('div'); el.className = 'wuerfel'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<i></i><div class="kipp"><div class="kern">${[1, 2, 3, 4, 5, 6].map((w) => `<b style="transform:${LAGE[w]} translateZ(calc(var(--g)*.5))">${augen(w)}</b>`).join('')}</div></div>`; eltern.append(el);
  const kipp = el.children[1], kern = kipp.firstChild, schatten = el.children[0], W = { el, w: 0 };
  const ruhe = (z) => `rotateX(-14deg) rotateY(12deg) rotateZ(${z}deg)`;
  W.weg = () => { el.hidden = true; W.w = 0; };
  W.blass = (an) => el.classList.toggle('blass', an);
  W.klein = () => el.classList.add('klein');
  W.liegt = (x, y, g, w) => { el.classList.remove('klein'); for (const a of [...el.getAnimations({ subtree: true })]) a.cancel(); el.style.setProperty('--g', g + 'px'); el.style.transform = `translate(${x}px,${y}px)`; kern.style.transform = ZEIGE[w]; kipp.style.transform = ruhe(6); el.hidden = false; W.w = w; W.blass(false); };
  // rollt von (x0, y0) nach (x, y), springt zweimal auf und bleibt mit w oben liegen
  W.rolle = (x0, y0, x, y, g, w, ms, ruhig) => {
    W.liegt(x, y, g, w); const z = (Math.random() - 0.5) * 26; kipp.style.transform = ruhe(z); if (ruhig) return new Promise((r) => setTimeout(r, ms * 0.6));
    const p = (t, hoch) => `translate(${x0 + (x - x0) * t}px,${y0 + (y - y0) * t - hoch * g}px)`, o = { duration: ms, fill: 'none' }, dx = Math.random() < 0.5 ? 1 : -1;
    el.animate([{ transform: p(0, 0) + ' scale(.55)', offset: 0, easing: 'cubic-bezier(.2,.6,.5,1)' }, { transform: p(0.42, 1.15) + ' scale(1.35)', offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: p(0.72, 0) + ' scale(1)', offset: 0.55, easing: 'cubic-bezier(.2,.6,.5,1)' }, { transform: p(0.86, 0.42) + ' scale(1.12)', offset: 0.7, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: p(0.95, 0) + ' scale(1)', offset: 0.84, easing: 'ease-out' }, { transform: p(1, 0) + ' scale(1)', offset: 1 }], o);
    schatten.animate([{ opacity: 0.1, transform: 'translate(0,60%) scale(.6)' }, { opacity: 0.18, transform: 'translate(0,130%) scale(.7)', offset: 0.3 }, { opacity: 0.5, transform: 'none', offset: 0.55 }, { opacity: 0.3, transform: 'translate(0,45%) scale(.85)', offset: 0.7 }, { opacity: 0.5, transform: 'none', offset: 0.84 }, { opacity: 0.5, transform: 'none' }], o);
    return kipp.animate([{ transform: `rotateX(${-14 + 900 * dx}deg) rotateY(${12 - 760}deg) rotateZ(${z + 240 * dx}deg)` }, { transform: ruhe(z) }], { ...o, easing: 'cubic-bezier(.15,.55,.35,1)' }).finished.catch(() => { /* abgebrochen */ });
  };
  return W;
}
