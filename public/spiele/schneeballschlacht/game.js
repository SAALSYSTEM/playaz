// Schneeballschlacht – Ablauf: Menü, Turnier, Duell, Finger-Gesten, Einführung mit Zeitlupe, Wertung, Speichern, Teilen.
// Das Duell Handy gegen Handy steckt in duell.js und wird erst geladen, wenn es gebraucht wird.
import * as E from './engine.js';
import { Szene } from './szene.js';
import { adresse, lade } from './bilder.js';
import * as Ton from './ton.js';

const $ = (id) => document.getElementById(id), { K } = Ton, { klemme } = E;
const KEY = 'schneeballschlacht.v1', Q = new URLSearchParams(location.search), HIER = 'https://playsaal.com/spiele/schneeballschlacht';
const SCHNELL = Q.has('schnell');                                  // nur für Tests: kein Ton, keine Karten und Pausen
if (SCHNELL) Ton.stummTest();

// ---------------------------------------------------------------- Spielstand
let save = E.ladeStand((() => { try { return localStorage.getItem(KEY); } catch { return null; } })());
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat oder voll */ } };
const kennt = (id) => save.gesehen.includes(id), merke = (id) => { if (!kennt(id)) { save.gesehen.push(id); sichern(); } };
const ZIEL = (() => { const n = parseInt(Q.get('n'), 10); return n > 0 && n < 1000 ? n : 0; })();                 // Herausforderung per Link: n Tiere im Dauerlauf
let hilfe = { nr: 0, n: 0 };                                       // Extra-Herzen nach Niederlagen im selben Duell

// ---------------------------------------------------------------- Zustand
const cv = $('cv'), S = Szene(cv);
S.ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
let D = null, modus = 'schau', nr = 1, ansicht = 'menu', pausiert = false, rest = 0, lupe = 1, lupeBis = 0, lauf = {}, fern = null;
const warte = (s) => new Promise((r) => setTimeout(r, SCHNELL ? 0 : s * 1000));

const SEITEN = ['menu', 'kampf', 'turnier', 'freund'];
function zeige(a) { ansicht = a; for (const s of SEITEN) $(s).hidden = s !== a; $('btnPause').hidden = a !== 'kampf'; S.modus(a !== 'kampf'); }
let toastT = 0; function toast(t, ms = 2600) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms); }
let bannerT = 0; function banner(t, u = '', ms = 1500) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.textContent = t; if (u) { const s = document.createElement('small'); s.textContent = u; b.append(s); } b.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(() => { b.hidden = true; }, SCHNELL ? 30 : ms); }
const zuDialoge = () => { for (const d of ['neu', 'pause', 'ende']) if ($(d).open) $(d).close(); };
for (const im of document.querySelectorAll('img[data-bild]')) im.src = adresse(im.dataset.bild);
const zeitlupe = (faktor, s) => { lupe = faktor; lupeBis = performance.now() + s * 1000; };

// ---------------------------------------------------------------- Menü: hinter der Mauer ist immer was los
const name = (a) => E.TIERE[a].name, gegnerText = (d) => d.g.map((g) => name(g[0])).join(' und ');
function schau() {
  const frei = E.freigeschaltet(save), dran = E.DUELLE[frei - 1].g[0][0], wahl = ['hase', 'fuchs', 'baer', 'pinguin', 'eule', 'hoernchen'].filter((a) => a !== dran);
  D = E.neuesDuell({ g: [], ort: E.DUELLE[frei - 1].ort, seed: Date.now() }); D.schau = true; D.phase = 'kampf'; D.ich.max = D.ich.herzen = 99;
  [[wahl[0], -1.25], [dran, 0], [wahl[1 + Math.floor(Math.random() * 3)], 1.25]].forEach(([a, x]) => D.drueben.leute.push(E.gegner(a, 1, 99, x))); S.ort(D.ort); lade(D.drueben.leute.map((g) => 'tier-' + g.art));
}
function menue() {
  fern?.zu(); fern = null; lauf = {}; zuDialoge(); lehreAus(); fingerWeg(); modus = 'schau'; pausiert = false; lupe = 1; S.leeren(); $('banner').hidden = true; schau(); zeige('menu');
  const frei = E.freigeschaltet(save), n = Object.keys(save.sterne).length;
  $('btnStart').querySelector('b').textContent = n ? 'Weiterspielen' : 'Los geht’s!'; $('startUnter').textContent = `Duell ${frei} gegen ${gegnerText(E.DUELLE[frei - 1])}`;
  $('turnierInfo').textContent = `${E.sterneSumme(save)} von 54 Sternen`; $('dauerInfo').textContent = save.rekord ? `Rekord: ${save.rekord} ${save.rekord === 1 ? 'Tier' : 'Tiere'}` : 'Wie viele schaffst du?';
  const f = $('ziel'); f.hidden = !ZIEL; if (ZIEL) { f.innerHTML = `Schaffst du mehr als ${ZIEL} ${ZIEL === 1 ? 'Tier' : 'Tiere'} hintereinander?<button type="button">Annehmen</button>`; f.querySelector('button').addEventListener('click', () => starte('dauer')); }
  if (klickDa && !document.hidden) Ton.musikStart();                 // auch nach einem Duell läuft das Lied im Menü weiter
}
function turnier() {
  zeige('turnier'); $('turnierSterne').textContent = `${E.sterneSumme(save)} von 54 ★`; const frei = E.freigeschaltet(save), box = $('pokale'); box.innerHTML = '';
  E.ORTE.forEach((o, i) => {
    const h = document.createElement('h3'), r = document.createElement('div'); let summe = 0; r.className = 'reihe';
    for (const d of E.DUELLE.slice(i * 6, i * 6 + 6)) {
      const b = document.createElement('button'), v = save.sterne[d.nr] || 0; summe += v; b.type = 'button'; b.disabled = d.nr > frei; if (d.nr === frei && !v) b.className = 'dran';
      b.innerHTML = `<b class="nr">${d.nr}</b><span class="bilder">${d.g.map((g) => `<img alt="" src="${adresse('jubel-' + g[0])}">`).join('')}</span><span class="st">${'★'.repeat(v)}<i>${'★'.repeat(3 - v)}</i></span><small>${gegnerText(d)}</small>`;
      b.setAttribute('aria-label', `Duell ${d.nr} gegen ${gegnerText(d)}${v ? `, ${v} von 3 Sternen` : b.disabled ? ', noch zu' : ', als Nächstes dran'}`); b.addEventListener('click', () => starte('turnier', d.nr)); r.append(b);
    }
    h.innerHTML = `<span>${o.name}</span><span>${summe}/18 ★</span>`; box.append(h, r);
  });
}

