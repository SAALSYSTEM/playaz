// Glibber – Oberfläche: Welt auf der Leinwand, Steuerung mit dem Finger, Stufenleiste, Menü mit Farben,
// Riesen-Glibber, Ton und Musik, Speichern. Alle Regeln stehen in engine.js.
import * as E from './engine.js';
import { BILDER } from './bilder.js';

const $ = (id) => document.getElementById(id);
const KEY = 'glibber.v1';
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                    // nur für Tests: keine Musik, keine Verzögerungen
const COVER = Q.get('cover');                        // kachel | social: Standbild für die Kachel und die Teilen-Vorschau
const can = $('game'), c = can.getContext('2d');
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- Spielstand
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let save = E.ladeStand(lies(KEY));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat/voll: weiter ohne Speichern */ } }

// ---------------------------------------------------------------- Farben (Drehung des Farbtons gegenüber dem grünen Original)
const FARBEN = [
  { name: 'Grün', rot: 0 }, { name: 'Türkis', rot: 70 }, { name: 'Blau', rot: 115 }, { name: 'Lila', rot: 165 }, { name: 'Pink', rot: 215 },
  { name: 'Rot', rot: 262 }, { name: 'Orange', rot: 285 }, { name: 'Gelb', rot: 312 }, { name: 'Regenbogen', rot: -1 },
];
const BLUMEN_ROT = [0, 80, 230, 305, 45];       // Pink, Gelb, Blau, Lila, Rot
const KRISTALL_ROT = [0, 60, 300];
const HF = [2.6, 2.2, 1.75, 2.0, 3.6, 2.7, 1.3, 2.7];   // Bildhöhe je Art in Vielfachen des Radius
const FUSS = 0.55;                                    // Unterkante des Bildes unter dem Mittelpunkt (× Radius)
const BODEN_W = 150;                                  // Weltbreite einer Bodenkachel
const PART_FARBE = ['#ff7ac8', '#e8463c', '#9aa3ad', '#3fae3a', '#2f8f2b', '#e8463c', '#ffffff', '#b06cff'];

// ---------------------------------------------------------------- Bilder: ChatGPT-Bild, sonst gezeichneter Platzhalter
const bild = {};                                      // Name -> geladenes Bild
let spr = null;                                       // Sprites (werden nach jedem geladenen Bild neu gebaut)
let bodenMuster = null;
const ladend = Object.entries(BILDER).map(([name, datei]) => new Promise((ok) => {
  const i = new Image(); i.decoding = 'async';
  i.onload = () => { bild[name] = i; spr = null; ok(); };
  i.onerror = () => ok();
  i.src = new URL('img/' + datei, import.meta.url).href;
}));

function leinwand(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
function hueMatrix(deg) {
  const a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  return [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928,
    0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.140, 0.072 - cs * 0.072 - sn * 0.283,
    0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072];
}
// maske: nur passende Pixel umfärben (Glibber: nur Grün, Blume: nur die pinken Blüten), sonst alles
function gedreht(src, deg, maske = null) {
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, cv = leinwand(w, h), x = cv.getContext('2d');
  x.drawImage(src, 0, 0, w, h);
  if (!deg) return cv;
  try {
    const d = x.getImageData(0, 0, w, h), p = d.data, m = hueMatrix(deg);
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      if (maske && !maske(r, g, b)) continue;
      p[i] = r * m[0] + g * m[1] + b * m[2]; p[i + 1] = r * m[3] + g * m[4] + b * m[5]; p[i + 2] = r * m[6] + g * m[7] + b * m[8];
    }
    x.putImageData(d, 0, 0);
  } catch { /* ohne Einfärben */ }
  return cv;
}

