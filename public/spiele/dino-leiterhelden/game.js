// Dino-Leiterhelden – Oberfläche: Canvas-Grafik (Bilder oder gekennzeichnete Platzhalter), schwebender Joystick, Bildschirme, Speichern, Herausforderung.
import { LEVELS, LEVEL_COUNT } from './levels.js';
import { W, H, HZ, C, STORE, layout, newState, step, gotAll, nutPhase, bridgeLo, bridgeDock, wakerAwake, wakerWarn, slideDx, balloonAt, neckOpen, gateOpen, plateDown, holePartner, liftPos, liftDock, jumpAt, pondAt, padAt, padCount, freshSave, sanitizeSave, recordRun, centis, parseChallenge, beats, fmt } from './engine.js';

const $ = (id) => document.getElementById(id);
const app = $('app'), cv = $('game'), ctx = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Bilder ----------
// Nur tatsächlich gelieferte Dateien eintragen; alles andere zeichnet der Code als Platzhalter (keine 404-Anfragen).
// Hintergründe lädt das Spiel erst, wenn ein Level sie braucht.
const IMAGES = ['dino-held', 'freund-tuerkis', 'freund-rosa', 'freund-gelb', 'schlafmonster', 'frucht', 'kokosnuss', 'hebel', 'baumhaus', 'tuer', 'plattform', 'plattform-ende', 'leiter', 'gelaender', 'effekte', 'rutsche', 'bruecke', 'wechselmonster', 'heissluftballon', 'langhals', 'langhals-bruecke', 'blatt', 'baumhoehle', 'felsbrocken', 'druckplatte', 'rankentor', 'laterne', 'eisplatte', 'schneehaufen', 'aufzug', 'geschenk', 'springpilz', 'seerose', 'muschel'];
const LAZY = ['hintergrund-1', 'hintergrund-2', 'hintergrund-3', 'hintergrund-4', 'hintergrund-5', 'hintergrund-6'];
const IMG = {};
function load(k) { if (IMG[k]) return; const i = new Image(); i.decoding = 'async'; i.onload = () => { if (/^(hintergrund|plattform|gelaender)/.test(k)) buildStatic(); }; i.src = new URL('img/' + k + '.webp', import.meta.url).href; IMG[k] = i; }
IMAGES.forEach(load);
const pic = (k) => { const i = IMG[k]; return i && i.complete && i.naturalWidth ? i : null; };

const FRIEND = [
  { body: '#3fc9bd', belly: '#c9f4ec', dark: '#23968c', sheet: 'freund-tuerkis' },
  { body: '#ff8fa8', belly: '#ffe0e6', dark: '#e0607e', sheet: 'freund-rosa', plates: '#ffc93c' },
  { body: '#ffd23f', belly: '#fff3c4', dark: '#e0a91c', sheet: 'freund-gelb' }
];
const HERO = { body: '#5cc94a', belly: '#e4f6b8', dark: '#3a9a2c', sheet: 'dino-held' };

// ---------- Spielstand ----------
let save = freshSave();
try { save = sanitizeSave(JSON.parse(localStorage.getItem(STORE)), LEVEL_COUNT); } catch { /* Privatmodus */ }
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch { /* voll oder gesperrt */ } };

// ---------- Ton ----------
let actx = null;
const music = $('music'); music.volume = 0.35; // Hintergrundlied, läuft nur im Spiel
function musicOn() { if (save.mute) { music.pause(); return; } const p = music.play(); if (p && p.catch) p.catch(() => {}); }
function unlockAudio() { if (save.mute) return; try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { actx = null; } }
function tone(freq, dur, type = 'sine', vol = 0.14, slide = 0, delay = 0) {
  if (save.mute || !actx) return;
  try {
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.03);
  } catch { /* egal */ }
}
const SFX = {
  friend: () => { tone(660, 0.12, 'triangle'); tone(880, 0.12, 'triangle', 0.14, 0, 0.1); tone(1175, 0.2, 'triangle', 0.14, 0, 0.2); },
  fruit: () => { tone(520, 0.1); tone(780, 0.15, 'sine', 0.14, 0, 0.08); },
  grab: () => tone(330, 0.06, 'triangle', 0.06),
  snore: () => { tone(85, 0.55, 'sawtooth', 0.05, 1.7); tone(120, 0.4, 'sine', 0.06, 0.6, 0.5); },
  feed: () => { for (let i = 0; i < 4; i++) tone(180 + i * 25, 0.07, 'square', 0.05, 0, i * 0.11); tone(620, 0.3, 'triangle', 0.12, 1.6, 0.48); },
  lever: () => { tone(240, 0.05, 'square', 0.07); tone(400, 0.45, 'triangle', 0.12, 2.2, 0.08); },
  skid: () => { tone(1200, 0.35, 'sine', 0.03, 0.6); tone(1800, 0.25, 'triangle', 0.02, 0.5, 0.05); },
  lift: () => { tone(180, 0.5, 'triangle', 0.06, 1.3); tone(660, 0.18, 'sine', 0.06, 0, 0.12); tone(880, 0.25, 'sine', 0.06, 0, 0.3); },
  boing: () => { tone(220, 0.25, 'sine', 0.12, 3.2); tone(440, 0.2, 'triangle', 0.06, 2, 0.05); },
  splash: () => { tone(500, 0.35, 'sine', 0.08, 0.3); for (let i = 0; i < 4; i++) tone(900 + i * 230, 0.08, 'triangle', 0.04, 0.6, 0.06 + i * 0.05); },
  gift: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.09)); tone(2093, 0.4, 'sine', 0.05, 0, 0.4); },
  slide: () => { tone(700, 0.55, 'triangle', 0.07, 0.35); tone(520, 0.4, 'sine', 0.05, 0.5, 0.1); },
  balloon: () => { tone(160, 0.7, 'sawtooth', 0.035, 1.5); tone(420, 0.5, 'triangle', 0.07, 1.6, 0.15); tone(630, 0.4, 'triangle', 0.06, 1.4, 0.4); },
  leaf: () => { tone(600, 0.1, 'triangle', 0.1); tone(900, 0.16, 'sine', 0.12, 0, 0.08); },
  munch: () => { for (let i = 0; i < 5; i++) tone(240 + i * 20, 0.06, 'square', 0.04, 0, i * 0.1); tone(520, 0.5, 'triangle', 0.12, 1.8, 0.55); },
  hole: () => { tone(300, 0.45, 'sine', 0.09, 2.4); tone(900, 0.3, 'triangle', 0.05, 0.5, 0.25); },
  push: () => tone(70, 0.18, 'sawtooth', 0.035, 0.8),
  plate: () => { tone(200, 0.08, 'square', 0.06); tone(520, 0.2, 'triangle', 0.1, 0, 0.08); tone(780, 0.35, 'triangle', 0.1, 0, 0.2); },
  pit: () => { tone(90, 0.35, 'sine', 0.2, 0.5); tone(140, 0.2, 'triangle', 0.06, 0.7, 0.05); },
  rockback: () => { tone(500, 0.15, 'sine', 0.08, 0.5); tone(700, 0.25, 'sine', 0.08, 1.5, 0.2); },
  lamp: () => { [880, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.07, 0, i * 0.07)); },
  wake: () => { tone(110, 0.45, 'sawtooth', 0.05, 1.8); tone(160, 0.3, 'triangle', 0.05, 0.7, 0.3); },
  bonk: () => { tone(520, 0.4, 'sine', 0.18, 0.3); tone(900, 0.12, 'triangle', 0.06, 0, 0.05); },
  respawn: () => tone(700, 0.25, 'sine', 0.08, 1.6),
  locked: () => { tone(260, 0.1, 'triangle', 0.08); tone(200, 0.16, 'triangle', 0.08, 0, 0.12); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, 'triangle', 0.15, 0, i * 0.12))
};
const SPEAKER_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const SPEAKER_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function paintMute() { for (const b of [$('muteBtn'), $('muteBtn2')]) { b.innerHTML = save.mute ? SPEAKER_OFF : SPEAKER_ON; b.setAttribute('aria-pressed', String(!save.mute)); } }
function toggleMute() { save.mute = !save.mute; persist(); paintMute(); if (save.mute) music.pause(); else { unlockAudio(); SFX.fruit(); if (mode !== 'menu' && mode !== 'levels') musicOn(); } }

// ---------- Zustand ----------
let mode = 'menu', levelNo = 1, lv = LEVELS[0], st = newState(lv), L = layout(lv);
let acc = 0, last = 0, now = 0, winAt = 0, tipAt = 0;
let trail = [], fx = [], reveal = [], bump = {}, wbump = {}, fedAt = {}, fedSide = {}, lockedAt = -9, bonkAt = -9, splashAt = -9, gateAt = {}, litAt = {}, pushT = 0, worldTab = 0;
const challenge = parseChallenge(location.search, LEVEL_COUNT);
let activeCh = null;

// ---------- Größe ----------
let cw = 1, ch = 1, dpr = 1, sc = 1, ox = 0, oy = 0, staticCv = null;
function resize() {
  cw = app.clientWidth; ch = app.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2;
  buildStatic();
}
new ResizeObserver(resize).observe(app);
const world = (c = ctx) => c.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr);
const top = () => -oy / sc, bottom = () => H + oy / sc; // sichtbarer Weltbereich (Hochformat-Ränder)

// ---------- Eingabe ----------
const stickEl = $('stick'), knob = $('knob'), R = 56, DEAD = 12;
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, armed: false };
const keys = new Set();
function placeStick() { stickEl.style.left = stick.ox + 'px'; stickEl.style.top = stick.oy + 'px'; knob.style.transform = `translate(${stick.x * R}px,${stick.y * R}px)`; }
function releaseStick() { stick.id = null; stick.x = stick.y = 0; stickEl.classList.remove('on'); }
app.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (mode !== 'play' || stick.id !== null || e.target.closest('button,a,.screen')) return;
  e.preventDefault(); hideTip();
  const r = app.getBoundingClientRect();
  Object.assign(stick, { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, x: 0, y: 0, armed: false });
  try { app.setPointerCapture(e.pointerId); } catch { /* alte Browser */ }
  placeStick(); stickEl.classList.add('on');
});
app.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return;
  e.preventDefault();
  const r = app.getBoundingClientRect();
  let dx = e.clientX - r.left - stick.ox, dy = e.clientY - r.top - stick.oy, d = Math.hypot(dx, dy);
  if (!stick.armed && d < DEAD) { stick.x = stick.y = 0; placeStick(); return; } // Aufsetzen allein bewegt nichts
  stick.armed = true;
  const maxD = R * 1.6;
  if (d > maxD) { const k = (d - maxD) / d; stick.ox += dx * k; stick.oy += dy * k; dx -= dx * k; dy -= dy * k; d = maxD; } // Joystick wandert mit
  const m = Math.min(1, d / R); stick.x = d ? dx / d * m : 0; stick.y = d ? dy / d * m : 0;
  placeStick();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) app.addEventListener(t, (e) => { if (e.pointerId === stick.id) releaseStick(); });
