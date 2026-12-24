// Ausgestochen! – Ablauf: Menü, Backbuch, Tagesteig, Album, Backstube (ausrollen, ausstechen, kneten), Ofen, Verzieren, Verpacken, Karten, Steuerung, Speichern, Teilen.
import * as E from './engine.js';
import { Szene, formBild, klemme } from './szene.js';
import { Deko, verziert } from './deko.js';
import { adresse, bild, lade, FERTIG } from './bilder.js';
import * as Ton from './ton.js';

const $ = (id) => document.getElementById(id), { K } = Ton, TAU = Math.PI * 2;
const KEY = 'ausgestochen.v1', ALBUM = 'ausgestochen-album', Q = new URLSearchParams(location.search), HIER = 'https://playsaal.com/spiele/ausgestochen';
const SCHNELL = Q.has('schnell');                        // nur für Tests: kein Ton, keine Wartezeiten
const fmt = (n) => Math.round(n).toLocaleString('de-DE'), tagText = (s) => `${String(s).slice(6)}.${String(s).slice(4, 6)}.`;
if (SCHNELL) Ton.stummTest();

// ---------------------------------------------------------------- Spielstand
let save = E.ladeStand((() => { try { return localStorage.getItem(KEY); } catch { return null; } })());
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat oder voll */ } };
let album = []; try { const a = JSON.parse(localStorage.getItem(ALBUM)); if (Array.isArray(a)) album = a.filter((x) => x && typeof x.b === 'string' && x.b.startsWith('data:image/')).slice(0, 12); } catch { album = []; }
function insAlbum(eintrag) { album.unshift(eintrag); album = album.slice(0, 12); while (album.length) { try { localStorage.setItem(ALBUM, JSON.stringify(album)); return; } catch { album.pop(); } } }
const sterneSumme = () => Object.values(save.sterne).reduce((a, v) => a + E.sternZahl(v), 0), fertige = () => Object.keys(save.sterne).length;
const HEUTE = E.tagesSeed(), formen = () => E.BESTELLUNGEN.slice(0, E.freigeschaltet(save)).map((b) => b.neu).filter(Boolean), dekoFrei = () => new Set(E.DEKO.filter(([, , ab]) => save.gebacken >= ab).map(([id]) => id));
const ZIEL = (() => { const t = parseInt(Q.get('t'), 10), p = parseInt(Q.get('p'), 10); return t > 20251201 && t < 21000000 && p > 0 && p < 100 ? { seed: t, p } : null; })();   // Herausforderung per Link: Tagesteig vom Tag t, p Plätzchen geschafft

// ---------------------------------------------------------------- Zustand
const cv = $('cv'), S = Szene(cv), z = { phase: 'menu', st: null, girlande: [], kekse: [] };
S.ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
let st = null, modus = 'bestellung', nr = 1, lauf = {}, pausiert = false, ansicht = 'menu', D = null, foto = null, fotoTitel = '', suche = null, tippSuche = null, wichtelSuche = null, wichtel = 0, tipps = 0, nichts = false, backen = '', katzePlan = [];
const warte = (s) => new Promise((r) => setTimeout(r, SCHNELL ? 0 : s * 1000));

// ---------------------------------------------------------------- Ansichten und Maße
const SEITEN = ['menu', 'werk', 'ofen', 'deko', 'buch', 'album'];
function zeige(a) { ansicht = a; for (const s of SEITEN) $(s).hidden = s !== a; $('btnPause').hidden = !['werk', 'ofen', 'deko'].includes(a); messen(); }
const kasten = (id) => { const r = $(id).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
function messen() {
  if (ansicht === 'werk') { S.r.feld = kasten('pFeld'); S.r.blech = kasten('pBlech'); S.r.kunde = kasten('pKunde'); }
  if (ansicht === 'ofen') S.r.ofen = kasten('pOfen');
  if (ansicht === 'menu') { const r = kasten('pMenue'), u = document.querySelector('.unten').getBoundingClientRect(), neben = u.left > S.w * 0.4; S.r.menue = { oben: r.y + 4, unten: neben ? S.h - 14 : Math.min(r.y + r.h, u.top) + 2, x0: 0, x1: neben ? u.left - 6 : S.w }; }
  if (ansicht === 'deko' && D) { const r = kasten('pDeko'), k = Math.min(r.w, r.h); D.x = r.x + (r.w - k) / 2; D.y = r.y + (r.h - k) / 2; if (Math.abs(k - D.kante) > 1) D.groesse(k, S.dpr); }
}
function groesse() { S.groesse(); z.leisteH = 0; $('leiste').style.minHeight = ''; messen(); if (st && ansicht === 'werk') { if (z.phase === 'stechen') S.teigNeu(st.teig); else S.sicht(st.teig); if (z.rollen) pinHeim(); } if (ansicht === 'menu') girlande(); }
addEventListener('resize', groesse);
let toastT = 0; function toast(t, ms = 2600) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms); }
let bannerT = 0; function banner(t, u = '', ms = 1900) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.textContent = t; if (u) { const s = document.createElement('small'); s.textContent = u; b.append(s); } b.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(() => { b.hidden = true; }, SCHNELL ? 30 : ms); }
const zuDialoge = () => { for (const d of ['neu', 'pause', 'ende', 'schau']) if ($(d).open) $(d).close(); };
for (const im of document.querySelectorAll('img[data-bild]')) im.src = adresse(im.dataset.bild);

