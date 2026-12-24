// Schornstein-Post – Ton: Musik (Pixabay), dazu Glöckchen, Plopp, Wind und Tiere direkt im Browser erzeugt.
// Jeder Treffer in Folge spielt den nächsten Ton von „Jingle Bells“ (James Pierpont, 1857), passend zur Tonart der Musik (Es-Dur).
const SND = new URL('./sound/', import.meta.url).href;
// Geräusche als Dateien; was hier fehlt, wird erzeugt. Eingetragen, sobald die Datei in sound/ liegt.
export const DATEIEN = { hoho: 'hoho.mp3' };

let ac = null, aus = null, rauschen = null, stumm = false;
export let musikAn = true, klangAn = true;
const puffer = {}, laedt = {};
let el = null, lautMusik = 0.9;   // Die Datei ist schon leise gemischt (-22 LUFS), weil iPhones die Lautstärke nicht regeln lassen

export function stummTest() { stumm = true; }                    // Tests: gar kein Ton
export function wach() {                                          // nach einer Berührung aufrufen (Handys erlauben Ton erst dann)
  if (stumm) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const k = ac.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5;
      aus = ac.createGain(); aus.gain.value = klangAn ? 0.9 : 0; aus.connect(k).connect(ac.destination);
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      rauschen = b;
      for (const [name, datei] of Object.entries(DATEIEN)) laedt[name] = fetch(SND + datei).then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { puffer[name] = x; }).catch(() => { /* dann eben erzeugt */ });
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { ac = null; }
  return ac;
}
export function setKlang(an) { klangAn = an; if (aus) aus.gain.value = an ? 0.9 : 0; }

// ---------------------------------------------------------------- Musik
export function musikStart() {
  if (stumm || !musikAn) return;
  if (!el) { el = new Audio(SND + 'musik.mp3'); el.loop = true; el.preload = 'none'; el.volume = lautMusik; }
  el.play().catch(() => { /* erst nach einer Berührung erlaubt */ });
}
export function musikStopp() { try { el?.pause(); } catch { /* egal */ } }
export function setMusik(an, laeuft) { musikAn = an; if (an && laeuft) musikStart(); else if (!an) musikStopp(); }
export function musikLaut(v) { lautMusik = v; if (el) el.volume = v; }

// ---------------------------------------------------------------- Bausteine
const jetzt = () => ac.currentTime;
function sinus(f0, f1, t, dauer, vol, typ = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(aus); o.start(t); o.stop(t + dauer + 0.03);
  return o;
}
function hauch(t, dauer, vol, f0, f1, art = 'bandpass', q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = rauschen; s.loop = true; b.type = art; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(b).connect(g).connect(aus); s.start(t, Math.random()); s.stop(t + dauer + 0.03);
}
const GLOCKE = [[1, 1, 1], [2.01, 0.42, 0.75], [2.76, 0.3, 0.5], [5.4, 0.16, 0.3], [8.93, 0.07, 0.16]];
function glocke(f, t, vol = 0.22, dauer = 1.5) { for (const [m, a, d] of GLOCKE) if (f * m < 15000) sinus(f * m, f * m, t, dauer * d, vol * a); }
function schellen(t, vol = 0.05, n = 3) { for (let i = 0; i < n; i++) { hauch(t + i * 0.09, 0.09, vol, 8200, 6900, 'bandpass', 6); sinus(5200 + i * 160, 5200, t + i * 0.09, 0.1, vol * 0.35); } }
function datei(name, vol, rate = 1) {
  const b = puffer[name]; if (!b) return false;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(aus); s.start();
  return true;
}

// Es-Dur ab Es5: Halbtöne der Liedtöne
const ES = 622.25, note = (h) => ES * Math.pow(2, h / 12);
const M = 4, S = 7, D = 0, R = 2, F = 5;   // mi, sol, do, re, fa
export const LIED = [M, M, M, M, M, M, M, S, D, R, M, F, F, F, F, F, M, M, M, M, R, R, M, R, S, M, M, M, M, M, M, M, S, D, R, M, F, F, F, F, F, M, M, M, S, S, F, R, D];

