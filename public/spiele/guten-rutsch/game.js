// Guten Rutsch! – Ablauf: Schleuder, Fahrt, Anzeige, Hinweise, Blitzerfoto, Endkarte, Büdchen, Aufträge, Teilen.
import * as E from './engine.js';
import { Szene } from './szene.js';
import { alsUrl } from './bilder.js';
import { entwickeln } from './foto.js';
import * as Ton from './ton.js';

const $ = (id) => document.getElementById(id), { K } = Ton, KEY = 'gutenrutsch.v1', Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                              // nur für Tests: kein Ton, keine Hinweise, keine Wartezeiten
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, HIER = location.origin + '/spiele/guten-rutsch';
const fmt = (n) => Math.round(n).toLocaleString('de-DE'), klemm = (v, a, b) => Math.max(a, Math.min(b, v));
if (SCHNELL) Ton.stummTest();

// ---------------------------------------------------------------- Spielstand
let save = E.ladeStand((() => { try { return localStorage.getItem(KEY); } catch { return null; } })());
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat oder voll */ } };
const heute = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
let ZIEL = (() => { const s = Number(Q.get('s')), m = parseInt(Q.get('m'), 10); return Number.isInteger(s) && s >= 0 && s < 4294967296 && Q.has('s') && m > 0 && m < 1e6 ? { seed: s, m } : null; })();   // Herausforderung: gleiche Strecke, Meter zu schlagen

// ---------------------------------------------------------------- Zustand
let S = null, st = null, ansicht = 'laden', modus = 'frei', pausiert = false, letzte = 0, rest = 0, lupe = 1, lupeSoll = 1, halt = 0, foto = null, auftragDa = false, rekordDa = false, zielDa = false, spann = null, finger = null, zielX = 0, hoch = false, runter = false, hinweis = '', langsam = 0;
const ui = { figur: save.figur, schlitten: save.schlitten, zug: 0, schluss: 0, schalT: 0, stauch: 0, ziel: null, fahnen: [] }, tasten = new Set();

for (const im of document.querySelectorAll('img[data-bild]')) alsUrl(im.dataset.bild).then((u) => { im.src = u; });
const zuDialoge = () => { for (const d of ['pause', 'ende', 'foto']) if ($(d).open) $(d).close(); };
let toastT = 0; function toast(t, ms = 2400) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms); }
function zeige(a) { ansicht = a; for (const id of ['menu', 'fahrt', 'bude']) $(id).hidden = id !== a; }

// ---------------------------------------------------------------- An der Schleuder
function bereit(m = modus, schlank = false) {
  zuDialoge(); modus = m === 'ziel' && !ZIEL ? 'frei' : m; pausiert = false; ui.schluss = ui.zug = ui.schalT = ui.stauch = 0; ui.ziel = null; ui.figur = save.figur; ui.schlitten = save.schlitten; foto = null; auftragDa = rekordDa = zielDa = false; spann = finger = null; hinweisWeg(); lupe = lupeSoll = 1; halt = rest = 0; tasten.clear();
  const seed = Q.has('seed') ? Number(Q.get('seed')) >>> 0 : modus === 'tag' ? E.tagesSeed('guten-rutsch ' + heute()) : modus === 'ziel' ? ZIEL.seed : (Math.random() * 4294967296) >>> 0;
  st = E.neu({ seed, ausr: modus === 'tag' ? {} : save.ausr }); S.neueStrecke(st.T); S.spurArt(save.spur); S.kameraNeu();
  const mein = modus === 'tag' ? (save.tag && save.tag.d === heute() ? save.tag.m : 0) : save.rekord; ui.mein = mein; ui.fahnen = []; if (mein > 120) ui.fahnen.push({ s: E.ANFANG + mein, text: modus === 'tag' ? 'Dein Bester heute' : 'Dein Rekord', farbe: '#ffd21c' }); if (modus === 'ziel') ui.fahnen.push({ s: E.ANFANG + ZIEL.m, text: 'Herausforderung', farbe: '#e02b2b' });
  zeige('menu'); $('menu').classList.toggle('schlank', schlank); $('menu').classList.remove('spannt'); if (!SCHNELL) Ton.musikLaut(0.8);
  $('rekord').textContent = save.rekord ? `Dein Rekord: ${fmt(save.rekord)} Meter` : 'Schaffst du es bis zum Dom?'; $('budeInfo').textContent = fmt(save.kam); $('tagInfo').textContent = save.tag && save.tag.d === heute() ? `Dein Bester: ${fmt(save.tag.m)} m` : 'Strecke des Tages';
  const z = $('ziel'); z.hidden = modus !== 'ziel'; if (modus === 'ziel') { z.innerHTML = `Herausforderung! Schaffst du auf derselben Strecke mehr als <b>${fmt(ZIEL.m)} Meter</b>?<button type="button">Lieber frei rutschen</button>`; z.querySelector('button').addEventListener('click', () => { ZIEL = null; history.replaceState(null, '', location.pathname); bereit('frei'); }); }
  const a = E.AUFTRAEGE[save.auftrag]; $('auftragText').textContent = a ? a[2] : 'Alle Aufträge geschafft!'; $('auftragLohn').innerHTML = a ? `${a[3]}` : ''; if (a) { const im = new Image(); im.alt = 'Kamelle'; alsUrl('kam0').then((u) => { im.src = u; }); $('auftragLohn').append(im); }
}
function spannen(px, dx) {                                      // je weiter gezogen, desto schwerer geht es
  const neu = 3.3 * (1 - Math.exp(-Math.max(0, px) / 115)); if (Math.floor(neu * 7) > Math.floor(ui.zug * 7)) K.zug(neu / 3.3); ui.zug = neu; st.x = klemm(dx * 0.012, -1.3, 1.3); $('menu').classList.toggle('spannt', neu > 0.15);
}
function loslassen() { const k = klemm(ui.zug / 2.85, 0, 1); spann = null; if (k < 0.2) { ui.zug = 0; st.x = 0; $('menu').classList.remove('spannt'); const b = $('btnStart'); b.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 260); return; } los(k); }
function vonSelbst() { if (ansicht !== 'menu' || spann) return; spann = { auto: performance.now() }; }
function los(kraft) {
  Ton.wach(); E.start(st, kraft); zeige('fahrt'); $('fahrt').classList.remove('aus'); ui.schalT = 0.6; zielX = st.x; hoch = runter = false; hudAlt = {}; $('extras').innerHTML = ''; $('pops').innerHTML = ''; $('banner').hidden = true; $('raeum').className = ''; $('glut').style.opacity = 0; hud(); for (const e of st.ev) ereignis(e); Ton.musikLaut(1); Ton.musikStart(); letzte = performance.now();
  if (!save.gelernt.includes('lenken')) setTimeout(() => { if (ansicht === 'fahrt') zeigeHinweis('lenken', '<i class="quer">↔</i>Wischen zum Lenken'); }, 700);
}