// ---- Platzhalter (bis die ChatGPT-Bilder da sind)
function phGlibber(hue) {
  const cv = leinwand(256, 232), x = cv.getContext('2d');
  x.beginPath(); x.moveTo(22, 196);
  x.bezierCurveTo(8, 118, 58, 16, 128, 16); x.bezierCurveTo(198, 16, 248, 118, 234, 196);
  x.bezierCurveTo(230, 228, 26, 228, 22, 196); x.closePath();
  const gr = x.createRadialGradient(96, 70, 10, 128, 120, 150);
  gr.addColorStop(0, `hsl(${hue},90%,78%)`); gr.addColorStop(0.55, `hsl(${hue},78%,56%)`); gr.addColorStop(1, `hsl(${hue},75%,40%)`);
  x.fillStyle = gr; x.fill(); x.lineWidth = 7; x.strokeStyle = `hsl(${hue},70%,28%)`; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(82, 60, 28, 14, -0.55, 0, 7); x.fill();
  x.beginPath(); x.arc(52, 92, 7, 0, 7); x.fill();
  for (const [ex, ey] of [[98, 108], [160, 108]]) {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, 24, 27, 0, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = `hsl(${hue},70%,28%)`; x.stroke();
    x.fillStyle = '#1d1f2b'; x.beginPath(); x.arc(ex + 3, ey + 5, 13, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - 2, ey, 5, 0, 7); x.fill();
  }
  x.fillStyle = 'rgba(255,110,150,.45)'; for (const ex of [64, 194]) { x.beginPath(); x.ellipse(ex, 146, 16, 10, 0, 0, 7); x.fill(); }
  x.fillStyle = '#7a1630'; x.beginPath(); x.moveTo(98, 146); x.quadraticCurveTo(129, 196, 160, 146); x.quadraticCurveTo(129, 158, 98, 146); x.fill();
  x.fillStyle = '#ff7a96'; x.beginPath(); x.ellipse(129, 170, 13, 7, 0, 0, 7); x.fill();
  return cv;
}
function phBlume(hue) {
  const cv = leinwand(160, 256), x = cv.getContext('2d');
  x.strokeStyle = '#2f9a33'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(80, 248); x.quadraticCurveTo(74, 190, 80, 118); x.stroke();
  x.fillStyle = '#45b83c'; for (const [lx, ry] of [[52, 1], [108, -1]]) { x.beginPath(); x.ellipse(lx, 205, 28, 12, ry * -0.5, 0, 7); x.fill(); }
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5, px = 80 + Math.cos(a) * 38, py = 88 + Math.sin(a) * 38;
    x.fillStyle = `hsl(${hue},88%,70%)`; x.strokeStyle = `hsl(${hue},70%,42%)`; x.lineWidth = 5;
    x.beginPath(); x.arc(px, py, 33, 0, 7); x.fill(); x.stroke();
  }
  x.fillStyle = '#ffd21c'; x.strokeStyle = '#e08a00'; x.lineWidth = 5; x.beginPath(); x.arc(80, 88, 27, 0, 7); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(71, 79, 8, 0, 7); x.fill();
  return cv;
}
function phPilz() {
  const cv = leinwand(230, 256), x = cv.getContext('2d');
  x.fillStyle = '#f7ead2'; x.strokeStyle = '#b99566'; x.lineWidth = 6;
  x.beginPath(); x.moveTo(82, 140); x.quadraticCurveTo(70, 246, 115, 248); x.quadraticCurveTo(160, 246, 148, 140); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#e9d6b2'; x.beginPath(); x.ellipse(115, 142, 92, 24, 0, 0, 7); x.fill();
  const gr = x.createLinearGradient(0, 20, 0, 150); gr.addColorStop(0, '#ff5a4a'); gr.addColorStop(1, '#c8221d');
  x.fillStyle = gr; x.strokeStyle = '#7d1310'; x.lineWidth = 6;
  x.beginPath(); x.moveTo(14, 142); x.bezierCurveTo(14, 40, 216, 40, 216, 142); x.quadraticCurveTo(115, 160, 14, 142); x.fill(); x.stroke();
  x.fillStyle = '#fff'; for (const [dx, dy, r] of [[70, 92, 15], [120, 66, 18], [168, 98, 14], [96, 124, 10], [146, 128, 9], [44, 124, 8]]) { x.beginPath(); x.ellipse(dx, dy, r, r * 0.8, 0, 0, 7); x.fill(); }
  return cv;
}
function phStein() {
  const cv = leinwand(256, 200), x = cv.getContext('2d');
  const gr = x.createRadialGradient(100, 70, 10, 128, 110, 140); gr.addColorStop(0, '#d9dee4'); gr.addColorStop(0.6, '#9aa3ad'); gr.addColorStop(1, '#6c7480');
  x.fillStyle = gr; x.strokeStyle = '#4c535d'; x.lineWidth = 7;
  x.beginPath(); x.moveTo(20, 176); x.bezierCurveTo(4, 110, 46, 30, 120, 26); x.bezierCurveTo(200, 22, 252, 90, 238, 176); x.quadraticCurveTo(128, 200, 20, 176); x.fill(); x.stroke();
  x.fillStyle = '#5fbf3f'; x.beginPath(); x.ellipse(118, 36, 46, 16, -0.1, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(78, 76, 24, 11, -0.6, 0, 7); x.fill();
  x.strokeStyle = 'rgba(60,66,75,.6)'; x.lineWidth = 4; x.beginPath(); x.moveTo(168, 92); x.lineTo(180, 120); x.lineTo(172, 146); x.stroke();
  return cv;
}
function phBusch() {
  const cv = leinwand(256, 220), x = cv.getContext('2d');
  const kugeln = [[64, 140, 56], [192, 140, 56], [128, 150, 62], [96, 92, 52], [160, 92, 54], [128, 64, 46]];
  x.fillStyle = '#1f6e26'; for (const [bx, by, r] of kugeln) { x.beginPath(); x.arc(bx, by, r + 6, 0, 7); x.fill(); }
  for (const [bx, by, r] of kugeln) { const gr = x.createRadialGradient(bx - r * 0.3, by - r * 0.4, 4, bx, by, r); gr.addColorStop(0, '#8fe06a'); gr.addColorStop(1, '#2f962f'); x.fillStyle = gr; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); }
  x.fillStyle = '#e8263a'; for (const [bx, by] of [[86, 120], [168, 136], [130, 86], [200, 110], [60, 160], [120, 172]]) { x.beginPath(); x.arc(bx, by, 8, 0, 7); x.fill(); }
  return cv;
}
function phBaum() {
  const cv = leinwand(220, 320), x = cv.getContext('2d');
  x.fillStyle = '#8a5528'; x.strokeStyle = '#4e2c10'; x.lineWidth = 6;
  x.beginPath(); x.moveTo(92, 180); x.lineTo(84, 312); x.quadraticCurveTo(110, 320, 136, 312); x.lineTo(128, 180); x.closePath(); x.fill(); x.stroke();
  const kugeln = [[110, 70, 62], [58, 120, 52], [162, 120, 52], [110, 150, 60], [72, 70, 40], [150, 70, 42]];
  x.fillStyle = '#1a5f20'; for (const [bx, by, r] of kugeln) { x.beginPath(); x.arc(bx, by, r + 6, 0, 7); x.fill(); }
  for (const [bx, by, r] of kugeln) { const gr = x.createRadialGradient(bx - r * 0.35, by - r * 0.4, 4, bx, by, r); gr.addColorStop(0, '#9be36e'); gr.addColorStop(1, '#2c8f2f'); x.fillStyle = gr; x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); }
  x.fillStyle = '#e8263a'; for (const [bx, by] of [[80, 100], [140, 80], [120, 150], [60, 150], [170, 140]]) { x.beginPath(); x.arc(bx, by, 10, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(bx - 3, by - 3, 3, 0, 7); x.fill(); x.fillStyle = '#e8263a'; }
  return cv;
}
function phHaus() {
  const cv = leinwand(250, 256), x = cv.getContext('2d');
  x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#5b3a24';
  x.fillStyle = '#b84a2e'; x.fillRect(166, 26, 26, 52); x.strokeRect(166, 26, 26, 52);
  x.fillStyle = '#fbf4e4'; x.fillRect(34, 112, 182, 136); x.strokeRect(34, 112, 182, 136);
  x.fillStyle = '#e8463c'; x.beginPath(); x.moveTo(12, 122); x.lineTo(125, 22); x.lineTo(238, 122); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(120,20,15,.45)'; x.lineWidth = 3; for (let i = 1; i < 4; i++) { const y = 22 + i * 25; x.beginPath(); x.moveTo(125 - i * 28, y); x.lineTo(125 + i * 28, y); x.stroke(); }
  x.strokeStyle = '#5b3a24'; x.lineWidth = 6;
  x.fillStyle = '#2f6fd6'; x.beginPath(); x.moveTo(104, 248); x.lineTo(104, 182); x.quadraticCurveTo(125, 162, 146, 182); x.lineTo(146, 248); x.fill(); x.stroke();
  x.fillStyle = '#ffd21c'; x.beginPath(); x.arc(137, 216, 4, 0, 7); x.fill();
  for (const wx of [50, 164]) { x.fillStyle = '#9fd8ff'; x.fillRect(wx, 150, 38, 36); x.strokeRect(wx, 150, 38, 36); x.beginPath(); x.moveTo(wx + 19, 150); x.lineTo(wx + 19, 186); x.moveTo(wx, 168); x.lineTo(wx + 38, 168); x.stroke(); x.fillStyle = '#3fae3a'; x.fillRect(wx - 4, 188, 46, 10); x.fillStyle = '#ff7ac8'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(wx + 3 + k * 11, 187, 5, 0, 7); x.fill(); } }
  return cv;
}
function phWolke() {
  const cv = leinwand(320, 190), x = cv.getContext('2d');
  const k = [[90, 120, 60], [160, 92, 74], [232, 118, 60], [130, 140, 52], [200, 142, 52], [52, 146, 38], [272, 148, 36]];
  x.fillStyle = '#c9dcf2'; for (const [bx, by, r] of k) { x.beginPath(); x.arc(bx, by + 6, r, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; for (const [bx, by, r] of k) { x.beginPath(); x.arc(bx, by - 2, r - 2, 0, 7); x.fill(); }
  return cv;
}
function phKristall(hue) {
  const cv = leinwand(150, 256), x = cv.getContext('2d');
  const P = [[75, 8], [128, 70], [112, 230], [38, 230], [22, 70]];
  x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = `hsl(${hue},70%,30%)`;
  const flaechen = [[[75, 8], [128, 70], [75, 96]], [[75, 8], [75, 96], [22, 70]], [[22, 70], [75, 96], [38, 230]], [[75, 96], [128, 70], [112, 230]], [[75, 96], [112, 230], [38, 230]]];
  const hell = [82, 70, 55, 62, 48];
  flaechen.forEach((f, i) => { x.fillStyle = `hsl(${hue},85%,${hell[i]}%)`; x.beginPath(); x.moveTo(...f[0]); x.lineTo(...f[1]); x.lineTo(...f[2]); x.closePath(); x.fill(); });
  x.beginPath(); x.moveTo(...P[0]); for (const p of P.slice(1)) x.lineTo(...p); x.closePath(); x.stroke();
  x.fillStyle = '#fff'; for (const [sx, sy, r] of [[50, 50, 8], [118, 150, 6]]) { x.beginPath(); x.moveTo(sx, sy - r * 2); x.lineTo(sx + r * 0.5, sy - r * 0.5); x.lineTo(sx + r * 2, sy); x.lineTo(sx + r * 0.5, sy + r * 0.5); x.lineTo(sx, sy + r * 2); x.lineTo(sx - r * 0.5, sy + r * 0.5); x.lineTo(sx - r * 2, sy); x.lineTo(sx - r * 0.5, sy - r * 0.5); x.fill(); }
  return cv;
}
function phBoden() {
  const N = 256, cv = leinwand(N, N), x = cv.getContext('2d'), r = E.rng(77);
  x.fillStyle = '#74c94f'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 26; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,140,.07)' : 'rgba(20,90,20,.07)'; const px = r() * N, py = r() * N, rr = 20 + r() * 40; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.beginPath(); x.arc(px + ox, py + oy, rr, 0, 7); x.fill(); } }
  x.lineCap = 'round'; x.lineWidth = 2.2;
  for (let i = 0; i < 230; i++) {
    const px = r() * N, py = r() * N, l = 5 + r() * 6;
    x.strokeStyle = r() < 0.55 ? '#4fae34' : '#97de6c';
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.beginPath(); x.moveTo(px + ox - 3, py + oy); x.lineTo(px + ox - 5, py + oy - l); x.moveTo(px + ox, py + oy); x.lineTo(px + ox, py + oy - l - 2); x.moveTo(px + ox + 3, py + oy); x.lineTo(px + ox + 5, py + oy - l); x.stroke(); }
  }
  return cv;
}