// ---------------------------------------------------------------- Menü
function menue() {
  zuDialoge(); lauf = {}; st = z.st = null; D = z.deko = null; z.phase = 'menu'; z.katze = null; pausiert = false; suche = tippSuche = null; S.leeren(); S.teigWeg(); $('banner').hidden = true;
  const frei = E.freigeschaltet(save), n = fertige(); zeige('menu');
  $('btnStart').querySelector('b').textContent = n ? 'Weiterbacken' : 'Los geht’s!'; $('startUnter').textContent = `Bestellung ${frei} · ${E.KUNDEN[(frei - 1) % E.KUNDEN.length][1]}`;
  $('buchInfo').textContent = `${n} von 24`; $('tagInfo').textContent = save.tage[HEUTE] ? `Heute: ${save.tage[HEUTE]} Stück` : `Heute: ${E.MEHRZAHL[E.tagesForm(HEUTE)]}`; $('btnTag').querySelector('img').src = adresse('keks-' + E.tagesForm(HEUTE)); $('albumInfo').textContent = album.length ? `${album.length} ${album.length === 1 ? 'Foto' : 'Fotos'}` : 'Noch leer';
  $('rang').textContent = save.gebacken ? `${E.rang(save.gebacken)} · ${fmt(save.gebacken)} Plätzchen` : '';
  const f = $('ziel'); f.hidden = !ZIEL; if (ZIEL) { f.innerHTML = `Herausforderung: Passen bei dir mehr als ${ZIEL.p} ${E.MEHRZAHL[E.tagesForm(ZIEL.seed)]} auf den Teig?<button type="button">Annehmen</button>`; f.querySelector('button').addEventListener('click', () => starte('tagesteig', ZIEL.seed)); }
  messen(); girlande();
}
let girlandeNr = 0;
async function girlande() {
  const dies = ++girlandeNr, hat = formen(), n = klemme(Math.floor((S.r.menue.x1 - S.r.menue.x0) / 118) + 1, 4, 9), l = [...hat.slice(-n)]; for (const f of ['herz', 'tanne', 'stern', 'mann', 'glocke', 'flocke', 'mond', 'haus', 'rentier']) if (l.length < n && !l.includes(f)) l.push(f);
  if (z.girlande.map((g) => g.form).join() !== l.join()) z.girlande = l.map((form) => ({ form, bild: null }));
  await lade([...l.map((f) => 'keks-' + f), 'linse', 'kirsche', 'mandel']); if (dies !== girlandeNr) return; const alles = new Set(E.DEKO.map((d) => d[0]));
  z.girlande.forEach((g, i) => { if (!g.bild) try { g.bild = verziert(g.form, Math.round(150 * S.dpr), 911 + i * 77 + g.form.length * 13, alles); } catch { /* dann eben ohne Guss */ } });
}
function buch() {
  zeige('buch'); $('buchSterne').textContent = `${sterneSumme()} von 72 ★`; const frei = E.freigeschaltet(save), box = $('seiten'); box.innerHTML = '';
  ['Erste Plätzchen', 'Für flinke Finger', 'Mit Schoko und Nuss', 'Meisterstücke'].forEach((name, s) => {
    const h = document.createElement('h3'), r = document.createElement('div'); let summe = 0; r.className = 'seite';
    for (let n = s * 6 + 1; n <= s * 6 + 6; n++) {
      const b = document.createElement('button'), B = E.BESTELLUNGEN[n - 1], v = save.sterne[n] || 0, k = E.sternZahl(v), anzahl = B.formen.reduce((a, f) => a + f[1], 0); summe += k; b.type = 'button'; b.disabled = n > frei; if (n === frei && !v) b.className = 'dran';
      b.innerHTML = `<b>${n}</b><img alt="" src="${adresse('keks-' + (B.neu || B.formen[0][0]))}"><span class="st">${'★'.repeat(k)}<i>${'★'.repeat(3 - k)}</i></span><small>${anzahl} Plätzchen</small>`;
      b.setAttribute('aria-label', `Bestellung ${n}, ${anzahl} Plätzchen${v ? `, ${k} von 3 Sternen` : b.disabled ? ', noch zu' : ', als Nächstes dran'}`); b.addEventListener('click', () => starte('bestellung', n)); r.append(b);
    }
    h.innerHTML = `<span>${name}</span><span>${summe}/18 ★</span>`; box.append(h, r);
  });
}
function albumZeigen() {
  zeige('album'); const box = $('fotos'); box.innerHTML = ''; if (!album.length) { box.innerHTML = '<p>Hier landen die Fotos deiner verzierten Plätzchen. Back einfach los!</p>'; return; }
  album.forEach((a) => { const b = document.createElement('button'), im = new Image(); b.type = 'button'; im.src = a.b; im.alt = ''; b.append(im, document.createTextNode(a.n || 'Plätzchen')); b.addEventListener('click', () => { $('schauBild').src = a.b; $('schauTitel').textContent = a.n || ''; foto = blobAus(a.b); fotoTitel = 'Schau mal, meine Plätzchen!'; $('schau').showModal(); }); box.append(b); });
}

// ---------------------------------------------------------------- Neues erklären (einmal je Neuheit)
const NEUES = {
  stechen: ['keks-stern', 'Form auf den Teig!', 'Schieb die Form mit dem Finger. Ist der Rand grün, tippe auf „Ausstechen!“'],
  drehen: ['keks-herz', 'Förmchen, dreh dich!', 'Mit den Pfeilen drehst du die Form. Dicht an dicht passt mehr auf den Teig.'],
  kneten: ['nudelholz', 'Nichts passt mehr?', 'Knete die Reste und roll sie neu aus. Den Stern „Alles aus einem Teig“ gibt es dann aber nicht.'],
  backen: ['ofen', 'Ab in den Ofen!', 'Hol die Plätzchen heraus, wenn sie goldgelb sind. Nicht zu früh und nicht zu spät!'],
  verzieren: ['guss-weiss', 'Jetzt wird verziert!', 'Antippen macht Guss aufs Plätzchen, Ziehen malt Linien. Dann noch Streusel drüber!'],
  katze: ['katze-kopf', 'Achtung, Naschkatze!', 'Kommt die Pfote, dann tipp sie schnell an. Sonst ist ein Plätzchen weg!'],
  biss: ['katze-keks', 'Hier hat wer genascht!', 'Dem Teig fehlt ein Stück. Such für jede Form den besten Platz.'],
  mandel: ['mandel', 'Mandeln im Teig', 'Auf einer Mandel lässt sich nicht ausstechen. Schieb die Formen darum herum.'],
  schoko: ['keks-katze', 'Halb hell, halb Schoko', 'Braune Plätzchen kommen aus dem Schokoteig, helle aus dem hellen.'],
  tag: ['wichtel-winkt', 'Der Tagesteig', 'Jeden Tag eine Form und ein Teig. Wie viele passen drauf? Der Wichtel spielt mit!']
};
function erklaere(id) {
  return new Promise((fertig) => {
    if (!NEUES[id] || save.gesehen.includes(id) || SCHNELL && !Q.has('karten')) { fertig(); return; }
    const [b, titel, text] = NEUES[id]; $('neuBild').src = adresse(b); $('neuTitel').textContent = titel; $('neuText').textContent = text; pausiert = true; fingerWeg(); $('neu').showModal();
    $('neu').addEventListener('close', () => { save.gesehen.push(id); sichern(); pausiert = false; fertig(); }, { once: true });
  });
}

// ---------------------------------------------------------------- Start und Ausrollen
async function starte(m, n) {
  Ton.wach(); fingerWeg(); zuDialoge(); const dies = lauf = {}; modus = m; nr = n; D = z.deko = null; S.leeren(); S.teigWeg(); suche = tippSuche = null; nichts = false; backen = ''; foto = null;
  st = z.st = m === 'tagesteig' ? E.neuerTagesteig(n) : E.neueBestellung(n); z.kunde = m === 'tagesteig' ? null : st.kunde[0]; z.kundeFroh = 0; z.katze = null; z.tipp = null; z.stech = null; tipps = 2; pausiert = true; wichtel = 0; wichtelSuche = m === 'tagesteig' ? { gen: E.wichtelGen(n), fertig: (x) => { wichtel = x; chip(); } } : null;
  const b = st.b; katzePlan = b ? Array.from({ length: b.katze }, (_, i) => Math.round((i + 1) * st.plaetze.length / (b.katze + 1.4))) : [];
  z.phase = 'rollen'; z.leisteH = 0; zeige('werk'); $('pKunde').style.visibility = z.kunde ? '' : 'hidden'; rollenStart(false); chip();
  const namen = m === 'tagesteig' ? [st.form] : [...new Set(st.plaetze.map((p) => p.form))];
  await lade(['tisch', 'teig', 'nudelholz', 'blech', 'mandel', ...(z.kunde ? [z.kunde] : []), ...namen.map((f) => 'roh-' + f)]); if (lauf !== dies) return;
  pausiert = false; if (m === 'tagesteig') await erklaere('tag'); if (lauf !== dies) return; Ton.musikStart();
  banner(m === 'tagesteig' ? `Tagesteig ${tagText(n)}` : `Bestellung ${n}`, m === 'tagesteig' ? `Wie viele ${E.MEHRZAHL[st.form]} passen drauf?` : `${st.kunde[1]} wünscht sich ${st.plaetze.length} Plätzchen`);
  lade([...namen.map((f) => 'keks-' + f), 'kueche', 'ofen', 'pfote', 'katze-kopf', 'dose', 'dose-offen', 'wichtel-jubelt', ...E.DEKO.map((d) => d[0])]);
}
const pinHeim = () => { const F = S.r.feld; z.rollen.pin = { x: F.x + F.w / 2, y: F.y + F.h * 0.3, w: 0 }; };
function rollenStart(kurz) { S.sicht(st.teig); z.phase = 'rollen'; z.rollen = { p: 0, weg: S.r.feld.h * (kurz ? 1.25 : 2), auto: 0, hand: modus === 'bestellung' && nr === 1 && !kurz, t: 0 }; pinHeim(); griffe(false, 'Wisch rauf und runter: Teig ausrollen!'); }
function griffe(an, text = '') { $('hinweis').hidden = !text; $('hinweis').textContent = text; $('formen').hidden = !an || modus === 'tagesteig'; $('griffe').hidden = !an; for (const b of ['btnKneten', 'btnTipp']) $(b).hidden = !an; if (an && modus === 'tagesteig') $('btnTipp').hidden = true; $('leiste').style.minHeight = an || !z.leisteH ? '' : z.leisteH + 'px'; if (an) z.leisteH = $('leiste').offsetHeight; messen(); }
function rolle(weg, x, y) {
  const r = z.rollen; if (!r || r.p >= 1) return; r.p = Math.min(1, r.p + weg / r.weg); r.hand = false; r.klang = (r.klang || 0) + weg; if (r.klang > 26) { r.klang = 0; K.rolle(klemme(weg / 26, 0.3, 1)); if (Math.random() < 0.5) S.mehl(x + (Math.random() - 0.5) * S.r.feld.w * 0.7, y + 12, 3, 30); }
  if (r.p >= 1) ausgerollt();
}
async function ausgerollt() {
  const dies = lauf; fingerWeg(); K.flach(); S.teigNeu(st.teig); z.phase = 'stechen'; S.mehl(S.r.feld.x + S.r.feld.w / 2, S.r.feld.y + S.r.feld.h / 2, 16, 150); formenBauen(); griffe(true); S.teigNeu(st.teig); stechStart(); knetKnopf(); pruefeRest();
  if (modus !== 'bestellung' || st.runde > 1) return; const b = st.b; await erklaere(nr === 1 ? 'stechen' : nr === 2 ? 'drehen' : b.teig.schoko ? 'schoko' : b.teig.mandeln ? 'mandel' : b.teig.loecher ? 'biss' : ''); if (lauf === dies && nr === 1 && !save.sterne[1]) z.stechHand = { t: 0 };
}

