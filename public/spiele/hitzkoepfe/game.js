// Hitzköpfe – Oberfläche und Ablauf. Die Partie selbst kommt aus netz.js (Server oder eigener Browser), hier wird sie gezeigt und bedient.
import * as R from './regeln.js';
import { Brett, FARBE } from './brett.js';
import { adresse, lade } from './bilder.js';
import { Wuerfel } from './wuerfel.js';
import { Solo, Leitung, frage } from './netz.js';
import { SPRUCH } from './sprueche.js';
import * as Ton from './ton.js';

const { K } = Ton, $ = (id) => document.getElementById(id), HIER = 'https://playsaal.com/spiele/hitzkoepfe', MERK = 'hitzkoepfe.tisch', SPEICHER = 'hitzkoepfe.v1';
const P = new URLSearchParams(location.search), SCHNELL = P.has('schnell'), RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches, klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const warte = (ms) => new Promise((r) => setTimeout(r, ms)), summt = (m) => { try { navigator.vibrate?.(m); } catch { /* egal */ } };
if (SCHNELL) Ton.stummTest();

// ---------------------------------------------------------------- Speicher (nur auf diesem Gerät, mit Konto auch dort)
const LEER = { v: 1, figur: '', name: '', n: 4, laenge: 'kurz', spiele: 0, siege: 0, raus: 0, geflogen: 0, gesehen: {}, musik: true, klang: true };
let save = { ...LEER }; try { save = { ...LEER, ...JSON.parse(localStorage.getItem(SPEICHER)) }; } catch { /* frisch anfangen */ }
if (!R.FIGUREN.includes(save.figur)) save.figur = R.FIGUREN[Math.floor(Math.random() * 10)]; if (!R.TISCHE[save.n]) save.n = 4;
const sichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(save)); } catch { /* privat */ } };
const merke = (p) => { try { if (p) sessionStorage.setItem(MERK, JSON.stringify({ ...p, t: Date.now() })); else sessionStorage.removeItem(MERK); } catch { /* privat */ } };
Ton.setMusik(save.musik); Ton.setKlang(save.klang);

const cv = $('cv'), B = Brett(cv); B.ruhig = RUHIG; B.luft = $('flug'); const W = [Wuerfel($('wuerfelplatz')), Wuerfel($('wuerfelplatz'))];
let ort = 'menu', modus = 'allein', einladung = '', quelle = null, raum = null, partie = -1, gezaehlt = -1, bereit = true;
let lauf = 0, offen = 0, kette = [Promise.resolve(), Promise.resolve()], aktiv = [], meinC = -1, wahlC = -1, haelt = 0, wirftAb = 0, klatschAb = 0, racheAn = -1, tempo = 1, tickt = 0, offenUhr = 0;

