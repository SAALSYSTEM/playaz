// Schneemann-Werkstatt – Oberfläche: Kugeln rollen (Finger wischen), stapeln, schmücken (antippen oder ziehen),
// Wünsche der Tierfreunde, Geschenke, Park, Sammelalbum, Foto. Regeln in engine.js.
// Bilder von ChatGPT (img/*.webp, alle mit demselben Faktor verkleinert, Originalmaße in img/manifest.json).
import {
  STORE, KUGELN, REITER, PLAETZE, EBENEN, TEILE, TEIL_IDS, KUNDEN, anlegen, abnehmen, teileAm, traegt,
  wunschFuer, wunschText, wunschErfuellt, gesichtFertig, STERN_TEILE, offeneGeschenke, geschenkAuspacken,
  auftragFertig, parkAufnehmen, heute, tagesgeschenkDa, freshSave, sanitizeSave
} from './engine.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), cv = $('game'), ctx = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const TAU = Math.PI * 2;
const SCHNELL = new URLSearchParams(location.search).has('schnell');   // Tests: ohne Warten

// ---------- Bilder ----------
const IMG = {}; let DIM = {};
const base = new URL('img/', import.meta.url);
const imgUrl = (k) => new URL(k + '.webp', base).href;
async function loadImages() {
  try { DIM = await (await fetch(new URL('manifest.json', base))).json(); } catch { DIM = {}; }
  await Promise.all(Object.keys(DIM).map((k) => new Promise((res) => {
    const i = new Image(); i.decoding = 'async';
    i.onload = () => { IMG[k] = i; res(); }; i.onerror = () => res();
    i.src = imgUrl(k);
  })));
}
const bildVon = (id) => (TEILE[id] && TEILE[id].bild) || id;
// Größe eines Bildes in Bildschirm-Pixeln beim Maßstab s (Originalmaße * s)
function groesse(k, s) { const d = DIM[k] || [100, 100]; return { w: d[0] * s, h: d[1] * s }; }
function zeichne(X, k, x, y, w, h, flip = false) {
  const i = IMG[k];
  if (!i) { X.fillStyle = 'rgba(29,63,110,.25)'; X.beginPath(); X.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU); X.fill(); return; }
  if (!flip) { X.drawImage(i, x, y, w, h); return; }
  X.save(); X.translate(x + w, y); X.scale(-1, 1); X.drawImage(i, 0, 0, w, h); X.restore();
}

// ---------- Spielstand ----------
let save = freshSave();
try { save = sanitizeSave(JSON.parse(localStorage.getItem(STORE))); } catch { /* Privatmodus */ }
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch { /* gesperrt */ } };

// ---------- Ton (WebAudio, erst nach der ersten Berührung) ----------
let actx = null, noiseBuf = null;
function unlockAudio() {
  if (!musikFrei) { musikFrei = true; setTimeout(() => musikSync(), 0); }
  if (save.mute) return;
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  } catch { actx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.1, slide = 0, delay = 0) {
  if (save.mute || !actx) return;
  try {
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch { /* egal */ }
}
function noise(dur, freq, vol, q = 1, delay = 0, type = 'bandpass') {
  if (save.mute || !actx || !noiseBuf) return;
  try {
    const t = actx.currentTime + delay, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noiseBuf; s.loopStart = Math.random() * 0.5; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(actx.destination); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  } catch { /* egal */ }
}
const SFX = {
  knirsch: () => noise(0.09, 1400 + Math.random() * 1600, 0.05, 0.7),
  wachsen: (k) => tone(392 + k * 140, 0.1, 'triangle', 0.05, 1.25),
  kugelFertig: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, 0, i * 0.06)),
  landen: () => { tone(150, 0.2, 'sine', 0.2, 0.5); noise(0.2, 500, 0.1, 0.6, 0, 'lowpass'); },
  plopp: () => { tone(480, 0.1, 'sine', 0.13, 1.9); noise(0.06, 2500, 0.03, 1); },
  wusch: () => noise(0.2, 1100, 0.05, 0.8),
  ding: () => { tone(988, 0.2, 'triangle', 0.09); tone(1319, 0.24, 'triangle', 0.07, 0, 0.09); },
  jubel: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.2, 'triangle', 0.07, 0, i * 0.07)),
  geschenk: () => { noise(0.4, 3000, 0.06, 1); [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, 0, 0.1 + i * 0.07)); },
  star: (i) => tone(988 + i * 200, 0.2, 'triangle', 0.09, 0, i * 0.15),
  click: () => tone(560, 0.06, 'sine', 0.06),
  nein: () => tone(300, 0.16, 'triangle', 0.06, 0.7)
};
const SPEAKER_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const SPEAKER_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function paintMute() {
  document.querySelectorAll('[data-mute]').forEach((b) => {
    b.querySelector('.ico').innerHTML = save.mute ? SPEAKER_OFF : SPEAKER_ON;
    b.setAttribute('aria-pressed', String(!save.mute));
    b.setAttribute('aria-label', save.mute ? 'Ton an' : 'Ton aus');
  });
}
function toggleMute() { save.mute = !save.mute; persist(); if (!save.mute) { unlockAudio(); SFX.click(); } else stumm(); paintMute(); musikSync(); }

// ---------- Musik: drei Weihnachtslieder (Pixabay) nacheinander, Start zufällig; läuft überall außer in der Pause ----------
const LIEDER = ['musik-1.mp3', 'musik-2.mp3', 'musik-3.mp3'];
const musik = $('musik'); musik.volume = 0.26;
let liedNr = Math.floor(Math.random() * LIEDER.length), musikFrei = false;
function liedLaden() { musik.src = new URL(LIEDER[liedNr], import.meta.url).href; }
musik.addEventListener('ended', () => { liedNr = (liedNr + 1) % LIEDER.length; liedLaden(); musikSync(); });
musik.addEventListener('error', () => { liedNr = (liedNr + 1) % LIEDER.length; });
function musikSync() {
  const soll = musikFrei && !save.mute && !document.hidden && mode !== 'pause';
  if (!soll) { musik.pause(); return; }
  if (!musik.src) liedLaden();
  const p = musik.play(); if (p && p.catch) p.catch(() => {});
}

// ---------- Vorlesen ----------
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let deVoice = null;
function pickVoice() {
  if (!synth) return;
  const vs = synth.getVoices() || [];
  deVoice = vs.find((v) => /^de(-|_|$)/i.test(v.lang) && v.localService) || vs.find((v) => /^de(-|_|$)/i.test(v.lang)) || null;
}
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }
const VORLESEN = false;
function sag(text, cancel = true) {
  $('status').textContent = text;   // nur für Bildschirmleser; keine Ansagen, im Spiel läuft nur Musik
  if (!VORLESEN || !save.stimme || save.mute || !synth || !text) return;
  try { if (cancel) synth.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; if (deVoice) u.voice = deVoice; u.rate = 0.95; u.pitch = 1.12; synth.speak(u); } catch { /* ohne Stimme weiter */ }
}
function stumm() { try { synth && synth.cancel(); } catch { /* egal */ } }

