// Plumpsglas – Oberfläche: Menü, Glas auf der Leinwand, Zielen und Abwerfen, Ton und Musik, Speichern, Herausforderung.
import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const KEY = 'plumpsglas.v1', MUTE = 'plumpsglas.muted';
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                      // nur für Tests: keine Wartezeiten
const IMG = new URL('./img/', import.meta.url).href;
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const T = E.TIERE;
const bisZu = (s) => 'bis ' + ['zum Küken', 'zu Krümel', 'zum Frosch', 'zum Hasen', 'zur Katze', 'zum Fuchs', 'zum Ferkel', 'zum Panda', 'zum Löwen', 'zum Elefanten', 'zum Einhorn'][s];

// ---------------------------------------------------------------- Spielstand
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let save = E.ladeStand(lies(KEY));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat/voll: weiter ohne Speichern */ } }

// Herausforderung per Link: ?r=Punkte&t=Tier
const ZIEL = (() => { const r = parseInt(Q.get('r'), 10); return Number.isFinite(r) && r > 0 && r < 1e8 ? r : 0; })();
const ZIEL_TIER = (() => { const t = parseInt(Q.get('t'), 10); return Number.isInteger(t) && t >= 0 && t <= E.LETZTES ? t : -1; })();

// ---------------------------------------------------------------- Bilder
const bilder = T.map((t) => { const im = new Image(); im.decoding = 'async'; im.src = IMG + t.id + '.webp'; im.onload = () => { sprites = null; }; return im; });
const regenbogenBild = new Image(); regenbogenBild.src = IMG + 'regenbogen.webp';
function kugelHTML(s, zu = false, extra = '') {
  return `<span class="kugel${zu ? ' zu' : ''}${extra}" style="--f:${zu ? '#fff' : T[s].farbe}" title="${zu ? '???' : T[s].name}"><img src="${IMG}${T[s].id}.webp" alt="${zu ? 'noch unbekannt' : T[s].name}"></span>`;
}

// ---------------------------------------------------------------- Ton: kurze Klänge aus anderen PlaySaal-Spielen, Plopp selbst erzeugt
let muted = lies(MUTE) === '1';
let ac = null;
const SND = {
  abwurf: '/spiele/putt-profi/sound/bande.mp3',
  funkel: '/spiele/sternenpups/funkel.mp3',
  kombo: '/spiele/kerkerlauf/sound/kombo.mp3',
  neu: '/spiele/kerkerlauf/sound/freischalten.mp3',
  rekord: '/spiele/kerkerlauf/sound/rekord.mp3',
  regenbogen: '/spiele/sternenpups/zauber.mp3',
  voll: '/spiele/tuff-tuff-land/sound/pfeife.mp3'
};
const puffer = {};
function audio() {
  if (muted) return null;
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
function plopp(stufe) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  const f = 880 * Math.pow(0.86, stufe);
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.11);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.18);
  if (stufe >= 5) spiele('funkel', 0.25 + stufe * 0.02, 1.25 - stufe * 0.04);
}
function setMuted(m) {
  muted = m; try { localStorage.setItem(MUTE, m ? '1' : '0'); } catch { /* egal */ }
  $('btnSound').setAttribute('aria-pressed', String(!m)); $('btnSound').setAttribute('aria-label', m ? 'Ton einschalten' : 'Ton ausschalten');
  if (!m) ladeTon();
}

// ---------------------------------------------------------------- Musik: Lieder aus anderen PlaySaal-Spielen, eins nach dem anderen
const LIEDER = ['/spiele/kruemel/musik.mp3', '/spiele/sternenpups/musik.mp3', '/spiele/fischhafen/musik.mp3', '/spiele/dino-leiterhelden/musik.mp3', '/spiele/ab-in-den-stall/musik.mp3'];
let lied = Math.floor(Math.random() * LIEDER.length), musikEl = null;
function musikAn() {
  if (!save.musik || SCHNELL) return;
  if (!musikEl) {
    musikEl = new Audio(); musikEl.volume = 0.35; musikEl.preload = 'none';
    musikEl.addEventListener('ended', () => { lied = (lied + 1) % LIEDER.length; musikEl.src = LIEDER[lied]; musikEl.play().catch(() => {}); });
    musikEl.src = LIEDER[lied];
  }
  musikEl.play().catch(() => { /* erst nach einer Berührung erlaubt */ });
}
function musikAus() { try { musikEl?.pause(); } catch { /* egal */ } }
function setMusik(on) {
  save.musik = on; persist();
  $('btnMusik').setAttribute('aria-pressed', String(on)); $('btnMusik').setAttribute('aria-label', on ? 'Musik ausschalten' : 'Musik einschalten');
  if (on && spielt()) musikAn(); else musikAus();
}