function zeige(w) { ort = w; for (const s of ['menu', 'wahl', 'warte', 'spiel']) $(s).hidden = s !== w; cv.hidden = w !== 'spiel'; $('wurfmenue').hidden = true; if (w !== 'spiel') { $('banner').hidden = true; $('flug').replaceChildren(); W.forEach((x) => x.weg()); } }
let toastUhr = 0; function toast(t, ms = 3200, wo = '') { const e = $('toast'); e.textContent = t; e.className = wo; e.hidden = !t; clearTimeout(toastUhr); toastUhr = setTimeout(() => { e.hidden = true; }, ms); }
let bannerUhr = 0; function banner(t, klein = '', ms = 1500, klasse = '') { const e = $('banner'); e.hidden = true; e.offsetWidth; e.className = klasse; e.textContent = t; if (klein) { const s = document.createElement('small'); s.textContent = klein; e.append(s); } e.hidden = false; clearTimeout(bannerUhr); bannerUhr = setTimeout(() => { e.hidden = true; }, ms); }
const status = (t, ich = false) => { const e = $('status'); if (e.textContent !== t) e.textContent = t; e.className = ich ? 'ich' : ''; };
const einmal = (was, t, wo) => { if (save.gesehen[was] || SCHNELL) return; save.gesehen[was] = 1; sichern(); toast(t, 5200, wo); };
const oeffne = (id) => { const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; };
const zuDialoge = () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); };
async function teilen(text, url) { try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link kopiert. Füg ihn einfach in eine Nachricht ein.'); } catch { toast(url, 9000); } }

// ---------------------------------------------------------------- Menü und Auswahl
function menue() {
  quelle?.schliesse(); quelle = null; raum = null; partie = -1; lauf++; zuDialoge(); merke(null); if (location.search.includes('tisch=')) history.replaceState(null, '', location.pathname); einladung = ''; zeige('menu');
  $('bilanz').hidden = !save.spiele; $('bilanz').textContent = `${save.siege} ${save.siege === 1 ? 'Sieg' : 'Siege'} in ${save.spiele} ${save.spiele === 1 ? 'Partie' : 'Partien'} · ${save.raus}-mal rausgeworfen`; tonKnopf(); schauOffen();
}
const tonKnopf = () => { $('btnTon').textContent = save.klang || save.musik ? 'Ton ist an' : 'Ton ist aus'; };
let offene = {};
async function schauOffen() {                                                        // Wartet gerade jemand auf Mitspieler?
  clearTimeout(offenUhr); if (SCHNELL && !P.has('live')) return; try { offene = await frage('offen'); } catch { offene = {}; } if (ort !== 'menu' && !(ort === 'wahl' && modus === 'suche')) return;
  const w = Object.entries(offene).filter(([, x]) => x.wartet > 0); $('sucheInfo').textContent = w.length ? `Am ${w[0][0]}er-Tisch wartet gerade jemand!` : 'Offene Runde gegen echte Leute'; if (ort === 'wahl') groessen(); offenUhr = setTimeout(schauOffen, ort === 'wahl' ? 5000 : 25000);
}
const MIN = { kurz: { 4: 8, 6: 9, 8: 7, 10: 8 }, lang: { 4: 25, 6: 17, 8: 13, 10: 15 } };
function groessen() {
  $('groessen').replaceChildren(...[4, 6, 8, 10].map((n) => { const b = document.createElement('button'), o = offene[n]; b.type = 'button'; b.setAttribute('aria-pressed', String(n === save.n)); b.innerHTML = `<b>${n}</b><small>Spieler</small>`; if (modus === 'suche' && (o?.wartet || o?.laeuft)) { const e = document.createElement('em'); e.textContent = o.wartet ? `${o.wartet} wartet` : 'Platz frei'; if (o.wartet > 1) e.textContent = `${o.wartet} warten`; b.append(e); } b.onclick = () => { K.klick(); save.n = n; sichern(); groessen(); laengen(); }; return b; }));
}
function laengen() {
  $('laengen').replaceChildren(...['kurz', 'lang'].map((l) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(l === save.laenge)); b.innerHTML = `<b>${l === 'kurz' ? 'Kurz' : save.n === 4 ? 'Klassisch' : 'Lang'}</b><small>${R.TISCHE[save.n].k[l]} Figuren, etwa ${MIN[l][save.n]} Min.</small>`; b.onclick = () => { K.klick(); save.laenge = l; sichern(); laengen(); }; return b; }));
}
function figurenWahl(box, belegt, gewaehlt, tun) {
  box.replaceChildren(...R.FIGUREN.map((f) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--f', FARBE[f][0]); b.style.setProperty('--d', FARBE[f][1]); b.disabled = belegt.includes(f); b.setAttribute('aria-pressed', String(f === gewaehlt)); b.innerHTML = `<img alt="" src="${adresse('kopf-' + f)}"><b>${R.NAMEN[f]}</b>`; b.onclick = () => { K.klick(); tun(f); }; return b; }));
}
function auswahl(m, code = '') {
  modus = m; einladung = code; zeige('wahl'); $('wahlTitel').textContent = { suche: 'Offene Runde', freunde: 'Mit Freunden', allein: 'Gegen Computer', rein: 'Du bist eingeladen!' }[m];
  $('fGroesse').hidden = m === 'rein'; $('fLaenge').hidden = m === 'rein' || m === 'suche'; $('fName').hidden = m !== 'freunde' && m !== 'rein'; $('name').value = save.name;
  $('wahlText').hidden = m !== 'suche' && m !== 'rein'; $('wahlText').textContent = m === 'suche' ? 'Kurze Partie mit 2 Figuren. Kommt 30 Sekunden lang niemand dazu, spielen Computer mit.' : 'Am Tisch ist ein Platz für dich frei.';
  const [a, b] = { suche: ['Platz suchen', 'Ohne Chat und ohne Namen'], freunde: ['Tisch aufmachen', 'Danach bekommst du den Link'], allein: ['Los geht’s!', 'Die Computer sitzen schon bereit'], rein: ['Hinsetzen', 'Mitspielen ohne Anmeldung'] }[m]; $('btnLos').children[0].textContent = a; $('btnLos').children[1].textContent = b; $('btnLos').disabled = false; $('btnCode').hidden = m !== 'freunde';
  groessen(); laengen(); const zeichne = () => figurenWahl($('figuren'), [], save.figur, (f) => { save.figur = f; sichern(); zeichne(); }); zeichne(); $('wahl').scrollTop = 0; if (m === 'suche') schauOffen(); lade(['stube', 'tisch', 'holz', 'figur-' + save.figur]);
}
async function los() {
  const b = $('btnLos'); if (b.disabled) return; b.disabled = true; Ton.wach(); Ton.musikStart(); K.klick(); save.name = R.saubererName($('name').value); sichern(); const wer = { figur: save.figur, name: save.name };
  if (modus === 'allein') return allein();
  try { const p = modus === 'suche' ? await frage('suche', { n: save.n, figur: save.figur }) : modus === 'freunde' ? await frage('neu', { n: save.n, laenge: save.laenge, ...wer }) : { ...await frage('rein', { code: einladung, ...wer }), code: einladung }; verbinde(p); }
  catch (e) { b.disabled = false; if (modus === 'rein' && e.status === 404) { menue(); toast('Diesen Tisch gibt es nicht. Stimmt der Code? Oder mach selbst einen auf!', 4800); } else toast(e.status ? e.message : 'Keine Verbindung. Bist du online?', 4200); }
}
async function allein() { quelle?.schliesse(); partie = -1; tempo = 1; bereit = false; quelle = Solo({ n: save.n, laenge: save.laenge, figur: save.figur }, empfang); await Promise.resolve(); await lade(['tisch', 'holz', ...(raum?.sitze || []).map((s) => 'figur-' + s.figur)], 5000); bereit = true; }
function verbinde(p) { quelle?.schliesse(); raum = null; partie = -1; tempo = 1; bereit = true; merke(p); quelle = Leitung(p, empfang, lage); quelle.nach = p.nachgerueckt; }
function lage(was, grund) { if (was === 'ende') { menue(); toast(grund, 4500); } else if (was === 'weg') { if (ort === 'spiel' || ort === 'warte') toast('Verbindung wird gesucht …', 60000); } else toast(''); }

// ---------------------------------------------------------------- Warteraum: alle setzen sich um den runden Tisch
const TISCH = { b: 1080, h: 1920, x: 540, y: 1262, rx: 392, ry: 232 };                // runde Tischplatte im Bild stube.webp
function zeigeWarte() {
  const r = raum, offeneRunde = r.art === 'offen'; if (ort !== 'warte') { zuDialoge(); zeige('warte'); } $('warteTitel').textContent = offeneRunde ? 'Offene Runde' : `Tisch für ${r.n}`; $('warteUhr').hidden = !offeneRunde;
  const da = r.sitze.length, wirt = r.sitze[r.wirt], text = offeneRunde ? (da >= r.n ? 'Der Tisch ist voll. Gleich geht’s los!' : da === 1 ? 'Suche Mitspieler … Kommt niemand, spielen Computer mit.' : `${da} am Tisch. Wer kommt noch dazu?`) : r.wirt === r.ich ? (da === 1 ? 'Verschick den Link. Wer ihn antippt, sitzt mit am Tisch.' : 'Alle da? Freie Plätze übernehmen Computer.') : `Warte, bis ${wirt?.name || 'jemand'} die Partie startet.`; if ($('warteText').textContent !== text) $('warteText').textContent = text;
  const k = $('warteKnoepfe'), art = [r.code, offeneRunde, r.wirt === r.ich, da === 1].join(); if (k.dataset.art !== art) { k.dataset.art = art; warteKnoepfe(k, da, offeneRunde); } sitzplaetze();
}
function warteKnoepfe(k, da, offeneRunde) {
  const r = raum; k.replaceChildren();
  const knopf = (gross, klein, klasse, tun) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'los ' + klasse; b.innerHTML = '<b></b><small></small>'; b.children[0].textContent = gross; b.children[1].textContent = klein; b.onclick = tun; k.append(b); };
  const start = () => { K.klick(); Ton.wach(); quelle.sende({ type: 'start' }); };
  k.classList.remove('zweier'); if (offeneRunde) { if (da === 1) knopf('Nicht warten', 'Sofort gegen Computer spielen', 'hell', start); return; }
  const c = document.createElement('div'), cb = document.createElement('b'); c.className = 'code'; cb.textContent = r.code; c.append('Tisch-Code:', cb); k.classList.toggle('zweier', r.wirt === r.ich);
  knopf('Link schicken', 'z. B. per WhatsApp', da === 1 ? '' : 'hell', () => { K.klick(); teilen('Setz dich dazu! Wir spielen Hitzköpfe. Tipp auf den Link, dein Platz ist frei:', `${location.hostname === 'playsaal.com' ? HIER : location.origin + location.pathname}?tisch=${r.code}`); });
  if (r.wirt === r.ich) knopf('Los geht’s!', da === 1 ? 'nur gegen Computer' : 'Partie starten', da === 1 ? 'hell' : '', start); k.append(c);
}
function sitzplaetze() {
  const r = raum, w = innerWidth, h = innerHeight, m = Math.max(w / TISCH.b, h / TISCH.h), ox = (w - TISCH.b * m) / 2, oy = (h - TISCH.h * m) / 2, box = $('plaetze'); const eng = Math.min(1, (w / 2 - 14) / (TISCH.rx * m + 34)), rx = TISCH.rx * m * eng, unten = Math.min(oy + (TISCH.y + TISCH.ry) * m, $('warteKnoepfe').getBoundingClientRect().top - 30), oben = Math.min(oy + (TISCH.y - TISCH.ry) * m, unten - 70), ry = (unten - oben) / 2, my = (unten + oben) / 2, b = klemme(rx * { 4: 0.56, 6: 0.5, 8: 0.42, 10: 0.36 }[r.n], 46, Math.min(118, h * 0.15)); box.style.setProperty('--b', b + 'px');
  const E = [], L = [0]; for (let i = 0; i <= 180; i++) { const a = Math.PI / 2 + i / 90 * Math.PI; E.push([Math.cos(a) * rx, Math.sin(a) * ry]); if (i) L.push(L[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1])); }   // gleiche Abstände entlang der Tischkante
  const alt = new Map([...box.children].map((e) => [e.dataset.id, e])), neu = [];
  for (let i = 0; i < r.n; i++) {                                                    // ich vorn in der Mitte, die anderen der Reihe nach im Uhrzeigersinn
    const s = r.sitze[(r.ich + i) % Math.max(1, r.sitze.length)], frei = i >= r.sitze.length, id = frei ? 'frei' + i : s.figur, [ex, ey] = E[L.findIndex((l) => l >= i / r.n * L[180] - 0.01)]; let e = alt.get(id);
    if (!e) { e = document.createElement('div'); e.dataset.id = id; e.innerHTML = '<i></i><b></b>'; if (frei) e.lastChild.remove(); else { e.style.setProperty('--bild', `url(${adresse('figur-' + s.figur)})`); if (box.children.length) K.neu(); } }
    e.className = frei ? 'frei' : (i === 0 ? 'ich' : '') + (s.da ? '' : ' weg'); if (!frei) e.lastChild.textContent = i === 0 ? 'Du' : s.name; const y = my + ey; Object.assign(e.style, { left: ox + TISCH.x * m + ex + 'px', top: y + (frei ? 0 : b * 0.16) + 'px', zIndex: Math.round(y) }); neu.push(e);
  }
  box.replaceChildren(...neu);
}
function warteUhr() { if (raum?.art !== 'offen' || !raum.start) return; const t = Math.max(0, (raum.start - quelle.jetzt()) / 1000), s = Math.ceil(t), e = $('warteUhr').firstChild; if (e.textContent !== String(s)) e.textContent = s; $('warteUhr').style.setProperty('--q', klemme(t / 30, 0, 1)); }