// ---------------------------------------------------------------- Ausstechen
const offenVon = (f, s) => st.plaetze.filter((p) => !p.da && p.form === f && p.sorte === s).length, fertigBestellt = () => modus === 'bestellung' && !E.offen(st);
let auswahl = [];
function formenBauen() {
  auswahl = E.auswahl(st).map((a) => ({ ...a })); const box = $('formen'); box.innerHTML = '';
  auswahl.forEach((a, i) => {
    const b = document.createElement('button'), n = modus === 'tagesteig' ? 0 : offenVon(a.form, a.sorte); b.type = 'button'; b.append(formBild(a.form, a.sorte)); if (modus !== 'tagesteig') { const c = document.createElement('b'); c.textContent = n || '✓'; b.append(c); if (!n) b.className = fertigBestellt() ? 'voll2' : 'satt'; }
    b.setAttribute('aria-label', `${E.FORMEN[a.form].name}${a.sorte === 2 ? ' aus Schokoteig' : ''}${n ? `, noch ${n}` : ''}`); b.setAttribute('aria-pressed', String(z.stech && z.stech.form === a.form && z.stech.sorte === a.sorte)); b.addEventListener('click', () => { waehle(i); K.greif(); }); box.append(b);
  });
  const o = $('btnStich'); o.classList.toggle('ofen', fertigBestellt()); o.firstElementChild.textContent = fertigBestellt() ? 'Ab in den Ofen!' : 'Ausstechen!';
}
function waehle(i) { const a = auswahl[i], s = z.stech; if (!a) return; if (s && s.drueckt) { s.danach = [a.form, a.sorte]; return; } if (s) { s.form = a.form; s.sorte = a.sorte; s.ruhe = false; } z.tipp = null; [...$('formen').children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); pruefe(); }
function stechStart() { const V = S.V, a = auswahl.find((x) => modus === 'tagesteig' || offenVon(x.form, x.sorte)) || auswahl[0]; z.stech = { form: a.form, sorte: a.sorte, r: 0, w: 0, wz: 0, x: (V.x0 + V.x1) / 2, y: (V.y0 + V.y1) / 2, ok: false, druck: 0, da: true, ruhe: false }; waehle(auswahl.indexOf(a)); }
// Bestellte Formen achten auf die Sorte, Extra-Plätzchen dürfen aus jedem Teig sein
const sorteVon = (s) => fertigBestellt() ? 0 : s.sorte;
function pruefe() { const s = z.stech; if (!s || !st) return; s.rast = E.einrasten(st.teig, s.form, s.r, s.x, s.y, sorteVon(s)); s.ok = !!s.rast; }
function drehe(n) { const s = z.stech; if (!s || z.phase !== 'stechen' || pausiert || s.drueckt) return; s.r = (s.r + n + 48) % 24; s.wz += n * TAU / 24; s.ruhe = false; K.dreh(); pruefe(); }
function schiebe(x, y) { const s = z.stech, V = S.V; if (!s || s.drueckt || !Number.isFinite(x + y)) return; s.x = klemme(x, V.x0 + 14, V.x1 - 14); s.y = klemme(y, V.y0 + 14, V.y1 - 16); s.ruhe = false; pruefe(); }
function stechen() {
  const s = z.stech; if (z.phase !== 'stechen' || pausiert || !s || s.drueckt) return; z.stechHand = null; if (s.hopp) { schiebe(s.hopp.x, s.hopp.y); s.hopp = null; } pruefe();
  if (modus === 'bestellung' && !fertigBestellt() && !offenVon(s.form, s.sorte)) { K.leer(); toast(`${E.FORMEN[s.form].name}: schon genug auf dem Blech.`, 1800); return; }
  if (fertigBestellt() && st.extra.length >= E.EXTRA_MAX) { K.leer(); toast('Das Blech ist voll. Ab in den Ofen!'); return; }
  if (!s.ok) { s.wackel = 0.4; s.ruhe = false; s.fehl = (s.fehl || 0) + 1; if (s.fehl === 2) toast('Schieb die Form auf vollen Teig. Grüner Rand heißt: passt!'); K.passtNicht(); try { navigator.vibrate?.(30); } catch { /* egal */ } return; }
  s.fehl = 0; s.danach = null; s.drueckt = { t: 0, x: s.x, y: s.y, r: s.r, zx: s.rast.x, zy: s.rast.y, tat: false };
}
function schnitt() {
  const s = z.stech, d = s.drueckt, r = { x: d.zx, y: d.zy }, e = E.stich(st, s.form, d.r, r.x, r.y, sorteVon(s)); if (!e) return; const form = s.form, [X, Y] = S.zuBild(r.x, r.y), k = S.V.k, i = e.art === 'extra' ? st.plaetze.length + e.platz : e.art === 'tag' ? st.fertig.length - 1 : e.platz, ziel = e.art === 'extra' ? st.extra[e.platz] : e.art === 'tag' ? null : st.plaetze[e.platz];
  S.teigSchnitt(); z.tipp = null; K.stich(st.modus === 'tagesteig' ? st.fertig.length - 1 : st.plaetze.filter((p) => p.da).length - 1 + st.extra.length); S.mehl(X, Y, 9, 40 * k); try { navigator.vibrate?.(14); } catch { /* egal */ }
  S.flug.push({ form, sorte: e.sorte, platz: i, von: { x: X, y: Y, s: k, w: s.r > 12 ? s.r * TAU / 24 - TAU : s.r * TAU / 24 }, nach: (q) => S.platzMitte(q, i), hoch: 46, t: 0, d: SCHNELL ? 0.01 : 0.52, an: () => { K.blech(); if (ziel) ziel.t = S.t; const m = S.platzMitte(z, i); if (m) S.funken(m.mx, m.my, 7, undefined, 90); z.kundeFroh = 0.8; } });
  K.flug(); s.ruhe = true; if (e.art === 'extra') S.text(X, Y - 30 * k, 'Extra!', '#ffd21c', 26);
  if (e.art === 'bestellt' && e.fertig) setTimeout(alleDa, SCHNELL ? 0 : 560);
  if (modus !== 'tagesteig') { formenBauen(); let j = auswahl.findIndex((x) => x.form === s.form && x.sorte === s.sorte); if (!fertigBestellt() && !offenVon(s.form, s.sorte)) j = auswahl.findIndex((x) => offenVon(x.form, x.sorte)); if (j >= 0) { s.form = auswahl[j].form; s.sorte = auswahl[j].sorte; [...$('formen').children].forEach((b, l) => b.setAttribute('aria-pressed', String(l === j))); } }
  chip(); knetKnopf(); pruefe(); pruefeRest();
}
function alleDa() { if (!st || z.phase !== 'stechen') return; K.voll(); z.kundeFroh = 1.8; const R = S.r.blech; S.funken(R.x + R.w / 2, R.y + R.h / 2, 26, undefined, 220); banner('Alles drauf!', 'Noch Teig übrig? Tipp auf die Form für Extra-Plätzchen.', 2600); }
function chip() {
  const c = $('chip'); c.hidden = modus === 'bestellung' && st.runde < 2; c.innerHTML = modus === 'tagesteig' ? `Du: <b>${st.fertig.length}</b>${wichtel ? ` · Wichtel: <b>${wichtel}</b>` : ''}` : `${st.runde}. Teig`;
}
// Passt von den fehlenden Formen noch eine? Läuft nebenher, damit nichts ruckelt
function pruefeRest() {
  nichts = false; knetKnopf(); if (fertigBestellt()) { suche = null; return; }
  suche = { gen: E.nochMoeglichGen(st), fertig: (w) => { if (w) return; nichts = true; if (modus === 'tagesteig') { const dies = lauf; setTimeout(() => { if (lauf === dies) tagFertig(); }, SCHNELL ? 0 : 1300); banner('Voll!', 'Mehr passt nicht drauf.'); return; } knetKnopf(); K.naja(); banner('Nichts passt mehr!', 'Knete die Reste neu aus.'); erklaere('kneten'); } };
}
function knetKnopf() {
  const b = $('btnKneten'), tag = modus === 'tagesteig'; b.classList.toggle('ruft', nichts && !tag); b.lastElementChild.textContent = tag ? 'Fertig' : 'Reste kneten'; b.firstElementChild.src = adresse(tag ? 'dose' : 'nudelholz'); b.classList.toggle('dose', tag); b.disabled = !st.stiche && !nichts;
  $('tippText').textContent = tipps ? `Tipp (${tipps})` : 'Tipp'; $('btnTipp').disabled = !tipps || fertigBestellt();
}
let sicher = 0;
function knete() {
  if (z.phase !== 'stechen' || pausiert || z.stech.drueckt) return;
  if (!nichts && !fertigBestellt() && performance.now() > sicher) { sicher = performance.now() + 3500; K.leer(); toast(modus === 'tagesteig' ? 'Da passt noch was drauf! Zum Aufhören noch mal tippen.' : 'Da passt noch was drauf! Zum Kneten noch mal tippen.'); return; }
  if (modus === 'tagesteig') { tagFertig(); return; }
  sicher = 0; fingerWeg(); $('toast').hidden = true; suche = tippSuche = null; z.tipp = null; z.stech = null; z.stechHand = null; E.neuKneten(st); z.phase = 'kneten'; z.kneten = { u: 0, neu: st.teig }; nichts = false; griffe(false, 'Reste verkneten …'); K.kneten(); chip();
}
function tippe() { if (z.phase !== 'stechen' || pausiert || !tipps || tippSuche || !z.stech || fertigBestellt()) return; const s = z.stech; tipps--; knetKnopf(); tippSuche = { gen: E.tippGen(st, s.form, s.sorte), fertig: (w) => { if (!w) { toast(`${E.FORMEN[s.form].name} passt gerade nirgends.`); tipps++; knetKnopf(); return; } if (z.stech !== s) return; z.tipp = { form: s.form, ...w, t: 0 }; let d = (w.r - s.r + 36) % 24 - 12; s.r = w.r; s.wz += d * TAU / 24; K.tipp(); pruefe(); } }; }

