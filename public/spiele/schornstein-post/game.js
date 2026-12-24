// Schornstein-Post – Ablauf: Menü, Kalender, Stall, Flug, Rückblick über den leuchtenden Ort, Karten, Steuerung, Speichern, Teilen.
import * as E from './engine.js';
import { Szene, FARBE, SPRITE } from './szene.js';
import { adresse, lade, weltBilder, IMMER } from './bilder.js';
import * as Ton from './ton.js';

const $ = (id) => document.getElementById(id), { K } = Ton;
const KEY = 'schornstein.v1', Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell');                        // nur für Tests: kein Ton, keine Wartezeiten
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('de-DE');
const NAMEN = ['rotes Geschenk', 'blaue Dose', 'grüner Bonbon'];
if (SCHNELL) Ton.stummTest();

// ---------------------------------------------------------------- Spielstand
let save = E.ladeStand((() => { try { return localStorage.getItem(KEY); } catch { return null; } })());
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat oder voll */ } };
const sterneSumme = () => Object.values(save.sterne).reduce((a, b) => a + b, 0);
const ZIEL = (() => {                                    // Herausforderung per Link: ?l=Türchen&p=Punkte oder ?h=Häuser (Endlos-Nacht)
  const l = parseInt(Q.get('l'), 10), p = parseInt(Q.get('p'), 10), h = parseInt(Q.get('h'), 10);
  if (l >= 1 && l <= E.LEVELS && p > 0 && p < 1e8) return { modus: 'level', lvl: l, punkte: p };
  if (h > 0 && h < 1e6) return { modus: 'endlos', haeuser: h };
  return null;
})();

// ---------------------------------------------------------------- Zustand
const cv = $('cv'), S = Szene(cv);
let st = null, ansicht = 'menu', modus = 'level', lvl = 1, pausiert = false, rueck = null, einflug = 0, schnee = 0, v = null, wurfWunsch = null, tippWunsch = null, demo = null, ersteHaeuser = 0, melodie = 0;
const ui = { kam: 0, tier: save.tier, spur: save.spur, hilfe: true, v: null, haeuser: [], schnee: 0, einflug: 0, rueck: false, links: false, tempo: 0, gross: 1 };
S.ruhig = ruhig;

function sicherOben() { document.documentElement.style.setProperty('--oben', (parseFloat(getComputedStyle($('btnPause')).top) || 8) - 8 + 'px'); }
function groesse() { sicherOben(); S.groesse(); if (st) { st.W = S.W; } if (demo) demo.st.W = S.W; }
window.addEventListener('resize', groesse);

// ---------------------------------------------------------------- Ansichten
function zeige(a) {
  ansicht = a;
  for (const id of ['menu', 'flug', 'kalender', 'stall']) $(id).hidden = id !== a && !(id === 'menu' && false);
}
let toastT = 0;
function toast(t, ms = 2400) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms); }
const zuDialoge = () => { for (const d of ['neu', 'pause', 'ende']) if ($(d).open) $(d).close(); };
for (const im of document.querySelectorAll('img[data-bild]')) im.src = adresse(im.dataset.bild);

function menue() {
  zuDialoge(); st = null; rueck = null; pausiert = false; zeige('menu'); Ton.musikLaut(0.9);
  const frei = E.freigeschaltet(save), fertig = Object.keys(save.sterne).length;
  $('btnStart').querySelector('b').textContent = fertig ? 'Weiter' : 'Los geht’s!';
  $('startUnter').textContent = `Türchen ${frei} · ${E.WELTEN[E.LEVEL[frei - 1].welt].name}`;
  $('kalInfo').textContent = `${fertig} von 24`;
  $('endlosInfo').textContent = save.rekordHaeuser ? `${save.rekordHaeuser} Häuser` : 'Rekordjagd';
  $('stallInfo').textContent = `${fmt(save.zimt)} Zimtsterne`;
  const z = $('ziel'); z.hidden = !ZIEL;
  if (ZIEL) {
    z.innerHTML = ZIEL.modus === 'level' ? `Herausforderung: Schaffst du in Türchen ${ZIEL.lvl} mehr als ${fmt(ZIEL.punkte)} Punkte?<button type="button">Annehmen</button>` : `Herausforderung: Schaffst du in der Endlos-Nacht mehr als ${ZIEL.haeuser} Häuser?<button type="button">Annehmen</button>`;
    z.querySelector('button').addEventListener('click', () => starte(ZIEL.modus, ZIEL.lvl || 1));
  }
  demoStart();
}
// Hinter dem Menü fliegt ein Test-Spieler durch den Ort
function demoStart() {
  const l = Math.min(E.freigeschaltet(save), 5), welt = E.LEVEL[E.freigeschaltet(save) - 1].welt, d = E.neu({ lvl: Math.max(3, l), breite: S.W });
  d.c = { ...d.c, haken: 0 }; demo = { st: d, bot: E.bot({ seed: 7 }) }; for (let i = 0; i < 480; i++) E.schritt(d, demo.bot(d)); S.leeren(); S.weltSetzen(E.WELTEN[d.welt].id, true);
  lade(weltBilder(E.WELTEN[welt].id, [])); lade(weltBilder(E.WELTEN[d.welt].id, [...E.WELTEN[d.welt].haeuser]));
}

