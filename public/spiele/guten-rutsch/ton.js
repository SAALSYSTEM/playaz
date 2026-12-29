// Guten Rutsch! – Ton: Geräusche im Browser erzeugt, Pinguin-Quieken aus Fischhafen. Eigene Dateien nach sound/ legen und hier eintragen.
// Vorläufig das Lied aus Dino-Leiterhelden. Eigenes Lied: sound/musik.mp3 ablegen und MUSIK ändern.
const MUSIK = new URL('../dino-leiterhelden/musik.mp3', import.meta.url).href, MUSIK_LAUT = 0.34;
export const DATEIEN = { quiek: '../fischhafen/pinguin.mp3' };      // mögliche Namen: quiek, rums, glocke, hupe

let ac = null, aus = null, rauschen = null, stumm = false, el = null, dauer = null;
export let musikAn = true, klangAn = true;
const puffer = {};

export function stummTest() { stumm = true; }
export function wach() {                                          // nach einer Berührung aufrufen (Handys erlauben Ton erst dann)
  if (stumm) return;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const k = ac.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; const halb = ac.createGain(), sanft = ac.createWaveShaper(); halb.gain.value = 0.5; sanft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i - 512) / 256 * 1.05) / 1.05); k.connect(halb); halb.connect(sanft); sanft.connect(ac.destination);   // sanfte Begrenzung, damit nichts knackt
      aus = ac.createGain(); aus.gain.value = klangAn ? 1.5 : 0; aus.connect(k);
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; rauschen = b; dauerBauen();
      for (const [name, datei] of Object.entries(DATEIEN)) fetch(new URL(datei, import.meta.url)).then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { puffer[name] = x; }).catch(() => { /* dann eben ohne */ });
    }
    if (ac.state !== 'running') ac.resume();
  } catch { ac = null; }
}
export function setKlang(an) { klangAn = an; if (aus) aus.gain.value = an ? 1.5 : 0; }
export function musikStart() { if (stumm || !musikAn) return; if (!el) { el = new Audio(MUSIK); el.loop = true; el.preload = 'none'; } el.volume = MUSIK_LAUT; el.play().catch(() => { /* erst nach einer Berührung erlaubt */ }); }
export function musikStopp() { try { el?.pause(); } catch { /* egal */ } }
export function musikLaut(v) { if (el) el.volume = MUSIK_LAUT * v; }
export function setMusik(an) { musikAn = an; if (an) musikStart(); else musikStopp(); }

// ---------------------------------------------------------------- Dauerklänge: Kufen, Fahrtwind, Räumdienst
function dauerBauen() {
  const laut = (z) => { const g = ac.createGain(); g.gain.value = 0; g.connect(z); return g; }, quelle = (art, f, q, ziel) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = rauschen; s.loop = true; b.type = art; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(ziel); s.start(); return b; };
  const kufe = laut(aus), wind = laut(aus), motor = laut(aus), kf = quelle('bandpass', 900, 0.6, kufe), wf = quelle('bandpass', 500, 1.1, wind);
  const o = ac.createOscillator(), o2 = ac.createOscillator(), tief = ac.createBiquadFilter(), lfo = ac.createOscillator(), hub = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 46; o2.type = 'square'; o2.frequency.value = 69; tief.type = 'lowpass'; tief.frequency.value = 260; lfo.frequency.value = 11; hub.gain.value = 5; lfo.connect(hub).connect(o.frequency); o.connect(tief); o2.connect(tief); tief.connect(motor); for (const x of [o, o2, lfo]) x.start();
  dauer = { kufe, wind, motor, kf, wf };
}
export function fahrt(an, { v = 0, luft = false, nah = 99, eis = false } = {}) {                                   // jedes Bild
  if (!ac || !dauer || ac.state !== 'running') return; const t = ac.currentTime, q = an ? Math.min(1, v / 42) : 0, zu = (g, x) => g.gain.setTargetAtTime(x, t, 0.06);
  zu(dauer.kufe, an && !luft ? 0.05 + q * 0.17 : 0); zu(dauer.wind, q * q * (luft ? 0.34 : 0.2)); zu(dauer.motor, an && nah < 55 ? 0.17 * (1 - nah / 55) ** 1.3 : 0); dauer.kf.frequency.setTargetAtTime((eis ? 2100 : 640) + q * 1300, t, 0.05); dauer.wf.frequency.setTargetAtTime(320 + q * 900 + (luft ? 240 : 0), t, 0.1);
}