// ---------------------------------------------------------------- Kleine Helfer
let toastTimer = 0;
function toast(t, ms = 2400) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }
function zeige(id) { for (const s of ['menu', 'spiel']) $(s).hidden = s !== id; $('btnPause').hidden = id !== 'spiel'; }
const spielt = () => !$('spiel').hidden && st && !st.over && !pausiert;

function kette(el, bis, aktiv = -1) {
  el.innerHTML = T.map((_, s) => kugelHTML(s, s > bis, s === aktiv ? ' aktiv' : '')).join('');
}

// ---------------------------------------------------------------- Menü
function openMenu() {
  anhalten();
  zeige('menu');
  $('mRekord').textContent = fmt(save.rekord);
  $('mBest').textContent = save.spiele ? T[save.best].name : '–';
  $('mSpiele').textContent = fmt(save.spiele);
  kette($('mKette'), save.spiele ? save.best : -1);
  const lauf = save.lauf ? E.laden(save.lauf) : null;
  if (save.lauf && !lauf) { save.lauf = null; persist(); }
  $('btnPlay').textContent = lauf ? `Weiterspielen (${fmt(lauf.score)})` : save.spiele ? 'Nochmal spielen' : "Los geht's!";
  $('btnNeu').hidden = !lauf;
  const heute = E.berlinTag();
  const tl = tagesLauf();
  $('tagInfo').textContent = tl ? `Weiterspielen (${fmt(tl.score)}) · 15 Minuten` : save.tag === heute && save.tagBest ? `Dein Bestwert heute: ${fmt(save.tagBest)} – noch ein Versuch?` : 'Heute fallen für alle dieselben Tiere';
  if (ZIEL) {
    $('ziel').hidden = false;
    $('ziel').innerHTML = `Herausforderung: Schaffe mehr als <b>${fmt(ZIEL)}</b> Punkte` + (ZIEL_TIER >= 0 ? ` – dein Gegner kam ${bisZu(ZIEL_TIER)}.` : '!');
  }
  kontoHinweis('kontoBoxMenu');
}

// ---------------------------------------------------------------- Spiel
let st = null, pausiert = false, aimX = E.W / 2, zielt = false, willAbwerfen = false, modus = 'frei';
const slot = () => (modus === 'tag' ? 'tageslauf' : 'lauf');
// Tagesglas von heute (oder gestern, falls über Mitternacht gespielt) zum Fortsetzen
function tagesLauf() {
  if (!save.tageslauf) return null;
  const l = E.laden(save.tageslauf);
  if (!l || !l.limit || (l.seed !== E.berlinTag() && l.seed !== E.berlinTag(new Date(), -1))) { save.tageslauf = null; persist(); return null; }
  return l;
}
let rekordGemeldet = false, startRekord = 0, endeTimer = 0;
let effekte = [], popups = [], regenbogen = [], wackel = 0;

function start(fortsetzen, m = 'frei') {
  ladeTon();
  clearTimeout(endeTimer);
  modus = m; st = null;
  if (fortsetzen) st = modus === 'tag' ? tagesLauf() : save.lauf ? E.laden(save.lauf) : null;
  if (!st) {
    if (modus === 'tag') st = E.neu(E.berlinTag(), E.TAG_LIMIT);
    else st = E.neu(Q.has('seed') ? parseInt(Q.get('seed'), 10) | 0 : undefined);
    save[slot()] = E.sichern(st); persist();
  }
  pausiert = false; zielt = false; willAbwerfen = false; effekte = []; popups = []; regenbogen = []; wackel = 0;
  startRekord = save.rekord; rekordGemeldet = st.score > save.rekord;
  aimX = E.W / 2;
  zeige('spiel');
  $('hudZiel').hidden = !ZIEL && modus !== 'tag'; $('hudZiel').textContent = 'Ziel ' + fmt(ZIEL);
  hudUhr = -1;
  hud(true);
  groesse();
  musikAn();
}
function anhalten() { pausiert = true; musikAus(); sichern(); }
function sichern() { if (st && !st.over) { save[slot()] = E.sichern(st); persist(); } }