// ---------- Zustand ----------
let mode = 'menu';          // menu | roll | deco | fertig | geschenk | pause | park | album
let pausiertAus = 'deco';
let auftrag = null;         // { frei, wunsch: { kunde, teile } }
let bau = {};
let kugelnFertig = 0;       // 0..3 gestapelte Kugeln
let roll = null;            // rollende Kugel { x, y, r, ziel, r0, rot, weg }
let kugelFlug = null;       // Kugel fliegt auf den Stapel
let fluege = [];            // fliegende Teile
let pops = {};              // Platz -> Zeit (Aufploppen)
let funken = [];            // Glitzer
let flocken = [];           // Schneefall
let griff = null;           // gezogenes Teil { id, x, y, vonPlatz, ... }
let reiter = 'gesicht';
let wunschDa = false;       // Wunsch zum ersten Mal erfüllt (Jubel nur einmal)
let tippZeit = 0, zeit = 0, letzteBewegung = 0;
let jubelZeit = -9;
let letzteSterne = 0, geschenkTeil = null, geschenkVon = 'fertig';

// ---------- Layout ----------
let W = 360, H = 640, dpr = 1, sabEl = null;
const L = {};
function safeBottom() {
  if (!sabEl) { sabEl = document.createElement('div'); sabEl.style.cssText = 'position:absolute;visibility:hidden;padding-bottom:env(safe-area-inset-bottom,0px)'; app.appendChild(sabEl); }
  return parseFloat(getComputedStyle(sabEl).paddingBottom) || 0;
}
const spur = document.createElement('canvas'), spx = spur.getContext('2d');
function resize() {
  W = app.clientWidth; H = app.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const top = 12 + 64 + 10 + (parseFloat(getComputedStyle($('hud')).paddingTop) - 12 || 0);
  const leisteH = $('leiste').getBoundingClientRect().height || 200;
  // Hintergrund: Bild füllt die Breite/Höhe, oben bündig
  const bs = Math.max(W / 1024, H / 1536);
  L.bg = { s: bs, x: (W - 1024 * bs) / 2, y: 0, w: 1024 * bs, h: 1536 * bs };
  L.horizont = L.bg.y + L.bg.h * 0.27;
  // Schneemann steht über der Werkzeugleiste und passt samt Hut und Handteilen ins Bild
  L.gy = H - leisteH - 14;
  L.top = top;
  L.s = Math.min((L.gy - L.top) / 860, W / 700);
  L.cx = W / 2;
  L.leisteH = leisteH;
  L.unten = H - 10 - safeBottom();
  // Fertig-Knopf rechts unter der Wunschblase
  $('btnFertig').style.top = (top + 4) + 'px';
  if (spur.width !== cv.width || spur.height !== cv.height) { spur.width = cv.width; spur.height = cv.height; }
}
// Kamera: beim Rollen herausgezoomt (die schon gebauten Schneemänner stehen daneben), beim Schmücken nah dran
let zoom = 1, zoomZiel = 1;
const SZ = () => L.s * zoom;
const bauchMitte = () => ({ x: L.cx, y: L.gy - KUGELN[0].r * SZ() });
// Schneemänner dieser Runde, die neben dem neuen stehen bleiben (neuester zuerst)
let reihe = [];
const REIHE_MAX = 4;
const reiheX = (i) => (i % 2 === 0 ? -1 : 1) * 540 * (1 + Math.floor(i / 2));

// Rechteck eines Teils am Schneemann (Bildschirm-Pixel)
function teilRect(id, platz, B, s, gy, mitArmen) {
  const t = TEILE[id], k = bildVon(id), { w, h } = groesse(k, s);
  let x, y, a;
  if (platz === 'hand_l' || platz === 'hand_r') {
    const seite = platz === 'hand_l' ? -1 : 1;
    if (mitArmen) { const P = PLAETZE[platz]; x = B.x + (P.x + (t.dx || 0)) * s; y = B.y + (P.y + (t.dy || 0)) * s; a = t.a || 'c'; }
    else { x = B.x + seite * 222 * s; y = gy + 4 * s; a = 'b'; }
  } else if (t.loch) {   // Öffnung des Teils sitzt genau auf Kopf, Hals oder Taille
    x = B.x + (t.dx || 0) * s; y = B.y + t.halt * s - t.loch[1] * h; a = 't';
  } else {
    const P = PLAETZE[platz]; a = t.a || P.a;
    x = B.x + (P.x + (t.dx || 0)) * s; y = B.y + (P.y + (t.dy || 0)) * s;
  }
  const ry = a === 'b' ? y - h : a === 't' ? y : y - h / 2;
  return { x: x - w / 2, y: ry, w, h, k };
}
function armRects(B, s) {
  const l = groesse('astarm_links', s), r = groesse('astarm_rechts', s), y = B.y + PLAETZE.arme.y * s;
  return [{ k: 'astarm_links', x: B.x - 80 * s - l.w, y: y - l.h / 2, w: l.w, h: l.h }, { k: 'astarm_rechts', x: B.x + 80 * s, y: y - r.h / 2, w: r.w, h: r.h }];
}
function kugelRect(i, B, s) {
  const K = KUGELN[i], { w, h } = groesse(K.id, s);   // Sprites haben schon das richtige Größenverhältnis
  return { x: B.x - w / 2, y: B.y + K.y * s - h / 2, w, h };
}

