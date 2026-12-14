// Rote Welle – Oberfläche: Kreuzung auf der Leinwand, Ampeln per Tipp, Ton und Musik, Tagesverkehr mit Rangliste.
import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const KEY = 'rotewelle.v1', MUTE = 'rotewelle.muted';
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                      // nur für Tests: keine Wartezeiten
const IMG = new URL('./img/', import.meta.url).href;
const NC = '/spiele/neon-coast/img/';
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('de-DE');

// ---------------------------------------------------------------- Spielstand
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let save = E.ladeStand(lies(KEY));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat/voll */ } }
const ZIEL = (() => { const r = parseInt(Q.get('r'), 10); return Number.isFinite(r) && r > 0 && r < 1e8 ? r : 0; })();

// ---------------------------------------------------------------- Bilder
const bild = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; };
const hintergrund = bild(IMG + 'kreuzung.webp');
const SPRITE = E.TYPEN.map((t) => bild(t.bild.startsWith('nc:') ? NC + t.bild.slice(3) + '.webp' : IMG + t.bild + '.webp'));
const DEKO = { wolke: bild(IMG + 'wolke.webp'), geschenke: bild(IMG + 'geschenke.webp'), stern: bild(IMG + 'stern.webp'), schneemann: bild(IMG + 'schneemann.webp') };
const ok = (im) => im.complete && im.naturalWidth > 0;

// ---------------------------------------------------------------- Ton
let muted = lies(MUTE) === '1';
let ac = null;
const SND = {
  crash: '/spiele/neon-coast/ton/crash.mp3',
  muenze: '/spiele/kerkerlauf/sound/muenze.mp3',
  zauber: '/spiele/sternenpups/zauber.mp3',
  pfeife: '/spiele/tuff-tuff-land/sound/pfeife.mp3',
  rekord: '/spiele/kerkerlauf/sound/rekord.mp3'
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
function ton(freqs, dauer, typ = 'square', vol = 0.12) {
  const a = audio(); if (!a) return;
  let t = a.currentTime;
  for (const f of freqs) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = typ; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dauer + 0.02);
    t += dauer * 0.9;
  }
}
const klick = (gruen) => ton(gruen ? [660, 990] : [520, 330], 0.06, 'sine', 0.18);
const hupe = () => ton([392, 330], 0.16, 'square', 0.07);
function setMuted(m) {
  muted = m; try { localStorage.setItem(MUTE, m ? '1' : '0'); } catch { /* egal */ }
  $('btnSound').setAttribute('aria-pressed', String(!m)); $('btnSound').setAttribute('aria-label', m ? 'Ton einschalten' : 'Ton ausschalten');
  if (!m) ladeTon();
}

// ---------------------------------------------------------------- Musik: Neon-Coast-Radio, Lied für Lied
const LIEDER = [1, 2, 3, 4, 5, 6].map((n) => `/spiele/neon-coast/radio/sender-${n}.mp3`);
let lied = Math.floor(Math.random() * LIEDER.length), musikEl = null;
function musikAn() {
  if (!save.musik || SCHNELL) return;
  if (!musikEl) {
    musikEl = new Audio(); musikEl.volume = 0.3; musikEl.preload = 'none';
    musikEl.addEventListener('ended', () => { lied = (lied + 1) % LIEDER.length; musikEl.src = LIEDER[lied]; musikEl.play().catch(() => {}); });
    musikEl.src = LIEDER[lied];
  }
  musikEl.play().catch(() => { /* erst nach einer Berührung */ });
}
function musikAus() { try { musikEl?.pause(); } catch { /* egal */ } }
function setMusik(on) {
  save.musik = on; persist();
  $('btnMusik').setAttribute('aria-pressed', String(on)); $('btnMusik').setAttribute('aria-label', on ? 'Musik ausschalten' : 'Musik einschalten');
  if (on && spielt()) musikAn(); else musikAus();
}

// ---------------------------------------------------------------- Helfer
let toastTimer = 0;
function toast(t, ms = 2400) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }
function zeige(id) { for (const s of ['menu', 'spiel']) $(s).hidden = s !== id; $('btnPause').hidden = id !== 'spiel'; }
const spielt = () => !$('spiel').hidden && st && !st.over && !pausiert;