const NUR_GRUEN = (r, g, b) => g > r * 1.05 && g > b * 1.15;
const NUR_PINK = (r, g, b) => r > g * 1.25 && b > g * 0.9;
function spritesBauen() {
  const s = { glibber: [], blume: [], kristall: [], icon: {} };
  for (let f = 0; f < FARBEN.length - 1; f++) s.glibber[f] = bild.glibber ? gedreht(bild.glibber, FARBEN[f].rot, NUR_GRUEN) : phGlibber((100 + FARBEN[f].rot) % 360);
  s.blume = BLUMEN_ROT.map((rot) => bild.blume ? gedreht(bild.blume, rot, NUR_PINK) : phBlume((330 + rot) % 360));
  s.kristall = KRISTALL_ROT.map((rot) => bild.kristall ? gedreht(bild.kristall, rot) : phKristall((280 + rot) % 360));
  s.pilz = bild.pilz || phPilz(); s.stein = bild.stein || phStein(); s.busch = bild.busch || phBusch();
  s.baum = bild.baum || phBaum(); s.haus = bild.haus || phHaus(); s.wolke = bild.wolke || phWolke();
  const boden = bild.boden || phBoden();
  bodenMuster = c.createPattern(boden, 'repeat');
  try { bodenMuster.setTransform(new DOMMatrix().scale(BODEN_W / (boden.naturalWidth || boden.width))); } catch { /* ältere Browser: Kachel in Originalgröße */ }
  // kleine Bilder für die Stufenleiste und das Banner
  E.ARTEN.forEach((a, t) => {
    const q = artBild(s, t, 0), cv = leinwand(96, 96), x = cv.getContext('2d'), w = q.width || q.naturalWidth, h = q.height || q.naturalHeight, k = 88 / Math.max(w, h);
    x.drawImage(q, (96 - w * k) / 2, (96 - h * k) / 2, w * k, h * k);
    s.icon[t] = cv.toDataURL();
  });
  return s;
}
function artBild(s, t, v) {
  switch (t) {
    case 0: return s.blume[Math.floor(v * s.blume.length) % s.blume.length];
    case E.KRISTALL: return s.kristall[Math.floor(v * s.kristall.length) % s.kristall.length];
    default: return s[E.ARTEN[t].id];
  }
}
function glibberBild(farbe, zeit) {
  if (FARBEN[farbe] && FARBEN[farbe].rot < 0) return spr.glibber[Math.floor(zeit * 6) % spr.glibber.length];   // Regenbogen
  return spr.glibber[farbe] || spr.glibber[0];
}

