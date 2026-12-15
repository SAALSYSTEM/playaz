// Kaperkurs – Oberfläche: Bucht und Schiffe auf der Leinwand, Zielen per Zurückziehen, Abwehr per Antippen,
// Beute, Wetter, Ton und Musik, Werft (Schiffe gegen Dublonen), Tagesfahrt mit geprüfter Rangliste.
import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const KEY = 'kaperkurs.v1', MUTE = 'kaperkurs.muted';
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                      // nur für Tests: keine Wartezeiten
const DEBUG = Q.has('debug');
const IMG = new URL('./img/', import.meta.url).href;
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('de-DE');

// ---------------------------------------------------------------- Spielstand
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let save = E.ladeStand(lies(KEY));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat/voll */ } }
const ZIEL = (() => { const r = parseInt(Q.get('r'), 10); return Number.isFinite(r) && r > 0 && r < 1e8 ? r : 0; })();

// ---------------------------------------------------------------- Bilder
const bild = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; };
const bucht = bild(IMG + 'bucht.webp'), flotte = bild(IMG + 'flotte.webp');
const ok = (im) => im.complete && im.naturalWidth > 0;
for (const im of [bucht, flotte]) im.addEventListener('load', () => { hgFertig = false; schiffeMalen(); });

// ---------------------------------------------------------------- Ton
let muted = lies(MUTE) === '1';
let ac = null, master = null, musikBus = null;
const SND = {
  platsch: '/spiele/fischhafen/platsch.mp3',
  holz: '/spiele/kerkerlauf/sound/kill.mp3',
  crash: '/spiele/neon-coast/ton/crash.mp3',
  horn: '/spiele/letzte-bastion/sound/horn.mp3',
  truhe: '/spiele/kerkerlauf/sound/truhe.mp3',
  muenze: '/spiele/kerkerlauf/sound/muenze.mp3',
  kombo: '/spiele/kerkerlauf/sound/kombo.mp3',
  rekord: '/spiele/kerkerlauf/sound/rekord.mp3',
  fanfare: '/spiele/putt-profi/sound/fanfare.mp3',
  sieg: '/spiele/putt-profi/sound/geschafft.mp3',
  hafen: '/spiele/putt-profi/sound/musik.mp3',
  kampf: '/spiele/kaperkurs/sound/musik.mp3',        // „Pirates Action Loop“ (Pixabay)
  kanone: '/spiele/kaperkurs/sound/kanone.mp3'       // „Powerful Cannon Shot“ (Pixabay)
};
const puffer = {};
function audio() {
  if (muted) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createDynamicsCompressor(); master.connect(ac.destination);
      musikBus = ac.createGain(); musikBus.gain.value = 0; musikBus.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { ac = null; }
  return ac;
}
function ladeTon() {
  const a = audio(); if (!a) return;
  for (const [k, url] of Object.entries(SND)) {
    if (puffer[k] !== undefined) continue;
    puffer[k] = null;
    fetch(url).then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b)).then((d) => { puffer[k] = d; musikStellen(); }).catch(() => { /* ohne diesen Klang */ });
  }
}
function spiele(k, vol = 0.6, rate = 1) {
  const a = audio(); const b = puffer[k]; if (!a || !b) return;
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(master); s.start();
}
let rauschen = null;
function knall(vol = 0.5, tief = 1) {                 // Kanonendonner: Aufnahme, sonst Rauschen durch Tiefpass plus dumpfer Schlag
  const a = audio(); if (!a) return;
  if (puffer.kanone && tief >= 0.75 && tief <= 1.2) { spiele('kanone', Math.min(1, vol * 1.3), tief + Math.random() * 0.06); return; }   // nur Abschüsse, Einschläge bleiben erzeugt
  if (!rauschen) { rauschen = a.createBuffer(1, a.sampleRate * 0.8, a.sampleRate); const d = rauschen.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
  const t = a.currentTime, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  n.buffer = rauschen; f.type = 'lowpass'; f.frequency.setValueAtTime(1400 * tief, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.6);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  n.connect(f).connect(g).connect(master); n.start(t);
  const o = a.createOscillator(), og = a.createGain();
  o.frequency.setValueAtTime(110 * tief, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
  og.gain.setValueAtTime(vol * 0.9, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  o.connect(og).connect(master); o.start(t); o.stop(t + 0.45);
}
function ton(freqs, dauer, typ = 'square', vol = 0.12) {
  const a = audio(); if (!a) return;
  let t = a.currentTime;
  for (const f of freqs) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = typ; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(master); o.start(t); o.stop(t + dauer + 0.02);
    t += dauer * 0.9;
  }
}
const kartaetsche = () => { knall(0.25, 2.4); ton([1400, 900], 0.05, 'square', 0.05); };
function setMuted(m) {
  muted = m; try { localStorage.setItem(MUTE, m ? '1' : '0'); } catch { /* egal */ }
  $('btnSound').setAttribute('aria-pressed', String(!m)); $('btnSound').setAttribute('aria-label', m ? 'Ton einschalten' : 'Ton ausschalten');
  if (!m) ladeTon();
  if (ac) { if (m) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); }
  musikStellen();
}

// Musik: im Hafen „Sun, Sea and Surf“ (Putt-Profi), im Kampf „Pirates Action Loop“, überblendet
const musik = { hafen: null, kampf: null };
function musikStellen() {
  const a = ac; if (!a || muted || SCHNELL) return;
  for (const k of ['hafen', 'kampf']) {
    if (!musik[k] && puffer[k]) {
      const s = a.createBufferSource(), g = a.createGain();
      s.buffer = puffer[k]; s.loop = true; g.gain.value = 0; s.connect(g).connect(musikBus); s.start();
      musik[k] = g;
    }
  }
  const an = save.musik && !document.hidden;
  const kampf = !!(st && !st.over && $('menu').hidden);
  const t = a.currentTime;
  musikBus.gain.setTargetAtTime(an ? (pausiert ? 0.12 : 0.32) : 0, t, 0.3);
  if (musik.hafen) musik.hafen.gain.setTargetAtTime(kampf ? 0 : 0.8, t, 0.6);
  if (musik.kampf) musik.kampf.gain.setTargetAtTime(kampf ? 0.75 : 0, t, 0.6);
}
function setMusik(on) {
  save.musik = on; persist();
  $('btnMusik').setAttribute('aria-pressed', String(on)); $('btnMusik').setAttribute('aria-label', on ? 'Musik ausschalten' : 'Musik einschalten');
  audio(); ladeTon(); musikStellen();
}
const ruettel = (ms) => { try { if (navigator.vibrate && !muted) navigator.vibrate(ms); } catch { /* egal */ } };

// ---------------------------------------------------------------- Helfer
let toastTimer = 0;
function toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }
function zeige(id) { for (const s of ['menu', 'spiel']) $(s).hidden = s !== id; $('btnPause').hidden = id !== 'spiel'; }
let tippArt = '';
function tipp(text, art) { tippArt = text ? art : ''; $('tipp').hidden = !text; if (text) $('tipp').textContent = text; }