// ---------------------------------------------------------------- Menü
function openMenu() {
  anhalten();
  st = null;
  zeige('menu');
  $('mRekord').textContent = fmt(save.rekord);
  $('mAutos').textContent = fmt(save.autos);
  $('mSpiele').textContent = fmt(save.spiele);
  $('btnPlay').textContent = save.spiele ? 'Nochmal spielen' : "Los geht's!";
  const heute = E.berlinTag();
  $('tagInfo').textContent = save.tag === heute && save.tagBest ? `Dein Bestwert heute: ${fmt(save.tagBest)} – noch eine Runde?` : 'Heute kommen für alle dieselben Autos';
  if (ZIEL) { $('ziel').hidden = false; $('ziel').innerHTML = `Herausforderung: Schaffe mehr als <b>${fmt(ZIEL)}</b> Punkte!`; }
  kontoHinweis('kontoBoxMenu');
}

// ---------------------------------------------------------------- Spiel
let st = null, pausiert = false, modus = 'frei', endeTimer = 0;
let rekordGemeldet = false, startRekord = 0, tippBis = 0;
let effekte = [], popups = [], hupen = [];

function start(m = 'frei') {
  ladeTon();
  clearTimeout(endeTimer);
  modus = m;
  st = modus === 'tag' ? E.neu(E.berlinTag(), E.TAG_LIMIT) : E.neu(Q.has('seed') ? parseInt(Q.get('seed'), 10) | 0 : undefined);
  pausiert = false; effekte = []; popups = []; hupen = [];
  startRekord = save.rekord; rekordGemeldet = false;
  zeige('spiel');
  $('hudLabel').textContent = modus === 'tag' ? 'Tagesverkehr' : ZIEL ? 'Ziel' : 'Rekord';
  tippBis = save.spiele < 2 && !SCHNELL ? 8 : 0;
  $('tipp').hidden = !tippBis;
  hud(true);
  groesse();
  musikAn();
}
function anhalten() { pausiert = true; musikAus(); }

let hudScore = -1, hudUhr = -1;
function hud(alles = false) {
  if (!st) return;
  if (alles || st.score !== hudScore) {
    hudScore = st.score;
    $('score').textContent = fmt(st.score);
    if (modus !== 'tag') $('rekord').textContent = fmt(ZIEL || Math.max(save.rekord, st.score));
  }
  if (modus === 'tag') {
    const rest = Math.max(0, Math.ceil((st.limit - st.t) / 60));
    if (rest !== hudUhr || alles) {
      hudUhr = rest;
      $('rekord').textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
      $('rekord').parentElement.classList.toggle('knapp', rest <= 60);
    }
  }
}

function ereignis(e) {
  if (e.t === 'durch') {
    if (e.p >= 10) { spiele('zauber', 0.7); toast('🦌 Der Schlitten ist durch! +10'); }
    else if (e.p >= 2) spiele('muenze', 0.35, e.p >= 3 ? 1.1 : 1);
    popups.push({ x: e.x, y: e.y, text: '+' + e.p, life: 1.1, icon: e.typ === 'geschenk' ? DEKO.geschenke : e.p >= 10 ? DEKO.stern : null });
  } else if (e.t === 'neu') {
    if (e.typ === 'schlitten') toast('🦌 Achtung, der Schlitten kommt!');
  } else if (e.t === 'hupe') {
    hupe(); hupen.push({ x: e.x, y: e.y, life: 0.8 });
  } else if (e.t === 'crash' || e.t === 'stau' || e.t === 'zeit') {
    ende(e);
  }
  if (!rekordGemeldet && startRekord > 0 && st.score > startRekord && modus !== 'tag') {
    rekordGemeldet = true; spiele('rekord', 0.5); toast('🏆 Neuer Rekord!');
  }
}

function tick() { for (const e of E.schritt(st)) ereignis(e); }

