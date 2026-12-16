// Neonschwarm – Oberfläche: Menü, Levelauswahl, Leinwand (Weltraum, Schiffe, Neon-Effekte), Steuerung, Ton, Speichern, Teilen.
import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const KEY = 'neonschwarm.v1', MUTE = 'neonschwarm.muted';
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                      // nur für Tests: keine Wartezeiten, keine Musik
const IMG = new URL('./img/', import.meta.url).href;
const SND_URL = new URL('./sound/', import.meta.url).href;
const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const sterneText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------------------------------------------------------------- Spielstand
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
let save = E.ladeStand(lies(KEY));
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat/voll */ } }
const sterneSumme = () => Object.values(save.sterne).reduce((a, b) => a + b, 0);

// Herausforderung per Link: ?l=Level&p=Punkte oder ?r=Punkte&w=Welle (Endlos)
const ZIEL = (() => {
  const l = parseInt(Q.get('l'), 10), p = parseInt(Q.get('p'), 10), r = parseInt(Q.get('r'), 10), w = parseInt(Q.get('w'), 10);
  if (l >= 1 && l <= E.LEVELS && p > 0 && p < 1e9) return { modus: 'level', lvl: l, punkte: p };
  if (r > 0 && r < 1e10) return { modus: 'endlos', punkte: r, welle: w > 0 && w < 10000 ? w : 0 };
  return null;
})();

// ---------------------------------------------------------------- Bilder
function bild(name) { const im = new Image(); im.decoding = 'async'; im.src = IMG + name + '.webp'; im.onload = () => { cache.clear(); }; return im; }
const B = {};
for (const n of ['schiff', 'boss', 'boss-frost', 'boss-sonne', 'boss-thron', 'weltraum', 'weltraum-eis', 'weltraum-glut', 'cyan', 'magenta', 'green', 'red',
  'schild', 'teiler', 'teilchen', 'minen', 'mine', 'phantom', 'strahler', 'brut', 'brutling']) B[n] = bild(n);
const BOSSBILD = { mutter: 'boss', frost: 'boss-frost', sonne: 'boss-sonne', thron: 'boss-thron' };
const BOSSNAME = { mutter: 'Schwarmmutter', frost: 'Frostkoloss', sonne: 'Sonnenschlund', thron: 'Schwarmthron' };
const KERNFARBE = { mutter: '255,120,240', frost: '120,220,255', sonne: '255,170,60', thron: '255,90,230' };
const FARBE = { cyan: '#38e8ff', magenta: '#ff3fd2', green: '#9dff3a', red: '#ff3b3b', schild: '#5cc8ff', teiler: '#ff8a1f', teilchen: '#ff8a1f', minen: '#ffd21c', phantom: '#b57bff', strahler: '#ffe8a8', brut: '#ff4fb8', brutling: '#9dff3a' };
const cache = new Map();
// Leuchtende Kugeln und Schüsse einmal vorzeichnen (schneller als shadowBlur in jedem Bild)
function glow(key, w, h, draw) {
  const k = key + '|' + dpr;
  let c = cache.get(k);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr); draw(g, w, h); cache.set(k, c);
  }
  return c;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function orb(g, w, h, innen, aussen) {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, '#fff'); r.addColorStop(0.22, innen); r.addColorStop(0.5, aussen); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
}
const SPR = {
  kugel: () => glow('kugel', 26, 26, (g, w, h) => orb(g, w, h, '#ff7be8', 'rgba(255,40,200,.45)')),
  bolzen: () => glow('bolzen', 16, 34, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2); r.addColorStop(0, 'rgba(255,170,40,.75)'); r.addColorStop(1, 'rgba(255,120,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6c8'; rrect(g, w / 2 - 2.2, 6, 4.4, h - 12, 2.2); g.fill();
  }),
  od: () => glow('od', 18, 36, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2); r.addColorStop(0, 'rgba(80,240,255,.85)'); r.addColorStop(1, 'rgba(0,160,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.fillStyle = '#eaffff'; rrect(g, w / 2 - 2.6, 5, 5.2, h - 10, 2.6); g.fill();
  }),
  drohne: () => glow('drohne', 12, 22, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2); r.addColorStop(0, 'rgba(255,210,28,.8)'); r.addColorStop(1, 'rgba(255,150,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w / 2 - 1.5, 5, 3, h - 10);
  }),
  funke: (farbe) => glow('f' + farbe, 16, 16, (g, w, h) => orb(g, w, h, farbe, (farbe.length === 4 ? '#' + farbe[1] + farbe[1] + farbe[2] + farbe[2] + farbe[3] + farbe[3] : farbe) + '55'))
};

// ---------------------------------------------------------------- Ton
let muted = lies(MUTE) === '1';
let ac = null;
const SND = ['laser', 'explosion', 'treffer', 'boss-explosion', 'boss-anflug', 'powerup'];
const puffer = {};
function audio() {
  if (muted) return null;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
  return ac;
}
function ladeTon() {
  const a = audio(); if (!a) return;
  for (const k of SND) {
    if (puffer[k] !== undefined) continue;
    puffer[k] = null;
    fetch(SND_URL + k + '.mp3').then((r) => r.arrayBuffer()).then((b) => a.decodeAudioData(b)).then((d) => { puffer[k] = d; }).catch(() => { /* ohne diesen Klang */ });
  }
}
const zuletzt = {};
function spiele(k, vol = 0.6, rate = 1, abstand = 0) {
  const a = audio(); const b = puffer[k]; if (!a || !b || SCHNELL) return;
  const jetzt = a.currentTime;
  if (abstand && zuletzt[k] && jetzt - zuletzt[k] < abstand) return;
  zuletzt[k] = jetzt;
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(a.destination); s.start();
}
function piep(f0, f1, dauer, vol, typ = 'square') {
  const a = audio(); if (!a || SCHNELL) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dauer + 0.02);
}
function setMuted(m) {
  muted = m; try { localStorage.setItem(MUTE, m ? '1' : '0'); } catch { /* egal */ }
  $('btnSound').setAttribute('aria-pressed', String(!m)); $('btnSound').setAttribute('aria-label', m ? 'Ton einschalten' : 'Ton ausschalten');
  if (!m) ladeTon();
}