// ---------------------------------------------------------------- Klänge des Spiels
const wenn = (f) => (...a) => { if (stumm || !klangAn || !ac || ac.state !== 'running') return; try { f(jetzt() + 0.001, ...a); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } };
export const K = {
  wurf: wenn((t) => { hauch(t, 0.22, 0.1, 2600, 700); sinus(520, 260, t, 0.16, 0.05); }),
  treffer: wenn((t, serie, voll) => {
    sinus(340, 74, t, 0.17, 0.34); hauch(t, 0.08, 0.1, 900, 260, 'lowpass');                    // Plopp im Schornstein
    const f = note(LIED[(serie - 1) % LIED.length]);
    glocke(f, t + 0.05, 0.24, 1.5); if (voll) glocke(f * 2, t + 0.16, 0.1, 0.9);
    for (let i = 0; i < 5; i++) sinus(note([12, 16, 19, 24, 28][i]), note([12, 16, 19, 24, 28][i]), t + 0.14 + i * 0.05, 0.28, 0.028);   // Lichterkette geht an
  }),
  haken: wenn((t, serie) => { const f = note(LIED[(serie - 1) % LIED.length]); glocke(f, t, 0.24, 1.4); glocke(f * 1.5, t + 0.07, 0.08, 0.8); }),
  falsch: wenn((t) => { sinus(190, 420, t, 0.12, 0.16, 'triangle'); sinus(420, 130, t + 0.12, 0.26, 0.16, 'triangle'); }),
  dach: wenn((t) => { sinus(210, 120, t, 0.1, 0.14, 'triangle'); hauch(t, 0.09, 0.05, 1500, 600); }),
  schnee: wenn((t) => { hauch(t, 0.2, 0.16, 1400, 260, 'lowpass'); }),
  leer: wenn((t) => { sinus(260, 200, t, 0.09, 0.08, 'triangle'); sinus(200, 160, t + 0.09, 0.12, 0.08, 'triangle'); }),
  puff: wenn((t) => { hauch(t, 0.4, 0.2, 500, 1500, 'bandpass', 0.8); sinus(150, 330, t, 0.22, 0.1); }),
  stern: wenn((t, n) => { const f = note([12, 14, 16, 19, 21, 24][n % 6]); sinus(f, f, t, 0.22, 0.09); sinus(f * 2, f * 2, t, 0.12, 0.035); }),
  katze: wenn((t) => {
    const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; b.type = 'bandpass'; b.Q.value = 2.4;
    o.frequency.setValueAtTime(540, t); o.frequency.linearRampToValueAtTime(820, t + 0.13); o.frequency.linearRampToValueAtTime(470, t + 0.5);
    b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(2300, t + 0.16); b.frequency.linearRampToValueAtTime(800, t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.24, t + 0.07); g.gain.setValueAtTime(0.2, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);
    o.connect(b).connect(g).connect(aus); o.start(t); o.stop(t + 0.56);
  }),
  elster: wenn((t) => { for (let i = 0; i < 5; i++) { hauch(t + i * 0.085, 0.06, 0.14, 2500, 1700, 'bandpass', 3); sinus(1250, 820, t + i * 0.085, 0.055, 0.05, 'sawtooth'); } }),
  wind: wenn((t) => { hauch(t, 2.6, 0.13, 320, 900, 'bandpass', 1.6); hauch(t + 0.5, 2.0, 0.06, 1200, 500, 'bandpass', 3); }),
  mann: wenn((t) => { sinus(300, 520, t, 0.12, 0.08, 'square'); sinus(520, 700, t + 0.13, 0.12, 0.07, 'square'); }),
  ballWurf: wenn((t) => { hauch(t, 0.25, 0.12, 700, 2200); }),
  rums: wenn((t, art) => { if (art === 'ball') { hauch(t, 0.28, 0.3, 2400, 240, 'lowpass'); sinus(170, 80, t, 0.18, 0.2); } else { sinus(120, 300, t, 0.1, 0.26, 'triangle'); sinus(300, 110, t + 0.1, 0.3, 0.24, 'triangle'); } schellen(t + 0.06, 0.05, 4); }),
  zauber: wenn((t) => { [0, 4, 7, 12, 16, 19, 24].forEach((h, i) => glocke(note(h), t + i * 0.06, 0.13, 0.9)); schellen(t + 0.1, 0.06, 5); }),
  serieWeg: wenn((t) => { sinus(note(0), note(-3), t, 0.18, 0.09, 'triangle'); sinus(note(-5), note(-9), t + 0.16, 0.3, 0.09, 'triangle'); }),
  tuer: wenn((t) => { hauch(t, 0.12, 0.12, 500, 1200); [7, 12, 16].forEach((h, i) => glocke(note(h), t + 0.12 + i * 0.09, 0.14, 1)); }),
  start: wenn((t) => {                                             // „Ho ho ho!“; lädt die Datei noch, klingeln erst die Schellen und das Lachen folgt
    if (datei('hoho', 0.9)) return;
    schellen(t, 0.08, 6); laedt.hoho?.then(() => { if (klangAn && ac.currentTime - t < 2) datei('hoho', 0.9); });
  }),
  hoho: wenn(() => { datei('hoho', 0.9); }),
  jubel: wenn((t) => { if (!datei('jubel', 0.7)) [0, 4, 7, 12].forEach((h, i) => glocke(note(h), t + i * 0.1, 0.16, 1.2)); }),
  fanfare: wenn((t, sterne) => { const f = [[0, 4, 7], [0, 4, 7, 12], [0, 4, 7, 12, 16, 19]][Math.max(0, sterne - 1)]; f.forEach((h, i) => glocke(note(h), t + i * 0.12, 0.18, 1.4)); }),
  schade: wenn((t) => { [4, 2, 0, -3].forEach((h, i) => sinus(note(h) / 2, note(h) / 2, t + i * 0.16, 0.3, 0.12, 'triangle')); }),
  rakete: wenn((t) => { sinus(420, 1500, t, 0.4, 0.04); hauch(t + 0.42, 0.7, 0.2, 1800, 160, 'lowpass'); for (let i = 0; i < 7; i++) hauch(t + 0.6 + Math.random() * 0.5, 0.04, 0.07, 5200, 3000, 'bandpass', 2); }),
  klick: wenn((t) => { sinus(620, 460, t, 0.05, 0.06, 'triangle'); }),
  zahl: wenn((t, i) => { const f = note([0, 2, 4, 7, 9][i % 5] + 12 * Math.min(2, Math.floor(i / 5))); sinus(f, f, t, 0.16, 0.07); })
};
