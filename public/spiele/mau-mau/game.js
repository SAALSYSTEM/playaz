// Mau-Mau – Oberfläche und Ablauf. Die Partie selbst kommt aus netz.js (Server oder eigener Browser), hier wird sie gezeigt und bedient.
import * as R from './regeln.js';
import { Tisch } from './tisch.js';
import { karte, zeichen, FARBNAME, motive } from './karten.js';
import { adresse, lade, FARBE } from './bilder.js';
import { Solo, Leitung, frage } from './netz.js';
import { SPRUCH } from './sprueche.js';
import * as Ton from './ton.js';

const { K } = Ton, $ = (id) => document.getElementById(id), HIER = 'https://playsaal.com/spiele/mau-mau', MERK = 'maumau.tisch', SPEICHER = 'maumau.v1';
const P = new URLSearchParams(location.search), SCHNELL = P.has('schnell'), RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches, Z = R.ZEIT, klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const warte = (ms) => new Promise((r) => setTimeout(r, ms)), summt = (m) => { try { navigator.vibrate?.(m); } catch { /* egal */ } };
if (SCHNELL) Ton.stummTest();

// ---------------------------------------------------------------- Speicher (nur auf diesem Gerät, mit Konto auch dort)
const LEER = { v: 1, figur: '', name: '', n: 4, spiele: 0, siege: 0, meister: 0, ertappt: 0, gesehen: {}, musik: true, klang: true };
let save = { ...LEER }; try { save = { ...LEER, ...JSON.parse(localStorage.getItem(SPEICHER)) }; } catch { /* frisch anfangen */ }
if (!R.FIGUREN.includes(save.figur)) save.figur = R.FIGUREN[Math.floor(Math.random() * 10)]; if (!(save.n >= R.PLATZ_MIN && save.n <= R.PLATZ_MAX)) save.n = 4;
const sichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(save)); } catch { /* privat */ } };
const merke = (p) => { try { if (p) sessionStorage.setItem(MERK, JSON.stringify({ ...p, t: Date.now() })); else sessionStorage.removeItem(MERK); } catch { /* privat */ } };
Ton.setMusik(save.musik); Ton.setKlang(save.klang);

const T = Tisch($('spiel')); T.ruhig = RUHIG;
let ort = 'menu', modus = 'allein', einladung = '', quelle = null, raum = null, partie = -1, gezaehlt = '', bereit = true;
let lauf = 0, offen = 0, kette = Promise.resolve(), amZug = false, finger = null, wuenscht = null, zugUhr = 0, wunschAb = 0, trotzdem = 0, tickt = 0, wirftAb = 0, klatschAb = 0, racheAn = -1, tempo = 1, offenUhr = 0;
const vorweg = new Set();                                                            // Karten, die schon fliegen, bevor der Server sie bestätigt hat