function kalender() {
  zeige('kalender'); $('kalSterne').textContent = `${sterneSumme()} ★`;
  const frei = E.freigeschaltet(save), box = $('fenster'); box.innerHTML = '';
  E.WELTEN.forEach((w, i) => {
    const ls = E.LEVEL.map((l, n) => [l, n + 1]).filter(([l]) => l.welt === i), h = document.createElement('h3'), r = document.createElement('div');
    h.innerHTML = `<span>${w.name}</span><span>${ls.reduce((a, [, n]) => a + (save.sterne[n] || 0), 0)}/18 ★</span>`; r.className = 'reihe';
    for (const [, n] of ls) {
      const b = document.createElement('button'), s = save.sterne[n] || 0; b.type = 'button'; b.disabled = n > frei && !(ZIEL && ZIEL.lvl === n);
      if (s) { b.className = 'auf'; b.innerHTML = `<b>${n}</b><img alt="" src="${adresse(E.TUERCHEN[n - 1][0])}"><span class="st">${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></span>`; } else { b.textContent = n; if (n === frei) b.className = 'dran'; }
      b.setAttribute('aria-label', `Türchen ${n}${s ? `, ${s} von 3 Sternen` : b.disabled ? ', noch zu' : ', als Nächstes dran'}`);
      b.addEventListener('click', () => { K.klick(); starte('level', n); }); r.append(b);
    }
    box.append(h, r);
  });
}

function stall() {
  zeige('stall');
  const zimt = `<img alt="" src="${adresse('zimt')}">`; $('stallZimt').innerHTML = zimt + fmt(save.zimt);
  const baue = (art, box, liste, feld) => {
    $(box).innerHTML = '';
    for (const [id, name, preis] of E.STALL[art]) {
      const hat = save[liste].includes(id), b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(save[feld] === id)); if (!hat) b.className = 'zu';
      b.innerHTML = (art === 'tier' ? `<img alt="" src="${adresse('tier-' + id)}">` : '') + `<span>${name}</span><small>${save[feld] === id ? 'dabei' : hat ? 'auswählen' : zimt + preis}</small>`;
      b.addEventListener('click', () => {
        if (!hat) { if (save.zimt < preis) { K.leer(); toast(`Noch ${fmt(preis - save.zimt)} Zimtsterne, dann ist es deins!`); return; } save.zimt -= preis; save[liste].push(id); K.tuer(); toast(`${name} ist jetzt dabei!`); } else K.klick();
        save[feld] = id; ui[feld] = id; sichern(); stall();
      }); $(box).append(b);
    }
  };
  baue('tier', 'tiere', 'tiere', 'tier'); baue('spur', 'spuren', 'spuren', 'spur');
}