// ---------------------------------------------------------------- Hinweise beim ersten Mal, mit kurzer Zeitlupe
function zeigeHinweis(id, html, zeit = 0) { if (SCHNELL && !Q.has('hinweise') || hinweis || save.gelernt.includes(id)) return; hinweis = id; const e = $('hinweis'); e.innerHTML = html; e.hidden = false; if (zeit) lupeSoll = zeit; }
function hinweisWeg(id) { if (id && hinweis !== id) return; if (id && !save.gelernt.includes(id)) { save.gelernt.push(id); sichern(); } hinweis = ''; lupeSoll = 1; $('hinweis').hidden = true; }
function lehre() {
  if (hinweis === 'lenken') { if (Math.abs(st.x) > 1.6 && st.t > 1.2 || st.t > 5) hinweisWeg('lenken'); return; }
  if (hinweis === 'landen') { if (st.tauch || !st.luft) { if (st.tauch) hinweisWeg('landen'); else hinweisWeg(); } return; }
  if (hinweis === 'salto') { if (st.salto || st.salti || !st.luft) { if (st.luft) hinweisWeg('salto'); else hinweisWeg(); } return; }
  if (hinweis || !st.luft || !ui.ziel || st.purzel) return; const rest = ui.ziel.t;
  if (!save.gelernt.includes('landen')) { if (st.tLuft > 0.4 && st.vy < 2 && rest > 0.3 && ui.ziel.m > -0.25) zeigeHinweis('landen', '<i class="ab">↓</i>Runterwischen: schneller landen!', 0.16); } else if (!save.gelernt.includes('salto') && save.spiele >= 1 && st.tLuft > 0.15 && st.tLuft < 0.5 && rest > 0.85) zeigeHinweis('salto', '<i class="hoch">↑</i>Hochwischen: Salto!', 0.2);
}