// Ganzer Schneemann; liefert die Rechtecke der Teile (für Antippen/Ziehen)
function zeichneSchneemann(X, B, s, gy, b, n = 3, opt = {}) {
  const rects = [];
  const mitArmen = !!b.arme;
  const bis = opt.bis ?? EBENEN.length;
  for (let li = 0; li < bis; li++) {
    const ebene = EBENEN[li];
    if (opt.nur && !opt.nur.includes(ebene)) continue;
    if (ebene.startsWith('kugel')) {
      const i = Number(ebene[5]); if (i >= n) continue;
      const r = kugelRect(i, B, s), p = opt.pops ? popFaktor('kugel' + i) : 1;
      X.save(); X.translate(r.x + r.w / 2, r.y + r.h); X.scale(p, 2 - p); X.translate(-(r.x + r.w / 2), -(r.y + r.h));
      zeichne(X, KUGELN[i].id, r.x, r.y, r.w, r.h); X.restore();
      continue;
    }
    const id = b[ebene]; if (!id || !TEILE[id]) continue;
    if (n < 3 && ebene !== 'umhang') continue;
    const p = opt.pops ? popFaktor(ebene) : 1;
    if (ebene === 'arme') {
      const [l, r] = armRects(B, s);
      for (const q of [l, r]) { X.save(); popTransform(X, q, p); zeichne(X, q.k, q.x, q.y, q.w, q.h); X.restore(); }
      rects.push({ platz: 'arme', id, x: l.x, y: Math.min(l.y, r.y), w: r.x + r.w - l.x, h: Math.max(l.h, r.h), teile: [l, r] });
      continue;
    }
    const q = teilRect(id, ebene, B, s, gy, mitArmen);
    X.save(); popTransform(X, q, p); zeichne(X, q.k, q.x, q.y, q.w, q.h); X.restore();
    // In der Öffnung (Hutinneres, Schalschlaufe, Ausschnitt) scheint der Schneemann durch: Teil sitzt am Körper
    const lo = TEILE[id].loch;
    if (lo && IMG[q.k]) {
      // oben inklusive hinterem Rand (liegt hinter Kopf/Hals), unten bleibt der vordere Rand sichtbar
      const ex = q.x + lo[0] * q.w, ey = q.y + lo[1] * q.h, rx = lo[2] * q.w * 0.96, ry = lo[3] * q.h;
      X.save(); X.beginPath();
      X.ellipse(ex, ey, rx, ry * (lo[4] || 1.8), 0, Math.PI, TAU);
      X.ellipse(ex, ey, rx, ry * 1.0, 0, 0, Math.PI);
      X.closePath(); X.clip();
      if (ebene === 'hut') {
        // Hut geschlossen zeichnen: Öffnung in der Farbe des Bündchens füllen, unten eine Kante -> sitzt auf dem Kopf
        X.fillStyle = TEILE[id].deckel || '#c8d6e8';
        X.fillRect(ex - rx * 1.1, ey - ry * 3, rx * 2.2, ry * 4.2);
        const sg = X.createLinearGradient(0, ey - ry * 1.8, 0, ey + ry);
        sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.22)');
        X.fillStyle = sg; X.fillRect(ex - rx * 1.1, ey - ry * 3, rx * 2.2, ry * 4.2);
        X.restore(); X.save();
        X.strokeStyle = '#1b2440'; X.lineWidth = Math.max(1.5, 5 * s); X.lineCap = 'round';
        X.beginPath(); X.ellipse(ex, ey, rx, ry * 1.0, 0, 0.12, Math.PI - 0.12); X.stroke();
      } else zeichneSchneemann(X, B, s, gy, b, n, { bis: li });
      X.restore();
    }
    rects.push({ platz: ebene, id, ...q });
  }
  return rects;
}
function popTransform(X, q, p) { if (p === 1) return; const cx = q.x + q.w / 2, cy = q.y + q.h / 2; X.translate(cx, cy); X.scale(p, p); X.translate(-cx, -cy); }
function popFaktor(k) { const t0 = pops[k]; if (t0 == null) return 1; const t = zeit - t0; if (t > 0.5) return 1; return 1 + 0.22 * Math.sin(t / 0.5 * Math.PI) * (1 - t / 0.5 * 0.5); }

// ---------- Auftrag ----------
function neuerAuftrag(frei = false) {
  stumm();
  // fertigen Schneemann zur Seite schieben, Kamera zieht zurück
  if (mode === 'fertig' && teileAm(bau).length + kugelnFertig > 0) {
    reihe.unshift({ b: { ...bau }, x: 0 });
    if (reihe.length > REIHE_MAX) reihe.length = REIHE_MAX;
  }
  if (mode === 'menu') reihe = [];
  zoomZiel = frei ? 1 : (reihe.length ? 0.52 : 1);
  if (SCHNELL) zoom = zoomZiel;
  auftrag = frei ? { frei: true, wunsch: null } : { frei: false, wunsch: wunschFuer(save) };
  bau = {}; fluege = []; funken = []; griff = null; wunschDa = false; pops = {};
  spx.clearRect(0, 0, spur.width, spur.height);
  zeigeWunsch();
  if (frei) { kugelnFertig = 3; roll = null; startDeco(); sag('Frei bauen! Schmücke deinen Schneemann, wie du magst.'); return; }
  kugelnFertig = 0; kugelFlug = null;
  setMode('roll');
  const k = KUNDEN[auftrag.wunsch.kunde];
  sag(`${k.name}: ${wunschText(auftrag.wunsch)}`);
  neueKugel(true);
}
function zeigeWunsch() {
  const el = $('wunsch'), liste = $('wListe');
  el.classList.toggle('frei', !!auftrag.frei);
  if (auftrag.frei) {
    $('wTier').src = imgUrl('schneeflocke_glitzer'); $('wTier').alt = '';
    liste.textContent = 'Frei bauen – alles ist erlaubt!';
    el.setAttribute('aria-label', 'Frei bauen.');
    return;
  }
  const w = auftrag.wunsch, k = KUNDEN[w.kunde];
  $('wTier').src = imgUrl(w.kunde); $('wTier').alt = k.name;
  liste.innerHTML = w.teile.map((id) => `<span class="w" data-id="${id}"><img src="${imgUrl(bildVon(id))}" alt="${TEILE[id].name}"></span>`).join('');
  el.setAttribute('aria-label', `${k.name} wünscht sich: ${w.teile.map((id) => TEILE[id].name).join(', ')}.`);
  wunschHaken();
}
function wunschHaken() {
  if (!auftrag || auftrag.frei) return;
  document.querySelectorAll('#wListe .w').forEach((e) => e.classList.toggle('ok', traegt(bau, e.dataset.id)));
}
function wunschVorlesen() {
  if (!auftrag) return;
  if (auftrag.frei) { sag('Frei bauen! Schmücke deinen Schneemann, wie du magst.'); return; }
  sag(`${KUNDEN[auftrag.wunsch.kunde].name}: ${wunschText(auftrag.wunsch)}`);
}