// ---------------------------------------------------------------- Ton: kurze Klänge aus anderen PlaySaal-Spielen, Happs selbst erzeugt
let ac = null;
const SND = {
  stufe: '/spiele/kerkerlauf/sound/freischalten.mp3',
  funkel: '/spiele/sternenpups/funkel.mp3',
  stoss: '/spiele/putt-profi/sound/bande.mp3',
  rivale: '/spiele/sternenpups/pups-2.mp3',
  sieg: '/spiele/putt-profi/sound/fanfare.mp3',
  zauber: '/spiele/sternenpups/zauber.mp3',
};
const puffer = {};
function audio() {
  if (!save.ton || COVER) return null;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
  return ac;
}
function ladeTon() {
  const a = audio(); if (!a) return;
  for (const [k, url] of Object.entries(SND)) {
    if (puffer[k] !== undefined) continue;
    puffer[k] = null;
    fetch(url).then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b)).then((d) => { puffer[k] = d; }).catch(() => { /* ohne diesen Klang */ });
  }
}
function spiele(k, vol = 0.6, rate = 1) {
  const a = audio(); const b = puffer[k]; if (!a || !b) return;
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(a.destination); s.start();
}
let letzterHapps = 0;
function happsTon(anteil) {   // anteil = Größe des Gefressenen im Verhältnis zum Glibber (0..0.9)
  const a = audio(); if (!a) return;
  const jetzt = a.currentTime; if (jetzt - letzterHapps < 0.07) return; letzterHapps = jetzt;
  const o = a.createOscillator(), g = a.createGain(), f = 300 + 700 * (1 - Math.min(1, anteil / 0.9)) + Math.random() * 60;
  o.type = 'sine'; o.frequency.setValueAtTime(f, jetzt); o.frequency.exponentialRampToValueAtTime(f * 2.1, jetzt + 0.07);
  const vol = 0.08 + 0.22 * Math.min(1, anteil * 1.6);
  g.gain.setValueAtTime(0.0001, jetzt); g.gain.exponentialRampToValueAtTime(vol, jetzt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, jetzt + 0.13);
  o.connect(g).connect(a.destination); o.start(jetzt); o.stop(jetzt + 0.15);
}
// Musik: Kinderlieder aus anderen PlaySaal-Spielen, eins nach dem anderen
const LIEDER = ['/spiele/fischhafen/musik.mp3', '/spiele/sternenpups/musik.mp3', '/spiele/ab-in-den-stall/musik.mp3', '/spiele/dino-leiterhelden/musik.mp3', '/spiele/kruemel/musik.mp3'];
let lied = Math.floor(Math.random() * LIEDER.length), musikEl = null;
function musikAn() {
  if (!save.ton || SCHNELL || COVER) return;
  if (!musikEl) {
    musikEl = new Audio(); musikEl.volume = 0.32; musikEl.preload = 'none';
    musikEl.addEventListener('ended', () => { lied = (lied + 1) % LIEDER.length; musikEl.src = LIEDER[lied]; musikEl.play().catch(() => {}); });
    musikEl.src = LIEDER[lied];
  }
  musikEl.play().catch(() => { /* erst nach einer Berührung erlaubt */ });
}
function musikAus() { try { musikEl?.pause(); } catch { /* egal */ } }
const TON_AN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const TON_AUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function tonKnopf() { const b = $('btnTon'); b.innerHTML = save.ton ? TON_AN : TON_AUS; b.setAttribute('aria-pressed', String(save.ton)); b.setAttribute('aria-label', save.ton ? 'Ton ausschalten' : 'Ton einschalten'); }
function tonUmschalten() {
  save.ton = !save.ton; persist(); tonKnopf();
  if (save.ton) { ladeTon(); if (modus === 'spiel') musikAn(); } else musikAus();
}
let tonFrei = false;
function tonEntsperren() { if (tonFrei) return; tonFrei = true; ladeTon(); }

// ---------------------------------------------------------------- Zustand
let g = save.lauf ? E.neueWelt(save.lauf.seed, save.lauf) : E.neueWelt();
let modus = 'menu';                 // menu | spiel | sieg
const cam = { x: g.p.x, y: g.p.y, r: g.p.r };
const vis = new Map();              // Glibber -> { rv, beule, kipp } (nur Darstellung)
const anims = [], teilchen = [];
let zeit = 0, bewegt = false, leerZeit = 0, pruefTimer = 0, hinweis = null, speicherTimer = 0, siegTimer = -1, erzwungen = null;
function sichtbar(k) { let v = vis.get(k); if (!v) { v = { rv: k.r, beule: 0, kipp: 0 }; vis.set(k, v); } return v; }

// ---------------------------------------------------------------- Größe der Leinwand
let W = 360, H = 640, dpr = 1;
function groesse() {
  const r = can.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  dpr = Math.min(2, window.devicePixelRatio || 1);
  can.width = Math.round(W * dpr); can.height = Math.round(H * dpr);
}
window.addEventListener('resize', groesse);

// ---------------------------------------------------------------- Steuerung: Finger aufsetzen und ziehen (Joystick erscheint dort), Pfeiltasten/WASD
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const tasten = new Set();
function eingabe() {
  if (erzwungen) return erzwungen;
  let x = 0, y = 0;
  if (stick.id !== null) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 40) / d; x = dx * k; y = dy * k; } }
  if (tasten.has('l')) x -= 1; if (tasten.has('r')) x += 1; if (tasten.has('o')) y -= 1; if (tasten.has('u')) y += 1;
  if (x || y) erstBewegt();
  return { x, y };
}
function erstBewegt() { if (!bewegt) { bewegt = true; $('tipp').hidden = true; } }
can.addEventListener('pointerdown', (e) => {
  e.preventDefault(); tonEntsperren();
  if (modus !== 'spiel' || stick.id !== null) return;
  musikAn();
  const r = can.getBoundingClientRect();
  stick.id = e.pointerId; stick.x0 = stick.x = e.clientX - r.left; stick.y0 = stick.y = e.clientY - r.top;
  try { can.setPointerCapture(e.pointerId); } catch { /* egal */ }
});
can.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; const r = can.getBoundingClientRect(); stick.x = e.clientX - r.left; stick.y = e.clientY - r.top; });
const loslassen = (e) => { if (e.pointerId === stick.id) stick.id = null; };
can.addEventListener('pointerup', loslassen); can.addEventListener('pointercancel', loslassen);
const TASTEN = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'o', w: 'o', arrowdown: 'u', s: 'u' };
window.addEventListener('keydown', (e) => {
  const z = e.target && e.target.closest ? e.target : null;
  if (z && z.closest('input,textarea,select,[contenteditable],dialog,[role="dialog"]')) return;   // PlaySaal-Dialoge
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (TASTEN[k] && modus === 'spiel') { e.preventDefault(); tasten.add(TASTEN[k]); tonEntsperren(); musikAn(); }
  else if (k === 'm') tonUmschalten();
});
window.addEventListener('keyup', (e) => { const k = TASTEN[e.key.toLowerCase()]; if (k) tasten.delete(k); });
window.addEventListener('blur', () => { tasten.clear(); stick.id = null; });