// ---------------------------------------------------------------- Anzeige
let hudAlt = {}; const setze = (k, v, f) => { if (hudAlt[k] !== v) { hudAlt[k] = v; f(v); } };
const EXTRA = [['turbo', 'seife', () => E.AUSRUESTUNG.seife.werte[st.ausr.seife]], ['schirm', 'schirm', () => E.AUSRUESTUNG.schirm.werte[st.ausr.schirm]], ['ring', 'ring', () => 1], ['schwein', 'schwein', () => 1]];
function hud() {
  setze('m', E.meter(st), (v) => { $('meter').textContent = fmt(v); }); setze('v', Math.round(E.kmh(st) / 2) * 2, (v) => { $('tempo').textContent = `${v} km/h`; }); setze('k', st.kam, (v) => { $('kamZahl').textContent = fmt(v); const e = $('kam'); e.classList.remove('neu'); void e.offsetWidth; e.classList.add('neu'); });
  for (const [f, b, max] of EXTRA) { const an = st[f] > 0; setze('x' + f, an, () => { const alt = $('x-' + f); if (alt) alt.remove(); if (an) { const d = document.createElement('div'), im = new Image(); d.id = 'x-' + f; im.alt = ''; alsUrl(b).then((u) => { im.src = u; }); d.append(im); $('extras').append(d); } }); if (an) { const d = $('x-' + f); if (d) d.style.setProperty('--v', (st[f] / max()).toFixed(2)); } }
  const a = E.abstand(st), da = a < 64 && st.t > 1.5; setze('r', da ? (a < 24 ? 'da nah' : 'da') : '', (v) => { $('raeum').className = v; }); if (da) $('raeumBild').style.left = `${(4 + 80 * (1 - a / 64)).toFixed(1)}%`;
  $('glut').style.opacity = a < 32 ? ((1 - a / 32) * (ruhig ? 0.5 : 0.45 + 0.35 * Math.max(0, Math.sin(performance.now() / 95)))).toFixed(2) : 0;
}
function pop(t, art = '') { const box = $('pops'), b = document.createElement('b'), belegt = [...box.children].map((c) => c.zeile), zeile = [0, 1, 2].find((z) => !belegt.includes(z)); if (zeile === undefined) return; b.textContent = t; b.className = art; b.zeile = zeile; b.style.top = `${zeile * 1.35}em`; box.append(b); setTimeout(() => b.remove(), 1150); }
let bannerT = 0; function banner(t, u = '', ms = 1700) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.textContent = t; if (u) { const s = document.createElement('small'); s.textContent = u; b.append(s); } b.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(() => { b.hidden = true; }, ms); }
const NAME = { clown: 'Clown', gardist: 'Gardist', biene: 'Biene', cowboy: 'Cowboy' }, DING = { tonnen: 'Mülltonnen!', bake: 'Baustelle!', roller: 'E-Roller!', saeule: 'Litfaßsäule!', auto: 'Auto!', torwand: 'Stadtmauer!', tanne: 'Tanne!' };