// ---------------------------------------------------------------- Neues erklären (einmal je Neuheit)
const NEUES = {
  wurf: ['g-rot', 'Post für den Schornstein!', 'Leuchtet der Zielstern über dem Schornstein gelb? Dann schnell tippen!'],
  lenken: ['zimt', 'Jetzt lenkst du!', 'Zieh mit dem Finger, der Schlitten folgt dir. Sammle die Zimtsterne!'],
  farben: ['g-blau', 'Welches Geschenk?', 'Jedes Haus wünscht sich etwas. Schau in die Blase und nimm das passende Geschenk.'],
  katze: ['katze', 'Die Dachkatze', 'Sie schnappt sich Geschenke! Warte, bis sie vom Schornstein hüpft.'],
  rauch: ['wolke', 'Heiße Luft!', 'Pustet der Schornstein, fliegt dein Geschenk wieder heraus. Warte kurz.'],
  baum: ['baum', 'Der große Baum', 'Nach dem Flug schmückst du den Baum. Triff die leuchtenden Stellen!'],
  lok: ['lok', 'Die Weihnachtslok', 'Sie hat auch einen Schornstein. Ein Treffer bringt dreifache Punkte!'],
  gruen: ['g-gruen', 'Noch ein Geschenk', 'Der grüne Riesenbonbon ist dabei. Jetzt sind es drei!'],
  wind: ['wolke', 'Die Pustewolke', 'Sie bläst deine Geschenke zur Seite. Achte auf den Zielstern!'],
  elster: ['elster-a', 'Die diebische Elster', 'Sie setzt sich auf den Sack. Tipp sie an, dann fliegt sie weg!'],
  hoch: ['schlitten', 'Hochhäuser!', 'Flieg rechtzeitig nach oben, sonst rumst es.'],
  ballon: ['ballon', 'Heißluftballons', 'Sie schweben auf und ab. Flieg außen herum!'],
  mann: ['mann', 'Der Schneeballwerfer', 'Siehst du das „!“? Dann weich aus!'],
  wichtel: ['wichtel', 'Der Ski-Wichtel', 'Er trägt einen Korb auf dem Rücken. Triff hinein für dreifache Punkte!'],
  endlos: ['glocke', 'Endlos-Nacht', 'Fünf Kerzen brennen. Geht ein Haus leer aus, erlischt eine. Wie viele Häuser schaffst du?']
};
function erklaere(id) {
  return new Promise((fertig) => {
    if (!NEUES[id] || save.gesehen.includes(id) || SCHNELL && !Q.has('karten')) { fertig(); return; }
    const [b, titel, text] = NEUES[id]; $('neuBild').src = adresse(b); $('neuTitel').textContent = titel; $('neuText').textContent = text;
    pausiert = true; $('neu').showModal();
    $('neu').addEventListener('close', () => { save.gesehen.push(id); sichern(); pausiert = false; fertig(); }, { once: true });
  });
}

// ---------------------------------------------------------------- Flug starten
async function starte(m, n = 1) {
  Ton.wach(); zuDialoge(); modus = m; lvl = n; demo = null; rueck = null; wurfWunsch = tippWunsch = null; melodie = 0;
  const seed = Q.has('seed') ? parseInt(Q.get('seed'), 10) | 0 : (Math.random() * 2 ** 31) | 0;
  st = E.neu({ modus: m, lvl: n, seed, breite: S.W });
  S.leeren(); S.weltSetzen(E.WELTEN[st.welt].id, true); zeige('flug');
  einflug = SCHNELL ? 0 : 1; schnee = 0; pausiert = true; ersteHaeuser = 0; hudAlt = '';
  ui.haeuser = st.ziele.filter((z) => z.art === 'haus'); ui.kam = 0;
  knoepfe(); hud();
  $('banner').hidden = true; $('baumzeit').hidden = true; $('kerzen').hidden = m !== 'endlos'; if (m === 'endlos') kerzen();
  const dieser = st, W = E.WELTEN[st.welt];
  await lade([...weltBilder(W.id, [...W.haeuser, ...(W.hoch ? [W.hoch] : [])]), ...IMMER, 'tier-' + save.tier, 'tier-' + save.tier + '-b']);
  if (m === 'endlos') for (const w of E.WELTEN) lade(weltBilder(w.id, [...w.haeuser, ...(w.hoch ? [w.hoch] : [])]));
  if (st !== dieser) return;
  await erklaere(m === 'endlos' ? 'endlos' : st.c.neu);
  if (st !== dieser) return;
  pausiert = false; letzte = performance.now(); rest = 0;
  Ton.musikLaut(0.72); Ton.musikStart(); K.start();
  banner(m === 'endlos' ? 'Endlos-Nacht' : `Türchen ${n}`, m === 'endlos' ? 'Halte die Kerzen am Leuchten!' : `${st.gesamt} Häuser warten auf Post`);
}
let bannerT = 0;
function banner(t, u = '', ms = 1700) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.textContent = t; if (u) { const s = document.createElement('small'); s.textContent = u; b.append(s); } b.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(() => { b.hidden = true; }, SCHNELL ? 30 : ms); }