// ---------------------------------------------------------------- Partie: Aufbau
function layout() {
  if (!raum?.spiel) { if (ort === 'warte' && raum) sitzplaetze(); return; } const w = innerWidth, h = innerHeight, quer = w > h, n = raum.n, wurzel = document.documentElement.style;
  wurzel.setProperty('--kmax', (quer && h > 600 ? { 4: 66, 6: 76, 8: 64, 10: 50 } : { 4: 60, 6: 54, 8: 46, 10: 44 })[n] * (!quer && h < 620 ? 0.84 : 1) + 'px'); wurzel.setProperty('--becher', Math.round(quer ? klemme(h * 0.2, 64, 130) : klemme(h * 0.128, 66, 104)) + 'px'); wurzel.setProperty('--rechts', Math.round(klemme(w * 0.27, 230, 330)) + 'px'); $('leiste').style.setProperty('--n', n);
  const l = $('leiste').getBoundingClientRect(), f = $('fuss').getBoundingClientRect(), oben = l.bottom + (n > 4 ? 12 : 5), links = 26 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0), feld = quer ? { x: links, y: 8, b: l.left - links - 8, h: h - 16 } : { x: 20, y: oben, b: w - 25, h: f.top - oben - 2 }; B.groesse(w, h, feld);
  raum.spiel.becher.forEach((b, c) => { if (W[c].w) { const t = B.teller(c); W[c].liegt(t.x, t.y, wuerfelGroesse(c), W[c].w); } }); $('wurfmenue').hidden = true;
}
const wuerfelGroesse = (c) => (raum.n === 4 ? B.g.p * 1.14 : klemme(B.teller(c).r * 0.98, 30, 78));
function leiste() {
  const r = raum; $('leiste').replaceChildren(...Array.from({ length: r.n }, (_, v) => {
    const p = (r.ich + v) % r.n, s = r.sitze[p], b = document.createElement('button'); b.type = 'button'; b.dataset.p = p; b.className = 'kopf'; b.style.setProperty('--f', FARBE[s.figur][0]); b.style.setProperty('--d', FARBE[s.figur][1]);
    b.innerHTML = `<span><img class="ko" alt="" src="${adresse('kopf-' + s.figur)}"><img class="npc" alt="" src="${adresse('roboter')}" hidden></span><b></b><u>${'<i></i>'.repeat(r.spiel.k)}</u>`; b.children[1].textContent = p === r.ich ? 'Du' : s.name; b.onclick = () => (p === r.ich ? null : wurfMenue(p, b)); return b;
  })); koepfe();
}
const kopf = (p) => $('leiste').querySelector(`[data-p="${p}"]`), kopfOrt = (p) => { const k = kopf(p)?.firstChild.getBoundingClientRect(); return k ? { x: k.left + k.width / 2, y: k.top + k.height / 2 } : { x: innerWidth / 2, y: 40 }; };
function koepfe() {
  const r = raum; if (!r?.spiel || !B.figuren.length) return; const dran = aktiv.filter(Boolean).map((a) => a.p);
  for (const b of $('leiste').children) {
    const p = +b.dataset.p, s = r.sitze[p], robo = s.npc || s.auto || !s.da; b.classList.toggle('dran', dran.includes(p)); b.classList.toggle('ich', p === r.ich); b.classList.toggle('weg', !s.npc && !s.da); b.classList.toggle('eng', r.n > 6); b.querySelector('.npc').hidden = !robo; const name = p === r.ich ? 'Du' : s.name; if (b.children[1].textContent !== name) b.children[1].textContent = name;
    const heim = B.figuren[p]?.filter((f) => f.q >= r.spiel.weg).length || 0; [...b.children[2].children].forEach((x, i) => x.classList.toggle('da', i < heim)); b.setAttribute('aria-label', `${name}${robo && p !== r.ich ? ', Computer' : ''}, ${heim} von ${r.spiel.k} im Haus${dran.includes(p) ? ', ist dran' : ''}`);
  }
  $('autoBox').hidden = !(r.sitze[r.ich]?.auto && r.phase === 'laeuft');
}
function beginne() {
  const r = raum; partie = r.partie; lauf++; offen = 0; kette = [Promise.resolve(), Promise.resolve()]; aktiv = []; wahlWeg(); becherAus(); racheWeg(); zuDialoge(); zeige('spiel'); status(''); const farben = r.sitze.map((s) => s.figur); lade(['tisch', 'holz', ...farben.map((f) => 'figur-' + f)]);
  leiste(); layout(); B.setze(r.n, r.spiel.k, r.ich, farben); layout(); W.forEach((x) => x.weg()); B.pos(r.spiel.pos); koepfe(); Ton.musikStart(); $('swTempo').hidden = quelle.art !== 'allein';
  if (quelle.nach) { quelle.nach = false; banner(`Du bist ${R.NAMEN[r.sitze[r.ich].figur]}!`, 'Ein Computer hat dir Platz gemacht.', 2600); } else banner('Los geht’s!', r.n > 6 ? 'Hier wandern zwei Würfel gleichzeitig' : 'Wer ist als Erster daheim?', 1900);
}
function stelleHer() {                                                               // Stand ohne Bewegungen übernehmen: nach dem Wiederkommen oder Neuladen
  lauf++; offen = 0; kette = [Promise.resolve(), Promise.resolve()]; B.sofort(); wahlWeg(); meinC = -1; becherAus(); const s = raum.spiel; B.pos(s.pos); aktiv = raum.phase === 'laeuft' ? s.becher.map((b) => ({ p: b.p })) : []; status(''); if (aktiv.length) zuschauen(`${raum.sitze[aktiv[0].p].name} ist dran`);
  s.becher.forEach((b, c) => { const t = B.teller(c); if (b.w && b.ph !== 'wurf') W[c].liegt(t.x, t.y, wuerfelGroesse(c), b.w); else W[c].weg(); if (b.p === raum.ich && raum.phase === 'laeuft') { if (b.ph === 'wurf') meinWurf(c, b.v); else if (b.ph === 'zug') meineWahl(c, b.w); } }); dranZeigen(); koepfe();
}