// ---------------------------------------------------------------- Ereignisse aus der Spiellogik
const schnee = ['#ffffff', '#e6f0ff', '#c9dcf8'], bunt = ['#e02b2b', '#ffd21c', '#1b6ff0', '#37b24d', '#ff6bb3'];
function ereignis(e) {
  const p = S.held;
  switch (e.t) {
    case 'los': K.los(e.kraft); S.ruetteln(0.5); S.streu(p, 26, schnee, { kraft: 1.2 }); if (e.kraft > 0.93) pop('Volle Spannung!', 'gelb'); break;
    case 'kam': K.kam(e.serie, e.wert); if (e.zug) S.schweben(e.k, st); S.streu(S.punkt(e.k.s, e.k.x, e.k.y), e.wert > 1 ? 16 : 5, e.wert > 1 ? ['#ffe27a', '#ffffff', '#ffb700'] : [bunt[[0, 2, 3][e.k.art] ?? 1], '#ffffff'], { kraft: 0.7, leben: 0.4, schwer: 5 }); if (e.wert > 1) pop(`+${e.wert}`, 'gelb'); break;
    case 'extra': K.extra(e.art); S.streu(p, 18, ['#ffe27a', '#ffffff'], { hoch: 1.3 }); pop({ seife: 'Schmierseife!', schirm: 'Kamelle-Fänger!', ring: 'Schwimmring!', schwein: 'Glücksschwein!' }[e.art], 'gelb'); break;
    case 'aus': K.aus(); break; case 'eis': K.eis(); break; case 'hops': K.hops(); break;
    case 'ab': { const z = E.landepunkt(st); K.ab(z && z.t > 0.95 ? 1 : 0); break; }
    case 'tauch': K.tauch(); break; case 'salto': K.salto(); break; case 'trick': K.trick(e.n); pop(`${e.n > 1 ? e.n + '-facher Salto' : 'Salto'}! +${e.plus}`, 'gelb'); break;
    case 'land': K.land(e.art, e.wucht); ui.stauch = Math.min(0.34, 0.08 + e.wucht * 0.016); S.ruetteln(Math.min(1.4, e.wucht * 0.07)); S.streu(p, Math.min(34, 6 + e.wucht * 1.6), schnee, { kraft: 0.7 + e.wucht * 0.035, hoch: 0.9 }); if (e.art === 'sauber' && e.lang > 0.7) pop('Sauber gelandet!'); else if (e.art === 'flutsch') { pop('Flutscht!', 'gelb'); S.streu(p, 16, ['#ffe27a', '#ffffff']); } else if (e.art === 'platsch') pop('Platsch!', 'rot'); break;
    case 'dach': K.dach(); pop('Übers Bahndach!', 'gelb'); break;
    case 'weich': K.weich(); S.streu(S.punkt(e.d.s, e.d.x, S.hoehe(e.d.s, e.d.x) + 1), 40, e.d.typ === 'baum' ? ['#2b7a3f', '#ffffff', '#e02b2b'] : schnee, { kraft: 1.5, hoch: 1.5, breit: 1.4 }); S.ruetteln(0.5); if (e.d.typ !== 'mann') S.wegfliegen(e.d); pop(e.d.typ === 'mann' ? 'Schneemann!' : 'Tannenbaum!'); break;
    case 'boing': K.boing(); S.wegfliegen(e.d); S.ruetteln(0.8); pop(e.ring ? 'Boing!' : 'Weggeflutscht!', 'gelb'); break;
    case 'rums': K.rums(e.d.typ); S.ruetteln(2.2); halt = SCHNELL ? 0 : 0.07; ui.stauch = 0.3; if (e.d.typ !== 'torwand' && e.d.typ !== 'saeule' && e.d.typ !== 'auto') S.wegfliegen(e.d); S.streu(p, 34, schnee, { kraft: 1.5, hoch: 1.4 }); if (e.weg) S.streu(p, e.weg * 3, bunt, { kraft: 1.3, hoch: 1.7, leben: 1 }); pop(DING[e.d.typ] || 'Rums!', 'rot'); try { navigator.vibrate?.(60); } catch { /* egal */ } if (hinweis) hinweisWeg(); break;
    case 'rempler': K.rempler(); S.ruetteln(0.6); S.streu(p, 12, schnee); break;
    case 'ueberholt': K.ueberholt(e.knapp); pop(e.knapp ? `${NAME[e.art]} knapp überholt! +5` : `${NAME[e.art]} überholt! +3`, e.knapp ? 'gelb' : ''); break;
    case 'jeckWeg': K.hupe(); break;
    case 'blitz': blitzen(e); break;
    case 'dom': K.dom(); banner('Der Dom!', 'Hör mal, der Dicke Pitter läutet', 2600); break;
    case 'ort': if (e.i !== 3) banner(e.name, e.i === 0 ? ['', 'Runde 2: Abendrot', 'Runde 3: Nacht', 'Runde 4: Morgengrauen'][e.runde % 4] || `Runde ${e.runde + 1}` : ''); K.ort(); if (!save.orte.includes(e.i)) { save.orte.push(e.i); sichern(); } break;
    case 'schweinGehabt': K.gehabt(); $('weiss').hidden = false; setTimeout(() => { $('weiss').hidden = true; }, 700); S.streu(p, 40, ['#ffb3c6', '#ffffff', '#37b24d'], { hoch: 1.8, kraft: 1.4 }); banner('Schwein gehabt!', 'Weiter geht’s'); break;
    case 'ende': schluss(); break;
    default:
  }
}
function blitzen(e) {
  K.blitz(); const b = $('blitz'); b.hidden = true; void b.offsetWidth; b.hidden = false; setTimeout(() => { b.hidden = true; }, 430); pop(`Geblitzt: ${e.v} km/h!`, 'gelb'); if (foto && foto.v > e.v) return;
  const roh = S.foto(st, ui, 720, 720); if (roh) foto = { roh, v: e.v, name: e.name, datum: new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) };
}