// ---------------------------------------------------------------- Stufenleiste und Banner
const leiste = $('leiste'), stufenEl = [];
function leisteBauen() {
  leiste.innerHTML = ''; stufenEl.length = 0;
  for (let i = 0; i < E.STUFEN; i++) {
    const el = document.createElement('span'); el.className = 'stufe' + (i === E.WOLKE ? ' krone' : '');
    const im = document.createElement('img'); im.alt = ''; im.src = spr.icon[i];
    const b = document.createElement('i'); b.className = 'balken';
    el.append(im, b); leiste.append(el); stufenEl.push(el);
  }
}
let leisteAlt = '';
function leisteZeigen() {
  const r = g.p.r, n = E.offeneStufen(r), f = E.fortschritt(r);
  const key = n + ':' + Math.round(f * 40);
  if (key === leisteAlt) return; leisteAlt = key;
  for (let i = 0; i < E.STUFEN; i++) {
    const el = stufenEl[i]; if (!el) continue;
    el.classList.toggle('offen', i < n); el.classList.toggle('ganz', r >= E.ganzAb(i)); el.classList.toggle('ziel', i === n);
    el.lastChild.style.width = i === n ? Math.round(f * 100) + '%' : '0';
  }
}
let bannerTimer = 0;
function banner(t, text) {
  const b = $('banner'); b.firstChild.src = spr.icon[t]; b.lastChild.textContent = text;
  b.classList.add('zeigen'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('zeigen'), 2600);
  $('status').textContent = text;
}
const STUFE_TEXT = ['', 'Jetzt kannst du Pilze fressen!', 'Jetzt schaffst du Steine!', 'Büsche – happs!', 'Jetzt sogar Bäume!', 'Du kannst Häuser fressen!', 'Friss eine Wolke!'];

// ---------------------------------------------------------------- Ereignisse aus den Spielregeln
function ereignisse() {
  const p = g.p;
  for (const e of g.ev) {
    if (e.art === 'happs') {
      const o = e.o, ant = o.s / p.r;
      anims.push({ o, t: 0, x: o.x, y: o.y, zu: p });
      sichtbar(p).beule = Math.min(0.22, sichtbar(p).beule + 0.05 + ant * 0.25);
      if (o.t === E.KRISTALL) { spiele('funkel', 0.5, 1.1); funken(o.x, o.y, o.s, 14, ['#c58cff', '#7ff0ff', '#fff']); save.kristalle++; }
      else { happsTon(ant); if (ant > 0.12) funken(o.x, o.y, o.s, 5 + Math.round(ant * 10), [PART_FARBE[o.t]]); }
      if (o.t === E.WOLKE) spiele('zauber', 0.6, 0.9);
      save.happs++;
    } else if (e.art === 'rivaleHapps') {
      anims.push({ o: e.o, t: 0, x: e.o.x, y: e.o.y, zu: e.q });
      sichtbar(e.q).beule = Math.min(0.2, sichtbar(e.q).beule + 0.06);
    } else if (e.art === 'rivale') {
      anims.push({ o: { t: -1, x: e.q.x, y: e.q.y, s: e.q.r, farbe: e.q.farbe }, t: 0, x: e.q.x, y: e.q.y, zu: p });
      sichtbar(p).beule = 0.25; spiele('rivale', 0.7, 1.15); funken(e.q.x, e.q.y, e.q.r, 12, ['#fff', '#ffd21c']); save.happs++;
    } else if (e.art === 'stufe') {
      if (e.i > 0) { banner(e.i, STUFE_TEXT[e.i] || ''); spiele('stufe', 0.55); funken(p.x, p.y - p.r, p.r, 22, ['#ffd21c', '#ff9200', '#fff', '#ff7ac8']); }
    } else if (e.art === 'stoss') {
      spiele('stoss', 0.35, 0.8 + Math.random() * 0.3);
    } else if (e.art === 'schubs') {
      spiele('stoss', 0.55, 0.6); sichtbar(p).beule = -0.15;
    } else if (e.art === 'riese') {
      siegTimer = SCHNELL ? 0.05 : 1.2;
      save.welten++;
      const neu = E.farbeFreischalten(save);
      if (neu >= 0) save.farbe = neu;
      siegNeu = neu;
      spiele('sieg', 0.7); funken(p.x, p.y - p.r, p.r * 1.5, 40, ['#ffd21c', '#ff9200', '#fff', '#7ff0ff', '#ff7ac8']);
      speichern();
    }
  }
  g.ev.length = 0;
  if (p.r > save.rekord) save.rekord = p.r;
}
let siegNeu = -1;
function funken(x, y, s, n, farben) {
  if (!motion()) return;
  for (let i = 0; i < n && teilchen.length < 260; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random()) * s * 3;
    teilchen.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - s * 2, t: 0, d: 0.5 + Math.random() * 0.4, f: farben[i % farben.length], r: s * (0.12 + Math.random() * 0.12) });
  }
}