// ---------------------------------------------------------------- Karten: jedes Tier stellt sich einmal vor
const NEUES = {
  hoernchen: ['jubel-hoernchen', 'Flitz, das Eichhörnchen', 'Flitz wirft gleich mehrere Bälle nacheinander. Danach hat er keinen mehr: deine Chance!'],
  pinguin: ['jubel-pinguin', 'Pino, der Pinguin', 'Pino rutscht beim Werfen an der Mauer entlang. Hockt er dahinter, wisch weit nach oben: Der hohe Bogen trifft ihn trotzdem.'],
  fuchs: ['jubel-fuchs', 'Fiete, der Fuchs', 'Fiete trickst! Er hält einen Hut am Stock hoch oder tut nur so, als würde er werfen.'],
  eule: ['jubel-eule', 'Olli, die Eule', 'Olli wirft im hohen Bogen über deine Mauer. Roter Kreis? Halten und zur Seite ziehen!'],
  baer: ['jubel-baer', 'Brummi, der Eisbär', 'Brummi hebt Riesenbälle! Triff ihn, solange er hebt, dann plumpst der Ball auf ihn selbst.'],
  dach: ['dachschnee', 'Schnee auf dem Dach', 'Wirf im hohen Bogen aufs Dach. Steht jemand darunter, kommt die Lawine!'],
  mann: ['mann-kopf', 'Der steht im Weg!', 'Der Schneemann fängt gerade Bälle ab. Wisch einen Bogen, dann fliegt dein Ball um ihn herum!'],
  zwei: ['jubel-hase', 'Zwei auf einmal!', 'Jetzt halten sie zusammen. Pass auf, wer gerade ausholt!'],
  dauer: ['riesenball', 'Endlos', 'Ein Tier nach dem anderen, und deine Herzen bleiben, wie sie sind. Kakao hilft!']
};
function karte(id) {
  return new Promise((fertig) => {
    if (!NEUES[id] || kennt(id) || (SCHNELL && !Q.has('karten'))) { fertig(); return; }
    const [b, titel, text] = NEUES[id]; $('neuBild').src = adresse(b); $('neuTitel').textContent = titel; $('neuText').textContent = text; pausiert = true; fingerWeg(); $('neu').showModal();
    $('neu').addEventListener('close', () => { merke(id); pausiert = false; fertig(); }, { once: true });
  });
}

// ---------------------------------------------------------------- Duell starten
async function starte(m, n = 1) {
  Ton.wach(); fern?.zu(); fern = null; fingerWeg(); zuDialoge(); lehreAus(); const dies = lauf = {}; modus = m; nr = n; lupe = 1; rest = 0; S.leeren(); $('stand').hidden = true;
  const d = E.DUELLE[n - 1], seed = (Date.now() ^ n * 7919) >>> 0; if (hilfe.nr !== n || m !== 'turnier') hilfe = { nr: n, n: 0 };
  D = m === 'dauer' ? E.neuerDauerlauf(seed) : E.neuesDuell({ ...E.mitHilfe(d, hilfe.n), seed });
  pausiert = true; S.ort(D.ort); zeige('kampf'); tafeln(); const arten = [...new Set(m === 'dauer' ? E.FIGUREN : d.g.map((g) => g[0]))];
  await lade([D.ort, 'mauer', 'schanze', 'ball', 'hand-formt', 'hand-ball', 'hand-leer', ...arten.slice(0, 2).map((a) => 'tier-' + a)]); if (lauf !== dies) return;
  lade(['klatscher-1', 'klatscher-2', 'klatscher-3', 'klatscher-4', 'riesenball', 'eisball', 'koeder', 'schlitten', 'dachschnee', 'kakao', 'schaufel', 'hund', 'hand-riese', 'mann-rumpf', 'mann-kopf', ...arten.flatMap((a) => ['tier-' + a, 'jubel-' + a])]); pausiert = false; Ton.musikStart();
  if (m === 'dauer') await karte('dauer'); else { if (d.g.length > 1) await karte('zwei'); else await karte(d.g[0][0]); if (lauf !== dies) return; if (d.dach) await karte('dach'); if (lauf !== dies) return; if (d.mann !== undefined) await karte('mann'); }
  if (lauf !== dies) return; const o = E.ORTE[Math.floor((n - 1) / 6)];
  if (m === 'dauer') banner('Auf geht’s!', ZIEL ? `Schaffst du mehr als ${ZIEL}?` : save.rekord ? `Dein Rekord: ${save.rekord}` : 'Wie viele Tiere schaffst du?'); else banner(`Duell ${n}`, `${o.name}: ${gegnerText(d)}${hilfe.n ? ` · +${hilfe.n} ${hilfe.n === 1 ? 'Herz' : 'Herzen'}` : ''}`);
}