// ---------------------------------------------------------------- Naschkatze
function katzeKommt() {
  const da = st.plaetze.map((p, i) => p.da && !S.flug.some((f) => f.platz === i) ? i : -1).filter((i) => i >= 0); if (!da.length) return false; const i = da[Math.floor(Math.random() * da.length)], m = S.platzMitte(z, i), re = S.w < S.h * 1.1, R = S.r.blech; if (!m) return false;
  z.katze = { an: true, t: 0, platz: i, seite: re ? 1 : -1, kopf: 0, greif: 0, weg: 0, zx: m.mx, zy: m.my, ky: re ? R.y + R.h + 74 : Math.min(S.h - 80, m.my + 104), dauer: 2.9 - 0.7 * (nr / 24) }; K.miau(); return true;
}
function katzeTakt(dt) {
  const k = z.katze; if (!k) { if (katzePlan.length && z.phase === 'stechen' && !fertigBestellt() && !S.flug.length && !z.stech?.drueckt && st.plaetze.filter((p) => p.da).length >= katzePlan[0]) { katzePlan.warte = (katzePlan.warte ?? 0.9) - dt; if (katzePlan.warte <= 0) { katzePlan.warte = undefined; const dies = lauf; if (!save.gesehen.includes('katze') && !(SCHNELL && !Q.has('karten'))) { erklaere('katze').then(() => { if (lauf === dies) { if (katzeKommt()) katzePlan.shift(); } }); return; } if (katzeKommt()) katzePlan.shift(); } } return; }
  k.t += dt; if (k.weg > 0) { k.weg += dt / 0.55; if (k.weg >= 1) z.katze = null; return; }
  if (z.phase !== 'stechen' || fertigBestellt()) { k.weg = 0.01; return; }
  k.kopf = Math.min(1, k.t / 0.45); const m = S.platzMitte(z, k.platz); if (m) { k.zx = m.mx; k.zy = m.my; } if (k.t > 0.9) k.greif = Math.min(1, (k.t - 0.9) / k.dauer);
  if (k.greif >= 1) { const p = st.plaetze[k.platz]; if (p.da) { k.beute = { form: p.form, sorte: p.da, s: m ? m.s : 0.5 }; p.da = 0; st.fertigRunde = 0; K.schnapp(); setTimeout(K.knuspern, 420); S.text(k.zx, k.zy + 40, 'Stibitzt!', '#ffb3a0', 26); formenBauen(); if (!z.stech?.drueckt) waehle(auswahl.findIndex((a) => a.form === p.form && a.sorte === p.sorte)); pruefeRest(); } k.weg = 0.01; }
}
function katzeTreffer(x, y) { const k = z.katze; if (!k || k.weg) return false; const o = S.katzeOrt(k), re = k.seite > 0; if (Math.hypot(x - o.kopf.x, y - o.kopf.y) > o.kopf.r + 14 && !(o.pfote && Math.abs(y - o.pfote.y) < 48 && (re ? x > o.pfote.x - 44 : x < o.pfote.x + 44))) return false; k.weg = 0.01; K.husch(); S.herzen(o.kopf.x - (re ? 30 : -30), o.kopf.y - 20, 5); S.text(S.w / 2, k.zy + 74, 'Husch, husch!', '#ffffff', 30); return true; }

