// Mau-Mau – Ton. Alles entsteht im Browser, auch das „Mau“ der Katze.
// Eigene Aufnahmen: Datei nach sound/ legen und in DATEIEN eintragen, zum Beispiel mau: 'mau.mp3' oder karte: 'karte.mp3'. Sie hat dann Vorrang.
const SND = new URL('./sound/', import.meta.url).href;
// Bis ein eigenes Lied da ist: „Cheerful Game Zoo“ von Denis Pavlov (Pixabay), dieselbe Datei wie in „Ab in den Stall!“ und Hitzköpfe. Austauschen: eigene Datei nach sound/ und hier eintragen.
const MUSIK = new URL('../ab-in-den-stall/musik.mp3', import.meta.url).href, MUSIK_LAUT = 0.18;
export const DATEIEN = {};

let ac = null, aus = null, raus = null, lied = null, rauschen = null, stumm = false, musikPuffer = null, musikQuelle = null, musikLaedt = false, will = false;
export let musikAn = true, klangAn = true;
const puffer = {};
export function stummTest() { stumm = true; }                                       // Tests: gar kein Ton
export function wach() {                                                            // nach einer Berührung aufrufen (Handys erlauben Ton erst dann)
  if (stumm) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); baue(ac); for (const [name, datei] of Object.entries(DATEIEN)) fetch(SND + datei + '?v=1').then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { puffer[name] = x; }).catch(() => { /* dann eben erzeugt */ });
    }
    if (ac.state !== 'running') ac.resume();
  } catch { ac = null; }
  return ac;
}
function baue(c) {
  const k = c.createDynamicsCompressor(); k.threshold.value = -13; k.ratio.value = 5; k.connect(c.destination); aus = c.createGain(); aus.gain.value = klangAn ? 1 : 0; aus.connect(k); lied = c.createGain(); lied.gain.value = MUSIK_LAUT; lied.connect(k);
  const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; rauschen = b;
}
export function schlafe() { try { ac?.suspend(); } catch { /* egal */ } }
export function setKlang(an) { klangAn = an; if (aus) aus.gain.value = an ? 1 : 0; }

// ---------------------------------------------------------------- Musik
export function musikStart() {
  will = true; if (stumm || !musikAn || !ac || musikQuelle) return;
  if (!musikPuffer) { if (!musikLaedt) { musikLaedt = true; fetch(MUSIK).then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { musikPuffer = x; if (will) musikStart(); }).catch(() => { musikLaedt = false; }); } return; }
  musikQuelle = ac.createBufferSource(); musikQuelle.buffer = musikPuffer; musikQuelle.loop = true; musikQuelle.connect(lied); musikQuelle.start();
}
export function musikStopp() { will = false; try { musikQuelle?.stop(); } catch { /* egal */ } musikQuelle = null; }
export function setMusik(an) { musikAn = an; if (an) musikStart(); else musikStopp(); }

// ---------------------------------------------------------------- Bausteine
function sinus(f0, f1, t, dauer, vol, typ = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); o.connect(g).connect(raus); o.start(t); o.stop(t + dauer + 0.03);
}
function hauch(t, dauer, vol, f0, f1, art = 'bandpass', q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rauschen; s.loop = true; b.type = art; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(b).connect(g).connect(raus); s.start(t, Math.random()); s.stop(t + dauer + 0.03);
}
const GLOCKE = [[1, 1, 1], [2.01, 0.4, 0.7], [2.76, 0.26, 0.45], [5.4, 0.12, 0.25]];
function glocke(f, t, vol = 0.2, dauer = 1.2) { for (const [m, a, d] of GLOCKE) if (f * m < 14000) sinus(f * m, f * m, t, dauer * d, vol * a); }
const datei = (name, vol, rate = 1) => { const b = puffer[name]; if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(aus); s.start(); return true; };
const note = (h) => 392 * Math.pow(2, h / 12), klack = (t, f, vol) => { sinus(f, f * 0.62, t, 0.07, vol, 'triangle'); hauch(t, 0.025, vol * 0.7, f * 3.2, f * 1.6, 'bandpass', 1.4); };
function platsch(t, vol, tief = 1) { hauch(t, 0.13, vol, 2600 * tief, 380, 'lowpass', 1.2); hauch(t + 0.02, 0.24, vol * 0.5, 1300 * tief, 300, 'bandpass', 0.8); sinus(240 * tief, 86, t, 0.13, vol * 0.7); }
// Katzenstimme: Sägezahn durch zwei wandernde Formanten. Mund zu (M), auf (A), zu (U).
function miau(t, vol, hoehe = 1, dauer = 0.5) {
  const o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(), P = (p, ...w) => { p.setValueAtTime(w[0][1], t); for (const [q, x] of w.slice(1)) p.exponentialRampToValueAtTime(x, t + dauer * q); };
  o.type = 'sawtooth'; P(o.frequency, [0, 430 * hoehe], [0.25, 690 * hoehe], [0.55, 640 * hoehe], [1, 380 * hoehe]); v.frequency.value = 24; vg.gain.value = 11 * hoehe; v.connect(vg).connect(o.frequency);
  P(g.gain, [0, 0.0001], [0.08, vol * 0.35], [0.28, vol], [0.7, vol * 0.75], [1, 0.0001]); g.connect(raus);
  for (const [q, a, ...w] of [[5, 1, [0, 480], [0.32, 1050], [0.6, 900], [1, 430]], [7, 0.75, [0, 900], [0.32, 1750], [0.6, 1400], [1, 760]], [9, 0.25, [0, 2300], [0.32, 2900], [1, 2300]]]) { const b = ac.createBiquadFilter(), m = ac.createGain(); b.type = 'bandpass'; b.Q.value = q; P(b.frequency, ...w); m.gain.value = a * 3; o.connect(b).connect(m).connect(g); }
  for (const x of [o, v]) { x.start(t); x.stop(t + dauer + 0.03); }
}