app.addEventListener('touchstart', (e) => { if (mode === 'play' && !e.target.closest('button,a,.screen')) e.preventDefault(); }, { passive: false });
app.addEventListener('touchmove', (e) => { if (mode === 'play' || !e.target.closest('.screen')) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); if (mode === 'play') { e.preventDefault(); hideTip(); } unlockAudio(); }
  else if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'pause')) mode === 'play' ? pause() : resume();
  else if (e.code === 'KeyR' && (mode === 'play' || mode === 'pause')) startLevel(levelNo);
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]); });
addEventListener('blur', () => { keys.clear(); releaseStick(); if (mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); else music.pause(); } });
function input() {
  const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), ky = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  if (kx || ky) return { x: kx, y: ky };
  return { x: stick.x, y: -stick.y };
}

function hideTip() { $('tip').classList.add('away'); }

// ---------- Bildschirme ----------
const SCREENS = ['menu', 'levels', 'pause', 'done'];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; $('hud').hidden = !(id === null || id === 'pause'); if (id !== null) { releaseStick(); } }
function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 3200); }

function nextLevel() { for (let n = 1; n <= save.unlocked; n++) if (!save.best[n]) return n; return save.unlocked; }
function openMenu() {
  mode = 'menu'; show('menu'); music.pause();
  const box = $('challengeBox');
  if (challenge) {
    box.hidden = false;
    box.innerHTML = `🏆 Herausforderung · Level ${challenge.l}<b>${fmt(challenge.t)}</b>${challenge.r ? `mit ${challenge.r} Rücksetzer${challenge.r === 1 ? '' : 'n'} · ` : ''}Schaffst du es schneller?`;
    $('playLabel').textContent = 'Annehmen';
  } else { box.hidden = true; $('playLabel').textContent = save.best[1] ? 'Weiter' : 'Spielen'; }
}
const WORLDS = ['🌳', '🛝', '🎈', '🌀', '🌙', '❄️', '🏝️']; // je 30 Level
function openLevels(keep) {
  mode = 'levels'; show('levels'); music.pause();
  const nx = nextLevel(), nW = Math.ceil(LEVEL_COUNT / 30);
  if (keep !== true) worldTab = Math.floor(((challenge && challenge.l > save.unlocked ? challenge.l : nx) - 1) / 30);
  const w = $('worlds'); w.textContent = '';
  for (let k = 0; k < nW; k++) {
    const b = document.createElement('button'), a = k * 30 + 1, z = Math.min(LEVEL_COUNT, a + 29);
    b.innerHTML = `${WORLDS[k] || '⭐'}<small>${a}–${z}</small>`; b.setAttribute('aria-label', `Level ${a} bis ${z}`);
    b.classList.toggle("on", k === worldTab); b.disabled = a > save.unlocked && !(challenge && challenge.l >= a && challenge.l <= z);
    b.onclick = () => { worldTab = k; openLevels(true); };
    w.append(b);
  }
  const g = $('grid'); g.textContent = '';
  for (let n = worldTab * 30 + 1; n <= Math.min(LEVEL_COUNT, worldTab * 30 + 30); n++) {
    const b = document.createElement('button'), best = save.best[n];
    const shell = LEVELS[n - 1].beach, gift = save.gifts && save.gifts[n] ? (shell ? '🐚 ' : '🎁 ') : '';
    b.innerHTML = `${n}${best ? `<small>${gift}${(best.t / HZ).toFixed(1).replace('.', ',')} s</small>` : ''}`;
    b.setAttribute('aria-label', `Level ${n}${best ? ', Bestzeit ' + fmt(centis(best.t)) : ''}${gift ? (shell ? ', Muschel gefunden' : ', Geschenk gefunden') : ''}`);
    if (best) b.classList.add('done'); if (n === nx && !best) b.classList.add('next');
    b.disabled = n > save.unlocked && !(challenge && challenge.l === n);
    b.onclick = () => startLevel(n);
    g.append(b);
  }
}
function pause() { if (mode !== 'play') return; mode = 'pause'; show('pause'); music.pause(); }
function resume() { mode = 'play'; acc = 0; show(null); musicOn(); }

$('playBtn').onclick = () => { unlockAudio(); startLevel(challenge ? challenge.l : nextLevel()); };
$('levelsBtn').onclick = () => openLevels(); $('levelsBack').onclick = openMenu;
$('muteBtn').onclick = toggleMute; $('muteBtn2').onclick = toggleMute;
$('pauseBtn').onclick = pause; $('resumeBtn').onclick = resume;
$('restartBtn').onclick = () => startLevel(levelNo); $('pauseLevels').onclick = () => openLevels();
$('retryBtn').onclick = () => startLevel(levelNo); $('doneLevels').onclick = () => openLevels();
$('nextBtn').onclick = () => (levelNo < LEVEL_COUNT ? startLevel(levelNo + 1 <= save.unlocked ? levelNo + 1 : nextLevel()) : openLevels());
$('shareBtn').onclick = share;

