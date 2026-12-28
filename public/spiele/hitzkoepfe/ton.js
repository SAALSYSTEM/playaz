// Hitzköpfe – Ton. Würfel und Becher sind Aufnahmen (tools/hitzkoepfe-klang.py), alles andere entsteht im Browser.
// Eigene Aufnahmen: Datei nach sound/ legen und in DATEIEN eintragen, zum Beispiel kessel: 'kessel.mp3' (pfeifender Teekessel). Sie hat dann Vorrang.
const SND = new URL('./sound/', import.meta.url).href;
// Bis ein eigenes Lied da ist: „Cheerful Game Zoo“ von Denis Pavlov (Pixabay), dieselbe Datei wie in „Ab in den Stall!“. Austauschen: eigene Datei nach sound/ und hier eintragen.
const MUSIK = new URL('../ab-in-den-stall/musik.mp3', import.meta.url).href, MUSIK_LAUT = 0.2;
export const DATEIEN = { wurf1: 'wurf-1.mp3', wurf2: 'wurf-2.mp3', wurf3: 'wurf-3.mp3', schuetteln: 'schuetteln.mp3' };
const PERIODE = 2.08;                                                                // Länge der Schüttelschleife

let ac = null, aus = null, lied = null, rauschen = null, stumm = false, musikPuffer = null, musikQuelle = null, musikLaedt = false, will = false, schleife = null;
export let musikAn = true, klangAn = true;
const puffer = {};
export function stummTest() { stumm = true; }                                       // Tests: gar kein Ton
export function wach() {                                                            // nach einer Berührung aufrufen (Handys erlauben Ton erst dann)
  if (stumm) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); const k = ac.createDynamicsCompressor(); k.threshold.value = -13; k.ratio.value = 5; k.connect(ac.destination);
      aus = ac.createGain(); aus.gain.value = klangAn ? 1 : 0; aus.connect(k); lied = ac.createGain(); lied.gain.value = MUSIK_LAUT; lied.connect(k);
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; rauschen = b;
      for (const [name, datei] of Object.entries(DATEIEN)) fetch(SND + datei + '?v=1').then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { puffer[name] = x; }).catch(() => { /* dann eben erzeugt */ });
    }
    if (ac.state !== 'running') ac.resume();
  } catch { ac = null; }
  return ac;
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
export function setMusik(an) { musikAn = an; if (an) musikStart(); else { musikStopp(); will = false; } }