// ---------------------------------------------------------------- Musik: normale Wellen und Bosse
const musik = { normal: null, boss: null, aktiv: null };
function lied(art) {
  if (!musik[art]) { const el = new Audio(SND_URL + (art === 'boss' ? 'boss-musik.mp3' : 'musik.mp3')); el.loop = true; el.volume = art === 'boss' ? 0.42 : 0.38; el.preload = 'none'; musik[art] = el; }
  return musik[art];
}
function musikAn(art = musik.aktiv || 'normal') {
  if (!save.musik || SCHNELL) { musik.aktiv = art; return; }
  const andere = art === 'boss' ? 'normal' : 'boss';
  try { musik[andere]?.pause(); } catch { /* egal */ }
  const el = lied(art);
  if (musik.aktiv !== art) { try { el.currentTime = 0; } catch { /* egal */ } }
  musik.aktiv = art;
  el.play().catch(() => { /* erst nach einer Berührung erlaubt */ });
}
function musikAus() { for (const k of ['normal', 'boss']) try { musik[k]?.pause(); } catch { /* egal */ } }
function setMusik(on) {
  save.musik = on; persist();
  $('btnMusik').setAttribute('aria-pressed', String(on)); $('btnMusik').setAttribute('aria-label', on ? 'Musik ausschalten' : 'Musik einschalten');
  if (on && spielt()) musikAn(); else musikAus();
}

// ---------------------------------------------------------------- Kleine Helfer
let toastTimer = 0;
function toast(t, ms = 2400) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }
function zeige(id) { for (const s of ['menu', 'levels', 'spiel']) $(s).hidden = s !== id; $('btnPause').hidden = id !== 'spiel'; }
let st = null, pausiert = false, endeTimer = 0;
const spielt = () => !$('spiel').hidden && st && st.phase === 'kampf' && !pausiert;

// ---------------------------------------------------------------- Menü
function openMenu() {
  anhalten(); st = null; musikAus();
  for (const d of ['ende', 'pause', 'awards']) if ($(d).open) $(d).close();
  $('wahl').hidden = true;
  zeige('menu');
  const frei = E.freigeschaltet(save);
  $('mSterne').textContent = sterneSumme() + '/' + E.LEVELS * 3;
  $('mRekord').textContent = save.rekord ? fmt(save.rekord) : '–';
  const levelPunkte = Object.values(save.best).reduce((a, b) => a + b, 0);   // Summe der Bestwerte aller Level
  $('mPunkte').textContent = levelPunkte ? fmt(levelPunkte) : '–';
  $('btnKampagne').textContent = sterneSumme() ? `Weiter · Level ${frei}` : 'Start · Level 1';
  $('endlosInfo').textContent = save.welle ? `Beste Welle ${save.welle}` : 'Wie weit kommst du?';
  $('awardZahl').textContent = save.awards.length + '/' + E.AWARDS.length;
  if (ZIEL) {
    $('ziel').hidden = false;
    $('ziel').innerHTML = ZIEL.modus === 'level'
      ? `Herausforderung: Schaffe in <b>Level ${ZIEL.lvl}</b> mehr als <b>${fmt(ZIEL.punkte)}</b> Punkte!<small class="dein">${save.best[ZIEL.lvl] ? `Dein Bestwert dort: ${fmt(save.best[ZIEL.lvl])}` + (save.best[ZIEL.lvl] > ZIEL.punkte ? ' – geschafft ✓' : '') : 'Du hast dieses Level noch nicht geschafft.'}</small><button type="button" id="btnZiel">Annehmen</button>`
      : `Herausforderung: Knacke <b>${fmt(ZIEL.punkte)}</b> Punkte im Endlosmodus` + (ZIEL.welle ? ` – dein Gegner kam bis Welle <b>${ZIEL.welle}</b>.` : '!') + '<button type="button" id="btnZiel">Annehmen</button>';
    $('btnZiel').addEventListener('click', () => ZIEL.modus === 'level' ? starte('level', ZIEL.lvl) : starte('endlos'));
  }
  kontoHinweis('kontoBoxMenu');
}

function openLevels() {
  zeige('levels');
  const frei = E.freigeschaltet(save);
  const box = $('sektoren'); box.innerHTML = '';
  E.SEKTOREN.forEach((sk, s) => {
    const div = document.createElement('div'); div.className = 'sektor'; div.style.setProperty('--sf', sk.farbe);
    let summe = 0; for (let i = 1; i <= 10; i++) summe += save.sterne[s * 10 + i] || 0;
    div.innerHTML = `<h3>Sektor ${s + 1} · ${sk.name}<small>${summe}/30 ★</small></h3><div class="raster"></div>`;
    const r = div.querySelector('.raster');
    for (let i = 1; i <= 10; i++) {
      const n = s * 10 + i, stars = save.sterne[n] || 0;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lv' + (i === 5 || i === 10 ? ' boss' : '') + (n === frei && !stars ? ' neu' : '');
      b.disabled = n > frei && !(ZIEL && ZIEL.modus === 'level' && ZIEL.lvl === n);
      b.innerHTML = `${i === 10 ? '<span class="bt">👑</span>' : i === 5 ? '<span class="bt">👾</span>' : ''}<b>${n}</b><span class="st">${'★'.repeat(stars)}<i>${'★'.repeat(n > frei ? 0 : 3 - stars)}</i></span><span class="pk">${save.best[n] ? fmt(save.best[n]) : ''}</span>`;
      b.setAttribute('aria-label', `Level ${n}${b.disabled ? ', gesperrt' : stars ? `, ${stars} Sterne, Bestwert ${fmt(save.best[n] || 0)} Punkte` : ''}`);
      b.addEventListener('click', () => starte('level', n));
      r.appendChild(b);
    }
    box.appendChild(div);
  });
  const neu = box.querySelector('.lv.neu'); if (neu) neu.scrollIntoView({ block: 'center' });
}

function openAwards() {
  const ul = $('awListe'); ul.innerHTML = '';
  for (const a of E.AWARDS) {
    const li = document.createElement('li'); if (save.awards.includes(a.id)) li.className = 'ja';
    li.innerHTML = `<i>${a.icon}</i><b>${a.name}</b><small>${a.text}</small>`;
    ul.appendChild(li);
  }
  $('awards').showModal();
}
function award(id) {
  if (save.awards.includes(id)) return;
  const a = E.AWARDS.find((x) => x.id === id); if (!a) return;
  save.awards.push(id); persist();
  toast(`🏆 Auszeichnung: ${a.name}`, 2800);
}