function knoepfe() {
  const box = $('knoepfe'); if (box.childElementCount === st.typen) return;
  box.innerHTML = '';
  for (let i = 0; i < st.typen; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--f', FARBE[i]); b.setAttribute('aria-label', NAMEN[i] + ' abwerfen');
    b.innerHTML = `<img alt="" src="${adresse(SPRITE[i])}"><kbd>${i + 1}</kbd>`;
    const an = (e) => { e.preventDefault(); wurfWunsch = i; b.classList.add('gedrueckt'); setTimeout(() => b.classList.remove('gedrueckt'), 110); };
    b.addEventListener('pointerdown', an); b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    b.addEventListener('click', (e) => { if (e.detail === 0) an(e); });      // Tastatur und Vorlesehilfe
    box.append(b);
  }
}
let hudAlt = '';
function hud() {
  if (!st) return;
  const m = E.mal(st.serie), zu = st.s.stumm > 0, jetzt = !pausiert && st.phase === 'flug' && modus === 'level' && lvl <= 3 && ersteHaeuser < 4 && v && v.treffer ? v.ziel.wunsch : -1;
  const zeile = E.ZEILEN.find((z) => z > (st.serie - 1) % 49 + 1 - (st.serie ? 0 : 1)) || E.ZEILEN[0], von = [0, ...E.ZEILEN][E.ZEILEN.indexOf(zeile)], lied = st.zauber > 0 ? st.zauber / 6.5 : st.serie ? ((st.serie - 1) % 49 + 1 - von) / (zeile - von) : 0;
  const neu = [st.punkte, m, st.sack, zu, jetzt, Math.round(lied * 60), st.baum ? Math.ceil(st.baum.zeit * 5) : ''].join('|'); if (neu === hudAlt) return; hudAlt = neu;
  $('score').textContent = fmt(st.punkte); $('lied').firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, lied)).toFixed(3)})`; $('lied').classList.toggle('an', st.zauber > 0);
  const e = $('mal'); if (e.textContent !== '×' + m) { e.textContent = '×' + m; e.classList.remove('neu'); void e.offsetWidth; e.classList.add('neu'); } e.hidden = m < 2;
  const s = $('sack'); if (s.childElementCount !== E.SACK) s.innerHTML = '<i></i>'.repeat(E.SACK); [...s.children].forEach((x, i) => x.classList.toggle('da', i < st.sack));
  $('wurf').classList.toggle('zu', zu); [...$('knoepfe').children].forEach((b, i) => b.classList.toggle('jetzt', i === jetzt));
  $('baumzeit').hidden = !(st.baum && !st.baum.fertigT); if (st.baum) $('baumzeit').firstElementChild.style.transform = `scaleX(${st.baum.zeit / st.baum.zeitMax})`;
}
function kerzen() { $('kerzen').innerHTML = Array.from({ length: E.KERZEN }, (_, i) => `<i class="${i < st.kerzen ? '' : 'aus'}"></i>`).join(''); }

// ---------------------------------------------------------------- Ereignisse aus der Spiellogik
let sternNr = 0;
function ereignisse(q, leise) {
  const T = leise ? new Proxy({}, { get: () => () => {} }) : K;
  for (const e of q.ev) switch (e.t) {
    case 'wurf': T.wurf(); ui.stoss = 1; break;
    case 'treffer': {
      S.versenke(e.x, e.y, e.typ); S.funken(e.x, e.y - 4, ['#ffe27a', FARBE[e.typ], '#ffffff'], ruhig ? 6 : 20, 120, 170); S.ring(e.x, e.y, '#ffe27a', 90);
      T.treffer(e.serie, e.voll); if (leise) break;
      ersteHaeuser++; S.herz(e.ziel.x + e.ziel.w * (e.ziel.nr % 2 ? 0.3 : 0.7), E.BODEN - 46);
      S.text(e.x, e.y - 34, '+' + fmt(e.punkte), e.voll ? '#ffe27a' : '#ffffff', e.mal > 1 ? 27 : 23);
      if (e.voll) S.text(e.x, e.y - 62, 'Volltreffer!', '#ffd21c', 20);
      if (e.ziel.bonus) { S.text(e.x, e.y - 88, 'Dreifach!', '#ff9200', 26); K.jubel(); }
      try { navigator.vibrate?.(12); } catch { /* egal */ }
      break;
    }
    case 'haken': S.funken(e.x, e.y, ['#ffe27a', FARBE[e.typ]], 16, 130); S.ring(e.x, e.y, FARBE[e.typ], 60); T.haken(e.serie); S.text(e.x, e.y - 30, '+' + fmt(e.punkte)); break;
    case 'falsch': T.falsch(); if (!leise) S.text(e.x, e.y - 40, e.fertig ? 'Schon da!' : 'Falsches Geschenk', '#ffb3bd', 21); break;
    case 'dach': T.dach(); S.schneepuff(e.x, e.y, 9); break;
    case 'schnee': case 'plumps': if (e.t === 'plumps') { T.schnee(); S.schneepuff(e.x, E.BODEN + 14, 12); } break;
    case 'katze': T.katze(); if (!leise) S.text(e.x, e.y - 34, 'Miau! Meins!', '#ffd21c', 21); break;
    case 'puff': T.puff(); break;
    case 'stern': T.stern(sternNr++); S.funken(e.x, e.y, ['#ffe27a', '#ffffff'], 7, 90); break;
    case 'zauberAn': T.zauber(); if (!leise) { S.blitz(0.35); banner(e.grund === 'lied' ? 'Zauberzeit!' : 'Zauberglocke!', e.grund === 'lied' ? `${q.serie} Treffer in Folge` : 'Jedes Geschenk trifft'); } break;
    case 'serieWeg': T.serieWeg(); break;
    case 'leer': T.leer(); if (!leise) S.text(q.s.x, q.s.y + 50, 'Sack leer!', '#ffffff', 19, true); break;
    case 'blockiert': T.leer(); break;
    case 'rums': T.rums(e.art); S.wackeln(9); S.funken(e.x, e.y, e.art === 'ball' ? ['#ffffff'] : ['#ffe27a', '#ffffff'], 16, 170); if (e.art === 'ball') { S.schneepuff(e.x, e.y, 14); schnee = 0.8; } if (!leise) S.text(q.s.x + 10, q.s.y - 48, e.art === 'ball' ? 'Platsch!' : 'Rums!', '#ffffff', 27, true); break;
    case 'mann': T.mann(); break;
    case 'ballWurf': T.ballWurf(); break;
    case 'windVor': if (!leise) banner('Achtung, Wind!', '', 1100); break;
    case 'windAn': T.wind(); break;
    case 'elsterKommt': T.elster(); break;
    case 'elsterKlaut': T.elster(); if (!leise) S.text(q.s.x, q.s.y - 66, 'Tipp mich weg!', '#ffd21c', 21, true); break;
    case 'elsterFlieht': T.elster(); S.funken(e.x, e.y, ['#ffffff', '#4fb4ff'], 12, 120); if (e.getippt && !leise) S.text(e.x, e.y - 24, '+5 Zimtsterne', '#ffe27a', 20); break;
    case 'kerze': kerzen(); K.schade(); S.blitz(0.12); break;
    case 'kerzePlus': kerzen(); K.tuer(); banner('Kerze wieder an!', '', 1200); break;
    case 'welt': S.weltSetzen(E.WELTEN[e.welt].id); if (!leise) { banner(E.WELTEN[e.welt].name); knoepfe(); } break;
    case 'baumStart': banner('Schmück den Baum!', 'Triff die leuchtenden Stellen'); K.tuer(); break;
    case 'baumFertig': S.blitz(0.4); K.jubel(); setTimeout(K.hoho, 700); banner('Der Baum leuchtet!', '', 3000); feuerwerk(9); break;
    case 'baumZeit': banner('Zeit um!', '', 1800); break;
    case 'ende': if (!leise) flugVorbei(); break;
    default:
  }
}
function feuerwerk(n) { for (let i = 0; i < n; i++) setTimeout(() => { if (!st && ansicht !== 'flug') return; S.rakete(ui.kam + 40 + Math.random() * (S.W - 80), 120 + Math.random() * 210); if (i % 2 === 0) K.rakete(); }, SCHNELL ? 0 : 160 + i * 330); }

// ---------------------------------------------------------------- Ende: erst über den leuchtenden Ort zurückfliegen, dann die Karte
function flugVorbei() {
  hud();
  if (modus === 'level' && !st.baum && !SCHNELL && !ruhig) { const laenge = st.kam; rueck = { t: 0, dauer: Math.min(4.6, 2.2 + laenge / 2600), von: laenge, gezaehlt: 0 }; $('wurf').hidden = true; banner(st.treffer === st.gesamt ? 'Der ganze Ort leuchtet!' : `${st.treffer} von ${st.gesamt} Häusern leuchten`, '', 3600); } else setTimeout(karteZeigen, SCHNELL ? 0 : 500);
}
function karteZeigen() {
  if (!st) return;
  rueck = null; $('wurf').hidden = false; $('banner').hidden = true;
  const s = modus === 'level' ? E.sterneFuer(st) : 0, erstmals = modus === 'level' && s > 0 && !save.sterne[lvl], alle = st.gesamt + (st.baum ? st.baum.n : 0), da = st.treffer + (st.baum ? st.baum.da : 0);
  save.spiele++; save.geliefert += st.treffer + st.bonus; save.zimt += st.zimt;
  let titel, text = '';
  if (modus === 'level') {
    const alt = save.best[lvl] || 0; if (s) { save.sterne[lvl] = Math.max(save.sterne[lvl] || 0, s); save.best[lvl] = Math.max(alt, st.punkte); }
    titel = s === 3 ? 'Perfekte Post!' : s === 2 ? 'Prima geflogen!' : s === 1 ? 'Geschafft!' : 'Fast!';
    if (erstmals && lvl === E.LEVELS) titel = 'Frohe Weihnachten!';
    text = da === alle ? (st.baum ? 'Alle Häuser beliefert, der Baum ist geschmückt.' : 'Jedes Haus hat sein Geschenk.') : `${da} von ${alle} Geschenken sind angekommen.`;
    if (s === 0) text += ' Mit der Hälfte ist das Türchen geschafft. Versuch es gleich noch mal!';
    else if (s < 3) text += da / alle >= 0.95 ? ` Für den dritten Stern: höchstens ${E.erlaubt(st)} Fehlwürfe.` : '';
    else if (alt && st.punkte > alt) text += ' Neuer Bestwert!';
    if (ZIEL && ZIEL.modus === 'level' && ZIEL.lvl === lvl) text = st.punkte > ZIEL.punkte ? `Herausforderung geschlagen: ${fmt(ZIEL.punkte)} Punkte waren zu knacken!` : `Zur Herausforderung fehlen noch ${fmt(ZIEL.punkte - st.punkte + 1)} Punkte.`;
  } else {
    const neu = st.treffer > save.rekordHaeuser; titel = neu ? 'Neuer Rekord!' : 'Gute Nacht!';
    text = `${st.treffer} ${st.treffer === 1 ? 'Haus leuchtet' : 'Häuser leuchten'}.` + (neu ? '' : ` Dein Rekord: ${save.rekordHaeuser}.`);
    if (ZIEL && ZIEL.modus === 'endlos') text = st.treffer > ZIEL.haeuser ? `${st.treffer} Häuser: Herausforderung geschlagen!` : `${st.treffer} Häuser. Für die Herausforderung brauchst du ${ZIEL.haeuser + 1}.`;
    save.rekordHaeuser = Math.max(save.rekordHaeuser, st.treffer); save.rekord = Math.max(save.rekord, st.punkte);
  }
  if (erstmals && !save.tueren.includes(lvl)) save.tueren.push(lvl);
  sichern();
  const kauf = ['tier', 'spur'].flatMap((a) => E.STALL[a].filter(([id, , p]) => p && p <= save.zimt && p > save.zimt - st.zimt && !save[a === 'tier' ? 'tiere' : 'spuren'].includes(id)))[0];
  if (kauf) text += ` Im Stall wartet: ${kauf[1]}!`;
  $('endSterne').hidden = modus !== 'level'; [...$('endSterne').children].forEach((x, i) => x.classList.toggle('an', i < s));
  $('endeTitel').textContent = titel; $('endeText').textContent = text;
  $('endePunkte').textContent = fmt(st.punkte); $('endeSerie').textContent = st.besteSerie; $('endeZimt').textContent = '+' + st.zimt;
  $('tuer').hidden = !erstmals; if (erstmals) { const [b, t] = E.TUERCHEN[lvl - 1]; $('tuerBild').src = adresse(b); $('tuerText').textContent = `Hinter Türchen ${lvl} steckt ${t}!`; }
  $('btnNaechstes').hidden = modus !== 'level' || !s || lvl >= E.LEVELS; $('btnNochmal').className = $('btnNaechstes').hidden ? 'los' : 'zweit'; $('btnNochmal').innerHTML = $('btnNaechstes').hidden ? '<b>Nochmal</b>' : 'Nochmal';
  let konto = false; try { const P = window.PlaySaal; konto = !!(P && P.hostOk && !P.user() && save.spiele >= 4 && save.spiele % 4 === 0); } catch { konto = false; } $('kontoBox').hidden = !konto;
  $('ende').showModal(); if (s || modus === 'endlos') { K.fanfare(Math.max(1, s)); if (s === 3) setTimeout(K.jubel, 700); } else K.schade(); if (erstmals) setTimeout(K.tuer, 500);
  if (s === 3 || erstmals && lvl === E.LEVELS) feuerwerk(lvl === E.LEVELS ? 16 : 6);
}

async function teilen() {
  const url = modus === 'level' ? `https://playsaal.com/spiele/schornstein-post?l=${lvl}&p=${st.punkte}` : `https://playsaal.com/spiele/schornstein-post?h=${st.treffer}`, s = E.sterneFuer(st);
  const text = modus === 'level' ? `Türchen ${lvl} in der Schornstein-Post: ${fmt(st.punkte)} Punkte ${'★'.repeat(s)}${'☆'.repeat(3 - s)}. Schaffst du mehr?` : `Ich habe in der Endlos-Nacht ${st.treffer} Häuser zum Leuchten gebracht. Schaffst du mehr?`;
  try { if (navigator.share) { await navigator.share({ title: 'Schornstein-Post', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert. Schick ihn weiter!'); } catch { toast(url, 5000); }
}

// ---------------------------------------------------------------- Steuerung: ziehen = lenken, Knopf = werfen, Elster antippen
let finger = null; const tasten = new Set();
cv.addEventListener('pointerdown', (e) => {
  if (!st || pausiert || ansicht !== 'flug') return;
  Ton.wach(); e.preventDefault();
  const x = e.clientX / S.k + ui.kam, y = (e.clientY - S.dy) / S.k;
  if (E.elsterNah(st, x, y)) { tippWunsch = { x, y }; return; }
  if (finger) return;
  finger = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: st.s.zx, sy: st.s.zy, t: performance.now(), weg: 0 };
  if (st.typen === 1 && modus === 'level' && lvl === 1) wurfWunsch = 0;
  try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
});
cv.addEventListener('pointermove', (e) => {
  if (!finger || e.pointerId !== finger.id || !st) return;
  finger.weg = Math.max(finger.weg, Math.hypot(e.clientX - finger.x, e.clientY - finger.y));
  const g = E.grenzen(st), f = 1.35 / S.k; let zx = finger.sx + (e.clientX - finger.x) * f, zy = finger.sy + (e.clientY - finger.y) * f;
  const cx = Math.min(g.x1, Math.max(g.x0, zx)), cy = Math.min(g.y1, Math.max(g.y0, zy));
  if (cx !== zx) { finger.x = e.clientX; finger.sx = cx; } if (cy !== zy) { finger.y = e.clientY; finger.sy = cy; }   // am Rand nachführen
  st.s.zx = cx; st.s.zy = cy;
});
const los = (e) => {
  if (!finger || e.pointerId !== finger.id) return;
  if (e.type === 'pointerup' && st && st.typen === 1 && !(modus === 'level' && lvl === 1) && finger.weg < 12 && performance.now() - finger.t < 260) wurfWunsch = 0;
  finger = null;
};
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, (e) => e.preventDefault(), { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
const PFEIL = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'h', w: 'h', arrowdown: 't', s: 't' };
window.addEventListener('keydown', (e) => {
  if (ansicht !== 'flug' || !st || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase();
  if (PFEIL[k]) { tasten.add(PFEIL[k]); e.preventDefault(); } else if (['1', '2', '3'].includes(k) && !e.repeat) wurfWunsch = Number(k) - 1; else if (k === ' ' && !e.repeat) { e.preventDefault(); if (st.typen === 1) wurfWunsch = 0; } else if ((k === 'p' || k === 'escape') && !e.repeat) pause();
});
window.addEventListener('keyup', (e) => tasten.delete(PFEIL[e.key.toLowerCase()]));
window.addEventListener('blur', () => tasten.clear());

// ---------------------------------------------------------------- Schleife
let letzte = performance.now(), rest = 0;
function takt(q, ein, leise) { E.schritt(q, ein); if (q.ev.length) ereignisse(q, leise); }
function bildlauf(jetzt) {
  requestAnimationFrame(bildlauf);
  const dt = Math.min(0.05, (jetzt - letzte) / 1000); letzte = jetzt;
  const q = st || (demo && demo.st); if (!q) return;
  if (ui.stoss > 0) ui.stoss = Math.max(0, ui.stoss - dt * 5);
  if (demo && !st && ansicht !== 'flug') {
    rest += dt; let n = 0; while (rest >= E.DT && n++ < 4) { rest -= E.DT; takt(demo.st, demo.bot(demo.st), true); if (demo.st.phase === 'ende') { demoStart(); break; } }
    const d = demo.st; Object.assign(ui, { kam: d.kam, v: null, hilfe: false, haeuser: d.ziele.filter((z) => z.art === 'haus'), schnee: 0, einflug: 0, rueck: true, links: false, tempo: d.v, gross: 1, tier: save.tier, spur: save.spur });
    S.zeichne(d, ui, dt); return;
  }
  if (!st) return;
  if (rueck) {
    rueck.t += dt; const u = Math.min(1, rueck.t / rueck.dauer), w = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; ui.kam = rueck.von * (1 - w);
    const n = ui.haeuser.filter((z) => z.bedient && z.x > ui.kam + S.W * 0.4).length; if (n > rueck.gezaehlt) { K.zahl(rueck.gezaehlt); rueck.gezaehlt = n; }
    st.s.y += (352 - st.s.y) * dt * 3; st.s.x += (S.W * 0.62 - st.s.x) * dt * 3; for (const z of st.ziele) if (z.bedient && z.licht < 1) z.licht = Math.min(1, z.licht + dt);
    Object.assign(ui, { rueck: true, links: true, v: null, tempo: -900, einflug: 0, gross: 0.86 }); S.zeichne(st, ui, dt);
    if (u >= 1) karteZeigen(); return;
  }
  if (!pausiert && st.phase !== 'ende') {
    if (tasten.size) { const g = E.grenzen(st), d = 300 * dt; if (tasten.has('l')) st.s.zx -= d; if (tasten.has('r')) st.s.zx += d; if (tasten.has('h')) st.s.zy -= d; if (tasten.has('t')) st.s.zy += d; st.s.zx = Math.min(g.x1, Math.max(g.x0, st.s.zx)); st.s.zy = Math.min(g.y1, Math.max(g.y0, st.s.zy)); }
    rest += dt; let n = 0;
    while (rest >= E.DT && n++ < 4) { rest -= E.DT; const ein = window.__post.auto ? window.__post.auto(st) : { wurf: wurfWunsch, tipp: tippWunsch }; wurfWunsch = tippWunsch = null; takt(st, ein, false); if (!st || st.phase === 'ende') break; }
    if (n > 4) rest = 0; if (!st) return;
    if (einflug > 0) einflug = Math.max(0, einflug - dt / 0.9); if (schnee > 0) schnee -= dt;
    v = st.phase === 'flug' ? E.vorhersage(st) : null;
    if (modus === 'endlos') ui.haeuser = st.ziele.filter((z) => z.art === 'haus');
  }
  Object.assign(ui, { kam: st.kam, v, hilfe: save.hilfe, schnee, einflug, rueck: false, links: st.phase === 'baum' && st.s.vx < -30, tempo: pausiert ? 0 : st.phase === 'baum' ? 0 : st.v, gross: 1, tier: save.tier, spur: save.spur });
  S.zeichne(st, ui, pausiert ? 0 : dt); hud();
}

// ---------------------------------------------------------------- Pause und Schalter
function pause() { if (!st || pausiert || rueck || st.phase === 'ende' || $('ende').open) return; pausiert = true; finger = null; Ton.musikStopp(); schalter(); $('pause').showModal(); }
function weiter() { if ($('pause').open) $('pause').close(); pausiert = false; letzte = performance.now(); rest = 0; Ton.musikStart(); }
function schalter() { for (const [id, k] of [['swMusik', 'musik'], ['swKlang', 'klang'], ['swHilfe', 'hilfe']]) $(id).setAttribute('aria-checked', String(save[k])); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ansicht === 'flug' && st && !pausiert) pause(); Ton.musikStopp(); } else if (ansicht !== 'flug' && klickDa) Ton.musikStart(); });
let klickDa = false;
document.addEventListener('click', (e) => { Ton.wach(); if (!klickDa) { klickDa = true; Ton.musikStart(); } if (e.target.closest('button') && !e.target.closest('#knoepfe')) K.klick(); });