// ---------- Level ----------
function startLevel(n) {
  levelNo = n; lv = LEVELS[n - 1]; st = newState(lv); L = layout(lv);
  activeCh = challenge && challenge.l === n ? challenge : null;
  acc = 0; winAt = 0; fx = []; trail = []; bump = {}; wbump = {}; fedAt = {}; fedSide = {}; lockedAt = -9; bonkAt = -9; splashAt = -9; gateAt = {}; litAt = {}; pushT = 0;
  reveal = lv.ladders.map(() => -1);
  buildStatic(); track();
  mode = 'play'; show(null); musicOn();
  $('lvl').textContent = n;
  const desk = n === 1 && matchMedia('(pointer:fine)').matches;
  $('tipIcon').textContent = desk ? '⌨️' : lv.tip.icon; $('tipText').textContent = desk ? 'Pfeiltasten oder mit der Maus ziehen' : lv.tip.text;
  $('tipLevel').textContent = activeCh ? `Level ${n} · Ziel ${fmt(activeCh.t)}` : `Level ${n}`;
  const tip = $('tip'); tip.hidden = false; tip.classList.remove('away'); tipAt = now;
  hud(true);
}
function finish() {
  mode = 'done';
  const cs = centis(st.time), wasUnlocked = save.unlocked, hadBest = !!save.best[levelNo];
  const record = recordRun(save, levelNo, st.time, st.resets, LEVEL_COUNT);
  if (levelNo > wasUnlocked) save.unlocked = wasUnlocked; // Herausforderung schaltet nichts außer der Reihe frei
  if (st.gift) save.gifts[levelNo] = 1;
  persist();
  $('doneTitle').textContent = ['Geschafft!', 'Super!', 'Toll gemacht!', 'Juhu!'][levelNo % 4] + (st.gift ? (lv.beach ? ' 🐚' : ' 🎁') : '');
  $('doneTime').textContent = fmt(cs); $('doneResets').textContent = st.resets;
  $('record').hidden = !(record && hadBest);
  const res = $('result');
  if (activeCh) {
    const won = beats(st.time, st.resets, activeCh), diff = Math.abs(activeCh.t - cs);
    res.hidden = false; res.className = 'result ' + (won ? 'win' : 'lose');
    res.textContent = won ? (diff ? `🏆 Herausforderung geschafft – ${fmt(diff)} schneller!` : '🏆 Herausforderung geschafft – gleiche Zeit, weniger Rücksetzer!')
      : (diff ? `Knapp! Noch ${fmt(diff)} schneller – nochmal?` : 'Gleiche Zeit! Mit weniger Rücksetzern gewinnst du.');
  } else res.hidden = true;
  const nx = LEVELS[levelNo];
  $('nextTip').textContent = nx ? `Als Nächstes: ${nx.tip.icon} ${nx.tip.text}` : '🎉 Du hast alle Level geschafft!';
  show('done');
}
async function share() {
  const cs = centis(st.time);
  const url = `${location.origin}/spiele/dino-leiterhelden?l=${levelNo}&t=${cs}&r=${st.resets}`;
  const text = `Dino-Leiterhelden, Level ${levelNo}: Ich habe alle 3 Freunde in ${fmt(cs)} ins Baumhaus gebracht. Schaffst du es schneller?`;
  if (navigator.share) { try { await navigator.share({ title: 'Dino-Leiterhelden', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert – schick ihn an deine Freunde!'); } catch { toast(url); }
}

// ---------- Ereignisse ----------
function playerPos() {
  if (st.slide >= 0) { const sl = lv.slides[st.slide], d = sl.dir || 1, p = st.sp, e = p * p * (3 - 2 * p); return { x: sl.x + d * slideDx(L.gap) * e, y: L.ys[sl.f + 1] + (L.ys[sl.f] - L.ys[sl.f + 1]) * (1 - (1 - p) * (1 - p)) - 16 * (1 - p), climb: false, sliding: true, face: d }; }
  if (st.hole >= 0) { // in die Höhle schrumpfen, aus der anderen herauswachsen
    const half = C.hole / 2, h = st.hp < half ? lv.holes[st.hole] : lv.holes[holePartner(lv, st.hole)], q = st.hp < half ? 1 - st.hp / half : (st.hp - half) / half;
    return { x: h.x, y: L.ys[h.f] - 30 * (1 - q), climb: false, scale: Math.max(0.05, q) };
  }
  if (st.jump >= 0) { const sh = lv.shrooms[st.jump], q = st.jp / C.bounce, j = jumpAt(lv, sh, q); return { x: j.x, y: j.y, climb: false, sliding: true, face: Math.sign(sh.to - sh.x) || 1 }; }
  if (st.lift >= 0) { const li = lv.lifts[st.lift]; return { x: li.x, y: liftY(li) - 14, climb: false, flying: true, lifting: true }; }
  if (st.fly >= 0) { const bl = lv.balloons[st.fly], b = balloonAt(lv, bl, st.clock - st.bs[st.fly].t0, st.bs[st.fly].end); return { x: b.x, y: b.y - 62 * balloonScale(), climb: false, flying: true }; }
  if (st.ladder >= 0) { const l = lv.ladders[st.ladder]; return { x: st.x, y: L.ys[l.f] - st.p * L.gap, climb: true }; }
  return { x: st.x, y: L.ys[st.f] - liftAt(st.f, st.x), climb: false };
}
function track() {
  const p = playerPos(), q = trail[trail.length - 1];
  if (!q || Math.hypot(p.x - q.x, p.y - q.y) >= 6) { trail.push({ ...p, face: st.face }); if (trail.length > 300) trail.splice(0, trail.length - 300); }
}
function handle() {
  for (const e of st.events) {
    const p = playerPos();
    if (e.t === 'friend') { SFX.friend(); burst(p.x, p.y - 70, FRIEND[e.i].body, 18, 'heart'); }
    else if (e.t === 'fruit') { SFX.fruit(); burst(p.x, p.y - 120, '#ffb02e', 10); }
    else if (e.t === 'lever') { SFX.lever(); reveal[e.ladder] = now; const l = lv.ladders[e.ladder]; burst(l.x, L.ys[l.f] - L.gap / 2, '#fff2a8', 26, 'star'); }
    else if (e.t === 'feed') { SFX.feed(); fedAt[e.m] = now; fedSide[e.m] = Math.sign(lv.monsters[e.m].x - st.x) || 1; burst(lv.monsters[e.m].x, L.ys[lv.monsters[e.m].f] - 90, '#ff7aa8', 12, 'heart'); }
    else if (e.t === 'snore') { SFX.snore(); bump[e.m] = now; }
    else if (e.t === 'grumble') { if (lv.wakers[e.m].f === st.f) SFX.snore(); wbump[e.m] = now; }
    else if (e.t === 'wake') { if (lv.wakers[e.m].f === st.f) SFX.wake(); }
    else if (e.t === 'slide') SFX.slide();
    else if (e.t === 'balloon' || e.t === 'call') SFX.balloon();
    else if (e.t === 'hole') SFX.hole();
    else if (e.t === 'skid') SFX.skid();
    else if (e.t === 'lift') SFX.lift();
    else if (e.t === 'arrive' && e.lift) { trail = []; track(); }
    else if (e.t === 'boing') { SFX.boing(); const sh = lv.shrooms[e.i]; burst(sh.x, L.ys[sh.f] - 70, '#ff5a4a', 10, 'star'); }
    else if (e.t === 'arrive' && e.jump) burst(st.x, L.ys[st.f] - 30, '#ffffff', 10);
    else if (e.t === 'splash') { SFX.splash(); splashAt = now; for (let k = 0; k < 2; k++) burst(st.x, L.ys[st.f] - 10, k ? '#ffffff' : '#7fd8f0', 16); }
    else if (e.t === 'gift') { SFX.gift(); burst(lv.gift.x, L.ys[lv.gift.f] - 60, '#ffd23f', 18, 'star'); burst(lv.gift.x, L.ys[lv.gift.f] - 60, '#ff5a4a', 10, 'conf'); }
    else if (e.t === 'arrive' && e.hole) { trail = []; track(); burst(st.x, L.ys[st.f] - 70, ['#4aa8ff', '#ff5a4a', '#ffd23f'][lv.holes[0] ? lv.holes.find((h) => h.f === st.f && h.x === st.x)?.c ?? 2 : 2], 14, 'star'); }
    else if (e.t === 'plate') { SFX.plate(); const pl = lv.plates[e.p]; gateAt[pl.gate] = now; burst(pl.x, L.ys[pl.f] - 40, '#ffe36a', 14, 'star'); const g = lv.gates[pl.gate]; burst(g.x, L.ys[g.f] - 100, '#8fd66a', 12); }
    else if (e.t === 'pit') { SFX.pit(); const r = st.rk[e.i]; burst(r.x, L.ys[lv.rocks[e.i].f], '#c9b38a', 14); }
    else if (e.t === 'rockback') { SFX.rockback(); const r = lv.rocks[e.i]; burst(r.x, L.ys[r.f] - 50, '#ffffff', 14, 'star'); }
    else if (e.t === 'lamp') { SFX.lamp(); litAt[e.i] = now; const o = lv.lamps[e.i]; burst(o.x, L.ys[o.f] - 110, '#fff2a8', 16, 'star'); }
    else if (e.t === 'arrive' && e.balloon) { trail = []; track(); burst(st.x, L.ys[st.f] - 60, '#ffd23f', 12, 'star'); }
    else if (e.t === 'leaf') { SFX.leaf(); burst(p.x, p.y - 120, '#7bd34a', 10); }
    else if (e.t === 'munch') { SFX.munch(); const g = neckGeo(lv.necks[e.i]); burst(g.bx, g.y - 200 * g.k, '#ff7aa8', 14, 'heart'); }
    else if (e.t === 'bonk') { SFX.bonk(); bonkAt = now; burst(p.x, p.y - 120, '#ffe14d', 10, 'star'); }
    else if (e.t === 'respawn') { SFX.respawn(); trail = []; track(); burst(st.x, L.ys[st.f] - 60, '#ffffff', 16, 'star'); }
    else if (e.t === 'locked') { SFX.locked(); lockedAt = now; }
    else if (e.t === 'grab') SFX.grab();
    else if (e.t === 'win') { SFX.win(); for (let i = 0; i < 4; i++) burst(lv.door.x + (i - 1.5) * 60, L.ys[lv.floors.length - 1] - 200, ['#ff8fa8', '#ffd23f', '#3fc9bd', '#8fd66a'][i], 14, 'conf'); }
  }
  st.events.length = 0;
}
function burst(x, y, color, n, kind = 'dot') {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 220; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, life: 0, max: 0.7 + Math.random() * 0.6, color, kind, r: Math.random() * 6 }); }
}

// ---------- Hauptschleife ----------
function frame(ms) {
  requestAnimationFrame(frame);
  now = ms / 1000; const dt = Math.min(0.1, Math.max(0, now - last)); last = now;
  if (mode === 'play') {
    acc += dt; let n = 0;
    while (acc >= 1 / HZ && n < 8) { const v = input(); step(st, v.x, v.y); handle(); acc -= 1 / HZ; n++; if (st.done) break; }
    if (n >= 8) acc = 0;
    track();
    if (st.done) { mode = 'win'; winAt = now; releaseStick(); }
    if (st.started || now - tipAt > 9) hideTip();
  }
  if (mode === 'win' && now - winAt > 2.1) finish();
  draw(dt); hud();
}
let hudCache = '';
function hud(force) {
  const secs = Math.floor(st.time / HZ), key = secs + '|' + st.got.join('');
  if (!force && key === hudCache) return; hudCache = key;
  $('clock').textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  [...$('hudFriends').children].forEach((i, k) => i.classList.toggle('on', !!st.got[k]));
}

// ---------- Zeichnen: statische Ebene (Hintergrund + Plattformen) ----------
function buildStatic() {
  if (!cv.width) return;
  staticCv ??= document.createElement('canvas');
  staticCv.width = cv.width; staticCv.height = cv.height;
  const c = staticCv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  const bgIdx = lv.beach ? 6 : lv.winter ? 5 : lv.night ? 4 : Math.floor(((levelNo - 1) % 30) / 10) + 1; load(LAZY[bgIdx - 1]);
  const bg = pic(LAZY[bgIdx - 1]);
  if (bg) { const k = Math.max(cv.width / bg.width, cv.height / bg.height); c.drawImage(bg, (cv.width - bg.width * k) / 2, (cv.height - bg.height * k) / 2, bg.width * k, bg.height * k); c.fillStyle = bgIdx === 3 || bgIdx === 4 ? 'rgba(20,10,50,.18)' : 'rgba(255,250,235,.16)'; c.fillRect(0, 0, cv.width, cv.height); world(c); }
  else { world(c); paintBackdrop(c); }
  const shafts = (lv.lifts || []).map((li) => ({ f: li.f + li.up, a: li.x - C.lgap, b: li.x + C.lgap })); // oben hat der Aufzug keinen Zaun
  const gaps = [...(lv.bridges || []), ...(lv.necks || []), ...(lv.pits || []), ...(lv.ponds || []), ...shafts];
  (lv.ponds || []).forEach((pd) => paintWater(c, pd));
  for (let f = 0; f < lv.floors.length; f++) for (const [a, b] of lv.floors[f]) paintPlatform(c, a, b, L.ys[f], f, { openL: gaps.some((r) => r.f === f && r.b === a), openR: gaps.some((r) => r.f === f && r.a === b), snow: lv.winter });
  (lv.ice || []).forEach((r) => paintIce(c, r));
  (lv.piles || []).forEach((p) => { const img = pic('schneehaufen'), w = 150, h = w * 0.75, y = L.ys[p.f];
    if (img) c.drawImage(img, p.x - w / 2, y - 176 / 192 * h + 4, w, h);
    else { c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(p.x, y - 6, 60, 40, 0, Math.PI, 0); c.fill(); } });
}
function paintWater(c, pd) { // Teich in der Lücke, Seerosen kommen in draw()
  const y = L.ys[pd.f], g = c.createLinearGradient(0, y - 8, 0, y + 46);
  g.addColorStop(0, '#5fd0e8'); g.addColorStop(1, '#2a8fb8');
  c.fillStyle = g; rr(c, pd.a - 10, y - 8, pd.b - pd.a + 20, 54, 14); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let x = pd.a + 14; x < pd.b - 24; x += 46) { c.beginPath(); c.moveTo(x, y + 14 + (x % 3) * 6); c.quadraticCurveTo(x + 10, y + 8 + (x % 3) * 6, x + 20, y + 14 + (x % 3) * 6); c.stroke(); }
}
function paintIce(c, r) {
  const img = pic('eisplatte'), y = L.ys[r.f];
  if (img) { const h = 54, tw = img.width * h / img.height; for (let x = r.a; x < r.b; x += tw) { const w = Math.min(tw, r.b - x); c.drawImage(img, 0, 0, img.width * w / tw, img.height, x, y - 12, w, h); } return; }
  c.fillStyle = 'rgba(190,232,255,.9)'; rr(c, r.a, y - 14, r.b - r.a, 16, 8); c.fill();
}
function paintBackdrop(c) {
  const y0 = top(), y1 = bottom();
  const sky = c.createLinearGradient(0, y0, 0, y1); sky.addColorStop(0, '#7cd3f6'); sky.addColorStop(0.55, '#c9eef0'); sky.addColorStop(1, '#a8dca0');
  c.fillStyle = sky; c.fillRect(-200, y0, W + 400, y1 - y0);
  // ferne Berge mit Wasserfällen
  c.fillStyle = '#9fcdbb';
  c.beginPath(); c.moveTo(-200, 900); [[-40, 520], [120, 700], [230, 470], [380, 760], [560, 600], [700, 440], [860, 640], [1100, 520], [1100, 1100], [-200, 1100]].forEach(([x, y]) => c.lineTo(x, y)); c.fill();
  c.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, h] of [[120, 720, 300], [770, 560, 360], [40, 800, 240]]) c.fillRect(x, y, 14, h);
  c.fillStyle = '#7fbf86'; c.beginPath(); c.moveTo(-200, 1200); for (let x = -200; x <= 1100; x += 100) c.quadraticCurveTo(x + 50, 1080 + ((x / 100) % 3) * 30, x + 100, 1150); c.lineTo(1100, y1); c.lineTo(-200, y1); c.fill();
  // Baumstamm mit Wurzeln
  const tw = c.createLinearGradient(290, 0, 610, 0); tw.addColorStop(0, '#6a3f1f'); tw.addColorStop(0.45, '#9b6638'); tw.addColorStop(1, '#5a3418');
  c.fillStyle = tw; c.beginPath(); c.moveTo(330, 160); c.bezierCurveTo(310, 600, 300, 1200, 220, y1); c.lineTo(680, y1); c.bezierCurveTo(600, 1200, 590, 600, 570, 160); c.fill();
  c.strokeStyle = 'rgba(60,32,12,.35)'; c.lineWidth = 6;
  for (const x of [380, 450, 520]) { c.beginPath(); c.moveTo(x, 200); c.bezierCurveTo(x - 20, 700, x + 20, 1100, x - 10, y1); c.stroke(); }
  c.fillStyle = '#4c2b12'; c.beginPath(); c.ellipse(450, 1290, 46, 70, 0, 0, Math.PI * 2); c.fill();
  // Laubkrone
  for (const [x, y, r, col] of [[450, 120, 260, '#3f9a3a'], [200, 180, 170, '#4fae45'], [700, 170, 180, '#4fae45'], [450, 20, 220, '#5cbf4f'], [80, 330, 120, '#3f9a3a'], [830, 320, 130, '#3f9a3a']]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.12)'; for (const [x, y, r] of [[380, 40, 70], [640, 110, 60], [170, 140, 50]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  // Büsche unten
  for (let x = -60; x < 980; x += 110) { c.fillStyle = x % 220 ? '#3e8f37' : '#4aa142'; c.beginPath(); c.arc(x, y1 - 30, 90, 0, Math.PI * 2); c.fill(); }
}
function paintPlatform(c, a, b, y, f, open = {}) {
  const img = pic('plattform'), end = pic('plattform-ende');
  if (img) {
    const h = 54, tw = img.width * h / img.height;
    for (let x = a; x < b; x += tw) { const w = Math.min(tw, b - x); c.drawImage(img, 0, 0, img.width * w / tw, img.height, x, y - 12, w, h); }
    if (end) { c.drawImage(end, a - 34, y - 12, 54, 54); c.save(); c.translate(b + 34, 0); c.scale(-1, 1); c.drawImage(end, 0, y - 12, 54, 54); c.restore(); }
    const fence = pic('gelaender');
    if (open.snow) { // Schneedecke auf dem Moos
      c.fillStyle = 'rgba(250,252,255,.95)'; rr(c, a - 4, y - 16, b - a + 8, 12, 6); c.fill();
      c.fillStyle = 'rgba(205,225,245,.9)'; for (let x = a + 18; x < b - 10; x += 46) { c.beginPath(); c.ellipse(x, y - 6, 16, 6, 0, 0, Math.PI); c.fill(); }
    }
    if (fence) for (const [fx, dir] of [[a, 1], [b, -1]]) { if ((dir === 1 && open.openL) || (dir === -1 && open.openR)) continue; c.save(); c.translate(fx, 0); c.scale(dir, 1); c.drawImage(fence, 0, 0, 100, 64, -4, y - 46, 70, 45); c.restore(); }
    return;
  }
  // Platzhalter: Holzbrett mit Moos, Geländerpfosten an den Enden
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, a + 4, y + 8, b - a, 32, 12); c.fill();
  c.fillStyle = '#9a5f2c'; rr(c, a, y, b - a, 30, 12); c.fill();
  c.fillStyle = '#7b4720'; rr(c, a, y + 17, b - a, 13, 8); c.fill();
  c.strokeStyle = 'rgba(70,36,12,.45)'; c.lineWidth = 3;
  for (let x = a + 60; x < b - 20; x += 72) { c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x, y + 27); c.stroke(); }
  c.fillStyle = '#5cbf3c'; rr(c, a - 6, y - 9, b - a + 12, 15, 8); c.fill();
  c.fillStyle = '#8be05a'; rr(c, a + 4, y - 9, b - a - 8, 5, 3); c.fill();
  c.strokeStyle = '#3f9a2e'; c.lineWidth = 4; c.lineCap = 'round';
  for (let x = a + 30 + (f * 37) % 50; x < b - 20; x += 130) { const len = 30 + ((x * 7) % 40); c.beginPath(); c.moveTo(x, y + 26); c.quadraticCurveTo(x + 10, y + 26 + len / 2, x - 4, y + 26 + len); c.stroke(); c.fillStyle = '#5cbf3c'; c.beginPath(); c.ellipse(x - 4, y + 28 + len, 7, 4, 0.6, 0, Math.PI * 2); c.fill(); }
  for (const x of [a + 12, b - 12]) { if ((x < a + 20 && open.openL) || (x > b - 20 && open.openR)) continue; c.fillStyle = '#7b4720'; rr(c, x - 7, y - 46, 14, 50, 5); c.fill(); c.fillStyle = '#b07a44'; c.beginPath(); c.arc(x, y - 46, 8, 0, Math.PI * 2); c.fill(); }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }

// ---------- Zeichnen: Bild ----------
function draw(dt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (staticCv) ctx.drawImage(staticCv, 0, 0); else { ctx.fillStyle = '#8fd8f2'; ctx.fillRect(0, 0, cv.width, cv.height); }
  world();
  const t = now, topF = lv.floors.length - 1;
  drawHouse(t, topF);
  lv.ladders.forEach((l, i) => drawLadder(l, i, t));
  (lv.slides || []).forEach((sl) => drawSlide(sl));
  (lv.bridges || []).forEach((br) => drawBridge(br));
  (lv.levers || []).forEach((o, i) => drawLever(o, i, t));
  (lv.fruits || []).forEach((o, i) => { if (!st.taken[i]) drawFruit(o.x, L.ys[o.f] - 30 + Math.sin(t * 3 + i) * 5, 1); });
  (lv.leaves || []).forEach((o, i) => { if (!st.ltaken[i]) drawLeaf(o.x, L.ys[o.f] - 30 + Math.sin(t * 3 + i + 1) * 5, 1); });
  (lv.necks || []).forEach((nk, i) => drawNeck(nk, i, t));
  (lv.balloons || []).forEach((bl, i) => drawBalloon(bl, i, t, false));
  (lv.lifts || []).forEach((li, i) => drawLift(li, i, t, false));
  (lv.ponds || []).forEach((pd, i) => drawPads(pd, i, t));
  (lv.shrooms || []).forEach((sh, i) => drawShroom(sh, i, t));
  if (lv.gift && !st.gift) drawGift(t);
  (lv.holes || []).forEach((h, i) => drawHole(h, i, t));
  (lv.lamps || []).forEach((o, i) => drawLamp(o, i, t));
  (lv.plates || []).forEach((pl, i) => drawPlate(pl, i));
  (lv.gates || []).forEach((g, i) => drawGate(g, i, t));
  (lv.rocks || []).forEach((r, i) => drawRock(r, i));
  (lv.monsters || []).forEach((m, i) => drawMonster(m, i, t));
  (lv.wakers || []).forEach((w, i) => drawWaker(w, i, t));
  (lv.nuts || []).forEach((n) => drawNut(n, t));
  // Freunde: wartend oder hinterher
  let k = 0;
  for (const i of [0, 1, 2]) if (!st.got[i]) drawWaiting(i, t);
  for (const i of st.order) drawFollower(i, k++, t);
  drawHero(t);
  if (st.fly >= 0) drawBalloon(lv.balloons[st.fly], st.fly, t, true); // Korbrand vor dem Dino
  if (st.lift >= 0) drawLift(lv.lifts[st.lift], st.lift, t, true);
  if (st.skid && Math.random() < 0.5) fx.push({ x: st.x - st.skid * 20, y: L.ys[st.f] - 8, vx: -st.skid * (40 + Math.random() * 60), vy: -60 - Math.random() * 60, life: 0, max: 0.45, color: '#e8f6ff', kind: 'dot', r: Math.random() * 4 });
  if (lv.winter) drawSnow(t);
  if (st.stun > 0) drawFlag(st.cp.x, L.ys[st.cp.f], t);
  if (lv.night) drawNight(t);
  if (st.pushing && now - pushT > 0.32) { pushT = now; SFX.push(); }
  // Effekte
  fx = fx.filter((p) => (p.life += dt) < p.max);
  for (const p of fx) {
    p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - p.life / p.max; ctx.globalAlpha = a; ctx.fillStyle = p.color;
    const fxImg = pic('effekte');
    if (fxImg && (p.kind === 'heart' || p.kind === 'star')) { const z = 26 + p.r * 2; ctx.drawImage(fxImg, (p.kind === 'heart' ? 2 : 3) * 128, 0, 128, 128, p.x - z / 2, p.y - z / 2, z, z); }
    else if (p.kind === 'heart') heart(p.x, p.y, 10 + p.r);
    else if (p.kind === 'star') star(p.x, p.y, 9 + p.r, p.life * 6);
    else if (p.kind === 'conf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 9 + p.r); ctx.fillRect(-7, -4, 14, 8); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 5 + p.r / 2, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

function drawLadder(l, i, t) {
  const yb = L.ys[l.f], yt = L.ys[l.f + 1] - 40, vis = st.vis[i];
  if (!vis) { // Umriss, wo die Leiter erscheint
    ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(t * 3) * 0.1; ctx.setLineDash([10, 10]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(l.x - 30, yb); ctx.lineTo(l.x - 30, yt); ctx.moveTo(l.x + 30, yb); ctx.lineTo(l.x + 30, yt); ctx.stroke(); ctx.restore();
    ctx.font = '700 34px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText('?', l.x, (yb + yt) / 2 + 12); return;
  }
  const grow = reveal[i] >= 0 ? clamp((t - reveal[i]) / 0.6, 0, 1) : 1, y2 = yb - (yb - yt) * grow;
  const img = pic('leiter');
  if (img) { const w = 84, h = img.height * w / img.width; ctx.save(); ctx.beginPath(); ctx.rect(l.x - 50, y2, 100, yb - y2 + 4); ctx.clip(); for (let y = yb - h; y > y2 - h; y -= h) ctx.drawImage(img, l.x - w / 2, y, w, h); ctx.restore(); return; }
  ctx.lineCap = 'round';
  for (const [col, wdt] of [['#6b3d17', 13], ['#d39a57', 8]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath();
    for (let y = yb - 22; y > y2 + 6; y -= 30) { ctx.moveTo(l.x - 28, y); ctx.lineTo(l.x + 28, y); }
    ctx.moveTo(l.x - 30, yb + 4); ctx.lineTo(l.x - 30, y2); ctx.moveTo(l.x + 30, yb + 4); ctx.lineTo(l.x + 30, y2); ctx.stroke();
  }
}
function drawLever(o, i, t) {
  const y = L.ys[o.f], on = st.on[i], img = pic('hebel');
  if (img) { const s = img.height; ctx.drawImage(img, on ? s : 0, 0, s, s, o.x - 50, y - 92, 100, 100); }
  else {
    ctx.fillStyle = '#6b3d17'; rr(ctx, o.x - 28, y - 18, 56, 20, 8); ctx.fill();
    ctx.save(); ctx.translate(o.x, y - 14); ctx.rotate(on ? 0.7 : -0.7); ctx.strokeStyle = '#a8763f'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
    ctx.fillStyle = on ? '#6fd04b' : '#ff5d4a'; ctx.beginPath(); ctx.arc(0, -56, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  if (!on) { ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3; ctx.fillStyle = '#fff2a8'; star(o.x, y - 104 + Math.sin(t * 3) * 4, 13, t); ctx.globalAlpha = 1; }
}
function drawFruit(x, y, s) {
  const img = pic('frucht');
  if (img) { ctx.drawImage(img, x - 30 * s, y - 30 * s, 60 * s, 60 * s); return; }
  ctx.fillStyle = '#ff9a1f'; ctx.beginPath(); ctx.arc(x, y, 21 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - 7 * s, y - 8 * s, 6 * s, 4 * s, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f9a2e'; ctx.beginPath(); ctx.ellipse(x + 9 * s, y - 22 * s, 11 * s, 5 * s, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b3d17'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y - 18 * s); ctx.lineTo(x + 2 * s, y - 26 * s); ctx.stroke();
}
function drawNut(n, t) {
  const y = L.ys[n.f], hy = y - L.gap + 76, ph = nutPhase(n, st.clock), P = n.period, img = pic('kokosnuss');
  const ball = (x, yy, r = 22) => { if (img) ctx.drawImage(img, x - r * 1.35, yy - r * 1.35, r * 2.7, r * 2.7); else { ctx.fillStyle = '#7a4a24'; ctx.strokeStyle = '#fff1cf'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, yy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#a36a39'; ctx.beginPath(); ctx.arc(x - 6, yy - 7, 7, 0, Math.PI * 2); ctx.fill(); } };
  // Nuss hängt an einer kurzen Ranke unter der Plattform darüber
  ctx.strokeStyle = '#3f8f2e'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(n.x, hy - 46); ctx.quadraticCurveTo(n.x + 8, hy - 34, n.x, hy - 20); ctx.stroke();
  ctx.fillStyle = '#5cbf3c'; ctx.beginPath(); ctx.ellipse(n.x + 10, hy - 36, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  const warnStart = P - C.warn, fallStart = P - C.fall;
  if (ph >= warnStart) { const q = (ph - warnStart) / C.warn; ctx.fillStyle = `rgba(40,20,0,${0.15 + q * 0.35})`; ctx.beginPath(); ctx.ellipse(n.x, y - 2, 14 + q * 34, 5 + q * 6, 0, 0, Math.PI * 2); ctx.fill(); }
  if (ph >= fallStart) { const q = (ph - fallStart) / C.fall; ball(n.x, hy + (y - 22 - hy) * q * q); }
  else if (ph < C.hit + 30) { // aufgeschlagen, kullert weg
    const q = ph / (C.hit + 30); ctx.globalAlpha = 1 - q; ball(n.x + q * 70, y - 22 - Math.sin(q * Math.PI) * 30); ctx.globalAlpha = 1;
  } else if (ph > 40) { const wob = ph >= warnStart ? Math.sin(t * 40) * 4 : Math.sin(t * 2) * 1.5; ctx.globalAlpha = Math.min(1, (ph - 40) / 20); ball(n.x + wob, hy); ctx.globalAlpha = 1; }
}
function drawMonster(m, i, t) {
  const y = L.ys[m.f], fed = st.fed[i], fa = fedAt[i] ?? 0, q = fed ? clamp((t - fa) / 0.8, 0, 1) : 0;
  const x = m.x + (fed ? (fedSide[i] || 1) * 70 * q : 0), bumped = !fed && t - (bump[i] ?? -9) < 1.6, s = 1 - 0.15 * q;
  const img = pic('schlafmonster');
  ctx.save(); ctx.translate(x + (bumped && t - bump[i] < 0.4 ? Math.sin(t * 50) * 4 : 0), y); ctx.scale(s, s * (fed ? 1 : 1 + Math.sin(t * 2) * 0.03));
  if (img) { const fw = img.width / 4, fr = fed ? 3 : bumped ? 2 : Math.floor(t * 1.2) % 2; ctx.drawImage(img, fr * fw, 0, fw, img.height, -130, -173 * 240 / 256, 260, 173); }
  else {
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 2, 100, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a57ee6'; ctx.beginPath(); ctx.ellipse(10, -50, 98, 50, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a62d0'; for (const [sx, sy, r] of [[40, -80, 12], [70, -60, 9], [10, -88, 8], [85, -85, 7]]) { ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#c8b0f4'; ctx.beginPath(); ctx.ellipse(0, -28, 66, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a57ee6'; ctx.beginPath(); ctx.ellipse(-68, -66, 46, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0a54a'; for (const hx of [-90, -56]) { ctx.beginPath(); ctx.moveTo(hx - 8, -100); ctx.lineTo(hx, -124); ctx.lineTo(hx + 8, -100); ctx.fill(); }
    ctx.strokeStyle = '#3c2357'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const ex of [-88, -60]) {
      if (bumped) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, -74, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3c2357'; ctx.beginPath(); ctx.arc(ex - 2, -73, 5, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); fed ? ctx.arc(ex, -70, 8, Math.PI * 1.1, Math.PI * 1.9) : ctx.arc(ex, -76, 8, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); }
    }
    ctx.fillStyle = '#3c2357'; ctx.beginPath(); ctx.ellipse(-78, -48, 12, fed ? 6 + Math.abs(Math.sin(t * 10)) * 6 : 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-70, -50); ctx.lineTo(-66, -40); ctx.lineTo(-62, -50); ctx.fill();
  }
  ctx.restore();
  if (fed) { if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff7aa8'; heart(x - 40, y - 150 - (t * 30 % 20), 12); } drawFruit(x - 60, y - 52, 0.7 * (1 - clamp((t - fa) / 4, 0, 0.8))); }
  else if (bumped) { // Denkblase: Ich will eine Frucht!
    const bx = x - 30, by = y - 180;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(bx, by, 52, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const [cx, cy, r] of [[bx + 30, by + 46, 10], [bx + 44, by + 66, 6]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    drawFruit(bx, by + 4, 1.1);
  } else { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '700 28px Fredoka'; ctx.textAlign = 'center'; for (let k = 0; k < 3; k++) { const q2 = (t * 0.6 + k / 3) % 1; ctx.globalAlpha = 1 - q2; ctx.fillText('z', x - 70 + q2 * 50, y - 120 - q2 * 70); } ctx.globalAlpha = 1; }
}
// ---------- Rutsche, Brücke, Wechsel-Monster ----------
function drawSlide(sl) {
  const d = sl.dir || 1, yb = L.ys[sl.f] + 10, h = L.gap + 30, w = h * 1.229, img = pic('rutsche');
  ctx.save();
  if (img) {
    ctx.translate(d > 0 ? sl.x - 30 : sl.x + 30, 0); if (d < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, 0, yb - h, w, h);
  } else { // Platzhalter: Holzrampe
    const x0 = sl.x, x1 = sl.x + d * slideDx(L.gap), y0 = L.ys[sl.f + 1] - 10, y1 = L.ys[sl.f] - 6;
    ctx.fillStyle = '#c98b4b'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + d * 40, y1, x1, y1); ctx.lineTo(x1, y1 + 18); ctx.quadraticCurveTo(x0 + d * 60, y1 + 18, x0, y0 + 30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7b4720'; ctx.lineWidth = 6; ctx.stroke();
  }
  ctx.restore();
}
function drawBridge(br) {
  const lo = bridgeLo(br, st.clock), y = L.ys[br.f], img = pic('bruecke'), w = C.bw + 12, dock = bridgeDock(br, st.clock) !== 0;
  if (img) { const h = w * img.height / img.width; ctx.drawImage(img, lo - 6, y - 14 - (h - 54) / 2, w, h); }
  else { ctx.fillStyle = '#9a5f2c'; rr(ctx, lo, y - 8, C.bw, 34, 14); ctx.fill(); ctx.fillStyle = '#5cbf3c'; rr(ctx, lo - 4, y - 14, C.bw + 8, 14, 8); ctx.fill(); ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = 6; for (const x of [lo + 22, lo + C.bw - 22]) { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 24); ctx.stroke(); } }
  if (dock) { // angelegt: kleine Lichter an den Enden
    ctx.fillStyle = 'rgba(255,242,168,.9)'; for (const x of [lo + 8, lo + C.bw - 8]) { ctx.beginPath(); ctx.arc(x, y - 34, 6, 0, Math.PI * 2); ctx.fill(); }
  }
}
function drawWaker(w, i, t) {
  const y = L.ys[w.f], awake = wakerAwake(w, st.clock), warn = wakerWarn(w, st.clock), img = pic('wechselmonster');
  const shake = (t - (wbump[i] ?? -9) < 0.4 ? Math.sin(t * 50) * 4 : 0) + (warn ? Math.sin(t * 30) * 1.5 : 0);
  ctx.save(); ctx.translate(w.x + shake, y); ctx.scale(1, awake ? 1 : 1 + Math.sin(t * 2) * 0.03);
  if (img) { const fw = img.width / 4, fr = awake ? 3 : warn ? 2 : Math.floor(t * 1.2) % 2; ctx.drawImage(img, fr * fw, 0, fw, img.height, -130, -173 * 240 / 256, 260, 173); }
  else {
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 2, 100, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8a2b'; ctx.beginPath(); ctx.ellipse(10, -50, 98, 50, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.ellipse(0, -28, 66, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = awake ? '#fff' : '#3c2357'; ctx.beginPath(); ctx.arc(-82, -74, awake ? 10 : 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (awake) { ctx.fillStyle = '#ff4a3a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.font = '700 54px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('!', w.x - 60, y - 150); ctx.fillText('!', w.x - 60, y - 150); }
  else if (warn) { ctx.fillStyle = 'rgba(255,230,120,.95)'; ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 4; ctx.font = '700 44px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('?', w.x - 60, y - 150); ctx.fillText('?', w.x - 60, y - 150); }
  else { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '700 28px Fredoka'; ctx.textAlign = 'center'; for (let k = 0; k < 3; k++) { const q2 = (t * 0.6 + k / 3) % 1; ctx.globalAlpha = 1 - q2; ctx.fillText('z', w.x - 70 + q2 * 50, y - 120 - q2 * 70); } ctx.globalAlpha = 1; }
}
// ---------- Heißluftballon und Langhals ----------
const BL = { cell: 320, h: 448, foot: 432, rim: 336 }; // Bildmaße in Pixeln
const balloonScale = () => Math.min(0.68, (L.gap - 20) / 424); // Einheiten pro Pixel; bei 5 Etagen etwas kleiner
function drawBalloon(bl, i, t, front) {
  const b = balloonAt(lv, bl, st.clock - st.bs[i].t0, st.bs[i].end), img = pic('heissluftballon'), s = balloonScale();
  const bob = !b.moving ? Math.sin(t * 2 + i) * 3 : Math.sin(t * 3) * 2, x = b.x - BL.cell * s / 2, y = b.y - BL.foot * s + bob;
  if (img) {
    if (front) { ctx.drawImage(img, b.fire ? BL.cell : 0, BL.rim, BL.cell, BL.h - BL.rim, x, y + BL.rim * s, BL.cell * s, (BL.h - BL.rim) * s); return; }
    if (b.fire) { const g = ctx.createRadialGradient(b.x, y + 300 * s, 2, b.x, y + 300 * s, 34 + Math.sin(t * 25) * 4); g.addColorStop(0, 'rgba(255,230,120,.95)'); g.addColorStop(1, 'rgba(255,140,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, y + 300 * s, 40, 0, Math.PI * 2); ctx.fill(); }
    ctx.drawImage(img, b.fire ? BL.cell : 0, 0, BL.cell, BL.h, x, y, BL.cell * s, BL.h * s);
  } else { // Platzhalter
    if (front) { ctx.fillStyle = '#b8793a'; rr(ctx, b.x - 58, b.y - 48 + bob, 116, 48, 10); ctx.fill(); return; }
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.ellipse(b.x, b.y - 150 + bob, 68, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x - 40, b.y - 100 + bob); ctx.lineTo(b.x - 50, b.y - 48 + bob); ctx.moveTo(b.x + 40, b.y - 100 + bob); ctx.lineTo(b.x + 50, b.y - 48 + bob); ctx.stroke();
    ctx.fillStyle = '#b8793a'; rr(ctx, b.x - 58, b.y - 48 + bob, 116, 48, 10); ctx.fill();
  }
  if (front || st.fly >= 0 || b.moving) return;
  // Hinweis-Stern: am Ballon zum Einsteigen, am leeren Ende zum Rufen (mit Pfeil, in welche Richtung man zieht)
  for (const end of [0, 1]) {
    const fe = end ? bl.f + bl.up : bl.f, xe = end ? bl.to : bl.x;
    if (st.f !== fe || Math.abs(st.x - xe) > 260) continue;
    const ye = L.ys[fe], here = b.end === end, sy = here ? y - 16 : ye - 215;
    ctx.globalAlpha = (here ? 0.6 : 0.4) + Math.sin(t * 5) * 0.3; ctx.fillStyle = '#fff2a8'; star(xe, sy + Math.sin(t * 3) * 4, 12, t);
    if (!here) { ctx.font = '700 30px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(end ? '⬇' : '⬆', xe + 32, sy + 12); }
    ctx.globalAlpha = 1;
  }
}
// Langhals: Maße im Brückenbild (Pixel). Die Posen im Sheet stehen 1000 px weiter links, gleiche Größe.
const NB = { feet: 323, top: 100, pivot: 1090, chest: 1110, neckL: 230, neckR: 1080, headC: 110, headBot: 165, pose: 1000, cell: 512, cfoot: 496 };
function neckGeo(nk) { // in Blickrichtung links (Körper rechts); side -1 wird beim Zeichnen gespiegelt
  const k = Math.min(1, (L.gap - 45) / 230), u = 0.49 * k, y = L.ys[nk.f], X = (p) => nk.b + 8 + (p - NB.chest) * u;
  const px = X(NB.pivot), hp = (NB.feet - NB.top) * u, hh = (NB.headBot - NB.top) * u, hx = nk.a - 50;
  const D = px - hx, drop = hp - hh;
  const bx = (nk.side || 1) > 0 ? X(1300) : nk.a + nk.b - X(1300);
  return { k, u, y, X, px, hp, hh, hx, D, th: Math.atan2(drop, D), Lh: Math.hypot(D, drop), bx };
}
// Höhe über der Plattform, wenn der Dino über einen abgelegten Hals läuft
function liftAt(f, x) {
  let h = 0;
  (lv.necks || []).forEach((nk, i) => {
    if (nk.f !== f || !neckOpen(st, i)) return;
    const g = neckGeo(nk), xx = (nk.side || 1) > 0 ? x : nk.a + nk.b - x, x0 = g.hx - 40, x3 = nk.b + 50;
    if (xx <= x0 || xx >= x3) return;
    h = Math.max(h, xx < g.hx ? g.hh * (xx - x0) / 40 : xx <= g.px ? g.hh + (g.hp - g.hh) * (xx - g.hx) / g.D : g.hp * (1 - (xx - g.px) / (x3 - g.px)));
  });
  return h - (h > 0 ? 4 : 0);
}
function drawNeck(nk, i, t) {
  const g = neckGeo(nk), side = nk.side || 1, k = st.nfed[i] >= 0 ? st.clock - st.nfed[i] : -1, img = pic('langhals-bruecke'), poses = pic('langhals');
  ctx.save(); if (side < 0) { ctx.translate(nk.a + nk.b, 0); ctx.scale(-1, 1); }
  if (k < 0 || k < 72) { // steht: traurig, frisst, freut sich
    const fr = k < 0 ? 0 : k < 48 ? 1 : 2, breathe = k < 0 ? Math.sin(t * 2) * 0.015 : 0;
    if (poses) { ctx.translate(g.X(NB.pose + NB.cell / 2), g.y); ctx.scale(1, 1 + breathe); ctx.drawImage(poses, fr * NB.cell, 0, NB.cell, NB.cell, -NB.cell / 2 * g.u, -NB.cfoot * g.u, NB.cell * g.u, NB.cell * g.u); }
    else { ctx.fillStyle = '#7cc94a'; ctx.beginPath(); ctx.ellipse(nk.b + 110, g.y - 50 * g.k, 90 * g.k, 50 * g.k, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 34 * g.k; ctx.strokeStyle = '#7cc94a'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(nk.b + 60, g.y - 70 * g.k); ctx.lineTo(nk.b + 30, g.y - 210 * g.k); ctx.stroke(); }
    ctx.restore();
    if (k < 0 && st.f === nk.f && Math.abs(st.x - g.bx) < 380) { // Denkblase: Ich hätte gern ein Blatt
      const bx = side > 0 ? nk.b - 75 : nk.a + 75, by = g.y - 185 * g.k + Math.sin(t * 2) * 4;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(bx, by, 46, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const [cx, cy, r] of [[bx + side * 30, by + 42, 9], [bx + side * 42, by + 60, 5]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      drawLeaf(bx, by + 2, 1);
    }
    return;
  }
  const q = clamp((k - 72) / 18, 0, 1), e = q * q * (3 - 2 * q), rot = 1.1 * (1 - e) - g.th * e;
  if (img) {
    const u = g.u, slice = Math.max(10, g.Lh - (NB.neckL - NB.headC) * u), sw = slice / u;
    ctx.save(); ctx.translate(g.px, g.y - g.hp); ctx.rotate(rot);
    ctx.drawImage(img, NB.pivot - sw, 0, sw + 24, img.height, -slice, -NB.top * u, (sw + 24) * u, img.height * u);
    ctx.drawImage(img, 0, 0, NB.neckL + 2, img.height, -slice - NB.neckL * u, -NB.top * u, (NB.neckL + 2) * u, img.height * u);
    ctx.restore();
    ctx.drawImage(img, NB.neckR, 0, img.width - NB.neckR, img.height, g.X(NB.neckR), g.y - NB.feet * u, (img.width - NB.neckR) * u, img.height * u);
  } else {
    ctx.save(); ctx.translate(g.px, g.y - g.hp); ctx.rotate(rot); ctx.fillStyle = '#7cc94a'; rr(ctx, -g.Lh - 40, -4, g.Lh + 60, 36 * g.k, 16); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#7cc94a'; ctx.beginPath(); ctx.ellipse(nk.b + 110, g.y - 50 * g.k, 90 * g.k, 50 * g.k, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// ---------- Baumhöhle, Felsbrocken, Druckplatte, Rankentor, Laterne, Nacht ----------
const HOLE_COL = ['#3f9bff', '#ff4a3a', '#ffcc2a'];
function drawHole(h, i, t) {
  const img = pic('baumhoehle'), w = 170, k = w / 384, y = L.ys[h.f];
  if (img) ctx.drawImage(img, h.c * 384, 0, 384, 384, h.x - w / 2, y - 368 * k + 6, w, w);
  else { ctx.fillStyle = '#8a5a2c'; rr(ctx, h.x - 70, y - 120, 140, 124, 30); ctx.fill(); ctx.fillStyle = '#2b1609'; ctx.beginPath(); ctx.ellipse(h.x, y - 52, 40, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = HOLE_COL[h.c]; ctx.lineWidth = 8; ctx.stroke(); }
  // Funkeln in der Höhlenfarbe, damit man die Paare erkennt
  ctx.globalAlpha = 0.5 + Math.sin(t * 3 + i) * 0.3; ctx.fillStyle = HOLE_COL[h.c];
  for (let k2 = 0; k2 < 3; k2++) { const a = t * 1.5 + k2 * 2.1 + i; star(h.x + Math.cos(a) * 62, y - 70 + Math.sin(a) * 40, 6, a); }
  ctx.globalAlpha = 1;
  if (st.f === h.f && st.hole < 0 && st.fly < 0 && Math.abs(st.x - h.x) < 120) { ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3; ctx.fillStyle = '#fff2a8'; star(h.x, y - 160 + Math.sin(t * 3) * 4, 12, t); ctx.globalAlpha = 1; }
}
function drawRock(R, i) {
  const r = st.rk[i], y = L.ys[R.f], img = pic('felsbrocken'), d = 2 * C.rockR + 14, cy = r.st === 2 ? y + 22 : y - C.rockR + 4;
  ctx.save(); ctx.translate(r.x, cy); ctx.rotate((r.x - R.x) / C.rockR);
  if (img) ctx.drawImage(img, -d / 2, -d / 2, d, d);
  else { ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.arc(0, 0, C.rockR, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#5a5a5a'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#7cc94a'; ctx.beginPath(); ctx.arc(-10, -30, 14, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function drawPlate(pl, i) {
  const img = pic('druckplatte'), down = plateDown(st.rk, i), y = L.ys[pl.f], w = 112, h = w / 2;
  if (img) ctx.drawImage(img, down ? 192 : 0, 0, 192, 96, pl.x - w / 2, y - 90 / 96 * h + 10, w, h);
  else { ctx.fillStyle = down ? '#ffd23f' : '#a8763f'; rr(ctx, pl.x - 46, y - (down ? 4 : 12), 92, down ? 10 : 18, 8); ctx.fill(); }
}
function drawGate(g, i, t) {
  const img = pic('rankentor'), open = gateOpen(lv, st.rk, i), y = L.ys[g.f], w = 160, h = w * 1.5, q = open ? clamp((t - (gateAt[i] ?? -9)) / 0.6, 0, 1) : 0;
  if (img) {
    if (q < 1) { ctx.globalAlpha = 1 - q; ctx.drawImage(img, 0, 0, 256, 384, g.x - w / 2, y - 368 / 384 * h + 6, w, h); }
    if (open) { ctx.globalAlpha = q; ctx.drawImage(img, 256, 0, 256, 384, g.x - w / 2, y - 368 / 384 * h + 6, w, h); }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#7b4720'; for (const dx of [-50, 50]) { rr(ctx, g.x + dx - 9, y - 190, 18, 194, 6); ctx.fill(); }
    if (!open) { ctx.strokeStyle = '#3f9a2e'; ctx.lineWidth = 10; ctx.beginPath(); for (let yy = y - 170; yy < y; yy += 34) { ctx.moveTo(g.x - 45, yy); ctx.quadraticCurveTo(g.x, yy + 20, g.x + 45, yy); } ctx.stroke(); }
  }
}
function drawLamp(o, i, t) {
  const img = pic('laterne'), lit = st.lit[i], y = L.ys[o.f], h = 130, w = h * 0.75;
  if (lit) { const g = ctx.createRadialGradient(o.x, y - 85, 4, o.x, y - 85, 70 + Math.sin(t * 4 + i) * 6); g.addColorStop(0, 'rgba(255,236,140,.75)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, y - 85, 80, 0, Math.PI * 2); ctx.fill(); }
  if (img) ctx.drawImage(img, lit ? 192 : 0, 0, 192, 256, o.x - w / 2, y - 240 / 256 * h + 4, w, h);
  else { ctx.fillStyle = '#7b4720'; ctx.fillRect(o.x - 5, y - 60, 10, 60); ctx.fillStyle = lit ? '#ffe36a' : '#b9c3c9'; rr(ctx, o.x - 22, y - 112, 44, 52, 8); ctx.fill(); }
}
// Nacht: alles leicht abdunkeln, hell bleiben ein Kreis um den Dino, angezündete Laternen und ein Schimmer an Tür und Höhlen
let darkCv = null;
function drawNight(t) {
  darkCv ??= document.createElement('canvas');
  if (darkCv.width !== cv.width || darkCv.height !== cv.height) { darkCv.width = cv.width; darkCv.height = cv.height; }
  const c = darkCv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, darkCv.width, darkCv.height);
  c.fillStyle = 'rgba(8,12,40,.74)'; c.fillRect(0, 0, darkCv.width, darkCv.height);
  world(c); c.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const g = c.createRadialGradient(x, y, r * 0.35, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const p = playerPos(); hole(p.x, p.y - 80, 260);
  (lv.lamps || []).forEach((o, i) => { const q = st.lit[i] ? clamp((now - (litAt[i] ?? -9)) / 0.7, 0, 1) : 0; hole(o.x, L.ys[o.f] - 90, 70 + 250 * q + Math.sin(t * 3 + i) * 4); });
  (lv.holes || []).forEach((h) => hole(h.x, L.ys[h.f] - 60, 90));
  hole(lv.door.x, L.ys[lv.floors.length - 1] - 90, 120);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(darkCv, 0, 0); ctx.restore(); world();
  // wartende Freunde leuchten als Herz, damit man weiß, wohin
  for (const i of [0, 1, 2]) if (!st.got[i]) { const o = lv.friends[i]; ctx.globalAlpha = 0.75 + Math.sin(t * 4 + i) * 0.2; ctx.fillStyle = FRIEND[i].body; heart(o.x, L.ys[o.f] - 140 + Math.sin(t * 3 + i) * 6, 13); ctx.globalAlpha = 1; }
}
// ---------- Winter: Aufzug, Geschenk, Schneefall ----------
const liftY = (li) => L.ys[li.f] + (L.ys[li.f + li.up] - L.ys[li.f]) * liftPos(li, st.clock);
const LF = { w: 320, h: 384, foot: 368, rim: 290, s: 0.6 };
function drawLift(li, i, t, front) {
  const img = pic('aufzug'), y = liftY(li), s = Math.min(LF.s, (L.gap - 60) / 400), x0 = li.x - LF.w * s / 2, y0 = y - LF.foot * s + 6;
  if (front) { if (img) ctx.drawImage(img, 0, LF.rim, LF.w, LF.h - LF.rim, x0, y0 + LF.rim * s, LF.w * s, (LF.h - LF.rim) * s); return; }
  // Liane vom Ast über der obersten Etage bis zum Ring
  const top = L.ys[li.f + li.up] - L.gap * 0.85;
  ctx.strokeStyle = '#6b8a2a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(li.x, top); ctx.quadraticCurveTo(li.x + Math.sin(t * 1.3 + i) * 6, (top + y0) / 2, li.x, y0 + 8); ctx.stroke();
  ctx.fillStyle = '#8fd66a'; for (let yy = top + 30; yy < y0; yy += 60) { ctx.beginPath(); ctx.ellipse(li.x + ((yy / 60) % 2 ? 9 : -9), yy, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#7b4720'; rr(ctx, li.x - 40, top - 10, 80, 14, 7); ctx.fill();
  if (img) ctx.drawImage(img, x0, y0, LF.w * s, LF.h * s);
  else { ctx.fillStyle = '#c98a45'; rr(ctx, li.x - 70, y - 60, 140, 60, 14); ctx.fill(); }
  // Hinweis: unten im Korb warten
  if (st.lift < 0 && liftDock(li, st.clock) === -1 && st.f === li.f && Math.abs(st.x - li.x) < 260) { ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3; ctx.fillStyle = '#fff2a8'; star(li.x, y0 - 24 + Math.sin(t * 3) * 4, 12, t); ctx.globalAlpha = 1; }
}
function drawShroom(sh, i, t) {
  const img = pic('springpilz'), y = L.ys[sh.f], squash = st.jump === i && st.jp < 12, w = 130;
  if (img) ctx.drawImage(img, squash ? 256 : 0, 0, 256, 256, sh.x - w / 2, y - 240 / 256 * w + 6, w, w);
  else { ctx.fillStyle = '#f3dcb0'; rr(ctx, sh.x - 18, y - 50, 36, 50, 8); ctx.fill(); ctx.fillStyle = '#e8352a'; ctx.beginPath(); ctx.ellipse(sh.x, y - 50, 60, squash ? 22 : 34, 0, Math.PI, 0); ctx.fill(); }
  // Hinweis: hier hochdrücken, Pfeil zeigt die Landestelle
  if (st.jump < 0 && st.ladder < 0 && st.f === sh.f && Math.abs(st.x - sh.x) < 160) {
    ctx.globalAlpha = 0.55 + Math.sin(t * 5) * 0.3; ctx.fillStyle = '#fff2a8'; star(sh.x, y - 150 + Math.sin(t * 3) * 5, 12, t);
    const tx = sh.to, ty = L.ys[sh.f + 1] - 40; ctx.strokeStyle = '#fff2a8'; ctx.lineWidth = 5; ctx.setLineDash([10, 12]); ctx.beginPath(); ctx.moveTo(sh.x, y - 170); ctx.quadraticCurveTo((sh.x + tx) / 2, ty - 80, tx, ty); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
}
function drawPads(pd, i, t) {
  const img = pic('seerose'), y = L.ys[pd.f], n = padCount(pd), pw = (pd.b - pd.a) / n, w = Math.min(140, pw * 1.3), h = w / 2;
  const here = st.f === pd.f && st.jump < 0 && st.ladder < 0 ? pondAt(lv, st.f, st.x) === i : false, cur = here ? padAt(pd, st.x) : -1;
  for (let k = 0; k < n; k++) {
    const sink = k === cur ? Math.min(1, st.padT / C.sink) : 0, x = pd.a + pw * (k + 0.5), bob = Math.sin(t * 2 + k * 1.7) * 2 + sink * 10;
    if (k === cur && st.stun > 0) continue; // untergetaucht
    if (img) ctx.drawImage(img, sink > 0.5 ? 256 : 0, 0, 256, 128, x - w / 2, y - 124 / 128 * h + 6 + bob, w, h);
    else { ctx.fillStyle = '#6cc04a'; ctx.beginPath(); ctx.ellipse(x, y + bob, w / 2, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    if (sink > 0.5 && st.stun <= 0) { ctx.globalAlpha = 0.5 + Math.sin(t * 12) * 0.4; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + w / 2 - 6, y - 8 + bob, 5, 0, Math.PI * 2); ctx.arc(x - w / 2 + 6, y - 6 + bob, 4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  }
}
function drawGift(t) {
  const g = lv.gift, img = pic(lv.beach ? 'muschel' : 'geschenk'), y = L.ys[g.f] - 34 + Math.sin(t * 2.5) * 4, w = 58;
  ctx.globalAlpha = 0.5 + Math.sin(t * 4) * 0.3; ctx.fillStyle = '#fff6b0';
  for (let k = 0; k < 3; k++) { const a = t * 1.8 + k * 2.1; star(g.x + Math.cos(a) * 40, y + Math.sin(a) * 26, 5, a); }
  ctx.globalAlpha = 1;
  if (img) ctx.drawImage(img, g.x - w / 2, y - w / 2, w, w);
  else { ctx.fillStyle = '#e8352a'; rr(ctx, g.x - 22, y - 18, 44, 40, 6); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(g.x - 5, y - 18, 10, 40); }
}
function drawSnow(t) {
  const y0 = top(), y1 = bottom(), hgt = y1 - y0;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let k = 0; k < 46; k++) {
    const sp = 40 + (k * 37) % 50, r = 2 + (k % 3), x = ((k * 197.3) % 1000 + Math.sin(t * 0.8 + k) * 22 + t * 12) % 1000 - 50, y = y0 + ((k * 311.7) % hgt + t * sp) % hgt;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}
function drawLeaf(x, y, s) {
  const img = pic('blatt');
  if (img) { ctx.drawImage(img, x - 30 * s, y - 30 * s, 60 * s, 60 * s); return; }
  ctx.fillStyle = '#5cc93a'; ctx.beginPath(); ctx.ellipse(x, y, 24 * s, 13 * s, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a8a24'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x - 18 * s, y + 12 * s); ctx.lineTo(x + 16 * s, y - 10 * s); ctx.stroke();
}
function drawHouse(t, f) {
  const y = L.ys[f], dx = lv.door.x, hx = clamp(dx, 175, 725), open = gotAll(st), img = pic('baumhaus');
  if (img) { const k = 380 / 640; ctx.save(); ctx.beginPath(); ctx.rect(dx - 200, y - 300, 400, 304); ctx.clip(); ctx.drawImage(img, dx - 320 * k, y - 388 * k, 640 * k, 480 * k); ctx.restore(); }
  else {
    ctx.fillStyle = '#b77a3f'; rr(ctx, hx - 150, y - 200, 300, 200, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,20,.4)'; ctx.lineWidth = 3; for (let yy = y - 170; yy < y; yy += 32) { ctx.beginPath(); ctx.moveTo(hx - 148, yy); ctx.lineTo(hx + 148, yy); ctx.stroke(); }
    ctx.fillStyle = '#c4462f'; ctx.beginPath(); ctx.moveTo(hx - 185, y - 190); ctx.lineTo(hx, y - 300); ctx.lineTo(hx + 185, y - 190); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a3424'; ctx.fillRect(hx - 185, y - 196, 370, 12);
    const wx = dx > hx ? hx - 95 : hx + 95; ctx.fillStyle = '#ffe08a'; rr(ctx, wx - 26, y - 160, 52, 46, 8); ctx.fill(); ctx.strokeStyle = '#6b3d17'; ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.moveTo(wx, y - 160); ctx.lineTo(wx, y - 114); ctx.stroke();
    ['#ff8fa8', '#ffd23f', '#3fc9bd', '#8fd66a', '#ff9a1f'].forEach((c, k) => { const px = hx - 150 + k * 66; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(px, y - 210); ctx.lineTo(px + 40, y - 210); ctx.lineTo(px + 20, y - 182 + Math.sin(t * 3 + k) * 3); ctx.fill(); });
  }
  // Tür
  const shake = t - lockedAt < 0.6 ? Math.sin(t * 60) * 5 : 0, doorImg = pic('tuer');
  if (doorImg) { const fw = doorImg.width / 2, w = 84, h = w * doorImg.height / fw; ctx.drawImage(doorImg, open ? fw : 0, 0, fw, doorImg.height, dx - w / 2 + shake, y - h + 3, w, h); }
  else {
    ctx.fillStyle = open ? '#ffd56a' : '#6b3d17'; rr(ctx, dx - 44 + shake, y - 124, 88, 124, 40); ctx.fill();
    if (open) { const g = ctx.createRadialGradient(dx, y - 60, 5, dx, y - 60, 90); g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dx, y - 60, 90, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#8a5326'; rr(ctx, dx - 34 + shake, y - 112, 68, 108, 30); ctx.fill(); ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.arc(dx + 22 + shake, y - 56, 6, 0, Math.PI * 2); ctx.fill(); }
  }
  // Plätze für die drei Freunde über der Tür
  const sy = pic('baumhaus') ? y - 252 : y - 150;
  if (pic('baumhaus')) { ctx.fillStyle = 'rgba(70,38,14,.9)'; rr(ctx, dx - 56, sy - 20, 112, 40, 20); ctx.fill(); ctx.strokeStyle = '#d9a35f'; ctx.lineWidth = 3; ctx.stroke(); }
  for (let k = 0; k < 3; k++) {
    const cx = dx - 32 + k * 32, cy = sy, on = st.got[k];
    ctx.fillStyle = on ? FRIEND[k].body : 'rgba(255,255,255,.35)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    if (!on) ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(cx, cy, 12 * (t - lockedAt < 0.6 && !on ? 1.25 : 1), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  }
}
function drawFlag(x, y, t) { ctx.strokeStyle = '#6b3d17'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 80); ctx.stroke(); ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.moveTo(x, y - 80); ctx.lineTo(x + 40, y - 70 + Math.sin(t * 8) * 4); ctx.lineTo(x, y - 58); ctx.fill(); }

// ---------- Figuren ----------
function drawHero(t) {
  if (mode === 'win' || mode === 'done') { const q = clamp((now - winAt - 1.0) / 0.6, 0, 1); ctx.globalAlpha = 1 - q; }
  const p = playerPos(), stun = st.stun > 0;
  if (stun && now - splashAt < 1.2) { p.y += 26; ctx.globalAlpha *= 0.6; } // halb im Teich
  const holds = st.carry >= 0 || st.leaf >= 0;
  const pose = stun ? 'dizzy' : p.sliding || p.flying || st.skid ? 'cheer' : p.climb ? 'climb' : mode === 'win' ? 'cheer' : st.speed > 0 ? 'walk' : holds ? 'carry' : 'idle';
  const ph = p.climb ? st.p * L.gap / 40 : t;
  dino(p.x, p.y, { c: HERO, face: p.sliding ? p.face : st.face, pose: st.pushing ? 'walk' : pose, ph, s: p.lifting ? 0.8 : p.flying ? 1.2 * balloonScale() : p.scale ?? 1 });
  if (st.carry >= 0 && !p.climb) drawFruit(p.x, p.y - 150 + Math.sin(t * 6) * 3, 0.95);
  else if (st.carry >= 0) drawFruit(p.x + 34, p.y - 70, 0.8);
  if (st.leaf >= 0) drawLeaf(p.x + (p.climb ? 34 : 0), p.y - (p.climb ? 70 : 150) + Math.sin(t * 6) * 3, p.climb ? 0.8 : 0.95);
  if (stun) { const word = now - splashAt < 1.2 ? 'Platsch!' : 'Bonk!'; ctx.font = '700 34px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#5a3416'; ctx.strokeText(word, p.x, p.y - 175); ctx.fillStyle = '#fff'; ctx.fillText(word, p.x, p.y - 175); }
  if (stun && !pic('dino-held')) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = '#ffe14d'; star(p.x + Math.cos(a) * 40, p.y - 140 + Math.sin(a) * 12, 10, a); }
  ctx.globalAlpha = 1;
}
function drawWaiting(i, t) {
  const o = lv.friends[i], y = L.ys[o.f];
  dino(o.x, y, { c: FRIEND[i], face: st.x < o.x && st.f === o.f ? -1 : 1, pose: 'wave', ph: t + i, s: 0.72 });
  ctx.globalAlpha = 0.85 + Math.sin(t * 4 + i) * 0.15; const hy = y - 140 + Math.sin(t * 3 + i) * 6, fxi = pic('effekte'); if (fxi) ctx.drawImage(fxi, 256, 0, 128, 128, o.x - 15, hy - 15, 30, 30); else { ctx.fillStyle = '#ff6f91'; heart(o.x, hy, 14); } ctx.globalAlpha = 1;
}
function drawFollower(i, k, t) {
  const idx = trail.length - 1 - (k + 1) * 11, p = trail[Math.max(0, idx)] || playerPos();
  let x = p.x, y = p.y, alpha = 1;
  if (st.hole >= 0) return; // stecken mit in der Höhle
  if (st.fly >= 0 || st.lift >= 0) { const h = playerPos(); dino(h.x + (k ? 40 : -40), h.y, { c: FRIEND[i], face: k ? -1 : 1, pose: 'cheer', ph: t + k, s: 0.5 }); return; } // fliegen im Korb mit
  if (idx < 0 && !p.climb) x -= (k + 1) * 30 * st.face; // nach Rücksetzer dicht beieinander
  if (mode === 'win' || mode === 'done') { const q = clamp((now - winAt - k * 0.22) / 0.7, 0, 1); x += (lv.door.x - x) * q; alpha = 1 - clamp((now - winAt - k * 0.22 - 0.6) / 0.3, 0, 1); }
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  const moving = st.speed > 0 || st.climbing || mode === 'win';
  dino(x, y, { c: FRIEND[i], face: p.face || 1, pose: p.climb ? 'climb' : moving ? 'walk' : 'idle', ph: p.climb ? (y / 40) : t + k * 0.3, s: 0.72 });
  ctx.globalAlpha = 1;
}
// Ein Dino: Bild aus dem Sprite-Sheet oder Platzhalter-Zeichnung. Füße bei (x, y), Blick nach rechts (face 1) oder links.
const FRAMES = { hero: { idle: [0, 1], walk: [2, 3, 4, 5, 6, 7], climb: [8, 9, 10, 11], cheer: [12, 13], dizzy: [14], carry: [15], wave: [0, 1] },
  friend: { wave: [0, 1], idle: [0], walk: [2, 3], climb: [4, 5], cheer: [6, 7], carry: [0], dizzy: [0] } };
function dino(x, y, o) {
  const img = pic(o.c.sheet);
  if (img) {
    const hero = o.c === HERO, cols = hero ? 8 : 4, cell = img.width / cols, list = FRAMES[hero ? 'hero' : 'friend'][o.pose] || [0];
    const speed = o.pose === 'walk' ? (hero ? 10 : 6) : o.pose === 'climb' ? 1 : 2.5, f = list[Math.floor(Math.abs(o.ph) * speed) % list.length];
    const size = 196 * (hero ? 1 : 1 / 0.72) * o.s, foot = size * 240 / 256;
    ctx.save(); ctx.translate(x, y); if (o.face < 0 && o.pose !== 'climb') ctx.scale(-1, 1);
    ctx.drawImage(img, (f % cols) * cell, Math.floor(f / cols) * cell, cell, cell, -size / 2, -foot, size, size); ctx.restore(); return;
  }
  const c = o.c, s = o.s;
  ctx.save(); ctx.translate(x, y); ctx.scale(o.face < 0 ? -s : s, s);
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(0, 2, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (o.pose === 'climb') { climbPose(c, o.ph); ctx.restore(); return; }
  const walk = o.pose === 'walk' ? Math.sin(o.ph * 12) : 0;
  const bob = o.pose === 'walk' ? -Math.abs(walk) * 5 : o.pose === 'cheer' ? -Math.abs(Math.sin(o.ph * 8)) * 16 : o.pose === 'wave' ? -Math.abs(Math.sin(o.ph * 3)) * 8 : Math.sin(o.ph * 2.5) * 1.5;
  ctx.translate(0, bob);
  const E = (x0, y0, rx, ry, col, rot = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x0, y0, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); };
  // Schwanz, Beine
  ctx.fillStyle = c.body; ctx.beginPath(); ctx.moveTo(-28, -64); ctx.quadraticCurveTo(-72, -56, -84, -22); ctx.quadraticCurveTo(-52, -28, -22, -30); ctx.fill();
  for (const [lx, d] of [[-16, walk], [16, -walk]]) { ctx.fillStyle = c.dark; rr(ctx, lx - 9 + d * 7, -30 - Math.max(0, d) * 6, 18, 30, 8); ctx.fill(); }
  // Rücken-Merkmal je Figur (Form unterscheidet die Freunde auch ohne Farbe)
  if (c === HERO) { ctx.fillStyle = c.dark; for (let k = 0; k < 4; k++) { const bx = -24 + k * 15; ctx.beginPath(); ctx.moveTo(bx - 7, -76 + k * 2); ctx.lineTo(bx, -92 + k * 2); ctx.lineTo(bx + 7, -76 + k * 2); ctx.fill(); } }
  if (c.plates) { ctx.fillStyle = c.plates; for (let k = 0; k < 4; k++) { const bx = -30 + k * 17; ctx.beginPath(); ctx.moveTo(bx - 10, -74); ctx.lineTo(bx, -98 + Math.abs(k - 1.5) * 6); ctx.lineTo(bx + 10, -74); ctx.fill(); } }
  E(0, -50, 40, 32, c.body); E(8, -42, 25, 20, c.belly);
  if (c === FRIEND[2]) for (const [sx, sy] of [[-18, -64], [-4, -72], [-24, -46], [12, -66]]) E(sx, sy, 5, 5, c.dark);
  // Kopf
  if (c === FRIEND[0]) { E(14, -98, 24, 26, c.dark, -0.4); ctx.fillStyle = '#fff4d6'; for (const [hx, hy] of [[30, -122], [50, -116]]) { ctx.beginPath(); ctx.moveTo(hx - 5, hy + 10); ctx.lineTo(hx + 4, hy - 8); ctx.lineTo(hx + 7, hy + 10); ctx.fill(); } }
  E(30, -90, 30, 27, c.body); E(54, -82, 19, 14, c.body); E(52, -76, 14, 7, c.belly);
  if (o.pose === 'dizzy') { ctx.strokeStyle = '#2b1a0c'; ctx.lineWidth = 3.5; ctx.beginPath(); for (let a = 0; a < 9; a += 0.4) { const r = a * 1.1; ctx.lineTo(38 + Math.cos(a + o.ph * 8) * r, -98 + Math.sin(a + o.ph * 8) * r); } ctx.stroke(); }
  else { E(38, -98, 10, 11, '#fff'); E(41, -97, 5.5, 6.5, '#2b1a0c'); E(43, -100, 2, 2, '#fff'); }
  ctx.strokeStyle = '#2b1a0c'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(54, -80, 9, 0.2, Math.PI * 0.75); ctx.stroke();
  E(26, -80, 6, 4, 'rgba(255,120,140,.45)');
  // Arme
  ctx.strokeStyle = c.dark; ctx.lineWidth = 9;
  const up = o.pose === 'cheer' || o.pose === 'carry' || (o.pose === 'wave' && Math.sin(o.ph * 6) > 0);
  ctx.beginPath(); ctx.moveTo(22, -58); up ? ctx.lineTo(30 + (o.pose === 'wave' ? Math.sin(o.ph * 12) * 6 : 0), -86) : ctx.lineTo(34, -44); ctx.stroke();
  ctx.restore();
}
function climbPose(c, ph) { // Rückenansicht an der Leiter
  const alt = Math.sin(ph * Math.PI), E = (x0, y0, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x0, y0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  ctx.fillStyle = c.body; ctx.beginPath(); ctx.moveTo(-10, -30); ctx.quadraticCurveTo(0, 6, 14, -6); ctx.quadraticCurveTo(8, -24, 10, -30); ctx.fill();
  ctx.strokeStyle = c.dark; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 16, -34); ctx.lineTo(sd * 24, -6 + sd * alt * 8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sd * 22, -70); ctx.lineTo(sd * 30, -104 - sd * alt * 10); ctx.stroke(); }
  E(0, -54, 34, 36, c.body);
  if (c === HERO || c.plates) { ctx.fillStyle = c.plates || c.dark; for (let k = 0; k < 4; k++) { const by = -84 + k * 14; ctx.beginPath(); ctx.moveTo(-8, by + 6); ctx.lineTo(0, by - 8); ctx.lineTo(8, by + 6); ctx.fill(); } }
  if (c === FRIEND[2]) for (const [sx, sy] of [[-14, -60], [10, -44], [6, -70]]) E(sx, sy, 5, 5, c.dark);
  if (c === FRIEND[0]) E(0, -100, 32, 18, c.dark);
  E(0, -96, 26, 24, c.body);
}
function heart(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); ctx.fill(); }
function star(x, y, r, rot = 0) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = rot + k * Math.PI / 5, rr2 = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.fill(); }

// ---------- Start ----------
paintMute(); resize();
openMenu();
requestAnimationFrame(frame);
// Für Browser-Tests: Zustand ablesen (keine Steuerung von außen)
window.__dino = { get state() { return st; }, get mode() { return mode; }, get level() { return levelNo; } };
