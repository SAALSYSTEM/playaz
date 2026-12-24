// Schneeballschlacht – Ton: alles im Browser erzeugt. Dateien haben Vorrang, sobald sie in sound/ liegen und hier eingetragen sind.
const SND = new URL('./sound/', import.meta.url).href;
// „Snowflakes Shake Tonight“ von Lilex (Pixabay), dieselbe Datei wie in der Schornstein-Post. Leer lassen, dann spielt die erzeugte Wintermelodie ohne Weihnachtsbezug.
const MUSIK = new URL('../schornstein-post/sound/musik.mp3', import.meta.url).href;
const LAUT = 2.1;                                                  // Geräusche müssen sich gegen das Lied (-22 LUFS) durchsetzen
export const DATEIEN = {};                                        // mögliche Namen: klatsch (Schneeball trifft), lachen (Kinderlachen)

let ac = null, aus = null, leise = null, rauschen = null, stumm = false, el = null, uhr = 0, schlag = 0, naechster = 0;
export let musikAn = true, klangAn = true;
const puffer = {};

export function stummTest() { stumm = true; }                     // Tests: gar kein Ton
export function wach() {                                          // nach einer Berührung aufrufen (Handys erlauben Ton erst dann)
  if (stumm) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const k = ac.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.connect(ac.destination);
      aus = ac.createGain(); aus.gain.value = klangAn ? LAUT : 0; aus.connect(k); leise = ac.createGain(); leise.gain.value = 1.3; leise.connect(k);
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; rauschen = b;
      for (const [name, datei] of Object.entries(DATEIEN)) fetch(SND + datei).then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x)).then((x) => { puffer[name] = x; }).catch(() => { /* dann eben erzeugt */ });
    }
    if (ac.state !== 'running') ac.resume();
  } catch { ac = null; }
  return ac;
}
export function setKlang(an) { klangAn = an; if (aus) aus.gain.value = an ? LAUT : 0; }

// ---------------------------------------------------------------- Bausteine
function sinus(f0, f1, t, dauer, vol, typ = 'sine', ziel = aus) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = typ;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(ziel); o.start(t); o.stop(t + dauer + 0.03);
}
function hauch(t, dauer, vol, f0, f1, art = 'bandpass', q = 1, ziel = aus) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = rauschen; s.loop = true; b.type = art; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(b).connect(g).connect(ziel); s.start(t, Math.random()); s.stop(t + dauer + 0.03);
}
const GLOCKE = [[1, 1, 1], [2.01, 0.4, 0.7], [2.76, 0.26, 0.45], [5.4, 0.12, 0.25]];
function glocke(f, t, vol = 0.2, dauer = 1.2, ziel = aus) { for (const [m, a, d] of GLOCKE) if (f * m < 14000) sinus(f * m, f * m, t, dauer * d, vol * a, 'sine', ziel); }
function datei(name, vol, rate = 1) { const b = puffer[name]; if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(aus); s.start(); return true; }
const G = 392, note = (h) => G * Math.pow(2, h / 12);
// Tierstimme: Sägezahn durch zwei Vokalfilter
const TON = { hase: 640, hoernchen: 760, pinguin: 470, fuchs: 420, eule: 340, baer: 170 };
function stimme(t, tier, von, bis, dauer, vol, vokal = [820, 1500]) {
  const o = ac.createOscillator(), g = ac.createGain(), f = TON[tier] || 450; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * von, t); o.frequency.exponentialRampToValueAtTime(f * bis, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.018); g.gain.setValueAtTime(vol, t + dauer * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  for (const v of vokal) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 3.2; b.frequency.value = v * (tier === 'baer' ? 0.72 : 1); o.connect(b).connect(g); } g.connect(aus); o.start(t); o.stop(t + dauer + 0.03);
}