// ---------------------------------------------------------------- Schluss
function schluss() {
  K.ende(); hinweisWeg(); ui.schluss = 0.001; finger = null; $('fahrt').classList.add('aus'); $('banner').hidden = true; Ton.fahrt(false); Ton.musikLaut(0.45); const w = $('weiss'); w.hidden = true; void w.offsetWidth; w.hidden = false; setTimeout(() => { w.hidden = true; }, 850); S.streu(S.punkt(st.s, 0, S.hoehe(st.s, 0) + 0.6), 40, schnee, { kraft: 1.6, hoch: 1.6, leben: 1 });
  const dieser = st; setTimeout(() => { if (st === dieser && ansicht === 'fahrt') endkarte(); }, SCHNELL ? 0 : 1500);
}
function naechstes(m) {                                         // „Noch 320 Meter bis zum Dom!“
  const s = m + E.ANFANG, T = st.T, l = []; T.h(s + E.RUNDE); T.tore.forEach((t) => l.push([t, 'zum Stadttor'])); T.doeme.forEach((d) => l.push([d.s, 'zum Dom'])); const r = Math.floor(s / E.RUNDE) * E.RUNDE; for (const q of [r, r + E.RUNDE]) { l.push([q + E.VEEDEL[4].ab, 'zur Rheinbrücke'], [q + E.VEEDEL[5].ab, 'zum Rheinpark']); l.push([q + E.RUNDE, `bis ${['zum Abendrot', 'in die Nacht', 'zum Morgengrauen', 'zum neuen Tag'][Math.round(q / E.RUNDE) % 4]}`]); }
  const z = l.filter((e) => e[0] > s + 5).sort((a, b) => a[0] - b[0])[0]; return z ? `Noch <b>${fmt(z[0] - s)} Meter</b> ${z[1].startsWith('bis') ? z[1] : 'bis ' + z[1]}!` : '';
}
function endkarte() {
  const m = E.meter(st), tag = modus === 'tag', neu = m > (tag ? ui.mein : save.rekord); save.spiele++; save.gesamt += m; save.kam += st.kam; if (st.blitz) save.blitz = Math.max(save.blitz, st.blitz.v); if (tag) save.tag = { d: heute(), m: Math.max(ui.mein, m) }; if (m > save.rekord) { save.rekord = m; save.seed = st.seed; }
  const o = E.ort(st.s), wo = { ehrenfeld: 'in Ehrenfeld', ring: 'am Stadttor', altstadt: 'in der Altstadt', dom: 'am Dom', bruecke: 'auf der Rheinbrücke', rheinpark: 'im Rheinpark' }[o.id]; let titel = neu && ui.mein ? 'Neuer Rekord!' : 'Abgeräumt!', text = `Der Räumdienst hat dich ${wo} erwischt. ${naechstes(m)}`;
  if (tag) titel = neu && ui.mein ? 'Heute noch besser!' : titel; if (modus === 'ziel') { const gut = m > ZIEL.m; titel = gut ? 'Gewonnen!' : 'Knapp vorbei!'; if (!gut && ZIEL.m - m > 300) titel = 'Abgeräumt!'; text = gut ? `Herausforderung geschlagen: <b>${fmt(ZIEL.m)} Meter</b> waren zu knacken.` : `Zur Herausforderung fehlen noch <b>${fmt(ZIEL.m - m + 1)} Meter</b>.`; }
  $('endeTitel').textContent = titel; $('endeMeter').textContent = fmt(m); $('endeText').innerHTML = text; $('endeKam').textContent = '+' + fmt(st.kam); $('endeTempo').textContent = `${Math.floor(st.spitze)} km/h`; $('endeUeber').textContent = st.ueberholt;
  const a = E.AUFTRAEGE[save.auftrag], box = $('endeAuftrag'); box.className = ''; box.innerHTML = '';
  if (a) { const w = Math.min(a[1], E.wert(st, a[0])); if (w >= a[1]) { save.kam += a[3]; save.auftrag++; save.erledigt++; box.className = 'da'; box.textContent = `Auftrag geschafft: ${a[2]}! +${a[3]} Kamelle`; } else { box.textContent = a[2]; const i = document.createElement('i'), s = document.createElement('span'); s.style.width = `${Math.round(w / a[1] * 100)}%`; i.append(s); box.append(i); } }
  sichern(); $('btnFoto').hidden = !foto; if (foto) { const d = { v: foto.v, name: foto.name, datum: foto.datum, meter: m }; entwickeln(foto.roh, d, $('fotoGross')); $('fotoKlein').getContext('2d').drawImage($('fotoGross'), 0, 0, 360, 450); }
  let konto = false; try { const P = window.PlaySaal; konto = !!(P && P.hostOk && !P.user() && save.spiele >= 4 && save.spiele % 4 === 0); } catch { konto = false; } $('kontoBox').hidden = !konto;
  if (neu) K.rekord(); $('ende').showModal(); if (!neu && (hudAlt.kauf = guenstig())) toast(`Am Büdchen wartet: ${hudAlt.kauf}!`, 3200);
}
function guenstig() { for (const art of ['schlitten', 'figur', 'spur']) for (const [id, name, preis] of E.BUEDCHEN[art]) if (preis && !save[LISTE[art]].includes(id) && preis <= save.kam && preis > save.kam - st.kam) return name; return ''; }