// ---------------------------------------------------------------- Spiel starten
let modus = 'level', lvl = 1;
function starte(m, n = 1) {
  modus = m; lvl = n;
  for (const d of ['ende', 'pause']) if ($(d).open) $(d).close();
  clearTimeout(endeTimer);
  const seed = Q.has('seed') ? parseInt(Q.get('seed'), 10) | 0 : (Math.random() * 2 ** 31) | 0;
  st = E.neu({ modus: m, lvl: n, seed });
  teile.length = 0; texte.length = 0; ringe.length = 0; blitz = 0; wackel = 0;
  novaKills = -1;
  zeige('spiel');
  $('bossBalken').hidden = true;
  audio(); ladeTon();
  musikAn('normal');
  pausiert = false;
  if (st.phase === 'wahl') zeigeWahl(true);
  else banner(m === 'endlos' ? 'Welle 1' : `Level ${n}`, m === 'endlos' ? 'Endlos' : E.SEKTOREN[st.sektor].name);
  hud();
  starteSchleife();
}

function banner(text, unter = '') {
  const b = $('banner'); b.hidden = true; void b.offsetWidth;
  b.innerHTML = text + (unter ? `<small>${unter}</small>` : '');
  b.hidden = false;
  clearTimeout(banner.t); banner.t = setTimeout(() => { b.hidden = true; }, SCHNELL ? 10 : 1800);
}

function zeigeWahl(start = false) {
  const w = $('wahl'), k = $('karten');
  $('wahlTitel').textContent = start ? 'Startausrüstung' : `Welle ${st.welleNr} geschafft!`;
  $('wahlUnter').textContent = start ? `Wähle ein Upgrade (noch ${st.startWahl})` : 'Wähle ein Upgrade';
  k.innerHTML = '';
  st.angebot.forEach((id, i) => {
    const u = E.UPGRADES[id], stufe = st.up[id];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'karte';
    const stufeText = u.max < 90 ? `<em>Stufe ${stufe + 1}/${u.max}</em>` : '';
    b.innerHTML = `<span class="ic">${u.icon}</span><b>${u.name}${stufeText}</b><span>${u.text}</span>`;
    b.addEventListener('click', () => {
      const war = st.startWahl;
      E.waehle(st, i);
      spiele('powerup', 0.45, 1.1);
      if (id !== 'reparatur' && id !== 'bonus' && st.up[id] >= u.max) award('voll');
      if (st.phase === 'wahl') { zeigeWahl(true); return; }
      w.hidden = true;
      if (war) banner(`Level ${lvl}`, E.SEKTOREN[st.sektor].name);
      else if (st.boss) bossBanner();
      else banner(modus === 'endlos' ? `Welle ${st.welleNr + 1}` : `Welle ${st.welleNr + 1}/${st.wellenGesamt}`);
      if (st.boss) musikAn('boss'); else musikAn('normal');
      hud();
    }, { once: true });
    k.appendChild(b);
  });
  w.hidden = false;
}

function bossBanner() {
  const b = st.boss; if (!b) return;
  const name = b.gross ? (modus === 'endlos' ? BOSSNAME[b.bild] : E.SEKTOREN[b.sektor].boss) : 'Wächter';
  banner(b.gross ? 'BOSS' : 'WÄCHTER', name);
  $('bossName').textContent = name;
  $('bossBalken').hidden = false;
}

// ---------------------------------------------------------------- HUD
let hudCache = '';
function hud() {
  if (!st) return;
  const p = st.p;
  const welle = modus === 'endlos' ? `Welle ${st.welleNr + 1}` : `Lv ${lvl} · Welle ${Math.min(st.welleNr + 1, st.wellenGesamt)}/${st.wellenGesamt}`;
  const key = [st.score, st.mult, welle, p.hp, p.maxHp, Math.floor(st.nova * 40), st.boss ? Math.ceil(st.boss.hp) : -1].join('|');
  if (key === hudCache) return;
  hudCache = key;
  $('score').textContent = fmt(st.score);
  $('mult').hidden = st.mult < 2; $('mult').textContent = '×' + st.mult;
  $('hudWelle').textContent = welle;
  let h = ''; for (let i = 0; i < p.maxHp; i++) h += `<i class="${i < p.hp ? '' : 'leer'}"></i>`;
  $('hudSchild').innerHTML = h;
  $('btnNova').style.setProperty('--l', st.nova.toFixed(3));
  $('btnNova').setAttribute('aria-disabled', String(st.nova < 1));
  if (st.boss) $('bossHp').style.transform = `scaleX(${Math.max(0, st.boss.hp / st.boss.maxHp)})`;
}