// ---------------------------------------------------------------- Anzeigen
const herzen = (n, max, neu = -1) => Array.from({ length: max }, (_, i) => `<svg class="herz${i < n ? '' : ' leer'}${i === neu ? ' neu' : ''}" aria-hidden="true"><use href="#herz"/></svg>`).join('');
function tafeln(neu = -1) {
  if (!D || D.schau) return; const i = D.ich; $('meine').innerHTML = herzen(i.herzen, Math.max(i.max, i.herzen), neu); $('meine').setAttribute('aria-label', `Du hast ${i.herzen} Herzen`);
  const eng = D.drueben.leute.length > 1 && S.w < 400, spalten = (g) => g.max > 6 || eng && g.max > 3 ? Math.ceil(g.max / 2) : g.max;          // auf kleinen Handys zwei Reihen Herzen
  $('ihre').innerHTML = D.drueben.leute.map((g) => `<div class="gegner${E.lebt(g) ? '' : ' weg'}" data-id="${g.id}" role="img" aria-label="${name(g.art)}: ${g.herzen} Herzen"><b>${name(g.art)}</b><span style="--n:${spalten(g)}">${herzen(g.herzen, g.max)}</span></div>`).join('');
  if (modus === 'dauer') { $('stand').hidden = false; $('stand').textContent = `${D.geschafft} geschafft`; }
}
const stoss = (e) => { if (!e) return; e.classList.remove('stoss'); void e.offsetWidth; e.classList.add('stoss'); };

