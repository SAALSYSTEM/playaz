// Hitzköpfe – der Würfel: ein echter Körper, von schräg oben gesehen wie das Brett. Die gewürfelte Zahl liegt immer oben, darunter sieht man die Seite zum Spieler.
// Tischachsen: x nach rechts, y zum Spieler hin, z nach oben. Gegenüberliegende Seiten ergeben sieben.
const BLICK = 71 / 180 * Math.PI, SB = Math.sin(BLICK), CB = Math.cos(BLICK), TAU = Math.PI * 2;
const AUGEN = { 1: [[0, 0]], 2: [[-0.23, -0.23], [0.23, 0.23]], 3: [[-0.25, -0.25], [0, 0], [0.25, 0.25]], 4: [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]], 5: [[-0.25, -0.25], [0.25, -0.25], [0, 0], [-0.25, 0.25], [0.25, 0.25]], 6: [[-0.22, -0.27], [-0.22, 0], [-0.22, 0.27], [0.22, -0.27], [0.22, 0], [0.22, 0.27]] };
const SEITEN = { 1: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 6: [[1, 0, 0], [0, -1, 0], [0, 0, -1]], 2: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], 5: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], 3: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], 4: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] };   // rechts, unten, nach außen
const LICHT = [-0.31, 0.36, 0.88];

// ---------------------------------------------------------------- Lage im Raum (ohne DOM, auch für die Prüfung)
const mal = (M, v) => M.map((z) => z[0] * v[0] + z[1] * v[1] + z[2] * v[2]);
const mit = (A, B) => A.map((z) => [0, 1, 2].map((i) => z[0] * B[0][i] + z[1] * B[1][i] + z[2] * B[2][i]));
export const dreh = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
const AUF = { 1: [[1, 0, 0], 0], 6: [[1, 0, 0], Math.PI], 2: [[0, 1, 0], -Math.PI / 2], 5: [[0, 1, 0], Math.PI / 2], 3: [[1, 0, 0], Math.PI / 2], 4: [[1, 0, 0], -Math.PI / 2] };   // so gedreht liegt die Zahl oben
export const lage = (w, viertel = 0, schraeg = 0) => mit(dreh([0, 0, 1], viertel * Math.PI / 2 + schraeg), dreh(...AUF[w]));
export const sichtbar = (M) => Object.entries(SEITEN).map(([w, [u, v, n]]) => ({ w: +w, u: mal(M, u), v: mal(M, v), n: mal(M, n) })).filter((s) => s.n[1] * CB + s.n[2] * SB > 0.01).map((s) => ({ ...s, flaeche: s.n[1] * CB + s.n[2] * SB }));
export const obenauf = (M) => sichtbar(M).sort((a, b) => b.n[2] - a.n[2])[0].w;

const ECKEN = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5]);
const huelle = (P) => { const l = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), halb = (Q) => { const H = []; for (const q of Q) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (q[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (q[0] - H.at(-2)[0]) <= 1e-6) H.pop(); H.push(q); } return H.slice(0, -1); }; return [...halb(l), ...halb(l.reverse())]; };
function male(x, G, m, M) {
  const auf = (p) => [p[0] * G, (p[1] * SB - p[2] * CB) * G], seiten = sichtbar(M); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, m * 2, m * 2); x.lineJoin = 'round';
  const setze = (s) => { const [a, b] = auf(s.u), [c, d] = auf(s.v), [e, f] = auf(s.n); x.setTransform(a, b, c, d, m + e / 2, m + f / 2); };
  // Körper: Umriss aller acht Ecken mit runden Kanten, erst dunkel, dann hell. So gibt es an den Ecken keine Lücken
  const umriss = huelle(ECKEN.map((e) => auf(mal(M, e)))); for (const [dick, farbe] of [[0.25, '#7a5230'], [0.205, '#d2b485']]) { x.beginPath(); for (const [a, b] of umriss) x.lineTo(m + a * 0.8, m + b * 0.8); x.closePath(); x.fillStyle = x.strokeStyle = farbe; x.lineWidth = G * dick; x.fill(); x.stroke(); }
  for (const s of seiten) {
    if (s.flaeche < 0.14) continue; setze(s); const l = Math.max(0, s.n[0] * LICHT[0] + s.n[1] * LICHT[1] + s.n[2] * LICHT[2]), ton = (h) => `rgb(${[[172, 255], [134, 250], [90, 236]].map(([a, b]) => a + (b - a) * Math.min(1, (0.14 + l) * h) | 0).join()})`, f = x.createLinearGradient(-0.4, -0.5, 0.35, 0.5); f.addColorStop(0, ton(1.06)); f.addColorStop(1, ton(0.9));
    const r = 0.17, h = 0.455; x.beginPath(); x.moveTo(-h + r, -h); x.arcTo(h, -h, h, h, r); x.arcTo(h, h, -h, h, r); x.arcTo(-h, h, -h, -h, r); x.arcTo(-h, -h, h, -h, r); x.closePath(); x.fillStyle = f; x.fill();
    const gross = s.w === 1 ? 0.135 : s.w === 6 ? 0.094 : 0.1; for (const [nr, farbe] of [[0.016, `rgba(255,255,255,${0.3 + 0.5 * l})`], [0, `rgb(${[[122, 54], [84, 16], [62, 11]].map(([a, b]) => a + (b - a) * Math.min(1, l * 1.14) | 0).join()})`]]) { x.fillStyle = farbe; for (const [a, b] of AUGEN[s.w]) { x.beginPath(); x.arc(a + nr * 0.7, b + nr, gross, 0, TAU); x.fill(); } }
  }
}