// ---------------------------------------------------------------- Hafen (Menü)
let st = null, pausiert = false, modus = 'frei', endeTimer = 0, beuteTimer = 0;
let rekordGemeldet = false, startRekord = 0;
function openMenu() {
  clearTimeout(endeTimer); clearTimeout(beuteTimer);
  st = null; pausiert = false; zielen = null; schussWartet = null;
  zeige('menu'); tipp('');
  $('mRekord').textContent = fmt(save.rekord);
  $('mVersenkt').textContent = fmt(save.versenkt);
  $('mDublonen').textContent = fmt(save.dublonen);
  $('btnPlay').textContent = save.spiele ? 'Neue Fahrt' : 'Leinen los!';
  const heute = E.berlinTag();
  $('tagInfo').textContent = save.tag === heute && save.tagBest ? `Dein Bestwert heute: ${fmt(save.tagBest)} – noch eine Fahrt?` : 'Heute: 9 Duelle, für alle gleich';
  if (ZIEL) { $('ziel').hidden = false; $('ziel').innerHTML = `Herausforderung: Schaffe mehr als <b>${fmt(ZIEL)}</b> Punkte!`; }
  schiffeMalen();
  kontoHinweis('kontoBoxMenu');
  musikStellen();
}

// Werft: Schiffe ansehen, mit Dublonen kaufen (nur Aussehen, kein Vorteil)
let kaufFrage = -1;
function schiffeMalen() {
  const box = $('schiffe'); if (!box) return;
  box.textContent = '';
  E.SCHIFFE.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'schiff';
    const hat = save.schiffe.includes(i);
    if (!hat) b.classList.add('zu');
    b.setAttribute('aria-pressed', String(save.schiff === i));
    b.setAttribute('aria-label', s.name + (hat ? '' : ` – ${s.preis} Dublonen`));
    const c = document.createElement('canvas'); c.width = 112; c.height = 92;
    if (ok(flotte)) { const x = c.getContext('2d'), t = flotte.naturalWidth / 2; x.drawImage(flotte, (i % 2) * t, Math.floor(i / 2) * t, t, t, 10, 0, 92, 92); }
    const sm = document.createElement('small'); sm.textContent = hat ? s.name : `🔒 ${fmt(s.preis)}`;
    b.append(c, sm);
    b.addEventListener('click', () => werft(i));
    box.appendChild(b);
  });
}
function werft(i) {
  if (save.schiffe.includes(i)) { save.schiff = i; persist(); schiffeMalen(); return; }
  const preis = E.SCHIFFE[i].preis;
  if (save.dublonen < preis) { toast(`Dafür brauchst du ${fmt(preis)} Dublonen – du hast ${fmt(save.dublonen)}.`); return; }
  if (kaufFrage !== i) { kaufFrage = i; toast(`„${E.SCHIFFE[i].name}“ für ${fmt(preis)} Dublonen kaufen? Nochmal tippen.`, 3000); return; }
  kaufFrage = -1;
  save.dublonen -= preis; save.schiffe = [...save.schiffe, i].sort(); save.schiff = i; persist();
  audio(); ladeTon(); spiele('truhe', 0.6); toast(`Ahoi! Die ${E.SCHIFFE[i].name} gehört dir.`);
  $('mDublonen').textContent = fmt(save.dublonen);
  schiffeMalen();
}

// ---------------------------------------------------------------- Spiel
let teile = [], popups = [], banner = null, wackel = 0, rueckstoss = 0, letzteSpur = null;
function start(m = 'frei') {
  audio(); ladeTon();
  clearTimeout(endeTimer); clearTimeout(beuteTimer);
  modus = m;
  st = modus === 'tag' ? E.neu(E.berlinTag(), true) : E.neu(Q.has('seed') ? parseInt(Q.get('seed'), 10) | 0 : undefined);
  pausiert = false; teile = []; popups = []; wackel = 0; letzteSpur = null; zielen = null; schussWartet = null;
  startRekord = save.rekord; rekordGemeldet = false; erstKugel = save.spiele < 3;
  zeige('spiel');
  tipp(save.spiele < 3 ? 'Irgendwo hinfassen, zurückziehen und loslassen – wie eine Steinschleuder.' : '', 'zielen');
  for (const d of ['ende', 'beute', 'pause']) if ($(d).open) $(d).close();
  ereignisse();
  hud(true);
  groesse();
  musikStellen();
}

let hudScore = -1;
function hud(alles = false) {
  if (!st) return;
  if (alles || st.score !== hudScore) { hudScore = st.score; $('score').textContent = fmt(st.score); }
  const g = st.g;
  $('hpBar').style.width = Math.max(0, st.hp / st.hpMax * 100) + '%';
  $('hpTxt').textContent = st.hp;
  $('hpBar').parentElement.parentElement.classList.toggle('knapp', st.hp < st.hpMax * 0.3);
  $('gBar').style.width = Math.max(0, g.hp / g.hpMax * 100) + '%';
  $('gTxt').textContent = g.hp;
  $('gName').textContent = g.name;
  $('duellTxt').textContent = (modus === 'tag' ? `Tagesfahrt ${st.duell}/${E.TAG_DUELLE}` : `Duell ${st.duell}`) + ' · Punkte';
  const w = Math.round(Math.abs(st.wind) / 32);
  $('windTxt').textContent = w === 0 ? 'still' : (st.wind > 0 ? '→ ' : '← ') + w;
}