let hudScore = -1, hudHeld = -1, hudBest = -1, hudUhr = -1;
function hud(alles = false) {
  if (!st) return;
  if (modus === 'tag') {
    const rest = Math.max(0, Math.ceil((st.limit - st.t) / 60));
    if (rest !== hudUhr) {
      hudUhr = rest;
      const el = $('hudZiel');
      el.textContent = `Tagesglas · ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
      el.classList.toggle('knapp', rest <= 60);
    }
  }
  if (alles || st.score !== hudScore) {
    hudScore = st.score;
    $('score').textContent = fmt(st.score);
    $('rekord').textContent = fmt(Math.max(save.rekord, st.score));
  }
  if (alles || st.next !== hudHeld) { hudHeld = st.next; $('next').outerHTML = kugelHTML(st.next).replace('<span class="kugel', '<span id="next" class="kugel'); }
  const bis = Math.max(save.best, st.best);
  if (alles || bis * 100 + st.best !== hudBest) { hudBest = bis * 100 + st.best; kette($('kette'), bis, st.best); }
}

function zeigeKombo(n) {
  const el = $('kombo'); el.textContent = 'Kombo ×' + n + '!';
  el.classList.remove('zeig'); void el.offsetWidth; el.classList.add('zeig');
}

function ereignis(e) {
  if (e.t === 'plumps') {
    plopp(e.s);
    funken(e.x, e.y, T[e.s].farbe, 8 + e.s * 2, T[e.s].r);
    popups.push({ x: e.x, y: e.y - T[e.s].r * 0.3, text: '+' + e.p, life: 1 });
    if (e.kombo >= 2) { zeigeKombo(e.kombo); spiele('kombo', 0.45, 0.9 + Math.min(e.kombo, 6) * 0.06); }
    if (e.s >= 7) wackel = Math.max(wackel, 0.12 + (e.s - 7) * 0.05);
    if (e.s > save.best) {
      save.best = e.s; persist();
      spiele('neu', 0.6);
      toast(e.s === E.LETZTES ? '🦄 Das Einhorn! Unglaublich!' : 'Neu entdeckt: ' + T[e.s].name + '!');
    }
  } else if (e.t === 'regenbogen') {
    spiele('regenbogen', 0.8);
    regenbogen.push({ x: e.x, y: e.y, life: 2.4 });
    funken(e.x, e.y, '#ffffff', 40, 110);
    popups.push({ x: e.x, y: e.y, text: '+' + e.p, life: 1.4 });
    wackel = 0.4;
    toast('🌈 Regenbogen! Zwei Einhörner!', 3000);
  } else if (e.t === 'voll' || e.t === 'zeit') {
    ende();
  }
  if (!rekordGemeldet && startRekord > 0 && st.score > startRekord) {
    rekordGemeldet = true; spiele('rekord', 0.55); toast('🏆 Neuer Rekord!');
  }
}

function tick() {
  if (willAbwerfen && E.bereit(st)) {
    willAbwerfen = false;
    if (E.abwerfen(st, E.zielX(st, aimX))) { spiele('abwurf', 0.35, 1.3); sichern(); }
  }
  for (const e of E.schritt(st)) ereignis(e);
}

function ende() {
  sichern();
  const neuerRekord = st.score > save.rekord;
  save.spiele += 1;
  save.rekord = Math.max(save.rekord, st.score);
  save.best = Math.max(save.best, st.best);
  save.regenbogen += st.regenbogen;
  save[slot()] = null;
  let melde = null;
  if (modus === 'tag') {
    const vorher = save.tag === st.seed ? save.tagBest : 0;
    if (st.score > vorher) { save.tag = st.seed; save.tagBest = st.score; if (st.score > 0) melde = { v: E.SIM_VERSION, seed: st.seed, zuege: E.kodiere(st.zuege), punkte: st.score }; }
  }
  persist();
  spiele('voll', 0.6);
  musikAus();
  endeTimer = setTimeout(() => {
    $('endeTier').outerHTML = kugelHTML(st.best, false, ' riesig').replace('<span class="kugel', '<span id="endeTier" class="kugel');
    $('endePunkte').textContent = fmt(st.score);
    $('endeTitel').textContent = neuerRekord && save.spiele > 1 ? 'Neuer Rekord!' : st.zeit ? 'Zeit um!' : 'Glas voll!';
    $('btnRangE').hidden = modus !== 'tag';
    $('endeStatus').hidden = modus !== 'tag';
    if (modus === 'tag') {
      if (melde) meldeLauf(melde);
      else zeigeStatus(`Dein Tagesbestwert (${fmt(save.tagBest)} Punkte) steht noch.`);
    }
    let txt = `Du bist ${bisZu(st.best)} gekommen.`;
    if (!neuerRekord) txt += ` Dein Rekord: ${fmt(save.rekord)}.`;
    if (ZIEL) txt += st.score > ZIEL ? ` Herausforderung geschafft – ${fmt(st.score - ZIEL)} mehr!` : ` Noch ${fmt(ZIEL - st.score + 1)} bis zur Herausforderung.`;
    $('endeText').textContent = txt;
    kontoHinweis('kontoBox', neuerRekord);
    if (!$('ende').open) $('ende').showModal();
  }, SCHNELL ? 0 : 1100);
}

// ---------------------------------------------------------------- Tagesrangliste (geprüft)
const PS = () => window.PlaySaal, CFG = () => window.PLAYSAAL_CFG || {};
function zeigeStatus(text, ok = false) { const el = $('endeStatus'); el.textContent = text; el.className = 'status' + (ok ? ' ok' : ''); el.hidden = false; }
async function melden(l) {
  const p = PS(); if (!p || !p.online) return { status: 'lokal' };
  if (!(p.hatSitzung && p.hatSitzung())) return { status: 'gast' };
  try {
    const tk = p.token && p.token(); if (!tk) return { status: 'gast' };
    const r = await fetch(CFG().url + '/functions/v1/plumpsglas-lauf', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tk, apikey: CFG().key || '' }, body: JSON.stringify(l) });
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
  const res = p && p.online && p.rpc ? await p.rpc('plumpsglas_rangliste', { p_zeitraum: zeit, p_anzahl: 50 }).catch(() => null) : null;
  if (zeit !== rangZeit) return;
  if (!res || res.fehler || !Array.isArray(res.daten)) { liste.textContent = 'Die Rangliste ist gerade nicht erreichbar.'; return; }
  const rows = res.daten;
  liste.textContent = '';
  if (!rows.length) { liste.textContent = zeit === 'heute' ? 'Heute noch kein Eintrag. Spiel das Tagesglas!' : 'Noch keine Einträge.'; return; }
  for (const r of rows) {
    const li = document.createElement('li'); if (r.ich) li.className = 'ich';
    const a = document.createElement('span'); a.className = 'pl'; a.textContent = String(r.platz);
    const b = document.createElement('span'); b.className = 'av'; b.textContent = avatar(p, r.avatar);
    const c = document.createElement('span'); c.className = 'nm'; c.textContent = r.name + (r.ich ? ' (du)' : '');
    const d = document.createElement('b'); d.textContent = Number(r.punkte).toLocaleString('de-DE');
    const s0 = Number(r.best);
    if (Number.isInteger(s0) && s0 >= 0 && s0 <= E.LETZTES) { const im = document.createElement('img'); im.className = 'tier'; im.src = IMG + T[s0].id + '.webp'; im.alt = T[s0].name; im.title = 'bis ' + T[s0].name; d.appendChild(im); }
    li.append(a, b, c, d); liste.appendChild(li);
  }
}

async function teilen() {
  const url = `https://playsaal.com/spiele/plumpsglas?r=${st.score}&t=${st.best}`;
  const text = `Ich habe ${modus === 'tag' ? 'im heutigen Tagesglas' : 'im Plumpsglas'} ${fmt(st.score)} Punkte geschafft und bin ${bisZu(st.best)} gekommen. Schaffst du mehr?`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Plumpsglas', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert – schick ihn an deine Freunde!'); }
  catch { toast(url, 5000); }
}