// ---------- Rollen ----------
const ROLL_TEXT = ['Roll eine große Kugel!', 'Jetzt eine mittlere Kugel!', 'Und noch den Kopf!'];
function neueKugel(erste = false) {
  const i = kugelnFertig, ziel = KUGELN[i].r * L.s * zoomZiel;
  const seite = i % 2 === 0 ? -1 : 1;
  const r0 = ziel * 0.3;
  roll = { x: L.cx + seite * W * 0.22, y: clamp(L.gy + 40, L.horizont + r0 + 30, L.unten - 70 - r0), r: r0, r0, ziel, rot: 0, weg: 0, still: 0 };
  // Strecke, die der Finger ungefähr wischen muss
  roll.strecke = W * [1.5, 1.15, 0.85][i];
  letzteBewegung = zeit;
  $('rollText').textContent = ROLL_TEXT[i] + (i === 0 ? ' Wisch über den Schnee!' : '');
  $('rollKugeln').innerHTML = [0, 1, 2].map((k) => `<i class="${k < i ? 'ok' : k === i ? 'jetzt' : ''}" style="width:${[22, 17, 13][k]}px;height:${[22, 17, 13][k]}px"></i>`).join('');
  if (!erste) sag(ROLL_TEXT[i]); else sag(ROLL_TEXT[i], false);
}
let rollZiel = null, knirschT = 0;
function updateRoll(dt) {
  if (kugelFlug) {
    kugelFlug.t += dt / kugelFlug.dur;
    if (kugelFlug.t >= 1) {
      const i = kugelFlug.i; kugelFlug = null;
      kugelnFertig = i + 1; pops['kugel' + i] = zeit; SFX.landen();
      for (let n = 0; n < 14; n++) funke(L.cx + (Math.random() - 0.5) * KUGELN[i].r * SZ() * 2, bauchMitte().y + KUGELN[i].y * SZ() + KUGELN[i].r * SZ() * 0.8, '#ffffff');
      if (kugelnFertig >= 3) { setTimeout(() => { if (mode === 'roll') startDeco(true); }, SCHNELL ? 0 : 650); }
      else neueKugel();
    }
    return;
  }
  if (!roll) return;
  const R = roll;
  if (rollZiel) {
    const dx = rollZiel.x - R.x, dy = rollZiel.y - R.y, d = Math.hypot(dx, dy);
    const max = Math.min(d, (520 + R.r * 2) * dt * (W / 360));
    if (d > 1) {
      const mx = dx / d * max, my = dy / d * max;
      R.x += mx; R.y += my;
      R.x = clamp(R.x, R.r + 4, W - R.r - 4);
      R.y = clamp(R.y, L.horizont + R.r * 0.6, L.unten - R.r);
      R.rot += mx / Math.max(8, R.r);
      R.weg += max;
      R.r = Math.min(R.ziel, R.r0 + (R.ziel - R.r0) * (R.weg / R.strecke));
      // Spur im Schnee
      spx.save(); spx.scale(dpr, dpr);
      spx.fillStyle = 'rgba(150,180,215,0.16)';
      spx.beginPath(); spx.ellipse(R.x, R.y + R.r * 0.72, R.r * 0.62, R.r * 0.2, 0, 0, TAU); spx.fill();
      spx.restore();
      if (max > 1.5) {
        letzteBewegung = zeit;
        knirschT -= dt; if (knirschT <= 0) { SFX.knirsch(); knirschT = 0.085; }
        if (Math.random() < 0.35) funke(R.x - mx * 3 + (Math.random() - 0.5) * R.r, R.y + R.r * 0.8, '#ffffff', 0.6);
        const stufe = Math.floor((R.r - R.r0) / (R.ziel - R.r0) * 5);
        if (stufe > (R.stufe || 0)) { R.stufe = stufe; SFX.wachsen(stufe); }
      }
    }
  }
  if (R.r >= R.ziel - 0.01) kugelLosschicken();
}
function kugelLosschicken() {
  const i = kugelnFertig, B = bauchMitte();
  kugelFlug = { i, t: 0, dur: SCHNELL ? 0.01 : 0.75, x0: roll.x, y0: roll.y, x1: L.cx, y1: B.y + KUGELN[i].y * SZ(), r: roll.ziel, rot: roll.rot };
  roll = null; rollZiel = null;
  SFX.kugelFertig();
  sag(['Super! Ab auf den Platz!', 'Toll! Hopp, nach oben!', 'Geschafft!'][i]);
}
function zeichneRollKugel(X, x, y, r, rot, i) {
  const K = KUGELN[i], g = groesse(K.id, r / K.r);
  X.save();
  X.fillStyle = 'rgba(80,110,150,0.18)'; X.beginPath(); X.ellipse(x, y + r * 0.92, r * 0.85, r * 0.2, 0, 0, TAU); X.fill();
  zeichne(X, K.id, x - g.w / 2, y - g.h / 2, g.w, g.h);
  // Schneeklümpchen drehen sich mit (zeigt das Rollen)
  X.beginPath(); X.arc(x, y, r * 0.94, 0, TAU); X.clip();
  X.fillStyle = 'rgba(140,170,210,0.35)';
  for (let n = 0; n < 7; n++) {
    const a = rot + n * 0.9, rr = r * (0.25 + (n % 3) * 0.22);
    X.beginPath(); X.ellipse(x + Math.cos(a) * rr, y + Math.sin(a) * rr, r * 0.07, r * 0.045, a, 0, TAU); X.fill();
  }
  X.restore();
}

// ---------- Schmücken ----------
function startDeco(nachRollen = false) {
  setMode('deco');
  zoomZiel = 1; if (SCHNELL) zoom = 1;
  baueReiter(); baueTeile();
  requestAnimationFrame(() => resize());
  if (nachRollen) {
    SFX.jubel();
    sag('Hurra, der Schneemann steht! Jetzt schmücken!');
    if (!auftrag.frei) setTimeout(() => { if (mode === 'deco') wunschVorlesen(); }, SCHNELL ? 0 : 2300);
  }
  pruefeFertig();
}
function baueReiter() {
  const r = $('reiter'); r.innerHTML = '';
  for (const R of REITER) {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(R.id === reiter));
    b.innerHTML = `<img src="${imgUrl(R.icon)}" alt=""><span>${R.name}</span>`;
    b.setAttribute('aria-label', R.name);
    b.addEventListener('click', () => { SFX.click(); reiter = R.id; baueReiter(); baueTeile(); });
    r.appendChild(b);
  }
}
function baueTeile() {
  const g = $('teile'); g.innerHTML = '';
  for (const id of TEIL_IDS.filter((k) => TEILE[k].reiter === reiter)) {
    const t = TEILE[id], b = document.createElement('button'), hat = save.teile.includes(id);
    b.type = 'button'; b.dataset.id = id;
    b.className = (hat ? '' : 'zu') + (traegt(bau, id) ? ' an' : '') + (save.neu === id ? ' neu' : '');
    b.innerHTML = `<img src="${imgUrl(bildVon(id))}" alt="" draggable="false">`;
    b.setAttribute('aria-label', hat ? t.name + (traegt(bau, id) ? ' (am Schneemann)' : '') : 'Noch im Geschenk');
    b.addEventListener('pointerdown', (e) => griffStart(e, id, b));
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tippeTeil(id, b); } });
    g.appendChild(b);
  }
}
function markiereLeiste() {
  document.querySelectorAll('#teile button').forEach((b) => {
    b.classList.toggle('an', traegt(bau, b.dataset.id));
    b.classList.toggle('neu', save.neu === b.dataset.id);
  });
}
function knopfMitte(id) {
  const b = document.querySelector(`#teile button[data-id="${id}"]`), ar = app.getBoundingClientRect();
  if (b) { const r = b.getBoundingClientRect(); return { x: r.left - ar.left + r.width / 2, y: r.top - ar.top + r.height / 2, g: r.width * 0.8 }; }
  return { x: W / 2, y: H + 40, g: 40 };
}
// Teil anlegen, mit Flug vom Knopf (von) zum Platz
function setzeTeil(id, von, seite = 0) {
  const vorher = wunschErfuellt(bau, auftrag && auftrag.wunsch);
  const erg = anlegen(bau, id, seite); if (!erg) return;
  const ziel = zielRect(erg.platz, id);
  if (erg.weg) wegfliegen(erg.weg, erg.platz);
  if (von) {
    fluege.push({ id, x0: von.x, y0: von.y, g0: von.g, x1: ziel.x + ziel.w / 2, y1: ziel.y + ziel.h / 2, w: ziel.w, h: ziel.h, t: 0, dur: SCHNELL ? 0.01 : 0.32, platz: erg.platz });
    versteckt[erg.platz] = true;
  } else angekommen(erg.platz, id);
  SFX.wusch();
  markiereLeiste(); wunschHaken();
  if (save.neu === id && auftrag && auftrag.frei) { save.neu = null; persist(); }
  const jetzt = wunschErfuellt(bau, auftrag && auftrag.wunsch);
  if (!vorher && jetzt && !wunschDa) { wunschDa = true; setTimeout(() => { SFX.jubel(); jubelZeit = zeit; sag(`Juhu! Genau so wünscht sich ${KUNDEN[auftrag.wunsch.kunde].name} den Schneemann! Tipp auf Fertig.`); }, SCHNELL ? 0 : 380); }
  else sag(TEILE[id].name);
  pruefeFertig();
}
const versteckt = {};   // Plätze, deren Teil gerade noch fliegt
function angekommen(platz, id) {
  delete versteckt[platz];
  pops[platz] = zeit; SFX.plopp();
  const q = zielRect(platz, id);
  for (let n = 0; n < 10; n++) funke(q.x + Math.random() * q.w, q.y + Math.random() * q.h, ['#FFD21C', '#ffffff', '#9fd0ff'][n % 3]);
}
function zielRect(platz, id) {
  const B = bauchMitte();
  if (platz === 'arme') { const [l, r] = armRects(B, L.s); return { x: l.x, y: l.y, w: r.x + r.w - l.x, h: l.h }; }
  return teilRect(id, platz, B, L.s, L.gy, !!bau.arme);
}
function wegfliegen(id, platz) {
  const q = zielRect(platz, id), k = knopfMitte(id);
  fluege.push({ id, x0: q.x + q.w / 2, y0: q.y + q.h / 2, g0: Math.max(q.w, q.h), x1: k.x, y1: k.y, w: k.g, h: k.g, t: 0, dur: SCHNELL ? 0.01 : 0.35, zurueck: true });
}
function pruefeFertig() {
  const b = $('btnFertig');
  const zeigen = mode === 'deco' && auftrag && (auftrag.frei ? teileAm(bau).length > 0 : wunschErfuellt(bau, auftrag.wunsch));
  b.hidden = !zeigen;
  $('fertigLbl').textContent = 'Fertig';
}
function tippeTeil(id, knopf) {
  unlockAudio();
  if (!save.teile.includes(id)) { SFX.nein(); toast('Das gibt es bald in einem Geschenk!'); sag('Das gibt es bald in einem Geschenk!'); return; }
  if (traegt(bau, id)) {   // noch einmal tippen = abnehmen
    const platz = Object.keys(bau).find((p) => bau[p] === id);
    wegfliegen(id, platz); abnehmen(bau, platz); SFX.wusch(); markiereLeiste(); wunschHaken(); pruefeFertig();
    return;
  }
  const r = knopf.getBoundingClientRect(), ar = app.getBoundingClientRect();
  setzeTeil(id, { x: r.left - ar.left + r.width / 2, y: r.top - ar.top + r.height / 2, g: r.width * 0.8 });
}

