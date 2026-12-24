// Ausgestochen! – Ton: Musik (Pixabay), dazu Teig, Blech, Ofen, Katze und Glöckchen direkt im Browser erzeugt, passend zur Tonart der Musik (As-Dur).
const SND = new URL('./sound/', import.meta.url).href;
// Geräusche als Dateien; was hier fehlt, wird erzeugt. Mögliche Namen: kneten, knuspern. Eintragen, sobald die Datei in sound/ liegt.
export const DATEIEN = {};

let ac = null, aus = null, rauschen = null, stumm = false;
export let musikAn = true, klangAn = true;
const puffer = {};
let el = null;   // Die Musikdatei ist schon leise gemischt (-22 LUFS), weil iPhones die Lautstärke nicht regeln lassen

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
      for (const [name, datei] of Object.entries(DATEIEN)) fetch(SND + datei).then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { puffer[name] = x; }).catch(() => { /* dann eben erzeugt */ });
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { ac = null; }
  return ac;
}
export function setKlang(an) { klangAn = an; if (aus) aus.gain.value = an ? 0.9 : 0; }

// ---------------------------------------------------------------- Musik
export function musikStart() {
  if (stumm || !musikAn) return;
  if (!el) { el = new Audio(SND + 'musik.mp3'); el.loop = true; el.preload = 'none'; el.volume = 0.8; }
  el.play().catch(() => { /* erst nach einer Berührung erlaubt */ });
}
export function musikStopp() { try { el?.pause(); } catch { /* egal */ } }
export function setMusik(an, laeuft) { musikAn = an; if (an && laeuft) musikStart(); else if (!an) musikStopp(); }

// ---------------------------------------------------------------- Bausteine
const jetzt = () => ac.currentTime;
function sinus(f0, f1, t, dauer, vol, typ = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(aus); o.start(t); o.stop(t + dauer + 0.03);
}
function hauch(t, dauer, vol, f0, f1, art = 'bandpass', q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = rauschen; s.loop = true; b.type = art; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(b).connect(g).connect(aus); s.start(t, Math.random()); s.stop(t + dauer + 0.03);
}
const GLOCKE = [[1, 1, 1], [2.01, 0.42, 0.75], [2.76, 0.3, 0.5], [5.4, 0.16, 0.3]];
function glocke(f, t, vol = 0.2, dauer = 1.4) { for (const [m, a, d] of GLOCKE) if (f * m < 15000) sinus(f * m, f * m, t, dauer * d, vol * a); }
function datei(name, vol, rate = 1) {
  const b = puffer[name]; if (!b) return false;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(aus); s.start();
  return true;
}
const AS = 415.3, note = (h) => AS * Math.pow(2, h / 12), LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function miau(t, hoch = 1) {
  const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; b.type = 'bandpass'; b.Q.value = 2.4;
  o.frequency.setValueAtTime(540 * hoch, t); o.frequency.linearRampToValueAtTime(820 * hoch, t + 0.13); o.frequency.linearRampToValueAtTime(470 * hoch, t + 0.5);
  b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(2300, t + 0.16); b.frequency.linearRampToValueAtTime(800, t + 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.07); g.gain.setValueAtTime(0.18, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);
  o.connect(b).connect(g).connect(aus); o.start(t); o.stop(t + 0.56);
}