function kontoHinweis(id, anlass = true) {
  const P = window.PlaySaal;
  let zeigen = false;
  try { zeigen = !!(P && P.hostOk && !P.user() && save.spiele >= 2 && anlass); } catch { zeigen = false; }
  $(id).hidden = !zeigen;
}
function kontoAnlegen() { try { window.PlaySaal && window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } }

// ---------------------------------------------------------------- Leinwand
const cv = $('cv'), ctx = cv.getContext('2d');
let k = 1, ox = 0, oy = 0, dpr = 1, cw = 0, ch = 0, sprites = null;
const RAND = 12, BODEN = 14;
function groesse() {
  const r = $('buehne').getBoundingClientRect();
  cw = Math.max(50, r.width); ch = Math.max(50, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  k = Math.min((cw - 4) / (E.W + 2 * RAND), (ch - 4) / (E.H - E.TOP + BODEN));
  ox = (cw - E.W * k) / 2;
  oy = ch - (E.H + BODEN) * k;
  sprites = null;
}
function baueSprites() {
  sprites = T.map((t, s) => {
    const R = Math.ceil(t.r * k * dpr), c = document.createElement('canvas');
    c.width = c.height = 2 * R + 4;
    const g = c.getContext('2d'), m = R + 2;
    const grad = g.createRadialGradient(m - R * 0.35, m - R * 0.4, R * 0.1, m, m, R);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, t.farbe); grad.addColorStop(1, t.farbe);
    g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
    const im = bilder[s];
    if (im.complete && im.naturalWidth) {
      g.save(); g.beginPath(); g.arc(m, m, R - 1, 0, Math.PI * 2); g.clip();
      const f = Math.min((R * 1.8) / im.naturalWidth, (R * 1.8) / im.naturalHeight), w = im.naturalWidth * f, h = im.naturalHeight * f;
      g.drawImage(im, m - w / 2, m - h / 2 + R * 0.04, w, h);
      g.restore();
    }
    g.beginPath(); g.arc(m, m, R - Math.max(1, R * 0.03), 0, Math.PI * 2);
    g.lineWidth = Math.max(2, R * 0.06); g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke();
    return c;
  });
}
const sx = (x) => ox + x * k, sy = (y) => oy + y * k;