const WETTER_TEXT = { ruhig: '', nebel: 'Nebel zieht auf', sturm: 'Sturm! Der Wind dreht ständig', nacht: 'Nacht über der Bucht' };
function ereignis(e) {
  if (e.t === 'duell') {
    banner = { titel: `Duell ${e.duell}`, name: e.name + (e.boss ? ' · Boss' : ''), unter: e.duell > 1 && (e.duell - 1) % 3 === 0 ? 'Die Flotte kehrt stärker zurück! ' + WETTER_TEXT[e.wetter] : '', life: SCHNELL ? 0 : 2.2 };
    letzteSpur = null;
    if (e.boss || (e.duell > 1 && (e.duell - 1) % 3 === 0)) spiele('horn', 0.45);
  } else if (e.t === 'schuss') {
    knall(0.55); rueckstoss = 1;
    for (let i = 0; i < 10; i++) teil(e.x + 10, e.y, 60 + Math.random() * 120, (Math.random() - 0.3) * 60, 0.7 + Math.random() * 0.5, 14 + Math.random() * 12, 'rauch');
    teil(e.x + 8, e.y, 0, 0, 0.12, 34, 'blitz');
    if (tippArt === 'zielen') tipp('');
  } else if (e.t === 'feuer') {
    knall(0.32, 0.8);
    for (let i = 0; i < 8; i++) teil(e.x - 10, e.y, -60 - Math.random() * 100, (Math.random() - 0.3) * 60, 0.7 + Math.random() * 0.5, 14 + Math.random() * 10, 'rauch');
    teil(e.x - 8, e.y, 0, 0, 0.12, 30, 'blitz');
    if (erstKugel) { erstKugel = false; tipp('Rote Kugel antippen – die Kartätsche holt sie aus der Luft!', 'abwehr'); }
  } else if (e.t === 'abwehr') {
    kartaetsche(); spiele('muenze', 0.25, 1.3);
    teile.push({ x: E.SPIELER_X + 30, y: 150, x2: e.x, y2: e.y, life: 0.18, max: 0.18, typ: 'strahl' });
    for (let i = 0; i < 16; i++) teil(e.x, e.y, (Math.random() - 0.5) * 420, (Math.random() - 0.3) * 360, 0.35 + Math.random() * 0.3, 4 + Math.random() * 4, 'funke');
    popup(e.x, e.y + 40, '+' + e.p, '#FFD21C');
    if (tippArt === 'abwehr') tipp('');
  } else if (e.t === 'abwehrDaneben') {
    kartaetsche();
    teile.push({ x: E.SPIELER_X + 30, y: 150, x2: e.x, y2: e.y, life: 0.15, max: 0.15, typ: 'strahl' });
    teil(e.x, e.y, 0, 0, 0.4, 18, 'rauch');
  } else if (e.t === 'segel') {
    for (let i = 0; i < 6; i++) teil(e.x, e.y, (Math.random() - 0.5) * 200, Math.random() * 150, 0.5, 4, 'gischt');
  } else if (e.t === 'punkte') {
    popup(e.x, e.y + 60, (e.voll ? 'Volltreffer! +' : e.streif ? 'Streifschuss +' : 'Treffer! +') + e.p, e.voll ? '#FFD21C' : e.streif ? '#cfd6e0' : '#fff', e.voll ? 1.25 : e.streif ? 0.85 : 1);
    if (e.serie >= 2 && e.serie % 2 === 0) { const f = E.serienFaktor(e.serie); spiele('kombo', 0.35); popup(e.x, e.y + 60, `Serie ×${String(f).replace('.', ',')}`, '#FF9200', 1.1); }
  } else if (e.t === 'treffer') {
    const klein = e.art === 'brand' || e.art === 'segel' || e.art === 'streif';
    spiele('holz', klein ? 0.2 : 0.6, 0.8 + Math.random() * 0.3);
    if (!klein) { knall(0.3, 0.6); wackel = Math.max(wackel, e.art === 'voll' ? 0.45 : 0.25); }
    const n = klein ? 5 : e.art === 'voll' ? 28 : 16;
    for (let i = 0; i < n; i++) teil(e.x, e.y, (Math.random() - 0.5) * 380, Math.random() * 380, 0.4 + Math.random() * 0.5, 5 + Math.random() * 7, i % 3 ? 'splitter' : 'feuer');
  } else if (e.t === 'fass') {
    knall(0.8, 0.7); spiele('crash', 0.4, 0.7); wackel = 0.6;
    for (let i = 0; i < 40; i++) teil(e.x, e.y, (Math.random() - 0.5) * 600, Math.random() * 520, 0.5 + Math.random() * 0.6, 8 + Math.random() * 14, i % 2 ? 'feuer' : 'rauch');
    popup(e.x, e.y + 100, 'Pulverfass! +' + e.p, '#FF9200', 1.2);
  } else if (e.t === 'truhe') {
    spiele('truhe', 0.6); spiele('muenze', 0.4);
    for (let i = 0; i < 18; i++) teil(e.x, e.y + 20, (Math.random() - 0.5) * 300, 200 + Math.random() * 300, 0.8 + Math.random() * 0.4, 7, 'muenze');
    popup(e.x, e.y + 100, 'Schatz! +' + e.p, '#FFD21C', 1.2);
  } else if (e.t === 'getroffen') {
    spiele('crash', 0.55); spiele('holz', 0.4, 0.7); wackel = 0.7; ruettel(40);
    for (let i = 0; i < 18; i++) teil(e.x, e.y, (Math.random() - 0.5) * 380, Math.random() * 360, 0.4 + Math.random() * 0.5, 5 + Math.random() * 7, i % 3 ? 'splitter' : 'feuer');
    popup(e.x, e.y + 80, '−' + e.n, '#ff6b4a', 1.1);
  } else if (e.t === 'platsch') {
    spiele('platsch', e.gegner ? 0.22 : 0.4, 0.9 + Math.random() * 0.3);
    for (let i = 0; i < 14; i++) teil(e.x, 0, (Math.random() - 0.5) * 160, 160 + Math.random() * 260, 0.5 + Math.random() * 0.4, 4 + Math.random() * 5, 'gischt');
    if (e.durch) popup(e.x, 160, 'Durch den Geist!', '#b9ffd9');
  } else if (e.t === 'ungeduldig') {
    toast(`${e.name} wird ungeduldig – feuert schneller!`);
  } else if (e.t === 'wut') {
    spiele('horn', 0.5, 1.15); toast('Goldkrone tobt – sie segelt und lädt schneller!');
  } else if (e.t === 'boe') {
    $('windTxt').parentElement.animate?.([{ transform: 'scale(1.15)' }, { transform: 'none' }], 400);
  } else if (e.t === 'versenkt') {
    spiele('crash', 0.5, 0.6); spiele(e.boss ? 'fanfare' : 'sieg', 0.55);
    for (let i = 0; i < 40; i++) teil(e.x, 40, (Math.random() - 0.5) * 500, Math.random() * 500, 0.6 + Math.random() * 0.7, 8 + Math.random() * 14, i % 2 ? 'feuer' : 'rauch');
    letzterSieg = e;
  } else if (e.t === 'beute') {
    beuteTimer = setTimeout(beuteZeigen, SCHNELL ? 0 : 250);
  } else if (e.t === 'untergang') {
    knall(0.6, 0.5); spiele('crash', 0.6, 0.5); ruettel(120);
  } else if (e.t === 'heimkehr') {
    toast(`Heimkehr! ${e.hp} Leben übrig – +${fmt(e.hp * 5)} Punkte`);
  } else if (e.t === 'ende') {
    ende();
  }
  if (!rekordGemeldet && startRekord > 0 && st.score > startRekord && modus !== 'tag') {
    rekordGemeldet = true; spiele('rekord', 0.5); toast('🏆 Neuer Rekord!');
  }
}
let letzterSieg = null, erstKugel = false;
function ereignisse() { if (!st) return; const ev = st.ev; st.ev = []; for (const e of ev) ereignis(e); }
function tick() {
  if (schussWartet && E.kannSchiessen(st)) { E.schuss(st, schussWartet.vx, schussWartet.vy); schussWartet = null; }
  E.schritt(st);
  ereignisse();
}

// ---------------------------------------------------------------- Beute
const ICON = { kugel: '⚫', lader: '⚡', kart: '🎯', rohr: '🔭', zimmer: '🔨', brand: '🔥', kette: '⛓️', doppel: '💥', brief: '📜' };
function beuteZeigen() {
  if (!st || st.phase !== 'beute') return;
  const e = letzterSieg;
  $('beuteOber').textContent = `Duell ${st.duell} gewonnen`;
  $('beuteTitel').textContent = st.g && E.GEGNER[st.g.art].boss ? 'Goldkrone versenkt!' : 'Wähle deine Beute';
  let txt = e ? `Versenkt +${fmt(e.basis)}` + (e.tempo ? ` · Tempo +${fmt(e.tempo)}` : '') + (e.heil ? ` · Unversehrt +${fmt(e.heil)}` : '') : '';
  txt += ` · +10 Leben (${st.hp}/${st.hpMax}). Als Nächstes: ${E.GEGNER[st.duell % 3].name}.`;
  $('beuteText').textContent = txt;
  const box = $('karten'); box.textContent = '';
  st.wahl.forEach((id, i) => {
    const b = E.BEUTE[id], stufe = (st.stufen[id] || 0) + 1;
    const k = document.createElement('button'); k.type = 'button'; k.className = 'karte';
    const ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = ICON[id] || '★';
    const n = document.createElement('b'); n.textContent = b.name;
    const s = document.createElement('small'); s.textContent = b.text;
    if (b.max > 1 && b.max < 99) { const st2 = document.createElement('i'); st2.textContent = ` · Stufe ${stufe}/${b.max}`; s.appendChild(st2); }
    k.append(ic, n, s);
    k.addEventListener('click', () => waehlen(i));
    box.appendChild(k);
  });
  if (!$('beute').open) $('beute').showModal();
  spiele('truhe', 0.4);
}
function waehlen(i) {
  if (!st || st.phase !== 'beute') return;
  if (E.waehle(st, i)) { $('beute').close(); spiele('muenze', 0.4); ereignisse(); hud(true); last = 0; acc = 0; }
}