$('btnStart').addEventListener('click', () => starte('level', E.freigeschaltet(save)));
$('btnKalender').addEventListener('click', kalender); $('btnEndlos').addEventListener('click', () => starte('endlos')); $('btnStall').addEventListener('click', stall);
for (const b of document.querySelectorAll('.zurueck')) b.addEventListener('click', menue);
$('btnPause').addEventListener('click', pause); $('btnWeiter').addEventListener('click', weiter);
$('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); }); $('ende').addEventListener('cancel', (e) => { e.preventDefault(); menue(); });
$('btnNeu').addEventListener('click', () => $('neu').close());
$('btnNochmalP').addEventListener('click', () => starte(modus, lvl)); $('btnMenueP').addEventListener('click', () => { menue(); Ton.musikStart(); });
$('btnNaechstes').addEventListener('click', () => starte('level', Math.min(E.LEVELS, lvl + 1))); $('btnNochmal').addEventListener('click', () => starte(modus, lvl));
$('btnMenue').addEventListener('click', menue); $('btnTeilen').addEventListener('click', teilen);
$('btnKonto').addEventListener('click', () => { try { window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } });
$('swMusik').addEventListener('click', () => { save.musik = !save.musik; Ton.setMusik(save.musik, false); schalter(); sichern(); });
$('swKlang').addEventListener('click', () => { save.klang = !save.klang; Ton.setKlang(save.klang); schalter(); sichern(); });
$('swHilfe').addEventListener('click', () => { save.hilfe = !save.hilfe; schalter(); sichern(); });

Ton.setMusik(save.musik, false); Ton.setKlang(save.klang);
groesse(); menue(); lade(IMMER); requestAnimationFrame(bildlauf);
document.body.classList.add('ready');
// Für Tests
window.__post = { auto: null, get st() { return st; }, get save() { return save; }, get ansicht() { return ansicht; }, get rueck() { return rueck; }, get demo() { return demo; }, E, S, ui, starte, menue, karteZeigen, takt: (n, bot) => { for (let i = 0; i < n && st && st.phase !== 'ende'; i++) takt(st, bot ? bot(st) : {}, false); } };