function ende(e) {
  const neuerRekord = st.score > save.rekord;
  save.spiele += 1; save.autos += st.durch; save.rekord = Math.max(save.rekord, st.score);
  let melde = null;
  if (modus === 'tag') {
    const vorher = save.tag === st.seed ? save.tagBest : 0;
    if (st.score > vorher) { save.tag = st.seed; save.tagBest = st.score; if (st.score > 0) melde = { v: E.SIM_VERSION, seed: st.seed, zuege: E.kodiere(st.zuege), punkte: st.score }; }
  }
  persist();
  if (e.t === 'crash') { spiele('crash', 0.8); wackel = 0.5; effekte.push({ x: e.x, y: e.y, life: 1.6, wolke: true }); }
  else if (e.t === 'stau') { spiele('pfeife', 0.6); hupe(); }
  musikAus();
  endeTimer = setTimeout(() => {
    $('endeTitel').textContent = e.t === 'crash' ? 'Gekracht!' : e.t === 'stau' ? 'Stau!' : 'Feierabend!';
    $('endeBild').src = IMG + (e.t === 'crash' ? 'wolke' : e.t === 'stau' ? 'schneemann' : 'stern') + '.webp';
    $('endePunkte').textContent = fmt(st.score);
    let txt = `${fmt(st.durch)} ${st.durch === 1 ? 'Auto' : 'Autos'} sicher durch die Kreuzung.`;
    if (e.t === 'stau') txt = 'Ein Auto hat zu lange gewartet. ' + txt;
    if (neuerRekord && save.spiele > 1) txt += ' Neuer Rekord!'; else if (!neuerRekord) txt += ` Rekord: ${fmt(save.rekord)}.`;
    if (ZIEL && modus !== 'tag') txt += st.score > ZIEL ? ' Herausforderung geschafft!' : ` Noch ${fmt(ZIEL - st.score + 1)} bis zur Herausforderung.`;
    $('endeText').textContent = txt;
    $('btnRangE').hidden = modus !== 'tag';
    $('endeStatus').hidden = modus !== 'tag';
    if (modus === 'tag') { if (melde) meldeLauf(melde); else zeigeStatus(`Dein Tagesbestwert (${fmt(save.tagBest)} Punkte) steht noch.`); }
    kontoHinweis('kontoBox', neuerRekord);
    if (!$('ende').open) $('ende').showModal();
  }, SCHNELL ? 0 : 1300);
}

// ---------------------------------------------------------------- Tagesrangliste (geprüft)
const PS = () => window.PlaySaal, CFG = () => window.PLAYSAAL_CFG || {};
function zeigeStatus(text, gut = false) { const el = $('endeStatus'); el.textContent = text; el.className = 'status' + (gut ? ' ok' : ''); el.hidden = false; }
async function melden(l) {
  const p = PS(); if (!p || !p.online) return { status: 'lokal' };
  if (!(p.hatSitzung && p.hatSitzung())) return { status: 'gast' };
  try {
    const tk = p.token && p.token(); if (!tk) return { status: 'gast' };
    const r = await fetch(CFG().url + '/functions/v1/rote-welle-lauf', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tk, apikey: CFG().key || '' }, body: JSON.stringify(l) });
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
  const res = p && p.online && p.rpc ? await p.rpc('rote_welle_rangliste', { p_zeitraum: zeit, p_anzahl: 50 }).catch(() => null) : null;
  if (zeit !== rangZeit) return;
  if (!res || res.fehler || !Array.isArray(res.daten)) { liste.textContent = 'Die Rangliste ist gerade nicht erreichbar.'; return; }
  liste.textContent = '';
  if (!res.daten.length) { liste.textContent = zeit === 'heute' ? 'Heute noch kein Eintrag. Spiel den Tagesverkehr!' : 'Noch keine Einträge.'; return; }
  for (const r of res.daten) {
    const li = document.createElement('li'); if (r.ich) li.className = 'ich';
    const a = document.createElement('span'); a.className = 'pl'; a.textContent = String(r.platz);
    const b = document.createElement('span'); b.className = 'av'; b.textContent = avatar(p, r.avatar);
    const c = document.createElement('span'); c.className = 'nm'; c.textContent = r.name + (r.ich ? ' (du)' : '');
    const d = document.createElement('b'); d.textContent = Number(r.punkte).toLocaleString('de-DE');
    const s = document.createElement('small'); s.textContent = `${Number(r.autos) || 0} 🚗`; d.appendChild(s);
    li.append(a, b, c, d); liste.appendChild(li);
  }
}