// ---------- Ziehen ----------
function punkt(e) { const ar = app.getBoundingClientRect(); return { x: e.clientX - ar.left, y: e.clientY - ar.top }; }
function griffStart(e, id, knopf) {
  if (mode !== 'deco' || griff) return;
  e.preventDefault();
  const p = punkt(e);
  griff = { id, knopf, x: p.x, y: p.y, x0: p.x, y0: p.y, zieht: false, pid: e.pointerId, vonPlatz: null };
}
function imSchneemann(p) {
  const B = bauchMitte(), s = L.s;
  return p.x > B.x - 330 * s && p.x < B.x + 330 * s && p.y > B.y - 640 * s && p.y < L.gy + 30 * s;
}
function griffBewegt(e) {
  if (mode === 'roll') { if (e.buttons || e.pointerType === 'touch') rollZiel = punkt(e); return; }
  if (!griff || e.pointerId !== griff.pid) return;
  const p = punkt(e); griff.x = p.x; griff.y = p.y;
  if (!griff.zieht && Math.hypot(p.x - griff.x0, p.y - griff.y0) > 10) {
    griff.zieht = true;
    if (!save.teile.includes(griff.id)) { const id = griff.id; griff = null; tippeTeil(id, null); return; }
    SFX.click();
  }
}
function griffEnde(e) {
  if (mode === 'roll') { rollZiel = null; return; }
  if (!griff || e.pointerId !== griff.pid) return;
  const g = griff; griff = null;
  const p = { x: g.x, y: g.y };
  if (!g.zieht) {   // nur angetippt
    if (g.vonPlatz) { wackel(g.vonPlatz, g.id); return; }
    tippeTeil(g.id, g.knopf); return;
  }
  if (!save.teile.includes(g.id)) return;
  if (imSchneemann(p)) {
    const seite = Math.sign(p.x - L.cx) || 1;
    setzeTeil(g.id, { x: p.x, y: p.y, g: gezogenGroesse(g.id) }, TEILE[g.id].platz === 'hand' ? seite : 0);
  } else {
    // daneben: zurück in die Leiste
    const k = knopfMitte(g.id), gz = gezogenGroesse(g.id);
    fluege.push({ id: g.id, x0: p.x, y0: p.y, g0: gz, x1: k.x, y1: k.y, w: k.g, h: k.g, t: 0, dur: SCHNELL ? 0.01 : 0.3, zurueck: true });
    SFX.wusch();
    if (g.vonPlatz) { markiereLeiste(); wunschHaken(); pruefeFertig(); }
  }
}
function gezogenGroesse(id) { const d = groesse(bildVon(id), L.s * 1.15); return Math.max(d.w, d.h); }
function wackel(platz, id) { pops[platz] = zeit; sag(TEILE[id].name); SFX.plopp(); }
// Auf dem Schneemann: Teil anfassen und wegziehen (abnehmen) oder antippen (Name hören)
let rects = [];
cv.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (mode === 'roll') { e.preventDefault(); rollZiel = punkt(e); cv.setPointerCapture?.(e.pointerId); return; }
  if (mode !== 'deco' || griff) return;
  const p = punkt(e);
  for (let i = rects.length - 1; i >= 0; i--) {
    const q = rects[i];
    if (p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h) {
      e.preventDefault();
      griff = { id: q.id, knopf: null, x: p.x, y: p.y, x0: p.x, y0: p.y, zieht: false, pid: e.pointerId, vonPlatz: q.platz };
      return;
    }
  }
});
window.addEventListener('pointermove', (e) => {
  griffBewegt(e);
  // Teil vom Schneemann erst beim Ziehen wirklich abnehmen
  if (griff && griff.zieht && griff.vonPlatz && bau[griff.vonPlatz] === griff.id) {
    abnehmen(bau, griff.vonPlatz); SFX.wusch(); markiereLeiste(); wunschHaken(); pruefeFertig();
  }
}, { passive: true });
window.addEventListener('pointerup', griffEnde);
window.addEventListener('pointercancel', (e) => { if (mode === 'roll') rollZiel = null; if (griff && e.pointerId === griff.pid) { griff.zieht = true; griffEnde(e); } });