// ---------------------------------------------------------------- Bausteine. Gemessen (lauteste 50 ms): Würfel -15 dB, Musik -25 dB; die übrigen Klänge liegen dank LAUTER dazwischen.
const LAUTER = { schritt: 10, klick: 12, tick: 14, rauswurf: 7, kessel: 5, tomate: 8, torte: 8, zisch: 10, nichts: 7, heraus: 4, wecker: 8, sechs: 3, dran: 2, neu: 5, sieg: 3, aus: 5, blumen: 2, heim: 1 };   // in Dezibel
let pegel = 1;
function sinus(f0, f1, t, dauer, vol, typ = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * pegel, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); o.connect(g).connect(aus); o.start(t); o.stop(t + dauer + 0.03);
}
function hauch(t, dauer, vol, f0, f1, art = 'bandpass', q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rauschen; s.loop = true; b.type = art; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * pegel, t + Math.min(0.03, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(b).connect(g).connect(aus); s.start(t, Math.random()); s.stop(t + dauer + 0.03);
}
const GLOCKE = [[1, 1, 1], [2.01, 0.4, 0.7], [2.76, 0.26, 0.45], [5.4, 0.12, 0.25]];
function glocke(f, t, vol = 0.2, dauer = 1.2) { for (const [m, a, d] of GLOCKE) if (f * m < 14000) sinus(f * m, f * m, t, dauer * d, vol * a); }
function datei(name, vol, rate = 1) { const b = puffer[name]; if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(aus); s.start(); return true; }
const note = (h) => 392 * Math.pow(2, h / 12), wenn = (f) => (...a) => { if (stumm || !klangAn || !ac || ac.state !== 'running') return; try { f(ac.currentTime + 0.001, ...a); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } };
const klack = (t, f, vol) => { sinus(f, f * 0.62, t, 0.07, vol, 'triangle'); hauch(t, 0.025, vol * 0.7, f * 3.2, f * 1.6, 'bandpass', 1.4); };
function platsch(t, vol, tief = 1) { hauch(t, 0.13, vol, 2600 * tief, 380, 'lowpass', 1.2); hauch(t + 0.02, 0.24, vol * 0.5, 1300 * tief, 300, 'bandpass', 0.8); sinus(240 * tief, 86, t, 0.13, vol * 0.7); for (let i = 0; i < 4; i++) hauch(t + 0.07 + i * 0.045, 0.03, vol * 0.3, 2400 + Math.random() * 1800, 1500, 'bandpass', 3); }

export const K = {
  schuettleAn: wenn(() => { if (schleife || !puffer.schuetteln) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = puffer.schuetteln; s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + PERIODE; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(1.1, ac.currentTime + 0.06); s.connect(g).connect(aus); s.start(0, 0.12 + Math.random() * 1.6); schleife = { s, g }; }),
  schuettleAus() { if (!schleife) return; const { s, g } = schleife; schleife = null; try { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.07); s.stop(ac.currentTime + 0.09); } catch { /* egal */ } },
  wurf: wenn((t, laut = 1) => { if (!datei('wurf' + (1 + Math.floor(Math.random() * 3)), laut, 0.93 + Math.random() * 0.14)) for (const d of [0, 0.09, 0.17]) klack(t + d, 700, 0.3 * laut); }),
  schritt: wenn((t, i, meiner) => { klack(t, 520 * Math.pow(2, Math.min(i, 8) / 12), meiner ? 0.3 : 0.15); }),
  heraus: wenn((t, laut = 1) => { sinus(300, 780, t, 0.18, 0.22 * laut, 'triangle'); klack(t + 0.36, 460, 0.32 * laut); }),
  rauswurf: wenn((t, nah) => { const v = nah ? 1 : 0.5; klack(t, 260, 0.6 * v); sinus(170, 62, t, 0.24, 0.5 * v); hauch(t + 0.04, 0.6, 0.3 * v, 500, 2600, 'bandpass', 1.1); sinus(480, 1750, t + 0.05, 0.42, 0.13 * v); sinus(1750, 300, t + 0.47, 0.6, 0.13 * v); }),
  kessel: wenn((t, nah) => {                                                         // kocht vor Wut
    if (datei('kessel', nah ? 0.8 : 0.4)) return; const v = nah ? 1 : 0.4, d = nah ? 1.25 : 0.7; hauch(t, d, 0.2 * v, 3200, 5200, 'highpass', 0.8);
    for (const [f, a] of [[1960, 0.075], [2470, 0.055]]) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), h = ac.createGain(); o.frequency.setValueAtTime(f * 0.72, t); o.frequency.exponentialRampToValueAtTime(f, t + d * 0.45); l.frequency.value = 17; h.gain.value = f * 0.012; l.connect(h).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a * v * pegel, t + d * 0.4); g.gain.setValueAtTime(a * v * pegel, t + d * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(aus); for (const x of [o, l]) { x.start(t); x.stop(t + d + 0.03); } }
  }),
  heim: wenn((t, meiner) => { [7, 12, 16, 19].forEach((h, i) => glocke(note(h), t + i * 0.07, meiner ? 0.13 : 0.06, 0.9)); }),
  sechs: wenn((t) => { [12, 19].forEach((h, i) => glocke(note(h), t + i * 0.08, 0.11, 0.8)); }),
  nichts: wenn((t) => { sinus(260, 200, t, 0.1, 0.13, 'triangle'); sinus(200, 158, t + 0.1, 0.14, 0.13, 'triangle'); }),
  dran: wenn((t) => { glocke(note(7), t, 0.12, 0.5); glocke(note(14), t + 0.11, 0.14, 0.9); }),
  tick: wenn((t) => { klack(t, 1100, 0.18); }),
  neu: wenn((t) => { sinus(note(0), note(7), t, 0.12, 0.2, 'triangle'); glocke(note(12), t + 0.1, 0.09, 0.7); }),
  zisch: wenn((t) => { hauch(t, 0.4, 0.4, 500, 1900, 'bandpass', 0.8); }),
  tomate: wenn((t, nah) => platsch(t, nah ? 0.85 : 0.3)), torte: wenn((t, nah) => { platsch(t, nah ? 0.8 : 0.28, 0.72); hauch(t + 0.05, 0.3, nah ? 0.3 : 0.1, 900, 260, 'lowpass'); }),
  blumen: wenn((t, nah) => { [12, 16, 19, 24, 28].forEach((h, i) => glocke(note(h), t + i * 0.06, nah ? 0.1 : 0.04, 0.9)); }),
  wecker: wenn((t, nah) => { for (let i = 0; i < (nah ? 16 : 7); i++) { glocke(i % 2 ? 2350 : 2090, t + i * 0.055, nah ? 0.11 : 0.045, 0.16); } }),
  sieg: wenn((t) => { [0, 4, 7, 12, 16, 19, 24].forEach((h, i) => { glocke(note(h), t + i * 0.12, 0.15, 1.3); sinus(note(h - 12), note(h - 12), t + i * 0.12, 0.2, 0.06, 'triangle'); }); [12, 16, 19, 24].forEach((h) => glocke(note(h), t + 0.95, 0.09, 1.8)); }),
  aus: wenn((t) => { [7, 4, 2, 0].forEach((h, i) => sinus(note(h), note(h - 0.4), t + i * 0.17, 0.27, 0.16, 'triangle')); }),
  klick: wenn((t) => { klack(t, 620, 0.2); })
};
for (const [name, db] of Object.entries(LAUTER)) { const f = K[name]; K[name] = (...a) => { pegel = 10 ** (db / 20); f(...a); pegel = 1; }; }