async function teilen() {
  const url = `https://playsaal.com/spiele/rote-welle?r=${st.score}`;
  const text = `Ich habe bei Rote Welle ${fmt(st.score)} Punkte geschafft – ${fmt(st.durch)} Autos sicher über die Kreuzung. Schaffst du mehr?`;
  try { if (navigator.share) { await navigator.share({ title: 'Rote Welle', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert – schick ihn an deine Freunde!'); } catch { toast(url, 5000); }
}
function kontoHinweis(id, anlass = true) {
  const P = window.PlaySaal; let z = false;
  try { z = !!(P && P.hostOk && !P.user() && save.spiele >= 2 && anlass); } catch { z = false; }
  $(id).hidden = !z;
}
function kontoAnlegen() { try { window.PlaySaal && window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } }

// ---------------------------------------------------------------- Leinwand
const cv = $('cv'), ctx = cv.getContext('2d');
let k = 1, ox = 0, oy = 0, dpr = 1, cw = 0, ch = 0, wackel = 0;
const OBEN = 110;                                     // Platz für Kopfzeile und Punkte
function groesse() {
  cw = window.innerWidth; ch = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  // Hochkant: Bild füllt den Schirm. Quer (Rechner): so klein, dass beide Haltelinien mit Platz davor zu sehen sind.
  k = Math.min(Math.max(cw / E.BILD_W, ch / E.BILD_H), ch / 1150);
  ox = cw / 2 - E.MITTE.x * k; oy = OBEN * 0.5 + (ch - OBEN * 0.5) / 2 - E.MITTE.y * k;
  if (E.BILD_W * k >= cw) ox = Math.min(0, Math.max(cw - E.BILD_W * k, ox)); else ox = (cw - E.BILD_W * k) / 2;
  if (E.BILD_H * k >= ch) oy = Math.min(0, Math.max(ch - E.BILD_H * k, oy));
}
const sx = (x) => ox + x * k, sy = (y) => oy + y * k;

// Ampel-Standorte (Welt): Gehäuse rechts der Zufahrt, Haltebalken über die eigene Spur
const AMPEL = [
  { x: 612, y: 1112, bar: [474, 1084, 586, 1084] },
  { x: 326, y: 510, bar: [352, 538, 466, 538] },
  { x: 182, y: 948, bar: [208, 814, 208, 920] },
  { x: 758, y: 668, bar: [731, 696, 731, 810] }
];

// Schnee (nur Bild)
const flocken = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, v: 0.03 + Math.random() * 0.06, w: Math.random() * 6 }));

function zeichneAmpel(c, a, gruen) {
  const A = AMPEL[a], s = Math.max(0.55, k * 1.15);
  // Haltebalken
  c.lineCap = 'round';
  c.lineWidth = Math.max(4, 9 * k);
  c.strokeStyle = gruen ? 'rgba(40,230,110,.85)' : 'rgba(255,50,40,.9)';
  c.shadowColor = gruen ? '#2bff7a' : '#ff2a1f'; c.shadowBlur = 14;
  c.beginPath(); c.moveTo(sx(A.bar[0]), sy(A.bar[1])); c.lineTo(sx(A.bar[2]), sy(A.bar[3])); c.stroke();
  // Gehäuse
  const w = 34 * s, h = 76 * s, x = sx(A.x) - w / 2, y = sy(A.y) - h / 2;
  c.shadowBlur = 0;
  c.fillStyle = '#1b1d26'; c.strokeStyle = '#fff'; c.lineWidth = 2;
  c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 9 * s) : c.rect(x, y, w, h); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + w / 2, y + 2, w * 0.55, 6 * s, 0, Math.PI, 0); c.fill();   // Schneehaube
  const lampe = (cy, on, farbe) => {
    c.beginPath(); c.arc(x + w / 2, cy, 11 * s, 0, Math.PI * 2);
    c.fillStyle = on ? farbe : 'rgba(255,255,255,.12)'; c.shadowColor = farbe; c.shadowBlur = on ? 18 : 0; c.fill(); c.shadowBlur = 0;
  };
  lampe(y + h * 0.29, !gruen, '#ff3b2f');
  lampe(y + h * 0.71, gruen, '#2bea72');
}