// ---------------------------------------------------------------- Ende
function ende(geschafft) {
  const stars = geschafft ? E.sterne(st) : 0;
  save.spiele++;
  let neuRekord = false, text = '';
  if (modus === 'level') {
    if (geschafft) {
      const alt = save.sterne[lvl] || 0;
      if (stars > alt) save.sterne[lvl] = stars;
      if (st.score > (save.best[lvl] || 0)) { neuRekord = !!save.best[lvl]; save.best[lvl] = st.score; }
      if (lvl === 1) award('erster');
      if (stars === 3) award('kratzer');
      if (lvl % 10 === 5) award('waechter');
      const bossAward = { 10: 'sektor1', 20: 'sektor2', 30: 'sektor3', 40: 'frost', 60: 'sonne', 90: 'thron' }[lvl];
      if (bossAward) award(bossAward);
      if (st.schildeGebrochen >= 10) award('schilde');
      if (sterneSumme() >= E.LEVELS * 3) award('alleSterne');
      text = st.treffer === 0 ? 'Kein einziger Treffer – perfekt!' : st.treffer === 1 ? 'Nur ein Treffer. Ohne Treffer gibt es 3 Sterne.' : `${st.treffer} Treffer eingesteckt. Weniger Treffer = mehr Sterne.`;
      text += neuRekord ? ' Neuer Bestwert für dieses Level!' : ` Dein Bestwert in Level ${lvl}: ${fmt(save.best[lvl])}.`;
      if (ZIEL && ZIEL.modus === 'level' && ZIEL.lvl === lvl) text += st.score > ZIEL.punkte ? ` Herausforderung (${fmt(ZIEL.punkte)}) geschlagen!` : ` Für die Herausforderung fehlen ${fmt(ZIEL.punkte - st.score + 1)} Punkte.`;
    } else text = `Zerstört in Welle ${st.welleNr + 1} von ${st.wellenGesamt}. Tipp: Bleib unten und weiche seitlich aus – die Nova rettet dich, wenn es eng wird.`;
  } else {
    const w = st.welleNr + 1;
    neuRekord = st.score > save.rekord;
    if (neuRekord) save.rekord = st.score;
    if (w > save.welle) save.welle = w;
    text = `Bis Welle ${w} gekommen` + (st.bosseBesiegt ? `, ${st.bosseBesiegt} ${st.bosseBesiegt === 1 ? 'Boss' : 'Bosse'} besiegt.` : '.') + (neuRekord ? ' Neuer Rekord!' : ` Rekord: ${fmt(save.rekord)}.`);
  }
  if (st.bosseBesiegt) save.bosse += st.bosseBesiegt;
  persist();
  $('endSterne').hidden = modus !== 'level' || !geschafft;
  [...$('endSterne').children].forEach((s, i) => s.classList.toggle('an', i < stars));
  $('endeTitel').textContent = geschafft ? (lvl === E.LEVELS ? 'Schwarm besiegt!' : 'Level geschafft!') : modus === 'endlos' ? 'Schiff zerstört' : 'Schiff zerstört';
  $('endePunkte').textContent = fmt(st.score);
  $('endeKlein').textContent = modus === 'endlos' ? `Punkte · Welle ${st.welleNr + 1}` : 'Punkte';
  $('endeText').textContent = text;
  const naechst = $('btnNaechstes');
  naechst.hidden = !(modus === 'level' && geschafft && lvl < E.LEVELS);
  $('btnNochmal').className = naechst.hidden ? 'gross' : 'mittel';
  $('btnNochmal').textContent = geschafft ? 'Nochmal (mehr Sterne?)' : 'Nochmal';
  kontoHinweis('kontoBox', save.spiele >= 2);
  musikAus();
  $('ende').showModal();
}