// ---------------------------------------------------------------- Ein Würfel auf der Seite
const sprung = (t) => { for (const [a, b, h] of [[0, 0.46, 1.25], [0.46, 0.74, 0.42], [0.74, 0.9, 0.1]]) if (t < b) { const s = (t - a) / (b - a); return h * 4 * s * (1 - s); } return 0; };
export function Wuerfel(eltern) {
  const el = document.createElement('div'); el.className = 'wuerfel'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><canvas></canvas>'; eltern.append(el);
  const [schatten, cv] = el.children, x = cv.getContext('2d'), W = { el, w: 0, M: null }; let lauf = 0, G = 0, m = 0, ziel = null;
  const groesse = (g) => { const px = Math.min(3, window.devicePixelRatio || 1) * 1.2; el.style.setProperty('--g', g + 'px'); G = g * px; m = Math.ceil(G * 0.95); if (cv.width !== m * 2) cv.width = cv.height = m * 2; };
  const zeige = (px, py, hoch = 0, zoom = 1) => { el.style.transform = `translate(${px}px,${py}px) scale(${zoom})`; cv.style.transform = `translateY(calc(var(--g)*${-hoch}))`; schatten.style.transform = `translateY(calc(var(--g)*${hoch * 0.18})) scale(${1 - hoch * 0.18})`; schatten.style.opacity = 1 - hoch * 0.45; male(x, G, m, W.M); };
  W.weg = () => { lauf++; el.hidden = true; W.w = 0; };
  W.blass = (an) => el.classList.toggle('blass', an);
  W.klein = () => el.classList.add('klein');
  W.liegt = (px, py, g, w) => { lauf++; el.classList.remove('klein'); if (w !== W.w || !ziel) ziel = lage(w, Math.floor(Math.random() * 4), (Math.random() - 0.5) * 0.17); W.M = ziel; groesse(g); el.hidden = false; W.w = w; W.blass(false); zeige(px, py); };
  // rollt von (x0, y0) nach (px, py), springt dabei auf und bleibt mit w oben fast gerade liegen
  W.rolle = (x0, y0, px, py, g, w, ms, ruhig) => {
    W.w = 0; W.liegt(px, py, g, w); if (ruhig) return new Promise((r) => setTimeout(r, ms * 0.6));
    const l = lauf, d = Math.hypot(px - x0, py - y0) || 1, achse = [-(py - y0) / d, (px - x0) / d, 0], kreisel = (Math.random() < 0.5 ? 1 : -1) * (3 + Math.random() * 2); let t0 = 0;
    return new Promise((fertig) => { const bild = (now) => {
      if (l !== lauf) { fertig(); return; } t0 ||= now; const t = Math.min(1, (now - t0) / ms), rest = Math.max(0, 1 - t / 0.9) ** 1.8, weg = 1 - (1 - t) ** 2.3, hoch = sprung(t);
      W.M = rest ? mit(dreh(achse, -16 * rest), mit(dreh([0, 0, 1], -kreisel * rest), ziel)) : ziel; zeige(x0 + (px - x0) * weg, y0 + (py - y0) * weg, hoch, Math.min(1, 0.55 + t * 2.4) * (1 + hoch * 0.24)); if (t < 1) requestAnimationFrame(bild); else fertig();
    }; bild(performance.now()); });
  };
  return W;
}