function funken(x, y, farbe, n, r) {
  if (!motion()) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 220;
    effekte.push({ x: x + Math.cos(a) * r * 0.6, y: y + Math.sin(a) * r * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.5 + Math.random() * 0.4, farbe, g: 3 + Math.random() * 4 });
  }
}

function glasPfad(c, aussen) {
  const x0 = sx(-aussen), x1 = sx(E.W + aussen), y0 = sy(-6), y1 = sy(E.H + aussen), rad = 22 * k;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1 - rad); c.quadraticCurveTo(x0, y1, x0 + rad, y1);
  c.lineTo(x1 - rad, y1); c.quadraticCurveTo(x1, y1, x1, y1 - rad); c.lineTo(x1, y0);
}

function draw(dt) {
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, cw, ch);
  if (!st) return;
  if (!sprites) baueSprites();
  let dx = 0, dy = 0;
  if (wackel > 0 && motion()) { dx = (Math.random() - 0.5) * 10 * wackel; dy = (Math.random() - 0.5) * 10 * wackel; wackel = Math.max(0, wackel - dt); }
  c.translate(dx, dy);

  // Glas innen
  glasPfad(c, 4); c.closePath();
  c.fillStyle = 'rgba(232,247,255,.42)'; c.fill();
  // Gefahr: Glas färbt sich rot
  if (st.danger > 0) { c.fillStyle = `rgba(255,74,19,${Math.min(0.28, st.danger / E.VOLL * 0.3)})`; c.fill(); }

  // Ziellinie und gehaltenes Tier
  const bereit = E.bereit(st) && !pausiert;
  const hs = st.held, hr = T[hs].r, ax = E.zielX(st, aimX);
  if (!st.over) {
    c.save();
    c.setLineDash([6, 7]); c.lineWidth = 2; c.strokeStyle = bereit ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.35)';
    c.beginPath(); c.moveTo(sx(ax), sy(E.DROP_Y + hr)); c.lineTo(sx(ax), sy(E.H)); c.stroke();
    c.restore();
  }

  // Tiere
  for (const b of st.bodies) {
    const sp = sprites[b.s], half = (sp.width / 2) * (b.r * k) / (sp.width / 2 - 2);
    c.save(); c.translate(sx(b.x), sy(b.y)); c.rotate(b.ang);
    c.drawImage(sp, -half, -half, 2 * half, 2 * half);
    c.restore();
  }

  // Glaswand, Rand
  glasPfad(c, 4);
  c.lineWidth = Math.max(3, 6 * k); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineJoin = 'round'; c.stroke();
  c.lineWidth = Math.max(1, 2 * k); c.strokeStyle = 'rgba(120,170,200,.35)'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(sx(8), sy(20), Math.max(3, 7 * k), (E.H * 0.55) * k);
  const warn = st.danger > 0 && Math.floor(performance.now() / 180) % 2 === 0;
  c.fillStyle = warn ? '#FF4A13' : '#FF9200';
  const rh = 9 * k;
  c.beginPath(); c.roundRect ? c.roundRect(sx(-12), sy(0) - rh / 2, (E.W + 24) * k, rh, rh / 2) : c.rect(sx(-12), sy(0) - rh / 2, (E.W + 24) * k, rh); c.fill();

  // Gehaltenes Tier über dem Glas
  if (!st.over) {
    const sp = sprites[hs], half = (sp.width / 2) * (hr * k) / (sp.width / 2 - 2);
    c.save(); c.globalAlpha = bereit ? 1 : 0.35; c.translate(sx(ax), sy(E.DROP_Y));
    c.drawImage(sp, -half, -half, 2 * half, 2 * half);
    c.restore();
  }

  // Funken, Punkte, Regenbogen
  for (const p of effekte) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt;
    c.globalAlpha = Math.max(0, Math.min(1, p.life * 2)); c.fillStyle = p.farbe;
    c.beginPath(); c.arc(sx(p.x), sy(p.y), p.g * k, 0, Math.PI * 2); c.fill();
  }
  effekte = effekte.filter((p) => p.life > 0);
  c.globalAlpha = 1;
  for (const rb of regenbogen) {
    rb.life -= dt;
    if (regenbogenBild.complete && regenbogenBild.naturalWidth) {
      const w = E.W * 1.05 * k, h = w * regenbogenBild.naturalHeight / regenbogenBild.naturalWidth;
      c.globalAlpha = Math.max(0, Math.min(1, rb.life));
      c.drawImage(regenbogenBild, sx(E.W / 2) - w / 2, sy(rb.y) - h * 0.8 - (2.4 - rb.life) * 60 * k, w, h);
    }
  }
  regenbogen = regenbogen.filter((r) => r.life > 0);
  c.globalAlpha = 1;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of popups) {
    p.life -= dt; p.y -= 50 * dt;
    c.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    c.font = `700 ${Math.round(Math.max(16, 22 * k))}px Fredoka, sans-serif`;
    c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText(p.text, sx(p.x), sy(p.y));
    c.fillStyle = '#e06a00'; c.fillText(p.text, sx(p.x), sy(p.y));
  }
  popups = popups.filter((p) => p.life > 0);
  c.globalAlpha = 1;
}