async function teilen() {
  const url = modus === 'level' ? `https://playsaal.com/spiele/neonschwarm?l=${lvl}&p=${st.score}` : `https://playsaal.com/spiele/neonschwarm?r=${st.score}&w=${st.welleNr + 1}`;
  const stars = E.sterne(st);
  const text = modus === 'level'
    ? (st.phase === 'geschafft' ? `Ich habe Level ${lvl} in Neonschwarm mit ${fmt(st.score)} Punkten geschafft ${sterneText(stars)}. Schaffst du mehr?` : `Neonschwarm Level ${lvl}: ${fmt(st.score)} Punkte. Schaffst du mehr?`)
    : `Ich bin in Neonschwarm bis Welle ${st.welleNr + 1} gekommen – ${fmt(st.score)} Punkte. Hältst du länger durch?`;
  try { if (navigator.share) { await navigator.share({ title: 'Neonschwarm', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert – schick ihn an deine Freunde!'); } catch { toast(url, 5000); }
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
let dpr = 1, cw = 0, ch = 0, k = 1, ox = 0, oy = 0;
function groesse() {
  cw = window.innerWidth; ch = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  // Welt 360 × 640: passt in die Höhe unter der Kopfzeile, auf breiten Schirmen mittig
  const oben = 0;
  k = Math.min(cw / E.W, (ch - oben) / E.H);
  ox = (cw - E.W * k) / 2; oy = oben + (ch - oben - E.H * k) / 2;
  cache.clear();
  sterneNeu();
}
window.addEventListener('resize', groesse);

// Sterne in drei Ebenen (Bildschirm-Koordinaten)
let sterne = [];
function sterneNeu() {
  const r = E.zufall(7), n = Math.round(cw * ch / 2600);
  sterne = [];
  for (let i = 0; i < n; i++) { const e = i % 3; sterne.push({ x: r() * cw, y: r() * ch, e, s: [0.7, 1.1, 1.7][e], v: [14, 32, 70][e], f: r() < 0.15 ? '#9fdcff' : r() < 0.2 ? '#ffc6f2' : '#ffffff', a: 0.4 + r() * 0.6 }); }
}

// Effekte
const teile = [], texte = [], ringe = [];
let blitz = 0, blitzFarbe = '#fff', wackel = 0, bgY = 0, novaKills = -1;
function funken(x, y, farbe, n, speed = 160, leben = 0.6) {
  for (let i = 0; i < n && teile.length < 600; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    teile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: leben * (0.6 + Math.random() * 0.6), L: leben, f: farbe, s: 0.6 + Math.random() * 0.9 });
  }
}
function ring(x, y, farbe, r1, dauer = 0.4, breite = 3) { if (ringe.length < 40) ringe.push({ x, y, f: farbe, r1, t: 0, d: dauer, b: breite }); }
function schwebText(x, y, t, farbe = '#fff', gross = false) { if (texte.length < 40) texte.push({ x, y, t, f: farbe, l: 0.9, g: gross }); }
function wackeln(s) { if (!ruhig()) wackel = Math.max(wackel, s); }

function ereignisse() {
  for (const e of st.ev) {
    switch (e.t) {
      case 'schuss': spiele('laser', 0.11, 0.95 + Math.random() * 0.15, 0.085); break;
      case 'rakete': piep(300, 900, 0.18, 0.04, 'sawtooth'); break;
      case 'gegnerSchuss': piep(900, 380, 0.09, 0.025, 'triangle'); break;
      case 'treffer': funken(e.x, e.y, '#ffd9a0', 3, 90, 0.25); break;
      case 'kill': {
        const f = FARBE[e.typ] || '#fff';
        funken(e.x, e.y, f, 16, 190, 0.7); funken(e.x, e.y, '#fff', 5, 120, 0.35);
        ring(e.x, e.y, f, 34, 0.35, 3);
        if (e.pts) schwebText(e.x, e.y - 8, '+' + e.pts, f);
        spiele('explosion', e.typ === 'green' ? 0.38 : 0.26, e.typ === 'green' ? 0.85 : e.typ === 'cyan' ? 1.25 : 1.05, 0.04);
        if (novaKills >= 0) novaKills++;
        break;
      }
      case 'kombo': schwebText(e.x, e.y - 26, 'KOMBO ×' + e.mult, '#FFD21C', true); piep(500, 1200, 0.16, 0.05, 'square'); if (e.mult >= 5) award('kombo'); break;
      case 'kern': funken(e.x, e.y, '#ffb0f5', 4, 120, 0.3); break;
      case 'bossTreffer': funken(e.x, e.y, '#d8b4ff', 2, 90, 0.25); break;
      case 'raketeTreffer': funken(e.x, e.y, '#ffb347', 10, 160, 0.4); ring(e.x, e.y, '#ffb347', 26, 0.3); break;
      case 'kugelWeg': funken(e.x, e.y, '#ff7be8', 2, 60, 0.3); break;
      case 'powerup': ring(e.x, e.y, '#38e8ff', 60, 0.5, 4); funken(e.x, e.y, '#38e8ff', 20, 200, 0.6); schwebText(e.x, e.y - 20, 'OVERDRIVE!', '#38e8ff', true); spiele('powerup', 0.5); break;
      case 'getroffen': blitz = 0.35; blitzFarbe = '#ff2a4a'; wackeln(10); funken(e.x, e.y, '#ff6a6a', 26, 220, 0.6); ring(e.x, e.y, '#ff4a6a', 70, 0.45, 4); spiele('treffer', 0.6); if (navigator.vibrate && !ruhig()) try { navigator.vibrate(60); } catch { /* egal */ } break;
      case 'zerstoert':
        funken(e.x, e.y, '#ff9a1f', 80, 300, 1.2); funken(e.x, e.y, '#fff', 30, 200, 0.8); ring(e.x, e.y, '#ff9a1f', 160, 0.8, 6);
        blitz = 0.6; blitzFarbe = '#ff9a1f'; wackeln(16); spiele('boss-explosion', 0.7, 1.1);
        musikAus();
        endeTimer = setTimeout(() => ende(false), SCHNELL ? 0 : 1600);
        break;
      case 'nova':
        ring(e.x, e.y, '#ff3fd2', 520, 0.7, 10); ring(e.x, e.y, '#ffffff', 420, 0.55, 4);
        blitz = 0.5; blitzFarbe = '#ff9cf0'; wackeln(12); spiele('boss-explosion', 0.55, 1.35); spiele('treffer', 0.4, 0.8);
        novaKills = 0;
        break;
      case 'schildTreffer': funken(e.x, e.y, '#7fdcff', 3, 80, 0.25); piep(1400, 900, 0.05, 0.02, 'sine'); break;
      case 'schildBruch': funken(e.x, e.y, '#7fdcff', 22, 180, 0.6); ring(e.x, e.y, '#7fdcff', 40, 0.4, 3); schwebText(e.x, e.y - 18, 'SCHILD WEG', '#7fdcff'); piep(1800, 300, 0.25, 0.05, 'sawtooth'); break;
      case 'teilen': ring(e.x, e.y, '#ff8a1f', 30, 0.3, 3); break;
      case 'mine': piep(220, 160, 0.12, 0.03, 'triangle'); break;
      case 'mineWeg': funken(e.x, e.y, '#ffd21c', 12, 150, 0.45); ring(e.x, e.y, '#ffd21c', 26, 0.3, 2); spiele('explosion', 0.18, 1.5, 0.04); break;
      case 'blink': funken(e.x, e.y, '#b57bff', 10, 90, 0.4); piep(600, 1500, 0.18, 0.03, 'sine'); break;
      case 'auftauchen': ring(e.x, e.y, '#b57bff', 40, 0.35, 3); break;
      case 'laserLaden': piep(300, 1200, 1.0, 0.025, 'sawtooth'); break;
      case 'laser': wackeln(3); piep(900, 200, 0.6, 0.05, 'square'); break;
      case 'heilen': ring(e.x, e.y, '#9dff3a', 90, 0.5, 3); funken(e.x, e.y, '#9dff3a', 10, 120, 0.5); break;
      case 'brut': funken(e.x, e.y, '#ff4fb8', 8, 90, 0.4); break;
      case 'bossAnflug': if (st.phase === 'kampf') bossBanner(); spiele('boss-anflug', 0.7); musikAn('boss'); break;
      case 'bossTot':
        for (let i = 0; i < 6; i++) setTimeout(() => { funken(e.x + (Math.random() - 0.5) * 160, e.y + (Math.random() - 0.5) * 80, i % 2 ? '#ff3fd2' : '#ff9a1f', 40, 260, 1); }, SCHNELL ? 0 : i * 120);
        ring(e.x, e.y, '#ff3fd2', 300, 1, 8); ring(e.x, e.y, '#ffd21c', 220, 0.8, 5);
        blitz = 0.8; blitzFarbe = '#ffffff'; wackeln(22); spiele('boss-explosion', 0.85);
        schwebText(e.x, e.y, '+' + fmt(e.pts), '#FFD21C', true);
        $('bossBalken').hidden = true;
        if (!e.gross) award('waechter');
        if (modus === 'endlos' && e.gross) award(e.bild === 'mutter' ? ['sektor1', 'sektor2', 'sektor3'][Math.min(2, e.sektor)] : e.bild === 'thron' ? 'thron' : e.bild);
        break;
      case 'welle':
        musikAn('normal');
        if (modus === 'endlos' && st.welleNr >= 10) award('endlos10');
        if (modus === 'endlos' && st.welleNr >= 25) award('endlos25');
        setTimeout(() => { if (st && st.phase === 'wahl') zeigeWahl(); }, SCHNELL ? 0 : 700);
        break;
      case 'geschafft':
        if (e.bonus) schwebText(E.W / 2, E.H * 0.45, 'Bonus +' + fmt(e.bonus), '#FFD21C', true);
        endeTimer = setTimeout(() => ende(true), SCHNELL ? 0 : 1500);
        break;
    }
  }
  st.ev.length = 0;
  if (novaKills >= 5) { award('nova'); novaKills = -1; }
}

// ---------------------------------------------------------------- Zeichnen
function zeichne(dt) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Hintergrund: Weltraumbild scrollt langsam, darüber Sterne
  const bg = B[st ? (E.SEKTOREN[st.sektor].bg === 'weltraum' ? 'weltraum' : 'weltraum-' + E.SEKTOREN[st.sektor].bg) : 'weltraum'];
  ctx.fillStyle = '#04050c'; ctx.fillRect(0, 0, cw, ch);
  if (bg.complete && bg.naturalWidth) {
    const s = Math.max(cw / bg.naturalWidth, 0.5), h = bg.naturalHeight * s;
    bgY = (bgY + dt * 12) % h;
    for (let y = bgY - h; y < ch; y += h) ctx.drawImage(bg, (cw - bg.naturalWidth * s) / 2, y, bg.naturalWidth * s, h);
  }
  if (st) {
    const sf = E.SEKTOREN[st.sektor].farbe;
    const gr = ctx.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, sf + '30'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, sf + '18');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
  }
  const tempo = st && st.overdrive > 0 ? 3 : 1;
  for (const s of sterne) {
    s.y += s.v * dt * tempo; if (s.y > ch) { s.y -= ch; s.x = Math.random() * cw; }
    ctx.globalAlpha = s.a; ctx.fillStyle = s.f;
    if (tempo > 1 && s.e === 2) ctx.fillRect(s.x, s.y, s.s, s.s * 8); else ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  if (!st) return;

  let sx = 0, sy = 0;
  if (wackel > 0) { sx = (Math.random() - 0.5) * wackel; sy = (Math.random() - 0.5) * wackel; wackel = Math.max(0, wackel - dt * 40); }
  ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + sx), dpr * (oy + sy));

  // Boss
  const b = st.boss;
  if (b) {
    const im = B[BOSSBILD[b.bild] || 'boss'];
    const puls = 0.6 + 0.4 * Math.sin(st.t * 6);
    const kx = b.x, ky = b.y + b.kern * b.h, kf = KERNFARBE[b.bild] || KERNFARBE.mutter;
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(kx, ky, 0, kx, ky, b.w * 0.32);
    rg.addColorStop(0, `rgba(${kf},${0.55 * puls})`); rg.addColorStop(1, `rgba(${kf},0)`);
    ctx.fillStyle = rg; ctx.fillRect(kx - b.w * 0.4, ky - b.w * 0.4, b.w * 0.8, b.w * 0.8);
    ctx.globalCompositeOperation = 'source-over';
    if (im.complete && im.naturalWidth) ctx.drawImage(im, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    if (b.flash > 0 && im.complete) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(im, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }

  // Laser der Strahler: erst Warnlinie, dann Strahl
  for (const g of st.gegner) {
    if (!g.laser) continue;
    if (!g.laser.an) {
      ctx.globalAlpha = 0.25 + 0.5 * (g.laser.t / 1.05) * (0.6 + 0.4 * Math.sin(st.t * 30));
      ctx.strokeStyle = '#ff4a6a'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(g.x, g.y + 14); ctx.lineTo(g.x, E.H); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    } else {
      const fade = Math.min(1, (1.75 - g.laser.t) / 0.15);
      ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createLinearGradient(g.x - 16, 0, g.x + 16, 0);
      lg.addColorStop(0, 'rgba(255,200,80,0)'); lg.addColorStop(0.35, `rgba(255,210,120,${0.6 * fade})`); lg.addColorStop(0.5, `rgba(255,255,240,${fade})`); lg.addColorStop(0.65, `rgba(255,210,120,${0.6 * fade})`); lg.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = lg; ctx.fillRect(g.x - 16, g.y + 10, 32, E.H);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // Phantom: Schimmer am Ort, wo es gleich auftaucht
  for (const g of st.gegner) {
    if (g.zustand !== 'blink') continue;
    const q = Math.min(1, g.t / 0.6);
    ctx.globalAlpha = q * 0.7; ctx.strokeStyle = '#b57bff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.zx, g.zy, 22 - q * 8, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // Minen
  for (const m of st.minen) {
    const im = B.mine, s = 20 * (1 + 0.08 * Math.sin(m.t * 9));
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(m.t * 9);
    ctx.drawImage(SPR.funke('#ff5a3a'), m.x - 16, m.y - 16, 32, 32);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (im.complete && im.naturalWidth) ctx.drawImage(im, m.x - s / 2, m.y - s / 2, s, s);
    else { ctx.fillStyle = '#ffd21c'; ctx.beginPath(); ctx.arc(m.x, m.y, 8, 0, 7); ctx.fill(); }
  }

  // Gegner
  for (const g of st.gegner) {
    if (g.zustand === 'warten') continue;
    if (g.zustand === 'blink') {
      // verblasst, bevor es springt
      const im = B[g.typ], w = E.ALIENS[g.typ].w * 1.25, h = im.naturalWidth ? w * im.naturalHeight / im.naturalWidth : w;
      ctx.globalAlpha = Math.max(0, 1 - g.t / 0.35);
      if (im.complete && im.naturalWidth) ctx.drawImage(im, g.x - w / 2, g.y - h / 2, w, h);
      ctx.globalAlpha = 1;
      continue;
    }
    const A = E.ALIENS[g.typ], im = B[g.typ];
    const w = A.w * 1.25, h = im.naturalWidth ? w * im.naturalHeight / im.naturalWidth : w;
    const wob = g.zustand === 'form' ? Math.sin(st.t * 4 + g.id) * 0.08 : 0;
    let rot = wob;
    if (g.zustand === 'sturz' || g.zustand === 'rein') rot = Math.sin(g.t * 3.1) * 0.35 + (g.typ === 'red' ? (g.vx || 0) / 500 : 0);
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(rot);
    if (im.complete && im.naturalWidth) ctx.drawImage(im, -w / 2, -h / 2, w, h);
    else { ctx.fillStyle = FARBE[g.typ]; ctx.beginPath(); ctx.arc(0, 0, A.r, 0, 7); ctx.fill(); }
    if (g.flash > 0 && im.complete) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
    if (g.maxHp > 1 && g.hp < g.maxHp) {
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(g.x - 12, g.y + A.r + 4, 24, 3);
      ctx.fillStyle = FARBE[g.typ]; ctx.fillRect(g.x - 12, g.y + A.r + 4, 24 * g.hp / g.maxHp, 3);
    }
    if (g.schild > 0) {
      // Energieschild: leuchtender Bogen vorne, Balken zeigt, wie viel er noch aushält
      const q = g.schild / g.maxSchild;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.45 * q;
      ctx.strokeStyle = '#7fdcff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(g.x, g.y + 2, A.r + 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(127,220,255,.25)'; ctx.fillRect(g.x - 12, g.y - A.r - 8, 24, 3);
      ctx.fillStyle = '#7fdcff'; ctx.fillRect(g.x - 12, g.y - A.r - 8, 24 * q, 3);
    }
  }

  // Leuchtendes: Schüsse, Raketen, Drops, Funken, Ringe
  ctx.globalCompositeOperation = 'lighter';
  const bol = SPR.bolzen(), od = SPR.od(), dr = SPR.drohne();
  for (const s of st.schuesse) {
    const sp = s.art === 'od' ? od : s.art === 'd' ? dr : bol;
    const w = s.art === 'd' ? 12 : s.art === 'od' ? 18 : 16, h = s.art === 'd' ? 22 : s.art === 'od' ? 36 : 34;
    if (s.vx) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vx, -s.vy)); ctx.drawImage(sp, -w / 2, -h / 2, w, h); ctx.restore(); }
    else ctx.drawImage(sp, s.x - w / 2, s.y - h / 2, w, h);
  }
  const fo = SPR.funke('#ffb347');
  for (const m of st.raketen) {
    ctx.drawImage(fo, m.x - 9, m.y - 9, 18, 18);
    if (Math.random() < 0.7) teile.push({ x: m.x - Math.cos(m.a) * 6, y: m.y - Math.sin(m.a) * 6, vx: 0, vy: 0, l: 0.3, L: 0.3, f: '#ff8a3a', s: 0.7 });
  }
  for (const d of st.drops) {
    const p = 1 + 0.15 * Math.sin(d.t * 8);
    ctx.drawImage(SPR.funke('#38e8ff'), d.x - 16 * p, d.y - 16 * p, 32 * p, 32 * p);
  }
  for (let i = teile.length - 1; i >= 0; i--) {
    const t = teile[i]; t.l -= dt; if (t.l <= 0) { teile.splice(i, 1); continue; }
    t.x += t.vx * dt; t.y += t.vy * dt; t.vx *= 0.96; t.vy *= 0.96;
    const a = t.l / t.L, s = 10 * t.s * (0.4 + a * 0.6);
    ctx.globalAlpha = Math.min(1, a * 1.4);
    ctx.drawImage(SPR.funke(t.f), t.x - s / 2, t.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  for (let i = ringe.length - 1; i >= 0; i--) {
    const r = ringe[i]; r.t += dt; if (r.t >= r.d) { ringe.splice(i, 1); continue; }
    const q = r.t / r.d;
    ctx.globalAlpha = 1 - q; ctx.strokeStyle = r.f; ctx.lineWidth = r.b * (1 - q * 0.6);
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r1 * (0.2 + 0.8 * Math.sqrt(q)), 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Gegnerkugeln
  const ku = SPR.kugel();
  for (const kk of st.kugeln) { const d = kk.r * 5.2; ctx.drawImage(ku, kk.x - d / 2, kk.y - d / 2, d, d); }
  ctx.globalCompositeOperation = 'source-over';

  // Spielerschiff
  const p = st.p;
  if (st.phase !== 'zerstoert' && !(p.inv > 0 && Math.floor(p.inv * 12) % 2)) {
    const im = B.schiff, w = 40, h = im.naturalWidth ? w * im.naturalHeight / im.naturalWidth : 58;
    ctx.globalCompositeOperation = 'lighter';
    const fl = 0.75 + Math.random() * 0.4;
    ctx.drawImage(SPR.funke('#ff9a1f'), p.x - 11, p.y + h * 0.32, 22, 30 * fl);
    if (st.overdrive > 0) { ctx.globalAlpha = 0.35 + 0.15 * Math.sin(st.t * 14); ctx.drawImage(SPR.funke('#38e8ff'), p.x - 40, p.y - 40, 80, 80); ctx.globalAlpha = 1; }
    if (st.up.drohne) for (let i = 0; i < st.up.drohne; i++) { const dx = (i === 0 ? -1 : 1) * 36; ctx.drawImage(SPR.funke('#ffd21c'), p.x + dx - 9, p.y - 4 + Math.sin(st.t * 5 + i) * 3 - 9, 18, 18); }
    ctx.globalCompositeOperation = 'source-over';
    if (st.up.drohne) for (let i = 0; i < st.up.drohne; i++) { const dx = (i === 0 ? -1 : 1) * 36; ctx.fillStyle = '#2a2d3c'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x + dx, p.y - 12 + Math.sin(st.t * 5 + i) * 3); ctx.lineTo(p.x + dx + 6, p.y + 2 + Math.sin(st.t * 5 + i) * 3); ctx.lineTo(p.x + dx - 6, p.y + 2 + Math.sin(st.t * 5 + i) * 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (im.complete && im.naturalWidth) ctx.drawImage(im, p.x - w / 2, p.y - h / 2, w, h);
    else { ctx.fillStyle = '#ff9a1f'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 22); ctx.lineTo(p.x + 16, p.y + 18); ctx.lineTo(p.x - 16, p.y + 18); ctx.fill(); }
  }

  // Schwebende Texte
  ctx.textAlign = 'center';
  for (let i = texte.length - 1; i >= 0; i--) {
    const t = texte[i]; t.l -= dt; if (t.l <= 0) { texte.splice(i, 1); continue; }
    t.y -= 28 * dt;
    ctx.globalAlpha = Math.min(1, t.l * 2);
    ctx.font = t.g ? '18px Bungee, sans-serif' : '700 11px Barlow, sans-serif';
    ctx.fillStyle = t.f; ctx.shadowColor = t.f; ctx.shadowBlur = t.g ? 10 : 0;
    ctx.fillText(t.t, t.x, t.y);
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;

  // Blitz über allem
  if (blitz > 0) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = Math.min(0.5, blitz); ctx.fillStyle = blitzFarbe; ctx.fillRect(0, 0, cw, ch); ctx.globalAlpha = 1;
    blitz -= dt * 1.6;
  }
}

// ---------------------------------------------------------------- Steuerung
let ziel = null;           // Welt-Koordinaten, wohin das Schiff soll
let finger = null;         // { id, sx, sy, px, py } Start von Finger und Schiff
const tasten = new Set();
let novaWunsch = false;
const SENS = 1.3;
cv.addEventListener('pointerdown', (e) => {
  if (!st || $('spiel').hidden || pausiert) return;
  audio(); ladeTon();
  if (save.musik && musik.aktiv && musik[musik.aktiv]?.paused && st.phase === 'kampf') musikAn();
  finger = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: st.p.x, py: st.p.y };
  try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
  e.preventDefault();
});
cv.addEventListener('pointermove', (e) => {
  if (!finger || e.pointerId !== finger.id || !st) return;
  ziel = { x: finger.px + (e.clientX - finger.sx) / k * SENS, y: finger.py + (e.clientY - finger.sy) / k * SENS };
  // Am Rand weiterziehen ohne Absetzen: Startpunkt nachführen
  const cx = Math.max(16, Math.min(E.W - 16, ziel.x)), cy = Math.max(E.H * 0.42, Math.min(E.H - 28, ziel.y));
  if (cx !== ziel.x) { finger.sx = e.clientX; finger.px = cx; }
  if (cy !== ziel.y) { finger.sy = e.clientY; finger.py = cy; }
  ziel.x = cx; ziel.y = cy;
});
const los = (e) => { if (finger && e.pointerId === finger.id) finger = null; };
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
window.addEventListener('keydown', (e) => {
  if (!st || $('spiel').hidden) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's', 'A', 'D', 'W', 'S'].includes(e.key)) { tasten.add(e.key.toLowerCase()); e.preventDefault(); audio(); ladeTon(); }
  else if (e.key === ' ' || e.key === 'Enter') { if (st.phase === 'kampf') { novaWunsch = true; e.preventDefault(); } }
  else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (st.phase === 'kampf') { pausiert ? weiter() : pause(); } }
  else if (st.phase === 'wahl' && ['1', '2', '3'].includes(e.key)) { const b = $('karten').children[Number(e.key) - 1]; if (b) b.click(); }
});
window.addEventListener('keyup', (e) => tasten.delete(e.key.toLowerCase()));
// Nova schon beim Aufsetzen auslösen (schneller) und Doppeltipp-Zoom auf dem iPhone verhindern
$('btnNova').addEventListener('touchstart', (e) => { e.preventDefault(); if (st && st.nova >= 1) novaWunsch = true; }, { passive: false });
$('btnNova').addEventListener('click', () => { if (st && st.nova >= 1) novaWunsch = true; });
cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
cv.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
$('spiel').addEventListener('touchstart', (e) => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });

function tastenZiel(dt) {
  if (!tasten.size) return;
  const v = 330 * dt;
  let x = (ziel ? ziel.x : st.p.x), y = (ziel ? ziel.y : st.p.y);
  if (tasten.has('arrowleft') || tasten.has('a')) x -= v;
  if (tasten.has('arrowright') || tasten.has('d')) x += v;
  if (tasten.has('arrowup') || tasten.has('w')) y -= v;
  if (tasten.has('arrowdown') || tasten.has('s')) y += v;
  ziel = { x: Math.max(16, Math.min(E.W - 16, x)), y: Math.max(E.H * 0.42, Math.min(E.H - 28, y)) };
}

// ---------------------------------------------------------------- Schleife
let raf = 0, last = 0, acc = 0;
function starteSchleife() { if (!raf) { last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); } }
function anhalten() { /* die Leinwand läuft weiter (Sterne im Menü), nur das Spiel steht */ }
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (st && !pausiert && st.phase === 'kampf') {
    tastenZiel(dt);
    acc += dt;
    let n = 0;
    while (acc >= E.DT && n < 5) {
      const nv = novaWunsch; novaWunsch = false;
      E.step(st, { x: ziel ? ziel.x : st.p.x, y: ziel ? ziel.y : st.p.y, nova: nv });
      ereignisse();
      acc -= E.DT; n++;
      if (st.phase !== 'kampf') break;
    }
    if (n === 5) acc = 0;
  } else { acc = 0; novaWunsch = false; if (st && st.ev.length) ereignisse(); }
  zeichne(pausiert ? 0 : dt);
  hud();
}

