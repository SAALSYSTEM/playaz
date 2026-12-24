// Schornstein-Post – alles, was auf die Leinwand kommt: Himmel, Häuser mit Lichterketten, Schlitten, Störenfriede, Baum, Effekte.
import * as E from './engine.js';
import { MASSE } from './masse.js';
import { bild, TIERE } from './bilder.js';

const { H, BODEN } = E;
export const FARBE = ['#ff4a5c', '#4fb4ff', '#46d47a', '#ffd21c'];
const BUNT = ['#ff4a5c', '#ffd21c', '#46d47a', '#4fb4ff', '#ff8ad8'];
export const SPRITE = ['g-rot', 'g-blau', 'g-gruen', 'g-gold'];
const TAU = Math.PI * 2, klemme = (v, a, b) => v < a ? a : v > b ? b : v, weich = (t) => t * t * (3 - 2 * t);
const federt = (t) => t >= 1 ? 1 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);   // kleiner Überschwinger

export function Szene(cv) {
  const c = cv.getContext('2d', { alpha: false });
  const S = { W: 370, k: 1, cw: 0, ch: 0, dpr: 1, oben: 0, t: 0, ruhig: false };
  const teile = [], texte = [], sinkt = [], ringe = [], raketen = [], flocken = [], cache = new Map();
  let welt = 'dorf', weltAlt = null, weltT = 1, weiss = 0, wackel = 0;

  // ---------------------------------------------------------------- Größe
  S.groesse = () => {
    S.cw = window.innerWidth; S.ch = window.innerHeight; S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(S.cw * S.dpr); cv.height = Math.round(S.ch * S.dpr);
    S.k = Math.min(S.ch / H, S.cw / 330); S.W = S.cw / S.k; S.dy = S.ch - H * S.k;   // Boden bleibt unten, bei sehr schmalen Schirmen mehr Himmel
    S.oben = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--oben')) || 0;
    cache.clear(); flocken.length = 0;
    for (let i = 0; i < Math.min(90, S.cw * S.ch / 5200); i++) flocken.push({ x: Math.random() * S.cw, y: Math.random() * S.ch, r: 0.8 + Math.random() * 2.3, v: 22 + Math.random() * 40, p: Math.random() * TAU });
  };
  S.weltSetzen = (id, sofort) => { if (id === welt && weltT >= 1) return; weltAlt = sofort ? null : welt; welt = id; weltT = sofort ? 1 : 0; };
  const vorgemalt = (key, w, h, f) => { let q = cache.get(key); if (!q) { q = document.createElement('canvas'); const m = S.k * S.dpr; q.width = Math.max(1, Math.ceil(w * m)); q.height = Math.max(1, Math.ceil(h * m)); const g = q.getContext('2d'); g.scale(m, m); f(g, w, h); cache.set(key, q); } return q; };
  const glanz = (f) => vorgemalt('gl' + f, 100, 100, (g) => { const r = g.createRadialGradient(50, 50, 0, 50, 50, 50); r.addColorStop(0, f); r.addColorStop(0.35, f + '88'); r.addColorStop(1, f + '00'); g.fillStyle = r; g.fillRect(0, 0, 100, 100); });
  function leuchte(x, y, r, f, a = 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(glanz(f), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  // Bild zeichnen: anker 'u' = Unterkante, sonst Mitte
  function male(name, x, y, { h, w, anker = 'm', spiegel = false, dreh = 0, a = 1, sk = 1 } = {}) {
    const b = bild(name); if (!b.q) return;
    const hh = h || w * b.h / b.w, ww = w || h * b.w / b.h;
    c.save(); c.translate(x, y); if (dreh) c.rotate(dreh); c.scale(spiegel ? -sk : sk, sk); if (a < 1) c.globalAlpha *= a;
    c.drawImage(b.q, -ww / 2, anker === 'u' ? -hh : -hh / 2, ww, hh); c.restore();
  }
  function stern4(x, y, r, dreh = 0) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.36 : r, w = dreh + i * Math.PI / 4; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * q, y + Math.sin(w) * q); } c.closePath(); }

  // ---------------------------------------------------------------- Effekte
  const teil = (o) => { if (teile.length < 420) teile.push({ vx: 0, vy: 0, g: 0, l: 0.8, L: 0.8, r: 3, f: '#fff', art: 'punkt', ...o, L: o.l || 0.8 }); };
  S.funken = (x, y, farben, n, v = 150, hoch = 0) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.3 + Math.random() * 0.8); teil({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - hoch, g: 260, l: 0.5 + Math.random() * 0.6, r: 1.6 + Math.random() * 2.6, f: farben[i % farben.length], art: i % 3 ? 'punkt' : 'stern' }); } };
  S.schneepuff = (x, y, n = 12) => { for (let i = 0; i < n; i++) teil({ x, y, vx: (Math.random() - 0.5) * 150, vy: -30 - Math.random() * 110, g: 320, l: 0.5 + Math.random() * 0.4, r: 2.5 + Math.random() * 3.5, f: '#f4f8ff' }); };
  S.herz = (x, y) => { for (let i = 0; i < 3; i++) teil({ x: x + (i - 1) * 9, y, vx: (i - 1) * 16, vy: -58 - i * 8, l: 1.1, r: 7, f: '#ff6f91', art: 'herz' }); };
  S.text = (x, y, t, f = '#fff', g = 22, fest = false) => { if (texte.length < 14) texte.push({ x, y, t, f, g, l: 1.15, fest }); };   // fest: bleibt am Bildschirm stehen (x ohne Kamera)
  S.ring = (x, y, f, r = 90) => ringe.push({ x, y, f, r, t: 0 });
  S.versenke = (x, y, typ) => sinkt.push({ x, y, typ, t: 0 });
  S.rakete = (x, y) => raketen.push({ x, y0: BODEN, y, t: 0, f: BUNT[Math.floor(Math.random() * BUNT.length)] });
  S.wackeln = (n) => { if (!S.ruhig) wackel = Math.max(wackel, n); };
  S.blitz = (a) => { if (!S.ruhig) weiss = Math.max(weiss, a); };
  S.leeren = () => { for (const l of [teile, texte, sinkt, ringe, raketen]) l.length = 0; weiss = wackel = 0; };

  // ---------------------------------------------------------------- Hintergrund
  function himmelbild(id, kam, a) {
    const b = bild('himmel-' + id), mehr = S.dy / S.k, hh = H + 4 + mehr, ww = hh * b.w / b.h, von = kam * 0.09; if (!b.q) return;
    c.globalAlpha = a;
    for (let i = Math.floor(von / ww); i * ww < von + S.W; i++) { const x = i * ww - von; c.save(); c.translate(i % 2 ? x + ww : x, -2 - mehr); if (i % 2) c.scale(-1, 1); c.drawImage(b.q, 0, 0, ww + 0.5, hh); c.restore(); }
    c.globalAlpha = 1;
  }
  const welle = (x) => Math.sin(x / 97) * 5 + Math.sin(x / 41 + 1) * 2.4;
  function schneeflaeche(kam, y0, f, plus) {
    c.fillStyle = f; c.beginPath(); c.moveTo(0, H + 60); for (let x = 0; x <= S.W + 16; x += 16) c.lineTo(x, y0 + welle(x + kam + plus)); c.lineTo(S.W + 16, H + 60); c.closePath(); c.fill();
  }
  const verlauf = (key, y0, y1, ...f) => { const kk = 'v' + key; let g = cache.get(kk); if (!g) { g = c.createLinearGradient(0, y0, 0, y1); f.forEach((q, i) => g.addColorStop(i / (f.length - 1), q)); cache.set(kk, g); } return g; };

  // ---------------------------------------------------------------- Häuser
  function haus(z, st, ui) {
    const x = z.x - ui.kam; if (x > S.W + 80 || x + z.w < -80) return;
    const y = BODEN - z.h, an = bild('haus-' + z.id), aus = bild('haus-' + z.id + '-dunkel'), o = E.oeffnung(z), ox = o.x - ui.kam;
    const zeichne = (b) => { if (!b.q) return; if (z.spiegel) { c.save(); c.translate(x + z.w, y); c.scale(-1, 1); c.drawImage(b.q, 0, 0, z.w, z.h); c.restore(); } else c.drawImage(b.q, x, y, z.w, z.h); };
    if (z.licht < 1) zeichne(aus);
    if (z.licht > 0) {
      if (z.licht < 1) { c.save(); c.beginPath(); c.arc(ox, o.y + 14, weich(z.licht) * Math.hypot(z.w, z.h) * 1.05, 0, TAU); c.clip(); zeichne(an); c.restore(); } else zeichne(an);
      const fl = 0.9 + Math.sin(S.t * 3 + z.nr) * 0.1;
      leuchte(x + z.w / 2, BODEN - z.h * 0.34, z.w * 0.72, '#ffb648', 0.3 * z.licht * fl);
      // Lichterkette: Lämpchen entlang der Dachkante funkeln nacheinander
      const p = MASSE[z.id].profil, n = p.length;
      for (let i = 0; i < n; i++) { const u = i / (n - 1), xx = x + u * z.w, yy = BODEN - p[z.spiegel ? n - 1 - i : i] + 13; if (Math.abs(xx - ox) < 22 || Math.hypot(xx - ox, yy - o.y) > weich(z.licht) * 420) continue; const h = 0.55 + 0.45 * Math.sin(S.t * 4.2 + i * 1.7 + z.nr); leuchte(xx, yy, 7 + 4 * h, BUNT[i % 5], 0.55 + 0.45 * h); }
    }
    if (z.gold) leuchte(ox, o.y, 60, '#ffd21c', 0.4);
  }
  function rauchwolke(z) { const s = E.raucht(z); if (!s || S.ruhig && Math.random() > 0.3) return; const o = E.oeffnung(z); if (Math.random() < (s === 1 ? 0.6 : 0.14)) teil({ x: o.x + (Math.random() - 0.5) * 22, y: o.y - 2, vx: (Math.random() - 0.5) * 34, vy: s === 1 ? -150 - Math.random() * 90 : -34, l: s === 1 ? 0.75 : 0.6, r: s === 1 ? 9 + Math.random() * 8 : 5, f: '#e8eefc', art: 'rauch' }); }
  function katze(z, kam) {
    const p = E.katzePos(z), k = z.katze, froh = k.satt > 0;
    if (z.bedient && !froh) { male('katze-froh', p.x - kam, p.y + 5, { h: 44, anker: 'u', spiegel: p.seite > 0 }); return; }
    male(froh ? 'katze-froh' : 'katze', p.x - kam, p.y + 5, { h: froh ? 46 : 52, anker: 'u', spiegel: p.seite > 0, dreh: p.luft ? p.seite * -0.12 : 0, sk: froh ? 1 : 1 + Math.sin(S.t * 6) * 0.02 });
  }
  function wunsch(z, kam) {
    if (z.bedient || z.vorbei) return;
    const o = E.oeffnung(z), fahrend = !!z.vx, x = (fahrend ? o.x + 50 : z.x + z.w / 2) - kam, y = fahrend ? o.y - 40 : Math.max(BODEN - z.h * 0.4, BODEN - 128), nah = klemme(1 - Math.abs(o.x - kam - S.W * 0.55) / (S.W * 0.6), 0, 1), r = 25 + nah * 4 + Math.sin(S.t * 5 + z.nr) * 0.8;
    c.fillStyle = '#ffffff'; c.strokeStyle = FARBE[z.wunsch]; c.lineWidth = 4;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
    male(SPRITE[z.wunsch], x, y, { h: r * 1.36 });
  }
  function schlotGlut(z, kam) { if (z.bedient || z.vorbei) return; const o = E.oeffnung(z); leuchte(o.x - kam, o.y + 2, 30 + Math.sin(S.t * 5) * 3, FARBE[z.wunsch], 0.75); }

  function laterne(x) {
    c.strokeStyle = '#151a3e'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, BODEN + 12); c.lineTo(x, BODEN - 52); c.stroke();
    c.fillStyle = '#ffe6a0'; c.beginPath(); c.roundRect(x - 7, BODEN - 72, 14, 20, 4); c.fill(); c.strokeStyle = '#151a3e'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(x, BODEN - 73, 11, 5, 0, 0, TAU); c.fill();
    leuchte(x, BODEN - 60, 62, '#ffc45c', 0.62);
  }

  // ---------------------------------------------------------------- Schlitten
  function schlitten(x, y, st, ui) {
    const s = st ? st.s : { vx: 0, vy: 0, wackel: 0 }, links = ui.links, r = links ? -1 : 1;
    const kipp = klemme(s.vy * 0.0007, -0.2, 0.2) + (s.wackel > 0 ? Math.sin(S.t * 34) * 0.16 * s.wackel : 0) + Math.sin(S.t * 2.3) * 0.02;
    const yy = y + Math.sin(S.t * 3.1) * 2.6 - (ui.stoss || 0) * 9;
    c.save(); c.translate(x, yy); c.scale(r * (ui.gross || 1), ui.gross || 1); c.rotate(kipp - (ui.stoss || 0) * 0.07);
    if (st && st.zauber > 0) { leuchte(4, 0, 104, ['#ffd21c', '#ff8ad8', '#4fb4ff'][Math.floor(S.t * 6) % 3], 0.6); }
    const f = Math.floor(S.t * 6.5) % 2, n = 'tier-' + ui.tier, bob = (p) => Math.sin(S.t * 20 + p) * 1.8;
    male(n + (f ? '-b' : ''), 88, -8 + bob(1), { w: 78 });
    c.strokeStyle = '#ffcf5c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(24, -10); c.quadraticCurveTo(52, 6, 86, -4); c.stroke();
    male(n + (f ? '' : '-b'), 74, 2 + bob(0), { w: 84 });
    c.beginPath(); c.moveTo(19, -8); c.quadraticCurveTo(44, 14, 70, 6); c.stroke();
    male('schlitten', -20, -4, { w: 124 });
    if (st && s.stumm > 0 && ui.schnee > 0) { c.fillStyle = '#f7faff'; c.beginPath(); c.arc(-4, -18, 17, 0, TAU); c.arc(14, -8, 12, 0, TAU); c.arc(-24, -10, 12, 0, TAU); c.fill(); }
    c.restore();
  }
  S.spurTeil = (x, y, art) => {
    if (art === 'regenbogen') teil({ x, y: y + (Math.random() - 0.5) * 16, vx: -20, l: 0.9, r: 4.2, f: `hsl(${(S.t * 260) % 360} 95% 66%)` });
    else if (art === 'herzen') { if (Math.random() < 0.5) teil({ x, y: y + (Math.random() - 0.5) * 14, vy: -8, l: 1, r: 5, f: '#ff7fa0', art: 'herz' }); }
    else if (art === 'flocken') teil({ x, y: y + (Math.random() - 0.5) * 18, vy: 16, l: 1.1, r: 4.4, f: '#dff1ff', art: 'flocke' });
    else teil({ x, y: y + (Math.random() - 0.5) * 16, vy: 22, l: 0.85, r: 2 + Math.random() * 2.6, f: Math.random() < 0.5 ? '#ffe27a' : '#ffb52e', art: Math.random() < 0.3 ? 'stern' : 'punkt' });
  };

  // ---------------------------------------------------------------- Zielstern und Flugbahn
  function zielhilfe(st, v) {
    const x = v.x - st.kam, y = v.y - 12, gut = v.treffer, x0 = st.s.x - 8, y0 = st.s.y + 20, tx = v.t;
    if (st.phase !== 'baum') { c.fillStyle = gut ? '#ffe36a' : 'rgba(255,255,255,.75)'; for (let i = 1; i < 8; i++) { const u = i / 8, t = u * tx, px = x0 + (x - x0) * u, py = y0 + (y + 12 - y0) * ((40 * t + 0.5 * E.G * t * t) / Math.max(1, 40 * tx + 0.5 * E.G * tx * tx)); c.globalAlpha = 0.35 + 0.5 * u; c.beginPath(); c.arc(px, py, gut ? 3 : 2.3, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    const r = gut ? 17 + Math.sin(S.t * 18) * 2.5 : 11;
    if (gut) leuchte(x, y, 46, '#ffd21c', 0.9);
    c.fillStyle = gut ? '#ffe03a' : 'rgba(255,255,255,.92)'; c.strokeStyle = '#1d2350'; c.lineWidth = 2.5; stern4(x, y, r, S.t * (gut ? 2.4 : 0.8)); c.fill(); c.stroke();
  }

  // ---------------------------------------------------------------- Der große Baum
  function baum(st, ui) {
    const b = st.baum, br = E.BAUM.w * b.k, hh = E.BAUM.h * b.k, x = b.x - ui.kam, y = E.BAUM.y, anteil = b.da / b.n;
    leuchte(x, y - hh * 0.5, 330, '#ffb648', 0.12 + 0.4 * anteil);
    const q = bild('baum'); if (q.q) c.drawImage(q.q, x - br / 2, y - hh, br, hh);
    // Lichterketten: gehen mit jedem Geschenk ein Stück weiter an
    const reihen = 6; for (let r = 0; r < reihen; r++) {
      const v = (r + 1) / (reihen + 0.6), yy = y - hh * (0.93 - v * 0.78), half = br * (0.1 + v * 0.36), an = anteil * reihen > r, n = 5 + r * 2;
      for (let i = 0; i <= n; i++) { const u = i / n, px = x - half + 2 * half * u, py = yy + Math.sin(u * Math.PI) * (10 + r * 2) + u * 12, p = 0.55 + 0.45 * Math.sin(S.t * 5 + i * 1.3 + r); if (an) { leuchte(px, py, 12 + 6 * p, BUNT[(i + r) % 5], 0.8); c.fillStyle = BUNT[(i + r) % 5]; c.beginPath(); c.arc(px, py, 3.4, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.globalAlpha = p; c.beginPath(); c.arc(px, py, 1.5, 0, TAU); c.fill(); c.globalAlpha = 1; } else { c.fillStyle = 'rgba(210,222,255,.4)'; c.beginPath(); c.arc(px, py, 1.7, 0, TAU); c.fill(); } }
    }
    for (const h of b.haken) {
      const hx = x + h.dx, hy = h.y;
      if (h.an) { h.t += 1 / 60; male(SPRITE[h.typ], hx, hy + 2, { h: 36, sk: federt(Math.min(1, h.t * 2.4)), dreh: Math.sin(S.t * 2 + h.i) * 0.06 }); }
      else if (h.aktiv) { const p = 0.5 + 0.5 * Math.sin(S.t * 6 + h.i); leuchte(hx, hy, 34 + p * 8, FARBE[h.typ], 0.75); c.fillStyle = '#fff'; c.strokeStyle = FARBE[h.typ]; c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, 19 + p * 2, 0, TAU); c.fill(); c.stroke(); male(SPRITE[h.typ], hx, hy, { h: 27, a: 0.92 }); }
    }
    if (b.da >= b.n) { const t = Math.min(1, b.fertigT * 1.8), yy = y - hh + 6; leuchte(x, yy, 150 * t, '#ffe27a', 0.95); male('stern', x, yy, { h: 74, sk: federt(t), dreh: Math.sin(S.t * 2) * 0.08 }); }
  }

  // ---------------------------------------------------------------- Kopfzeile: eine Lichterkette, ein Lämpchen je Haus
  function kette(st, ui) {
    const x0 = 70, x1 = S.cw - 70, y = S.oben + 24, n = st.modus === 'endlos' ? E.KERZEN : st.gesamt + (st.c.haken ? st.c.haken : 0), len = x1 - x0;
    if (st.modus === 'endlos') return;
    const bogen = (u) => y + Math.sin(u * Math.PI * Math.max(2, Math.round(len / 90))) ** 2 * 7;
    c.strokeStyle = 'rgba(12,16,40,.85)'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 60; i++) c[i ? 'lineTo' : 'moveTo'](x0 + len * i / 60, bogen(i / 60)); c.stroke();
    const hs = ui.haeuser, r = klemme(len / n * 0.36, 2.6, 6);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = x0 + len * u, yy = bogen(u) + r + 1, z = i < hs.length ? hs[i] : null, h = !z && st.baum ? st.baum.haken[i - hs.length] : null, an = z ? z.bedient : h ? h.an : false, f = z ? FARBE[z.wunsch] : h ? FARBE[h.typ] : '#fff', weg = z && z.vorbei && !z.bedient;
      if (an) { const p = 0.6 + 0.4 * Math.sin(S.t * 4 + i); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * p + 0.3; c.drawImage(glanz(f), x - r * 3, yy - r * 3, r * 6, r * 6); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      c.fillStyle = an ? f : weg ? '#20264e' : 'rgba(235,240,255,.45)'; c.strokeStyle = 'rgba(12,16,40,.8)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, yy, r * 0.82, r, 0, 0, TAU); c.fill(); c.stroke();
    }
  }

  // ---------------------------------------------------------------- Ein Bild
  // ui: { kam, tier, spur, hilfe, v (Vorhersage), haeuser, schnee, einflug, rueck, links }
  S.zeichne = (st, ui, dt) => {
    S.t += dt; if (weltT < 1) { weltT = Math.min(1, weltT + dt / 1.6); if (weltT >= 1) weltAlt = null; }
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#0a1230'; c.fillRect(0, 0, S.cw, S.ch);
    const m = S.dpr * S.k; let wx = 0, wy = 0; if (wackel > 0) { wx = (Math.random() - 0.5) * wackel; wy = (Math.random() - 0.5) * wackel; wackel = Math.max(0, wackel - dt * 30); }
    c.setTransform(m, 0, 0, m, wx * S.dpr, S.dy * S.dpr + wy * S.dpr);
    if (weltAlt) himmelbild(weltAlt, ui.kam, 1); himmelbild(welt, ui.kam, weltAlt ? weich(weltT) : 1);
    for (let i = 0; i < 16; i++) { const x = ((i * 137.5) % 1000) / 1000 * S.W, y = 30 + (i * 83) % 240, p = Math.sin(S.t * 1.7 + i * 2.1); if (p > 0.35) { c.globalAlpha = (p - 0.35) * 1.3; c.fillStyle = '#fff'; stern4(x, y, 2.5 + p * 3.2); c.fill(); } } c.globalAlpha = 1;
    c.fillStyle = verlauf('dunst', BODEN - 120, BODEN + 10, 'rgba(140,168,235,0)', 'rgba(140,168,235,.3)'); c.fillRect(0, BODEN - 120, S.W, 140);
    schneeflaeche(ui.kam * 0.8, BODEN - 12, verlauf('s1', BODEN - 20, BODEN + 60, '#a9bdee', '#7f97d6'), 60);
    if (st) spielwelt(st, ui, dt);
    else for (let x = -((ui.kam) % 330); x < S.W + 60; x += 330) laterne(x + 120);
    schneeflaeche(ui.kam * 1.12, BODEN + 46, verlauf('s3', BODEN + 40, H, '#dfe9ff', '#8fa6e2', '#3f5199'), 300);
    if (st) vorne(st, ui, dt);
    effekte(ui, dt);
    // Schneefall und Wind über allem
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); const wind = st ? st.windStaerke : 0;
    c.fillStyle = '#fff'; for (const f of flocken) { f.y += f.v * dt * (S.ruhig ? 0.4 : 1); f.x += (Math.sin(S.t + f.p) * 9 - wind * 330 - (ui.tempo || 0) * 0.25) * dt; if (f.y > S.ch + 4) { f.y = -4; f.x = Math.random() * S.cw; } if (f.x < -6) f.x += S.cw + 12; if (f.x > S.cw + 6) f.x -= S.cw + 12; c.globalAlpha = 0.35 + f.r * 0.17; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (wind > 0.05) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = S.ch * (0.14 + i * 0.075), l = 60 + (i * 47) % 70, x = S.cw + 90 - ((S.t * 560 + i * 173) % (S.cw + 230)); c.globalAlpha = 0.38 * wind; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.5, y - 9, x + l, y + Math.sin(i) * 6); c.stroke(); } c.globalAlpha = 1; }
    if (st && !ui.rueck) kette(st, ui);
    if (weiss > 0) { c.fillStyle = `rgba(255,250,225,${Math.min(0.6, weiss)})`; c.fillRect(0, 0, S.cw, S.ch); weiss -= dt * 1.5; }
  };

  function spielwelt(st, ui) {
    const kam = ui.kam;
    // Tannen in den Lücken, dann Häuser
    const hs = ui.haeuser;
    for (let i = 1; i < hs.length; i++) { const a = hs[i - 1].x + hs[i - 1].w, l = hs[i].x - a, x = a + l / 2 - kam; if (x < -70 || x > S.W + 70 || l < 46) continue; if (l > 300) { for (let q = 60; q < l - 40; q += 118) male('tanne', a + q - kam, BODEN + 10, { h: 74 + (q * 7) % 34, anker: 'u' }); continue; } if (!st.maenner.some((m) => Math.abs(m.x - a - l / 2) < 30)) male('tanne', x, BODEN + 8, { h: Math.min(96, 46 + l * 0.5), anker: 'u' }); }
    for (const z of st.ziele) if (z.art === 'haus') { haus(z, st, ui); if (z.x - kam < S.W + 60 && z.x + z.w - kam > -60) { if (z.rauch && !z.bedient) rauchwolke(z); schlotGlut(z, kam); if (z.katze) katze(z, kam); } }
    for (let i = 1; i < hs.length; i++) { const a = hs[i - 1].x + hs[i - 1].w, l = hs[i].x - a, x = a + l / 2 - kam; if (l < 46 && l > 14 && x > -70 && x < S.W + 70 && !st.maenner.some((m) => Math.abs(m.x - a - l / 2) < 30)) laterne(x); }
    schneeflaeche(kam, BODEN - 6, verlauf('s2', BODEN, BODEN + 90, '#eef4ff', '#a7bbec'), 0);
    for (const z of hs) { const x = z.x - kam; if (x > S.W + 60 || x + z.w < -60 || !z.bedient) continue; z.auf = Math.min(1, (z.auf || 0) + 1 / 26); const tx = x + z.w * (z.nr % 2 ? 0.3 : 0.7), huepf = z.auf >= 1 ? Math.abs(Math.sin(S.t * 5 + z.nr)) * 7 : 0; male(TIERE[z.nr % TIERE.length], tx, BODEN + 13 - huepf, { h: 58, anker: 'u', sk: federt(z.auf) }); }
    for (const m of st.maenner) { const x = m.x - kam; if (x < -60 || x > S.W + 60) continue; const holt = m.zustand === 'holt' ? Math.sin(m.t * 22) * 0.08 : 0; male('mann', x, BODEN + 18, { h: 92, anker: 'u', spiegel: true, dreh: holt }); if (m.zustand === 'holt') { c.fillStyle = '#ffd21c'; c.strokeStyle = '#1d2350'; c.lineWidth = 5; c.font = '700 40px Fredoka, sans-serif'; c.textAlign = 'center'; c.strokeText('!', x, BODEN - 88); c.fillText('!', x, BODEN - 88); } }
    for (const z of st.ziele) if (z.art !== 'haus') { const x = z.x - kam; if (x > S.W + 120 || x + z.w < -120) continue; const hub = z.art === 'lok' ? Math.sin(S.t * 22) * 0.8 : Math.abs(Math.sin(S.t * 5)) * 4; schlotGlut(z, kam); male(z.art, x + z.w / 2, BODEN + 26 - hub, { h: z.h, w: z.w, anker: 'u' }); if (z.bedient) leuchte(x + z.w / 2, BODEN - 20, 80, '#ffd21c', 0.5); if (z.art === 'lok' && Math.random() < 0.12) teil({ x: E.oeffnung(z).x, y: E.oeffnung(z).y + 18, vx: -30, vy: -50, l: 0.9, r: 8, f: '#e8eefc', art: 'rauch' }); }
    for (const z of st.ziele) { const o = E.oeffnung(z).x - kam; if (o > -60 && o < S.W + 60) wunsch(z, kam); }
    if (st.baum) baum(st, ui);
  }

  function vorne(st, ui, dt) {
    const kam = ui.kam;
    for (const q of st.sterne) { const x = q.x - kam; if (q.da && x > -30 && x < S.W + 30) male('zimt', x, q.y + Math.sin(S.t * 3 + q.x) * 3, { h: 31, dreh: Math.sin(S.t * 1.6 + q.x) * 0.35 }); }
    for (const q of st.glocken) { const x = q.x - kam; if (q.da && x > -60 && x < S.W + 60) { leuchte(x, q.y, 58, '#ffd21c', 0.7); male('glocke', x, q.y, { h: 52, dreh: Math.sin(S.t * 5) * 0.28 }); } }
    for (const b of st.ballons) { const x = b.x - kam; if (x > -80 && x < S.W + 80) male('ballon', x, b.y + 16, { h: 118, dreh: Math.sin(S.t + b.x) * 0.05 }); }
    for (const w of st.winde) if (st.wind && kam + 200 > w.x0 && kam < w.x1) { male('wolke', S.W - 62 + Math.sin(S.t * 9) * 4, 150 + Math.sin(S.t * 2) * 8, { w: 118, sk: 1 + Math.sin(S.t * 9) * 0.03 }); break; }
    if (st.phase === 'baum' && st.wind) male('wolke', S.W - 58 + Math.sin(S.t * 9) * 4, 186, { w: 104 });
    // Geschenke
    for (const p of st.pakete) {
      const x = p.x - kam; if (x < -40 || x > S.W + 40) continue;
      if (p.zustand === 'schnee') { male(SPRITE[p.typ], x, BODEN + 20, { h: 30, dreh: 0.35, a: klemme(14 - p.alter, 0, 1) }); continue; }
      if (p.heim) leuchte(x, p.y, 40, '#ffd21c', 0.9);
      if (!S.ruhig && Math.random() < 0.5) teil({ x: p.x, y: p.y, vy: 10, l: 0.4, r: 2, f: p.heim ? '#ffe27a' : '#ffffff' });
      male(SPRITE[p.typ], x, p.y, { h: 36, dreh: Math.sin(p.dreh) * 0.5 });
    }
    for (let i = sinkt.length - 1; i >= 0; i--) { const q = sinkt[i]; q.t += dt; if (q.t > 0.16) { sinkt.splice(i, 1); continue; } c.save(); c.beginPath(); c.rect(q.x - kam - 40, q.y - 60, 80, 62); c.clip(); male(SPRITE[q.typ], q.x - kam, q.y + q.t * 210, { h: 36 }); c.restore(); }
    for (const b of st.baelle) { c.fillStyle = '#fff'; c.strokeStyle = '#8fa6e2'; c.lineWidth = 2.5; c.beginPath(); c.arc(b.x - kam, b.y, 12, 0, TAU); c.fill(); c.stroke(); }
    // Schlitten mit Glitzerspur
    if (ui.v && ui.hilfe && !ui.rueck) zielhilfe(st, ui.v);
    const ein = ui.einflug > 0 ? weich(ui.einflug) * 300 : 0, x = st.s.x - ein;
    if (Math.random() < dt * 34) S.spurTeil(kam + x - 74, st.s.y + 24, ui.spur);
    if (st.zauber > 0 && Math.random() < dt * 50) S.spurTeil(kam + x + Math.random() * 60 - 40, st.s.y + Math.random() * 40 - 20, 'regenbogen');
    schlitten(x, st.s.y, st, ui);
    for (const e of st.elstern) if (e.zustand !== 'wartet' && e.zustand !== 'fertig') { const f = e.zustand === 'sitzt' ? 0 : Math.floor(S.t * 9) % 2; if (e.zustand !== 'flieht') leuchte(e.x - kam, e.y, 46, '#ff4a5c', 0.35 + 0.25 * Math.sin(S.t * 12)); male(f ? 'elster-b' : 'elster-a', e.x - kam, e.y, { w: 62, spiegel: e.zustand === 'flieht' }); }
  }

  function effekte(ui, dt) {
    const kam = ui.kam;
    for (let i = ringe.length - 1; i >= 0; i--) { const r = ringe[i]; r.t += dt / 0.6; if (r.t >= 1) { ringe.splice(i, 1); continue; } c.globalAlpha = 1 - r.t; c.strokeStyle = r.f; c.lineWidth = 7 * (1 - r.t) + 1; c.beginPath(); c.arc(r.x - kam, r.y, 8 + weich(r.t) * r.r, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    for (let i = teile.length - 1; i >= 0; i--) {
      const p = teile[i]; p.l -= dt; if (p.l <= 0) { teile.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = p.l / p.L, x = p.x - kam; if (x < -40 || x > S.W + 40) continue;
      c.globalAlpha = Math.min(1, u * 1.6);
      if (p.art === 'rauch') { c.globalAlpha = u * 0.5; c.fillStyle = p.f; c.beginPath(); c.arc(x, p.y, p.r * (1.9 - u), 0, TAU); c.fill(); }
      else if (p.art === 'stern') { c.fillStyle = p.f; stern4(x, p.y, p.r * 2.1 * u + 1, p.l * 6); c.fill(); }
      else if (p.art === 'herz') { c.fillStyle = p.f; const r = p.r; c.beginPath(); c.moveTo(x, p.y + r); c.bezierCurveTo(x - r * 2, p.y - r * 0.4, x - r * 0.7, p.y - r * 1.5, x, p.y - r * 0.4); c.bezierCurveTo(x + r * 0.7, p.y - r * 1.5, x + r * 2, p.y - r * 0.4, x, p.y + r); c.fill(); }
      else if (p.art === 'flocke') { c.strokeStyle = p.f; c.lineWidth = 1.6; c.beginPath(); for (let q = 0; q < 3; q++) { const a = q * Math.PI / 3 + p.l * 2; c.moveTo(x - Math.cos(a) * p.r, p.y - Math.sin(a) * p.r); c.lineTo(x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r); } c.stroke(); }
      else { c.fillStyle = p.f; c.beginPath(); c.arc(x, p.y, p.r * (0.4 + 0.6 * u), 0, TAU); c.fill(); }
    } c.globalAlpha = 1;
    for (let i = raketen.length - 1; i >= 0; i--) { const r = raketen[i]; r.t += dt; if (r.t > 0.45) { raketen.splice(i, 1); for (let q = 0; q < 34; q++) { const a = q / 34 * TAU, v = 90 + (q % 3) * 55; teil({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 90, l: 1 + Math.random() * 0.5, r: 3, f: q % 4 ? r.f : '#fff', art: q % 2 ? 'stern' : 'punkt' }); } S.ring(r.x, r.y, r.f, 70); continue; } const u = r.t / 0.45, y = r.y0 + (r.y - r.y0) * weich(u); leuchte(r.x - kam, y, 14, '#ffe27a', 1); }
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (let i = texte.length - 1; i >= 0; i--) { const t = texte[i]; t.l -= dt; if (t.l <= 0) { texte.splice(i, 1); continue; } t.y -= 42 * dt; c.globalAlpha = Math.min(1, t.l * 2.4); c.font = `700 ${t.g}px Fredoka, sans-serif`; c.strokeStyle = 'rgba(17,18,42,.9)'; c.lineWidth = t.g * 0.24; const b = c.measureText(t.t).width / 2 + 8, x = klemme(t.fest ? t.x : t.x - kam, b, S.W - b), y = Math.max(t.y, 96 + S.oben / S.k); c.strokeText(t.t, x, y); c.fillStyle = t.f; c.fillText(t.t, x, y); } c.globalAlpha = 1;
  }

  S.groesse();
  return S;
}