// ---------------------------------------------------------------- Musik: kleine Wintermelodie aus Glöckchen und Zupftönen
const AKKORD = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2], [0, 4, 7], [-3, 0, 4], [-10, -7, -3], [0, 4, 7]], X = null;
const LIED = [
  [12, X, 7, X, 4, 7, 12, X, 9, X, 4, X, 0, 4, 9, X, 5, X, 9, 12, 14, X, 12, X, 11, X, 7, X, 14, X, X, X, 12, X, 7, X, 4, 7, 12, X, 16, X, 14, 12, 9, X, 12, X, 14, X, 12, 9, 5, X, 9, 11, 12, X, 7, X, 12, X, X, X],
  [X, X, 7, X, X, X, 12, X, X, X, 4, X, X, X, 9, X, X, X, 5, X, X, 9, 12, X, X, X, 14, X, 11, X, 7, X, 16, 14, 12, X, 7, X, X, X, 12, 9, 4, X, 9, X, X, X, 14, X, 9, X, 5, 9, 14, X, 12, X, 4, 7, 12, X, X, X]
];
function plane() {
  if (!ac || ac.state !== 'running') return; const achtel = 60 / 124 / 2; if (naechster < ac.currentTime) naechster = ac.currentTime + 0.08;
  while (naechster < ac.currentTime + 0.35) {
    const s = schlag % 64, lied = Math.floor(schlag / 64) % 4, a = AKKORD[Math.floor(s / 8)], t = naechster, m = lied === 3 ? X : LIED[lied % 2][s];
    if (m !== X) glocke(note(m), t, 0.085, 1, leise); if (s % 2) for (const h of a.slice(1)) sinus(note(h), note(h), t, 0.15, 0.06, 'triangle', leise); else if (s % 4 === 0) sinus(note(a[0] - (a[0] > -4 ? 12 : 0)), note(a[0] - (a[0] > -4 ? 12 : 0)), t, 0.22, 0.12, 'triangle', leise);
    hauch(t, 0.035, s % 4 === 2 ? 0.05 : 0.018, 7600, 6200, 'highpass', 0.8, leise); naechster += achtel; schlag++;
  }
}
export function musikStart() {
  if (stumm || !musikAn) return;
  if (MUSIK) { if (!el) { el = new Audio(MUSIK); el.loop = true; el.preload = 'none'; el.volume = 0.8; } el.play().catch(() => { /* erst nach einer Berührung erlaubt */ }); return; }
  if (!uhr) { naechster = 0; uhr = setInterval(plane, 120); plane(); }
}
export function musikStopp() { try { el?.pause(); } catch { /* egal */ } clearInterval(uhr); uhr = 0; }
export function setMusik(an, laeuft) { musikAn = an; if (an && laeuft) musikStart(); else if (!an) musikStopp(); }