// ---------------------------------------------------------------- Partie: Nachrichten abspielen. Jeder Becher hat seine eigene Kette, beide laufen nebeneinander.
function empfang(m) {
  if (m.raum.phase === 'zu') return; raum = m.raum; const r = raum;
  if (r.phase === 'warten') { partie = -1; zeigeWarte(); return; }
  if (r.partie !== partie) { beginne(); if (m.frisch || !m.ev.length) stelleHer(); } else if (m.frisch) stelleHer();
  if (!document.hidden || SCHNELL) for (const e of m.ev) verteile(e); koepfe(); if (wahlC >= 0) pruefeWahl();
  if (r.phase === 'ende') { const l = lauf; Promise.all(kette).then(() => { if (l === lauf && raum?.phase === 'ende') zeigeEnde(); }); }
}
function verteile(e) {
  if (e.a === 'wirf') return wirf(e); if (e.a === 'auto' || e.a === 'wach') return; const s = raum.sitze[e.p];
  if (e.a === 'neu') { if (e.p !== raum.ich) { toast(`${s.name} ist jetzt ein echter Mensch!`); K.neu(); } return; }
  if (e.a === 'geht') { toast(`${s.name} macht der Computer weiter.`); return; }
  const l = lauf; offen++; const tun = async () => { if (l !== lauf) return; try { await spiele(e, l); } catch (x) { console.warn(x); } if (l !== lauf) return; offen--; if (!offen) abgleich(); };
  if (e.a === 'sieg') { const alle = Promise.all(kette).then(tun); kette = [alle, alle]; } else kette[e.c] = kette[e.c].then(tun);
}
function abgleich() { const pos = raum?.spiel?.pos; if (pos && B.figuren.some((l, p) => l.some((f, k) => f.q !== pos[p][k]))) B.pos(pos); koepfe(); }
const bisIch = () => Math.min(...aktiv.filter(Boolean).map((a) => (raum.ich - a.p + raum.n) % raum.n || raum.n));
const zuschauen = (t) => { if (aktiv.some((a) => a?.p === raum.ich)) return; const v = bisIch(); status(raum.n < 8 ? t : v === 1 ? 'Gleich bist du dran!' : `Noch ${v} vor dir`); };   // Bei zwei Bechern wechselt es zu schnell für Namen
const eile = () => (offen > 5 ? 0.4 : 1) * (RUHIG ? 0.8 : 1), dranZeigen = () => { B.dran = aktiv.filter(Boolean).map((a) => a.p); };

