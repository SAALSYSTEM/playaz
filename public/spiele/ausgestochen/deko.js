// Ausgestochen! – Verzieren: Guss auftragen, Linien spritzen, streuen, belegen, rückgängig, „Wichtel hilft“, Foto.
// Alles liegt auf einem quadratischen Blech mit 360 Einheiten Kante; gemerkt werden die Handgriffe, daraus lässt sich das Bild jederzeit neu malen.
import { FORMEN } from './engine.js';
import { bild } from './bilder.js';
import { pfad, keks, leinwand, klemme, feder } from './szene.js';

const TAU = Math.PI * 2, INNEN = 3.4;                                  // so weit bleibt der goldene Rand frei
export const GUSS = { weiss: ['#fffdf7', '#cdbba2', '#ffffff'], rosa: ['#ff9cc3', '#cf4f83', '#ffe9f3'], gruen: ['#74c653', '#357f25', '#dcf8ca'] };
const BUNT = ['#ff4040', '#ffd21c', '#3fa9ff', '#5fc13c', '#ff86bd', '#ffffff', '#ff9200'], GROSS = { kirsche: 17, mandel: 20, linse: 14.5 };
const pruef = leinwand(1, 1).getContext('2d');
export const inForm = (form, x, y) => pruef.isPointInPath(pfad(form), x, y);