function zeige(w) { ort = w; for (const s of ['menu', 'wahl', 'warte', 'spiel']) $(s).hidden = s !== w; $('wurfmenue').hidden = $('wuensche').hidden = true; if (w !== 'spiel') { $('banner').hidden = true; $('flug').replaceChildren(); T.leere(); } }
let toastUhr = 0; function toast(t, ms = 3200, wo = '') { const e = $('toast'); e.textContent = t; e.className = wo; e.hidden = !t; clearTimeout(toastUhr); toastUhr = setTimeout(() => { e.hidden = true; }, ms); }
let bannerUhr = 0; function banner(t, klein = '', ms = 1500, klasse = '') { const e = $('banner'); e.hidden = true; e.offsetWidth; e.className = klasse; e.textContent = t; if (klein) { const s = document.createElement('small'); s.textContent = klein; e.append(s); } e.hidden = false; clearTimeout(bannerUhr); bannerUhr = setTimeout(() => { e.hidden = true; }, ms / tempo); }
const status = (html, ich = false) => { const e = $('status'); if (e.dataset.t !== html) { e.dataset.t = html; e.innerHTML = html; } e.className = ich ? 'ich' : ''; }, sauber = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const einmal = (was, t, wo) => { if (save.gesehen[was] || SCHNELL) return; save.gesehen[was] = 1; sichern(); toast(t, 5200, wo); };
const oeffne = (id) => { const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; }, zuDialoge = () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); };
async function teilen(text, url) { try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link kopiert. Füg ihn einfach in eine Nachricht ein.'); } catch { toast(url, 9000); } }
const krone = '<svg viewBox="0 0 100 80" aria-hidden="true"><use href="#z-krone"/></svg>', mehr = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

// ---------------------------------------------------------------- Menü und Auswahl
function menue() {
  quelle?.schliesse(); quelle = null; raum = null; partie = -1; lauf++; zugEnde(); zuDialoge(); merke(null); if (location.search.includes('tisch=')) history.replaceState(null, '', location.pathname); einladung = ''; zeige('menu');
  $('bilanz').hidden = !save.spiele; $('bilanz').textContent = `${mehr(save.siege, 'Sieg', 'Siege')} in ${mehr(save.spiele, 'Runde', 'Runden')}${save.meister ? ` · ${save.meister}-mal Mau-Mau-Meister` : ''}`; tonKnopf(); schauOffen();
}
const tonKnopf = () => { $('btnTon').textContent = save.klang || save.musik ? 'Ton ist an' : 'Ton ist aus'; };
async function schauOffen() {                                                        // Wartet gerade jemand auf Mitspieler?
  clearTimeout(offenUhr); if (SCHNELL && !P.has('live')) return; let o = {}; try { o = await frage('offen'); } catch { /* ohne Netz */ } if (ort !== 'menu') return;
  $('sucheInfo').textContent = o.wartet ? (o.wartet > 1 ? `${o.wartet} Leute warten gerade auf dich!` : 'Gerade wartet jemand auf dich!') : o.laeuft ? 'An einem Tisch ist ein Platz frei' : 'Offene Runde gegen echte Leute'; offenUhr = setTimeout(schauOffen, 20000);
}
const waehlbar = (box, liste) => box.replaceChildren(...liste.map(({ an, tun, html, stil }) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-pressed', String(an)); for (const [k, v] of Object.entries(stil || {})) b.style.setProperty(k, v); b.onclick = () => { K.klick(); tun(); sichern(); }; return b; }));
function auswahlZeichnen() {
  waehlbar($('groessen'), [2, 3, 4, 5, 6].map((n) => ({ an: n === save.n, html: String(n), tun() { save.n = n; auswahlZeichnen(); } })));
  waehlbar($('figuren'), R.FIGUREN.map((f) => ({ an: f === save.figur, html: `<img alt="" src="${adresse('kopf-' + f)}"><b>${R.NAMEN[f]}</b>`, stil: { '--f': FARBE[f][0], '--d': FARBE[f][1] }, tun() { save.figur = f; auswahlZeichnen(); } })));
}
const TEXT = {
  suche: ['Offene Runde', 'Immer zu viert. Kommt 30 Sekunden lang niemand dazu, spielen Computer mit.', 'Platz suchen', 'Ohne Chat und ohne Namen'],
  freunde: ['Mit Freunden', 'Platz für bis zu sechs. Gleich bekommst du den Link zum Verschicken.', 'Tisch aufmachen', 'Freunde brauchen keine Anmeldung'],
  allein: ['Gegen Computer', 'Wer zuerst drei Runden gewinnt, ist Mau-Mau-Meister.', 'Los geht’s!', 'Die Computer sitzen schon bereit'],
  rein: ['Du bist eingeladen!', 'Am Tisch ist ein Platz für dich frei.', 'Hinsetzen', 'Mitspielen ohne Anmeldung']
};
function auswahl(m, code = '') {
  modus = m; einladung = code; zeige('wahl'); const [titel, text, gross, klein] = TEXT[m], b = $('btnLos'); $('wahlTitel').textContent = titel; $('wahlText').textContent = text; b.children[0].textContent = gross; b.children[1].textContent = klein; b.disabled = false;
  $('fGroesse').hidden = m !== 'allein'; $('fName').hidden = m !== 'freunde' && m !== 'rein'; $('btnCode').hidden = m !== 'freunde'; $('name').value = save.name; auswahlZeichnen(); $('wahl').scrollTop = 0; lade(['stube', 'matte', 'ruecken', ...motive]);
}
async function los() {
  const b = $('btnLos'); if (b.disabled) return; b.disabled = true; Ton.wach(); Ton.musikStart(); K.klick(); save.name = R.saubererName($('name').value); sichern(); const wer = { figur: save.figur, name: save.name };
  if (modus === 'allein') return allein();
  try { verbinde(modus === 'rein' ? { ...await frage('rein', { code: einladung, ...wer }), code: einladung } : await frage(modus === 'suche' ? 'suche' : 'neu', wer)); }
  catch (e) { b.disabled = false; if (modus === 'rein' && e.status === 404) { menue(); toast('Diesen Tisch gibt es nicht. Stimmt der Code? Oder mach selbst einen auf!', 4800); } else toast(e.status ? e.message : 'Keine Verbindung. Bist du online?', 4200); }
}
async function allein() { quelle?.schliesse(); partie = -1; tempo = T.tempo = 1; bereit = false; await lade(['matte', 'ruecken', ...motive], 5000); quelle = Solo({ n: save.n, figur: save.figur }, empfang); bereit = true; }
function verbinde(p) { quelle?.schliesse(); raum = null; partie = -1; tempo = T.tempo = 1; bereit = true; merke(p); quelle = Leitung(p, empfang, lage); quelle.nach = p.nachgerueckt; }
function lage(was, grund) { if (was === 'ende') { menue(); toast(grund, 4500); } else if (was === 'weg') { if (ort === 'spiel' || ort === 'warte') toast('Verbindung wird gesucht …', 60000); } else toast(''); }

// ---------------------------------------------------------------- Warteraum: alle setzen sich um den runden Tisch
const TISCH = { b: 1080, h: 1920, x: 540, y: 1262, rx: 392, ry: 232 };                // runde Tischplatte im Bild stube.webp (Hitzköpfe)
function zeigeWarte() {
  const r = raum, offeneRunde = r.art === 'offen', laeuft = r.phase !== 'warten', da = r.sitze.length, wirt = r.wirt === r.ich; if (ort !== 'warte') { zuDialoge(); zeige('warte'); } $('warteTitel').textContent = offeneRunde ? 'Offene Runde' : 'Euer Tisch'; $('warteUhr').hidden = !offeneRunde;
  const text = laeuft ? 'Die anderen spielen gerade. Ab der nächsten Runde bist du dabei!' : offeneRunde ? (da >= r.n ? 'Der Tisch ist voll. Gleich geht’s los!' : da === 1 ? 'Suche Mitspieler … Kommt niemand, spielen Computer mit.' : `${da} am Tisch. Wer kommt noch dazu?`) : wirt ? (da === 1 ? 'Verschick den Link. Wer ihn antippt, sitzt mit am Tisch.' : `Ihr seid zu ${['', '', 'zweit', 'dritt', 'viert', 'fünft', 'sechst'][da]}. Alle da?`) : `Warte, bis ${r.sitze[r.wirt]?.name || 'jemand'} die Runde startet.`; if ($('warteText').textContent !== text) $('warteText').textContent = text;
  const k = $('warteKnoepfe'), art = [r.code, offeneRunde, wirt, da, laeuft, r.n].join(); if (k.dataset.art !== art) { k.dataset.art = art; warteKnoepfe(k); } sitzplaetze();
}
function warteKnoepfe(k) {
  const r = raum, da = r.sitze.length, wirt = r.wirt === r.ich, knopf = (gross, klein, klasse, tun) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'los ' + klasse; b.innerHTML = '<b></b><small></small>'; b.children[0].textContent = gross; b.children[1].textContent = klein; b.onclick = tun; k.append(b); };
  const start = () => { K.klick(); Ton.wach(); quelle.sende({ type: 'start' }); }; k.replaceChildren(); k.classList.remove('zweier'); if (r.phase !== 'warten') return; if (r.art === 'offen') { if (da === 1) knopf('Nicht warten', 'Sofort gegen Computer spielen', 'hell', start); return; }
  k.classList.toggle('zweier', wirt);
  if (wirt) {                                                                        // Gastgeber stellt ein, wie viele Computer die Runde auffüllen
    const z = document.createElement('div'), computer = r.n - da; z.className = 'zaehler'; z.innerHTML = '<span>Computer am Tisch</span><button type="button" aria-label="Ein Computer weniger">−</button><b></b><button type="button" aria-label="Ein Computer mehr">+</button>'; z.children[2].textContent = computer; const [weniger, plus] = [z.children[1], z.children[3]]; weniger.disabled = computer <= 0 || r.n <= R.PLATZ_MIN; plus.disabled = r.n >= R.PLATZ_MAX;
    weniger.onclick = () => { K.klick(); quelle.sende({ type: 'plaetze', n: r.n - 1 }); }; plus.onclick = () => { K.klick(); quelle.sende({ type: 'plaetze', n: r.n + 1 }); }; k.append(z);
  }
  knopf('Link schicken', 'z. B. per WhatsApp', wirt && da > 1 ? 'hell' : '', () => { K.klick(); teilen('Setz dich dazu! Wir spielen Mau-Mau. Tipp auf den Link, dein Platz ist frei:', `${location.hostname === 'playsaal.com' ? HIER : location.origin + location.pathname}?tisch=${r.code}`); });
  if (wirt) knopf('Los geht’s!', da === 1 ? 'nur gegen Computer' : 'Runde starten', da === 1 ? 'hell' : '', start); const c = document.createElement('div'), cb = document.createElement('b'); c.className = 'code'; cb.textContent = r.code; c.append('Tisch-Code:', cb); k.append(c);
}
function sitzplaetze() {
  const r = raum, n = Math.max(r.n, r.sitze.length), w = innerWidth, h = innerHeight, m = Math.max(w / TISCH.b, h / TISCH.h), ox = (w - TISCH.b * m) / 2, oy = (h - TISCH.h * m) / 2, box = $('plaetze'), eng = Math.min(1, (w / 2 - 14) / (TISCH.rx * m + 34)), rx = TISCH.rx * m * eng, b = klemme(rx * [0, 0, 0.62, 0.6, 0.56, 0.5, 0.46][n], 46, Math.min(118, h * 0.15)), unten = Math.min(oy + (TISCH.y + TISCH.ry) * m, $('warteKnoepfe').getBoundingClientRect().top - 30), oben = Math.min(oy + (TISCH.y - TISCH.ry) * m, unten - b * 1.7), ry = (unten - oben) / 2, my = (unten + oben) / 2; box.style.setProperty('--b', b + 'px');
  const alt = new Map([...box.children].map((e) => [e.dataset.id, e])), neu = [];
  for (let i = 0; i < n; i++) {                                                      // ich vorn in der Mitte, die anderen der Reihe nach im Uhrzeigersinn
    const s = r.sitze[(r.ich + i) % r.sitze.length], frei = i >= r.sitze.length, id = frei ? 'frei' + i : s.figur, a = Math.PI / 2 + i / n * 2 * Math.PI, y = my + Math.sin(a) * ry; let e = alt.get(id);
    if (!e) { e = document.createElement('div'); e.dataset.id = id; e.innerHTML = '<i></i><b></b>'; if (!frei) { e.style.setProperty('--bild', `url(${adresse('figur-' + s.figur)})`); if (box.children.length) K.neu(); } }
    e.className = frei ? (r.art === 'offen' ? 'frei leer' : 'frei') : (i === 0 ? 'ich' : '') + (s.da ? '' : ' weg'); e.lastChild.textContent = frei ? (r.art === 'offen' ? 'frei' : 'Computer') : i === 0 ? 'Du' : s.name; Object.assign(e.style, { left: ox + TISCH.x * m + Math.cos(a) * rx + 'px', top: y + b * 0.16 + 'px', zIndex: Math.round(y) }); neu.push(e);
  }
  box.replaceChildren(...neu);
}
function warteUhr() { if (raum?.art !== 'offen' || !raum.start) return; const t = Math.max(0, (raum.start - quelle.jetzt()) / 1000), s = Math.ceil(t), e = $('warteUhr').firstChild; if (e.textContent !== String(s)) e.textContent = s; $('warteUhr').style.setProperty('--q', klemme(t / 30, 0, 1)); }

// ---------------------------------------------------------------- Partie: Aufbau. v = Platz auf dem Bildschirm (0 bin ich), p = Platz am Tisch
const vonP = (p) => (p - raum.ich + raum.spiel.n) % raum.spiel.n, zuP = (v) => (raum.ich + v) % raum.spiel.n, wer = (p) => raum.sitze[p].name, ichBin = (p) => p === raum.ich;
const rand = () => { const s = getComputedStyle(document.documentElement), f = (k) => parseFloat(s.getPropertyValue(k)) || 0; return { o: f('--sat'), u: f('--sab'), l: f('--sal'), r: f('--sar') }; };
function layout() { if (ort === 'warte' && raum) return sitzplaetze(); if (ort !== 'spiel' || !raum?.spiel) return; T.groesse(innerWidth, innerHeight, rand()); $('wurfmenue').hidden = true; }
function leute() {                                                                   // Namen, Computer-Zeichen, Kronen, wer ist dran
  const r = raum, s = r?.spiel; if (!s || T.n !== s.n) return;
  for (let v = 0; v < s.n; v++) {
    const p = zuP(v), x = r.sitze[p], e = T.sitze[v].el, k = e.querySelector('.kronen'), sterne = Math.min(x.siege, R.KRONEN); if (k.children.length !== sterne) k.innerHTML = krone.repeat(sterne); if (!v) { e.classList.toggle('dran', amZug); continue; }
    const robo = x.npc || x.auto || !x.da; e.classList.toggle('weg', !x.npc && !x.da); e.querySelector('.npc').hidden = !robo; const n = e.querySelector('.name'); if (n.textContent !== x.name) n.textContent = x.name; e.setAttribute('aria-label', `${x.name}${robo ? ', Computer' : ''}, ${mehr(Math.max(0, T.sitze[v].zahl), 'Karte', 'Karten')}`);
  }
  $('autoBox').hidden = !(r.sitze[r.ich]?.auto && r.phase === 'laeuft');
}
const zeigeDran = (p) => { for (const x of T.sitze) x.el.classList.toggle('dran', x.v > 0 && p >= 0 && zuP(x.v) === p); };
function zeigeWunsch(f) { const e = $('wunsch'); if (f < 0) { e.hidden = true; return; } const n = R.FARBEN[f]; if (!e.hidden && e.className === n) return; e.hidden = true; e.offsetWidth; e.className = n; e.innerHTML = zeichen(n); e.hidden = false; }
let strafe = 0; const zeigeStrafe = (n) => { strafe = n; stapelText(); };
function stapelText() {                                                              // Was steht am Stapel: offene Strafkarten oder was ein Tipp darauf gerade bewirkt
  const s = raum?.spiel, e = $('stapel'), behalten = amZug && s.ph === 'passt', muss = amZug && !behalten && !s.hand.some((k) => R.passt(s, k)); e.classList.toggle('strafe', strafe > 0); e.classList.toggle('ruft', behalten || muss);
  e.lastChild.textContent = behalten ? 'Behalten' : strafe ? `+${strafe}` : muss ? 'Ziehen' : ''; e.setAttribute('aria-label', behalten ? 'Karte behalten' : strafe ? `${strafe} Karten ziehen` : 'Karte ziehen');
}
function beginne(mitten) {
  const r = raum, s = r.spiel; partie = r.partie; lauf++; offen = 0; kette = Promise.resolve(); vorweg.clear(); zugEnde(); racheWeg(); zuDialoge(); zeige('spiel'); toast(''); T.setze(Array.from({ length: s.n }, (_, v) => { const x = r.sitze[zuP(v)]; return { figur: x.figur, farbe: FARBE[x.figur] }; }), (v, e) => wurfMenue(zuP(v), e));
  layout(); zeigeWunsch(-1); zeigeStrafe(0); status(''); for (let v = 1; v < s.n; v++) T.zahl(v, 0); T.stapelHoehe(30); leute(); Ton.musikStart(); $('swTempo').hidden = quelle.art !== 'allein';
  lade([...r.sitze.map((x) => 'figur-' + x.figur), 'ruecken', ...motive]); if (quelle.nach) { quelle.nach = false; banner(`Du bist ${R.NAMEN[r.sitze[r.ich].figur]}!`, 'Ein Computer hat dir Platz gemacht.', 2600); }
  if (mitten) return stelleHer(); const l = lauf; offen++; kette = gib(l).then(() => { if (l === lauf) { offen--; if (!offen) abgleich(); } });
}
async function gib(l) {                                                              // Karten geben: reihum, jeder sechs, dann die erste offene Karte
  const s = raum.spiel, hand = [...s.hand], oben = s.ablage.at(-1), ms = RUHIG ? 0 : 300, takt = Math.min(62, 1250 / (s.n * hand.length)); T.gibt = true; K.mischen(0.9); await T.warte(280); const fluege = [];
  for (let i = 0; i < hand.length; i++) for (let v = 1; v <= s.n; v++) { if (l !== lauf) return; const w = v % s.n; if (!(v % 2)) K.zieh(0.4); fluege.push(T.ziehe(w, 1, w ? null : [hand[i]], ms)); await T.warte(takt); }
  await Promise.all(fluege); if (l !== lauf) return; T.gibt = false; K.karte(0.8); await T.oeffne(oben, 320);
}
function stelleHer() {                                                               // Stand ohne Bewegungen übernehmen: nach dem Wiederkommen oder Neuladen
  lauf++; offen = 0; kette = Promise.resolve(); vorweg.clear(); T.gibt = false; zugEnde(); const r = raum, s = r.spiel; T.zeigeHand(s.hand); T.zeigeAblage(s.ablage); for (let v = 1; v < s.n; v++) T.zahl(v, s.zahl[zuP(v)]);
  zeigeWunsch(s.wunsch); zeigeStrafe(s.strafe); T.stapelHoehe(s.stapel); leute(); if (r.phase !== 'laeuft') return; zeigeDran(s.dran); if (s.dran === r.ich) meinZug(); else if (s.dran >= 0) status(`${sauber(wer(s.dran))} ist dran`);
}

// ---------------------------------------------------------------- Partie: Nachrichten abspielen, eine nach der anderen
function empfang(m) {
  if (m.raum.phase === 'zu') return; raum = m.raum; const r = raum;
  if (r.phase === 'warten' || !r.spiel || r.ich >= r.spiel.n) { partie = -1; zeigeWarte(); return; }
  if (r.partie !== partie) beginne(m.frisch || r.spiel.ph !== 'gibt'); else if (m.frisch) stelleHer(); if (!document.hidden || SCHNELL) for (const e of m.ev) verteile(e); leute();
  if (r.phase === 'ende') { const l = lauf; kette.then(() => { if (l === lauf && raum?.phase === 'ende') zeigeEnde(); }); }
}
function verteile(e) {
  if (e.a === 'wirf') return wirf(e); if (e.a === 'auto' || e.a === 'wach') { if (ichBin(e.p) && e.a === 'auto') zugEnde(); else if (ichBin(e.p)) kette.then(() => meinZug()); return; }
  if (e.a === 'neu') { if (!ichBin(e.p)) { toast(`${wer(e.p)} ist jetzt ein echter Mensch!`); K.neu(); } return; } if (e.a === 'geht') { toast(`${wer(e.p)} macht der Computer weiter.`); return; }
  const l = lauf; offen++; kette = kette.then(async () => { if (l !== lauf) return; try { await spiele(e, l); } catch (x) { console.warn(x); } if (l !== lauf) return; offen--; if (!offen) abgleich(); });
}
function abgleich() {                                                                // Wenn nichts mehr fliegt: Zeigt der Bildschirm, was wirklich gilt?
  const s = raum?.spiel; if (!s || ort !== 'spiel') return; const hand = s.hand.filter((k) => !vorweg.has(k)); if (!finger && (hand.length !== T.hand.length || T.hand.some((o) => !hand.includes(o.k)))) { T.zeigeHand(hand); if (amZug) markiere(); }
  if (!vorweg.size && T.liegt.at(-1)?.k !== s.ablage.at(-1)) T.zeigeAblage(s.ablage); for (let v = 1; v < s.n; v++) T.zahl(v, s.zahl[zuP(v)]); T.stapelHoehe(s.stapel); if (!vorweg.size) { zeigeWunsch(s.wunsch); zeigeStrafe(s.strafe); } leute();
}
const eile = () => (offen > 4 ? 0.45 : 1), spruch = (p, art, n) => { const l = SPRUCH[raum.sitze[p].figur][art]; return l[n % l.length]; };
const naechster = (p) => (p + 1) % raum.spiel.n;

async function spiele(e, l) {
  const s = raum.spiel, p = e.p, v = vonP(p), ich = v === 0, q = eile(), laut = ich ? 1 : 0.6;
  if (e.a === 'dran') { zeigeDran(p); if (ich) meinZug(); else { zugEnde(); status(`${sauber(wer(p))} ist dran`); } }
  else if (e.a === 'legt') {
    const w = R.wert(e.k); if (ich) zugEnde(); if (ich && vorweg.delete(e.k)) await T.warte(60); else { K.zieh(0.5 * laut); await T.lege(v, e.k, Z.legen * 0.72 * q); if (l !== lauf) return; K.karte(laut); } T.zahl(v, e.rest); zeigeWunsch(-1);
    if (w === R.SIEBEN) { const o = naechster(p), stufe = e.strafe / 2; zeigeStrafe(e.strafe); K.sieben(ichBin(o) || ich ? 1 : 0.6, stufe); T.pose(v, 1); schub(`+${e.strafe}`, e.k, T.ort(vonP(o))); if (stufe > 1) wackle(); if (!ich) ruft(v, spruch(p, 'sieben', e.k)); if (ichBin(o)) summt(stufe * 30); await T.warte(260 * q); }
    else if (w === R.ACHT && e.rest) { schub('Zzz', e.k, T.ort(vonP(naechster(p)))); T.pose(v, 1); await T.warte(200 * q); }
    else if (w === R.BUBE && e.rest) { K.bube(laut); await T.warte(180 * q); if (l !== lauf) return; zeigeWunsch(e.w); K.wunsch(1); if (!ich) ruft(v, `${FARBNAME[R.FARBEN[e.w]]}!`); await T.warte(300 * q); }
  } else if (e.a === 'zieht') {
    if (ich) { zugEnde(); status(''); } if (e.strafe) { zeigeStrafe(0); if (ich) { banner(`${e.n} Karten!`, 'Keine Sieben zum Weitergeben', 1500, 'boese'); rache((p + s.n - 1) % s.n); summt([40, 30, 40]); } else ruft(v, spruch(p, 'zieht', e.n + s.stapel)); if (e.n > 2) wackle(); }
    else if (!ich) status(`${sauber(wer(p))} zieht`); if (!e.n) { toast('Der Stapel ist leer.'); return; }
    await T.ziehe(v, e.n, e.k, Z.ziehen * 0.86 * q, () => K.zieh(laut)); if (l !== lauf) return; if (e.strafe) { T.pose(v, 3, 2200); K.kessel(ich ? 0.8 : e.n > 2 ? 0.6 : 0.3); } if (ich && raum.spiel.ph === 'passt' && raum.spiel.dran === raum.ich) meinZug();
  } else if (e.a === 'setztaus') { zeigeDran(p); K.acht(ich ? 1 : 0.5); if (ich) { zugEnde(); banner('Aussetzen!', 'Schlaf gut …', 1100); } else { status(`${sauber(wer(p))} setzt aus`); T.pose(v, 2, 1000); ruft(v, 'Zzz …'); } await T.warte(Z.aussetzen * 0.8 * q); }
  else if (e.a === 'mau') { K.mau(ich ? 1 : 0.7); ruft(v, 'Mau!', 'mau'); T.pose(v, 1); if (ich) katzeRuft(); await T.warte(220 * q); }
  else if (e.a === 'ertappt') {
    const von = vonP(e.von), fing = von === 0; K.ertappt(ich || fing ? 1 : 0.55); if (ich || fing) { katzeSpringt(4, 1500); banner(ich ? '„Mau“ vergessen!' : 'Erwischt!', ich ? `${wer(e.von)} hat dich ertappt: 1 Strafkarte` : `${wer(p)} hat „Mau“ vergessen`, 1700, ich ? 'boese unter' : 'unter'); if (ich) { rache(e.von); summt([30, 30, 90]); } } else { ruft(von, 'Erwischt!'); status(`${sauber(wer(p))} hat „Mau“ vergessen`); } T.pose(von, 1); T.pose(v, 2, 900);
    await T.warte(340 * q); await T.ziehe(v, e.k ? e.k.length : 1, e.k, Z.ziehen * 0.86 * q, () => K.zieh(laut)); if (amZug) markiere(); T.pose(v, 3, 1600);
  } else if (e.a === 'mischt') { K.mischen(0.8); await T.mische(); T.stapelHoehe(30); }
  else if (e.a === 'sieg') { zugEnde(); zeigeDran(-1); zeigeStrafe(0); status(ich ? 'Du hast gewonnen!' : `${sauber(wer(p))} hat gewonnen!`, ich); banner('Mau-Mau!', e.meister ? (ich ? 'Du bist Mau-Mau-Meister!' : `${wer(p)} ist Mau-Mau-Meister!`) : ich ? 'Gewonnen!' : `${wer(p)} gewinnt die Runde`, 2200, 'unter'); katzeSpringt(3, 2000); T.pose(v, 1, 9000); if (ich) K.sieg(); else K.aus(); K.mau(0.8); konfetti(ich || e.meister ? 90 : 40, FARBE[raum.sitze[p].figur][0]); await T.warte(1300); }
}
function ruft(v, text, art = '') { const o = v ? T.ort(v) : { x: T.L.ich.x + 24, y: T.L.ich.y }, e = document.createElement('div'), halb = Math.min(text.length * 5.4 + 16, innerWidth / 2 - 8) * (art ? 1.5 : 1), x = klemme(o.x, halb + 4, innerWidth - halb - 4); e.className = 'blase ' + art; e.textContent = text; e.style.left = x + 'px'; e.style.top = Math.max(34, o.y - (v ? T.L.b * 0.42 : 22)) + 'px'; e.style.setProperty('--z', `${50 + klemme((o.x - x) / 1.6, -38, 38)}%`); $('flug').append(e); setTimeout(() => e.remove(), 1750 / tempo); }
function schub(text, k, b) {                                                          // Maskottchen der Karte springt heraus und bringt dem Nächsten Strafkarten oder Schlaf
  const a = T.L.ablage, e = document.createElement('div'), im = new Image(), t = document.createElement('b'), sieben = R.wert(k) === R.SIEBEN; e.className = `schub ${sieben ? '' : 'zz'}`; im.src = adresse(`${R.FARBEN[R.farbe(k)]}-${sieben ? 7 : 8}`); t.textContent = text; e.append(im, t); $('flug').append(e); if (RUHIG) { e.style.transform = `translate(${b.x}px,${b.y}px)`; setTimeout(() => e.remove(), 700); return; } e.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(.3)` }, { transform: `translate(${a.x}px,${a.y - 34}px) scale(1.3)`, offset: 0.3 }, { transform: `translate(${b.x}px,${b.y}px) scale(.8)`, offset: 0.72 }, { transform: `translate(${b.x}px,${b.y}px) scale(.85)`, offset: 0.88, opacity: 1 }, { transform: `translate(${b.x}px,${b.y}px) scale(1.15)`, opacity: 0 }], { duration: 1150 / tempo, easing: 'ease-in-out' }).finished.catch(() => { }).then(() => e.remove()); }
function katzeSpringt(nr, ms) { const im = new Image(); im.src = adresse('katze-' + nr); im.className = 'mietz'; im.style.animationDuration = ms / tempo + 'ms'; $('flug').append(im); setTimeout(() => im.remove(), ms / tempo); }
let mauzUhr = 0; function katzeRuft() { const k = $('katze'), b = k.firstChild, weg = () => { k.classList.remove('ruft'); b.src = adresse('katze-1'); }; weg(); k.offsetWidth; b.src = adresse('katze-2'); k.classList.add('ruft'); k.style.animationDuration = 0.95 / tempo + 's'; clearTimeout(mauzUhr); mauzUhr = setTimeout(weg, 940 / tempo); }
function wackle() { if (RUHIG) return; const e = $('spiel'); e.classList.remove('wackelt'); e.offsetWidth; e.classList.add('wackelt'); setTimeout(() => e.classList.remove('wackelt'), 500); }

// ---------------------------------------------------------------- Ich bin dran: Karte legen, ziehen, wünschen
const ICON = (f) => `<span class="${R.FARBEN[f]}">${zeichen(R.FARBEN[f])}</span>`;
function markiere() { const s = raum.spiel; T.markiere((k) => R.passt(s, k)); }
function meinZug() {
  const s = raum?.spiel; if (!s || ort !== 'spiel' || s.dran !== raum.ich || !['zug', 'passt'].includes(s.ph) || raum.phase !== 'laeuft' || raum.sitze[raum.ich].auto) return; const neu = s.ph === 'zug' && !amZug, kann = s.hand.some((k) => R.passt(s, k)), oben = s.ablage.at(-1); amZug = true; tickt = 0; trotzdem = 0; markiere(); leute(); stapelText();
  status(s.ph === 'passt' ? 'Die passt! Legen oder behalten?' : s.strafe ? (kann ? `Leg eine 7 oder zieh ${s.strafe}!` : `Zieh ${s.strafe} Karten!`) : !kann ? 'Nichts passt: Zieh eine Karte' : s.wunsch >= 0 ? `Du bist dran: ${ICON(s.wunsch)} ist gewünscht` : `Du bist dran: ${ICON(R.farbe(oben))} oder ${{ B: 'Bube', D: 'Dame', K: 'König', A: 'Ass' }[R.WERTE[R.wert(oben)]] || R.WERTE[R.wert(oben)]}`, true);
  if (neu) { K.dran(); summt(18); if (kann) einmal('legen', 'Tippe auf eine leuchtende Karte.', 'hand'); else einmal('ziehen', 'Keine Karte passt. Tippe auf den Stapel in der Mitte.', 'hand'); }
}
function zugEnde() { if (amZug) { amZug = false; leute(); if ($('toast').className === 'hand') toast(''); } clearTimeout(zugUhr); wuenscht = null; $('wuensche').hidden = true; if (finger?.o) { T.lasse(finger.o); finger = null; } T.waehle(null); if (T.L) T.markiere(null); stapelText(); $('status').style.setProperty('--rest', 0); }
function pruefe() { const l = lauf; clearTimeout(zugUhr); zugUhr = setTimeout(() => { if (l === lauf && !amZug && raum?.phase === 'laeuft' && raum.spiel.dran === raum.ich && !offen) stelleHer(); }, 2600); }   // Kam der Zug nicht an, gilt wieder der letzte Stand
function warum(k) {
  const s = raum.spiel, oben = s.ablage.at(-1); if (s.strafe) return `Jetzt hilft nur eine Sieben. Sonst zieh ${s.strafe} Karten.`; if (R.wert(k) === R.BUBE) return 'Bube auf Bube stinkt!'; if (s.wunsch >= 0) return `Gewünscht ist ${FARBNAME[R.FARBEN[s.wunsch]]}.`;
  const w = R.WERTE[R.wert(oben)]; return `Das passt nicht. Du brauchst ${FARBNAME[R.FARBEN[R.farbe(oben)]]} oder ${{ B: 'einen Buben', D: 'eine Dame', K: 'einen König', A: 'ein Ass' }[w] || 'eine ' + w}.`;
}
function versuche(o) {
  T.waehle(null); if (!amZug) { T.ordne(); return; } if (!R.passt(raum.spiel, o.k)) { T.ordne(); T.schuettle(o); K.nichts(); toast(warum(o.k), 2400, 'hand'); return; }
  if (R.wert(o.k) === R.BUBE && T.hand.length > 1) { T.ordne(); wuensche(o); } else wirfKarte(o, -1);
}
async function wirfKarte(o, w) { const l = lauf; vorweg.add(o.k); zugEnde(); status(''); K.zieh(0.6); quelle.sende({ type: 'karte', k: o.k, w }); pruefe(); await T.lege(0, o.k, Z.legen * 0.6); if (l === lauf) K.karte(1); }
function wuensche(o) {                                                                // Das Antippen der Karte löst am Handy gleich noch einen Klick aus, der hier landen würde: kurz nicht reagieren
  wuenscht = o; wunschAb = performance.now() + 350; const hand = raum.spiel.hand; K.bube(0.7); $('wuensche').lastChild.replaceChildren(...R.FARBEN.map((f, i) => { const b = document.createElement('button'), z = hand.filter((k) => R.farbe(k) === i && R.wert(k) !== R.BUBE).length; b.type = 'button'; b.className = f; b.style.animationDelay = i * 40 + 'ms'; b.innerHTML = `<img alt="" src="${adresse(f + '-a')}"><b>${FARBNAME[f]}</b><small>${z ? `${z} auf der Hand` : 'hast du nicht'}</small>`; b.onclick = (e) => { e.stopPropagation(); if (wuenscht !== o || !amZug || performance.now() < wunschAb) return; $('wuensche').hidden = true; K.klick(); wirfKarte(o, i); }; return b; })); $('wuensche').hidden = false;
}
function stapelTipp() {
  const s = raum?.spiel; if (!amZug || !s) return; if (s.ph === 'passt') { zugEnde(); K.klick(); status(''); quelle.sende({ type: 'behalte' }); return pruefe(); }
  if (!s.strafe && s.hand.some((k) => R.passt(s, k)) && Date.now() > trotzdem) { trotzdem = Date.now() + 3500; toast('Eine Karte passt! Tippe noch einmal, wenn du trotzdem ziehen willst.', 3400, 'hand'); return; } zugEnde(); quelle.sende({ type: 'zieh' }); pruefe();
}
function katzeTipp() {
  const s = raum?.spiel; if (!s || ort !== 'spiel' || raum.phase !== 'laeuft') return; quelle.sende({ type: $('katze').classList.contains('alarm') ? 'fang' : 'mau' }); const n = s.hand.filter((k) => !vorweg.has(k)).length;
  if (!s.offen.length && !(n === 1 && !s.mau[raum.ich]) && !(amZug && n === 2)) { K.tipp(); toast(n === 1 ? 'Du hast schon „Mau!“ gerufen.' : n === 2 ? 'Ruf „Mau!“, wenn du deine vorletzte Karte legst.' : '„Mau!“ rufst du, wenn du nur noch eine Karte hast.', 2600, 'hand'); } else K.klick();
}
function takteUhren() {                                                              // Restzeit am Ring, vergessenes „Mau“ an der Katze
  const r = raum, s = r?.spiel; if (!s || r.phase !== 'laeuft') { $('katze').classList.remove('alarm'); return; } const jetzt = quelle.jetzt(), denkt = s.ph === 'zug' || s.ph === 'passt', x = r.sitze[s.dran], rest = s.bis - jetzt;
  if (denkt && x && !ichBin(s.dran)) T.sitze[vonP(s.dran)]?.el.style.setProperty('--q', x.npc || x.auto || !x.da ? 1 : klemme(rest / (s.bis - s.ab), 0, 1).toFixed(3));
  if (amZug) { $('status').style.setProperty('--rest', rest < 7000 ? klemme(rest / 7000, 0, 1).toFixed(3) : 0); if (rest < 4500 && Math.ceil(rest / 1000) !== tickt) { tickt = Math.ceil(rest / 1000); K.tick(); } }
  const o = s.offen.find((y) => !ichBin(y.p) && jetzt > y.ab + 650 && jetzt < y.bis), ich = s.offen.find((y) => ichBin(y.p)), k = $('katze'), alarm = !!o && !ich; if (k.classList.contains('alarm') !== alarm) { k.classList.toggle('alarm', alarm); k.lastChild.textContent = alarm ? 'Erwischt!' : 'Mau!'; if (alarm) { einmal('fang', `${wer(o.p)} hat „Mau“ vergessen! Tippe schnell auf die Katze.`, 'hand'); } }
  if (ich && jetzt > ich.ab + 250) einmal('mau', 'Nur noch eine Karte! Tippe schnell auf die Katze und ruf „Mau!“', 'hand');
}

// ---------------------------------------------------------------- Ärgern: Tomaten, Torten, Blumen, Wecker
const DING = { tomate: 'Tomate', torte: 'Torte', blumen: 'Blumen', wecker: 'Wecker: Mach hin!' };
function wurfMenue(p, b) {
  const e = $('wurfmenue'); if (!e.hidden && e.dataset.p === String(p)) { e.hidden = true; return; } K.klick(); e.dataset.p = p; const t = document.createElement('p'); t.textContent = `Für ${wer(p)}`;
  e.replaceChildren(t, ...R.WURFSACHEN.map((w) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', DING[w]); x.title = DING[w]; x.innerHTML = `<img alt="" src="${adresse(w)}">`; x.disabled = Date.now() < wirftAb || w === 'wecker' && raum.spiel.dran !== p; x.onclick = () => { e.hidden = true; werfen(p, w); }; return x; }));
  e.hidden = false; const k = b.getBoundingClientRect(), br = e.offsetWidth / 2 + 6; e.style.left = klemme(k.left + k.width / 2, br, innerWidth - br) + 'px'; e.style.top = Math.min(k.bottom + 20, innerHeight - e.offsetHeight - 10) + 'px';
}
function werfen(p, was) { if (Date.now() < wirftAb) return; wirftAb = Date.now() + Z.werfen / tempo; quelle.sende({ type: 'wirf', an: p, was }); racheWeg(); }
let racheUhr = 0; function rache(p) { racheAn = p; $('btnRache').hidden = Date.now() < wirftAb; clearTimeout(racheUhr); racheUhr = setTimeout(racheWeg, 6000); } function racheWeg() { racheAn = -1; $('btnRache').hidden = true; }
async function wirf(e) {
  const mir = ichBin(e.an), a = T.ort(vonP(e.von)), nah = mir && Date.now() > klatschAb, b = nah ? { x: innerWidth * (0.3 + Math.random() * 0.4), y: innerHeight * (0.34 + Math.random() * 0.18) } : T.ort(vonP(e.an)), im = new Image(), f = $('flug'); if (nah) klatschAb = Date.now() + 3500; im.src = adresse(e.was); im.className = 'ding'; f.append(im); K.zisch();
  const v = vonP(e.an), h = Math.min(a.y, b.y) - 90; await im.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(.6)` }, { transform: `translate(${(a.x + b.x) / 2}px,${h}px) rotate(300deg) scale(1.25)`, offset: 0.5, easing: 'ease-in' }, { transform: `translate(${b.x}px,${b.y}px) rotate(620deg) scale(${nah ? 2 : 1})` }], { duration: (RUHIG ? 300 : 620) / tempo, easing: 'ease-out' }).finished.catch(() => { }); im.remove(); if (ort !== 'spiel') return; K[e.was]?.(mir);
  const zeig = (bild, klasse, ms, stil) => { const x = new Image(); x.src = adresse(bild); x.className = klasse; Object.assign(x.style, stil); f.append(x); setTimeout(() => x.remove(), ms); };
  if (e.was === 'tomate' || e.was === 'torte') { const bild = 'klatscher-' + ((e.was === 'tomate' ? 1 : 3) + Math.floor(Math.random() * 2)); if (nah) { zeig(bild, 'klatsch', 2600, { left: b.x + 'px', top: b.y + 'px' }); summt(70); rache(e.von); } else zeig(bild, 'fleck', 2000, { left: b.x + 'px', top: b.y + 'px' }); T.pose(v, 3, 1500); }
  else if (e.was === 'wecker') { if (mir) { zeig('wecker', 'gross klingelt', 1400); summt([60, 40, 60, 40, 60]); } else T.pose(v, 2, 1200); } else if (mir) { zeig('blumen', 'gross', 1700); konfetti(24, '#ff6bb3', true); } else T.pose(v, 1, 1500);
}
function konfetti(n, farbe, sanft = false) {
  if (RUHIG) return; for (let i = 0; i < n; i++) { const e = document.createElement('i'), x = Math.random() * innerWidth, d = (Math.random() - 0.5) * 200; e.className = 'schnipsel'; e.style.background = [farbe, '#ffd21c', '#ffffff', '#ff9200'][i % 4]; if (sanft) e.style.borderRadius = '60% 40% 60% 40%'; $('flug').append(e); e.animate([{ transform: `translate(${x}px,-30px) rotate(0)` }, { transform: `translate(${x + d}px,${innerHeight + 30}px) rotate(${900 * (Math.random() - 0.5)}deg)` }], { duration: 1700 + Math.random() * 1900, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.3,.7,1)', fill: 'both' }).finished.catch(() => { }).then(() => e.remove()); }
}

// ---------------------------------------------------------------- Ende
function zeigeEnde() {
  const r = raum, s = r.spiel, rang = r.rang, sieger = r.sitze[rang[0]], sieg = ichBin(rang[0]), meister = sieger.siege >= R.KRONEN, d = $('ende'), nr = `${r.code}-${r.partie}-${r.sitze[r.ich].figur}`; if (gezaehlt !== nr) { gezaehlt = nr; save.spiele++; if (sieg) { save.siege++; if (meister) save.meister++; } save.ertappt += s.ertappt[r.ich]; sichern(); }
  const bild = $('endeBild'); bild.className = meister ? 'meister' : ''; bild.style.backgroundImage = `url(${adresse(meister ? 'katze-3' : 'figur-' + sieger.figur)})`; $('endeTitel').textContent = meister ? (sieg ? 'Du bist Mau-Mau-Meister!' : `${sieger.name} ist Mau-Mau-Meister!`) : sieg ? 'Du hast gewonnen!' : `${sieger.name} hat gewonnen!`;
  const voll = krone.replace('<svg', '<svg class="da"'); $('endeText').innerHTML = voll.repeat(Math.min(sieger.siege, R.KRONEN)) + krone.repeat(Math.max(0, R.KRONEN - sieger.siege)) + `<span>${meister ? 'Drei Kronen! Jetzt fangen alle neu an.' : `Noch ${mehr(R.KRONEN - sieger.siege, 'Krone', 'Kronen')} bis zum Meister.`}</span>`;
  $('rang').replaceChildren(...rang.map((p, i) => { const x = r.sitze[p], li = document.createElement('li'), n = s.zahl[p], platz = 1 + rang.findIndex((y) => s.zahl[y] === n); li.className = ichBin(p) ? 'ich' : ''; li.innerHTML = `<span>${platz}.</span><img alt="" src="${adresse('kopf-' + x.figur)}"><span></span><small>${i && x.siege ? krone.repeat(Math.min(x.siege, R.KRONEN)) : ''}${n ? (s.n > 4 ? n : mehr(n, 'Karte', 'Karten')) : s.n > 4 ? 'fertig' : 'alle weg!'}</small>`; li.children[2].textContent = ichBin(p) ? 'Du' : x.name; return li; })); $('rang').className = s.n > 4 ? 'spalten' : '';
  const n = $('btnNochmal'); n.children[0].textContent = meister ? 'Neues Turnier' : 'Nächste Runde'; n.children[1].textContent = r.art === 'allein' ? `Gegen ${s.n - 1} Computer` : 'Am selben Tisch'; n.disabled = false; abwarten(); if (!d.open) { zuDialoge(); oeffne('ende'); }
}
function abwarten() { const r = raum; if (r?.art === 'allein' || r?.phase !== 'ende' || !r.sitze[r.ich].bereit) return; const n = $('btnNochmal'), da = r.sitze.filter((s) => !s.npc && s.da), fertig = da.filter((s) => s.bereit).length; n.children[1].textContent = `${fertig} von ${da.length} sind dabei`; if (r.art === 'freunde' && r.wirt === r.ich) n.children[0].textContent = 'Sofort starten'; else n.disabled = true; }
function nochmal() { K.klick(); const r = raum; quelle.sende({ type: r.art === 'freunde' && r.sitze[r.ich].bereit && r.wirt === r.ich ? 'start' : 'bereit' }); }
function verlassen() { if (quelle?.verlasse) { quelle.verlasse(); quelle = null; } menue(); }

// ---------------------------------------------------------------- Bedienung
const tipp = (id, f) => $(id).addEventListener('click', () => { Ton.wach(); Ton.musikStart(); f(); });
tipp('btnSuche', () => { K.klick(); auswahl('suche'); }); tipp('btnFreunde', () => { K.klick(); auswahl('freunde'); }); tipp('btnAllein', () => { K.klick(); auswahl('allein'); }); tipp('btnWahlWeg', menue); tipp('btnWarteWeg', verlassen);
tipp('btnCode', () => { K.klick(); $('codeFeld').value = ''; oeffne('code'); $('codeFeld').focus(); }); tipp('btnCodeZu', () => $('code').close());
$('codeForm').addEventListener('submit', (e) => { e.preventDefault(); const c = $('codeFeld').value.replace(/\D/g, ''); if (!/^[1-9]\d{5}$/.test(c)) { toast('Der Code hat sechs Ziffern.'); return; } $('code').close(); save.name = R.saubererName($('name').value); auswahl('rein', c); });
function hilfe() {
  const zeile = (bild, text) => { const li = document.createElement('li'), d = document.createElement('div'), s = document.createElement('span'); d.className = 'probe'; d.append(bild); s.innerHTML = text; li.append(d, s); return li; }, katze = Object.assign(new Image(), { src: adresse('katze-1'), className: 'mitz', alt: '' });
  if (!$('hilfeListe').children.length) $('hilfeListe').append(zeile(karte(10), '<b>Ablegen:</b> Gleiche Farbe oder gleicher Wert passt. Passt nichts, tippe auf den Stapel und zieh eine Karte.'), zeile(karte(0), '<b>Sieben:</b> Der Nächste zieht zwei Karten. Hat er auch eine Sieben, legt er sie, und der Übernächste zieht vier.'), zeile(karte(25), '<b>Acht:</b> Der Nächste setzt aus.'), zeile(karte(20), '<b>Bube:</b> Passt fast immer, du wünschst dir eine Farbe. Nur Bube auf Bube stinkt!'), zeile(katze, '<b>Mau:</b> Hast du nur noch eine Karte, tippe schnell auf die Katze. Vergisst es jemand, tippst du auch und ertappst ihn: eine Strafkarte!'));
  oeffne('hilfe');
}
tipp('btnHilfe', hilfe); tipp('btnHilfeP', () => { $('pause').close(); hilfe(); }); tipp('btnHilfeZu', () => $('hilfe').close()); tipp('btnTon', () => { const an = !(save.klang || save.musik); save.klang = save.musik = an; sichern(); Ton.setKlang(an); Ton.setMusik(an); tonKnopf(); K.klick(); });
$('wahlForm').addEventListener('submit', (e) => { e.preventDefault(); $('name').blur(); los(); });
tipp('btnPause', () => { K.klick(); schalter(); const solo = quelle?.art === 'allein'; $('pauseTitel').textContent = solo ? 'Pause' : 'Menü'; $('pauseText').hidden = solo; $('pauseText').textContent = solo ? '' : 'Die Runde läuft weiter. Gehst du, spielt der Computer für dich zu Ende.'; oeffne('pause'); });
tipp('btnWeiter', () => $('pause').close()); tipp('btnRaus', verlassen); tipp('btnNochmal', nochmal); tipp('btnMenue', verlassen); tipp('btnRache', () => { if (racheAn >= 0) werfen(racheAn, Math.random() < 0.6 ? 'tomate' : 'torte'); }); tipp('autoBox', () => quelle.sende({ type: 'wach' })); tipp('stapel', stapelTipp);
tipp('btnTeilen', () => teilen(`${ichBin(raum.rang[0]) ? 'Mau-Mau, ich hab gewonnen!' : 'Ich spiele gerade Mau-Mau.'} Setz dich dazu:`, HIER)); $('wuensche').addEventListener('click', () => { if (performance.now() < wunschAb) return; $('wuensche').hidden = true; wuenscht = null; });
function schalter() { for (const [id, an] of [['swMusik', save.musik], ['swKlang', save.klang], ['swTempo', tempo > 1]]) $(id).setAttribute('aria-checked', String(an)); }
tipp('swMusik', () => { save.musik = !save.musik; Ton.setMusik(save.musik); sichern(); schalter(); }); tipp('swKlang', () => { save.klang = !save.klang; Ton.setKlang(save.klang); sichern(); schalter(); }); tipp('swTempo', () => { tempo = T.tempo = tempo > 1 ? 1 : 1.8; schalter(); });
const katze = $('katze'); katze.addEventListener('pointerdown', (e) => { e.preventDefault(); Ton.wach(); katzeTipp(); }); katze.addEventListener('click', (e) => { if (e.detail === 0) katzeTipp(); }); katze.addEventListener('contextmenu', (e) => e.preventDefault());

// Finger auf der Hand: Karte unter dem Finger hebt sich, seitlich wischen wählt eine andere, loslassen spielt sie. Nach oben ziehen nimmt sie mit.
$('spiel').addEventListener('pointerdown', (e) => { if (!e.target.closest('#wurfmenue,.sitz')) $('wurfmenue').hidden = true; if (finger || e.button > 0 || e.target.closest('button,#wuensche')) return; const o = T.treffer(e.clientX, e.clientY); if (!o || o.neu) return; Ton.wach(); finger = { id: e.pointerId, o, y: e.clientY, zieht: false }; T.waehle(o); K.tipp(); });
addEventListener('pointermove', (e) => {
  if (!finger || e.pointerId !== finger.id) return; if (!finger.zieht && amZug && finger.o && finger.y - e.clientY > 34) finger.zieht = true; if (finger.zieht) return T.folge(finger.o, e.clientX, e.clientY);
  const o = T.treffer(e.clientX, e.clientY); if (o !== finger.o && !o?.neu) { finger.o = o; T.waehle(o); if (o) { finger.y = e.clientY; K.tipp(); } }
});
addEventListener('pointerup', (e) => { if (!finger || e.pointerId !== finger.id) return; const { o, zieht } = finger; finger = null; if (!o) return; T.lasse(o); if (zieht && e.clientY > T.L.hand.y + T.L.kh * 0.25) { T.waehle(null); T.ordne(); } else versuche(o); });
addEventListener('pointercancel', (e) => { if (!finger || e.pointerId !== finger.id) return; if (finger.o) T.lasse(finger.o); finger = null; T.waehle(null); T.ordne(); });
addEventListener('keydown', (e) => {                                                 // Rechner: Pfeile wählen, Enter legt, Leertaste zieht, M ruft Mau
  if (ort !== 'spiel' || document.querySelector('dialog[open]')) return; if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); if (wuenscht) { $('wuensche').hidden = true; wuenscht = null; } else $('btnPause').click(); return; }
  if (wuenscht) { if (/^[1-4]$/.test(e.key)) { wunschAb = 0; $('wuensche').lastChild.children[+e.key - 1].click(); } return; } const i = T.hand.findIndex((o) => o.gewaehlt), n = T.hand.length;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (n) T.waehle(T.hand[(i < 0 ? (e.key === 'ArrowRight' ? 0 : n - 1) : i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n]); } else if ((e.key === 'Enter' || e.key === 'ArrowUp') && i >= 0) { e.preventDefault(); versuche(T.hand[i]); } else if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); stapelTipp(); } else if (e.key === 'm' || e.key === 'M') katzeTipp();
});
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
let groesseUhr = 0; addEventListener('resize', () => { clearTimeout(groesseUhr); groesseUhr = setTimeout(layout, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Ton.schlafe(); quelle?.schlafe(); } else { if (quelle || ort !== 'menu') Ton.wach(); quelle?.wecke(); if (ort === 'menu') schauOffen(); } });
addEventListener('pagehide', () => sichern());