async function spiele(e, l) {
  const r = raum, s = r.sitze[e.p], ich = e.p === r.ich, Z = R.ZEIT, q = eile();
  if (e.a === 'dran') {
    aktiv[e.c] = { p: e.p }; dranZeigen(); koepfe(); W[e.c].blass(true); if (ich) meinWurf(e.c, e.v); else zuschauen(`${s.name} ist dran`);
  } else if (e.a === 'wurf') {
    const t = B.teller(e.c), g = wuerfelGroesse(e.c); let von = B.basis(e.p); if (ich) { K.schuettleAus(); kippe(); status(''); const b = $('becher').getBoundingClientRect(); von = { x: b.left + b.width / 2, y: b.top + b.height * 0.1 }; meinC = -1; }
    setTimeout(() => { if (l === lauf) K.wurf(ich ? 1 : 0.42); }, Z.wuerfel * 0.5 * q / tempo); await Promise.all([W[e.c].rolle(von.x, von.y, t.x, t.y, g, e.w, Z.wuerfel * q / tempo, RUHIG), B.warteBis(Z.wuerfel * q * 0.96)]); if (l !== lauf) return;
    if (ich) { becherAus(); if (e.w === 6) { K.sechs(); summt(25); } if (!e.opt.length) { K.nichts(); status(e.w === 6 ? 'Eine 6! Gleich noch einmal' : 'Kein Zug möglich', true); } else if (e.opt.length > 1) meineWahl(e.c, e.w); else status(e.w === 6 ? 'Eine 6!' : `Eine ${e.w}`, true); } else zuschauen(e.w === 6 ? `${s.name} würfelt eine 6!` : `${s.name} würfelt eine ${e.w}`);
  } else if (e.a === 'zug') {
    if (ich) wahlWeg(); if (r.n === 4) W[e.c].klein(); const opfer = e.raus, traf = opfer && opfer[0] === r.ich, nah = ich || traf;
    if (e.von < 0) { K.heraus(ich ? 1 : 0.4); await B.heraus(e.p, e.k, Z.raus * q); } else await B.laufe(e.p, e.k, e.von, e.nach, Z.schritt * q, (i) => K.schritt(i, ich)); if (l !== lauf) return;
    if (opfer) {
      const o = r.sitze[opfer[0]]; K.rauswurf(nah); B.wackle(nah ? 1 : 0.3); B.freut(e.p, e.k); if (!nah) ruft(B.ort(e.p, e.k, e.nach), s.figur, 'wirft', e.n); if (nah) summt(traf ? [60, 40, 120] : 40);
      if (traf) { banner('Rausgeflogen!', `${s.name}: „${spruch(s.figur, 'wirft', e.n)}“`, 1700, 'oben boese'); rache(e.p); } else if (ich) banner('Rausgeworfen!', `${o.name} muss von vorn anfangen`, 1500, 'oben');
      await B.fliege(opfer[0], opfer[1], Z.rauswurf * q, nah ? 3.5 : 2.1); if (l !== lauf) return; K.kessel(nah); ruft(B.ort(opfer[0], opfer[1], -1), o.figur, 'fliegt', e.n);
    }
    if (e.nach >= r.spiel.weg && e.von < r.spiel.weg) { K.heim(ich); B.funkeln(e.p, e.k); B.freut(e.p, e.k, 1500); const rest = B.figuren[e.p].filter((f) => f.q < r.spiel.weg).length; if (ich && rest) banner('Daheim!', rest === 1 ? 'Nur noch eine Figur' : `Noch ${rest} Figuren`, 1400); await B.warteBis(Z.heim * q); }
    koepfe();
  } else if (e.a === 'sieg') {
    wahlWeg(); becherAus(); racheWeg(); aktiv = []; dranZeigen(); koepfe(); status(ich ? 'Du hast gewonnen!' : `${s.name} hat gewonnen!`, ich); banner(ich ? 'Gewonnen!' : `${s.name} ist daheim!`, '', 2400); if (ich) K.sieg(); else K.aus(); konfetti(ich ? 90 : 40, FARBE[s.figur][0]); B.figuren[e.p].forEach((f, k) => { B.funkeln(e.p, k); B.freut(e.p, k, 9000); }); await B.warteBis(700);
  }
}
const spruch = (figur, art, n) => { const l = SPRUCH[figur][art]; return l[n % l.length]; };
function ruft(o, figur, art, n) { const b = B.bildschirm(o), e = document.createElement('div'), x = klemme(b.x, 84, innerWidth - 84); e.className = 'blase'; e.textContent = spruch(figur, art, n); e.style.left = x + 'px'; e.style.top = Math.max(96, b.y - B.g.p * 1.75) + 'px'; e.style.setProperty('--z', `${50 + klemme((b.x - x) / 1.5, -40, 40)}%`); $('flug').append(e); setTimeout(() => e.remove(), 1750 / tempo); }