// ---------------------------------------------------------------- Was im Duell passiert, wird sicht- und hörbar
const eines = (l) => l[Math.floor(Math.random() * l.length)], ZACK = ['Zack!', 'Klatsch!', 'Treffer!', 'Platsch!', 'Erwischt!'], AUTSCH = ['Autsch!', 'Brrr!', 'Uff!', 'Kalt!'];
function ereignisse() {
  if (!D.ev.length) return; const ev = D.ev; D.ev = []; const still = D.schau;
  for (const e of ev) {
    if (fern) fern.ereignis(e);
    if (e.e === 'wurf') { if (e.von === 'ich') { S.wurf(); K.wurf(e.art); } else if (!still) K.anflug(e.art); }
    else if (e.e === 'treffer') getroffen(e, still);
    else if (e.e === 'mauer') { const q = e.seite === 'drueben' ? S.stelle(e.x, 0.85, 1) : { x: S.stelle(e.x, 0, 0).x, y: S.mauerOben || S.h * 0.6 }, k = e.seite === 'drueben' ? 1 : 2; S.brocken(q.x, q.y, k, 9); S.puff(q.x, q.y, k, 6); if (!still) { K.mauer(e.seite === 'hier'); if (e.seite === 'hier') S.wackel(5); } }
    else if (e.e === 'daneben') { if (e.seite === 'drueben') { const q = S.stelle(e.x, 0.7, 1); S.puff(q.x, q.y, 0.8, 5); } if (!still) K.daneben(); }
    else if (e.e === 'geformt') { D.ich.neuT = 1; K.geformt(e.n); } else if (e.e === 'flick') { if (e.seite === 'hier') { K.flick(); const q = S.stelle(E.mitte(e.c), 0, 0); S.puff(q.x, S.mauerOben, 1.4, 6); } else { const q = S.stelle(E.mitte(e.c), 0.9, 1); S.puff(q.x, q.y, 0.8, 6); } }
    else if (e.e === 'leer') { K.leer(); if (!tipp) sage('Halten: neue Schneebälle!', 1600); }
    else if (e.e === 'holt') { if (!still) K.holt(e.p.art); } else if (e.e === 'riese') { K.riese(); S.wort('Riesenball!', S.vonDrueben(e.p.x).x, S.P.yF - 2.3 * S.P.fu, { farbe: '#ffb03a', d: 1.3 }); }
    else if (e.e === 'rums') { K.rums(); S.wackel(16); const q = S.vonDrueben(e.p.x); S.brocken(q.x, q.y, 1.7, 22); S.puff(q.x, q.y, 1.8, 14); S.wort('RUMS!', q.x, q.y - 50, { gr: 46, farbe: '#ffd21c', d: 1.4 }); }
    else if (e.e === 'schild') { K.schild(); const q = e.seite === 'drueben' ? S.vonDrueben(e.x) : { x: S.w / 2, y: S.h * 0.5 }; S.puff(q.x, q.y, e.seite === 'drueben' ? 1 : 2, 10); S.wort('Abgewehrt!', q.x, q.y - 30); tafeln(); }
    else if (e.e === 'koederDa') { if (!still) K.taucht(); } else if (e.e === 'koeder') { K.koeder(); const q = S.vonDrueben(e.x); S.brocken(q.x, q.y, 1, 8); S.wort('Nur ein Hut!', q.x, q.y - 46, { farbe: '#ffd21c', d: 1.3 }); merke('koeder'); }
    else if (e.e === 'dach') { K.dach(); S.wackel(e.traf ? 14 : 8); const q = S.stelle(e.x, 1.2, 1); for (let n = 0; n < 3; n++) setTimeout(() => S.brocken(q.x, q.y + n * 22, 1.5, 12), n * 90); S.puff(q.x, q.y + 30, 2, 16); if (e.seite === 'drueben') S.wort(e.traf ? 'Lawine!' : 'Knapp vorbei!', q.x, q.y - 64, { gr: 38, farbe: '#ffd21c', d: 1.4 }); merke('lawine'); }
    else if (e.e === 'mann') { const q = S.stelle(e.x, 1.1, 0.5); D.mann.stoss = 1; S.brocken(q.x, q.y, 1.5, e.stark > 0 ? 9 : 26); S.puff(q.x, q.y, 1.5, e.stark > 0 ? 6 : 16); K.mauer(false); if (e.stark <= 0) { K.schild(); K.dach(); S.wort('Kopf ab!', q.x, q.y - 60, { gr: 36, farbe: '#ffd21c', d: 1.3 }); } else if (e.von === 'ich' && Math.random() < 0.5) S.wort('Plonk!', q.x, q.y - 70, { gr: 26 }); }
    else if (e.e === 'dingDa') K.dingDa(); else if (e.e === 'dingTreffer') { if (e.von === 'ich') { const d = D.ding || {}; S.funken(d.sx || S.w / 2, d.sy || S.h / 2, 16); } } else if (e.e === 'ding') fund(e);
    else if (e.e === 'hund') { K.hund(); S.wort(e.von === 'ich' ? '+3 Bälle' : 'Bälle weg!', S.w / 2, S.h * 0.64, { farbe: '#ffd21c' }); }
    else if (e.e === 'aufgetaut') { K.tau(); S.scheibeFrei(); } else if (e.e === 'brummt') { K.brummt(); S.wackel(4); } else if (e.e === 'taucht') { if (!still) K.taucht(); } else if (e.e === 'weicht') { if (Math.random() < 0.3) S.wort('Hihi!', e.p.kopfX || S.w / 2, (e.p.obenY || S.h * 0.3) - 12, { gr: 24 }); }
    else if (e.e === 'sturm') { K.sturm(); banner('Schneesturm!', 'Die Mauern bröckeln', 1700); } else if (e.e === 'los') { K.zaehl(true); }
    else if (e.e === 'besiegt') { if (!still && e.seite === 'drueben') { S.konfetti(26); } } else if (e.e === 'naechster') { tafeln(); K.sieg(1); banner(`${e.n} geschafft!`, `Jetzt kommt ${name(D.drueben.leute[0].art)}`, 1500); lade(['tier-' + D.drueben.leute[0].art]); }
    else if (e.e === 'ende') schluss(e.sieg);
  }
}
function getroffen(e, still) {
  if (e.seite === 'drueben') {
    const q = { x: e.p.kopfX || S.vonDrueben(e.x).x, y: e.p.kopfY || S.P.kopf }; S.brocken(q.x, q.y, 1.1, 13); S.puff(q.x, q.y, 1.2, 9); S.funken(q.x, q.y, 6, '#fff'); K.klatsch(e.serie); K.uff(e.p.art); if (e.art === 'eis') K.eis();
    if (e.serie >= 3) S.wort(`${e.serie}er-Serie!`, q.x, q.y - 62, { gr: 38, farbe: '#ffd21c', d: 1.2 }); else if (e.schaden < 2 || e.art === 'riesen') S.wort(eines(ZACK), q.x, q.y - 58, { gr: 34 });
    if (!still) { tafeln(); stoss($('ihre').querySelector(`[data-id="${e.p.id}"]`)); if (D.zahl.treffer) merke('wurf'); }
    return;
  }
  const x = S.w / 2 + klemme((e.x - D.ich.x) * S.P.nu, -S.w * 0.3, S.w * 0.3); if (still) { S.klatsch(Math.random() < 0.5 ? S.w * 0.2 : S.w * 0.8, S.h * (0.25 + Math.random() * 0.2), 0.6); return; }
  K.autsch(); if (e.art === 'eis' && D.ich.gefroren > 0) { S.vereise(); K.eis(); } else S.klatsch(x, S.h * (e.art === 'hoch' ? 0.34 : 0.42), e.schaden > 1 ? 1.35 : 1);
  if (e.schaden > 1) { K.rums(); S.wackel(24); } S.blitz(0.35); S.wort(eines(AUTSCH), S.w / 2, S.h * 0.27, { gr: 42, farbe: '#ff8c8c', d: 1.2 }); tafeln(); stoss($('meine')); try { navigator.vibrate?.(e.schaden > 1 ? [60, 40, 90] : 70); } catch { /* egal */ }
  const g = D.drueben.leute.find((p) => p.lacht > 0 || E.lebt(p)); if (g && E.lebt(D.ich)) { setTimeout(() => K.haha(g.art), 260); S.wort('Hahaha!', g.kopfX || S.w / 2, (g.obenY || S.h * 0.25) - 10, { gr: 26, d: 1.5 }); }
}
const FUND = { kakao: '+1 Herz', schaufel: 'Mauer wie neu!', riesen: 'Riesenball!', eis: 'Eisball!', schlitten: 'Schlitten-Schild!', hund: 'Schneehund!' };
function fund(e) { if (e.wer === 'ich') { K.ding(); S.wort(FUND[e.typ], S.w / 2, S.h * 0.64, { gr: 38, farbe: '#ffd21c', d: 1.4 }); if (e.typ === 'kakao') tafeln(D.ich.herzen - 1); merke('ding'); } else { K.leer(); S.wort(`${name(e.p.art)}: ${FUND[e.typ]}`, S.w / 2, S.h * 0.64, { gr: 27, d: 1.4 }); tafeln(); } }