// ---------------------------------------------------------------- Teilen
async function teilen(mitFoto) {
  const m = E.meter(st), t = new Date(), silvester = (t.getMonth() === 11 && t.getDate() >= 26) || (t.getMonth() === 0 && t.getDate() <= 6), url = `${HIER}?s=${st.seed}&m=${m}`, text = `${silvester ? 'Guten Rutsch ins neue Jahr! 🐧 ' : '🐧 '}Ich bin ${fmt(m)} Meter durchs verschneite Köln gerutscht. Schaffst du auf derselben Strecke mehr?`;
  try {
    if (foto && navigator.canShare) { const blob = await new Promise((r) => $('fotoGross').toBlob(r, 'image/jpeg', 0.9)), datei = new File([blob], 'guten-rutsch.jpg', { type: 'image/jpeg' }); if (navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], text: `${text} ${url}` }); return; } }
    if (navigator.share) { await navigator.share({ title: 'Guten Rutsch!', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Kopiert! Jetzt in den Chat einfügen.'); } catch { toast(url, 6000); } if (mitFoto && foto) { const a = document.createElement('a'); a.href = $('fotoGross').toDataURL('image/jpeg', 0.9); a.download = 'guten-rutsch.jpg'; a.click(); }
}

// ---------------------------------------------------------------- Büdchen
const LISTE = { schlitten: 'schlittenDa', figur: 'figuren', spur: 'spuren' }, SPURFARBE = { ringel: 'repeating-linear-gradient(#e02b2b 0 9px,#fff 9px 18px)', blau: '#2f86ff', konfetti: 'radial-gradient(circle at 30% 20%,#e02b2b 3px,transparent 4px),radial-gradient(circle at 70% 45%,#1b6ff0 3px,transparent 4px),radial-gradient(circle at 35% 75%,#37b24d 3px,transparent 4px),#fff', regenbogen: 'linear-gradient(90deg,#ff4d4d,#ff9f1c,#ffe135,#3ecf5d,#2f9bff,#a05be0)', gold: 'linear-gradient(135deg,#ffb700,#fff3b0,#ffb700)' };
let kamUrl = '';
async function bude() {
  zeige('bude'); kamUrl = kamUrl || await alsUrl('kam0'); $('budeKam').textContent = fmt(save.kam);
  for (const art of ['schlitten', 'figur', 'spur']) {
    const box = $('w-' + art); box.innerHTML = '';
    for (const [id, name, preis] of E.BUEDCHEN[art]) {
      const da = save[LISTE[art]].includes(id), an = save[art] === id, b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-pressed', String(an)); if (!da) b.className = 'zu';
      if (art === 'spur') { const i = document.createElement('i'); i.style.background = SPURFARBE[id]; b.append(i); } else { const im = new Image(); im.className = 'bild'; im.alt = ''; alsUrl(art === 'schlitten' ? id : id === 'pitter' ? 'pitter_sitz' : `jeck_${id}-sitz`).then((u) => { im.src = u; }); b.append(im); }
      const n = document.createElement('b'), p = document.createElement('small'); n.textContent = name; p.innerHTML = an ? 'dabei' : da ? 'nehmen' : `<img alt="Kamelle" src="${kamUrl}">${fmt(preis)}`; b.append(n, p);
      b.addEventListener('click', () => { if (!da) { if (save.kam < preis) { K.geht(); toast(`Dir fehlen noch ${fmt(preis - save.kam)} Kamelle.`); return; } save.kam -= preis; save[LISTE[art]].push(id); K.kauf(); toast(`${name}: gekauft!`); } else K.klick(); save[art] = id; sichern(); bude(); }); box.append(b);
    }
  }
  const box = $('w-ausr'); box.innerHTML = '';
  for (const [id, a] of Object.entries(E.AUSRUESTUNG)) {
    const stufe = save.ausr[id], preis = E.BUEDCHEN.ausr[stufe], b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.disabled = stufe >= 4; const im = new Image(); im.className = 'bild'; im.alt = ''; alsUrl(id === 'schal' ? 'pitter_flug' : id).then((u) => { im.src = u; }); b.append(im);
    b.insertAdjacentHTML('beforeend', `<b>${a.name}<u aria-label="Stufe ${stufe} von 4">${[0, 1, 2, 3].map((i) => `<i class="${i < stufe ? 'an' : ''}"></i>`).join('')}</u></b><span>${a.text}</span><em>${stufe >= 4 ? 'voll' : `<img alt="Kamelle" src="${kamUrl}">${fmt(preis)}`}</em>`);
    b.addEventListener('click', () => { if (save.kam < preis) { K.geht(); toast(`Dir fehlen noch ${fmt(preis - save.kam)} Kamelle.`); return; } save.kam -= preis; save.ausr[id]++; K.kauf(); sichern(); bude(); }); box.append(b);
  }
}

// ---------------------------------------------------------------- Eingabe: ziehen = lenken, schnell hoch oder runter = Salto oder landen
const cv = $('cv'), proPixel = () => 12.5 / (Math.min(window.innerWidth, 480) * 0.8);
function fingerAn(e, knopf = false) {
  if (!e.isPrimary || !st) return; Ton.wach();
  if (ansicht === 'menu') { if (spann) return; spann = { id: e.pointerId, x: e.clientX, y: e.clientY, knopf }; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } } else if (ansicht === 'fahrt' && !pausiert && !ui.schluss) { finger = { id: e.pointerId, x: e.clientX, basis: st.x, weg: [[e.timeStamp, e.clientX, e.clientY]], sperre: 0 }; zielX = st.x; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } }
}
cv.addEventListener('pointerdown', (e) => fingerAn(e)); $('btnStart').addEventListener('pointerdown', (e) => { e.preventDefault(); fingerAn(e, true); }); $('btnStart').addEventListener('click', (e) => { if (e.detail === 0) vonSelbst(); });
window.addEventListener('pointermove', (e) => {
  if (spann && spann.id === e.pointerId) { spannen(e.clientY - spann.y, e.clientX - spann.x); return; }
  if (!finger || finger.id !== e.pointerId) return; const k = proPixel(); let x = finger.basis + (e.clientX - finger.x) * k; if (Math.abs(x) > 6) { x = Math.sign(x) * 6; finger.basis = x; finger.x = e.clientX; } zielX = x;
  const w = finger.weg; w.push([e.timeStamp, e.clientX, e.clientY]); while (w.length > 2 && e.timeStamp - w[0][0] > 130) w.shift(); const dy = e.clientY - w[0][2], dx = e.clientX - w[0][1];
  if (e.timeStamp > finger.sperre && Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx) * 1.35) { if (dy < 0) hoch = true; else runter = true; finger.sperre = e.timeStamp + 260; w.splice(0, w.length - 1); }
});
const fingerAb = (e) => { if (spann && spann.id === e.pointerId) { if (spann.knopf && ui.zug < 0.3 && e.type === 'pointerup') { spann = null; ui.zug = 0; vonSelbst(); } else loslassen(); } else if (finger && finger.id === e.pointerId) { finger = null; zielX = st.x; } };
window.addEventListener('pointerup', fingerAb); window.addEventListener('pointercancel', fingerAb); cv.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
const TASTE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'h', KeyW: 'h', ArrowDown: 't', KeyS: 't' };
window.addEventListener('keydown', (e) => {
  if (e.repeat || document.querySelector('dialog[open]')) return; const t = TASTE[e.code];
  if (ansicht === 'fahrt') { if (t === 'h' || e.code === 'Space') { hoch = true; e.preventDefault(); } else if (t === 't') { runter = true; e.preventDefault(); } else if (t) { tasten.add(t); e.preventDefault(); } else if (e.code === 'KeyP' || e.code === 'Escape') pause(); } else if (ansicht === 'menu' && (e.code === 'Space' || e.code === 'Enter' || t === 't') && (!document.activeElement || document.activeElement === document.body || e.code !== 'Enter' && document.activeElement.id === 'btnStart')) { e.preventDefault(); Ton.wach(); vonSelbst(); } else if (ansicht === 'bude' && e.code === 'Escape') bereit(modus);
});
window.addEventListener('keyup', (e) => { const t = TASTE[e.code]; if (t) { tasten.delete(t); if (ansicht === 'fahrt' && st && !tasten.size) zielX = st.x; } }); window.addEventListener('blur', () => { tasten.clear(); });