// ---------------------------------------------------------------- Ich bin dran: Becher und Figurenwahl
function meinWurf(c, v) { meinC = c; if (raum.sitze[raum.ich].auto) return; const b = $('becher'); b.disabled = false; b.className = 'dran'; tickt = 0; const draussen = raum.spiel.pos[raum.ich].some((q) => q >= 0 && q < raum.spiel.weg); status(v >= 3 ? 'Du brauchst eine 6: drei Versuche' : v === 2 ? 'Noch zwei Versuche' : draussen ? 'Du bist dran!' : 'Letzter Versuch!', true); K.dran(); summt(18); einmal('becher', 'Halte den Becher gedrückt und lass ihn wieder los!', 'unten'); }
function becherAus() { const b = $('becher'); K.schuettleAus(); b.disabled = true; b.className = ''; haelt = 0; }
const kippe = () => { const b = $('becher'); b.className = 'kippt'; b.disabled = true; haelt = 0; };
function becherAn() { if (meinC < 0 || haelt || $('becher').disabled) return; Ton.wach(); Ton.musikStart(); $('banner').hidden = true; haelt = performance.now(); $('becher').className = 'schuettelt'; K.schuettleAn(); }
async function becherLos() { if (!haelt) return; const t = performance.now() - haelt, l = lauf; if (t < 280) await warte(280 - t); if (!haelt || l !== lauf || meinC < 0) return; K.schuettleAus(); kippe(); quelle.sende({ type: 'wurf' }); const c = meinC; await warte(2500); const b = raum?.spiel?.becher[c]; if (l === lauf && meinC === c && b?.ph === 'wurf' && b.p === raum.ich && !haelt) meinWurf(c, b.v); }   // nicht angekommen: Becher wieder freigeben
function meineWahl(c, w) {
  const z = R.zuege(raum.spiel, raum.ich, w); if (raum.spiel.becher[c]?.ph !== 'zug' || z.length < 2 || raum.sitze[raum.ich].auto) return; wahlC = c; B.wahl = z; tickt = 0; if (raum.n === 4) W[c].klein(); status(z.some((x) => x.raus) ? 'Wähle: Rot heißt rauswerfen!' : `Eine ${w}: Welche Figur?`, true); einmal('wahl', 'Tippe auf eine Figur. Der Kreis zeigt, wo sie landet.');
}
function wahlWeg() { wahlC = -1; if (B.wahl.length) for (const z of B.wahl) { const f = B.figuren[raum?.ich]?.[z.k]; if (f && !f.unterwegs) f.z = 0; } B.wahl = []; }
function pruefeWahl() { const b = raum.spiel.becher[wahlC]; if (!b || b.p !== raum.ich || b.ph !== 'zug' || raum.sitze[raum.ich].auto) return wahlWeg(); B.wahl = R.zuege(raum.spiel, raum.ich, b.w); }
function waehle(z) {
  if (!z || wahlC < 0) return; const c = wahlC, l = lauf, ab = raum.spiel.becher[c].ab; wahlWeg(); K.klick(); quelle.sende({ type: 'zug', k: z.k });
  setTimeout(() => { const b = raum?.spiel?.becher[c]; if (l === lauf && wahlC < 0 && b?.ph === 'zug' && b.p === raum.ich && b.ab === ab) meineWahl(c, b.w); }, 1800);   // nicht angenommen, etwa weil die Figur gerade rausflog: noch einmal wählen
}
function zeitRing() {                                                                // Restzeit: Ring am Kopf, bei mir leuchtet der Becher rot
  const r = raum; if (!r?.spiel || r.phase !== 'laeuft') return; const jetzt = quelle.jetzt();
  for (const b of r.spiel.becher) { const s = r.sitze[b.p], echt = !s.npc && !s.auto && s.da && (b.ph === 'wurf' || b.ph === 'zug'), q = echt ? klemme((b.bis - jetzt) / (b.bis - b.ab), 0, 1) : 1; kopf(b.p)?.style.setProperty('--q', q.toFixed(3)); if (b.p === r.ich && echt && (meinC >= 0 || wahlC >= 0)) { const rest = (b.bis - jetzt) / 1000; if (meinC >= 0 && !haelt) $('becher').classList.toggle('eilt', rest < 4.5); if (rest < 4.5 && Math.ceil(rest) !== tickt) { tickt = Math.ceil(rest); K.tick(); } } }
}