// Aufruf K.name(laut): 1 für alles, was mich betrifft, weniger für die anderen. db gleicht die Klänge an: Gemessen liegen Karten, „Mau“ und Siebener
// bei -14 bis -20 dB (lauteste 50 ms), Bedienung leiser, die Musik bei -24 dB.
const wenn = (db, f) => (...a) => {
  if (stumm || !klangAn || !ac || ac.state !== 'running') return;
  try { raus = ac.createGain(); raus.gain.value = 10 ** (db / 20); raus.connect(aus); f(ac.currentTime + 0.001, ...a); } catch { /* Ton ist nie wichtig genug für einen Fehler */ }
};
export const K = {
  karte: wenn(9, (t, v = 1) => { if (datei('karte', v, 0.94 + Math.random() * 0.12)) return; hauch(t, 0.06, 0.95 * v, 2400, 700, 'bandpass', 0.7); sinus(190, 78, t, 0.08, 0.6 * v); }),
  zieh: wenn(13, (t, v = 1) => { if (datei('zieh', v, 0.94 + Math.random() * 0.12)) return; hauch(t, 0.09, 0.55 * v, 2200 + Math.random() * 500, 5200, 'bandpass', 1.1); }),
  mischen: wenn(7, (t, v = 1) => { for (let i = 0; i < 13; i++) hauch(t + i * 0.034, 0.03, 0.5 * v * (0.6 + Math.random() * 0.4), 3200, 1900, 'bandpass', 1.6); hauch(t + 0.5, 0.1, 0.5 * v, 1800, 700, 'bandpass', 0.8); }),
  mau: wenn(-2, (t, v = 1) => { if (!datei('mau', v, 0.95 + Math.random() * 0.1)) miau(t, 0.62 * v, 0.95 + Math.random() * 0.12); }),
  ertappt: wenn(-4, (t, v = 1) => { miau(t, 0.55 * v, 1.25, 0.22); miau(t + 0.24, 0.55 * v, 1.12, 0.22); miau(t + 0.48, 0.55 * v, 0.95, 0.4); }),
  sieben: wenn(-1, (t, v = 1, stufe = 1) => { for (let i = 0; i <= stufe; i++) { sinus(150 + i * 46, 96 + i * 30, t + i * 0.13, 0.2, 0.55 * v, 'triangle'); sinus(300 + i * 92, 280 + i * 92, t + i * 0.13, 0.16, 0.16 * v, 'square'); } }),
  acht: wenn(5, (t, v = 1) => { sinus(620, 250, t, 0.55, 0.26 * v, 'triangle'); hauch(t + 0.1, 0.5, 0.14 * v, 900, 400, 'bandpass', 0.8); }),
  bube: wenn(0, (t, v = 1) => { [12, 16, 19, 24, 28].forEach((h, i) => glocke(note(h), t + i * 0.05, 0.13 * v, 0.8)); }),
  wunsch: wenn(2, (t, v = 1) => { sinus(330, 880, t, 0.12, 0.28 * v, 'triangle'); glocke(note(19), t + 0.1, 0.14 * v, 0.9); }),
  kessel: wenn(1, (t, v = 1) => { hauch(t, 1, 0.3 * v, 3200, 5200, 'highpass', 0.8); sinus(1400, 1960, t, 0.9, 0.09 * v); sinus(1780, 2470, t, 0.9, 0.065 * v); }),
  dran: wenn(0, (t) => { glocke(note(7), t, 0.16, 0.5); glocke(note(14), t + 0.11, 0.19, 0.9); }),
  nichts: wenn(3, (t) => { sinus(260, 200, t, 0.1, 0.3, 'triangle'); sinus(200, 158, t + 0.1, 0.14, 0.3, 'triangle'); }),
  tick: wenn(9, (t) => { klack(t, 1100, 0.6); }),
  klick: wenn(6, (t) => { klack(t, 620, 0.5); }),
  tipp: wenn(14, (t) => { hauch(t, 0.03, 0.35, 3600, 2400, 'bandpass', 1.5); }),
  neu: wenn(0, (t) => { sinus(note(0), note(7), t, 0.12, 0.34, 'triangle'); glocke(note(12), t + 0.1, 0.16, 0.7); }),
  zisch: wenn(7, (t) => { hauch(t, 0.4, 0.8, 500, 1900, 'bandpass', 0.8); }),
  tomate: wenn(6, (t, nah) => platsch(t, nah ? 1 : 0.5)), torte: wenn(6, (t, nah) => { platsch(t, nah ? 1 : 0.5, 0.72); }),
  blumen: wenn(0, (t, nah) => { [12, 16, 19, 24, 28].forEach((h, i) => glocke(note(h), t + i * 0.06, nah ? 0.13 : 0.06, 0.9)); }),
  wecker: wenn(3, (t, nah) => { for (let i = 0; i < (nah ? 16 : 7); i++) glocke(i % 2 ? 2350 : 2090, t + i * 0.055, nah ? 0.2 : 0.09, 0.16); }),
  sieg: wenn(0, (t) => { [0, 4, 7, 12, 16, 19, 24].forEach((h, i) => { glocke(note(h), t + i * 0.12, 0.2, 1.3); sinus(note(h - 12), note(h - 12), t + i * 0.12, 0.2, 0.09, 'triangle'); }); [12, 16, 19, 24].forEach((h) => glocke(note(h), t + 0.95, 0.12, 1.8)); }),
  aus: wenn(1, (t) => { [7, 4, 2, 0].forEach((h, i) => sinus(note(h), note(h - 0.4), t + i * 0.17, 0.27, 0.3, 'triangle')); })
};