// ---------------------------------------------------------------- Zeichnen
function zeichneGlibber(k, farbe, istSpieler) {
  const v = sichtbar(k), b = glibberBild(farbe, zeit);
  const tempo = Math.hypot(k.vx, k.vy) / E.tempo(k.r);
  const welle = motion() ? Math.sin(zeit * 9 + (k.id || 0)) * 0.035 * (0.5 + tempo) : 0;
  const sx = 1 + welle + v.beule, sy = 1 - welle * 0.9 + v.beule * 0.6;
  const r = v.rv, w = r * 2.2 * sx, h = (r * 2.2 / (b.width / b.height)) * sy;   // Breite fest, Höhe nach Bildformat
  c.save(); c.translate(k.x, k.y + r * 0.72); c.rotate(v.kipp);
  c.drawImage(b, -w / 2, -h, w, h);
  c.restore();
  if (!istSpieler && E.essbar(g.p.r, k.r)) {   // kleinerer Glibber: kleiner Stern = „kann ich fressen“
    c.fillStyle = 'rgba(255,210,28,.9)'; c.beginPath(); c.arc(k.x, k.y - r * 1.45, Math.max(r * 0.18, 2.5 / skala), 0, 7); c.fill();
  }
}
function zeichneObjekt(o, x, y, s, a = 1) {
  const b = artBild(spr, o.t, o.v || 0), h = s * HF[o.t], w = h * (b.width || b.naturalWidth) / (b.height || b.naturalHeight);
  let kipp = 0;
  if (o.stoss && g.zeit - o.stoss < 0.5 && motion()) kipp = Math.sin((g.zeit - o.stoss) * 40) * 0.08 * (1 - (g.zeit - o.stoss) / 0.5);
  if (a < 1) c.globalAlpha = a;
  if (kipp) { c.save(); c.translate(x, y + s * FUSS); c.rotate(kipp); c.drawImage(b, -w / 2, -h, w, h); c.restore(); }
  else c.drawImage(b, x - w / 2, y + s * FUSS - h, w, h);
  if (a < 1) c.globalAlpha = 1;
}
let skala = 1;
const liste = [];
function zeichnen() {
  if (!spr) { spr = spritesBauen(); leisteBauen(); leisteAlt = ''; vorschauZeigen(); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  skala = W / (E.SICHT * cam.r);
  const sc = skala, oy = H * 0.54;
  const vx0 = cam.x - W / 2 / sc, vy0 = cam.y - oy / sc, vx1 = cam.x + W / 2 / sc, vy1 = cam.y + (H - oy) / sc;
  c.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (W / 2 - cam.x * sc), dpr * (oy - cam.y * sc));
  // Boden
  c.fillStyle = bodenMuster || '#74c94f'; c.fillRect(vx0 - 2, vy0 - 2, vx1 - vx0 + 4, vy1 - vy0 + 4);
  // Dinge im Bild sammeln
  liste.length = 0;
  const minS = 1.3 / sc;
  E.objekteIn(g, vx0 - 40, vy0 - 20, vx1 + 40, vy1 + 260 / Math.max(1, sc), (o) => { if (o.s >= minS) liste.push(o); });
  // Schatten
  c.fillStyle = 'rgba(25,70,20,.2)'; c.beginPath();
  for (const o of liste) { if (o.t === E.KRISTALL) continue; c.moveTo(o.x + o.s * 0.95, o.y + o.s * 0.45); c.ellipse(o.x, o.y + o.s * 0.45, o.s * 0.95, o.s * 0.4, 0, 0, 7); }
  const glibber = [g.p, ...g.rivalen];
  for (const k of glibber) { const r = sichtbar(k).rv; c.moveTo(k.x + r, k.y + r * 0.6); c.ellipse(k.x, k.y + r * 0.6, r, r * 0.38, 0, 0, 7); }
  c.fill();
  c.fillStyle = 'rgba(30,60,90,.12)'; c.beginPath();
  for (const w of g.wolken) { c.moveTo(w.x + w.s * 1.05, w.y); c.ellipse(w.x, w.y, w.s * 1.05, w.s * 0.55, 0, 0, 7); }
  c.fill();
  // Fress-Animationen unter den Glibber legen
  const ziehe = [];
  for (const o of liste) ziehe.push({ y: o.y, o });
  for (const k of glibber) ziehe.push({ y: k.y, k });
  for (const a of anims) ziehe.push({ y: a.zu.y - 0.01, a });
  ziehe.sort((a, b) => a.y - b.y);
  for (const z of ziehe) {
    if (z.o) zeichneObjekt(z.o, z.o.x, z.o.y, z.o.s);
    else if (z.k) zeichneGlibber(z.k, z.k === g.p ? save.farbe : z.k.farbe, z.k === g.p);
    else {
      const a = z.a, e = Math.min(1, a.t / 0.24), ee = e * e;
      const x = a.x + (a.zu.x - a.x) * ee, y = a.y + (a.zu.y - a.y) * ee, s = a.o.s * (1 - ee * 0.85);
      if (a.o.t === -1) { c.globalAlpha = 1 - ee; c.drawImage(glibberBild(a.o.farbe, zeit), x - s, y - s * 1.2, s * 2.2, s * 2); c.globalAlpha = 1; }
      else zeichneObjekt(a.o, x, y - (a.o.t === E.WOLKE ? s : 0), s, 1 - ee * 0.5);
    }
  }
  // Spieler hinter großen Dingen: als Schatten-Umriss darüber, damit man ihn nie verliert
  c.globalAlpha = 0.33; zeichneGlibber(g.p, save.farbe, true); c.globalAlpha = 1;
  // Teilchen
  for (const t of teilchen) { c.globalAlpha = Math.max(0, 1 - t.t / t.d); c.fillStyle = t.f; c.beginPath(); c.arc(t.x, t.y, t.r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  // Wolken über allem; erst sichtbar, wenn der Glibber groß genug ist, sinken herab, sobald er sie fressen kann
  const wolkenAlpha = sm(55, 95, cam.r) * 0.95;
  if (wolkenAlpha > 0.02) for (const w of g.wolken) {
    const ess = E.essbar(g.p.r, w.s);
    w.hoehe = (w.hoehe ?? 1.9) + ((ess ? 0.45 : 1.9) - (w.hoehe ?? 1.9)) * 0.05;
    zeichneObjekt(w, w.x, w.y - w.s * w.hoehe, w.s, ess ? 1 : wolkenAlpha);
  }
  // Hinweis-Pfeil
  if (hinweis && modus === 'spiel') pfeil(hinweis, vx0, vy0, vx1, vy1, sc);
  // Joystick (Bildschirm)
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (stick.id !== null && modus === 'spiel') {
    const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), k = d > 40 ? 40 / d : 1;
    c.fillStyle = 'rgba(255,255,255,.22)'; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3;
    c.beginPath(); c.arc(stick.x0, stick.y0, 40, 0, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(stick.x0 + dx * k, stick.y0 + dy * k, 18, 0, 7); c.fill();
  }
}
function pfeil(z, vx0, vy0, vx1, vy1, sc) {
  const px = g.p.x, py = g.p.y, rand = 46 / sc;
  const innen = z.x > vx0 + rand && z.x < vx1 - rand && z.y > vy0 + rand * 2.2 && z.y < vy1 - rand;
  const hupf = motion() ? Math.sin(zeit * 6) * 6 / sc : 0;
  c.fillStyle = '#FFD21C'; c.strokeStyle = '#11121A'; c.lineWidth = 3 / sc; c.lineJoin = 'round';
  let x, y, a;
  if (innen) { x = z.x; y = z.y - z.s * (z.t === E.WOLKE ? 1.2 : HF[z.t] * 0.8) - 30 / sc + hupf; a = Math.PI / 2; }
  else {
    const dx = z.x - px, dy = z.y - py; a = Math.atan2(dy, dx);
    const hx = (vx1 - vx0) / 2 - rand, hy = (vy1 - vy0) / 2 - rand * 1.6, cx = (vx0 + vx1) / 2, cy = (vy0 + vy1) / 2 + rand * 0.3;
    const k = Math.min(hx / Math.abs(Math.cos(a) || 1e-6), hy / Math.abs(Math.sin(a) || 1e-6));
    x = cx + Math.cos(a) * k - Math.cos(a) * hupf; y = cy + Math.sin(a) * k - Math.sin(a) * hupf;
  }
  const L = 30 / sc;
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.moveTo(L * 0.55, 0); c.lineTo(-L * 0.45, -L * 0.5); c.lineTo(-L * 0.2, 0); c.lineTo(-L * 0.45, L * 0.5); c.closePath();
  c.fill(); c.stroke(); c.restore();
}

// ---------------------------------------------------------------- Menü, Farben, Sieg
function farbStil(i) {
  if (FARBEN[i].rot < 0) return 'conic-gradient(#ff5a5a,#ffd21c,#59d66b,#3fb5ff,#b06cff,#ff5a5a)';
  return `hsl(${(100 + FARBEN[i].rot) % 360},75%,55%)`;
}
function farbenZeigen() {
  const box = $('farben'); box.innerHTML = '';
  FARBEN.forEach((f, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'farbe';
    const frei = save.farben.includes(i);
    b.style.background = farbStil(i); b.disabled = !frei;
    b.setAttribute('aria-label', frei ? f.name : f.name + ' (noch gesperrt: schaffe einen Riesen-Glibber)');
    b.setAttribute('aria-pressed', String(save.farbe === i)); b.title = frei ? f.name : 'Noch gesperrt';
    b.addEventListener('click', () => { save.farbe = i; persist(); farbenZeigen(); vorschauZeigen(); tonEntsperren(); });
    box.append(b);
  });
}
function vorschauZeigen(id = 'vorschau') {
  if (!spr) return;
  const cv = $(id), x = cv.getContext('2d'), b = glibberBild(save.farbe, zeit);
  x.clearRect(0, 0, cv.width, cv.height);
  x.fillStyle = 'rgba(25,70,20,.18)'; x.beginPath(); x.ellipse(150, 236, 96, 18, 0, 0, 7); x.fill();
  const w = Math.min(250, 220 * b.width / b.height), h = w * b.height / b.width; x.drawImage(b, 150 - w / 2, 240 - h, w, h);
}
function menuZeigen() {
  modus = 'menu'; stick.id = null; tasten.clear(); musikAus();
  const laeuft = save.lauf && g.p.r > E.START_R + 1;
  $('btnLos').textContent = laeuft ? 'Weiter glibbern' : "Los geht's!";
  $('btnNeu').hidden = !laeuft;
  const n = save.welten, k = save.kristalle;
  $('stats').textContent = (n ? '🏆 ' + n + (n === 1 ? ' Riesen-Glibber' : ' Riesen-Glibber') : '🏆 Noch kein Riesen-Glibber') + ' · 💎 ' + k;
  farbenZeigen(); vorschauZeigen();
  $('menu').hidden = false; $('sieg').hidden = true; $('btnMenu').hidden = true; $('tipp').hidden = true;
}
function spielStarten() {
  $('menu').hidden = true; $('sieg').hidden = true; $('btnMenu').hidden = false;
  modus = 'spiel'; tonEntsperren(); musikAn();
  if (!bewegt) $('tipp').hidden = false;
}
function neueWelt() {
  g = E.neueWelt(); vis.clear(); anims.length = 0; teilchen.length = 0; hinweis = null; leerZeit = 0;
  cam.x = g.p.x; cam.y = g.p.y; cam.r = g.p.r; leisteAlt = '';
  save.lauf = E.laufDaten(g); persist();
}
function siegZeigen() {
  modus = 'sieg'; stick.id = null; tasten.clear();
  $('sNeu').hidden = siegNeu < 0;
  if (siegNeu >= 0) $('sNeu').textContent = 'Neue Farbe: ' + FARBEN[siegNeu].name + '!';
  vorschauZeigen('siegBild');
  $('sieg').hidden = false; $('btnMenu').hidden = true;
  $('status').textContent = 'Riesen-Glibber! Du hast eine Wolke gefressen.' + (siegNeu >= 0 ? ' Neue Farbe: ' + FARBEN[siegNeu].name + '.' : '');
}
$('btnLos').addEventListener('click', () => { if (g.geschafft && !(save.lauf && g.p.r > E.START_R + 1)) neueWelt(); spielStarten(); });
$('btnNeu').addEventListener('click', () => { neueWelt(); spielStarten(); });
$('btnNeueWelt').addEventListener('click', () => { neueWelt(); spielStarten(); });
$('btnWeiter').addEventListener('click', () => spielStarten());
$('btnMenu').addEventListener('click', () => { speichern(); menuZeigen(); });
$('btnTon').addEventListener('click', () => { tonEntsperren(); tonUmschalten(); });

// ---------------------------------------------------------------- Speichern
function speichern() { save.lauf = E.laufDaten(g); persist(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { speichern(); musikAus(); } else if (modus === 'spiel') musikAn(); });
window.addEventListener('pagehide', speichern);

// ---------------------------------------------------------------- Hauptschleife
let last = performance.now();
function schritt(dt) {
  zeit += dt;
  if (modus === 'spiel') {
    E.tick(g, dt, eingabe());
    ereignisse();
    speicherTimer += dt; if (speicherTimer > 2) { speicherTimer = 0; speichern(); }
    // Hinweis-Pfeil, wenn eine Weile nichts Lohnendes im Bild ist (Wolken: immer, sobald man sie fressen kann)
    pruefTimer -= dt;
    if (pruefTimer <= 0) {
      pruefTimer = 0.4;
      const wolkenZeit = E.offeneStufen(g.p.r) >= E.STUFEN && !g.geschafft;
      if (wolkenZeit) { hinweis = E.naechstesFutter(g); }
      else if (E.futterImBild(g)) { leerZeit = 0; hinweis = null; }
      else { leerZeit += 0.4; if (leerZeit > 2.4) hinweis = E.naechstesFutter(g); }
    }
    if (hinweis && (g.weg.has(hinweis.id) || (hinweis.t === E.WOLKE && !g.wolken.includes(hinweis)))) hinweis = null;
    if (siegTimer >= 0) { siegTimer -= dt; if (siegTimer < 0) siegZeigen(); }
  }
  // Darstellung nachziehen
  const f = 1 - Math.exp(-10 * dt);
  cam.x += (g.p.x - cam.x) * f; cam.y += (g.p.y - cam.y) * f;
  cam.r += (g.p.r - cam.r) * (1 - Math.exp(-2.2 * dt));
  for (const k of [g.p, ...g.rivalen]) {
    const v = sichtbar(k); v.rv += (k.r - v.rv) * (1 - Math.exp(-8 * dt)); v.beule *= Math.exp(-7 * dt);
    v.kipp += ((Math.max(-1, Math.min(1, k.vx / E.tempo(k.r))) * 0.12) - v.kipp) * f;
  }
  for (const k of vis.keys()) if (k !== g.p && !g.rivalen.includes(k)) vis.delete(k);
  for (let i = anims.length - 1; i >= 0; i--) { anims[i].t += dt; if (anims[i].t > 0.24) anims.splice(i, 1); }
  for (let i = teilchen.length - 1; i >= 0; i--) { const t = teilchen[i]; t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vy += t.r * 30 * dt; if (t.t > t.d) teilchen.splice(i, 1); }
  leisteZeigen();
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  schritt(dt);
  zeichnen();
  if (modus === 'menu' && spr && Math.floor(zeit * 6) !== Math.floor((zeit - dt) * 6) && FARBEN[save.farbe].rot < 0) vorschauZeigen();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- Kachel und Teilen-Vorschau (tools/glibber-cover.mjs)
async function cover() {
  document.body.classList.add('cover');
  W = innerWidth; H = innerHeight; dpr = 1; can.width = W; can.height = H; can.style.width = W + 'px'; can.style.height = H + 'px';
  await Promise.all(ladend);
  g = E.neueWelt(424242);
  // ein Platz am Dorfrand suchen
  let best = { x: 0, y: 0, d: -1 };
  for (let y = -3000; y <= 3000; y += 150) for (let x = -3000; x <= 3000; x += 150) { const L = E.landschaft(g, x, y); const d = L.dorf * 0.8 + L.wald * 0.4 - Math.abs(L.dorf - 0.5); if (d > best.d) best = { x, y, d }; }
  g.p.x = best.x; g.p.y = best.y; g.p.r = 52; g.offen = E.offeneStufen(52);
  const essbarIn = []; E.objekteIn(g, g.p.x - 60, g.p.y - 60, g.p.x + 60, g.p.y + 60, (o) => { if (E.essbar(g.p.r, o.s) && E.dist(o, g.p) < g.p.r + 10) essbarIn.push(o); });
  for (const o of essbarIn) g.weg.set(o.id, { z: 0, x: o.x, y: o.y });
  g.rivalen.push({ id: 91, x: g.p.x - 150, y: g.p.y + 70, r: 30, vx: 0, vy: 0, farbe: 4 }, { id: 92, x: g.p.x + 160, y: g.p.y - 40, r: 24, vx: 0, vy: 0, farbe: 2 });
  g.wolken = [];
  cam.x = g.p.x + (COVER === 'social' ? -90 : 0); cam.y = g.p.y - 10; cam.r = COVER === 'social' ? 46 : 34;
  spr = spritesBauen();
  zeichnen();
  if (COVER === 'social') {
    try { await document.fonts.load('700 120px Fredoka'); } catch { /* Ersatzschrift */ }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const gr = c.createLinearGradient(0, 0, W * 0.55, 0); gr.addColorStop(0, 'rgba(17,18,26,.55)'); gr.addColorStop(1, 'rgba(17,18,26,0)');
    c.fillStyle = gr; c.fillRect(0, 0, W * 0.6, H);
    c.font = '700 150px Fredoka, sans-serif'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    c.lineWidth = 18; c.strokeStyle = '#11121A'; c.strokeText('Glibber', 60, 300); c.fillStyle = '#9BEA5C'; c.fillText('Glibber', 60, 300);
    c.font = '700 56px Fredoka, sans-serif'; c.lineWidth = 12; c.strokeText('Friss dich groß!', 66, 390); c.fillStyle = '#FFD21C'; c.fillText('Friss dich groß!', 66, 390);
  }
  document.body.classList.add('cover-fertig');
}

// ---------------------------------------------------------------- Start
if (COVER) cover();
else {
  groesse(); tonKnopf();
  menuZeigen();
  Promise.race([Promise.all(ladend), new Promise((r) => setTimeout(r, 1500))]).then(() => {
    requestAnimationFrame((t) => { last = t; frame(t); document.body.classList.add('ready'); });
  });
}

// Prüfhilfen für die Tests
window.__glibber = {
  E, get g() { return g; }, get modus() { return modus; }, save: () => save, cam,
  groesse(r) { g.p.r = r; g.offen = E.offeneStufen(r); leisteAlt = ''; },
  lenke(d) { erzwungen = d; if (d) erstBewegt(); },
  speichern,
  wolkeVorMir() { const w = { id: 'test-w', t: E.WOLKE, x: g.p.x + g.p.r * 0.5, y: g.p.y, s: E.ARTEN[E.WOLKE].s, v: 0 }; g.wolken.push(w); return w; },
};