// ---------------------------------------------------------------- Ärgern: Tomaten, Torten, Blumen, Wecker
const DING = { tomate: 'Tomate', torte: 'Torte', blumen: 'Blumen', wecker: 'Wecker: Mach hin!' };
function wurfMenue(p, b) {
  const e = $('wurfmenue'); if (!e.hidden && e.dataset.p === String(p)) { e.hidden = true; return; } K.klick(); e.dataset.p = p; const t = document.createElement('p'); t.textContent = `Für ${raum.sitze[p].name}`;
  e.replaceChildren(t, ...R.WURFSACHEN.map((w) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', DING[w]); x.title = DING[w]; x.innerHTML = `<img alt="" src="${adresse(w)}">`; x.disabled = Date.now() < wirftAb || w === 'wecker' && !aktiv.some((a) => a?.p === p); x.onclick = () => { e.hidden = true; werfen(p, w); }; return x; }));
  e.hidden = false; const k = b.getBoundingClientRect(), br = e.offsetWidth / 2 + 6; e.style.left = klemme(k.left + k.width / 2, br, innerWidth - br) + 'px'; e.style.top = Math.min(k.bottom + 8, innerHeight - e.offsetHeight - 10) + 'px';
}
function werfen(p, was) { if (Date.now() < wirftAb) return; wirftAb = Date.now() + R.ZEIT.werfen / tempo; quelle.sende({ type: 'wirf', an: p, was }); racheWeg(); }
let racheUhr = 0; function rache(p) { racheAn = p; $('btnRache').hidden = Date.now() < wirftAb; clearTimeout(racheUhr); racheUhr = setTimeout(racheWeg, 7000); } function racheWeg() { racheAn = -1; $('btnRache').hidden = true; }
function wirf(e) {
  const mir = e.an === raum.ich, a = kopfOrt(e.von), nah = mir && Date.now() > klatschAb, b = nah ? { x: innerWidth * (0.3 + Math.random() * 0.4), y: innerHeight * (0.36 + Math.random() * 0.2) } : kopfOrt(e.an), im = new Image(); if (nah) klatschAb = Date.now() + 3500; im.src = adresse(e.was); im.className = 'ding'; im.alt = ''; $('flug').append(im); if (mir || e.von === raum.ich) K.zisch();
  const l = lauf, mitte = `translate(${(a.x + b.x) / 2}px,${Math.max(20, Math.min(a.y, b.y) + Math.abs(a.x - b.x) * 0.18 + (nah ? -30 : 60))}px)`, dreh = Math.random() < 0.5 ? 540 : -540;
  im.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(.5)` }, { transform: `${mitte} rotate(${dreh / 2}deg) scale(${nah ? 1.9 : 1.15})`, offset: 0.5 }, { transform: `translate(${b.x}px,${b.y}px) rotate(${dreh}deg) scale(${nah ? 3 : 0.8})` }], { duration: RUHIG ? 200 : 620, easing: 'linear', fill: 'forwards' }).finished.catch(() => { }).then(() => { im.remove(); if (l === lauf && ort === 'spiel') trifft(e, b, nah, mir); });
}
function trifft(e, b, nah, mir) {
  K[e.was](mir); const s = raum.sitze[e.von], k = kopf(e.an), i = 1 + Math.floor(Math.random() * 2) + (e.was === 'torte' ? 2 : 0), matsch = e.was === 'tomate' || e.was === 'torte';
  if (k) { k.classList.remove('bebt'); k.offsetWidth; k.classList.add('bebt'); if (matsch) { const f = new Image(); f.className = 'fleck'; f.alt = ''; f.src = adresse('klatscher-' + i); k.append(f); setTimeout(() => f.remove(), 2050); } }
  if (!mir) return; if (matsch) summt(70); toast({ tomate: `${s.name} wirft eine Tomate!`, torte: `${s.name} wirft eine Torte!`, blumen: `${s.name} schenkt dir Blumen.`, wecker: `${s.name}: Mach hin!` }[e.was], 2200); if (!nah) return; const f = new Image(); f.alt = '';
  if (matsch) { f.className = 'klatsch'; f.src = adresse('klatscher-' + i); f.style.left = b.x + 'px'; f.style.top = b.y + 'px'; B.wackle(0.8); } else { f.className = 'gross' + (e.was === 'wecker' ? ' klingelt' : ''); f.src = adresse(e.was); if (e.was === 'blumen') konfetti(26, '#ff6bb3', true); } $('flug').append(f); setTimeout(() => f.remove(), 2700); if (e.von !== raum.ich && matsch) rache(e.von);
}
function konfetti(n, farbe, sanft = false) {
  if (RUHIG) return; for (let i = 0; i < n; i++) { const e = document.createElement('i'), x = Math.random() * innerWidth, d = (Math.random() - 0.5) * 200; e.className = 'schnipsel'; e.style.background = [farbe, '#ffd21c', '#ffffff', '#ff9200'][i % 4]; if (sanft) e.style.borderRadius = '60% 40% 60% 40%'; $('flug').append(e); e.animate([{ transform: `translate(${x}px,-30px) rotate(0)` }, { transform: `translate(${x + d}px,${innerHeight + 30}px) rotate(${900 * (Math.random() - 0.5)}deg)` }], { duration: 1700 + Math.random() * 1900, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.3,.7,1)', fill: 'both' }).finished.catch(() => { }).then(() => e.remove()); }
}

// ---------------------------------------------------------------- Ende
function zeigeEnde() {
  const r = raum, rang = r.rang, mein = rang.indexOf(r.ich), sieger = r.sitze[rang[0]], sieg = mein === 0, d = $('ende'); if (gezaehlt !== r.partie + r.code) { gezaehlt = r.partie + r.code; save.spiele++; if (sieg) save.siege++; save.raus += r.spiel.raus[r.ich]; save.geflogen += r.spiel.geflogen[r.ich]; sichern(); }
  $('endeBild').style.backgroundImage = `url(${adresse('figur-' + sieger.figur)})`; $('endeTitel').textContent = sieg ? 'Du hast gewonnen!' : `${sieger.name} hat gewonnen!`; const a = r.spiel.raus[r.ich], b = r.spiel.geflogen[r.ich]; $('endeText').innerHTML = `${sieg ? 'Alle Figuren sind daheim.' : `Platz ${mein + 1} für dich.`}<br><span>${a}-mal rausgeworfen,</span> <span>${b}-mal rausgeflogen</span>`;
  $('rang').replaceChildren(...rang.map((p, i) => { const s = r.sitze[p], li = document.createElement('li'), h = r.spiel.pos[p].filter((q) => q >= r.spiel.weg).length; li.className = p === r.ich ? 'ich' : ''; li.innerHTML = `<span>${i + 1}.</span><img alt="" src="${adresse('kopf-' + s.figur)}"><span></span><small>${r.n > 4 ? `${h}/${r.spiel.k}` : `${h} von ${r.spiel.k} daheim`}</small>`; li.children[2].textContent = p === r.ich ? 'Du' : s.name; return li; })); $('rang').className = r.n > 4 ? 'spalten' : ''; $('rang').style.setProperty('--z', Math.ceil(r.n / 2));
  const [x, y] = r.art === 'offen' ? ['Neue Runde', 'Mit neuen Mitspielern'] : r.art === 'freunde' ? ['Revanche!', 'Am selben Tisch'] : ['Nochmal!', `Gegen ${r.n - 1} Computer`], n = $('btnNochmal'); n.children[0].textContent = x; n.children[1].textContent = y; n.disabled = false; abwarten(); if (!d.open) { zuDialoge(); oeffne('ende'); }
}
function abwarten() { const r = raum; if (r?.art !== 'freunde' || r.phase !== 'ende') return; const n = $('btnNochmal'), da = r.sitze.filter((s) => !s.npc && s.da), fertig = da.filter((s) => s.bereit).length; if (r.sitze[r.ich].bereit) { n.children[1].textContent = `${fertig} von ${da.length} sind dabei`; if (r.wirt === r.ich) n.children[0].textContent = 'Sofort starten'; else n.disabled = true; } }
function nochmal() {
  K.klick(); if (raum.art === 'allein') { $('ende').close(); quelle.nochmal(); return; } if (raum.art === 'offen') { const n = raum.n; menue(); save.n = n; modus = 'suche'; $('btnLos').disabled = false; auswahl('suche'); los(); return; }
  if (raum.sitze[raum.ich].bereit && raum.wirt === raum.ich) quelle.sende({ type: 'start' }); else quelle.sende({ type: 'bereit' });
}
function verlassen() { if (quelle?.verlasse) { quelle.verlasse(); quelle = null; } menue(); }

// ---------------------------------------------------------------- Bedienung
const tipp = (id, f) => $(id).addEventListener('click', () => { Ton.wach(); Ton.musikStart(); f(); });
tipp('btnSuche', () => { K.klick(); auswahl('suche'); }); tipp('btnFreunde', () => { K.klick(); auswahl('freunde'); }); tipp('btnAllein', () => { K.klick(); auswahl('allein'); }); tipp('btnWahlWeg', menue); tipp('btnWarteWeg', verlassen);
tipp('btnCode', () => { K.klick(); $('codeFeld').value = ''; oeffne('code'); $('codeFeld').focus(); }); tipp('btnCodeZu', () => $('code').close());
$('codeForm').addEventListener('submit', (e) => { e.preventDefault(); const c = $('codeFeld').value.replace(/\D/g, ''); if (!/^[1-9]\d{5}$/.test(c)) { toast('Der Code hat sechs Ziffern.'); return; } $('code').close(); save.name = R.saubererName($('name').value); auswahl('rein', c); });
tipp('btnHilfe', () => oeffne('hilfe')); tipp('btnHilfeP', () => { $('pause').close(); oeffne('hilfe'); }); tipp('btnHilfeZu', () => $('hilfe').close()); tipp('btnTon', () => { const an = !(save.klang || save.musik); save.klang = save.musik = an; sichern(); Ton.setKlang(an); Ton.setMusik(an); tonKnopf(); K.klick(); });
$('wahlForm').addEventListener('submit', (e) => { e.preventDefault(); $('name').blur(); los(); });
tipp('btnPause', () => { K.klick(); schalter(); $('pauseTitel').textContent = quelle?.art === 'allein' ? 'Pause' : 'Menü'; $('pauseText').textContent = quelle?.art === 'allein' ? '' : 'Die Partie läuft weiter. Gehst du, spielt der Computer für dich zu Ende.'; $('pauseText').hidden = !$('pauseText').textContent; oeffne('pause'); });
tipp('btnWeiter', () => $('pause').close()); tipp('btnRaus', verlassen); tipp('btnNochmal', nochmal); tipp('btnMenue', verlassen); tipp('btnRache', () => { if (racheAn >= 0) werfen(racheAn, Math.random() < 0.6 ? 'tomate' : 'torte'); }); tipp('autoBox', () => quelle.sende({ type: 'wach' }));
tipp('btnTeilen', () => { const r = raum, a = r.spiel.raus[r.ich], sieg = r.rang[0] === r.ich; teilen(`Ich hab bei Hitzköpfe ${sieg ? 'gewonnen und ' : ''}${a} ${a === 1 ? 'Figur' : 'Figuren'} rausgeworfen. Setz dich dazu:`, HIER); });
function schalter() { for (const [id, an] of [['swMusik', save.musik], ['swKlang', save.klang], ['swTempo', tempo > 1]]) $(id).setAttribute('aria-checked', String(an)); }
tipp('swMusik', () => { save.musik = !save.musik; Ton.setMusik(save.musik); sichern(); schalter(); }); tipp('swKlang', () => { save.klang = !save.klang; Ton.setKlang(save.klang); sichern(); schalter(); }); tipp('swTempo', () => { tempo = tempo > 1 ? 1 : 1.8; schalter(); });
const becher = $('becher'); becher.addEventListener('pointerdown', (e) => { e.preventDefault(); try { becher.setPointerCapture(e.pointerId); } catch { /* egal */ } becherAn(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) becher.addEventListener(t, becherLos); becher.addEventListener('contextmenu', (e) => e.preventDefault()); becher.addEventListener('click', (e) => { if (e.detail === 0) { becherAn(); becherLos(); } });
cv.addEventListener('pointerup', (e) => { $('wurfmenue').hidden = true; Ton.wach(); if (wahlC >= 0) waehle(B.treffer(e.clientX, e.clientY)); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#wurfmenue,.kopf')) $('wurfmenue').hidden = true; }, true);
addEventListener('keydown', (e) => { if (ort !== 'spiel' || document.querySelector('dialog[open]')) return; if (e.code === 'Space' && !e.target.closest('button:not(#becher)')) { e.preventDefault(); if (!e.repeat) becherAn(); } else if (/^[1-9]$/.test(e.key) && wahlC >= 0) waehle(B.wahl[+e.key - 1]); else if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); $('btnPause').click(); } });
addEventListener('keyup', (e) => { if (e.code === 'Space') becherLos(); });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
let groesseUhr = 0; addEventListener('resize', () => { clearTimeout(groesseUhr); groesseUhr = setTimeout(layout, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { K.schuettleAus(); Ton.schlafe(); quelle?.schlafe(); } else { if (quelle || ort !== 'menu') Ton.wach(); quelle?.wecke(); if (ort === 'menu') schauOffen(); } });
addEventListener('pagehide', () => sichern());

// ---------------------------------------------------------------- Bildtakt
let vor = 0, nr = 0;
function takt(t) {
  requestAnimationFrame(takt); const dt = Math.min(0.1, (t - vor) / 1000 || 0.016); vor = t; nr++; if (ort === 'warte') { if (nr % 6 === 0) warteUhr(); return; } if (ort !== 'spiel') return;
  const steht = $('pause').open || $('hilfe').open || !bereit, solo = quelle?.art === 'allein'; if (solo && !steht) quelle.takt(dt * 1000 * tempo); if (nr % 5 === 0) zeitRing(); if (solo && steht) return;
  B.spare = (B.spare || 0) + dt; if (!B.laeuft() && !B.wahl.length && B.spare < 0.03) return; B.zeichne(B.spare * tempo); B.spare = 0;   // Wenn sich nichts bewegt, reichen 30 Bilder je Sekunde
}
requestAnimationFrame(takt);

// ---------------------------------------------------------------- Start: Einladung, alter Platz oder Menü
(function start() {
  const code = P.get('tisch'); let alt = null; try { alt = JSON.parse(sessionStorage.getItem(MERK)); } catch { alt = null; }
  if (alt?.secret && Date.now() - alt.t < 90 * 60000 && (!code || code === alt.code)) { zeige('warte'); $('warteTitel').textContent = 'Zurück an den Tisch …'; $('warteText').textContent = ''; $('warteUhr').hidden = true; verbinde(alt); }
  else if (code && /^[1-9]\d{5}$/.test(code)) auswahl('rein', code); else menue();
})();
window.__hk = { get raum() { return raum; }, get quelle() { return quelle; }, get wahl() { return B.wahl; }, get offen() { return offen; }, get ort() { return ort; }, B, W, save, waehle, R, set tempo(v) { tempo = v; } };