// ---------------------------------------------------------------- Pause
function pause() {
  if (!st || st.phase !== 'kampf' || pausiert) return;
  pausiert = true; musikAus(); finger = null;
  const a = $('pAusbau'); a.innerHTML = '';
  for (const [id, u] of Object.entries(E.UPGRADES)) if (st.up[id] && u.max < 90) { const s = document.createElement('span'); s.textContent = `${u.icon} ${u.name} ${st.up[id]}`; a.appendChild(s); }
  if (!a.children.length) a.innerHTML = '<span>Noch keine Upgrades</span>';
  $('pause').showModal();
}
function weiter() { if ($('pause').open) $('pause').close(); pausiert = false; last = performance.now(); musikAn(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (spielt()) pause(); else musikAus(); } });

// ---------------------------------------------------------------- Knöpfe
$('btnKampagne').addEventListener('click', () => starte('level', E.freigeschaltet(save)));
$('btnEndlos').addEventListener('click', () => starte('endlos'));
$('btnLevels').addEventListener('click', openLevels);
$('lvZurueck').addEventListener('click', openMenu);
$('btnAwards').addEventListener('click', openAwards);
$('awZu').addEventListener('click', () => $('awards').close());
$('btnPause').addEventListener('click', pause);
$('btnWeiter').addEventListener('click', weiter);
$('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); });
$('btnNeuP').addEventListener('click', () => { $('pause').close(); starte(modus, lvl); });
$('btnMenuP').addEventListener('click', () => { $('pause').close(); openMenu(); });
$('btnNaechstes').addEventListener('click', () => starte('level', Math.min(E.LEVELS, lvl + 1)));
$('btnNochmal').addEventListener('click', () => starte(modus, lvl));
$('btnTeilen').addEventListener('click', teilen);
$('btnZumMenu').addEventListener('click', openMenu);
$('ende').addEventListener('cancel', (e) => { e.preventDefault(); openMenu(); });
$('btnMusik').addEventListener('click', () => setMusik(!save.musik));
$('btnSound').addEventListener('click', () => setMuted(!muted));
$('kontoBtn').addEventListener('click', kontoAnlegen);
$('kontoBtnMenu').addEventListener('click', kontoAnlegen);

setMuted(muted);
$('btnMusik').setAttribute('aria-pressed', String(save.musik));
groesse();
openMenu();
starteSchleife();
setTimeout(() => { if (!$('menu').hidden) kontoHinweis('kontoBoxMenu'); }, 1500);   // playsaal.js lädt verzögert

// Für Tests
window.__neon = { get st() { return st; }, get save() { return save; }, E, starte, pause, weiter };
