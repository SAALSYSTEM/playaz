// Schneeballschlacht – Zeichnen: Blick über die eigene Mauer, Tiere drüben, bröckelnde Mauern, Bälle in echter Tiefe, Schnee auf der Scheibe, Wetter.
import * as E from './engine.js';
import { bild, TIERE } from './bilder.js';

const TAU = Math.PI * 2, { klemme } = E, INK = '#0f1c3f', mix = (a, b, u) => a + (b - a) * u, weich = (u) => u * u * (3 - 2 * u), zufall = (a, b) => a + Math.random() * (b - a);
const POSE = { lauert: 0, holt: 1, geworfen: 2, getroffen: 3 }, MASS = 0.0039;        // Welteinheiten je Bildpunkt der Tierbilder
const SENKE = [0.74, 0.5, 0.25, 0];                                                  // so tief sackt die Mauerkrone je Stärke (Anteil der Höhe)
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

export function Szene(cv) {
  const S = { w: 1, h: 1, dpr: 1, zeit: 0, ruhig: false, menue: false, P: {}, zoom: 0, zx: 0, zy: 0, bedeckt: 0 }, c = cv.getContext('2d');
  let grund = null, ort = 'dorf', hintenDa = false, ruettel = 0, blitz = 0;
  let teile = [], worte = [], flocken = [], sturm = 0, wurfT = 9, hand = 0, wandH = 1, spur = null, klatsche = [], hinweis = null;
  const wand = { tief: Array(5).fill(0), bild: null, stand: '' }, schanze = { tief: Array(5).fill(0), bild: null, stand: '' };
  // Schnee auf der Scheibe: eigene Ebene in halber Auflösung, der Finger radiert darin
  const scheibe = { c: leinwand(1, 1), x: null, k: 0.5, da: false, art: '', alter: 0, probe: leinwand(20, 32), px: null, wisch: 0 };

  // ---------------------------------------------------------------- Maße und Perspektive
  function groesse() {
    S.w = innerWidth; S.h = innerHeight; S.dpr = Math.min(2, devicePixelRatio || 1); if (S.w * S.h > 9e5) S.dpr = Math.min(S.dpr, 1.5);
    cv.width = Math.round(S.w * S.dpr); cv.height = Math.round(S.h * S.dpr); perspektive(); grund = null; wand.stand = schanze.stand = '';
    scheibe.k = Math.min(1, 520 / Math.max(S.w, 1)) * (S.w > 700 ? 1.4 : 1.25); scheibe.c.width = Math.ceil(S.w * scheibe.k); scheibe.c.height = Math.ceil(S.h * scheibe.k); scheibe.x = scheibe.c.getContext('2d'); scheibe.da = false; S.bedeckt = 0;
    scheibe.px = scheibe.probe.getContext('2d', { willReadFrequently: true });
    flocken = Array.from({ length: S.ruhig ? 26 : Math.round(klemme(S.w * S.h / 4200, 50, 150)) }, () => ({ x: Math.random() * S.w, y: Math.random() * S.h, r: zufall(0.8, 3.2), v: zufall(18, 52), p: Math.random() * 6 }));
  }
  function perspektive() {
    const { w, h } = S, P = S.P; P.cx = w / 2;
    if (S.menue) { const quer = w > h * 1.1; P.cx = quer ? w * 0.27 : w / 2; P.fu = Math.min((quer ? w * 0.5 : w) / 4.1, h * (quer ? 0.185 : 0.15)); P.nu = P.fu * 2.7; P.yH = h * 0.275; P.yF = quer ? h * 0.88 : h * 0.625; } else { P.fu = Math.min(w * 0.94 / 4.1, h * 0.137); P.nu = Math.min(w * 0.62, h * 0.36); P.yH = h * 0.275; P.yF = h * 0.5; }
    P.hoch = (P.yF - P.yH) / P.fu; P.kf = 0.25; P.himmel = P.yF - 1.95 * P.fu; P.kopf = P.yF - 1.3 * P.fu;
  }
  const massD = (d) => 1 / (1 / S.P.nu + d * (1 / S.P.fu - 1 / S.P.nu));
  let augeX = 0;                                                                     // geglättete eigene Stelle
  function punkt(x, y, d) { const P = S.P, s = massD(d); return { x: P.cx + (x - augeX * mix(1, P.kf, klemme(d, 0, 1))) * s, y: P.yH + (P.hoch - y) * s, s }; }
  // Bildschirmstelle -> Stelle an der Mauer drüben
  S.nachDrueben = (sx) => (sx - S.P.cx) / S.P.fu + augeX * S.P.kf;
  S.vonDrueben = (x, y = 1.25) => punkt(x, y, 1);
  S.stelle = punkt;

  // ---------------------------------------------------------------- Hintergrund (einmal gemalt, gespiegelt gekachelt, damit auch breite Bildschirme voll sind)
  function hinten() {
    const b = bild(ort); if (!b.q) return null; if (grund) return grund;
    const rand = Math.ceil(S.w * 0.05) + 8, k = Math.max(S.h / b.h, (S.h * 0.5625) / b.w), bw = b.w * k, bh = b.h * k, W = S.w + rand * 2;
    grund = leinwand(W * S.dpr, S.h * S.dpr); const g = grund.getContext('2d'); g.scale(S.dpr, S.dpr); grund.rand = rand;
    const x0 = W / 2 - bw / 2, n = Math.ceil(x0 / bw); for (let i = -n; i <= n; i++) { g.save(); g.translate(x0 + i * bw + (i % 2 ? bw : 0), 0); if (i % 2) g.scale(-1, 1); g.drawImage(b.q, 0, 0, bw + 0.6, bh); g.restore(); }
    return grund;
  }
  S.ort = (o) => { if (o !== ort) { ort = o; grund = null; } bild(o); };

  // ---------------------------------------------------------------- Mauern: senkrechte Streifen, deren Schneekrone tiefer sackt, wo die Mauer beschädigt ist
  function senke(tief, u) { const f = klemme(u * 5 - 0.5, 0, 4), i = Math.min(3, Math.floor(f)), r = weich(klemme((f - i - 0.22) / 0.56, 0, 1)); return mix(tief[i], tief[i + 1], r); }
  function setze(M, staerke, dt) { let da = false; staerke.forEach((v, i) => { const z = SENKE[v], w = z - M.tief[i]; if (Math.abs(w) > 0.002) { M.tief[i] += w * Math.min(1, dt * 13); da = true; } else if (w) { M.tief[i] = z; da = true; } }); M.ruht = !da; return da; }
  let krone = null;
  function wandBild() {
    const b = bild('mauer'); if (!b.q) return null; const stand = wand.tief.map((v) => v.toFixed(3)).join() + S.w + S.h + S.menue + wand.ruht; if (wand.stand === stand) return wand.bild;
    const kh = 128; if (!krone) { krone = leinwand(b.w, kh); const g = krone.getContext('2d'); g.drawImage(b.q, 0, 0); const v = g.createLinearGradient(0, kh - 34, 0, kh); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = v; g.fillRect(0, 0, b.w, kh); }
    const W = 4.1 * S.P.fu * S.dpr, k = W / b.w, H = b.h * k; if (!wand.bild || Math.abs(wand.bild.width - W) > 1) wand.bild = leinwand(W, H + 2);
    const g = wand.bild.getContext('2d'); g.clearRect(0, 0, wand.bild.width, wand.bild.height); const n = wand.ruht ? 1 : 4;          // in Bewegung grob, in Ruhe fein
    for (let x = 0; x < b.w; x += n) {
      const bw = Math.min(n, b.w - x), t = senke(wand.tief, (x + n / 2) / b.w) * b.h, ab = Math.min(b.h - 4, t + 74);
      g.drawImage(b.q, x, ab, bw, b.h - ab, x * k, ab * k, bw * k + 0.7, (b.h - ab) * k); const sicht = Math.min(kh, b.h - t); if (sicht > 2) g.drawImage(krone, x, 0, bw, sicht, x * k, t * k, bw * k + 0.7, sicht * k);
    }
    wand.stand = stand; return wand.bild;
  }
  function schanzeBild() {
    const b = bild('schanze'); if (!b.q) return null; const stand = schanze.tief.map((v) => v.toFixed(3)).join() + schanze.ruht; if (schanze.bild && schanze.stand === stand) return schanze.bild;
    if (!schanze.bild) schanze.bild = leinwand(b.w, b.h); const g = schanze.bild.getContext('2d'), n = schanze.ruht ? 1 : 4; g.clearRect(0, 0, b.w, b.h);
    for (let x = 0; x < b.w; x += n) { const t = senke(schanze.tief, (x + n / 2) / b.w) * 330; g.drawImage(b.q, x, 0, n, b.h - t, x, t, n + 0.4, b.h - t); }
    schanze.stand = stand; return schanze.bild;
  }

  // ---------------------------------------------------------------- Teilchen und Wörter
  function flug(x, y, o) { if (teile.length < 260) teile.push({ x, y, vx: 0, vy: 0, g: 620, r: 5, t: 0, d: 0.7, dreh: Math.random() * 6, w: zufall(-7, 7), art: 'klumpen', ...o }); }
  S.puff = (x, y, k = 1, n = 9) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = zufall(30, 130) * k; flug(x, y, { art: 'wolke', vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 20 * k, g: 40, r: zufall(7, 18) * k, d: zufall(0.35, 0.75) }); } };
  S.brocken = (x, y, k = 1, n = 9, hin = 0) => { for (let i = 0; i < n; i++) flug(x + zufall(-14, 14) * k, y + zufall(-8, 8) * k, { vx: zufall(-150, 150) * k + hin, vy: zufall(-330, -90) * k, r: zufall(3, 9) * k, d: zufall(0.5, 1) }); };
  S.funken = (x, y, n = 12, farbe = '#ffe27a') => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = zufall(60, 230); flug(x, y, { art: 'stern', vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, r: zufall(3, 7), d: zufall(0.4, 0.9), farbe }); } };
  S.konfetti = (n = 70) => { for (let i = 0; i < n; i++) flug(Math.random() * S.w, zufall(-S.h * 0.4, -10), { art: 'papier', vx: zufall(-40, 40), vy: zufall(120, 240), g: 30, r: zufall(4, 8), d: zufall(2, 3.6), farbe: ['#ff5a5f', '#ffd21c', '#4cc9f0', '#fff', '#7ae582'][i % 5] }); };
  S.wort = (text, x, y, o = {}) => {                                               // ein neues Wort verdrängt ein altes an derselben Stelle und bleibt immer ganz im Bild
    const w = { text, y, t: 0, d: 0.95, gr: 30, farbe: '#fff', dreh: zufall(-0.12, 0.12), ...o }, m = klemme(S.w / 402, 0.85, 1.5); c.font = `700 ${w.gr * m}px Fredoka,sans-serif`; const b = c.measureText(text).width * 0.58 + 18; w.x = klemme(x, Math.min(b, S.w / 2), Math.max(S.w - b, S.w / 2));
    worte = worte.filter((q) => Math.abs(q.y - y) > 44 * m || Math.abs(q.x - w.x) > 150 * m); worte.push(w);
  };
  S.wackel = (v) => { if (!S.ruhig) ruettel = Math.max(ruettel, v); };
  S.wurf = () => { wurfT = 0; };
  S.leeren = () => { teile = []; worte = []; klatsche = []; S.scheibeFrei(); blitz = ruettel = 0; S.zoom = 0; wand.tief.fill(0); schanze.tief.fill(0); sturm = 0; wurfT = 9; spur = null; hinweis = null; };
  S.spur = (s) => { spur = s; };
  S.hinweis = (h) => { hinweis = h; };

  // ---------------------------------------------------------------- Schnee und Eis auf der Scheibe
  function messe() { const p = scheibe.px, { width: w, height: h } = scheibe.probe; p.clearRect(0, 0, w, h); p.drawImage(scheibe.c, 0, 0, w, h); const d = p.getImageData(0, 0, w, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) n++; S.bedeckt = n / (w * h); if (S.bedeckt < 0.012) S.scheibeFrei(); scheibe.daten = d; }
  S.scheibeFrei = () => { if (scheibe.x) scheibe.x.clearRect(0, 0, scheibe.c.width, scheibe.c.height); scheibe.da = false; scheibe.art = ''; S.bedeckt = 0; scheibe.daten = null; };
  S.schneeBei = (x, y) => { if (!scheibe.da || !scheibe.daten) return false; const { width: w, height: h } = scheibe.probe, i = Math.floor(x / S.w * w), j = Math.floor(y / S.h * h); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = i + a, r = j + b; if (q >= 0 && r >= 0 && q < w && r < h && scheibe.daten[(r * w + q) * 4 + 3] > 90) return true; } return false; };
  S.klatsch = (x, y, gross = 1) => { klatsche.push({ x: klemme(x, S.w * 0.22, S.w * 0.78), y, r: Math.random() * TAU, n: 1 + Math.floor(Math.random() * 4), b: Math.min(S.w * 1.02, S.h * 0.62) * gross, t: 0 }); S.wackel(13 * gross); };
  function backe(k) { const b = bild('klatscher-' + k.n), g = scheibe.x, s = scheibe.k; if (!b.q) return; g.save(); g.translate(k.x * s, k.y * s); g.rotate(k.r); g.drawImage(b.q, -k.b * s / 2, -k.b * s / 2, k.b * s, k.b * s * b.h / b.w); g.restore(); scheibe.da = true; scheibe.alter = 0; scheibe.art = scheibe.art || 'schnee'; messe(); }
  S.vereise = () => {
    const g = scheibe.x, { width: w, height: h } = scheibe.c; g.save(); g.fillStyle = 'rgba(178,224,255,.62)'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const rand = Math.random() * 2 * (w + h); let x = rand < w ? rand : rand < w + h ? w : rand < 2 * w + h ? rand - w - h : 0, y = rand < w ? 0 : rand < w + h ? rand - w : rand < 2 * w + h ? h : rand - 2 * w - h; let a = Math.atan2(h / 2 - y, w / 2 - x) + zufall(-0.5, 0.5), l = zufall(26, 90); g.strokeStyle = `rgba(255,255,255,${zufall(0.5, 0.95)})`; for (let j = 0; j < 4; j++) { const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; g.lineWidth = 5 - j; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); for (const s of [-1, 1]) { g.moveTo(mix(x, nx, 0.55), mix(y, ny, 0.55)); g.lineTo(mix(x, nx, 0.55) + Math.cos(a + s * 0.9) * l * 0.42, mix(y, ny, 0.55) + Math.sin(a + s * 0.9) * l * 0.42); } g.stroke(); x = nx; y = ny; a += zufall(-0.35, 0.35); l *= 0.82; } }
    g.restore(); scheibe.da = true; scheibe.art = 'eis'; scheibe.alter = 0; messe();
  };
  // Radiert von a nach b und meldet, wie viel vorher bedeckt war
  S.wische = (x0, y0, x1, y1) => {
    if (!scheibe.da) return 0; const g = scheibe.x, s = scheibe.k, r = klemme(S.w * 0.115, 36, 70), an = S.schneeBei(x1, y1);
    g.save(); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = r * 2 * s; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(x0 * s, y0 * s); g.lineTo(x1 * s + 0.01, y1 * s); g.stroke(); g.globalAlpha = 0.45; g.lineWidth = r * 2.5 * s; g.stroke(); g.restore();
    if (an && Math.random() < 0.6) flug(x1 + zufall(-18, 18), y1 + 14, { vx: (x1 - x0) * 5 + zufall(-40, 40), vy: zufall(-40, 90), r: zufall(3, 8), d: 0.9 }); if ((scheibe.wisch += 1) % 3 === 0) messe(); return an ? Math.hypot(x1 - x0, y1 - y0) : 0;
  };
  S.wischEnde = () => { if (scheibe.da) messe(); };
  S.scheibenArt = () => scheibe.da ? scheibe.art : '';

  // ---------------------------------------------------------------- Figuren drüben
  function sprite(b, i, zelle, x, y, k, o = {}) { if (!b.q) return; c.save(); c.translate(x, y); if (o.dreh) c.rotate(o.dreh); c.scale(o.sx || 1, o.sy || 1); if (o.alpha !== undefined) c.globalAlpha = o.alpha; c.drawImage(b.q, i * zelle.w, 0, zelle.w, zelle.h, -zelle.x * k, -zelle.h * k, zelle.w * k, zelle.h * k); c.restore(); }
  function tier(D, g) {
    const P = S.P, m = TIERE[g.art], b = bild('tier-' + g.art), k = MASS * P.fu, ph = g.id * 1.7, hoch = weich(g.h), lugt = E.TIERE[g.art].lugt, oben = m.h * MASS, atmet = Math.sin(S.zeit * 3.4 + ph) * 0.012;
    const delle = senke(wand.tief, klemme((g.x + 2.05) / 4.1, 0.02, 0.98)) * 0.94;          // hinter einer beschädigten Mauer steht es tiefer
    let fuss = mix(0.88 + lugt - oben, Math.min(0.66, 0.7 - delle), hoch), dreh = 0, sx = 1, sy = 1 + atmet, i = POSE[g.pose] ?? 0; if (!E.lebt(g)) { fuss -= (1 - g.h) * 0.7; dreh = (1 - g.h) * 0.5; i = 3; }
    if (g.huepf > 0) { const s = Math.sin(Math.PI * (1 - g.huepf)); fuss += s * 0.13; sy += s * 0.13; sx -= s * 0.05; } if (g.pose === 'holt') { dreh = 0.07 * Math.min(1, (g.holt || 0) * 3); sx = 1.03; } if (g.pose === 'geworfen') dreh = -0.06; if (Math.abs(g.vx || 0) > 0.004) { dreh += klemme(g.vx * 5, -0.12, 0.12); fuss += Math.abs(Math.sin(S.zeit * 15)) * 0.04; }
    if (g.benommen > 0) { const t = Math.max(0, g.benommen - 0.75) / 0.3; sx = 1 + 0.14 * t; sy = 1 - 0.13 * t; dreh = Math.sin(S.zeit * 24) * 0.035; i = 3; } if (g.lacht > 0) { i = 2; fuss += Math.abs(Math.sin(S.zeit * 11)) * 0.1; dreh = Math.sin(S.zeit * 11) * 0.06; }
    if (g.gefroren > 0) { i = 3; dreh = 0; sx = sy = 1; }
    const q = punkt(g.x, fuss, 1); sprite(b, i, m, q.x, q.y, k, { dreh, sx, sy });
    if (g.gefroren > 0) { c.save(); c.globalAlpha = 0.62; const e = bild('eisball'), r = 1.45 * P.fu; if (e.q) c.drawImage(e.q, q.x - r / 2, q.y - r * 0.98, r, r); c.restore(); }
    if (g.riese > 0) { const e = bild('riesenball'), r = (0.35 + 0.95 * g.riese) * P.fu; if (e.q) { c.save(); c.translate(q.x + 0.1 * P.fu, q.y - (oben + 0.24 + 0.32 * g.riese) * P.fu); c.rotate(Math.sin(S.zeit * 9) * 0.06 * g.riese); c.drawImage(e.q, -r / 2, -r / 2, r, r * e.h / e.w); c.restore(); } }
    g.kopfX = q.x; g.kopfY = q.y - oben * 0.62 * P.fu; g.obenY = q.y - oben * P.fu;
    if (g.schild > 0) { const e = bild('schlitten'), w = 0.72 * P.fu; if (e.q) c.drawImage(e.q, q.x - w / 2, P.yF - 1.3 * P.fu, w, w * e.h / e.w); }
    if ((g.pose === 'holt' || g.riese > 0) && g.benommen <= 0) { const r = klemme(P.fu * 0.17, 11, 22), y = g.obenY - r * 1.5 - Math.abs(Math.sin(S.zeit * 12)) * 5; c.save(); c.translate(q.x - (g.riese > 0 ? 0.75 * P.fu : 0), g.riese > 0 ? q.y - oben * P.fu : y); c.fillStyle = '#ff3b3b'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `700 ${r * 1.6}px Fredoka,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, r * 0.08); c.restore(); }
  }
  function koeder(k) { const b = bild('koeder'); if (!b.q) return; const h = 1.36 * S.P.fu, q = punkt(k.x, 0.3 - 0.75 * (1 - weich(k.h)), 1); c.save(); c.translate(q.x, q.y); c.rotate(Math.sin(S.zeit * 6) * 0.05); c.drawImage(b.q, -h * b.w / b.h / 2, -h, h * b.w / b.h, h); c.restore(); }
  function dachstuhl(dach, vorne) {
    const P = S.P, f = P.fu, a = punkt(dach.x, 0, 1), y = P.yF - 2.02 * f, b = 1.24 * f; c.save(); c.lineJoin = 'round'; c.strokeStyle = '#3b2010'; c.lineWidth = Math.max(2, f * 0.032);
    if (!vorne) { c.fillStyle = '#9a5f33'; for (const s of [-1, 1]) { c.beginPath(); c.rect(a.x + s * b * 0.4 - f * 0.05, y, f * 0.1, 1.9 * f); c.fill(); c.stroke(); } } else {
      c.fillStyle = '#b97640'; c.beginPath(); c.moveTo(a.x - b / 2, y + f * 0.1); c.lineTo(a.x - b / 2 + f * 0.07, y - f * 0.09); c.lineTo(a.x + b / 2 - f * 0.07, y - f * 0.09); c.lineTo(a.x + b / 2, y + f * 0.1); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(59,32,16,.45)'; c.lineWidth = Math.max(1, f * 0.016); for (const u of [-0.25, 0, 0.25]) { c.beginPath(); c.moveTo(a.x + u * b * 0.92, y - f * 0.07); c.lineTo(a.x + u * b, y + f * 0.08); c.stroke(); }
      const e = bild('dachschnee'); if (e.q) { const w = 1.36 * f, h = w * e.h / e.w; let yy = y - h * 0.62, al = 1, k = 1; if (!dach.da) { const t = dach.t; if (t < 0.5) yy += t * t * 7.4 * f; else if (t > 13) { k = weich((t - 13) / 2); al = k; } else al = 0; } else yy += Math.sin(S.zeit * 2) * 0.4; if (al > 0) { c.globalAlpha = al; c.translate(a.x, yy + h * 0.6); c.scale(k, k); c.drawImage(e.q, -w / 2, -h * 0.6, w, h); } }
    } c.restore();
  }

  // Fußspuren zwischen den Mauern geben dem Feld Tiefe
  function spuren() {
    c.save(); c.fillStyle = '#7d9de2'; c.globalAlpha = 0.24;
    for (let i = 0; i < 15; i++) { const d = 0.95 - i * 0.062, q = punkt(-0.62 + Math.sin(i * 0.4) * 0.6 + (i % 2 ? 0.09 : -0.09), 0, d), r = 0.058 * q.s; c.beginPath(); c.ellipse(q.x, q.y, r, r * 0.52, 0, 0, TAU); for (const [a, e] of [[-0.95, 0.5], [0, 0.86], [0.95, 0.5]]) { c.moveTo(q.x + a * r + r * 0.32, q.y - e * r); c.ellipse(q.x + a * r, q.y - e * r, r * 0.32, r * 0.2, 0, 0, TAU); } c.fill(); }
    c.restore();
  }
  // ---------------------------------------------------------------- Bälle, Fundstücke, Hund
  const kopfHoehe = (D, x) => { let h = 0.8; for (const g of D.drueben.leute) if (E.lebt(g) && Math.abs(g.x - x) < 0.6) h = Math.max(h, mix(0.8, 1.32, weich(g.h))); return h; };
  function ballOrt(D, b) {
    const l = E.lage(b), hin = b.von === 'ich', da = 0.78 + 0.33 * D.ich.h, y0 = hin ? 0.34 : 1.3, y1 = hin ? (b.art === 'hoch' ? 0.5 : b.ding ? 0.42 : kopfHoehe(D, b.x1)) : da, q = punkt(l.x, mix(y0, y1, l.u) + l.hoch, l.d);
    return { ...q, ...l, sx: q.x, sy: q.y };
  }
  function ball(D, b) {
    const q = ballOrt(D, b), e = bild(b.art === 'riesen' ? 'riesenball' : b.art === 'eis' ? 'eisball' : 'ball'), r = (b.art === 'riesen' ? 0.52 : b.art === 'eis' ? 0.2 : 0.165) * q.s;
    if (!e.q) return; const g = punkt(q.x === undefined ? 0 : E.lage(b).x, 0, q.d); c.save(); c.globalAlpha = 0.2; c.fillStyle = '#3f62b5'; c.beginPath(); c.ellipse(g.x, g.y, r * 1.1, r * 0.34, 0, 0, TAU); c.fill(); c.restore();
    if (b.px !== undefined && !S.ruhig) { c.save(); c.lineCap = 'round'; c.globalAlpha = 0.5; c.strokeStyle = b.art === 'eis' ? '#8fe0ff' : '#fff'; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(b.px, b.py); c.lineTo(q.sx, q.sy); c.stroke(); c.restore(); }
    b.px = b.px === undefined ? q.sx : mix(b.px, q.sx, 0.34); b.py = b.py === undefined ? q.sy : mix(b.py, q.sy, 0.34); c.save(); c.translate(q.sx, q.sy); c.rotate((b.von === 'ich' ? 1 : -1) * b.t * 9 + b.drall * 5 * b.t); c.drawImage(e.q, -r, -r, r * 2, r * 2 * e.h / e.w); c.restore();
    if (Math.random() < 0.35) flug(q.sx, q.sy, { vx: zufall(-20, 20), vy: zufall(-10, 30), g: 130, r: r * 0.14 + 1, d: 0.4, art: 'wolke' });
  }
  function ding(D) {
    const d = D.ding, x = E.dingX(D), y = 0.72 + Math.sin(S.zeit * 2.6) * 0.05, q = punkt(x, y, 0.5), auf = weich(klemme(d.t / 0.35, 0, 1)) * (d.t > 9.5 && Math.floor(d.t * 7) % 2 ? 0.6 : 1), r = 0.3 * q.s * auf, e = bild({ riesen: 'riesenball', eis: 'eisball', hund: 'hund', kakao: 'kakao', schaufel: 'schaufel', schlitten: 'schlitten' }[d.typ]);
    d.sx = q.x; d.sy = q.y; const g = punkt(x, 0, 0.5); c.save(); c.globalAlpha = 0.18; c.fillStyle = '#3f62b5'; c.beginPath(); c.ellipse(g.x, g.y, r * 0.9, r * 0.28, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.translate(q.x, q.y); const f = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r); f.addColorStop(0, 'rgba(255,255,255,.75)'); f.addColorStop(0.7, 'rgba(255,226,122,.5)'); f.addColorStop(1, 'rgba(255,196,40,.8)'); c.fillStyle = f; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(200,130,0,.8)'; c.beginPath(); c.arc(0, 0, r + 2, 0, TAU); c.stroke();
    if (e.q) { const k = r * 1.45 / Math.max(e.w, e.h); c.rotate(Math.sin(S.zeit * 3) * 0.09); c.drawImage(e.q, -e.w * k / 2, -e.h * k / 2, e.w * k, e.h * k); } c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(2, r * 0.09); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * 0.78, 3.5, 4.3); c.stroke(); c.restore();
  }
  function schneemann(m) {
    const a = bild('mann-rumpf'), k = bild('mann-kopf'); if (!a.q || !k.q) return; const q = punkt(m.x, 0, 0.5), b = 1.12 * q.s, g = b / a.w, auf = m.da ? weich(klemme(m.t / 0.5, 0, 1)) : 1, zit = m.da && m.stoss > 0 ? Math.sin(S.zeit * 50) * m.stoss * 5 : 0; if (m.stoss > 0) m.stoss = Math.max(0, m.stoss - 0.05);
    c.save(); c.globalAlpha = 0.2; c.fillStyle = '#3f62b5'; c.beginPath(); c.ellipse(q.x, q.y, b * 0.36, b * 0.08, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.translate(q.x + zit, q.y + b * 0.03);
    if (m.da) { const s = auf * (0.8 + 0.2 * m.stark / E.MANN.stark); c.scale(auf, s); c.drawImage(a.q, -b / 2, -a.h * g, b, a.h * g); c.rotate(zit * 0.02); c.drawImage(k.q, -k.w * g / 2, -a.h * g - k.h * g * 0.84, k.w * g, k.h * g); } else {                        // zerfallen: Haufen, der Kopf kullert zur Seite
      const u = Math.min(1, m.t / 0.6), w = b * 0.62, e = bild('dachschnee'); c.globalAlpha = m.t > E.MANN.zurueck - 1 ? E.MANN.zurueck - m.t : 1; if (e.q) c.drawImage(e.q, 0, 0, e.w, e.h * 0.62, -w * 0.62, -w * 0.36, w * 1.24, w * 0.46);
      c.translate(b * 0.44 * u, -k.h * g * 0.32 - Math.abs(Math.sin(u * Math.PI)) * b * 0.4); c.rotate(u * 1.45); c.drawImage(k.q, -k.w * g / 2, -k.h * g * 0.6, k.w * g, k.h * g);
    } c.restore();
  }
  function hund(D) {
    const h = D.hund, e = bild('hund'); if (!e.q) return; const hin = h.von === 'ich', u = h.t / 2.4, wie = u < 0.44 ? u / 0.44 : 1 - (u - 0.44) / 0.56, d = klemme(hin ? 0.12 + wie * 0.8 : 0.92 - wie * 0.8, 0.1, 0.92), x = mix(-1.1, 1.1, u) * (hin ? 1 : -1), q = punkt(x, Math.abs(Math.sin(h.t * 9)) * 0.22, d), w = 0.8 * q.s;
    c.save(); c.translate(q.x, q.y); if (!hin) c.scale(-1, 1); c.drawImage(e.q, -w / 2, -w * e.h / e.w, w, w * e.h / e.w); if (h.geholt) { const b = bild('ball'); if (b.q) c.drawImage(b.q, w * 0.24, -w * e.h / e.w * 0.98, w * 0.3, w * 0.3); } c.restore();
  }

  // ---------------------------------------------------------------- Meine Seite: Mauer, Hände, Vorrat
  function meineSeite(D, dt) {
    const { w, h, P } = S, i = D.ich, soll = i.unten ? 0 : 1; wandH += (soll - wandH) * Math.min(1, dt * 15); const m = schanzeBild(), atmet = Math.sin(S.zeit * 1.9) * 2.4, oben = mix(h * 0.555, h * 0.86, wandH) + atmet, br = P.nu * 4, k = br / 1536, x0 = P.cx - augeX * P.nu - br / 2; S.mauerOben = oben;
    if (i.schild > 0) { const e = bild('schlitten'), b = Math.min(w * 0.22, 150); if (e.q) for (const s of i.schild > 1 ? [-1, 1] : [1]) c.drawImage(e.q, P.cx + s * Math.min(w * 0.37, 420) - b / 2, oben - b * 0.72, b, b * e.h / e.w); }
    if (m) for (let n = Math.floor(-x0 / br) - 0; n <= Math.floor((w - x0) / br); n++) { const x = x0 + n * br; c.save(); if (n % 2) { c.translate(x + br, oben - 24 * k); c.scale(-1, 1); c.drawImage(n ? bild('schanze').q || m : m, 0, 0, br + 1, m.height * k); } else c.drawImage(n ? bild('schanze').q || m : m, x, oben - 24 * k, br + 1, m.height * k); c.restore(); }
    // Vorrat: fünf Mulden im Schnee
    const r = klemme(w * 0.034, 11, 19), by = oben + klemme(h * 0.04, 22, 40), bx = Math.max(P.cx - Math.min(w * 0.43, 330) + r, w > h ? 176 : 0), bb = bild('ball'); S.vorratX = bx; S.vorratY = by;
    for (let n = 0; n < E.MAX_BAELLE; n++) { const x = bx + n * r * 2.12; c.fillStyle = 'rgba(70,104,190,.3)'; c.beginPath(); c.ellipse(x, by + r * 0.25, r * 0.95, r * 0.8, 0, 0, TAU); c.fill(); if (n < i.vorrat && bb.q) { const p = n === i.vorrat - 1 && i.neuT > 0 ? 1 + i.neuT * 0.7 : 1; c.drawImage(bb.q, x - r * p, by - r * p, r * 2 * p, r * 2 * p); } }
    if (i.neuT > 0) i.neuT = Math.max(0, i.neuT - dt * 4);
    // Hände
    const gr = Math.min(w, h * 0.62); wurfT += dt; const zeig = (n, x, y, b, dreh = 0, sx = 1, sy = 1) => { const e = bild(n); if (!e.q) return; c.save(); c.translate(x, y); c.rotate(dreh); c.scale(sx, sy); c.drawImage(e.q, -b / 2, -b * e.h / e.w, b, b * e.h / e.w); c.restore(); };
    hand += ((i.unten ? 1 : 0) - hand) * Math.min(1, dt * 16);
    if (hand > 0.04) {
      const voll = i.vorrat >= E.MAX_BAELLE, flickt = voll && D.hier.mauer[E.spalte(i.x)] < E.STARK, puls = flickt ? Math.sin(S.zeit * 13) : voll ? 0 : Math.sin(S.zeit * 16), b = gr * 0.6, y = h + 7 + (1 - hand) * h * 0.34 + (flickt ? puls * 9 : 0);
      if (flickt) { zeig('hand-leer', P.cx - gr * 0.2, y + 10, gr * 0.33, 0.1, -1); zeig('hand-leer', P.cx + gr * 0.2, y + 10 - puls * 14, gr * 0.33, -0.1); } else zeig('hand-formt', P.cx, y, b, puls * 0.012, 1 - puls * 0.018, 1 + puls * 0.018);
      if (!voll || flickt) { const u = flickt ? i.flick : i.form; ring(P.cx, y - b * 0.385, b * 0.26, u, flickt ? '#7ae582' : '#ffd21c'); if (Math.random() < dt * 20) flug(P.cx + zufall(-30, 30), y - b * 0.42, { vx: zufall(-60, 60), vy: zufall(-70, 0), r: zufall(1.5, 4), d: 0.55, art: 'wolke', g: 260 }); }
    }
    if (hand < 0.96) {
      const y = h + 30 + hand * h * 0.3 + atmet, hx = P.cx + gr * 0.29; let wink = 0, sch = 0; if (wurfT < 0.34) { const u = wurfT / 0.34; sch = Math.sin(Math.PI * Math.min(1, u * 1.25)); wink = -0.5 * sch; }
      if (i.naechster === 'riesen') zeig('hand-riese', P.cx, y + Math.sin(S.zeit * 8) * 2, gr * 0.62); else if (wurfT < 0.34) zeig('hand-leer', hx - sch * gr * 0.17, y + gr * 0.2 - sch * gr * 0.15, gr * 0.44, wink); else if (i.vorrat || i.naechster) {
        const auf = weich(klemme((wurfT - 0.34) / 0.18, 0, 1)), b = gr * 0.33, yy = y + (1 - auf) * gr * 0.4; zeig('hand-ball', hx, yy, b, 0.03); if (i.naechster === 'eis') { const e = bild('eisball'), q = b * 0.6; if (e.q) c.drawImage(e.q, hx + b * 0.075 - q / 2, yy - b * 0.945 - q / 2, q, q); }
      } else zeig('hand-leer', hx + gr * 0.04, y + gr * 0.17, gr * 0.34, 0.12);
    }
  }
  function ring(x, y, r, u, farbe) { c.save(); c.lineCap = 'round'; c.lineWidth = klemme(r * 0.13, 5, 11); c.strokeStyle = 'rgba(15,28,63,.28)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = farbe; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * klemme(u, 0, 1)); c.stroke(); c.restore(); }
  // Hoher Ball kommt: Schatten zeigt, wo er landet
  function warnung(D) {
    for (const b of D.baelle) if (b.von !== 'ich' && (b.art === 'hoch' || b.art === 'riesen')) {
      const u = b.t / b.dauer, x = S.P.cx + (b.x1 - augeX) * S.P.nu, weg = Math.abs(b.x1 - D.ich.x), heiss = weg < (b.art === 'riesen' ? 0.85 : 0.55), y = S.mauerOben + 8, r = (b.art === 'riesen' ? 0.72 : 0.46) * S.P.nu;
      c.save(); c.globalAlpha = klemme(u * 3, 0, 1); c.fillStyle = heiss ? 'rgba(255,59,59,.24)' : 'rgba(40,74,160,.18)'; c.strokeStyle = heiss ? '#ff3b3b' : '#fff'; c.lineWidth = 4; c.setLineDash([12, 9]); c.lineDashOffset = -S.zeit * 40; c.beginPath(); c.ellipse(x, y, r * mix(1.25, 0.8, u), r * 0.3 * mix(1.25, 0.8, u), 0, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(30,54,130,.4)'; c.beginPath(); c.ellipse(x, y, r * 0.6 * u, r * 0.17 * u, 0, 0, TAU); c.fill();
      if (heiss) { const s = E.flucht(D, b); pfeil(S.P.cx + s * S.w * 0.3 + s * Math.abs(Math.sin(S.zeit * 9)) * 12, y - S.h * 0.085, s, klemme(S.w * 0.085, 26, 46)); } c.restore();
    }
  }
  function pfeil(x, y, s, g) { c.save(); c.translate(x, y); c.scale(s, 1); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#fff'; c.fillStyle = '#ff3b3b'; c.beginPath(); c.moveTo(g, 0); c.lineTo(g * 0.1, -g * 0.8); c.lineTo(g * 0.1, -g * 0.34); c.lineTo(-g * 0.8, -g * 0.34); c.lineTo(-g * 0.8, g * 0.34); c.lineTo(g * 0.1, g * 0.34); c.lineTo(g * 0.1, g * 0.8); c.closePath(); c.stroke(); c.fill(); c.restore(); }

  // ---------------------------------------------------------------- Wetter und Licht
  function himmel() {
    if (S.ruhig) return; const { w, h } = S;
    if (ort === 'eisburg') { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = w * (0.2 + 0.3 * i) + Math.sin(S.zeit * 0.3 + i * 2) * w * 0.12, g = c.createLinearGradient(x, 0, x + w * 0.16, 0); const a = 0.07 + 0.05 * Math.sin(S.zeit * 0.8 + i * 1.7); g.addColorStop(0, 'rgba(60,255,170,0)'); g.addColorStop(0.5, i === 1 ? `rgba(190,90,255,${a})` : `rgba(60,255,170,${a})`); g.addColorStop(1, 'rgba(60,255,170,0)'); c.fillStyle = g; c.fillRect(x, 0, w * 0.16, h * 0.2); } c.restore(); }
  }
  function schneefall(dt, D) {
    const { w, h } = S, soll = D && D.sturm ? 1 : 0; sturm += (soll - sturm) * Math.min(1, dt * 0.8); const wind = Math.sin(S.zeit * 0.4) * 12 + sturm * 330;
    c.fillStyle = '#fff'; c.globalAlpha = 0.85; c.beginPath(); for (const f of flocken) { f.y += (f.v + sturm * 210) * dt; f.x += (wind * (0.4 + f.r * 0.22) + Math.sin(S.zeit * 1.4 + f.p) * 9) * dt; if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; } if (f.x > w + 6) f.x -= w + 12; else if (f.x < -6) f.x += w + 12; c.moveTo(f.x + f.r, f.y); c.arc(f.x, f.y, f.r * (1 + sturm * 0.5), 0, TAU); } c.fill();
    if (sturm > 0.02) {                                                              // Schneesturm: weißer Schleier und waagerechte Böen
      c.globalAlpha = (0.3 + 0.08 * Math.sin(S.zeit * 1.7)) * sturm; c.fillStyle = '#e9f1ff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineCap = 'round';
      for (const [n, l, d, v, al] of [[40, 40, 2, 760, 0.55], [22, 84, 3.4, 1250, 0.7]]) { c.globalAlpha = al * sturm; c.lineWidth = d; c.beginPath(); for (let i = 0; i < n; i++) { const y = (i * 97.3 + S.zeit * v * 0.21) % (h + 40) - 20, x = (i * 173.7 + S.zeit * v) % (w + 260) - 130; c.moveTo(x, y); c.lineTo(x - l, y - l * 0.24); } c.stroke(); }
    } c.globalAlpha = 1;
  }
  function teilchen(dt) {
    const b = bild('ball'); for (const t of teile) {
      t.t += dt; if (t.t < 0) continue; const u = t.t / t.d; t.vy += t.g * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.dreh += t.w * dt; if (u >= 1) continue; const a = 1 - u * u;
      if (t.art === 'wolke') { c.globalAlpha = a * 0.8; c.fillStyle = '#fff'; c.beginPath(); c.arc(t.x, t.y, t.r * (0.7 + u * 0.9), 0, TAU); c.fill(); } else if (t.art === 'klumpen') { c.globalAlpha = Math.min(1, a * 1.6); if (b.q) { c.save(); c.translate(t.x, t.y); c.rotate(t.dreh); c.drawImage(b.q, -t.r, -t.r, t.r * 2, t.r * 2); c.restore(); } } else if (t.art === 'papier') { c.globalAlpha = Math.min(1, a * 2); c.save(); c.translate(t.x, t.y); c.rotate(t.dreh); c.scale(1, Math.cos(t.dreh * 2)); c.fillStyle = t.farbe; c.fillRect(-t.r, -t.r * 0.6, t.r * 2, t.r * 1.2); c.restore(); } else { c.globalAlpha = a; c.fillStyle = t.farbe; c.save(); c.translate(t.x, t.y); c.rotate(t.dreh); c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? t.r * 0.38 : t.r * 1.25, w = i * Math.PI / 4; c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.fill(); c.restore(); }
    } c.globalAlpha = 1; teile = teile.filter((t) => t.t < t.d && t.y < S.h + 60);
  }
  function woerter(dt) { for (const o of worte) { o.t += dt; const u = o.t / o.d; if (u >= 1) continue; const k = u < 0.14 ? 0.5 + 0.75 * u / 0.14 : u < 0.24 ? 1.25 - 0.25 * (u - 0.14) / 0.1 : 1; c.save(); c.globalAlpha = Math.min(1, (1 - u) * 3.4); c.translate(o.x, o.y - u * 26); c.rotate(o.dreh); c.scale(k, k); c.font = `700 ${o.gr * klemme(S.w / 402, 0.85, 1.5)}px Fredoka,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = o.gr * 0.3; c.strokeStyle = INK; c.strokeText(o.text, 0, 0); c.fillStyle = o.farbe; c.fillText(o.text, 0, 0); c.restore(); } worte = worte.filter((o) => o.t < o.d); }

  // ---------------------------------------------------------------- Fingerspur und Zeigehilfe
  function fingerspur() {
    if (!spur || spur.length < 2) return; const e = spur[spur.length - 1], hoch = e.y < S.P.himmel; c.save(); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = 0.75; c.strokeStyle = hoch ? '#ffd21c' : '#fff'; c.lineWidth = klemme(S.w * 0.03, 10, 18); if (hoch) c.setLineDash([2, 24]); c.beginPath(); spur.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.restore();
    const b = bild('ball'), r = klemme(S.w * 0.05, 16, 26); if (b.q) c.drawImage(b.q, e.x - r, e.y - r, r * 2, r * 2);
  }
  function finger(x, y, druck) { c.save(); c.globalAlpha = 0.95; c.fillStyle = druck ? 'rgba(255,210,28,.55)' : 'rgba(255,255,255,.35)'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, druck ? 27 : 34, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(15,28,63,.5)'; c.beginPath(); c.arc(x, y, (druck ? 27 : 34) + 3, 0, TAU); c.stroke(); c.restore(); }
  function zeigehilfe() {
    const v = hinweis; if (!v) return; const { w, h, P } = S, t = S.zeit * 0.85 % 1;
    if (v.art === 'wisch' || v.art === 'hoch' || v.art === 'kurve') {
      const u = klemme((t - 0.12) / 0.52, 0, 1), k = weich(u), zy = v.art === 'hoch' ? P.himmel - h * 0.05 : P.kopf + P.fu * 0.3, x0 = P.cx + w * 0.02, y0 = h * 0.83, x1 = v.x ?? P.cx, bieg = v.art === 'kurve' ? w * 0.26 : 0, ort2 = (s) => ({ x: mix(x0, x1, s) + Math.sin(Math.PI * s) * bieg, y: mix(y0, zy, s) }), pkt = []; for (let s = 0; s <= k + 0.001; s += 0.05) pkt.push(ort2(s)); const e = ort2(k);
      c.save(); c.globalAlpha = t > 0.8 ? (1 - t) * 5 : 1; if (pkt.length > 1) { c.lineCap = 'round'; c.strokeStyle = '#ffd21c'; c.lineWidth = 12; c.globalAlpha *= 0.8; c.beginPath(); pkt.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke(); } finger(e.x, e.y, u > 0 && u < 1); c.restore();
    } else if (v.art === 'halt') { const p = 1 + Math.sin(S.zeit * 6) * 0.08; c.save(); c.translate(P.cx, h * 0.82); c.scale(p, p); finger(0, 0, true); c.strokeStyle = 'rgba(255,210,28,.8)'; c.lineWidth = 4; for (const q of [0, 0.5]) { const u = (S.zeit * 0.9 + q) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.arc(0, 0, 30 + u * 46, 0, TAU); c.stroke(); } c.restore(); } else if (v.art === 'rutsch') { const x = P.cx + (v.s || 1) * weich(klemme(t * 1.5, 0, 1)) * w * 0.3; finger(x, h * 0.82, true); } else if (v.art === 'reib') { finger(P.cx + Math.sin(S.zeit * 5) * w * 0.26, h * 0.46 + Math.sin(S.zeit * 2.1) * h * 0.14, true); }
  }

  // ---------------------------------------------------------------- Ein Bild
  S.zeichne = (D, dt) => {
    S.zeit += dt; const { w, h, dpr, P } = S; augeX += ((D ? D.ich.x : 0) - augeX) * Math.min(1, dt * 14); if (S.menue) augeX = 0;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; const g = hinten(); hintenDa = !!g; if (!g) { c.fillStyle = '#cfe2ff'; c.fillRect(0, 0, w, h); }
    ruettel = Math.max(0, ruettel - dt * 38); const rx = ruettel ? zufall(-ruettel, ruettel) : 0, ry = ruettel ? zufall(-ruettel, ruettel) * 0.7 : 0; c.save(); c.translate(rx, ry);
    if (S.zoom > 0) { const k = 1 + S.zoom * 0.55; c.translate(mix(w / 2, w / 2, 1), mix(S.zy, h * 0.42, S.zoom)); c.scale(k, k); c.translate(-mix(w / 2, S.zx, S.zoom), -S.zy); }
    if (g) c.drawImage(g, -g.rand - augeX * w * 0.022, 0, g.width / dpr, h); himmel();
    if (D) {
      spuren(); if (setze(wand, D.drueben.mauer, dt)) wand.stand = ''; if (setze(schanze, D.hier.mauer, dt)) schanze.stand = '';
      const m = wandBild(), a = punkt(-2.05, 0, 1), hinter = (b) => b.von === 'ich' && b.art === 'hoch' && b.t / b.dauer > 0.93; if (D.drueben.dach) dachstuhl(D.drueben.dach, false);
      c.save(); c.beginPath(); c.rect(-60, -h, w + 120, h + P.yF - 0.7 * P.fu); c.rect(a.x + 0.07 * P.fu, P.yF - 0.71 * P.fu, 3.96 * P.fu, 0.67 * P.fu); c.clip(); if (D.koeder) koeder(D.koeder); for (const q of [...D.drueben.leute].sort((p, q2) => p.h - q2.h)) tier(D, q); for (const b of D.baelle) if (hinter(b)) ball(D, b); c.restore();
      c.save(); c.globalAlpha = 0.16; c.fillStyle = '#3f62b5'; c.beginPath(); c.ellipse(P.cx - augeX * P.kf * P.fu, P.yF, 2.12 * P.fu, 0.1 * P.fu, 0, 0, TAU); c.fill(); c.restore(); if (m) c.drawImage(m, a.x, P.yF - m.height / dpr + 0.05 * P.fu, m.width / dpr, m.height / dpr);
      if (D.drueben.dach) dachstuhl(D.drueben.dach, true); if (D.hund) hund(D); const lager = [...D.baelle].sort((p, q) => E.lage(q).d - E.lage(p).d).filter((b) => !hinter(b)); if (D.mann) { for (const b of lager) if (E.lage(b).d > 0.5) ball(D, b); schneemann(D.mann); } if (D.ding) ding(D); for (const b of lager) if (!D.mann || E.lage(b).d <= 0.5) ball(D, b);
    }
    teilchen(dt); c.restore(); schneefall(dt, D);
    if (D && !S.menue) { c.save(); c.translate(rx * 0.6, ry * 0.6); meineSeite(D, dt); warnung(D); c.restore(); }
    woerter(dt); if (D && !S.menue) fingerspur();
    // Schnee und Eis auf der Scheibe
    for (const k of klatsche) { k.t += dt; if (k.t > 0.11) { backe(k); k.weg = true; } else { const b = bild('klatscher-' + k.n), s = k.b * (0.55 + 0.5 * k.t / 0.11); if (b.q) { c.save(); c.translate(k.x, k.y); c.rotate(k.r); c.drawImage(b.q, -s / 2, -s / 2, s, s * b.h / b.w); c.restore(); } } } klatsche = klatsche.filter((k) => !k.weg);
    if (scheibe.da) { scheibe.alter += dt; const weg = scheibe.art === 'eis' ? 0 : klemme((scheibe.alter - 5.5) / 1.6, 0, 1); c.globalAlpha = 1 - weg; c.drawImage(scheibe.c, 0, 0, w, h); c.globalAlpha = 1; if (weg >= 1) S.scheibeFrei(); }
    if (blitz > 0) { blitz = Math.max(0, blitz - dt * 3); c.globalAlpha = blitz; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; } zeigehilfe();
  };
  S.blitz = (v) => { if (!S.ruhig) blitz = Math.max(blitz, v); };
  S.bereit = () => hintenDa;
  S.modus = (menue) => { if (S.menue !== menue) { S.menue = menue; perspektive(); wand.stand = ''; } };
  groesse(); S.groesse = groesse;
  return S;
}