// ---------------------------------------------------------------- Einführung: jede Regel wird in dem Moment gezeigt, in dem sie gebraucht wird
let tipp = null;
function sage(text, ms = 0) { const e = $('tipp'); if (!text) { e.hidden = true; return; } if (e.textContent !== text || e.hidden) { e.hidden = true; void e.offsetWidth; e.textContent = text; e.hidden = false; } clearTimeout(sage.t); if (ms) sage.t = setTimeout(() => { if (!tipp) e.hidden = true; }, ms); }
function lehreAus() { tipp = null; clearTimeout(sage.t); $('tipp').hidden = true; S.hinweis(null); }
const inGefahr = () => D.baelle.some((b) => b.von !== 'ich') || D.drueben.leute.some((g) => g.pose === 'holt' || g.riese > 0);
const LEHREN = {
  // wann: ab hier zeigen; fertig: verstanden; text und art der Zeigehilfe; lupe: Zeitlupe, bis es klappt
  wurf: { wann: () => nr === 1 && modus === 'turnier' && D.drueben.leute[0].h > 0.9, fertig: () => D.zahl.treffer > 0, text: () => D.zahl.wuerfe > 1 && !D.baelle.length ? 'Noch mal! Wisch genau zu Hoppel' : 'Wisch zu Hoppel!', art: 'wisch', x: () => D.drueben.leute[0].kopfX },
  ducken: { wann: () => D.zahl.treffer > 0 && D.drueben.leute.some((g) => g.pose === 'holt' && g.holt > 0.04), fertig: () => tipp.war && !inGefahr(), text: () => { if (D.ich.unten) tipp.war = true; return D.ich.unten ? 'Gut! Unten bleiben …' : 'Finger draufhalten: ducken!'; }, art: () => D.ich.unten ? '' : 'halt', lupe: () => D.ich.unten ? 1 : 0.07, danach: 'Loslassen und zurückwerfen!' },
  wischen: { wann: () => S.bedeckt > 0.1 && S.scheibenArt() === 'schnee', fertig: () => S.bedeckt < 0.05, text: () => 'Wisch den Schnee weg!', art: 'reib', lupe: () => 0.3 },
  formen: { wann: () => !D.ich.vorrat && !D.ich.naechster && !D.baelle.length, fertig: () => D.ich.vorrat >= 3, text: () => 'Halten: neue Schneebälle formen', art: () => D.ich.unten ? '' : 'halt', lupe: () => D.ich.unten ? 1 : 0.5 },
  rutschen: { wann: () => D.baelle.some((b) => b.von !== 'ich' && b.art === 'hoch' && b.t > 0.4 && Math.abs(b.x1 - D.ich.x) < 0.6), fertig: () => !D.baelle.some((b) => b.von !== 'ich' && b.art === 'hoch'), text: () => 'Hoher Ball! Halten und zur Seite ziehen', art: () => tippFlucht() ? 'rutsch' : '', lupe: () => tippFlucht() ? 0.22 : 1 },
  eis: { wann: () => D.ich.gefroren > 0, fertig: () => !D.ich.gefroren, text: () => 'Eingefroren! Reib dich frei!', art: 'reib', lupe: () => 0.6 },
  hoch: { wann: () => (modus === 'turnier' ? nr >= 3 : false) && D.t > 6 && !D.baelle.length && D.ich.vorrat > 0 && D.drueben.leute.some((g) => E.lebt(g) && g.h < 0.2) && !inGefahr(), fertig: () => D.baelle.some((b) => b.von === 'ich' && b.art === 'hoch'), text: () => 'Bis in den Himmel wischen: hoher Bogen!', art: 'hoch', x: () => S.vonDrueben(D.drueben.leute.find(E.lebt)?.x || 0).x, hoechstens: 7 },
  kurve: { wann: () => D.mann && D.mann.da && D.t > 4 && !D.baelle.length && D.ich.vorrat > 0 && !inGefahr(), fertig: () => D.baelle.some((b) => b.von === 'ich' && Math.abs(b.drall) > 0.25), text: () => 'Wisch im Bogen um den Schneemann!', art: 'kurve', hoechstens: 7 },
  ding: { wann: () => D.ding && D.ding.t > 0.5, fertig: () => !D.ding, text: () => 'Triff die goldene Blase!', art: 'wisch', x: () => D.ding?.sx, hoechstens: 7 },
  riese: { wann: () => D.drueben.leute.some((g) => g.riese > 0.12), fertig: () => !D.drueben.leute.some((g) => g.riese > 0), text: () => 'Schnell, triff ihn jetzt!', art: 'wisch', x: () => D.drueben.leute.find((g) => g.riese > 0)?.kopfX, lupe: () => 0.35 }
};
const tippFlucht = () => { const b = D.baelle.find((q) => q.von !== 'ich' && q.art === 'hoch' && Math.abs(q.x1 - D.ich.x) < 0.7); return b ? E.flucht(D, b) : 0; };          // -1 oder 1: dorthin rutschen
function lehre(dt) {
  if (D.schau || D.phase !== 'kampf' || SCHNELL && !Q.has('karten')) return;
  if (tipp?.id === 'formen' && !kennt('ducken') && LEHREN.ducken.wann()) tipp = null;                       // Gefahr geht vor
  if (!tipp) { for (const id in LEHREN) if (!kennt(id) && (LEHREN[id].spaeter || 0) < D.t && LEHREN[id].wann()) { tipp = { id, ...LEHREN[id], t: 0 }; break; } if (!tipp) return; }
  tipp.t += dt; const { id } = tipp, ende = tipp.fertig();
  if (ende || tipp.hoechstens && tipp.t > tipp.hoechstens) { const s = tipp.danach; if (ende) merke(id); else LEHREN[id].spaeter = D.t + 12; tipp = null; lupe = 1; S.hinweis(null); sage(''); if (s) sage(s, 1500); return; }
  sage(tipp.text()); const art = typeof tipp.art === 'function' ? tipp.art() : tipp.art; S.hinweis(art ? { art, x: tipp.x?.(), s: tippFlucht() || 1 } : null); if (tipp.lupe && !fern) { lupe = tipp.lupe(); lupeBis = performance.now() + 200; }
}