// ---------------------------------------------------------------- Ofen
const kekseListe = (stand) => (st.modus === 'tagesteig' ? st.fertig.map((form) => ({ form, sorte: 1 })) : [...st.plaetze.map((p) => ({ form: p.form, sorte: p.da })), ...st.extra.map((e) => ({ form: e.form, sorte: e.sorte }))]).map((p) => ({ ...p, stand }));
async function zumOfen() {
  if (z.phase !== 'stechen' || !fertigBestellt() || S.flug.length) return; const dies = lauf, R = { ...S.r.blech }; suche = tippSuche = null; z.katze = null; z.kekse = kekseListe(0); const w = E.ofen(nr); z.ofen = { t: 0, braun: 0, offen: 1, drin: false, laeuft: false, w, blech: { von: R, u: 0 } };
  await lade(['ofen', 'kueche', ...z.kekse.map((p) => 'keks-' + p.form)]); if (lauf !== dies) return; fingerWeg(); z.phase = 'ofen'; zeige('ofen'); $('btnRaus').disabled = true; $('btnRaus').classList.remove('jetzt'); const u = $('uhr').children; u[0].style.width = w.gold / w.dunkel * 100 + '%'; u[1].style.width = w.fenster / w.dunkel * 100 + '%'; u[3].style.left = '0%';
  K.ofenAuf(); z.ofen.hinein = true; await erklaere('backen');
}
function ofenTakt(dt) {
  const o = z.ofen, O = S.ofenOrt(); if (o.hinein) { o.blech.u = Math.min(1, o.blech.u + dt / (SCHNELL ? 0.05 : 0.75)); if (o.blech.u >= 1) { o.hinein = false; o.blech = null; o.drin = true; K.ofenZu(); o.zu = true; } return; }
  if (o.zu && o.offen > 0) { o.offen = Math.max(0, o.offen - dt / 0.35); if (!o.offen) { o.laeuft = true; $('btnRaus').disabled = false; } }
  if (o.laeuft) {
    const alt = o.t; o.t += dt; o.braun = E.braeune(o.w, o.t); $('uhr').children[3].style.left = Math.min(100, o.t / o.w.dunkel * 100) + '%'; if (Math.floor(alt * 2) !== Math.floor(o.t * 2)) K.tick(o.t > o.w.gold);
    if (alt < o.w.gold && o.t >= o.w.gold) { K.ping(); $('btnRaus').classList.add('jetzt'); } if (o.t > o.w.gold + o.w.fenster) $('btnRaus').classList.remove('jetzt');
    if (Math.random() < dt * (o.braun > 1.05 ? 16 : 3)) S.dampf(O.fx + O.fw / 2, O.fy + 6, 1, o.braun > 1.05 ? '96,82,74' : '255,255,255', o.braun > 1.05 ? 1.3 : 0.8);
    if (o.t > o.w.dunkel + 0.5) raus();
  }
  if (o.heraus) { o.offen = Math.min(1, o.offen + dt / 0.2); o.blech.u = Math.max(0, o.blech.u - dt / (SCHNELL ? 0.05 : 0.7)); }
}
async function raus() {
  const o = z.ofen, dies = lauf; if (z.phase !== 'ofen' || !o || !o.laeuft || pausiert) return; o.laeuft = false; $('btnRaus').disabled = true; $('btnRaus').classList.remove('jetzt'); backen = E.backErgebnis(o.w, o.t); o.braun = backen === 'gold' ? 1 : backen === 'blass' ? klemme(o.braun, 0.4, 0.8) : klemme(o.braun, 1.35, 1.9); K.ofenAuf(); if (backen === 'dunkel') K.zisch();
  const g = Math.min(S.w * 0.9, S.h * 0.5, 460); o.drin = false; o.blech = { von: { x: (S.w - g) / 2, y: (S.h - g) / 2, w: g, h: g }, u: 1 }; o.heraus = true; await warte(0.72); if (lauf !== dies) return;
  if (backen === 'gold') { K.gold(); S.funken(S.w / 2, S.h / 2, 40, undefined, 300); banner('Goldgelb!', 'Genau richtig', 1500); } else { K.naja(); banner(backen === 'blass' ? 'Noch etwas blass' : 'Ganz schön knusprig', backen === 'blass' ? 'Beim nächsten Mal kurz warten' : 'Beim nächsten Mal schneller raus', 1700); if (backen === 'dunkel') S.dampf(S.w / 2, S.h / 2 - 60, 14, '96,82,74', 1.6); }
  z.kundeFroh = 1; await warte(1.5); if (lauf === dies) verzieren();
}

// ---------------------------------------------------------------- Verzieren
let werkzeug = 'guss-weiss';
async function verzieren() {
  const dies = lauf, frei = dekoFrei(); await lade([...frei, 'tisch', 'wichtel-stern']); if (lauf !== dies) return; S.leeren(); const stand = z.ofen ? z.ofen.braun : 1; D = z.deko = Deko(kekseListe(stand), { kante: 300, dpr: S.dpr, blech: S.blech, faecher: S.faecher }); z.phase = 'deko'; if (!frei.has(werkzeug)) werkzeug = 'guss-weiss'; werkzeuge(); zeige('deko'); D.groesse(D.kante, S.dpr); $('btnZurueck').disabled = true;
  await erklaere('verzieren');
}
function werkzeuge() {
  const box = $('werkzeuge'), frei = dekoFrei(); box.innerHTML = '';
  for (const [id, name, ab] of E.DEKO) { const b = document.createElement('button'), da = frei.has(id); b.type = 'button'; b.innerHTML = `<img alt="" src="${adresse(id)}">${da ? '' : `<small>ab ${ab}</small>`}`; if (!da) b.className = 'zu'; b.setAttribute('aria-label', da ? name : `${name}, ab ${ab} gebackenen Plätzchen`); b.setAttribute('aria-pressed', String(id === werkzeug)); b.addEventListener('click', () => { if (!da) { K.leer(); toast(`${name}: noch ${ab - save.gebacken} Plätzchen backen!`); return; } werkzeug = id; for (const x of box.children) x.setAttribute('aria-pressed', String(x === b)); }); box.append(b); }
}
const klang = (n) => { if (n && K[n]) K[n](); };
function dekoFertig() {
  if (z.phase !== 'deko' || !D) return; if (D.leer()) { D.zauber(E.zufall(nr * 7 + save.gebacken), dekoFrei()); } K.foto(); const name = modus === 'tagesteig' ? 'Tagesteig' : st.kunde[1]; fotoMachen(modus === 'tagesteig' ? 'Mein Tagesteig' : `Für ${name}`); insAlbum({ d: HEUTE, n: `${name}, ${tagText(HEUTE)}`, b: klein }); packen();
}
let klein = '';
function fotoMachen(titel) { const g = D.foto(1080, titel, bild('tisch')), k = D.foto(360, '', bild('tisch')); klein = k.toDataURL('image/jpeg', 0.84); foto = null; fotoTitel = titel; g.toBlob((b) => { foto = b; }, 'image/jpeg', 0.88); }
async function packen() {
  const dies = lauf, l = D.kekse.map((k, i) => ({ bild: D.einzeln(i), k, von: D.punkt(k.mx, k.my) })), s0 = D.kante / D.feld; z.phase = 'packen'; z.packen = { zu: false, froh: 0, stoss: 0 }; for (const s of ['werk', 'ofen', 'deko']) $(s).hidden = true; $('btnPause').hidden = true; S.leeren(); const O = S.doseOrt(); await lade(['dose', 'dose-offen', 'wichtel-jubelt', 'tisch', ...(z.kunde ? [z.kunde] : [])]); if (lauf !== dies) return;
  l.forEach((p, i) => { const g = 118 * p.k.s * s0; S.flug.push({ bild: p.bild, bw: g, bh: g, von: { x: p.von[0], y: p.von[1], s: 1, w: 0 }, nach: () => ({ x: O.x + O.w * 0.14 + (i % 3 - 1) * 14, y: O.y - O.w * 0.12, s: 0.42, w: (i % 2 ? 1 : -1) * 1.2 }), hoch: 90, t: SCHNELL ? 0 : -0.15 - i * 0.14, d: SCHNELL ? 0.01 : 0.55, an: () => { K.indose(i); z.packen.stoss = 1; } }); });
  await warte(0.9 + l.length * 0.14); if (lauf !== dies) return; z.packen.zu = true; z.packen.stoss = 1; K.deckel(); S.funken(O.x, O.y, 30, undefined, 260); await warte(0.35); if (lauf !== dies) return; z.packen.froh = 0.01; K.jubel(); S.konfetti(70); S.herzen(S.w / 2 - 90, O.y - 120, 8); await warte(1.9); if (lauf === dies) karte();
}