// ---------------------------------------------------------------- Bausteine
function sinus(f0, f1, t, d, vol, typ = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = typ; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(aus); o.start(t); o.stop(t + d + 0.03); }
function hauch(t, d, vol, f0, f1, art = 'bandpass', q = 1) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rauschen; s.loop = true; b.type = art; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(aus); s.start(t, Math.random()); s.stop(t + d + 0.03); }
function datei(name, vol, rate = 1, t = 0) { const b = puffer[name]; if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(aus); s.start(t || ac.currentTime); return true; }
const note = (h) => 523.25 * Math.pow(2, h / 12), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const klang = (f, t, vol, d = 0.5) => { sinus(f, f, t, d, vol); sinus(f * 2.01, f * 2.01, t, d * 0.6, vol * 0.35); };
const wenn = (f) => (...a) => { if (stumm || !klangAn || !ac || ac.state !== 'running') return; try { f(ac.currentTime + 0.001, ...a); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } };
const hupe = (t) => { for (const d of [0, 0.24]) for (const f of [311, 392]) sinus(f, f, t + d, 0.17, 0.12, 'sawtooth'); };

export const K = {
  zug: wenn((t, q) => { sinus(150 + q * 260, 165 + q * 280, t, 0.05, 0.12, 'triangle'); }),
  los: wenn((t, q) => { sinus(620, 90, t, 0.3, 0.3, 'triangle'); hauch(t, 0.7, 0.9, 400, 2600, 'bandpass', 0.7); datei('quiek', 0.5, 1.15 + q * 0.15, t + 0.12); }),
  kam: wenn((t, n, wert) => { const h = PENTA[Math.min(10, (n - 1) % 11)]; klang(note(h), t, 0.12, 0.22); if (wert > 1) [0, 4, 7, 12].forEach((k, i) => klang(note(h + k), t + i * 0.05, 0.12, 0.4)); }),
  ab: wenn((t, lang) => { hauch(t, 0.4, 0.45, 500, 1500); if (lang) { sinus(420, 1150, t, 0.55, 0.09); datei('quiek', 0.42, 1.25, t + 0.05); } }),
  land: wenn((t, art, wucht) => { const v = Math.min(1, wucht / 16); hauch(t, 0.24, 0.5 + v * 0.5, 1300, 260, 'lowpass'); sinus(150, 56, t, 0.16, 0.3 + v * 0.3); if (art === 'sauber') [7, 12].forEach((h, i) => klang(note(h), t + i * 0.07, 0.1, 0.4)); if (art === 'flutsch') { [7, 12, 16, 19].forEach((h, i) => klang(note(h), t + i * 0.055, 0.12, 0.45)); hauch(t, 0.6, 0.6, 700, 3200); } if (art === 'platsch') sinus(260, 90, t + 0.02, 0.25, 0.16, 'triangle'); }),
  tauch: wenn((t) => { sinus(980, 240, t, 0.28, 0.13); }), salto: wenn((t) => { hauch(t, 0.35, 0.5, 700, 2200); }), hops: wenn((t) => { sinus(260, 620, t, 0.16, 0.16, 'triangle'); }),
  rums: wenn((t, typ) => { sinus(170, 42, t, 0.32, 0.6); hauch(t, 0.3, 0.8, 1500, 220, 'lowpass'); if (typ === 'tonnen' || typ === 'auto' || typ === 'bake' || typ === 'roller') for (let i = 0; i < 5; i++) sinus(700 + Math.random() * 1700, 500, t + i * 0.05 + Math.random() * 0.03, 0.1, 0.09, 'square'); datei('quiek', 0.5, 0.72, t + 0.08); }),
  weich: wenn((t) => { hauch(t, 0.32, 0.9, 1900, 300, 'lowpass'); sinus(210, 80, t, 0.16, 0.3); for (let i = 0; i < 4; i++) hauch(t + 0.06 + i * 0.05, 0.04, 0.25, 2600, 1500, 'bandpass', 3); }),
  boing: wenn((t) => { sinus(180, 520, t, 0.13, 0.35, 'triangle'); sinus(520, 240, t + 0.13, 0.2, 0.22, 'triangle'); }),
  rempler: wenn((t) => { sinus(300, 150, t, 0.12, 0.25, 'triangle'); datei('quiek', 0.35, 1.4, t); }), ueberholt: wenn((t, knapp) => { hauch(t, 0.35, 0.4, 1600, 500); [12, knapp ? 19 : 16].forEach((h, i) => klang(note(h), t + i * 0.08, 0.11, 0.35)); }),
  extra: wenn((t, art) => { if (art === 'schwein') { for (const d of [0, 0.17]) { sinus(420, 190, t + d, 0.13, 0.2, 'sawtooth'); hauch(t + d, 0.1, 0.25, 700, 400); } } [0, 4, 7, 12, 16].forEach((h, i) => klang(note(h), t + 0.05 + i * 0.05, 0.12, 0.5)); if (art === 'seife') hauch(t, 1, 0.5, 500, 3800); }),
  aus: wenn((t) => { sinus(500, 330, t, 0.16, 0.08, 'triangle'); }), eis: wenn((t) => { hauch(t, 0.45, 0.4, 2200, 5200, 'highpass'); sinus(880, 1500, t, 0.3, 0.06); }), dach: wenn((t) => { sinus(120, 80, t, 0.2, 0.3); for (let i = 0; i < 3; i++) sinus(900, 860, t + i * 0.09, 0.05, 0.06, 'square'); }),
  trick: wenn((t, n) => { [0, 4, 7, 12, 16, 19, 24].slice(0, 3 + n).forEach((h, i) => klang(note(h), t + i * 0.055, 0.13, 0.5)); datei('quiek', 0.4, 1.35, t); }),
  blitz: wenn((t) => { sinus(5200, 9800, t, 0.13, 0.05); for (const d of [0, 0.085]) hauch(t + d, 0.045, 0.62, 4200, 1800, 'highpass'); }),
  dom: wenn((t) => { for (const d of [0, 2.4]) for (const [m, v, l] of [[0.5, 0.5, 5], [1, 0.42, 4], [1.19, 0.26, 3], [1.5, 0.18, 2.4], [2, 0.24, 2.2], [2.67, 0.1, 1.4], [4, 0.06, 0.9]]) sinus(131 * m, 131 * m, t + d, l, v * 0.5); }),   // der „Dicke Pitter“
  ort: wenn((t) => { [0, 4, 7, 12].forEach((h, i) => klang(note(h), t + i * 0.09, 0.09, 0.5)); }), hupe: wenn(hupe), gehabt: wenn((t) => { K.extra('schwein'); datei('quiek', 0.5, 1.3, t + 0.2); }), rekord: wenn((t) => { [0, 4, 7, 12, 7, 12, 16].forEach((h, i) => klang(note(h), t + i * 0.1, 0.13, 0.6)); }),
  ende: wenn((t) => { hupe(t); hauch(t + 0.1, 0.8, 0.8, 900, 160, 'lowpass'); [7, 4, 2, 0].forEach((h, i) => sinus(note(h - 12), note(h - 12.5), t + 0.5 + i * 0.16, 0.24, 0.13, 'triangle')); datei('quiek', 0.5, 0.8, t + 0.35); }),
  kauf: wenn((t) => { [0, 7, 12, 16].forEach((h, i) => klang(note(h), t + i * 0.06, 0.12, 0.5)); }), geht: wenn((t) => { sinus(230, 180, t, 0.12, 0.14, 'triangle'); }), klick: wenn((t) => { sinus(620, 460, t, 0.06, 0.14, 'triangle'); })
};