// ---------------------------------------------------------------- Ende
async function schluss(sieg) {
  const dies = lauf; lehreAus(); fingerWeg(); Ton.musikStopp(); const letzter = D.drueben.leute.at(-1); if (sieg) { S.zx = letzter.kopfX || S.w / 2; S.zy = letzter.kopfY || S.h * 0.3; zeitlupe(0.16, 0.75); zoomZiel = 1; banner(modus === 'dauer' ? 'Geschafft!' : 'Eingeschneit!', '', 1700); } else zeitlupe(0.3, 0.6);
  await warte(sieg ? 1.9 : 1.5); if (lauf !== dies) return; zoomZiel = 0; if (modus === 'dauer') { endeDauer(); return; }
  const vorher = E.figurenFrei(save), d = E.DUELLE[nr - 1], erg = E.verbuche(save, nr, D), frisch = E.figurenFrei(save).find((a) => !vorher.includes(a)), art = d.g[0][0], pokal = sieg && nr % 6 === 0;
  if (sieg) hilfe = { nr: 0, n: 0 }; else hilfe = { nr, n: Math.min(4, hilfe.n + 1) }; sichern();
  $('endeBild').src = pokal ? 'schneemann-werkstatt/img/pokal_gold.webp' : adresse('jubel-' + art); $('endeTitel').textContent = pokal ? `${E.ORTE[nr / 6 - 1].name} gewonnen!` : sieg ? eines(['Gewonnen!', 'Volltreffer!', 'Super geworfen!']) : 'Du bist eingeschneit!';
  sterne(erg.sterne, sieg); const k = D.zahl.kassiert;
  $('endeText').textContent = sieg ? (nr === 18 && erg.neu ? 'Du hast alle Tiere geschlagen. Du bist Schneeball-Meister!' : erg.sterne === 3 ? (k ? 'Nur ein Herz verloren. Stark!' : 'Kein einziger Treffer auf dich. Wahnsinn!') : `${k} Herzen verloren. Für mehr Sterne: öfter ducken!`) : `${gegnerText(d)} ${d.g.length > 1 ? 'haben' : 'hat'} gewonnen. Beim nächsten Mal bekommst du ${hilfe.n === 1 ? 'ein Extra-Herz' : hilfe.n + ' Extra-Herzen'}!`;
  $('tuer').hidden = !frisch; if (frisch) { $('tuerBild').src = adresse('jubel-' + frisch); $('tuerText').textContent = `Neue Figur für Duelle gegen Freunde: ${name(frisch)}!`; }
  knoepfe(sieg && nr < 18, sieg); $('ende').showModal(); $('ende').scrollTop = 0; if (sieg) { K.sieg(erg.sterne); for (let i = 0; i < erg.sterne; i++) setTimeout(() => K.stern(i), 300 + i * 280); S.konfetti(pokal ? 140 : 60); } else K.aus();
}
function sterne(n, an) { const e = $('endeSterne'); e.hidden = !an; e.setAttribute('aria-label', `${n} von 3 Sternen`); [...e.children].forEach((s, i) => { s.className = i < n ? 'an' : ''; s.style.setProperty('--i', i); }); }
function knoepfe(weiter, sieg) { $('btnNaechstes').hidden = !weiter; $('btnNochmal').className = weiter ? 'zweit' : 'los'; $('btnNochmal').innerHTML = weiter ? 'Nochmal' : `<b>${sieg ? 'Nochmal' : 'Revanche!'}</b>`; let konto = false; try { const P = window.PlaySaal; konto = !!(P && P.hostOk && !P.user() && save.spiele >= 4 && save.spiele % 4 === 0); } catch { konto = false; } $('kontoBox').hidden = !konto; }
function endeDauer() {
  const n = D.geschafft, rekord = n > save.rekord; save.spiele++; save.treffer += D.zahl.treffer; if (rekord) save.rekord = n; sichern();
  $('endeBild').src = adresse('jubel-' + D.drueben.leute[0].art); $('endeTitel').textContent = `${n} ${n === 1 ? 'Tier' : 'Tiere'} geschafft!`; sterne(0, false); $('tuer').hidden = true;
  $('endeText').textContent = ZIEL ? (n > ZIEL ? `Mehr als ${ZIEL}: Herausforderung gewonnen!` : `Noch ${ZIEL - n + 1} mehr, dann gewinnst du die Herausforderung.`) : rekord && n ? 'Neuer Rekord!' : `Dein Rekord: ${save.rekord}`; knoepfe(false, true); $('ende').showModal(); if (rekord && n) { K.sieg(3); S.konfetti(80); } else K.aus();
}
async function teilen(text, url) {
  try { if (navigator.share) { await navigator.share({ title: 'Schneeballschlacht', text, url }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link kopiert. Schick ihn weiter!'); } catch { toast(url, 5000); } return true;
}

// ---------------------------------------------------------------- Finger: halten duckt und formt, ziehen rutscht, wischen wirft, auf Schnee wischen macht die Sicht frei
const finger = new Map(); let halter = null, zoomZiel = 0;
function fingerWeg() { finger.clear(); halter = null; S.spur(null); if (D) E.halte(D, false); }
const jetzt = () => performance.now(), darf = () => D && !pausiert && D.phase !== 'ende' && !$('ende').open;
cv.addEventListener('pointerdown', (e) => {
  Ton.wach(); if (!darf()) return; try { cv.setPointerCapture(e.pointerId); } catch { /* Tests */ } const x = e.clientX, y = e.clientY;
  finger.set(e.pointerId, { rolle: D.ich.gefroren > 0 || S.schneeBei(x, y) ? 'wisch' : 'offen', x, y, x0: x, y0: y, t0: jetzt(), weg: 0, pfad: [{ x, y, t: jetzt() }] });
});
cv.addEventListener('pointermove', (e) => {
  const p = finger.get(e.pointerId); if (!p || !darf()) return;
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const x = q.clientX, y = q.clientY; if (!Number.isFinite(x + y)) continue; p.weg += Math.hypot(x - p.x, y - p.y);
    const w = S.wische(p.x, p.y, x, y); if (D.ich.gefroren > 0) E.reibe(D, (w + 2) / S.w * 0.32); p.tm = jetzt();                  // jeder Finger macht die Scheibe frei, auch der haltende
    if (p.rolle !== 'wisch') { p.pfad.push({ x, y, t: jetzt() }); if (p.pfad.length > 90) p.pfad.shift(); if (p.rolle === 'halt') E.rutsche(D, p.r0 + (x - p.h0) / (Math.min(S.w, 620) * 0.23)); }
    p.x = x; p.y = y;
  }
  if (p.rolle === 'offen' && p.weg > 14 && p.y < p.y0 - 8) S.spur(p.pfad);
});
function hoch(e) {
  const p = finger.get(e.pointerId); if (!p) return; finger.delete(e.pointerId); S.spur(null); if (halter === e.pointerId) { halter = null; if (D) E.halte(D, false); }
  S.wischEnde(); if (p.rolle === 'wisch') return; if (e.type === 'pointercancel' || !darf()) return; const t = jetzt();
  if (p.rolle === 'offen') { if (p.weg < 16) { if (t - p.t0 < 330) tippe(p.x, p.y); } else werfe(p.pfad); return; }
  // Aus der Deckung heraus: nur das schnelle Schnippen am Ende zählt
  const kurz = p.pfad.filter((q) => t - q.t < 190); if (kurz.length > 2) { const s = kurz.reduce((a, b) => b.y > a.y ? b : a), hub = s.y - p.y; if (hub > Math.max(38, S.h * 0.06)) werfe(kurz.slice(kurz.indexOf(s))); }
}
cv.addEventListener('pointerup', hoch); cv.addEventListener('pointercancel', hoch); cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });                 // sonst blättert Safari beim Wischen vom Rand zurück
document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
const beiDing = (x, y, r = 1.15) => D.ding && D.ding.sx && Math.hypot(x - D.ding.sx, y - D.ding.sy) < 0.3 * r * S.stelle(0, 0, 0.5).s;
function tippe(x, y) {                                               // Antippen wirft auch, nur lascher
  if (y > S.P.yF + S.P.fu * 0.9 && !beiDing(x, y)) return; const d = D.drueben.dach, z = S.nachDrueben(x);
  E.wirf(D, { ziel: z, lasch: true, ding: beiDing(x, y, 1.4), hoch: !!(d && d.da && Math.abs(d.x - z) < 0.6 && y < S.P.yF - 1.9 * S.P.fu) });
}
function werfe(pfad) {
  let s = pfad.reduce((a, b) => b.y > a.y ? b : a, pfad[0]); const e = pfad[pfad.length - 1], auf = s.y - e.y; if (auf < 30 || Math.abs(e.x - s.x) > auf * 2.6) return; pfad = pfad.slice(pfad.indexOf(s));
  const zy = S.P.kopf, len = Math.hypot(e.x - s.x, e.y - s.y), nx = (s.y - e.y) / len, ny = (e.x - s.x) / len; let ab = 0; for (const q of pfad) { const d = (q.x - s.x) * nx + (q.y - s.y) * ny; if (Math.abs(d) > Math.abs(ab)) ab = d; }
  const x = s.x + (e.x - s.x) * (s.y - zy) / auf, k = ab / len, hoch = e.y < S.P.himmel; let ding = false; if (D.ding && D.ding.sx && !hoch) { const u = (s.y - D.ding.sy) / auf, dx = s.x + (e.x - s.x) * u - D.ding.sx; ding = u > 0.2 && Math.abs(dx) < 0.36 * S.stelle(0, 0, 0.5).s; }
  E.wirf(D, { ziel: S.nachDrueben(klemme(x, -S.w * 0.2, S.w * 1.2)), hoch, ding, drall: Math.abs(k) < 0.07 ? 0 : klemme(k * 3.2, -1, 1), tempo: klemme((len / S.h / Math.max(0.04, (e.t - s.t) / 1000) - 0.6) / 2, 0, 1) });
}
function fingerTakt() {                                              // aus einem ruhenden Finger wird Ducken
  const t = jetzt(); for (const [id, p] of finger) if (p.rolle === 'wisch' && halter === null && !S.scheibenArt() && !D.ich.gefroren && t - (p.tm || p.t0) > 170) {      // Scheibe frei, Finger ruht: dann ducken
    ducke(id, p);
  } else if (p.rolle === 'offen' && halter === null) {
    const oben = p.y0 < S.P.yF + S.P.fu * 0.9, frist = oben ? 260 : 115; if (t - p.t0 > frist && p.weg < 14 || t - p.t0 > 420 && Math.abs(p.x - p.x0) > Math.abs(p.y - p.y0) && p.y0 - p.y < 60) ducke(id, p);
  }
}
function ducke(id, p) { p.rolle = 'halt'; p.h0 = p.x; p.r0 = D.ich.x; halter = id; S.spur(null); E.halte(D, true); E.rutsche(D, D.ich.x); }
// Am Rechner
const tasten = new Set();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('dialog,input') || !darf() || ansicht !== 'kampf') return; const k = e.key.toLowerCase(); if ([' ', 'arrowleft', 'arrowright', 'arrowdown', 'arrowup'].includes(k)) e.preventDefault(); if (e.repeat) return;
  if (k === ' ' || k === 'arrowdown') { tasten.add('halt'); E.halte(D, true); } else if (k === 'arrowleft' || k === 'arrowright') { tasten.add(k); E.halte(D, true); } else if (['w', 'e', 'arrowup', 'enter'].includes(k)) { const g = [...D.drueben.leute].filter(E.lebt).sort((a, b) => b.h - a.h)[0]; E.wirf(D, { ziel: g ? g.x + (Math.random() - 0.5) * 0.5 : 0, hoch: k === 'e', ding: !!D.ding && !(g && g.h > 0.5), tempo: 0.5 }); } else if (k === 'p' || k === 'escape') pause();
});
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); tasten.delete(k === ' ' || k === 'arrowdown' ? 'halt' : k); if (!tasten.size && D && halter === null) E.halte(D, false); });