// kante = Blechkante in Bildpunkten, dpr = Gerätepixel
export function Deko(liste, { kante = 344, dpr = 2, blech = null, feld = 360, faecher }) {
  const D = { kekse: [], ops: [], kante, x: 0, y: 0, strich: null, halt: null, blase: [], feld };
  let q = 1, deko, maske, tmp, glas = new Map();
  // ---- Aufstellung: jedes Plätzchen mittig in seinem Fach, leicht gedreht
  const F = faecher ? faecher(liste.length, { x: 0, y: 0, w: feld, h: feld }, [0.058, 0.058]) : [{ x: feld / 2, y: feld / 2, s: feld / 116 }];
  D.kekse = liste.map((p, i) => { const f = F[i], [bx, by, bw, bh] = FORMEN[p.form].bild, s = f.s * (faecher ? 0.97 : 1), w = faecher ? ((i * 7919) % 13 - 6) * 0.012 : 0, mx = bx + bw / 2, my = by + bh / 2, co = Math.cos(w), si = Math.sin(w); return { ...p, s, w, mx: f.x, my: f.y, x: f.x - (mx * co - my * si) * s, y: f.y - (mx * si + my * co) * s }; });
  const lage = (d, k) => { d.translate(k.x, k.y); d.rotate(k.w); d.scale(k.s, k.s); return pfad(k.form); };
  const hin = (k, lx, ly) => { const co = Math.cos(k.w), si = Math.sin(k.w); return [k.x + (lx * co - ly * si) * k.s, k.y + (lx * si + ly * co) * k.s]; }, her = (k, x, y) => { const dx = (x - k.x) / k.s, dy = (y - k.y) / k.s, co = Math.cos(k.w), si = Math.sin(k.w); return [dx * co + dy * si, -dx * si + dy * co]; };
  const worauf = (x, y) => D.kekse.findIndex((k) => Math.abs(x - k.mx) < 60 * k.s && Math.abs(y - k.my) < 60 * k.s && inForm(k.form, ...her(k, x, y)));
  D.worauf = worauf; D.hin = hin;

  const neu = (e) => { e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.globalAlpha = 1; e.clearRect(0, 0, e.canvas.width, e.canvas.height); e.setTransform(q, 0, 0, q, 0, 0); return e; };
  D.groesse = (kante2, dpr2 = dpr) => {
    D.kante = kante2; q = kante2 / feld * dpr2; const n = Math.round(feld * q); deko = leinwand(n, n); maske = leinwand(n, n); tmp = leinwand(n, n); glas = new Map(); const e = neu(maske.getContext('2d'));
    for (const k of D.kekse) { e.save(); const p = lage(e, k); e.fillStyle = '#000'; e.fill(p); e.globalCompositeOperation = 'destination-out'; e.lineWidth = INNEN * 2; e.lineJoin = 'round'; e.stroke(p); e.restore(); }
    neu(deko.getContext('2d')); for (const o of D.ops) male(o);
  };

  // ---- Glänzender Guss über das ganze Plätzchen
  function glasur(i, f) {
    const key = i + f; if (glas.has(key)) return glas.get(key);
    const k = D.kekse[i], g = Math.ceil(118 * k.s * q), a = leinwand(g, g), d = a.getContext('2d'), z = leinwand(g, g), e = z.getContext('2d'), u = k.s * q, [hell, dunkel, licht] = GUSS[f];
    d.translate(g / 2 - k.mx * q, g / 2 - k.my * q); d.scale(q, q); d.save(); const p = lage(d, k); d.fillStyle = hell; d.lineJoin = 'round'; d.fill(p); d.globalCompositeOperation = 'destination-out'; d.lineWidth = INNEN * 2; d.stroke(p); d.restore(); d.setTransform(1, 0, 0, 1, 0, 0);
    e.fillStyle = '#000'; e.fillRect(0, 0, g, g); e.globalCompositeOperation = 'destination-out'; e.drawImage(a, 0, 0);
    d.globalCompositeOperation = 'source-atop'; const weg = g * 2; const kante2 = (farbe, bl, ox, oy) => { d.shadowColor = farbe; d.shadowBlur = bl * u; d.shadowOffsetX = weg + ox * u; d.shadowOffsetY = oy * u; d.drawImage(z, -weg, 0); };
    kante2(dunkel, 6.5, -2.4, -3.2); kante2(licht, 3, 2.2, 2.6); d.shadowColor = 'transparent';
    const v = d.createLinearGradient(0, 0, g, g); v.addColorStop(0.18, 'rgba(255,255,255,.34)'); v.addColorStop(0.45, 'rgba(255,255,255,0)'); d.fillStyle = v; d.fillRect(0, 0, g, g); glas.set(key, a); return a;
  }
  // ---- Einzelne Handgriffe: g = Guss, s = Linie oder Tupfen, p = Streusel, b = Belag
  function linie(d, o, ziel = tmp) {
    const e = ziel.getContext('2d'), P = o.p, b = o.b || 6.4, [hell, dunkel, licht] = GUSS[o.f]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); }
    const n = ziel.width, bx = klemme(Math.floor((x0 - b - 4) * q), 0, n - 1), by = klemme(Math.floor((y0 - b - 4) * q), 0, n - 1), bw = klemme(Math.ceil((x1 - x0 + 2 * b + 8) * q), 1, n - bx), bh = klemme(Math.ceil((y1 - y0 + 2 * b + 8) * q), 1, n - by);
    e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.clearRect(bx, by, bw, bh); e.save(); e.beginPath(); e.rect(bx, by, bw, bh); e.clip(); e.setTransform(q, 0, 0, q, 0, 0);
    const weg = () => { e.beginPath(); e.moveTo(P[0], P[1]); if (P.length < 4) e.lineTo(P[0] + 0.02, P[1]); else { for (let i = 2; i < P.length - 2; i += 2) e.quadraticCurveTo(P[i], P[i + 1], (P[i] + P[i + 2]) / 2, (P[i + 1] + P[i + 3]) / 2); e.lineTo(P[P.length - 2], P[P.length - 1]); } }; e.lineCap = e.lineJoin = 'round';
    e.save(); e.translate(0.5, 1.5); weg(); e.strokeStyle = 'rgba(96,40,8,.38)'; e.lineWidth = b + 0.6; e.stroke(); e.restore();
    weg(); e.strokeStyle = dunkel; e.lineWidth = b; e.stroke(); e.save(); e.translate(-0.35, -0.5); weg(); e.strokeStyle = hell; e.lineWidth = b * 0.82; e.stroke(); e.translate(-b * 0.1, -b * 0.15); weg(); e.strokeStyle = licht; e.globalAlpha = 0.9; e.lineWidth = b * 0.26; e.stroke(); e.restore();
    e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'destination-in'; e.drawImage(maske, bx, by, bw, bh, bx, by, bw, bh); e.restore();
    d.save(); d.setTransform(1, 0, 0, 1, 0, 0); if (d.canvas !== deko) d.setTransform(...d.lageB); d.drawImage(ziel, bx, by, bw, bh, bx, by, bw, bh); d.restore();
  }
  function streusel(d, o) {
    for (const [x, y, w, f] of o.l) {
      d.save(); d.translate(x, y); if (o.s === 'perlen') { d.fillStyle = 'rgba(90,40,8,.35)'; d.beginPath(); d.arc(0.5, 0.9, 2.1, 0, TAU); d.fill(); const g = d.createRadialGradient(-0.7, -0.8, 0.1, 0, 0, 2.1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#dfe3ea'); g.addColorStop(1, '#8f97a5'); d.fillStyle = g; d.beginPath(); d.arc(0, 0, 2.05, 0, TAU); d.fill(); }
      else { d.rotate(w); d.lineCap = 'round'; const L = o.s === 'schoko' ? 2.8 : 2.3; const st = (farbe, b, dx, dy) => { d.strokeStyle = farbe; d.lineWidth = b; d.beginPath(); d.moveTo(-L + dx, dy); d.lineTo(L + dx, dy); d.stroke(); }; const c2 = o.s === 'schoko' ? ['#5a2f17', '#6b3a1e', '#4a2410'][f % 3] : BUNT[f % BUNT.length]; st('rgba(90,40,8,.38)', 2.5, 0.4, 0.9); st(c2, 2.3, 0, 0); st(o.s === 'schoko' ? 'rgba(255,220,190,.28)' : 'rgba(255,255,255,.55)', 0.6, 0, -0.5); }
      d.restore();
    }
  }
  function belag(d, o, s = 1) { const b = bild(o.b), g = GROSS[o.b] * o.g * s; if (!b.q) return; const w = g, h = g * b.h / b.w; d.save(); d.translate(o.x, o.y); d.fillStyle = 'rgba(80,34,6,.36)'; d.beginPath(); d.ellipse(0.7, 1.7, w * 0.5, h * 0.5, 0, 0, TAU); d.fill(); d.rotate(o.w); d.drawImage(b.q, -w / 2, -h / 2, w, h); d.restore(); }
  function male(o, d = deko.getContext('2d')) {
    if (o.a === 'g') { const a = glasur(o.i, o.f), k = D.kekse[o.i], g = a.width / q; d.save(); d.shadowColor = 'rgba(104,46,8,.5)'; d.shadowBlur = 2.2 * k.s * q; d.shadowOffsetY = 1.1 * k.s * q; d.drawImage(a, k.mx - g / 2, k.my - g / 2, g, g); d.restore(); }
    else if (o.a === 's') linie(d, o); else if (o.a === 'p') streusel(d, o); else belag(d, o);
  }
  const tu = (o) => { D.ops.push(o); male(o); };
  D.zurueck = () => { if (!D.ops.length) return false; const o = D.ops.pop(); if (o.z) while (D.ops.length && D.ops[D.ops.length - 1].z === o.z) D.ops.pop(); neu(deko.getContext('2d')); for (const x of D.ops) male(x); return true; };
  D.leer = () => !D.ops.length;

  // ---------------------------------------------------------------- Finger (Koordinaten in Blecheinheiten). Rückgabe: Klangname oder ''
  let letzteStreu = 0;
  function streue(x, y, art) { const l = []; for (let i = 0; i < 6; i++) { const w = Math.random() * TAU, r = Math.sqrt(Math.random()) * 17, a = x + Math.cos(w) * r, b = y + Math.sin(w) * r, k = worauf(a, b); if (k < 0) continue; const [lx, ly] = her(D.kekse[k], a, b), z = 1.1; if (!inForm(D.kekse[k].form, lx * z, ly * z) && !inForm(D.kekse[k].form, lx, ly - 5)) continue; l.push([a, b, Math.random() * TAU, Math.floor(Math.random() * 21)]); } if (!l.length) return ''; D.halt.l.push(...l); streusel(deko.getContext('2d'), { s: art, l }); return 'streu'; }
  D.an = (x, y, werkzeug) => {
    const [art, was] = werkzeug.includes('-') ? werkzeug.split('-') : ['belag', werkzeug]; D.halt = { art, was, x, y, x0: x, y0: y, weg: 0, l: [], w: Math.random() * TAU };
    if (art === 'guss') { D.strich = { a: 's', f: was, p: [x, y] }; return ''; } if (art === 'streu') { letzteStreu = 0; return streue(x, y, was); } return '';
  };
  D.zieh = (x, y) => {
    const h = D.halt; if (!h) return ''; h.weg += Math.hypot(x - h.x, y - h.y); const alt = [h.x, h.y]; h.x = x; h.y = y;
    if (h.art === 'guss') { const p = D.strich.p, d = Math.hypot(x - p[p.length - 2], y - p[p.length - 1]); if (d > 2.2) p.push(x, y); return d > 2.2 && worauf(x, y) >= 0 ? 'guss' : ''; }
    if (h.art === 'streu') { letzteStreu += Math.hypot(x - alt[0], y - alt[1]); if (letzteStreu > 7) { letzteStreu = 0; return streue(x, y, h.was); } } return '';
  };
  D.los = (abbruch = false) => {
    const h = D.halt; D.halt = null; if (!h) return ''; const s = D.strich; D.strich = null; if (abbruch) return '';
    if (h.art === 'guss') {
      const i = worauf(h.x0, h.y0); if (h.weg < 7) { if (i < 0) return ''; if (!D.ops.some((o) => o.a === 'g' && o.i === i)) { D.blase.push({ i, f: h.was, x: h.x0, y: h.y0, t: 0 }); D.ops.push({ a: 'g', i, f: h.was }); return 'glasur'; } tu({ a: 's', f: h.was, p: [h.x0, h.y0], b: 9 }); return 'guss'; }
      let auf = false; for (let j = 0; j < s.p.length && !auf; j += 2) auf = worauf(s.p[j], s.p[j + 1]) >= 0; if (auf) tu(s); return '';
    }
    if (h.art === 'streu') { if (h.l.length) D.ops.push({ a: 'p', s: h.was, l: h.l }); return ''; }
    const i = worauf(h.x, h.y); if (i < 0) return 'leer'; tu({ a: 'b', b: h.was, x: h.x, y: h.y, w: h.was === 'mandel' ? h.w : (h.w % 0.6) - 0.3, g: klemme(D.kekse[i].s, 0.75, 1.5) }); D.plopp = { x: h.x, y: h.y }; return 'belag';
  };

  // ---------------------------------------------------------------- Der Wichtel verziert alles, was noch nackt ist
  const kreuz = (e, y) => { const s = []; for (let i = 0, n = e.length / 2, j = n - 1; i < n; j = i++) if ((e[2 * i + 1] > y) !== (e[2 * j + 1] > y)) s.push(e[2 * i] + (y - e[2 * i + 1]) / (e[2 * j + 1] - e[2 * i + 1]) * (e[2 * j] - e[2 * i])); return s.sort((a, b) => a - b); };
  function randpunkte(form, tief, abstand) { // Umriss nach innen versetzt, gleichmäßig verteilt
    const e = FORMEN[form].ecken, n = e.length / 2, P = []; let fl = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; fl += e[2 * i] * e[2 * j + 1] - e[2 * j] * e[2 * i + 1]; } const v = fl > 0 ? 1 : -1; let rest = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = e[2 * j] - e[2 * i], dy = e[2 * j + 1] - e[2 * i + 1], l = Math.hypot(dx, dy); if (!l) continue; for (let a = rest; a < l; a += abstand) { const x = e[2 * i] + dx * a / l - dy / l * tief * v, y = e[2 * i + 1] + dy * a / l + dx / l * tief * v; if (inForm(form, x, y)) P.push([x, y]); } rest = (abstand - (l - rest) % abstand) % abstand; } return P;
  }
  D.zauber = (rnd, frei) => {
    const farben = ['weiss', 'rosa', 'gruen'].filter((f) => frei.has('guss-' + f)), z = 1 + (D.ops.length ? Math.max(0, ...D.ops.map((o) => o.z || 0)) : 0), eins = (l) => l[Math.floor(rnd() * l.length)]; let n = 0;
    const nackt = D.kekse.map((k, i) => i).filter((i) => !D.ops.some((o) => o.i === i || o.a === 'b' && worauf(o.x, o.y) === i || o.a === 's' && worauf(o.p[0], o.p[1]) === i || o.a === 'p' && worauf(o.l[0][0], o.l[0][1]) === i));
    for (const i of nackt) {
      const k = D.kekse[i], e = FORMEN[k.form].ecken, ys = e.filter((_, j) => j % 2), y0 = Math.min(...ys), y1 = Math.max(...ys), dick = klemme(5.2 * k.s, 3.6, 8), L = [], da = (f) => farben.includes(f) ? f : null;
      const zug = (P, f, b = 1) => { if (f) L.push({ a: 's', f, p: P.flatMap(([x, y]) => hin(k, x, y)), b: dick * b }); }, punkt = (x, y, f, b = 1.25) => zug([[x, y]], f, b), beide = (P, f, b) => { zug(P, f, b); zug(P.map(([x, y]) => [-x, y]), f, b); };
      const wunsch = da({ tanne: 'gruen', herz: 'rosa', stern: 'weiss', flocke: 'weiss', mond: 'weiss', stange: 'rosa', geschenk: 'rosa', stiefel: 'rosa', faeustling: 'gruen', krone: 'rosa' }[k.form]) || eins(farben), hell = wunsch !== 'weiss' ? 'weiss' : k.form === 'flocke' ? null : eins([...farben.filter((f) => f !== 'weiss'), null]);
      const guss = (f = wunsch) => L.push({ a: 'g', i, f });
      const reihen = (f, ab) => { for (let y = y0 + ab * 0.9; y < y1 - 7; y += ab) { const s = kreuz(e, y); for (let j = 0; j + 1 < s.length; j += 2) if (s[j + 1] - s[j] > 17) { const a = s[j] + 5, b = s[j + 1] - 5; zug([0, 0.25, 0.5, 0.75, 1].map((u) => [a + (b - a) * u, y + Math.sin(u * Math.PI) * 4.4 - 1]), f); } } };
      const fuell = (f, ya, yb, xa = -60, xb = 60) => { for (let y = ya; y <= yb; y += 4.8) { const s = kreuz(e, y); for (let j = 0; j + 1 < s.length; j += 2) { const a = Math.max(xa, s[j]) + 4, b = Math.min(xb, s[j + 1]) - 4; if (b > a) zug([[a, y], [b, y]], f, 7.6 * k.s / dick); } } };   // Fläche aus dichten Reihen
      const streu = (art, m, ya = y0, yb = y1) => { const l = []; for (let v = 0; v < m * 8 && l.length < m; v++) { const x = (rnd() - 0.5) * 90, y = ya + rnd() * (yb - ya); if (inForm(k.form, x, y) && inForm(k.form, x * 1.16, y * 1.16)) l.push([...hin(k, x, y), rnd() * TAU, Math.floor(rnd() * 21)]); } if (l.length) L.push({ a: 'p', s: art, l }); };
      const augen = (x, y, b = 1.5) => { punkt(-x, y, 'weiss', b); punkt(x, y, 'weiss', b); L.push({ a: 'p', s: 'schoko', l: [[...hin(k, -x + 0.6, y + 0.4), 1.5, 0], [...hin(k, x + 0.6, y + 0.4), 1.6, 0]] }); };
      const leg = (b, x, y, g = 1) => { if (frei.has(b)) L.push({ a: 'b', b, x: hin(k, x, y)[0], y: hin(k, x, y)[1], w: 0, g: klemme(k.s, 0.7, 1.5) * g }); return frei.has(b); }, bunt = 'bunt', perlen = frei.has('streu-perlen') ? 'perlen' : 'bunt';
      const tupfen = (abstand) => { for (const [x, y] of randpunkte(k.form, 9, abstand)) punkt(x, y, hell, 0.95); };
      const KUNST = {
        tanne: () => { guss(); reihen(hell, 15); streu(bunt, 9); leg('linse', 0, y0 + 15); }, stern: () => { guss(); streu(rnd() < 0.7 ? bunt : perlen, 24); }, mond: () => { guss(); streu(rnd() < 0.6 ? bunt : perlen, 22); },
        herz: () => { guss(); tupfen(12.5); streu(bunt, hell ? 6 : 18); }, flocke: () => { guss(); streu(perlen, 20); leg('linse', 0, 0); },
        stange: () => { guss(); if (!hell) streu(bunt, 16); for (let y = y0 + 8; hell && y < y1 + 12; y += 13) { const s = kreuz(e, y); for (let j = 0; j + 1 < s.length; j += 2) zug([[s[j] - 2, y + 7], [s[j + 1] + 2, y - 7]], hell, 1.15); } },
        geschenk: () => { guss(); if (hell) { zug([[0, -14], [0, y1]], hell, 1.5); zug([[-44, 13], [44, 13]], hell, 1.5); beide([[5, -24], [14, -36], [26, -38], [28, -29], [16, -24], [6, -23]], hell, 0.9); } streu(bunt, 10, -12); leg('kirsche', 0, -23); },
        pilz: () => { guss('weiss'); if (da('rosa')) { fuell('rosa', y0 + 6, -1); for (const [x, y] of [[-20, -18], [2, -30], [20, -14], [0, -10]]) punkt(x, y, 'weiss', 1.9); } else streu(bunt, 18, y0, 0); },
        mann: () => { beide([[33, -16], [30, -9], [33, -4]], 'weiss', 0.9); beide([[14, 42], [20, 35], [27, 34]], 'weiss', 0.9); augen(6, -29, 1); zug([[-7, -20], [0, -16.5], [7, -20]], 'weiss', 0.65); for (const y of [-3, 9]) if (!leg('linse', 0, y)) punkt(0, y, da('rosa') || 'weiss', 1.4); },
        rentier: () => { beide([[38, -31], [27, -28], [17, -19]], 'weiss', 0.8); beide([[29, -40], [27, -29]], 'weiss', 0.8); beide([[38, -10], [31, -7]], da('rosa') || 'weiss', 0.9); augen(11, 5, 2); if (!leg('kirsche', 0, 21, 1.1)) punkt(0, 21, da('rosa') || 'weiss', 2.6); zug([[-9, 33], [0, 37], [9, 33]], 'weiss', 0.7); },
        katze: () => { augen(9, -28, 1.6); punkt(0, -20.5, da('rosa') || 'weiss', 0.9); for (const [a, b] of [[-19.5, -22], [-16, -14.5]]) beide([[8, a], [21, b]], 'weiss', 0.42); zug([[-15, -8], [0, -4.5], [15, -8]], da('gruen') || da('rosa') || 'weiss', 1.05); leg('linse', 0, -1, 0.85); for (const y of [-14, -4, 6, 16]) zug([[26, y], [36, y + 3]], 'weiss', 0.7); beide([[8, 34], [18, 34]], 'weiss', 0.7); },
        stiefel: () => { fuell(wunsch === 'weiss' ? 'weiss' : wunsch, -13, 36); fuell('weiss', -43, -22); if (hell) for (const [x, y] of [[-22, 0], [-6, 10], [-24, 20], [12, 8], [30, 12], [14, 26], [-6, 30]]) punkt(x, y, hell, 0.9); else streu(bunt, 16, -10); },
        faeustling: () => { fuell(wunsch, -44, 18); fuell('weiss', 25, 40); if (hell) for (let w = 0; w < 3; w++) { const c = Math.cos(w * Math.PI / 3) * 14, g = Math.sin(w * Math.PI / 3) * 14; zug([[6 - c, -14 - g], [6 + c, -14 + g]], hell, 0.7); } else streu(bunt, 16, -40, 14); },
        haus: () => { zug([[-41, 1], [-22, -19], [-4, -37], [10, -24], [26, -10], [41, 1]], 'weiss', 1.7); zug([[16, -43], [28, -43]], 'weiss', 1.5); for (const x of [-21, 21]) { zug([[x - 7, 9], [x + 7, 9], [x + 7, 23], [x - 7, 23], [x - 7, 8]], 'weiss', 0.6); zug([[x, 9], [x, 23]], 'weiss', 0.5); zug([[x - 7, 16], [x + 7, 16]], 'weiss', 0.5); } zug([[0, 19], [0, 33]], da('rosa') || da('gruen') || 'weiss', 2.3); leg('linse', 0, -12); },
        engel: () => { fuell(da('rosa') && rnd() < 0.5 ? 'rosa' : 'weiss', 6, 39, -33, 33); beide([[13, -14], [28, -24], [39, -25]], 'weiss', 0.9); beide([[15, -8], [29, -13], [37, -10]], 'weiss', 0.9); L.push({ a: 'p', s: 'schoko', l: [[...hin(k, -6, -33), 1.57, 0], [...hin(k, 6, -33), 1.57, 0]] }); zug([[-5, -25], [0, -22.5], [5, -25]], da('rosa') || 'weiss', 0.6); leg('linse', 0, -8, 0.85); streu(perlen, 9, 10, 36); },
        pferd: () => { const f = da('rosa') || da('gruen'); zug([[-40, 17], [-24, 27], [0, 31], [24, 27], [40, 17]], f || 'weiss', 1.15); zug([[-32, -22], [-37, -10], [-37, 0]], 'weiss', 1); for (const [x, y] of [[6, -43], [2, -36], [-1, -28]]) punkt(x, y, 'weiss', 1.5); fuell(f || 'weiss', -17, -4, -17, 11); zug([[39, -20], [26, -23], [9, -20]], 'weiss', 0.6); L.push({ a: 'p', s: 'schoko', l: [[...hin(k, 26, -34), 1.4, 0]] }); leg('linse', -3, -10, 0.8); },
        glocke: () => { guss(); if (hell) { zug([[-33, 15], [-16, 20], [0, 21.5], [16, 20], [33, 15]], hell, 1.1); zug([[-20, -20], [0, -15], [20, -20]], hell, 1.1); for (let x = -18; x <= 18; x += 9) punkt(x, 0, hell, 1); } else streu(bunt, 18); leg('kirsche', 0, 32, 0.9); },
        krone: () => { guss(); if (hell) { zug([[-28, 24], [0, 27], [28, 24]], hell, 1.1); for (const x of [-21, -7, 7, 21]) punkt(x, 14, hell, 1.1); } else streu(bunt, 14, -4); leg('kirsche', 0, -30, 0.9); leg('linse', -34, -17, 0.8); leg('linse', 34, -17, 0.8); }
      };
      KUNST[k.form]();
      for (const o of L) { o.z = z; D.ops.push(o); male(o); n++; }
    }
    return n;
  };

  // ---------------------------------------------------------------- Zeichnen
  D.ort = (px, py) => [(px - D.x) / D.kante * feld, (py - D.y) / D.kante * feld]; D.punkt = (x, y) => [D.x + x / feld * D.kante, D.y + y / feld * D.kante];
  D.zeichne = (c, dt = 0) => {
    const k = D.kante / feld; if (blech) blech(D.x, D.y, D.kante, D.kante, c); c.save(); c.translate(D.x, D.y); c.scale(k, k);
    for (const p of D.kekse) keks(c, p.form, p.sorte, p.stand, p.x, p.y, p.s, p.w);
    c.restore(); c.drawImage(deko, D.x, D.y, D.kante, D.kante); c.save(); c.translate(D.x, D.y); c.scale(k, k);
    // Guss breitet sich vom Finger her aus
    D.blase = D.blase.filter((b) => { b.t += dt / 0.32; const p = D.kekse[b.i]; if (b.t >= 1) { const nach = D.ops.findIndex((o) => o.a === 'g' && o.i === b.i); if (nach >= 0) { if (nach === D.ops.length - 1) male(D.ops[nach]); else { neu(deko.getContext('2d')); for (const x of D.ops) if (!(x.a === 'g' && D.blase.some((y) => y !== b && y.i === x.i))) male(x); } } return false; } c.save(); c.beginPath(); c.arc(b.x, b.y, 4 + b.t * 116 * p.s, 0, TAU); c.clip(); const a = glasur(b.i, b.f), g = a.width / q; c.drawImage(a, p.mx - g / 2, p.my - g / 2, g, g); c.restore(); return true; });
    if (D.strich && D.halt && D.halt.weg >= 7) { c.lageB = [c.getTransform().a / q, 0, 0, c.getTransform().d / q, c.getTransform().e, c.getTransform().f]; linie(c, D.strich); }
    const h = D.halt; if (h && h.art === 'belag') belag(c, { b: h.was, x: h.x, y: h.y, w: h.was === 'mandel' ? h.w : 0, g: 1.15 });
    c.restore();
    if (h && h.art !== 'belag') { const b = bild(h.art + '-' + h.was), [X, Y] = D.punkt(h.x, h.y); if (b.q) { c.save(); c.translate(X, Y); if (h.art === 'guss') { const H = 104, W = H * b.w / b.h; c.rotate(Math.sin(h.weg * 0.05) * 0.05); c.drawImage(b.q, -W * 0.03, -H * 0.98, W, H); } else { const H = 88, W = H * b.w / b.h; c.translate(20, -46); c.rotate(-2.35 + Math.sin(h.weg * 0.22) * 0.16); c.drawImage(b.q, -W / 2, -H / 2, W, H); } c.restore(); } }
  };
  // Fertiges Plätzchen einzeln ausschneiden (fliegt in die Dose, hängt an der Girlande)
  D.einzeln = (i) => { const k = D.kekse[i], g = Math.ceil(118 * k.s * q), a = leinwand(g, g), d = a.getContext('2d'); d.translate(g / 2 - k.mx * q, g / 2 - k.my * q); d.scale(q, q); keks(d, k.form, k.sorte, k.stand, k.x, k.y, k.s, k.w, 0); const m = leinwand(g, g), e = m.getContext('2d'); e.drawImage(deko, g / 2 - k.mx * q, g / 2 - k.my * q); e.globalCompositeOperation = 'destination-in'; e.translate(g / 2 - k.mx * q, g / 2 - k.my * q); e.scale(q, q); const p = lage(e, k); e.fill(p); d.setTransform(1, 0, 0, 1, 0, 0); d.drawImage(m, 0, 0); return a; };
  D.foto = (px = 1080, titel = '', grund = null) => {
    const a = leinwand(px, px), c = a.getContext('2d'); c.imageSmoothingQuality = 'high'; if (grund && grund.q) { const k = px / grund.w; c.drawImage(grund.q, 0, 330 * k * -1, grund.w * k, grund.h * k); } else { c.fillStyle = '#dca267'; c.fillRect(0, 0, px, px); }
    const alt = [D.x, D.y, D.kante, D.halt, D.strich], platz = titel ? px * 0.13 : 0, g = px * (titel ? 0.84 : 0.97); D.x = (px - g) / 2; D.y = platz * 0.35 + (px - platz - g) / 2; D.kante = g; D.halt = D.strich = null;
    for (const b of D.blase) b.t = 1; D.zeichne(c, 0); [D.x, D.y, D.kante, D.halt, D.strich] = alt;
    if (titel) { c.textAlign = 'center'; c.lineJoin = 'round'; c.font = `700 ${px * 0.056}px Fredoka, sans-serif`; c.lineWidth = px * 0.013; c.strokeStyle = '#5b2a0c'; c.strokeText(titel, px / 2, px * 0.945); c.fillStyle = '#fff'; c.fillText(titel, px / 2, px * 0.945); c.font = `600 ${px * 0.03}px Fredoka, sans-serif`; c.lineWidth = px * 0.008; c.strokeText('playsaal.com', px / 2, px * 0.982); c.fillStyle = '#ffd21c'; c.fillText('playsaal.com', px / 2, px * 0.982); }
    return a;
  };
  D.groesse(kante, dpr); return D;
}
// Ein einzelnes verziertes Plätzchen (Girlande, Karten)
export function verziert(form, px, saat, frei) { const D = Deko([{ form, sorte: 1, stand: 1 }], { kante: px, dpr: 1, feld: 118 }); let a = saat; D.zauber(() => { a = (a * 16807) % 2147483647; return a / 2147483647; }, frei); return D.einzeln(0); }