// ---------- Fertig, Sterne, Geschenk ----------
const TITEL = ['Super!', 'Wunderschön!', 'Toll gemacht!', 'Prima!', 'So ein schöner Schneemann!'];
function fertig() {
  if (mode !== 'deco') return;
  unlockAudio(); SFX.jubel();
  $('kontoBox').hidden = true;
  if (auftrag.frei) {
    parkAufnehmen(save, bau, null); persist();
    $('fertigTitel').textContent = 'Fertig!';
    $('fertigTier').hidden = true;
    $('fertigText').textContent = 'Dein Schneemann steht jetzt im Park.';
    $('fertigSterne').innerHTML = '';
    $('geschenkBtn').hidden = true; $('fertigWeiter').hidden = false;
    sag('Fertig! Dein Schneemann steht jetzt im Park.');
  } else {
    const w = auftrag.wunsch, k = KUNDEN[w.kunde];
    letzteSterne = auftragFertig(save, bau, w); persist();
    $('fertigTitel').textContent = TITEL[save.auftraege % TITEL.length];
    $('fertigTier').hidden = false; $('fertigTier').src = imgUrl(w.kunde); $('fertigTier').alt = k.name;
    $('fertigText').textContent = `${k.name} freut sich riesig!`;
    const ziele = [['Wunsch', true], ['Gesicht', gesichtFertig(bau)], [STERN_TEILE + ' Teile', teileAm(bau).length >= STERN_TEILE]];
    $('fertigSterne').innerHTML = ziele.map(([n, on]) => `<div><img class="${on ? 'on' : ''}" src="${imgUrl(on ? 'stern_gold' : 'stern_grau')}" alt=""><span>${n}</span></div>`).join('');
    $('fertigSterne').setAttribute('aria-label', `${letzteSterne} von 3 Sternen`);
    for (let i = 0; i < letzteSterne; i++) SFX.star(i);
    const gibt = offeneGeschenke(save).length > 0;
    $('geschenkBtn').hidden = !gibt; $('fertigWeiter').hidden = gibt;
    if (!gibt) $('fertigText').textContent = `${k.name} freut sich riesig! Du hast schon alle Teile gesammelt.`;
    let tipp = '';
    if (letzteSterne < 3) tipp = !gesichtFertig(bau) ? ' Tipp: Mit Augen, Nase und Mund gibt es noch einen Stern.' : ` Tipp: Mit ${STERN_TEILE} Teilen gibt es noch einen Stern.`;
    sag(`${k.name} freut sich riesig! ${letzteSterne} ${letzteSterne === 1 ? 'Stern' : 'Sterne'}.${tipp}${gibt ? ' Tipp auf das Geschenk!' : ''}`);
  }
  for (let n = 0; n < 40; n++) funke(Math.random() * W, Math.random() * H * 0.6, ['#FFD21C', '#ffffff', '#9fd0ff', '#ff8fb1'][n % 4], 1.4);
  setMode('fertig');
  kontoHinweis('kontoBox');
}
function oeffneGeschenk(von) {
  unlockAudio();
  const id = geschenkAuspacken(save);
  if (von === 'tag') save.tag = heute();
  persist();
  if (!id) { setMode(von === 'tag' ? 'menu' : 'fertig'); return; }
  geschenkTeil = id; geschenkVon = von;
  const bild = $('gBild');
  bild.classList.remove('auf'); bild.src = imgUrl('geschenk_geoeffnet'); bild.alt = 'Offenes Geschenk';
  $('gName').textContent = '';
  $('gNeu').hidden = true;
  setMode('geschenk');
  SFX.geschenk();
  setTimeout(() => {
    bild.src = imgUrl(bildVon(id)); bild.alt = TEILE[id].name; void bild.offsetWidth; bild.classList.add('auf');
    $('gName').textContent = TEILE[id].name; $('gNeu').hidden = false;
    SFX.jubel(); sag(`Neu: ${TEILE[id].name}!`);
  }, SCHNELL ? 0 : 650);
}
function geschenkFertig() {
  SFX.click();
  if (geschenkVon === 'tag') { openMenu(); return; }
  $('geschenkBtn').hidden = true; $('fertigWeiter').hidden = false;
  setMode('fertig');
}

// ---------- Foto ----------
async function foto() {
  unlockAudio(); SFX.click();
  const c = document.createElement('canvas'); c.width = 720; c.height = 1000;
  const X = c.getContext('2d');
  const bg = IMG.dorfplatz;
  if (bg) { const s = Math.max(720 / bg.naturalWidth, 1000 / bg.naturalHeight); X.drawImage(bg, (720 - bg.naturalWidth * s) / 2, 0, bg.naturalWidth * s, bg.naturalHeight * s); }
  else { X.fillStyle = '#e8f1fb'; X.fillRect(0, 0, 720, 1000); }
  const s = 0.95, gy = 900, B = { x: 360, y: gy - KUGELN[0].r * s };
  X.fillStyle = 'rgba(80,110,150,0.2)'; X.beginPath(); X.ellipse(360, gy - 6, 190, 30, 0, 0, TAU); X.fill();
  zeichneSchneemann(X, B, s, gy, bau, 3);
  X.fillStyle = 'rgba(255,255,255,.9)'; rundRect(X, 150, 935, 420, 50, 25); X.fill();
  X.fillStyle = '#1d3f6e'; X.font = '600 26px Fredoka, Barlow, sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle';
  X.fillText('Schneemann-Werkstatt · playsaal.com', 360, 961);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) return;
  const file = new File([blob], 'mein-schneemann.jpg', { type: 'image/jpeg' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Mein Schneemann', text: 'Mein Schneemann aus der Schneemann-Werkstatt auf playsaal.com' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mein-schneemann.jpg';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Foto gespeichert!');
}
function rundRect(X, x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }

// ---------- Glitzer und Schnee ----------
function funke(x, y, farbe, kraft = 1) {
  if (funken.length > 160) funken.shift();
  const a = Math.random() * TAU, v = (40 + Math.random() * 120) * kraft;
  funken.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * kraft, t: 0, dur: 0.6 + Math.random() * 0.5, farbe, g: 2 + Math.random() * 3 });
}
function flockenInit() {
  flocken = [];
  for (let i = 0; i < 46; i++) flocken.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, v: 0.03 + Math.random() * 0.05, p: Math.random() * TAU });
}