let last = 0, acc = 0, seitSichern = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const d = Math.min(0.1, last ? (ts - last) / 1000 : 0); last = ts;
  if ($('spiel').hidden || !st) return;
  if (!pausiert && !st.over) {
    acc += d;
    let n = 0;
    while (acc >= E.DT && n < 6) { acc -= E.DT; tick(); n++; }
    if (n === 6) acc = 0;
    seitSichern += d;
    if (seitSichern > 4) { seitSichern = 0; sichern(); }
  }
  hud();
  draw(d);
}

// ---------------------------------------------------------------- Bedienung
function weltX(clientX) { const r = cv.getBoundingClientRect(); return (clientX - r.left - ox) / k; }
cv.addEventListener('pointerdown', (e) => {
  if (!st || st.over || pausiert) return;
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
  audio(); ladeTon(); if (save.musik && musikEl?.paused) musikAn();
  zielt = true; aimX = weltX(e.clientX);
});
cv.addEventListener('pointermove', (e) => { if (zielt || e.pointerType === 'mouse') aimX = weltX(e.clientX); });
const loslassen = (e) => { if (!zielt) return; zielt = false; aimX = weltX(e.clientX); willAbwerfen = true; };
cv.addEventListener('pointerup', loslassen);
cv.addEventListener('pointercancel', () => { zielt = false; });
document.addEventListener('keydown', (e) => {
  if (!st || $('spiel').hidden || st.over || pausiert || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') { aimX = E.zielX(st, aimX) - 8; e.preventDefault(); }
  else if (e.key === 'ArrowRight' || e.key === 'd') { aimX = E.zielX(st, aimX) + 8; e.preventDefault(); }
  else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { audio(); ladeTon(); willAbwerfen = true; e.preventDefault(); }
  else if (e.key === 'Escape' || e.key === 'p') pause();
});

function pause() { if (!st || st.over) return; anhalten(); if (!$('pause').open) $('pause').showModal(); }
function weiter() { $('pause').close(); pausiert = false; last = 0; acc = 0; musikAn(); }

$('btnPlay').addEventListener('click', () => start(true));
$('btnNeu').addEventListener('click', () => { save.lauf = null; persist(); start(false); });
$('btnTag').addEventListener('click', () => start(true, 'tag'));
$('btnRang').addEventListener('click', () => rangliste('heute'));
$('btnRangE').addEventListener('click', () => rangliste('heute'));
for (const b of document.querySelectorAll('#rTabs button')) b.addEventListener('click', () => rangliste(b.dataset.z));
$('rZu').addEventListener('click', () => $('rang').close());
$('btnPause').addEventListener('click', pause);
$('btnWeiter').addEventListener('click', weiter);
$('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); });
$('btnNeuP').addEventListener('click', () => { $('pause').close(); save[slot()] = null; persist(); start(false, modus); });
$('btnMenuP').addEventListener('click', () => { $('pause').close(); openMenu(); });
$('btnNochmal').addEventListener('click', () => { $('ende').close(); start(false, modus); });
$('btnTeilen').addEventListener('click', teilen);
$('btnZumMenu').addEventListener('click', () => { $('ende').close(); openMenu(); });
$('ende').addEventListener('cancel', (e) => { e.preventDefault(); $('ende').close(); openMenu(); });
$('btnSound').addEventListener('click', () => setMuted(!muted));
$('btnMusik').addEventListener('click', () => setMusik(!save.musik));
$('kontoBtn').addEventListener('click', kontoAnlegen);
$('kontoBtnMenu').addEventListener('click', kontoAnlegen);
document.addEventListener('visibilitychange', () => { if (document.hidden && spielt()) pause(); else if (document.hidden) musikAus(); });
window.addEventListener('pagehide', sichern);
window.addEventListener('resize', () => { if (!$('spiel').hidden) groesse(); });
setTimeout(() => { if (!$('menu').hidden) kontoHinweis('kontoBoxMenu'); }, 1500);   // playsaal.js lädt verzögert

setMuted(muted);
$('btnMusik').setAttribute('aria-pressed', String(save.musik));
$('btnMusik').setAttribute('aria-label', save.musik ? 'Musik ausschalten' : 'Musik einschalten');
openMenu();
requestAnimationFrame(frame);

// Für Tests
window.__plumps = {
  get st() { return st; }, E,
  zielen: (x) => { aimX = x; }, abwerfen: () => { willAbwerfen = true; },
  schritte: (n) => { for (let i = 0; i < n && st && !st.over; i++) tick(); },
  get pausiert() { return pausiert; }, get modus() { return modus; }
};