// ---------------------------------------------------------------- Karten
function karte() {
  const [da, gold, eins] = E.sterneFuer(st, backen), alt = save.sterne[nr] || 0, neu = (da ? 1 : 0) | (gold ? 2 : 0) | (eins ? 4 : 0), n = st.plaetze.length + st.extra.length, vorher = save.gebacken, frei = E.freigeschaltet(save), a = E.ausbeute(st), k = (da ? 1 : 0) + (gold ? 1 : 0) + (eins ? 1 : 0);
  save.sterne[nr] = alt | neu; save.gebacken += n; save.spiele++; sichern();
  $('endeFoto').src = klein; $('endeKunde').hidden = false; $('endeKunde').src = adresse(st.kunde[0]); $('endeTitel').textContent = nr === 24 && !alt ? 'Frohe Weihnachten!' : k === 3 ? 'Perfekt gebacken!' : k === 2 ? 'Richtig lecker!' : 'Geliefert!';
  $('endeText').textContent = `${n} Plätzchen für ${st.kunde[1]}, ${a}\u00a0% vom Teig genutzt.`;
  $('endSterne').hidden = false; $('endSterne').innerHTML = [['Alles geliefert', da], [gold ? 'Goldgelb gebacken' : `Goldgelb backen (war ${backen === 'blass' ? 'zu blass' : 'zu dunkel'})`, gold], [eins ? 'Alles aus einem Teig' : 'Alles aus einem Teig schaffen', eins]].map(([t, an], i) => `<li class="${an ? 'an' : ''}" style="--i:${i}">${t}</li>`).join('');
  const deko = E.DEKO.find(([, , ab]) => ab > vorher && ab <= save.gebacken), rang = E.rang(save.gebacken) !== E.rang(vorher), form = nr === frei && nr < 24 && !alt ? E.BESTELLUNGEN[nr].neu : null, T = deko ? [deko[0], `Neu zum Verzieren: ${deko[1]}!`] : rang ? ['wichtel-jubelt', `Neuer Titel: ${E.rang(save.gebacken)}!`] : form ? ['keks-' + form, `Neue Form: ${E.FORMEN[form].name}!`] : null; $('tuer').hidden = !T; if (T) { $('tuerBild').src = adresse(T[0]); $('tuerText').textContent = T[1]; }
  knoepfe(nr < 24, k === 3); fertigKlang(k);
}
function knoepfe(weiter, voll) { $('btnNaechstes').hidden = !weiter; $('btnNochmal').className = weiter ? 'zweit' : 'los'; $('btnNochmal').innerHTML = weiter ? (voll ? 'Nochmal' : 'Nochmal für alle Sterne') : '<b>Nochmal</b>'; let konto = false; try { const P = window.PlaySaal; konto = !!(P && P.hostOk && !P.user() && save.spiele >= 4 && save.spiele % 4 === 0); } catch { konto = false; } $('kontoBox').hidden = !konto; }
function fertigKlang(k) { $('ende').showModal(); $('ende').scrollTop = 0; K.fanfare(Math.max(1, k)); if (k === 3) { setTimeout(K.jubel, 700); S.konfetti(60); } }
async function tagFertig() {
  if (modus !== 'tagesteig' || !st || z.phase !== 'stechen' || !st.fertig.length) return; const dies = lauf, n = st.fertig.length, namen = E.MEHRZAHL[st.form], alt = save.tage[nr] || 0, vorher = save.gebacken; $('toast').hidden = true; suche = null; z.stech = null; z.phase = 'tagEnde'; if (wichtelSuche) { wichtel = E.durch(wichtelSuche.gen); wichtelSuche = null; }
  await lade(['keks-' + st.form, ...dekoFrei()]); if (lauf !== dies) return; const sieg = n > wichtel;
  D = Deko(kekseListe(1), { kante: 300, dpr: S.dpr, blech: S.blech, faecher: S.faecher }); D.zauber(E.zufall(nr), dekoFrei()); fotoMachen(`${n} ${namen} aus einem Teig`); D = null;
  save.tage[nr] = Math.max(alt, n); save.gebacken += n; save.spiele++; if (sieg && nr === HEUTE && save.siegTag !== nr) { save.siege++; save.siegTag = nr; } sichern();
  $('endeFoto').src = klein; $('endeKunde').hidden = false; $('endeKunde').src = adresse(sieg ? 'wichtel-jubelt' : 'wichtel-winkt'); $('endeTitel').textContent = sieg ? 'Wichtel geschlagen!' : n === wichtel ? 'Gleichstand!' : n > wichtel - 3 ? 'Knapp daneben!' : 'Weiter üben!';
  $('endeText').textContent = `${n} ${namen} hast du ausgestochen, der Wichtel ${wichtel}.` + (ZIEL && ZIEL.seed === nr ? (n > ZIEL.p ? ` Herausforderung geschlagen: ${ZIEL.p} waren vorgelegt!` : ` Für die Herausforderung brauchst du ${ZIEL.p + 1}.`) : alt && n > alt ? ' Besser als vorhin!' : sieg && save.siege > 1 ? ` Schon ${save.siege} Tage gewonnen!` : ' Morgen gibt es neuen Teig.');
  $('endSterne').hidden = true; const deko = E.DEKO.find(([, , ab]) => ab > vorher && ab <= save.gebacken); $('tuer').hidden = !deko; if (deko) { $('tuerBild').src = adresse(deko[0]); $('tuerText').textContent = `Neu zum Verzieren: ${deko[1]}!`; } knoepfe(false, true); fertigKlang(sieg ? 3 : 1);
}