// ---------- Zeichnen ----------
function zeichneHintergrund(X) {
  const bg = IMG.dorfplatz;
  if (bg) X.drawImage(bg, L.bg.x, L.bg.y, L.bg.w, L.bg.h);
  else { const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9fc3e6'); g.addColorStop(0.3, '#e9f2fb'); g.addColorStop(1, '#ffffff'); X.fillStyle = g; X.fillRect(0, 0, W, H); }
  if (L.bg.y + L.bg.h < H) { X.fillStyle = '#f3f7fc'; X.fillRect(0, L.bg.y + L.bg.h - 1, W, H); }
}
function zeichneFlocken(X, dt) {
  X.fillStyle = 'rgba(255,255,255,0.85)';
  for (const f of flocken) {
    f.y += f.v * dt; f.p += dt; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
    X.beginPath(); X.arc(f.x * W + Math.sin(f.p) * 8, f.y * H, f.r, 0, TAU); X.fill();
  }
}
function zeichneFunken(X, dt) {
  for (let i = funken.length - 1; i >= 0; i--) {
    const f = funken[i]; f.t += dt; if (f.t > f.dur) { funken.splice(i, 1); continue; }
    f.vy += 220 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    X.globalAlpha = 1 - f.t / f.dur; X.fillStyle = f.farbe;
    X.beginPath(); X.arc(f.x, f.y, f.g, 0, TAU); X.fill();
  }
  X.globalAlpha = 1;
}
function zeichneFluege(X, dt) {
  for (let i = fluege.length - 1; i >= 0; i--) {
    const f = fluege[i]; f.t += dt / f.dur;
    const k = ease(f.t), x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 50;
    const kb = bildVon(f.id), d = groesse(kb, 1), g0 = f.g0 / Math.max(d.w, d.h);
    const s1 = f.zurueck ? Math.max(f.w, f.h) / Math.max(d.w, d.h) : f.w / d.w, s = lerp(g0, s1, k);
    zeichne(X, kb, x - d.w * s / 2, y - d.h * s / 2, d.w * s, d.h * s);
    if (f.t >= 1) { fluege.splice(i, 1); if (!f.zurueck && f.platz) angekommen(f.platz, f.id); }
  }
}
function zeichneGriff(X) {
  if (!griff || !griff.zieht || !save.teile.includes(griff.id)) return;
  const k = bildVon(griff.id), d = groesse(k, L.s * 1.15);
  const ok = imSchneemann(griff);
  X.save(); X.globalAlpha = ok ? 1 : 0.85;
  X.shadowColor = 'rgba(29,63,110,.35)'; X.shadowBlur = 12; X.shadowOffsetY = 6;
  zeichne(X, k, griff.x - d.w / 2, griff.y - d.h / 2 - 20, d.w, d.h);
  X.restore();
}
function zeichneHand(X) {
  // Finger-Hinweis beim Rollen, wenn eine Weile nichts passiert
  if (mode !== 'roll' || !roll || zeit - letzteBewegung < 2.2) return;
  const t = (zeit - letzteBewegung) % 1.6 / 1.6, x = roll.x + Math.sin(t * TAU) * 60, y = roll.y - roll.r - 10 + Math.cos(t * TAU) * 8;
  X.save(); X.globalAlpha = 0.9;
  X.fillStyle = '#fff'; X.strokeStyle = '#1d3f6e'; X.lineWidth = 3;
  X.beginPath(); X.arc(x, y, 16, 0, TAU); X.fill(); X.stroke();
  X.fillStyle = '#FF9200'; X.beginPath(); X.arc(x, y, 7, 0, TAU); X.fill();
  X.restore();
}
function zeichnePark(X) {
  const park = save.park.slice().reverse();
  const reihen = [{ d: 1, n: 3 }, { d: 0.66, n: 4 }, { d: 0.36, n: 5 }, { d: 0.1, n: 6 }];
  let idx = 0; const plaetze = [];
  for (const r of reihen) {
    const k = Math.min(r.n, park.length - idx);
    for (let j = 0; j < k; j++, idx++) {
      const y = lerp(L.horizont + 34, H - 40 - safeBottom(), r.d) + ((idx * 53) % 9 - 4) * r.d;
      const s = lerp(0.09, 0.24, r.d) * Math.min(1.4, W / 360);
      const x = W / 2 + (j - (k - 1) / 2) * W / r.n + ((idx * 37) % 11 - 5);
      plaetze.push({ x, y, s, p: park[idx], d: r.d });
    }
  }
  plaetze.sort((a, b) => a.y - b.y);
  for (const q of plaetze) {
    X.fillStyle = 'rgba(80,110,150,0.18)'; X.beginPath(); X.ellipse(q.x, q.y - 3, 150 * q.s, 26 * q.s, 0, 0, TAU); X.fill();
    if (q.p.k && q.d === 1) { const g = groesse(q.p.k, q.s * 0.55); zeichne(X, q.p.k, q.x + 210 * q.s - g.w / 2, q.y - g.h, g.w, g.h); }
    zeichneSchneemann(X, { x: q.x, y: q.y - KUGELN[0].r * q.s }, q.s, q.y, q.p.b, 3);
  }
  if (!park.length) {
    X.fillStyle = 'rgba(255,255,255,.92)'; rundRect(X, W / 2 - 150, H * 0.55 - 30, 300, 60, 20); X.fill();
    X.fillStyle = '#1d3f6e'; X.font = '600 18px Fredoka, Barlow, sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle';
    X.fillText('Noch leer – bau deinen ersten!', W / 2, H * 0.55);
  }
}
function render(dt) {
  const X = ctx;
  X.setTransform(dpr, 0, 0, dpr, 0, 0);
  X.clearRect(0, 0, W, H);
  zeichneHintergrund(X);
  if (mode === 'park') { zeichnePark(X); zeichneFlocken(X, dt); return; }
  if (mode === 'menu' || mode === 'album') { zeichneFlocken(X, dt); return; }
  // Spur der rollenden Kugeln
  X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(spur, 0, 0); X.setTransform(dpr, 0, 0, dpr, 0, 0);
  const B = bauchMitte(), s = SZ();
  // die schon gebauten Schneemänner daneben
  for (let i = reihe.length - 1; i >= 0; i--) {
    const r = reihe[i]; r.x = lerp(r.x, reiheX(i), Math.min(1, dt * 4));
    const x = L.cx + r.x * s;
    if (x < -300 * s || x > W + 300 * s) continue;
    X.fillStyle = 'rgba(80,110,150,0.2)'; X.beginPath(); X.ellipse(x, L.gy - 4 * s, 175 * s, 30 * s, 0, 0, TAU); X.fill();
    zeichneSchneemann(X, { x, y: B.y }, s, L.gy, r.b, 3);
  }
  // Schatten unter dem Schneemann
  if (kugelnFertig > 0) { X.fillStyle = 'rgba(80,110,150,0.2)'; X.beginPath(); X.ellipse(B.x, L.gy - 4 * s, 175 * s, 30 * s, 0, 0, TAU); X.fill(); }
  // Fliegende Teile auf ihrem Platz noch nicht zeichnen
  const sichtbar = {}; for (const [p, id] of Object.entries(bau)) if (!versteckt[p]) sichtbar[p] = id;
  // kleiner Hüpfer, wenn der Wunsch erfüllt ist
  const hupf = zeit - jubelZeit < 0.9 ? Math.abs(Math.sin((zeit - jubelZeit) / 0.9 * Math.PI * 2)) * 14 : 0;
  rects = zeichneSchneemann(X, { x: B.x, y: B.y - hupf }, s, L.gy - hupf, sichtbar, kugelnFertig, { pops: true });
  if (mode === 'roll') {
    if (roll) zeichneRollKugel(X, roll.x, roll.y, roll.r, roll.rot, kugelnFertig);
    if (kugelFlug) {
      const f = kugelFlug, k = ease(f.t), x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 120;
      zeichneRollKugel(X, x, y, f.r, f.rot + k * 4, f.i);
    }
    zeichneHand(X);
  }
  zeichneFluege(X, dt);
  zeichneGriff(X);
  zeichneFunken(X, dt);
  zeichneFlocken(X, dt);
}

// ---------- Menüs ----------
const SCREENS = ['start', 'album', 'pause', 'fertig', 'geschenk'];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; }
function setMode(m) {
  mode = m;
  document.body.dataset.mode = m;
  if (m !== 'deco') griff = null;
  if (m !== 'roll') rollZiel = null;
  $('leiste').classList.toggle('weg', m !== 'deco');
  $('rollTipp').hidden = m !== 'roll';
  $('parkKopf').hidden = m !== 'park';
  if (m === 'roll' || m === 'deco' || m === 'park') show(null);
  if (m === 'pause') show('pause');
  if (m === 'fertig') show('fertig');
  if (m === 'geschenk') show('geschenk');
  if (m === 'menu') show('start');
  if (m === 'album') show('album');
  pruefeFertig();
  musikSync();
}
function openMenu() {
  stumm();
  setMode('menu');
  $('tagBox').hidden = !tagesgeschenkDa(save);
  const n = save.teile.length, gesamt = TEIL_IDS.length;
  $('stand').textContent = save.gebaut ? `★ ${save.sterne} · ${save.gebaut} ${save.gebaut === 1 ? 'Schneemann' : 'Schneemänner'} gebaut · ${n} von ${gesamt} Teilen` : `${n} von ${gesamt} Teilen gesammelt`;
  kontoHinweis('kontoBoxMenu');
}
function openAlbum() {
  const g = $('albumGrid'); g.innerHTML = '';
  $('albumZahl').textContent = `${save.teile.length} von ${TEIL_IDS.length} Teilen`;
  for (const id of TEIL_IDS) {
    const on = save.teile.includes(id), d = document.createElement('div');
    d.className = on ? '' : 'zu';
    d.innerHTML = `<img src="${imgUrl(bildVon(id))}" alt="${on ? TEILE[id].name : 'Noch nicht gefunden'}" loading="lazy"><span>${on ? TEILE[id].name : '?'}</span>`;
    g.appendChild(d);
  }
  setMode('album');
}
function openPark() {
  stumm(); setMode('park');
  const n = save.park.length;
  $('parkZahl').textContent = save.gebaut > n ? `${n} von ${save.gebaut} Schneemännern` : `${n} ${n === 1 ? 'Schneemann' : 'Schneemänner'}`;
  sag(n ? `Schau mal, ${n === 1 ? 'ein Schneemann steht' : n + ' Schneemänner stehen'} im Park!` : 'Der Park ist noch leer.');
}
let parkZurueck = 'menu';
function pause() { if (mode === 'deco' || mode === 'roll') { pausiertAus = mode; stumm(); setMode('pause'); } }
function resume() { if (mode === 'pause') setMode(pausiertAus); }
function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2600); }