// ---------------------------------------------------------------- Bildtakt
let letzte = performance.now();
function takt(dt) {
  if (tasten.size) { const r = (tasten.has('arrowright') ? 1 : 0) - (tasten.has('arrowleft') ? 1 : 0); if (r) E.rutsche(D, D.ich.x + r * 0.5); }
  fingerTakt(); if (lupe !== 1 && jetzt() > lupeBis) lupe = 1; rest += dt * lupe; let n = 0; while (rest >= E.DT && n++ < 8) { rest -= E.DT; E.takt(D); ereignisse(); } if (n >= 8) rest = 0; fern?.takt(dt); if (D) lehre(dt);
}
function bildlauf(t) {
  requestAnimationFrame(bildlauf); const dt = klemme((t - letzte) / 1000, 0, 0.05); letzte = t; if (ansicht === 'turnier' || ansicht === 'freund') return;
  S.zoom += (zoomZiel - S.zoom) * Math.min(1, dt * 5); if (S.zoom < 0.004) S.zoom = 0; if (D && !pausiert) takt(dt); S.zeichne(D, pausiert && ansicht === 'kampf' ? 0 : dt * (lupe < 1 ? Math.max(0.3, lupe) : 1));
}

// ---------------------------------------------------------------- Pause, Schalter, Knöpfe
function pause() { if (!D || D.schau || pausiert || D.phase === 'ende' || $('ende').open) return; if (!fern) pausiert = true; fingerWeg(); tasten.clear(); Ton.musikStopp(); schalter(); $('btnNochmalP').hidden = !!fern; $('pauseTitel').textContent = fern ? 'Das Duell läuft weiter!' : 'Pause'; $('pause').showModal(); }
function weiter() { if ($('pause').open) $('pause').close(); pausiert = false; letzte = jetzt(); Ton.musikStart(); }
function schalter() { for (const [id, k] of [['swMusik', 'musik'], ['swKlang', 'klang']]) $(id).setAttribute('aria-checked', String(save[k])); }
let klickDa = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ansicht === 'kampf' && !fern) pause(); fern?.weg(); fingerWeg(); Ton.musikStopp(); } else { fern?.zurueck(); if (klickDa && !pausiert) Ton.musikStart(); } });
document.addEventListener('click', (e) => { Ton.wach(); if (!klickDa) { klickDa = true; Ton.musikStart(); } if (e.target.closest('button')) K.klick(); });
$('btnStart').addEventListener('click', () => starte('turnier', E.freigeschaltet(save))); $('btnTurnier').addEventListener('click', turnier); $('btnDauer').addEventListener('click', () => starte('dauer')); $('btnFreund').addEventListener('click', () => freund(''));
for (const b of document.querySelectorAll('.zurueck')) b.addEventListener('click', menue);
$('btnRaumWeg').addEventListener('click', menue); $('btnPause').addEventListener('click', pause); $('btnWeiter').addEventListener('click', weiter); $('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); }); $('ende').addEventListener('cancel', (e) => { e.preventDefault(); menue(); });
$('btnNeu').addEventListener('click', () => $('neu').close()); $('btnNochmalP').addEventListener('click', () => starte(modus, nr)); $('btnMenueP').addEventListener('click', menue);
$('btnNaechstes').addEventListener('click', () => starte('turnier', Math.min(18, nr + 1))); $('btnNochmal').addEventListener('click', () => { if (fern) fern.nochmal(); else starte(modus, nr); }); $('btnMenue').addEventListener('click', menue);
$('btnTeilen').addEventListener('click', () => { if (modus === 'dauer') teilen(`Ich habe ${save.rekord} Tiere hintereinander eingeschneit. Schaffst du mehr?`, `${HIER}?n=${save.rekord}`); else teilen(modus === 'turnier' && D?.sieg ? `Ich habe ${gegnerText(E.DUELLE[nr - 1])} eingeschneit! Spielst du mit?` : 'Komm zur Schneeballschlacht! Traust du dich?', HIER); });
$('btnKonto').addEventListener('click', () => { try { window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } });
$('swMusik').addEventListener('click', () => { save.musik = !save.musik; Ton.setMusik(save.musik, !!fern); schalter(); sichern(); }); $('swKlang').addEventListener('click', () => { save.klang = !save.klang; Ton.setKlang(save.klang); schalter(); sichern(); });

// ---------------------------------------------------------------- Gegen einen Freund (duell.js)
async function freund(code) {
  zuDialoge(); lauf = {}; lehreAus(); zeige('freund'); $('raum').innerHTML = '<p>Einen Moment …</p>';
  try { const { Duell } = await import('./duell.js'); fern = Duell(api, code); } catch { $('raum').innerHTML = '<p>Das hat gerade nicht geklappt. Bist du online?</p>'; }
}
// Was duell.js vom Spiel braucht
const api = {
  $, E, S, K, Ton, HIER, SCHNELL, adresse, lade, name, zeige, tafeln, banner, toast, teilen, sage, lehreAus, fingerWeg, zuDialoge, sterne, sichern, zeitlupe, menue, ereignisse,
  zielt: () => [...finger.values()].some((p) => p.rolle === 'offen' && p.weg > 14 && p.y < p.y0 - 12), get save() { return save; }, get D() { return D; }, set D(v) { D = v; }, set modus(v) { modus = v; }, set pausiert(v) { pausiert = v; }, set zoom(v) { zoomZiel = v; }, los() { lauf = {}; rest = 0; lupe = 1; letzte = jetzt(); }
};

// Für Tests
window.__back = { get D() { return D; }, get save() { return save; }, get ansicht() { return ansicht; }, get tipp() { return tipp; }, get pausiert() { return pausiert; }, get lupe() { return lupe; }, get fern() { return fern; }, E, S, starte, menue, werfe, tippe, freund, finger };
Ton.setMusik(save.musik, false); Ton.setKlang(save.klang); menue(); addEventListener('resize', () => S.groesse()); lade(['dorf', 'mauer', 'ball']); requestAnimationFrame(bildlauf); document.body.classList.add('ready');
if (/^[1-9]\d{5}$/.test(Q.get('raum') || '')) freund(Q.get('raum'));