// ---------------------------------------------------------------- Teilen
function blobAus(d) { const [kopf, b] = d.split(','), roh = atob(b), u = new Uint8Array(roh.length); for (let i = 0; i < roh.length; i++) u[i] = roh.charCodeAt(i); return new Blob([u], { type: kopf.slice(5, kopf.indexOf(';')) }); }
async function teilen() {
  const tag = modus === 'tagesteig' && st && !$('schau').open, p = tag ? st.fertig.length : 0, url = tag ? `${HIER}?t=${nr}&p=${p}` : HIER, text = tag ? `Tagesteig vom ${tagText(nr)}: Bei mir passen ${p} ${E.MEHRZAHL[st.form]} drauf. Stichst du mich aus?` : 'Schau mal, meine Plätzchen! Backst du auch welche?';
  try { const f = foto && new File([foto], 'plaetzchen.jpg', { type: 'image/jpeg' }); if (f && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Ausgestochen!', text: `${text} ${url}` }); return; } if (navigator.share) { await navigator.share({ title: 'Ausgestochen!', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  if (foto) { const a = document.createElement('a'); a.href = URL.createObjectURL(foto); a.download = 'plaetzchen.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast(foto ? 'Foto gespeichert, Link kopiert.' : 'Link kopiert. Schick ihn weiter!'); } catch { toast(url, 5000); }
}

// ---------------------------------------------------------------- Steuerung
const finger = new Map(); let zug = null;
// Beginnt eine neue Phase oder geht eine Karte auf, zählt ein noch liegender Finger nicht mehr: Er gehört zur alten Bewegung
function fingerWeg() { finger.clear(); zug = null; haltAus(); if (D && D.halt) D.los(true); }
cv.addEventListener('pointerdown', (e) => {
  if (pausiert || !st) return; e.preventDefault(); Ton.wach(); const x = e.clientX, y = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
  if (z.phase === 'stechen' && katzeTreffer(x, y)) return; finger.set(e.pointerId, { x, y });
  if (z.phase === 'rollen') { zug = { id: e.pointerId, x, y, weg: 0, t: performance.now() }; return; }
  if (z.phase === 'deko' && D && finger.size === 1) { zug = { id: e.pointerId }; const [a, b] = D.ort(x, y); klang(D.an(a, b, werkzeug)); return; }
  if (z.phase !== 'stechen' || !z.stech || z.stech.drueckt) return; const s = z.stech;
  if (finger.size === 2) { const [a, b] = [...finger.values()]; zug = { zwei: true, w: Math.atan2(b.y - a.y, b.x - a.x), n: 0 }; return; }
  if (finger.size === 1) zug = { id: e.pointerId, x, y, sx: s.x, sy: s.y, weg: 0, t: performance.now() }; z.stechHand = null;
});
cv.addEventListener('pointermove', (e) => {
  const f = finger.get(e.pointerId); if (!f || pausiert || !st) return; const x = e.clientX, y = e.clientY, dy = y - f.y, dx = x - f.x; f.x = x; f.y = y; if (!zug) return;
  if (z.phase === 'rollen') { const r = z.rollen, F = S.r.feld; if (!r) return; zug.weg += Math.abs(dy) + Math.abs(dx); r.pin.y = klemme(y, F.y + 10, F.y + F.h - 6); r.pin.x = F.x + F.w / 2 + klemme((x - F.x - F.w / 2) * 0.35, -40, 40); r.pin.w = klemme(dx * 0.01, -0.1, 0.1); rolle(Math.abs(dy) + Math.abs(dx) * 0.35, r.pin.x, r.pin.y); return; }
  if (z.phase === 'deko' && D) { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; let k = ''; for (const q of l.length ? l : [e]) { const [a, b] = D.ort(q.clientX, q.clientY); k = D.zieh(a, b) || k; } if (k && performance.now() > (zug.klang || 0)) { zug.klang = performance.now() + 85; klang(k); } return; }
  if (z.phase !== 'stechen' || !z.stech || z.stech.drueckt) return;
  if (zug.zwei) { if (finger.size < 2) return; const [a, b] = [...finger.values()]; let w = Math.atan2(b.y - a.y, b.x - a.x) - zug.w; while (w > Math.PI) w -= TAU; while (w < -Math.PI) w += TAU; const n = Math.round(w / (TAU / 24)); if (n !== zug.n) { drehe(n - zug.n); zug.n = n; } return; }
  if (e.pointerId !== zug.id) return; zug.weg = Math.max(zug.weg, Math.hypot(x - zug.x, y - zug.y)); if (zug.weg < 5) return; const V = S.V, zx = zug.sx + (x - zug.x) / V.k, zy = zug.sy + (y - zug.y) / V.k; schiebe(zx, zy); if (z.stech.x !== zx) { zug.x = x; zug.sx = z.stech.x; } if (z.stech.y !== zy) { zug.y = y; zug.sy = z.stech.y; }
});
const los = (e) => {
  if (!finger.has(e.pointerId)) return; finger.delete(e.pointerId); const g = zug; if (z.phase === 'deko' && D) { if (g && g.id === e.pointerId) { klang(D.los(e.type !== 'pointerup')); $('btnZurueck').disabled = D.leer(); zug = null; } return; }
  if (!g) return; if (g.zwei) { if (!finger.size) zug = null; return; } if (e.pointerId !== g.id) return; zug = null; if (e.type !== 'pointerup' || pausiert || !st) return;
  if (z.phase === 'rollen' && z.rollen && g.weg < 8) z.rollen.auto = Math.min(1.2, z.rollen.auto + 0.36);
  if (z.phase === 'stechen' && z.stech && !z.stech.drueckt && g.weg < 9 && performance.now() - g.t < 420) { const [cx, cy] = S.zuZelle(e.clientX, e.clientY), s = z.stech; if (E.maske(s.form, s.r) && Math.hypot(cx - s.x, cy - s.y) < 50) stechen(); else s.hopp = { x: cx, y: cy }; }
};
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, (e) => e.preventDefault(), { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
cv.addEventListener('wheel', (e) => { if (z.phase === 'stechen') { e.preventDefault(); const t = performance.now(); if (t > (cv.rad || 0)) { cv.rad = t + 60; drehe(e.deltaY > 0 ? 1 : -1); } } }, { passive: false });
// Drehknöpfe: antippen = 15 Grad, halten = weiterdrehen
let halt = 0; const haltAus = () => { clearTimeout(halt); clearInterval(halt); halt = 0; };
for (const [id, n] of [['btnLinks', -1], ['btnRechts', 1]]) { $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); Ton.wach(); drehe(n); haltAus(); halt = setTimeout(() => { halt = setInterval(() => drehe(n), 85); }, 330); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(t, haltAus); $(id).addEventListener('click', (e) => { if (e.detail === 0) drehe(n); }); $(id).addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); }
$('btnStich').addEventListener('click', () => { if (fertigBestellt()) zumOfen(); else stechen(); }); $('btnKneten').addEventListener('click', knete); $('btnTipp').addEventListener('click', tippe); $('btnRaus').addEventListener('click', raus);
$('btnZurueck').addEventListener('click', () => { if (D && D.zurueck()) K.zurueck(); $('btnZurueck').disabled = !D || D.leer(); });
$('btnWichtel').addEventListener('click', () => { if (!D || z.phase !== 'deko') return; if (D.zauber(Math.random, dekoFrei())) { K.zauber(); for (const k of D.kekse) { const [x, y] = D.punkt(k.mx, k.my); S.funken(x, y, 7, undefined, 110); } $('btnZurueck').disabled = false; } else { K.leer(); toast('Alle Plätzchen sind schon verziert.'); } });
$('btnFertig').addEventListener('click', dekoFertig);
const tasten = new Set(), PFEIL = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
addEventListener('keydown', (e) => {
  if (!st || document.querySelector('dialog[open]') || !['werk', 'ofen', 'deko'].includes(ansicht)) return; const k = e.key.toLowerCase(); if (k === 'p' || k === 'escape') { if (!e.repeat) pause(); return; }
  if (PFEIL[k]) { tasten.add(k); e.preventDefault(); return; } if (z.phase === 'rollen' && k === ' ') { e.preventDefault(); z.rollen.auto = Math.min(1.2, z.rollen.auto + 0.36); return; }
  if (z.phase === 'ofen' && (k === ' ' || k === 'enter')) { if (!e.repeat && e.target.tagName !== 'BUTTON') raus(); return; } if (z.phase !== 'stechen') return;
  if (k === 'q') drehe(-1); else if (k === 'e') drehe(1); else if (k === ' ' && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); stechen(); } else if (/^[1-9]$/.test(k)) waehle(Number(k) - 1); else if (k === 'k' && !e.repeat) knete(); else if (k === 't' && !e.repeat) tippe(); else if (k === 'enter' && fertigBestellt() && e.target.tagName !== 'BUTTON') zumOfen();
});
addEventListener('keyup', (e) => tasten.delete(e.key.toLowerCase())); addEventListener('blur', () => { tasten.clear(); haltAus(); });