// ---------------------------------------------------------------- Bildtakt
let vor = 0, nr = 0;
function takt(t) { requestAnimationFrame(takt); const dt = Math.min(0.1, (t - vor) / 1000 || 0.016); vor = t; nr++; if (ort === 'warte') { if (nr % 6 === 0) warteUhr(); return; } if (ort !== 'spiel' && quelle?.art !== 'allein') return; if (quelle?.art === 'allein' && bereit && !$('pause').open && !$('hilfe').open) quelle.takt(dt * 1000 * tempo); if (ort === 'spiel' && nr % 4 === 0) { takteUhren(); if (raum?.art === 'offen' && raum.phase === 'ende' && raum.start) $('btnNochmal').children[1].textContent = `Weiter geht’s in ${Math.max(0, Math.ceil((raum.start - quelle.jetzt()) / 1000))} Sekunden`; } }
requestAnimationFrame(takt);

// ---------------------------------------------------------------- Start: Einladung, alter Platz oder Menü
(function start() {
  const code = P.get('tisch'); let alt = null; try { alt = JSON.parse(sessionStorage.getItem(MERK)); } catch { alt = null; }
  if (alt?.secret && Date.now() - alt.t < 90 * 60000 && (!code || code === alt.code)) { zeige('warte'); $('warteTitel').textContent = 'Zurück an den Tisch …'; $('warteText').textContent = ''; $('warteUhr').hidden = true; verbinde(alt); } else if (code && /^[1-9]\d{5}$/.test(code)) auswahl('rein', code); else menue();
})();
window.__mm = { get raum() { return raum; }, get quelle() { return quelle; }, get offen() { return offen; }, get ort() { return ort; }, get amZug() { return amZug; }, T, save, R, versuche, warte, set tempo(v) { tempo = T.tempo = v; } };