// ---------------------------------------------------------------- Ende
function ende() {
  const neuerRekord = st.score > save.rekord;
  save.spiele += 1; save.versenkt += st.versenkt; save.dublonen += st.dublonen;
  save.rekord = Math.max(save.rekord, st.score); save.besteFahrt = Math.max(save.besteFahrt, st.versenkt);
  let melde = null;
  if (modus === 'tag') {
    const vorher = save.tag === st.seed ? save.tagBest : 0;
    if (st.score > vorher) { save.tag = st.seed; save.tagBest = st.score; if (st.score > 0) melde = { v: E.SIM_VERSION, seed: st.seed, zuege: E.kodiere(st.zuege), punkte: st.score }; }
  }
  persist();
  zielen = null; schussWartet = null;
  const s = st;
  endeTimer = setTimeout(() => {
    $('endeTitel').textContent = s.grund === 'geschafft' ? 'Heimkehr!' : s.grund === 'zeit' ? 'Zeit um!' : 'Versenkt!';
    $('endePunkte').textContent = fmt(s.score);
    const quote = s.schuesse ? Math.round(s.treffer / s.schuesse * 100) : 0;
    let txt = `${s.versenkt} ${s.versenkt === 1 ? 'Schiff' : 'Schiffe'} versenkt · ${quote} % Treffer · ${s.voll} Volltreffer · ${s.abwehr} abgewehrt · +${fmt(s.dublonen)} Dublonen.`;
    if (neuerRekord && save.spiele > 1) txt += ' Neuer Rekord!'; else if (!neuerRekord) txt += ` Rekord: ${fmt(save.rekord)}.`;
    if (ZIEL && modus !== 'tag') txt += s.score > ZIEL ? ' Herausforderung geschafft!' : ` Noch ${fmt(ZIEL - s.score + 1)} bis zur Herausforderung.`;
    $('endeText').textContent = txt;
    $('btnRangE').hidden = modus !== 'tag';
    $('endeStatus').hidden = modus !== 'tag';
    if (modus === 'tag') { if (melde) meldeLauf(melde); else zeigeStatus(`Dein Tagesbestwert (${fmt(save.tagBest)} Punkte) steht noch.`); }
    kontoHinweis('kontoBox', neuerRekord);
    if (!$('ende').open) $('ende').showModal();
    musikStellen();
  }, SCHNELL ? 0 : 1500);
}

// ---------------------------------------------------------------- Tagesrangliste (geprüft)
const PS = () => window.PlaySaal, CFG = () => window.PLAYSAAL_CFG || {};
function zeigeStatus(text, gut = false) { const el = $('endeStatus'); el.textContent = text; el.className = 'status' + (gut ? ' ok' : ''); el.hidden = false; }
async function melden(l) {
  const p = PS(); if (!p || !p.online) return { status: 'lokal' };
  if (!(p.hatSitzung && p.hatSitzung())) return { status: 'gast' };
  try {
    const tk = p.token && p.token(); if (!tk) return { status: 'gast' };
    const r = await fetch(CFG().url + '/functions/v1/kaperkurs-lauf', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tk, apikey: CFG().key || '' }, body: JSON.stringify(l) });
    if (r.status === 404) return { status: 'lokal' };
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.verifiziert) return { status: 'verifiziert', platz: j.platz_heute || null, von: j.spieler_heute || null };
    if (r.ok) return { status: 'abgelehnt', grund: j.grund || '' };
    return { status: 'fehler' };
  } catch (e) { return { status: 'fehler' }; }
}
function meldeLauf(l) {
  zeigeStatus('Wird geprüft …');
  melden(l).then((r) => {
    if (r.status === 'verifiziert') zeigeStatus('✓ Vom Server nachgespielt' + (r.platz ? ` · Platz ${r.platz}${r.von ? ' von ' + r.von : ''} heute` : ''), true);
    else if (r.status === 'gast') zeigeStatus('Neuer Tagesbestwert! Melde dich an (Reiter am Rand), dann kommst du in die Rangliste.');
    else if (r.status === 'abgelehnt') zeigeStatus(r.grund === 'zu_oft' ? 'Zu viele Meldungen. Gleich wieder versuchen.' : r.grund === 'kein_profil' ? 'Lege zuerst einen Spielernamen an (Konto).' : 'Nicht in die Rangliste übernommen.');
    else if (r.status === 'fehler') zeigeStatus('Rangliste gerade nicht erreichbar. Dein Ergebnis bleibt auf diesem Gerät.');
    else zeigeStatus('Neuer Tagesbestwert – gespeichert auf diesem Gerät.');
  });
}
const avatar = (p, a) => ((p && p.avatare) || [])[(parseInt(String(a || 'a1').slice(1), 10) || 1) - 1] || '🙂';
let rangZeit = 'heute';
async function rangliste(zeit) {
  rangZeit = zeit;
  if (!$('rang').open) $('rang').showModal();
  for (const b of document.querySelectorAll('#rTabs button')) b.setAttribute('aria-pressed', String(b.dataset.z === zeit));
  const liste = $('rListe'); liste.textContent = 'Lädt …';
  const p = PS();
  const res = p && p.online && p.rpc ? await p.rpc('kaperkurs_rangliste', { p_zeitraum: zeit, p_anzahl: 50 }).catch(() => null) : null;
  if (zeit !== rangZeit) return;
  if (!res || res.fehler || !Array.isArray(res.daten)) { liste.textContent = 'Die Rangliste ist gerade nicht erreichbar.'; return; }
  liste.textContent = '';
  if (!res.daten.length) { liste.textContent = zeit === 'heute' ? 'Heute noch kein Eintrag. Stich in See!' : 'Noch keine Einträge.'; return; }
  for (const r of res.daten) {
    const li = document.createElement('li'); if (r.ich) li.className = 'ich';
    const a = document.createElement('span'); a.className = 'pl'; a.textContent = String(r.platz);
    const b = document.createElement('span'); b.className = 'av'; b.textContent = avatar(p, r.avatar);
    const c = document.createElement('span'); c.className = 'nm'; c.textContent = r.name + (r.ich ? ' (du)' : '');
    const d = document.createElement('b'); d.textContent = Number(r.punkte).toLocaleString('de-DE');
    const s = document.createElement('small'); s.textContent = `${Number(r.duelle) || 0} ⚓`; d.appendChild(s);
    li.append(a, b, c, d); liste.appendChild(li);
  }
}