// ---------------------------------------------------------------- Klänge des Spiels
const wenn = (f) => (...a) => { if (stumm || !klangAn || !ac || ac.state !== 'running') return; try { f(jetzt() + 0.001, ...a); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } };
export const K = {
  rolle: wenn((t, kraft) => { hauch(t, 0.17, 0.12 + 0.2 * kraft, 480, 820, 'bandpass', 0.9); hauch(t, 0.16, 0.1 * kraft, 210, 330, 'lowpass', 0.8); sinus(140, 112, t, 0.12, 0.06 * kraft); }),
  flach: wenn((t) => { hauch(t, 0.3, 0.12, 900, 260, 'lowpass'); [0, 4, 7].forEach((h, i) => glocke(note(h + 12), t + i * 0.07, 0.09, 0.9)); }),
  kneten: wenn((t) => { if (datei('kneten', 0.8)) return; for (let i = 0; i < 3; i++) { sinus(150 - i * 14, 82, t + i * 0.17, 0.15, 0.2); hauch(t + i * 0.17, 0.13, 0.13, 620, 210, 'lowpass', 2); } }),
  greif: wenn((t) => { sinus(1900, 2500, t, 0.05, 0.055); sinus(2850, 3100, t + 0.02, 0.06, 0.035); }),
  dreh: wenn((t) => { sinus(1150, 980, t, 0.03, 0.06, 'triangle'); }),
  stich: wenn((t, n) => {                                          // Blech drückt durch den Teig, dann ein Ton nach oben
    hauch(t, 0.09, 0.2, 1500, 300, 'lowpass'); sinus(230, 92, t, 0.12, 0.28); sinus(2700, 2300, t + 0.02, 0.09, 0.025);
    const h = LEITER[Math.min(LEITER.length - 1, n)]; glocke(note(h + 12), t + 0.09, 0.17, 1.2);
  }),
  passtNicht: wenn((t) => { sinus(210, 170, t, 0.1, 0.13, 'triangle'); sinus(175, 140, t + 0.1, 0.14, 0.12, 'triangle'); }),
  flug: wenn((t) => { hauch(t, 0.28, 0.16, 700, 2300); }),
  blech: wenn((t) => { sinus(1240, 1180, t, 0.09, 0.05); sinus(2130, 2090, t, 0.07, 0.03); hauch(t, 0.05, 0.06, 2400, 1200); }),
  voll: wenn((t) => { [0, 4, 7, 12].forEach((h, i) => glocke(note(h + 12), t + i * 0.09, 0.15, 1.2)); }),
  tipp: wenn((t) => { [7, 12].forEach((h, i) => glocke(note(h + 12), t + i * 0.08, 0.09, 0.8)); }),
  leer: wenn((t) => { sinus(260, 200, t, 0.09, 0.08, 'triangle'); sinus(200, 160, t + 0.09, 0.12, 0.08, 'triangle'); }),
  miau: wenn((t) => miau(t)),
  schnapp: wenn((t) => { miau(t, 1.12); hauch(t + 0.1, 0.1, 0.1, 2600, 1500, 'bandpass', 3); }),
  husch: wenn((t) => { hauch(t, 0.26, 0.2, 2900, 900, 'bandpass', 1.2); sinus(760, 1240, t + 0.04, 0.12, 0.09, 'triangle'); glocke(note(19), t + 0.12, 0.1, 0.7); }),
  ofenAuf: wenn((t) => { sinus(240, 330, t, 0.22, 0.05, 'sawtooth'); hauch(t + 0.05, 0.5, 0.12, 240, 620, 'lowpass'); }),
  ofenZu: wenn((t) => { sinus(110, 62, t, 0.16, 0.3); hauch(t, 0.08, 0.16, 900, 260, 'lowpass'); sinus(1500, 1420, t + 0.03, 0.05, 0.03); }),
  tick: wenn((t, eilig) => { sinus(eilig ? 1650 : 1250, eilig ? 1600 : 1210, t, 0.028, 0.05, 'triangle'); }),
  ping: wenn((t) => { glocke(note(19), t, 0.22, 1.5); glocke(note(19), t + 0.16, 0.16, 1.4); }),
  gold: wenn((t) => { [0, 4, 7, 12, 16].forEach((h, i) => glocke(note(h + 12), t + i * 0.07, 0.15, 1.3)); }),
  naja: wenn((t) => { [4, 2, 0].forEach((h, i) => sinus(note(h), note(h), t + i * 0.14, 0.24, 0.1, 'triangle')); }),
  zisch: wenn((t) => { hauch(t, 0.9, 0.12, 5200, 2600, 'highpass'); }),
  guss: wenn((t) => { hauch(t, 0.12, 0.16, 620, 1050, 'bandpass', 2.4); sinus(340 + Math.random() * 90, 430, t, 0.09, 0.045); }),
  glasur: wenn((t) => { sinus(330, 560, t, 0.2, 0.1); hauch(t, 0.22, 0.08, 420, 1100, 'lowpass', 2); glocke(note(24), t + 0.14, 0.07, 0.7); }),
  streu: wenn((t) => { for (let i = 0; i < 3; i++) hauch(t + i * 0.022, 0.03, 0.24, 5200 + Math.random() * 2200, 4200, 'bandpass', 5); }),
  belag: wenn((t) => { sinus(420, 190, t, 0.1, 0.16); glocke(note(16 + 12), t + 0.05, 0.07, 0.6); }),
  zauber: wenn((t) => { [0, 4, 7, 12, 16, 19, 24].forEach((h, i) => glocke(note(h + 12), t + i * 0.06, 0.1, 0.9)); }),
  zurueck: wenn((t) => { sinus(520, 330, t, 0.1, 0.07, 'triangle'); }),
  indose: wenn((t, i) => { sinus(880 + i * 40, 840, t, 0.08, 0.06); hauch(t, 0.05, 0.07, 1700, 800); }),
  deckel: wenn((t) => { sinus(210, 120, t, 0.12, 0.2); sinus(1050, 990, t, 0.2, 0.06); hauch(t, 0.07, 0.14, 1500, 500); }),
  knuspern: wenn((t) => { if (datei('knuspern', 0.8)) return; for (let i = 0; i < 7; i++) hauch(t + i * 0.05 + Math.random() * 0.02, 0.035, 0.5, 2600 + Math.random() * 1500, 1400, 'bandpass', 2.4); }),
  foto: wenn((t) => { hauch(t, 0.04, 0.2, 4200, 2400); hauch(t + 0.07, 0.05, 0.16, 3000, 1700); }),
  jubel: wenn((t) => { [0, 4, 7, 12].forEach((h, i) => glocke(note(h + 12), t + i * 0.1, 0.15, 1.2)); }),
  fanfare: wenn((t, sterne) => { const f = [[0, 4, 7], [0, 4, 7, 12], [0, 4, 7, 12, 16, 19]][Math.max(0, sterne - 1)]; f.forEach((h, i) => glocke(note(h + 12), t + i * 0.12, 0.17, 1.4)); }),
  klick: wenn((t) => { sinus(620, 460, t, 0.05, 0.06, 'triangle'); })
};