// ---------------------------------------------------------------- Klänge des Spiels
const wenn = (f) => (...a) => { if (stumm || !klangAn || !ac || ac.state !== 'running') return; try { f(ac.currentTime + 0.001, ...a); } catch { /* Ton ist nie wichtig genug für einen Fehler */ } };
function platsch(t, vol, tief = 1) { hauch(t, 0.13, vol, 2600 * tief, 380, 'lowpass', 1.2); hauch(t + 0.02, 0.22, vol * 0.5, 1300 * tief, 300, 'bandpass', 0.8); sinus(240 * tief, 86, t, 0.13, vol * 0.7); for (let i = 0; i < 4; i++) hauch(t + 0.07 + i * 0.045, 0.03, vol * 0.3, 2400 + Math.random() * 1800, 1500, 'bandpass', 3); }
export const K = {
  wurf: wenn((t, art) => { const g = art === 'riesen'; hauch(t, g ? 0.4 : 0.2, g ? 1.2 : 1.1, g ? 260 : 620, g ? 900 : 2300, 'bandpass', 0.7); if (art === 'hoch') sinus(420, 980, t + 0.03, 0.34, 0.1); if (art === 'eis') glocke(note(24), t, 0.1, 0.6); }),
  anflug: wenn((t, art) => { hauch(t, art === 'hoch' ? 0.9 : 0.45, 0.75, art === 'hoch' ? 1500 : 500, art === 'hoch' ? 500 : 1600, 'bandpass', 0.9); if (art === 'hoch') sinus(1250, 480, t, 1.1, 0.1); }),
  klatsch: wenn((t, serie = 1) => { if (!datei('klatsch', 0.9)) platsch(t, 0.55); glocke(note([12, 14, 16, 19, 21, 24][Math.min(5, serie - 1)]), t + 0.05, 0.13, 0.7); }),
  autsch: wenn((t) => { if (!datei('klatsch', 1, 0.82)) platsch(t, 0.75, 0.8); sinus(330, 120, t + 0.03, 0.26, 0.16, 'triangle'); }),
  mauer: wenn((t, meine) => { const v = meine ? 0.6 : 0.46; hauch(t, 0.1, v, 1500, 320, 'lowpass', 1.4); sinus(210, 92, t, 0.1, v * 0.7); for (let i = 0; i < 5; i++) hauch(t + 0.05 + i * 0.035 + Math.random() * 0.02, 0.03, v * 0.45, 1500 + Math.random() * 1600, 800, 'bandpass', 3); }),
  daneben: wenn((t) => { hauch(t, 0.14, 0.55, 1100, 300, 'lowpass'); sinus(170, 95, t, 0.09, 0.1); }),
  geformt: wenn((t, n) => { sinus(note(n * 2 - 2), note(n * 2 + 5), t, 0.11, 0.26); hauch(t, 0.06, 0.4, 1700, 900); }),
  flick: wenn((t) => { for (const d of [0, 0.11]) { hauch(t + d, 0.07, 0.3, 900, 360, 'lowpass', 1.5); sinus(190, 120, t + d, 0.07, 0.15); } glocke(note(16), t + 0.14, 0.08, 0.6); }),
  leer: wenn((t) => { sinus(260, 200, t, 0.09, 0.1, 'triangle'); sinus(200, 160, t + 0.09, 0.12, 0.1, 'triangle'); }),
  schild: wenn((t) => { sinus(520, 300, t, 0.09, 0.5, 'triangle'); sinus(880, 700, t, 0.05, 0.2, 'triangle'); hauch(t, 0.08, 0.45, 1500, 500); }),
  koeder: wenn((t) => { sinus(280, 620, t, 0.14, 0.2, 'triangle'); sinus(620, 330, t + 0.14, 0.2, 0.16, 'triangle'); hauch(t, 0.08, 0.2, 1800, 600); }),
  dach: wenn((t) => { hauch(t, 1.1, 0.3, 1100, 180, 'lowpass', 0.8); sinus(130, 60, t + 0.35, 0.5, 0.24); for (let i = 0; i < 5; i++) glocke(note(26 + Math.random() * 6), t + i * 0.06, 0.03, 0.4); }),
  riese: wenn((t) => { sinus(110, 260, t, 1.1, 0.14, 'sawtooth'); hauch(t, 1.1, 0.16, 300, 900, 'bandpass', 1.4); }),
  rums: wenn((t) => { sinus(180, 48, t, 0.4, 0.6); hauch(t, 0.45, 0.5, 900, 160, 'lowpass'); }),
  eis: wenn((t) => { [24, 28, 31, 36].forEach((h, i) => glocke(note(h), t + i * 0.045, 0.065, 0.8)); hauch(t, 0.3, 0.14, 5200, 3200, 'highpass'); }),
  tau: wenn((t) => { for (let i = 0; i < 6; i++) hauch(t + i * 0.04, 0.03, 0.26, 3000 + Math.random() * 2500, 2400, 'bandpass', 5); glocke(note(19), t + 0.2, 0.1, 0.7); }),
  dingDa: wenn((t) => { [12, 19].forEach((h, i) => glocke(note(h), t + i * 0.09, 0.06, 0.8)); }),
  ding: wenn((t) => { [7, 12, 16, 19, 24].forEach((h, i) => glocke(note(h), t + i * 0.055, 0.08, 0.9)); }),
  hund: wenn((t) => { for (const d of [0, 0.22]) { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t + d); o.frequency.exponentialRampToValueAtTime(190, t + d + 0.12); b.type = 'bandpass'; b.frequency.value = 900; b.Q.value = 1.4; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.42, t + d + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.14); o.connect(b).connect(g).connect(aus); o.start(t + d); o.stop(t + d + 0.16); hauch(t + d, 0.08, 0.16, 1200, 500); } }),
  holt: wenn((t, tier) => { stimme(t, tier, 0.9, 1.35, 0.14, 0.34, [520, 1100]); }),
  uff: wenn((t, tier) => { stimme(t + 0.04, tier, 1.5, 0.7, 0.26, 0.29); }),
  haha: wenn((t, tier) => { if (datei('lachen', 0.6, (TON[tier] || 450) / 520)) return; for (let i = 0; i < 6; i++) stimme(t + i * 0.135, tier, 1.3 - i * 0.05, 1.02 - i * 0.04, 0.095, 0.21, [900, 1700]); }),
  brummt: wenn((t) => { stimme(t, 'baer', 0.8, 1.25, 0.5, 0.33, [480, 980]); }),
  taucht: wenn((t) => { sinus(300, 520, t, 0.08, 0.1, 'triangle'); }),
  sturm: wenn((t) => { hauch(t, 2.6, 0.34, 380, 1400, 'bandpass', 1.6); hauch(t + 1.2, 2.4, 0.3, 1400, 420, 'bandpass', 1.6); }),
  zaehl: wenn((t, los) => { glocke(note(los ? 19 : 7), t, 0.14, los ? 1.2 : 0.4); if (los) glocke(note(24), t + 0.02, 0.08, 1); }),
  sieg: wenn((t, sterne = 3) => { const f = [[0, 4, 7, 12], [0, 4, 7, 12, 16], [0, 4, 7, 12, 16, 19, 24]][Math.max(0, sterne - 1)]; f.forEach((h, i) => { glocke(note(h), t + i * 0.12, 0.125, 1.3); sinus(note(h - 12), note(h - 12), t + i * 0.12, 0.2, 0.045, 'triangle'); }); }),
  aus: wenn((t) => { [7, 4, 2, 0].forEach((h, i) => sinus(note(h), note(h - 0.4), t + i * 0.17, 0.27, 0.13, 'triangle')); }),
  stern: wenn((t, i) => { glocke(note([12, 16, 19][i] ?? 19), t, 0.13, 1); }),
  klick: wenn((t) => { sinus(620, 460, t, 0.06, 0.14, 'triangle'); })
};