async function teilen() {
  if (!st) return;
  const url = `https://playsaal.com/spiele/kaperkurs?r=${st.score}`;
  const text = `Ich habe bei Kaperkurs ${st.versenkt} Piratenschiffe versenkt – ${fmt(st.score)} Punkte. Schaffst du mehr?`;
  try { if (navigator.share) { await navigator.share({ title: 'Kaperkurs', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert – schick ihn an deine Freunde!'); } catch { toast(url, 5000); }
}
function kontoHinweis(id, anlass = true) {
  const P = window.PlaySaal; let z = false;
  try { z = !!(P && P.hostOk && !P.user() && save.spiele >= 2 && anlass); } catch { z = false; }
  $(id).hidden = !z;
}
function kontoAnlegen() { try { window.PlaySaal && window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } }

// ---------------------------------------------------------------- Leinwand: Welt (x 40…960, Meer bei y = 0) auf den Bildschirm
const cv = $('cv'), ctx = cv.getContext('2d');
let k = 1, ox = 0, oy = 0, dpr = 1, cw = 0, ch = 0, hoch = true, voll = 160;
const SCHIFF = 290;                                    // Zeichengröße eines Schiffs (Welt)
const hg = document.createElement('canvas'); let hgFertig = false;
function groesse() {
  cw = window.innerWidth; ch = window.innerHeight; hoch = ch >= cw;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  k = Math.min(cw / 1030, ch * (hoch ? 0.5 : 0.6) / (hoch ? 700 : 430), 1.15);   // Welt x 10…1040: beide Schiffe ganz im Bild
  oy = Math.round(ch * (hoch ? 0.66 : 0.75));
  ox = cw / 2 - 525 * k;
  voll = Math.max(110, Math.min(260, Math.min(cw, ch) * 0.4));
  hgFertig = false;
}
const sx = (x) => ox + x * k, sy = (y) => oy - y * k;
const wx = (px) => (px - ox) / k, wy = (py) => (oy - py) / k;

function hintergrund() {
  hg.width = cv.width; hg.height = cv.height;
  const c = hg.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const horizont = oy - 46 * k;
  // Bild so groß, dass der Horizont (72 % der Bildhöhe) auf dem Horizont liegt
  let bh = horizont / 0.72, bw = bh * 1450 / 816;
  if (bw < cw) { bw = cw; bh = bw * 816 / 1450; }
  const top = horizont - bh * 0.72, left = Math.min(0, Math.max(cw - bw, cw / 2 - bw * (hoch ? 0.6 : 0.5)));
  const sky = c.createLinearGradient(0, 0, 0, Math.max(1, top + 2));
  sky.addColorStop(0, '#004f9e'); sky.addColorStop(1, '#0071cd');
  c.fillStyle = sky; c.fillRect(0, 0, cw, Math.max(0, top + 2));
  if (ok(bucht)) c.drawImage(bucht, left, top, bw, bh);
  const unten = top + bh;
  if (unten < ch) { const m = c.createLinearGradient(0, unten - 2, 0, ch); m.addColorStop(0, '#00c0c6'); m.addColorStop(1, '#03508f'); c.fillStyle = m; c.fillRect(0, unten - 2, cw, ch - unten + 2); }
  // Tiefe zum unteren Rand
  const t = c.createLinearGradient(0, horizont, 0, ch);
  t.addColorStop(0, 'rgba(0,80,140,0)'); t.addColorStop(0.35, 'rgba(0,80,140,.15)'); t.addColorStop(1, 'rgba(2,40,90,.75)');
  c.fillStyle = t; c.fillRect(0, horizont, cw, ch - horizont);
  hgFertig = true;
}

// Teilchen (Welt-Koordinaten)
function teil(x, y, vx, vy, life, r, typ) { if (teile.length < 500) teile.push({ x, y, vx, vy, life, max: life, r, typ }); }
function popup(x, y, text, farbe, gross = 1) {
  // frische Schriften an derselben Stelle stapeln statt übereinander zu legen
  for (const p of popups) if (p.life > 0.75 && Math.abs(p.x - x) < 160 && Math.abs(p.y - y) < 55) y = p.y + 55;
  popups.push({ x, y, text, farbe, gross, life: 1.2 });
}

function zeichneSchiff(c, idx, x, links, sinken, alpha, zeit, phase, glut) {
  if (!ok(flotte)) return;
  const sturm = st && (st.wetter === 'sturm' || st.runde >= 4);
  const roll = Math.sin(zeit * 1.7 + phase), bob = roll * (sturm ? 9 : 4);
  const size = SCHIFF * k, tile = flotte.naturalWidth / 2;
  c.save();
  c.beginPath(); c.rect(0, 0, cw, sy(-6)); c.clip();
  c.translate(sx(x), sy(bob - sinken * sinken * 260));
  c.scale(links ? -1 : 1, 1);
  c.rotate(roll * (sturm ? 0.05 : 0.025) + sinken * 0.5);
  c.globalAlpha = alpha;
  if (glut) { c.shadowColor = glut; c.shadowBlur = 28; }
  c.drawImage(flotte, (idx % 2) * tile, Math.floor(idx / 2) * tile, tile, tile, -size * 0.47, -size * 0.918, size, size);
  c.restore();
}

function feuerAuf(c, x, y, zeit, stark) {
  for (let i = 0; i < (stark ? 6 : 3); i++) {
    const f = (zeit * 2.3 + i / 6) % 1, px = sx(x + (i - 2.5) * 22 + Math.sin(i * 7 + zeit * 6) * 6), py = sy(y + f * 70);
    c.globalAlpha = 1 - f;
    c.fillStyle = f < 0.4 ? '#ffe45a' : f < 0.7 ? '#ff7a1a' : 'rgba(60,50,60,.7)';
    c.beginPath(); c.arc(px, py, (16 - f * 6) * k * (stark ? 1.3 : 1), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

function zeichneKugel(c, kg, gegner, bereit, zeit) {
  if (kg.alter <= 0) return;
  const r = Math.max(4, E.KUGEL_R * k * 1.15), x = sx(kg.x), y = sy(kg.y);
  if (y < -10) {                                       // über dem Bildschirm: Pfeil oben
    c.fillStyle = gegner ? '#ff3b2f' : '#fff';
    c.beginPath(); c.moveTo(x, 6); c.lineTo(x - 7, 18); c.lineTo(x + 7, 18); c.fill();
    return;
  }
  // Schweif
  for (let j = 1; j <= 6; j++) {
    const tx = sx(kg.x - kg.vx * j * 0.012), ty = sy(kg.y - kg.vy * j * 0.012);
    c.globalAlpha = 0.35 * (1 - j / 7); c.fillStyle = gegner ? '#ff6a2a' : '#ffffff';
    c.beginPath(); c.arc(tx, ty, r * (1 - j * 0.08), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#1b1d26'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, Math.PI * 2); c.fill();
  if (gegner) {                                       // Abwehr-Ziel: roter Ring (grau, solange die Kartätsche lädt)
    const R = tippRadius() * 0.75 + Math.sin(zeit * 9) * 3;
    c.lineWidth = 3; c.strokeStyle = bereit ? 'rgba(255,59,47,.95)' : 'rgba(255,255,255,.35)';
    c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke();
  }
}

function zeichneTreibgut(c, t, zeit) {
  const x = sx(t.x), y = sy(4 + Math.sin(zeit * 2.2 + t.x) * 4), s = k;
  c.save(); c.translate(x, y); c.rotate(Math.sin(zeit * 1.7 + t.x) * 0.12);
  if (t.art === 'fass') {
    c.fillStyle = '#7a3b1c'; c.strokeStyle = '#2b1408'; c.lineWidth = 2;
    c.beginPath(); c.roundRect ? c.roundRect(-22 * s, -48 * s, 44 * s, 52 * s, 10 * s) : c.rect(-22 * s, -48 * s, 44 * s, 52 * s); c.fill(); c.stroke();
    c.fillStyle = '#2b1408'; c.fillRect(-22 * s, -38 * s, 44 * s, 5 * s); c.fillRect(-22 * s, -12 * s, 44 * s, 5 * s);
    c.fillStyle = '#ffd21c'; c.font = `700 ${Math.round(20 * s)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✸', 0, -22 * s);
  } else {
    c.shadowColor = '#ffd21c'; c.shadowBlur = 16 + Math.sin(zeit * 5) * 6;
    c.fillStyle = '#8a4a1f'; c.strokeStyle = '#ffd21c'; c.lineWidth = 3;
    c.beginPath(); c.rect(-26 * s, -34 * s, 52 * s, 34 * s); c.fill(); c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = '#a65a24'; c.beginPath(); c.ellipse(0, -34 * s, 26 * s, 12 * s, 0, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = '#ffd21c'; c.fillRect(-5 * s, -30 * s, 10 * s, 12 * s);
  }
  c.restore();
  // Welle davor
  c.fillStyle = 'rgba(220,255,255,.7)'; c.beginPath(); c.ellipse(x, y + 2, 34 * k, 6 * k, 0, 0, Math.PI * 2); c.fill();
}

function welle(c, y, amp, phase, farbe, rand) {
  c.beginPath(); c.moveTo(-10, ch + 10);
  const per = Math.max(40, 90 * k);
  for (let i = -10; i <= cw + 20; i += 8) { const t = i / per; c.lineTo(i, y + amp * (Math.sin(t + phase) + 0.4 * Math.sin(t * 2.7 - phase))); }
  c.lineTo(cw + 20, ch + 10); c.fillStyle = farbe; c.fill();
  if (rand) { c.strokeStyle = rand; c.lineWidth = 1.5; c.stroke(); }
}

let nebel = null;
function nebelBild() {
  if (nebel) return nebel;
  nebel = document.createElement('canvas'); nebel.width = 256; nebel.height = 128;
  const c = nebel.getContext('2d'), g = c.createRadialGradient(128, 64, 4, 128, 64, 120);
  g.addColorStop(0, 'rgba(235,242,248,.85)'); g.addColorStop(0.6, 'rgba(225,235,245,.45)'); g.addColorStop(1, 'rgba(225,235,245,0)');
  c.fillStyle = g; c.scale(1, 0.5); c.fillRect(0, 0, 256, 256);
  return nebel;
}
const regen = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: 0.9 + Math.random() * 0.6 }));
const windstriche = Array.from({ length: 14 }, () => ({ x: Math.random(), y: 0.1 + Math.random() * 0.45, l: 0.5 + Math.random() }));

function tippRadius() { return Math.max(46, (st ? st.kartR : 70) * k * 1.25); }

let uhr = 0;
function draw(dt) {
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!hgFertig) hintergrund();
  c.drawImage(hg, 0, 0);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  let dx = 0, dy = 0;
  if (wackel > 0 && motion()) { dx = (Math.random() - 0.5) * 12 * wackel; dy = (Math.random() - 0.5) * 12 * wackel; }
  wackel = Math.max(0, wackel - dt * 1.6);
  c.translate(dx, dy);
  const wetter = st ? st.wetter : 'ruhig', sturm = st && (wetter === 'sturm' || st.runde >= 4);
  const nacht = st && (wetter === 'nacht' || (st.runde >= 5 && st.runde % 2 === 1));
  // Windstriche am Himmel
  if (st && motion()) {
    const w = st.wind / 160;
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.lineCap = 'round';
    for (const s of windstriche) {
      s.x += w * dt * 0.5 * (0.6 + s.l); if (s.x > 1.1) s.x -= 1.2; if (s.x < -0.1) s.x += 1.2;
      if (Math.abs(w) < 0.05) continue;
      const x = s.x * cw, y = s.y * (oy - 40), l = 26 * s.l * Math.min(1, Math.abs(w) * 3);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.sign(w) * l, y); c.stroke();
    }
  }
  welle(c, oy - 10 * k, 3 * k, uhr * 1.4, 'rgba(0,154,189,.25)', 'rgba(145,255,250,.5)');
  // Schiffe
  const zeit = uhr;
  if (st) {
    const g = st.g, geist = E.geistZustand(st);
    const sinkG = st.phase === 'sinkt' ? 1 - st.warte / E.SINK_TAKTE : st.phase === 'beute' || (st.over && st.grund === 'geschafft') ? 1 : 0;
    const sinkS = st.phase === 'untergang' ? 1 - st.warte / E.SINK_TAKTE : st.over && st.grund === 'gesunken' ? 1 : 0;
    const rx = rueckstoss * -10; rueckstoss = Math.max(0, rueckstoss - dt * 5);
    zeichneSchiff(c, save.schiff, E.SPIELER_X + rx, false, sinkS, 1, zeit, 0, null);
    if (st.hp < st.hpMax * 0.3 && !sinkS) feuerAuf(c, E.SPIELER_X - 40, 70, zeit, false);
    if (sinkG < 1) zeichneSchiff(c, g.art + 1, g.x, true, sinkG, geist.alpha, zeit, 2, g.art === 1 ? 'rgba(120,255,170,.9)' : null);
    if (!sinkG && (g.brand > 0 || g.hp < g.hpMax * 0.35)) feuerAuf(c, g.x + 10, 70, zeit, g.brand > 0);
    for (const t of st.treibgut) zeichneTreibgut(c, t, zeit);
  } else {
    zeichneSchiff(c, save.schiff, E.SPIELER_X, false, 0, 1, zeit, 0, null);
    zeichneSchiff(c, 1, 800, true, 0, 1, zeit, 2, null);
  }
  welle(c, oy + 6 * k, 5 * k, uhr * 2.1, 'rgba(1,126,172,.35)', 'rgba(131,255,247,.75)');
  welle(c, oy + 40 * k, 7 * k, -uhr * 1.5, 'rgba(0,69,135,.28)', 'rgba(66,223,226,.5)');
  if (st) {
    // letzte eigene Flugbahn (zum Nachkorrigieren)
    const l = st.letzte;
    if (l && l !== letzteSpur?.l) letzteSpur = { l, life: 6 };
    if (letzteSpur && st.phase === 'kampf') {
      letzteSpur.life -= dt;
      const a = Math.max(0, Math.min(0.5, letzteSpur.life / 6 * 0.5 + (zielen ? 0.25 : 0)));
      c.fillStyle = `rgba(255,255,255,${a})`;
      const sp = letzteSpur.l.spur;
      for (let i = 0; i < sp.length; i += 4) { c.beginPath(); c.arc(sx(sp[i]), sy(sp[i + 1]), 2.2, 0, Math.PI * 2); c.fill(); }
      if (!letzteSpur.l.treffer) { c.strokeStyle = `rgba(255,255,255,${a * 1.6})`; c.lineWidth = 3; const x = sx(letzteSpur.l.x), y = sy(Math.max(0, letzteSpur.l.y)); c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke(); }
    }
    const bereit = E.kannAbwehren(st);
    for (const kg of st.kugeln) zeichneKugel(c, kg, kg.von === -1, bereit, zeit);
    zeichneZielen(c);
    zeichneLaden(c);
  }
  // Teilchen
  for (const p of teile) {
    p.life -= dt;
    if (p.life <= 0) continue;
    const f = 1 - p.life / p.max;
    if (p.typ === 'strahl') {
      c.strokeStyle = `rgba(255,236,150,${p.life / p.max})`; c.lineWidth = 4;
      c.beginPath(); c.moveTo(sx(p.x), sy(p.y)); c.lineTo(sx(p.x2), sy(p.y2)); c.stroke(); continue;
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.typ !== 'rauch' && p.typ !== 'blitz') p.vy -= 900 * dt; else { p.vy += 20 * dt; p.vx *= 0.97; }
    const r = p.typ === 'rauch' ? p.r * (1 + f * 1.6) : p.r * (1 - f * 0.5);
    c.globalAlpha = p.typ === 'rauch' ? 0.55 * (1 - f) : 1 - f * f;
    c.fillStyle = p.typ === 'rauch' ? '#d9dde6' : p.typ === 'feuer' ? (f < 0.3 ? '#fff3a0' : '#ff7a1a') : p.typ === 'splitter' ? '#6b3a1a' : p.typ === 'muenze' ? '#ffd21c' : p.typ === 'blitz' ? '#fff5c0' : p.typ === 'funke' ? '#ffe680' : 'rgba(235,255,255,.95)';
    c.beginPath(); c.arc(sx(p.x), sy(p.y), Math.max(1.5, r * k), 0, Math.PI * 2); c.fill();
  }
  teile = teile.filter((p) => p.life > 0 && p.y > -40);
  c.globalAlpha = 1;
  // Wetter
  if (st && wetter === 'nebel' && motion() !== null) {
    const n = nebelBild();
    const dunst = c.createLinearGradient(sx(430), 0, sx(700), 0);
    dunst.addColorStop(0, 'rgba(225,235,245,0)'); dunst.addColorStop(1, 'rgba(225,235,245,.42)');
    c.fillStyle = dunst; c.fillRect(sx(430), sy(330), cw - sx(430), 360 * k);
    for (let i = 0; i < 7; i++) {
      const x = 480 + ((uhr * (14 + i * 4) + i * 110) % 620), y = 20 + (i % 4) * 60;
      c.globalAlpha = 0.85; c.drawImage(n, sx(x) - 300 * k, sy(y) - 120 * k, 600 * k, 240 * k);
    }
    c.globalAlpha = 1;
  }
  if (sturm) {
    c.fillStyle = 'rgba(30,40,60,.22)'; c.fillRect(0, 0, cw, ch);
    if (motion()) {
      c.strokeStyle = 'rgba(210,225,255,.45)'; c.lineWidth = 1.4;
      const sch = (st.wind / 160) * 0.35;
      for (const r of regen) {
        r.y += r.v * dt; r.x += sch * dt; if (r.y > 1) { r.y -= 1; r.x = Math.random(); } if (r.x > 1) r.x -= 1; if (r.x < 0) r.x += 1;
        const x = r.x * cw, y = r.y * ch; c.beginPath(); c.moveTo(x, y); c.lineTo(x - sch * 60, y - 18); c.stroke();
      }
    }
  }
  if (nacht) {
    c.fillStyle = 'rgba(6,10,40,.55)'; c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'lighter';
    const glut = (x, y, r, farbe) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, farbe); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    glut(sx(E.SPIELER_X - 60), sy(120), 90 * k, 'rgba(255,190,90,.45)');
    if (st.phase === 'kampf') glut(sx(st.g.x + 60), sy(120), 90 * k, 'rgba(255,190,90,.4)');
    for (const kg of st.kugeln) if (kg.alter > 0) glut(sx(kg.x), sy(kg.y), 30 * k + 10, kg.von === -1 ? 'rgba(255,90,40,.6)' : 'rgba(200,230,255,.45)');
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#f4f1d8'; c.beginPath(); c.arc(cw * 0.82, Math.max(165, oy * 0.3), 18, 0, Math.PI * 2); c.fill();
  }
  // Schrift über allem
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of popups) {
    p.life -= dt; p.y += 60 * dt;
    const x = Math.min(cw - 70, Math.max(70, sx(p.x))), y = Math.max(150, sy(p.y));
    c.globalAlpha = Math.max(0, Math.min(1, p.life * 2.2));
    c.font = `700 ${Math.round(Math.max(17, 24 * Math.min(1.3, k * 2)) * p.gross)}px Fredoka, sans-serif`;
    c.lineWidth = 5; c.strokeStyle = '#11121A'; c.strokeText(p.text, x, y);
    c.fillStyle = p.farbe; c.fillText(p.text, x, y);
  }
  popups = popups.filter((p) => p.life > 0);
  c.globalAlpha = 1;
  if (banner && banner.life > 0) {
    banner.life -= dt;
    const a = Math.min(1, banner.life * 2, (2.2 - banner.life) * 4), y = hoch ? Math.max(170, oy - 330 * k) : Math.min(oy - 40, 168);
    c.globalAlpha = Math.max(0, a);
    c.fillStyle = 'rgba(17,18,26,.75)';
    const w = Math.min(cw - 30, 340);
    c.beginPath(); c.roundRect ? c.roundRect(cw / 2 - w / 2, y - 42, w, banner.unter ? 96 : 76, 18) : c.rect(cw / 2 - w / 2, y - 42, w, 84); c.fill();
    c.font = '600 16px Fredoka, sans-serif'; c.fillStyle = '#FF9200'; c.fillText(banner.titel.toUpperCase(), cw / 2, y - 22);
    c.font = '700 28px Fredoka, sans-serif'; c.fillStyle = '#fff'; c.fillText(banner.name, cw / 2, y + 6);
    if (banner.unter) { c.font = '500 14px Fredoka, sans-serif'; c.fillStyle = '#FFD21C'; c.fillText(banner.unter, cw / 2, y + 36, w - 20); }
    c.globalAlpha = 1;
  }
  if (DEBUG && st) {
    c.strokeStyle = '#0f0'; c.lineWidth = 1;
    for (const [x, b] of [[E.SPIELER_X, E.RUMPF], [E.SPIELER_X, E.TAKEL], [st.g.x, E.RUMPF], [st.g.x, E.TAKEL]]) c.strokeRect(sx(x + b.l), sy(b.o), (b.r - b.l) * k, (b.o - b.u) * k);
  }
}

// Zielhilfe: Linie vom Finger, Anfang der Flugbahn, Kraft
function zeichneZielen(c) {
  if (!zielen || !st) return;
  const z = zugZuSchuss();
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.45)'; c.setLineDash([6, 6]);
  c.beginPath(); c.moveTo(zielen.x0, zielen.y0); c.lineTo(zielen.x, zielen.y); c.stroke(); c.setLineDash([]);
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(zielen.x0, zielen.y0, 6, 0, Math.PI * 2); c.fill();
  const mx = sx(E.MUENDUNG.x), my = sy(E.MUENDUNG.y);
  if (!z) {
    c.font = '700 17px Fredoka, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#11121A';
    c.strokeText('Nach links zurückziehen', mx + 40, my - 60 * k - 26); c.fillStyle = '#fff'; c.fillText('Nach links zurückziehen', mx + 40, my - 60 * k - 26);
    return;
  }
  const pts = E.vorschau(st, z.vx, z.vy);
  const farbe = `hsl(${50 - z.kraft * 50},100%,60%)`;
  for (let i = 0; i < pts.length; i += 2) {
    const r = Math.max(2.5, 5 * k) * (1 - i / pts.length * 0.5);
    c.fillStyle = 'rgba(17,18,26,.55)'; c.beginPath(); c.arc(sx(pts[i]), sy(pts[i + 1]), r + 1.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = farbe; c.beginPath(); c.arc(sx(pts[i]), sy(pts[i + 1]), r, 0, Math.PI * 2); c.fill();
  }
  const txt = Math.round(z.kraft * 100) + ' %';
  c.font = '700 20px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#11121A';
  const tx = mx + 20, ty = Math.max(160, sy(E.MUENDUNG.y + 230));
  c.strokeText(txt, tx, ty); c.fillStyle = farbe; c.fillText(txt, tx, ty);
  if (st.laden > 0) { c.font = '600 14px Fredoka, sans-serif'; c.lineWidth = 4; c.strokeText('lädt …', tx, ty + 20); c.fillStyle = '#fff'; c.fillText('lädt …', tx, ty + 20); }
}
function zeichneLaden(c) {
  if (st.phase !== 'kampf') return;
  const x = sx(E.MUENDUNG.x), y = sy(E.MUENDUNG.y), r = Math.max(10, 16 * k);
  const f = 1 - st.laden / st.ladezeit;
  c.lineWidth = 4; c.lineCap = 'round';
  c.strokeStyle = 'rgba(17,18,26,.45)'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = f >= 1 ? '#FFD21C' : '#fff';
  c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); c.stroke();
  // Kartätsche am Heck
  const kx = sx(E.SPIELER_X - 40), ky = sy(150), kf = 1 - st.kartLaden / st.kartzeit;
  c.fillStyle = 'rgba(17,18,26,.6)'; c.beginPath(); c.arc(kx, ky, r * 0.9, 0, Math.PI * 2); c.fill();
  c.strokeStyle = kf >= 1 ? '#ff3b2f' : 'rgba(255,255,255,.7)'; c.lineWidth = 3;
  c.beginPath(); c.arc(kx, ky, r * 0.9, -Math.PI / 2, -Math.PI / 2 + kf * Math.PI * 2); c.stroke();
  c.fillStyle = '#fff'; c.font = `700 ${Math.round(r)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✸', kx, ky + 1);
}

let last = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const d = Math.min(0.1, last ? (ts - last) / 1000 : 0); last = ts; uhr += d;
  if (st && !pausiert && !st.over && st.phase !== 'beute') {
    acc += d; let n = 0;
    while (acc >= E.DT && n < 6) { acc -= E.DT; tick(); n++; if (!st || st.over || st.phase === 'beute') break; }
    if (n === 6) acc = 0;
  }
  hud();
  draw(d);
}

// ---------------------------------------------------------------- Bedienung: zurückziehen, zielen, loslassen; Kugeln antippen
let zielen = null, schussWartet = null;
function zugZuSchuss() { return zielen ? E.zugZuSchuss(zielen.x0 - zielen.x, zielen.y0 - zielen.y, voll) : null; }
function naechsteKugel(px, py) {
  let best = null, bd = Infinity;
  for (const kg of st.kugeln) {
    if (kg.von !== -1 || kg.alter <= 0) continue;
    const d = Math.hypot(sx(kg.x) - px, sy(kg.y) - py);
    if (d < bd) { bd = d; best = kg; }
  }
  return best ? { kg: best, d: bd } : null;
}
cv.addEventListener('pointerdown', (e) => {
  audio(); ladeTon(); musikStellen();
  if (!st || $('spiel').hidden || pausiert || st.phase !== 'kampf') return;
  e.preventDefault();
  if (e.clientY < 96 && e.clientX > cw - 160) return;  // Knöpfe oben
  const R = tippRadius(), n = naechsteKugel(e.clientX, e.clientY);
  if (n && n.d <= R * 1.5) {
    if (!E.kannAbwehren(st)) { if (n.d <= R) return; }
    else {
      // Treffer innerhalb des Rings zählt auf die Kugel; knapp daneben geht die Ladung ins Leere
      if (n.d <= R) E.abwehr(st, n.kg.x, n.kg.y); else E.abwehr(st, wx(e.clientX), wy(e.clientY));
      ereignisse(); return;
    }
  }
  if (zielen) return;                                    // zweiter Finger nur zum Abwehren
  zielen = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
  try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
});
cv.addEventListener('pointermove', (e) => { if (zielen && e.pointerId === zielen.id) { zielen.x = e.clientX; zielen.y = e.clientY; } });
function loslassen(e, abbruch) {
  if (!zielen || e.pointerId !== zielen.id) return;
  const z = zugZuSchuss(); zielen = null;
  if (abbruch || !z || !st || st.phase !== 'kampf') return;
  if (E.kannSchiessen(st)) { E.schuss(st, z.vx, z.vy); ereignisse(); }
  else if (st.laden <= 30) schussWartet = { vx: z.vx, vy: z.vy };
  else toast('Die Kanone lädt noch!', 1000);
}
cv.addEventListener('pointerup', (e) => loslassen(e, false));
cv.addEventListener('pointercancel', (e) => loslassen(e, true));
cv.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if ($('beute').open && ['1', '2', '3'].includes(e.key)) { waehlen(Number(e.key) - 1); e.preventDefault(); return; }
  if (!st || $('spiel').hidden || st.over || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' || e.key === 'p') pause();
});

function pause() { if (!st || st.over || st.phase === 'beute') return; pausiert = true; zielen = null; musikStellen(); if (!$('pause').open) $('pause').showModal(); }
function weiter() { if ($('pause').open) $('pause').close(); pausiert = false; last = 0; acc = 0; musikStellen(); }

$('btnPlay').addEventListener('click', () => start('frei'));
$('btnTag').addEventListener('click', () => start('tag'));
$('btnRang').addEventListener('click', () => rangliste('heute'));
$('btnRangE').addEventListener('click', () => rangliste('heute'));
for (const b of document.querySelectorAll('#rTabs button')) b.addEventListener('click', () => rangliste(b.dataset.z));
$('rZu').addEventListener('click', () => $('rang').close());
$('btnPause').addEventListener('click', pause);
$('btnWeiter').addEventListener('click', weiter);
$('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); });
$('beute').addEventListener('cancel', (e) => e.preventDefault());
$('btnNeuP').addEventListener('click', () => { $('pause').close(); start(modus); });
$('btnMenuP').addEventListener('click', () => { $('pause').close(); openMenu(); });
$('btnNochmal').addEventListener('click', () => { $('ende').close(); start(modus); });
$('btnTeilen').addEventListener('click', teilen);
$('btnZumMenu').addEventListener('click', () => { $('ende').close(); openMenu(); });
$('ende').addEventListener('cancel', (e) => { e.preventDefault(); $('ende').close(); openMenu(); });
$('btnSound').addEventListener('click', () => setMuted(!muted));
$('btnMusik').addEventListener('click', () => setMusik(!save.musik));
$('kontoBtn').addEventListener('click', kontoAnlegen);
$('kontoBtnMenu').addEventListener('click', kontoAnlegen);
document.addEventListener('visibilitychange', () => { if (document.hidden && st && !st.over && !$('spiel').hidden && !pausiert) pause(); musikStellen(); });
window.addEventListener('resize', () => { groesse(); });
setTimeout(() => { if (!$('menu').hidden) kontoHinweis('kontoBoxMenu'); }, 1500);

setMuted(muted);
$('btnMusik').setAttribute('aria-pressed', String(save.musik));
$('btnMusik').setAttribute('aria-label', save.musik ? 'Musik ausschalten' : 'Musik einschalten');
groesse();
openMenu();
requestAnimationFrame(frame);

// Für Tests
window.__kaperkurs = {
  get st() { return st; }, E, get modus() { return modus; }, get pausiert() { return pausiert; },
  schritte: (n) => { for (let i = 0; i < n && st && !st.over && st.phase !== 'beute'; i++) tick(); },
  schirm: (x, y) => [sx(x), sy(y)], welt: (px, py) => [wx(px), wy(py)], get voll() { return voll; }
};