// ---------------------------------------------------------------- Schleife
let letzte = performance.now();
function sucheTakt(s, ms) { const bis = performance.now() + ms; do { const r = s.gen.next(); if (r.done) return r; } while (performance.now() < bis); return null; }
function takt(dt) {
  if (z.kundeFroh > 0) z.kundeFroh -= dt; const s = z.stech;
  if (wichtelSuche) { const r = sucheTakt(wichtelSuche, 4); if (r) { const f = wichtelSuche.fertig; wichtelSuche = null; f(r.value); } }
  if (z.phase === 'rollen' && z.rollen) {
    const r = z.rollen, F = S.r.feld; r.t += dt; r.pin.w *= 1 - Math.min(1, dt * 6); if (tasten.size) r.auto = Math.max(r.auto, 0.06);
    if (r.auto > 0) { const w = Math.min(r.auto, dt * 0.85); r.auto -= w; r.pin.y = F.y + F.h * (0.5 - 0.3 * Math.cos(r.t * 7)); rolle(w * r.weg, r.pin.x, r.pin.y); } else if (r.hand && r.t > 0.9) r.pin.y = F.y + F.h * (0.5 - 0.22 * Math.cos((r.t - 0.9) * 2.6)); if (r.p < 1 && window.__back.auto) rolle(dt * r.weg * 4, r.pin.x, r.pin.y);
  } else if (z.phase === 'kneten') { const k = z.kneten; k.u += dt / (SCHNELL ? 0.05 : 1.15); if (k.u > 0.4 && !k.puff) { k.puff = 1; const F = S.r.feld; S.mehl(F.x + F.w / 2, F.y + F.h / 2, 18, 90); } if (k.u >= 1) { rollenStart(true); if (st.zugabe) toast('Etwas frischer Teig kam dazu.'); } }
  else if (z.phase === 'stechen' && s) {
    s.w += (s.wz - s.w) * Math.min(1, dt * 20); if (tasten.size && !s.drueckt) { let dx = 0, dy = 0; for (const k of tasten) { dx += PFEIL[k][0]; dy += PFEIL[k][1]; } if (dx || dy) schiebe(s.x + dx * dt * 130, s.y + dy * dt * 130); }
    if (s.hopp) { const h = s.hopp, u = Math.min(1, dt * 16); schiebe(s.x + (h.x - s.x) * u, s.y + (h.y - s.y) * u); if (Math.hypot(h.x - s.x, h.y - s.y) < 1.5 || zug) s.hopp = null; else if (s.x === s.xa && s.y === s.ya) s.hopp = null; s.xa = s.x; s.ya = s.y; }
    if (s.wackel > 0) s.wackel -= dt;
    if (s.drueckt) { const d = s.drueckt; d.t += dt / (SCHNELL ? 0.02 : 0.27); const u = Math.min(1, d.t * 2.6); s.x = d.x + (d.zx - d.x) * u; s.y = d.y + (d.zy - d.y) * u; s.druck = Math.sin(Math.min(1, d.t) * Math.PI); if (!d.tat && d.t >= 0.5) { d.tat = true; schnitt(); } if (d.t >= 1) { const w = s.danach; s.drueckt = s.danach = null; s.druck = 0; if (w) waehle(auswahl.findIndex((a) => a.form === w[0] && a.sorte === w[1])); pruefe(); } }
    if (z.tipp && (z.tipp.t += dt) > 9) z.tipp = null; if (z.stechHand) { const h = z.stechHand; h.t += dt; const u = Math.min(1, h.t / 1.1), [X, Y] = S.zuBild(s.x, s.y); h.x = X + (1 - u) * 90; h.y = Y + (1 - u) * 90; h.a = h.t > 3.2 ? 0 : 1; if (h.t > 5) h.t = 0; }
    if (suche) { const r = sucheTakt(suche, 5); if (r) { const f = suche.fertig; suche = null; f(r.value); } } if (tippSuche) { const r = sucheTakt(tippSuche, 7); if (r) { const f = tippSuche.fertig; tippSuche = null; f(r.value); } }
    katzeTakt(dt);
  } else if (z.phase === 'ofen') ofenTakt(dt);
  else if (z.phase === 'packen' && z.packen) { const p = z.packen; if (p.froh) p.froh += dt; if (p.stoss > 0) p.stoss = Math.max(0, p.stoss - dt * 5); }
  if (z.katze && z.phase !== 'stechen') katzeTakt(dt);
}
function bildlauf(jetzt) {
  requestAnimationFrame(bildlauf); const dt = Math.min(0.05, Math.max(0, (jetzt - letzte) / 1000)); letzte = jetzt; if (ansicht === 'buch' || ansicht === 'album') return;
  if (!pausiert) takt(dt); const s = z.stech, x0 = s && s.wackel > 0 ? Math.sin(s.wackel * 48) * 3.4 : 0; if (x0) s.x += x0; S.zeichne(z, pausiert ? 0 : dt); if (x0) s.x -= x0;
}

// ---------------------------------------------------------------- Pause, Schalter, Knöpfe
function pause() { if (!st || pausiert || $('ende').open || z.phase === 'packen' || z.phase === 'tagEnde') return; pausiert = true; fingerWeg(); Ton.musikStopp(); schalter(); $('pause').showModal(); }
function weiter() { if ($('pause').open) $('pause').close(); pausiert = false; letzte = performance.now(); Ton.musikStart(); }
function schalter() { for (const [id, k] of [['swMusik', 'musik'], ['swKlang', 'klang']]) $(id).setAttribute('aria-checked', String(save[k])); }
let klickDa = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (st && !pausiert) pause(); Ton.musikStopp(); } else if (!st && klickDa) Ton.musikStart(); });
document.addEventListener('click', (e) => { Ton.wach(); if (!klickDa) { klickDa = true; Ton.musikStart(); } if (e.target.closest('button') && !e.target.closest('#griffe,#formen')) K.klick(); });
$('btnStart').addEventListener('click', () => starte('bestellung', E.freigeschaltet(save))); $('btnBuch').addEventListener('click', buch); $('btnTag').addEventListener('click', () => starte('tagesteig', HEUTE)); $('btnAlbum').addEventListener('click', albumZeigen);
for (const b of document.querySelectorAll('.zurueck')) b.addEventListener('click', menue);
$('btnPause').addEventListener('click', pause); $('btnWeiter').addEventListener('click', weiter); $('pause').addEventListener('cancel', (e) => { e.preventDefault(); weiter(); }); $('ende').addEventListener('cancel', (e) => { e.preventDefault(); menue(); });
$('btnNeu').addEventListener('click', () => $('neu').close()); $('btnNochmalP').addEventListener('click', () => starte(modus, nr)); $('btnMenueP').addEventListener('click', () => { menue(); Ton.musikStart(); });
$('btnNaechstes').addEventListener('click', () => starte('bestellung', Math.min(24, nr + 1))); $('btnNochmal').addEventListener('click', () => starte(modus, nr)); $('btnMenue').addEventListener('click', menue); $('btnTeilen').addEventListener('click', teilen); $('btnSchauTeilen').addEventListener('click', teilen); $('btnSchauZu').addEventListener('click', () => $('schau').close());
$('btnKonto').addEventListener('click', () => { try { window.PlaySaal.anmelden({}); } catch { /* Konten nicht verfügbar */ } });
$('swMusik').addEventListener('click', () => { save.musik = !save.musik; Ton.setMusik(save.musik, false); schalter(); sichern(); }); $('swKlang').addEventListener('click', () => { save.klang = !save.klang; Ton.setKlang(save.klang); schalter(); sichern(); });

// Für Tests
window.__back = { auto: false, get st() { return st; }, get save() { return save; }, get album() { return album; }, get ansicht() { return ansicht; }, get D() { return D; }, get backen() { return backen; }, get nichts() { return nichts; }, get tipps() { return tipps; }, E, S, z, starte, menue, schiebe, drehe, stechen, knete, tippe, zumOfen, raus, dekoFertig, katzeKommt, karte, pruefe, waehle: (f, s = 0) => waehle(auswahl.findIndex((a) => a.form === f && (!s || !a.sorte || a.sorte === s))), fertig: FERTIG };
Ton.setMusik(save.musik, false); Ton.setKlang(save.klang);
S.groesse(); menue(); lade(['kueche', 'wichtel-winkt', 'katze-keks', 'tisch', 'teig', 'nudelholz', 'blech']); requestAnimationFrame(bildlauf); document.body.classList.add('ready');
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (ansicht === 'menu') { messen(); } });