function zeichneAuto(c, auto, t) {
  const im = SPRITE[auto.typ]; if (!ok(im)) return;
  const p = E.punkt(auto.weg, auto.s), ang = Math.atan2(p[2], -p[3]);
  const sc = (auto.b * k) / im.naturalWidth, w = im.naturalWidth * sc, h = im.naturalHeight * sc;
  c.save(); c.translate(sx(p[0]), sy(p[1])); c.rotate(ang);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.roundRect ? c.roundRect(-w * 0.42 + 3, -h / 2 + 5, w * 0.84, h, 10 * k) : c.rect(-w * 0.42, -h / 2, w * 0.84, h); c.fill();
  c.drawImage(im, -w / 2, -h / 2, w, h);
  // Blinker bis zum Ende der Kurve
  if (auto.wende && auto.s < auto.weg.L[auto.weg.L.length - 2] && Math.floor(t * 2.6) % 2 === 0) {
    const sxb = (auto.wende === 1 ? 1 : -1) * w * 0.4;
    c.fillStyle = '#ffb300'; c.shadowColor = '#ffb300'; c.shadowBlur = 14;
    for (const yy of [-h * 0.44, h * 0.44]) { c.beginPath(); c.arc(sxb, yy, Math.max(3, 9 * k), 0, Math.PI * 2); c.fill(); }
    c.shadowBlur = 0;
  }
  c.restore();
  // Geduld: Ring füllt sich, wenn das Auto steht
  if (auto.warte > 1.5) {
    const f = Math.min(1, auto.warte / E.GEDULD), r = Math.max(14, 30 * k);
    const x = sx(p[0]), y = sy(p[1]);
    c.lineWidth = Math.max(3, 7 * k); c.strokeStyle = 'rgba(0,0,0,.35)';
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = f < 0.5 ? '#ffd21c' : f < 0.8 ? '#ff9200' : '#ff3b2f';
    c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); c.stroke();
    if (auto.warte >= E.HUPEN) { c.fillStyle = '#fff'; c.font = `700 ${Math.round(Math.max(16, 34 * k))}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x, y); }
  }
}

function draw(dt, t) {
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, cw, ch);
  let dx = 0, dy = 0;
  if (wackel > 0 && motion()) { dx = (Math.random() - 0.5) * 14 * wackel; dy = (Math.random() - 0.5) * 14 * wackel; wackel = Math.max(0, wackel - dt); }
  c.translate(dx, dy);
  c.save(); c.beginPath(); c.rect(sx(0), sy(0), E.BILD_W * k, E.BILD_H * k); c.clip();
  if (ok(hintergrund)) c.drawImage(hintergrund, sx(0), sy(0), E.BILD_W * k, E.BILD_H * k);
  else { c.fillStyle = '#2a2f55'; c.fillRect(0, 0, cw, ch); }
  if (ok(DEKO.schneemann)) { const w = 92 * k; c.drawImage(DEKO.schneemann, sx(150) - w / 2, sy(1270) - w / 2, w, w * DEKO.schneemann.naturalHeight / DEKO.schneemann.naturalWidth); }
  if (st) {
    for (let a = 0; a < 4; a++) zeichneAmpel(c, a, st.gruen[a]);
    for (const auto of st.autos) zeichneAuto(c, auto, t);
    // Ankündigung: wartende Autos außerhalb des Bildes
    for (let a = 0; a < 4; a++) if (st.warteschlange[a] > 0) {
      const A = AMPEL[a], ex = [sx(530), sx(410), 14, cw - 14][a], ey = [ch - 16, OBEN + 14, sy(870), sy(756)][a];
      c.fillStyle = 'rgba(255,146,0,.95)'; c.font = `700 ${Math.round(Math.max(13, 26 * k))}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('+' + st.warteschlange[a], Math.min(cw - 18, Math.max(18, ex)), Math.min(ch - 16, Math.max(OBEN, ey)));
      void A;
    }
  }
  c.restore();
  // Effekte
  for (const e of effekte) {
    e.life -= dt;
    if (e.wolke && ok(DEKO.wolke)) {
      const f = 1 - Math.max(0, e.life) / 1.6, w = (160 + f * 120) * k;
      c.globalAlpha = Math.min(1, e.life * 1.5); c.drawImage(DEKO.wolke, sx(e.x) - w / 2, sy(e.y) - w * 0.36, w, w * 0.72); c.globalAlpha = 1;
    }
  }
  effekte = effekte.filter((e) => e.life > 0 || (st && st.over && e.wolke));
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of popups) {
    p.life -= dt; p.y -= 90 * dt;
    const x = Math.min(cw - 30, Math.max(30, sx(p.x))), y = Math.min(ch - 30, Math.max(OBEN + 20, sy(p.y)));
    c.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    c.font = `700 ${Math.round(Math.max(18, 30 * k))}px Fredoka, sans-serif`;
    c.lineWidth = 5; c.strokeStyle = '#11121A'; c.strokeText(p.text, x, y);
    c.fillStyle = '#FFD21C'; c.fillText(p.text, x, y);
    if (p.icon && ok(p.icon)) { const w = Math.max(22, 40 * k); c.drawImage(p.icon, x + w * 0.9, y - w / 2, w, w); }
  }
  popups = popups.filter((p) => p.life > 0);
  for (const h of hupen) { h.life -= dt; }
  hupen = hupen.filter((h) => h.life > 0);
  c.globalAlpha = 1;
  // Schnee
  if (motion()) {
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flocken) {
      f.y += f.v * dt; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      const x = f.x * cw + Math.sin(t * 0.8 + f.w) * 8;
      c.beginPath(); c.arc(x, f.y * ch, f.r, 0, Math.PI * 2); c.fill();
    }
  }
  if (!st || $('spiel').hidden) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = 'rgba(17,18,26,.45)'; c.fillRect(0, 0, cw, ch); }
}