// Hinweis aufs Konto: nur ohne Anmeldung und erst, wenn es etwas zu verlieren gibt
function kontoHinweis(id) {
  const P = window.PlaySaal, n = save.gebaut;
  const meilenstein = id === 'kontoBoxMenu' || [2, 5, 10, 20, 30].includes(n);
  let zeigen = false;
  try { zeigen = !!(P && P.hostOk && !P.user() && n >= 2 && meilenstein); } catch { zeigen = false; }
  $(id).hidden = !zeigen;
}
function kontoAnlegen() { try { window.PlaySaal && window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } }
$('kontoBtn').addEventListener('click', kontoAnlegen);
$('kontoBtnMenu').addEventListener('click', kontoAnlegen);
setTimeout(() => { if (mode === 'menu') kontoHinweis('kontoBoxMenu'); }, 1500);   // playsaal.js lädt verzögert

const klick = (id, f) => $(id).addEventListener('click', (e) => { unlockAudio(); SFX.click(); f(e); });
klick('btnPlay', () => neuerAuftrag(false));
klick('btnFrei', () => neuerAuftrag(true));
klick('btnPark', () => { parkZurueck = 'menu'; openPark(); });
klick('btnAlbum', openAlbum);
klick('albumBack', openMenu);
klick('parkBack', () => { if (parkZurueck === 'fertig') setMode('fertig'); else openMenu(); });
klick('btnPause', pause);
klick('pResume', resume);
klick('pMenu', openMenu);
klick('pLeeren', () => { for (const p of Object.keys(bau)) wegfliegen(bau[p], p); bau = {}; setMode(pausiertAus); markiereLeiste(); wunschHaken(); pruefeFertig(); });
$('btnFertig').addEventListener('click', () => fertig());
klick('geschenkBtn', () => oeffneGeschenk('fertig'));
klick('gWeiter', geschenkFertig);
klick('fertigWeiter', () => neuerAuftrag(!!(auftrag && auftrag.frei)));
klick('fertigFoto', foto);
klick('fertigPark', () => { parkZurueck = 'fertig'; openPark(); });
klick('tagBox', () => oeffneGeschenk('tag'));
document.querySelectorAll('[data-mute]').forEach((b) => b.addEventListener('click', () => toggleMute()));
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); stumm(); } musikSync(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (mode === 'deco' || mode === 'roll') pause(); else if (mode === 'pause') resume(); } });

// ---------- Schleife ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (mode !== 'pause') { zeit += dt; zoom = lerp(zoom, zoomZiel, Math.min(1, dt * 3)); if (Math.abs(zoom - zoomZiel) < 0.002) zoom = zoomZiel; if (mode === 'roll') updateRoll(dt); }
  render(mode === 'pause' ? 0 : dt);
  requestAnimationFrame(frame);
}

// Testzugang (nur für automatisierte Prüfungen)
window.__schnee = {
  get mode() { return mode; }, get save() { return save; }, get bau() { return bau; }, get auftrag() { return auftrag; },
  get kugeln() { return kugelnFertig; }, get reihe() { return reihe.length; }, get zoom() { return zoom; }, get musik() { return { an: !musik.paused, lied: LIEDER[liedNr] }; }, get roll() { return roll; }, get layout() { return L; }, get rects() { return rects; },
  setze: (id, seite = 0) => setzeTeil(id, null, seite),
  rollFertig: () => { while (mode === 'roll' && kugelnFertig < 3) { if (!roll) neueKugel(); roll.weg = roll.strecke; roll.r = roll.ziel; kugelLosschicken(); kugelFlug.t = 1; updateRoll(0); } }
};

new ResizeObserver(() => resize()).observe(app);
paintMute();
flockenInit();
resize();
loadImages().then(() => {
  document.body.classList.add('ready');
  resize();
  openMenu();
});
requestAnimationFrame((t) => { last = t; frame(t); });