// ---------------------------------------------------------------- Bildlauf
function takte(n, bot) { for (let i = 0; i < n && st.phase === 'fahrt'; i++) { const ein = bot ? bot(st) : { x: tasten.has('l') ? st.x - 4.5 : tasten.has('r') ? st.x + 4.5 : zielX, hoch, runter }; hoch = runter = false; E.schritt(st, ein); for (const e of st.ev) ereignis(e); } }
function bildlauf(t) {
  requestAnimationFrame(bildlauf); const roh = Math.min(0.05, Math.max(0, (t - letzte) / 1000)), echt = t - letzte; letzte = t; if (!st || !S.fertig || document.hidden || ansicht === 'bude' || pausiert || $('ende').open && ui.schluss > 3) return; let dt = roh;
  if (ansicht === 'menu') { if (spann && spann.auto) { const q = (t - spann.auto) / (SCHNELL ? 1 : 420); spannen(Math.min(1, Math.max(0, q)) * 300, 0); if (q > 1.15) { spann = null; los(0.92); } } } else if (ansicht === 'fahrt') {
    lupe += (lupeSoll - lupe) * Math.min(1, roh * 14); if (halt > 0) { halt -= roh; dt = 0; } else dt = roh * lupe; ui.zug = Math.max(0, ui.zug - roh * 40); ui.schalT = Math.max(0, ui.schalT - roh); ui.stauch *= Math.exp(-roh * 9);
    if (ui.schluss) ui.schluss += roh; else { rest += dt; const n = Math.min(6, Math.floor(rest / E.TAKT)); rest -= n * E.TAKT; if (rest > 0.1) rest = 0; takte(n, hilfe.auto); if (st.phase === 'fahrt') waehrend(); }
    if (echt > 27 && echt < 200) { if (++langsam > 90) { langsam = 0; S.gemuetlich(); } } else langsam = Math.max(0, langsam - 0.5);
  }
  S.bild(st, ui, dt);
}
function waehrend() {
  ui.ziel = st.luft && st.tLuft > 0.12 ? E.landepunkt(st) : null; hud(); lehre(); Ton.fahrt(true, { v: st.luft ? st.vh : st.u, luft: st.luft, nah: E.abstand(st), eis: st.glatt }); const m = E.meter(st);
  if (!st.luft && !ruhig && Math.random() < 0.5) { const q = Math.abs(st.vx) > 3; S.streu(S.punkt(st.s - 0.7, st.x - Math.sign(st.vx) * 0.6, st.y + 0.05), q ? 3 : 1, st.turbo ? ['#ffffff', '#ffc3e0', '#cfe9ff'] : schnee, { kraft: q ? 0.55 : 0.25, hoch: q ? 0.9 : 0.4, leben: 0.5 }); }
  if (!rekordDa && ui.mein > 120 && m > ui.mein) { rekordDa = true; banner(modus === 'tag' ? 'Heute noch besser!' : 'Neuer Rekord!'); K.rekord(); S.streu(S.held, 50, bunt, { hoch: 2, kraft: 1.6, leben: 1.1 }); } if (modus === 'ziel' && !zielDa && m > ZIEL.m) { zielDa = true; banner('Geschlagen!', 'Jetzt noch weiter'); K.rekord(); S.streu(S.held, 50, bunt, { hoch: 2, kraft: 1.6, leben: 1.1 }); }
  const a = E.AUFTRAEGE[save.auftrag]; if (a && !auftragDa && E.wert(st, a[0]) >= a[1]) { auftragDa = true; banner('Auftrag geschafft!', a[2]); K.rekord(); }
}