let last = 0, acc = 0, uhr = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const d = Math.min(0.1, last ? (ts - last) / 1000 : 0); last = ts; uhr += d;
  if (st && !pausiert && !st.over) {
    acc += d; let n = 0;
    while (acc >= E.DT && n < 6) { acc -= E.DT; tick(); n++; if (st.over) break; }
    if (n === 6) acc = 0;
    if (tippBis > 0) { tippBis -= d; if (tippBis <= 0) $('tipp').hidden = true; }
  }
  hud();
  draw(d, uhr);
}

// ---------------------------------------------------------------- Bedienung
function zufahrtBei(clientX, clientY) {
  const x = (clientX - ox) / k - E.MITTE.x, y = (clientY - oy) / k - E.MITTE.y;
  if (Math.abs(y) > Math.abs(x)) return y > 0 ? 0 : 1;
  return x < 0 ? 2 : 3;
}
function umschalten(a) {
  if (!st || st.over || pausiert) return;
  if (E.schalten(st, a)) klick(st.gruen[a]);
  if (tippBis > 0) { tippBis = 0; $('tipp').hidden = true; }
}
cv.addEventListener('pointerdown', (e) => {
  if (!st || $('spiel').hidden) return;
  e.preventDefault();
  audio(); ladeTon(); if (save.musik && musikEl?.paused && !st.over) musikAn();
  if (e.clientY < OBEN - 20) return;
  umschalten(zufahrtBei(e.clientX, e.clientY));
});
document.addEventListener('keydown', (e) => {
  if (!st || $('spiel').hidden || st.over || document.querySelector('dialog[open]')) return;
  const a = { ArrowDown: 0, ArrowUp: 1, ArrowLeft: 2, ArrowRight: 3, s: 0, w: 1, a: 2, d: 3 }[e.key];
  if (a !== undefined) { audio(); ladeTon(); umschalten(a); e.preventDefault(); }
  else if (e.key === 'Escape' || e.key === 'p') pause();
});

function pause() { if (!st || st.over) return; anhalten(); if (!$('pause').open) $('pause').showModal(); }
function weiter() { $('pause').close(); pausiert = false; last = 0; acc = 0; musikAn(); }

$('btnPlay').addEventListener('click', () => start('frei'));
$('btnTag').addEventListener('click', () => start('tag'));
$('btnRang').addEventListener('click', () => rangliste('heute'));
$('btnRangE').addEventListener('click', () => rangliste('heute'));
for (const b of document.querySelectorAll('#rTabs button')) b.addEventListener('click', () => rangliste(b.dataset.z));
$('rZu').addEventListener('click', () => $('rang').close());
$('btnPause').addEventListener('click', pause);
$('btnWeiter').addEventListener('click', weiter);
$('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); });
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
document.addEventListener('visibilitychange', () => { if (document.hidden && spielt()) pause(); else if (document.hidden) musikAus(); });
window.addEventListener('resize', groesse);
setTimeout(() => { if (!$('menu').hidden) kontoHinweis('kontoBoxMenu'); }, 1500);

setMuted(muted);
$('btnMusik').setAttribute('aria-pressed', String(save.musik));
$('btnMusik').setAttribute('aria-label', save.musik ? 'Musik ausschalten' : 'Musik einschalten');
groesse();
openMenu();
requestAnimationFrame(frame);

// Für Tests
window.__rotewelle = {
  get st() { return st; }, E, get modus() { return modus; }, get pausiert() { return pausiert; },
  schalten: (a) => umschalten(a), schritte: (n) => { for (let i = 0; i < n && st && !st.over; i++) tick(); },
  zufahrtBei, schirm: (x, y) => [sx(x), sy(y)]
};