// ---------------------------------------------------------------- Pause, Knöpfe, Start
function schalter() { for (const [id, k] of [['swMusik', 'musik'], ['swKlang', 'klang']]) $(id).setAttribute('aria-checked', String(save[k])); }
function pause() { if (ansicht !== 'fahrt' || pausiert || ui.schluss) return; pausiert = true; finger = null; tasten.clear(); Ton.fahrt(false); Ton.musikStopp(); schalter(); $('pause').showModal(); }
function weiter() { if ($('pause').open) $('pause').close(); pausiert = false; letzte = performance.now(); rest = 0; zielX = st.x; Ton.musikStart(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Ton.musikStopp(); } else if (klickDa && !pausiert) Ton.musikStart(); }); let klickDa = false;
document.addEventListener('click', (e) => { Ton.wach(); klickDa = true; if (e.target.closest('button') && !e.target.closest('.wahl,.liste')) K.klick(); });
$('btnPause').addEventListener('click', pause); $('btnWeiter').addEventListener('click', weiter); $('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); }); $('btnNeuP').addEventListener('click', () => { bereit(modus, true); Ton.musikStart(); }); $('btnMenueP').addEventListener('click', () => { bereit('frei'); Ton.musikStart(); });
$('btnNochmal').addEventListener('click', () => bereit(modus, true)); $('btnMenue').addEventListener('click', () => bereit(modus === 'ziel' ? 'ziel' : 'frei')); $('ende').addEventListener('cancel', (e) => { e.preventDefault(); bereit(modus, true); }); $('btnTeilen').addEventListener('click', () => teilen(false));
$('btnFoto').addEventListener('click', () => $('foto').showModal()); $('btnFotoZu').addEventListener('click', () => $('foto').close()); $('btnFotoTeilen').addEventListener('click', () => teilen(true));
$('btnTag').addEventListener('click', () => { bereit('tag', true); toast('Heute rutschen alle dieselbe Strecke.'); }); $('btnBude').addEventListener('click', bude); $('btnZurueck').addEventListener('click', () => { S.nachladen([save.schlitten]).then(() => bereit(modus)); });
$('swMusik').addEventListener('click', () => { save.musik = !save.musik; Ton.setMusik(save.musik); if (save.musik && pausiert) Ton.musikStopp(); schalter(); sichern(); }); $('swKlang').addEventListener('click', () => { save.klang = !save.klang; Ton.setKlang(save.klang); schalter(); sichern(); }); $('btnKonto').addEventListener('click', () => { try { window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } });
window.addEventListener('resize', () => { if (S) { S.groesse(); if (st && S.fertig && (pausiert || $('ende').open)) S.bild(st, ui, 0); } });

const hilfe = window.__gr = { auto: null, E, ui, get S() { return S; }, get st() { return st; }, get save() { return save; }, get ansicht() { return ansicht; }, get modus() { return modus; }, get foto() { return foto; }, bereit, los, bude, takte, endkarte };   // für Tests
Ton.setKlang(save.klang); if (!save.musik) Ton.setMusik(false);
try { S = Szene(cv); S.ruhig = ruhig; } catch (e) { $('laden').querySelector('b').textContent = 'Dein Browser kann leider kein 3D anzeigen.'; throw e; }
Promise.all([S.laden((q) => { $('balken').style.width = `${Math.round(q * 100)}%`; }, save.figur === 'pitter' ? [save.schlitten] : [save.schlitten, `jeck_${save.figur}-flug`]), document.fonts?.load?.('700 40px "Fredoka"').catch(() => { /* Ersatzschrift */ })]).then(() => { bereit(ZIEL ? 'ziel' : 'frei'); letzte = performance.now(); requestAnimationFrame(bildlauf); $('laden').classList.add('weg'); document.body.classList.add('ready'); return S.nachzug(); }).then(() => { document.body.classList.add('komplett'); }).catch((e) => { $('laden').querySelector('b').textContent = 'Laden hat nicht geklappt. Bitte neu laden.'; console.error(e); });
