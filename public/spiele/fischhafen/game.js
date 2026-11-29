// FISCHHAFEN – Oberfläche: Szene zeichnen, Laufen (Finger ziehen / Tastatur), Ton, Spielstand.
// Regeln, Orte und Zeiten stehen in engine.js. Bilder von ChatGPT (bilder.js); fehlt eins, wird es gezeichnet.
import * as E from './engine.js';
import { BILDER } from './bilder.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell') ? 3 : 1;          // nur für Tests
const COVER = Q.get('cover');                       // 'kachel' | 'social' – Motiv für Kachel und Teilen-Vorschau

// ---- Spielfeld (logische Einheiten, Hochformat) ---------------------------------------------------------------
const W = 400, H = 720;
const kanteY = E.kanteY;
const WINDE = E.ORTE.winde, TISCH = E.ORTE.tisch, BAND_A = E.ORTE.bandA, BAND_B = E.ORTE.bandB;
const SCHWARM = { x: 186, y: 160 };
const FANG = { x: 150, y: 192 };                   // Mitte des Netzbogens
const LANDUNG = { x: 146, y: 392 };
const NETZ_R = { klein: 78, gross: 104 };
const WELT_UNTEN = 1480;

// ---- Zustand -------------------------------------------------------------------------------------------
let stand = E.leererStand();
try { stand = E.standLesen(localStorage.getItem(E.STORE)); } catch { /* privat */ }
const g = E.neuesSpiel(stand);
let letzteEingabe = performance.now(), hatGelaufen = g.faenge > 0;
let kaufAnim = null;               // { id, t }
const bau = { band: g.aus.band ? 1 : 0, netz: g.aus.netz ? 1 : 0, tor1: g.aus.tor1 ? 1 : 0, tor2: g.aus.tor2 ? 1 : 0, gaeste: 1 };
const fluege = [];                 // Portionen und Münzen in der Luft
const funken = [];
const fische = [];
const uiGaeste = new Map();        // Gast-ID -> Figur
let netzFische = [];
let zeit = 0, coverModus = false, stapelRot = 0, hudHupf = 0;

// ---- Bilder (optional) ----------------------------------------------------------------------------------
const img = {};
for (const [name, datei] of Object.entries(BILDER)) {
  const i = new Image(); i.decoding = 'async';
  i.onload = () => { img[name] = i; hgNeu = true; };
  i.src = new URL('img/' + datei, import.meta.url).href;
}
function sprite(name, x, y, h, spiegeln = false, ctx = c) {
  const i = img[name]; if (!i) return false;
  const w = h * i.naturalWidth / i.naturalHeight;
  ctx.save(); ctx.translate(x, y); if (spiegeln) ctx.scale(-1, 1);
  ctx.drawImage(i, -w / 2, -h, w, h); ctx.restore();
  return true;
}

// ---- Canvas und Kamera -------------------------------------------------------------------------------------
const can = $('game');
const c = can.getContext('2d');
let cw = 0, ch = 0, dpr = 1, s = 1, ox = 0, camY = 0, sichtH = H, hg = null, hgNeu = true, hgOffen = 0;
function groesse() {
  const r = can.getBoundingClientRect();
  cw = r.width; ch = r.height; dpr = Math.min(2.5, window.devicePixelRatio || 1);
  can.width = Math.round(cw * dpr); can.height = Math.round(ch * dpr);
  s = Math.min(cw / W, ch / H); ox = (cw - W * s) / 2; sichtH = ch / s;
  camY = kameraZiel(); hgNeu = true;
}
function kameraZiel() {
  const rand = Math.max(0, sichtH - H) / 2;
  const oben = -rand, unten = E.offen(g) === 1 ? H + rand : E.BEREICHE[E.offen(g) - 1].unten + 90;
  const ziel = g.spieler.y - sichtH * 0.52;
  return Math.max(oben, Math.min(unten - sichtH, ziel));
}
const zuWelt = (px, py) => ({ x: (px - ox) / s, y: py / s + camY });
const zuBild = (x, y) => ({ x: ox + x * s, y: (y - camY) * s });

// ---- kleine Helfer ------------------------------------------------------------------------------------------
const lerp = (a, b, t) => a + (b - a) * t;
const klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const weich = (t) => t * t * (3 - 2 * t);
const raus = (t) => 1 - (1 - t) * (1 - t);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function ell(ctx, x, y, rx, ry, fill, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
let seed = 7; const zufall = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// =============================================================================================================
// Hintergrund (einmal pro Größe gezeichnet)
// =============================================================================================================
function zeichneHintergrund(ctx, l, r, o, u) {
  if (img.hafen) {
    // Die Szene ist im Spielraster (400 × 720) verankert, damit Uferkante, Winde und Tresen zum Bild passen.
    // Ränder darüber/darunter (sehr lange Handys) werden mit der Wasser- bzw. Holzfarbe aufgefüllt.
    const i = img.hafen, h = H, w = h * i.naturalWidth / i.naturalHeight, x = (W - w) / 2;
    const iw = i.naturalWidth, ih = i.naturalHeight;
    if (o < 0) ctx.drawImage(i, 0, 0, iw, 3, l, o, r - l, -o + 1);          // Wasser nach oben verlängern
    if (u > H) { const sg = ctx.createLinearGradient(0, H - 2, 0, u); sg.addColorStop(0, '#eef6fb'); sg.addColorStop(1, '#d6e9f3'); ctx.fillStyle = sg; ctx.fillRect(l, H - 2, r - l, u - H + 2); } // Schnee nach unten
    ctx.drawImage(i, x, 0, w, h);
    if (x > l) { ctx.drawImage(i, 0, 0, 2, i.naturalHeight, l, 0, x - l + 1, h); ctx.drawImage(i, i.naturalWidth - 2, 0, 2, i.naturalHeight, x + w - 1, 0, r - x - w + 1, h); }
    return;
  }
  seed = 11;
  // Wasser
  const wg = ctx.createLinearGradient(0, o, 0, 380);
  wg.addColorStop(0, '#0b4a68'); wg.addColorStop(0.55, '#0f6c86'); wg.addColorStop(1, '#1590a0');
  ctx.fillStyle = wg; ctx.fillRect(l, o, r - l, 420 - o);
  // dunkle Tiefe und helle Lichtflecken
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 26; i++) { ell(ctx, lerp(l, r, zufall()), lerp(o, 330, zufall()), 30 + zufall() * 60, 6 + zufall() * 8, i % 2 ? '#063a55' : '#5fd0d8'); }
  ctx.globalAlpha = 1;
  // Eisschollen
  const scholle = (x, y, sx, sy) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.beginPath(); ctx.moveTo(-20, -6); ctx.lineTo(-6, -14); ctx.lineTo(16, -12); ctx.lineTo(24, 2); ctx.lineTo(10, 12); ctx.lineTo(-14, 10); ctx.closePath();
    ctx.fillStyle = '#9fd3e3'; ctx.fill(); ctx.translate(0, -3); ctx.fillStyle = '#eef8fc'; ctx.fill(); ctx.restore();
  };
  scholle(330, 64, 1.3, 0.9); scholle(372, 128, 0.8, 0.7); scholle(30, 90, 1.0, 0.8); scholle(298, 22, 0.7, 0.6); scholle(60, 250, 0.6, 0.5);
  // verschneites Ufer oben links und rechts
  ctx.fillStyle = '#e9f4f8';
  ctx.beginPath(); ctx.moveTo(l, o); ctx.lineTo(70, o); ctx.quadraticCurveTo(40, 20, 8, 46); ctx.quadraticCurveTo(-4, 60, l, 64); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(r, o); ctx.lineTo(360, o); ctx.quadraticCurveTo(392, 10, r, 34); ctx.closePath(); ctx.fill();
  // Kai
  ctx.beginPath(); ctx.moveTo(l, kanteY(l)); ctx.lineTo(r, kanteY(r)); ctx.lineTo(r, u); ctx.lineTo(l, u); ctx.closePath();
  const kg = ctx.createLinearGradient(0, 300, 0, u); kg.addColorStop(0, '#d9ab72'); kg.addColorStop(1, '#c18b54');
  ctx.fillStyle = kg; ctx.fill();
  // Planken (parallel zur Kante)
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(110,64,28,.28)'; ctx.lineWidth = 1.4;
  for (let k = 0; k < 30; k++) { const y0 = 364 + k * 15; ctx.beginPath(); ctx.moveTo(l, y0 - 0.43 * l); ctx.lineTo(r, y0 - 0.43 * r); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(110,64,28,.18)';
  for (let k = 0; k < 30; k++) for (let j = 0; j < 6; j++) { const y0 = 364 + k * 15, x = ((k * 53 + j * 97) % 460) - 30; ctx.beginPath(); ctx.moveTo(x, y0 - 0.43 * x); ctx.lineTo(x + 0.8, y0 - 0.43 * x + 15); ctx.stroke(); }
  // Schneereste
  ctx.fillStyle = 'rgba(244,250,252,.85)';
  for (let i = 0; i < 16; i++) { const x = lerp(l, r, zufall()), y = lerp(kanteY(x) + 20, u, zufall()); if (x > 30 && x < 370 && y < 690) continue; ell(ctx, x, y, 14 + zufall() * 22, 5 + zufall() * 6, 'rgba(244,250,252,.85)'); }
  ctx.restore();
  // Kantenbalken mit Pollern
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(l, kanteY(l) + 4); ctx.lineTo(r, kanteY(r) + 4); ctx.stroke();
  ctx.strokeStyle = '#a66a36'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(l, kanteY(l)); ctx.lineTo(r, kanteY(r)); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l, kanteY(l) - 2); ctx.lineTo(r, kanteY(r) - 2); ctx.stroke();
  for (const x of [8, 196, 250, 392]) poller(ctx, x, kanteY(x) + 6);
  // Palisade unten
  for (let x = l - 10; x < r + 10; x += 15) {
    const y = H - 18 + Math.sin(x) * 2;
    ctx.fillStyle = '#6e4220'; rrect(ctx, x, y - 26, 13, 60, 6); ctx.fill();
    ctx.fillStyle = '#93602f'; rrect(ctx, x + 2, y - 24, 6, 56, 3); ctx.fill();
    ell(ctx, x + 6.5, y - 26, 6.5, 3.5, '#f1f8fb');
  }
  // Fässer und Kisten als Deko
  fass(ctx, 26, 616); fass(ctx, 44, 632); kiste(ctx, 116, 636); kiste(ctx, 382, 412);
}
function poller(ctx, x, y) { ell(ctx, x, y + 2, 7, 3, 'rgba(0,0,0,.25)'); ctx.fillStyle = '#4b3324'; rrect(ctx, x - 6, y - 14, 12, 16, 4); ctx.fill(); ell(ctx, x, y - 14, 6, 3, '#f3f9fb'); }
function fass(ctx, x, y) { ell(ctx, x, y + 3, 13, 5, 'rgba(0,0,0,.2)'); ctx.fillStyle = '#8a5229'; rrect(ctx, x - 12, y - 26, 24, 28, 7); ctx.fill(); ctx.fillStyle = '#4f4f55'; ctx.fillRect(x - 12, y - 20, 24, 3); ctx.fillRect(x - 12, y - 8, 24, 3); ell(ctx, x, y - 26, 12, 4.5, '#f2f8fb'); }
function kiste(ctx, x, y) { ell(ctx, x, y + 3, 16, 5, 'rgba(0,0,0,.2)'); ctx.fillStyle = '#b07a40'; ctx.fillRect(x - 15, y - 20, 30, 22); ctx.strokeStyle = '#7a4c24'; ctx.lineWidth = 2; ctx.strokeRect(x - 15, y - 20, 30, 22); ctx.beginPath(); ctx.moveTo(x - 15, y - 20); ctx.lineTo(x + 15, y + 2); ctx.stroke(); ctx.fillStyle = '#d29b5c'; ctx.beginPath(); ctx.moveTo(x - 15, y - 20); ctx.lineTo(x - 9, y - 27); ctx.lineTo(x + 21, y - 27); ctx.lineTo(x + 15, y - 20); ctx.fill(); ell(ctx, x + 2, y - 25, 10, 2.5, '#f2f8fb'); }

// Erweiterungen unterhalb der Palisade: Holzplanken (offen) oder verschneiter Bauplatz (noch zu)
function zeichneErweiterungen(ctx, l, r) {
  const n = E.offen(g);
  for (let b = 1; b < 3; b++) {
    const B = E.BEREICHE[b], y0 = E.ZAUN[b - 1].y + 4, y1 = b < 2 ? E.ZAUN[b].y + 4 : WELT_UNTEN + 200;
    if (b < n) {
      const kg = ctx.createLinearGradient(0, y0, 0, y1); kg.addColorStop(0, '#eda75a'); kg.addColorStop(1, '#de9445');
      ctx.fillStyle = kg; ctx.fillRect(l, y0, r - l, y1 - y0);
      ctx.save(); ctx.beginPath(); ctx.rect(l, y0, r - l, y1 - y0); ctx.clip();
      ctx.strokeStyle = 'rgba(140,74,22,.45)'; ctx.lineWidth = 2.2;
      for (let y = y0 - 200; y < y1 + 200; y += 24) { ctx.beginPath(); ctx.moveTo(l, y - 0.43 * l); ctx.lineTo(r, y - 0.43 * r); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(150,84,30,.16)'; ctx.lineWidth = 1.2; seed = 40 + b;
      for (let i = 0; i < 60; i++) { const x = lerp(l, r, zufall()), y = lerp(y0, y1, zufall()); ctx.beginPath(); ctx.ellipse(x, y, 14, 4, -0.41, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
      // Schnee an den Rändern und etwas Hafenkram
      for (let y = y0; y < y1; y += 46) { ell(ctx, l + 4, y + 20, 16, 26, '#eef6fb'); ell(ctx, r - 2, y + 4, 12, 22, '#eef6fb'); }
      fass(ctx, 34, y0 + 70); fass(ctx, 52, y0 + 88); kiste(ctx, 40, y0 + 250); kiste(ctx, 66, y0 + 262); fass(ctx, 140, y0 + 300);
    } else {
      const sg = ctx.createLinearGradient(0, y0, 0, y1); sg.addColorStop(0, '#e9f4f9'); sg.addColorStop(1, '#d4e8f2');
      ctx.fillStyle = sg; ctx.fillRect(l, y0, r - l, y1 - y0);
      seed = 60 + b;
      for (let i = 0; i < 18; i++) ell(ctx, lerp(l, r, zufall()), lerp(y0 + 30, Math.min(y1, y0 + 420), zufall()), 26 + zufall() * 30, 8 + zufall() * 6, 'rgba(160,200,220,.25)');
      for (let i = 0; i < 5; i++) tanne(ctx, lerp(l + 30, r - 30, zufall()), lerp(y0 + 80, Math.min(y1, y0 + 380), zufall()));
      break;   // weiter unten nur Schnee
    }
  }
  // Palisaden der Erweiterungen (Bereich 1 hat seine im Hafenbild)
  for (let b = 1; b < n && b < 3; b++) { const z = E.ZAUN[b]; if (z) palisade(ctx, l, r, z.y, b + 1 < n || false); else palisade(ctx, l, r, E.BEREICHE[b].unten + 40, false); }
  // Tor in der ersten Palisade
  if (n > 1) torOffen(ctx, E.ZAUN[0]); else torZu(ctx, E.ZAUN[0]);
  if (n === 2) torZu(ctx, E.ZAUN[1]);
}
function palisade(ctx, l, r, y, torAuf) {
  const z = { tor: [150, 232] };
  for (let x = l - 6; x < r + 6; x += 16) {
    if (torAuf && x > z.tor[0] - 8 && x < z.tor[1] - 4) continue;
    ctx.fillStyle = '#8a5229'; rrect(ctx, x, y - 34, 14, 52, 6); ctx.fill();
    ctx.fillStyle = '#b06f36'; rrect(ctx, x + 2, y - 32, 6, 48, 3); ctx.fill();
    ell(ctx, x + 7, y - 34, 7.5, 4.5, '#f3f9fb');
  }
  ctx.strokeStyle = '#e2c48e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l, y - 14); ctx.lineTo(r, y - 14); ctx.stroke();
}
function torOffen(ctx, z) {
  const kg = ctx.createLinearGradient(0, z.y - 70, 0, z.y + 40); kg.addColorStop(0, '#e9a75b'); kg.addColorStop(1, '#eda75a');
  ctx.fillStyle = kg; ctx.fillRect(z.tor[0], z.y - 66, z.tor[1] - z.tor[0], 110);
  ctx.strokeStyle = 'rgba(150,84,30,.3)'; ctx.lineWidth = 2;
  for (let y = z.y - 60; y < z.y + 44; y += 22) { ctx.beginPath(); ctx.moveTo(z.tor[0], y); ctx.lineTo(z.tor[1], y - 8); ctx.stroke(); }
  for (const x of [z.tor[0] - 4, z.tor[1] - 10]) { ctx.fillStyle = '#7a4520'; rrect(ctx, x, z.y - 74, 16, 70, 6); ctx.fill(); ell(ctx, x + 8, z.y - 74, 9, 5, '#f3f9fb'); }
}
function torZu(ctx, z) {
  const x0 = z.tor[0], x1 = z.tor[1], y = z.y;
  ctx.fillStyle = '#9b5f2c'; rrect(ctx, x0, y - 58, x1 - x0, 50, 6); ctx.fill();
  ctx.strokeStyle = '#6b3d18'; ctx.lineWidth = 3;
  for (let x = x0 + 10; x < x1; x += 14) { ctx.beginPath(); ctx.moveTo(x, y - 56); ctx.lineTo(x, y - 10); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x0 + 4, y - 52); ctx.lineTo(x1 - 4, y - 14); ctx.stroke();
  ell(ctx, (x0 + x1) / 2, y - 58, (x1 - x0) / 2, 5, '#f3f9fb');
}
function tanne(ctx, x, y) {
  ell(ctx, x, y + 4, 18, 6, 'rgba(60,90,110,.18)');
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - 3, y - 8, 6, 12);
  for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? '#2f7a5c' : '#2a6b52'; ctx.beginPath(); ctx.moveTo(x, y - 52 + i * 12); ctx.lineTo(x - 20 + i * 2, y - 14 + i * 4); ctx.lineTo(x + 20 - i * 2, y - 14 + i * 4); ctx.closePath(); ctx.fill(); }
  ell(ctx, x, y - 46, 6, 3, '#f3f9fb');
}

// =============================================================================================================
// Figuren und Gegenstände
// =============================================================================================================
const PETROL = '#137a86', GELB = '#FFD21C', KORALLE = '#ff7a5c';

// Pinguin: Fußpunkt (x,y), Höhe h. o: { blick:1|-1, gehen:0..1 Phase, kurbeln, mütze, schal, korb, stapel, wackel, winkt }
function pinguin(ctx, x, y, h, o = {}) {
  const k = h / 60, blick = o.blick || 1;
  const bob = o.gehen != null ? Math.abs(Math.sin(o.gehen * Math.PI * 2)) * 3 * k : Math.sin(zeit * 2.2 + x) * 0.8 * k;
  const kipp = o.gehen != null ? Math.sin(o.gehen * Math.PI * 2) * 0.08 : 0;
  ell(ctx, x, y + 1, 17 * k, 5 * k, 'rgba(20,30,40,.25)');
  const name = o.bild;
  if (name && img[name]) {
    ctx.save(); ctx.translate(x, y - bob); ctx.rotate(kipp);
    sprite(name, 0, 2 * k, h * 1.22, o.nativLinks ? blick > 0 : blick < 0, ctx); ctx.restore();
    if (o.korb && o.stapel && !o.kurbeln) for (let i = 0; i < o.stapel; i++) {
      const dx = Math.sin(zeit * 5.5 + i * 0.7) * i * 0.9 * (o.wackel || 0) * k;
      portion(ctx, x + blick * 15 * k + dx, y - bob - 25 * k - i * 6.2 * k, k * 1.05);
    }
    return;
  } else {
    ctx.save(); ctx.translate(x, y - bob); ctx.rotate(kipp); ctx.scale(blick * k, k);
    // Füße
    const f = o.gehen != null ? Math.sin(o.gehen * Math.PI * 2) * 3 : 0;
    ell(ctx, -7 + f, -1, 7, 3.6, '#ff9a1f'); ell(ctx, 8 - f, -1, 7, 3.6, '#ff9a1f');
    // Körper
    ell(ctx, 0, -26, 18, 25, '#1d2433');
    ell(ctx, 3, -22, 13, 19, '#f7f4ef');
    // Flossen
    const fl = o.kurbeln ? Math.sin(zeit * 14) * 0.6 : o.winkt ? -1.6 + Math.sin(zeit * 10) * 0.5 : (o.korb ? -0.9 : 0.15);
    ctx.save(); ctx.translate(14, -32); ctx.rotate(fl); ell(ctx, 3, 9, 4.5, 11, '#1d2433'); ctx.restore();
    ctx.save(); ctx.translate(-15, -32); ctx.rotate(o.korb ? 0.9 : -0.15); ell(ctx, -3, 9, 4.5, 11, '#1d2433'); ctx.restore();
    // Kopf
    ell(ctx, 1, -50, 15, 13.5, '#1d2433');
    ell(ctx, -3, -49, 6.2, 6.8, '#fff'); ell(ctx, 8, -49, 6.2, 6.8, '#fff');
    ell(ctx, -2, -49, 2.8, 3.3, '#141824'); ell(ctx, 9, -49, 2.8, 3.3, '#141824');
    ell(ctx, -1.2, -50.3, 1, 1, '#fff'); ell(ctx, 9.8, -50.3, 1, 1, '#fff');
    ell(ctx, -7, -43, 3, 1.8, 'rgba(255,140,150,.55)'); ell(ctx, 13, -43, 3, 1.8, 'rgba(255,140,150,.55)');
    ctx.fillStyle = '#ff9a1f'; ctx.beginPath(); ctx.moveTo(1, -45); ctx.lineTo(11, -42.5); ctx.lineTo(1, -40); ctx.closePath(); ctx.fill();
    // Schal
    if (o.schal) { ctx.fillStyle = o.schal; rrect(ctx, -15, -40, 31, 6, 3); ctx.fill(); rrect(ctx, -12, -37, 6, 13, 3); ctx.fill(); }
    // Mütze
    if (o.muetze) {
      ctx.fillStyle = o.muetze; ctx.beginPath(); ctx.ellipse(1, -58, 14.5, 10, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = shade(o.muetze, -24); rrect(ctx, -14, -60, 30, 5.5, 3); ctx.fill();
      ell(ctx, 1, -70, 5.2, 5.2, o.bommel || '#fff');
    }
    ctx.restore();
  }
  // Korb mit Stapel (eigene Ebene, damit man ihn wachsen sieht)
  if (o.korb) korbMitStapel(ctx, x + blick * 15 * k, y - bob - 15 * k, k, o.stapel || 0, o.wackel || 0);
}
function korbMitStapel(ctx, x, y, k, n, wackel) {
  for (let i = 0; i < n; i++) {
    const dx = Math.sin(zeit * 5.5 + i * 0.7) * i * 0.9 * wackel * k;
    portion(ctx, x + dx, y - 6 * k - i * 6.2 * k, k * 1.05);
  }
  ctx.fillStyle = '#9a6430';
  ctx.beginPath(); ctx.moveTo(x - 15 * k, y - 8 * k); ctx.lineTo(x + 15 * k, y - 8 * k); ctx.lineTo(x + 11 * k, y + 6 * k); ctx.lineTo(x - 11 * k, y + 6 * k); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d4220'; ctx.lineWidth = 1.2 * k;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 5 * k, y - 8 * k); ctx.lineTo(x + i * 3.8 * k, y + 6 * k); ctx.stroke(); }
  ctx.fillStyle = '#c08447'; rrect(ctx, x - 16 * k, y - 10 * k, 32 * k, 4 * k, 2 * k); ctx.fill();
}
function shade(hex, d) {
  const n = parseInt(hex.slice(1), 16), r = klemm((n >> 16) + d, 0, 255), gg = klemm(((n >> 8) & 255) + d, 0, 255), b = klemm((n & 255) + d, 0, 255);
  return 'rgb(' + r + ',' + gg + ',' + b + ')';
}
function portion(ctx, x, y, k = 1) {
  if (img.portion) { sprite('portion', x, y + 3 * k, 9 * k, false, ctx); return; }
  ctx.fillStyle = '#d9483a'; rrect(ctx, x - 12 * k, y - 3 * k, 24 * k, 7 * k, 3 * k); ctx.fill();
  ctx.fillStyle = KORALLE; rrect(ctx, x - 12 * k, y - 5 * k, 24 * k, 6.5 * k, 3 * k); ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,220,.85)'; ctx.lineWidth = 1.1 * k;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 6 * k - 2 * k, y - 4.5 * k); ctx.quadraticCurveTo(x + i * 6 * k + 1 * k, y - 2 * k, x + i * 6 * k - 1 * k, y + 1 * k); ctx.stroke(); }
}
function muenze(ctx, x, y, r = 7) {
  if (img.muenze) { sprite('muenze', x, y + r, r * 2, false, ctx); return; }
  ell(ctx, x, y + r * 0.18, r, r, '#c98a00'); ell(ctx, x, y, r, r, GELB);
  ell(ctx, x, y, r * 0.68, r * 0.68, '#ffe27a');
  ctx.fillStyle = '#c98a00'; ctx.beginPath(); ctx.ellipse(x - r * 0.08, y, r * 0.36, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + r * 0.22, y); ctx.lineTo(x + r * 0.48, y - r * 0.2); ctx.lineTo(x + r * 0.48, y + r * 0.2); ctx.fill();
}
function fischForm(ctx, x, y, ang, k = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(ang); ctx.scale(k, k);
  if (img.fisch) { ctx.rotate(Math.PI / 2); sprite('fisch', 0, 11, 22); ctx.restore(); return; }
  ctx.fillStyle = '#6f8ea3'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-10, -3.4); ctx.lineTo(-10, 3.4); ctx.closePath(); ctx.fill();
  ell(ctx, 0, 0, 7, 2.9, '#cfe3ee');
  ctx.fillStyle = '#7d9db3'; ctx.beginPath(); ctx.ellipse(0, -0.9, 6.4, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  ell(ctx, 4.4, -0.4, 0.8, 0.8, '#14202b');
  ctx.restore();
}

// Netzwinde: Holzgestell mit Trommel. gross = ausgebautes Netz; dreh = Trommeldrehung
function winde(ctx, x, y, gross, dreh, wackel) {
  const sk = gross ? 1.18 : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(wackel); ctx.scale(sk, sk);
  if (sprite(gross ? 'winde-gross' : 'winde', 0, 8, 58, false, ctx)) { ctx.restore(); return; }
  ell(ctx, 0, 6, 30, 9, 'rgba(20,30,40,.25)');
  ctx.fillStyle = '#6e4220'; ctx.fillRect(-24, -26, 7, 32); ctx.fillRect(17, -26, 7, 32);
  ctx.fillStyle = '#93602f'; ctx.fillRect(-26, 0, 52, 8);
  // Trommel
  ctx.fillStyle = '#b98a54'; rrect(ctx, -18, -30, 36, 22, 9); ctx.fill();
  ctx.save(); rrect(ctx, -18, -30, 36, 22, 9); ctx.clip();
  ctx.strokeStyle = '#e6d2a4'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) { const yy = -30 + ((i * 4 + dreh * 9) % 26); ctx.beginPath(); ctx.moveTo(-18, yy); ctx.lineTo(18, yy + 3); ctx.stroke(); }
  ctx.restore();
  if (gross) { ctx.fillStyle = PETROL; ctx.fillRect(-18, -21, 36, 4); }
  // Kurbel
  ctx.save(); ctx.translate(24, -19); ctx.rotate(dreh * 2);
  ctx.strokeStyle = '#3e2a1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -11); ctx.stroke();
  ell(ctx, 0, -12, 3.2, 3.2, '#e8432e'); ctx.restore();
  ell(ctx, -21, -27, 5, 2.4, '#f3f9fb'); ell(ctx, 21, -27, 5, 2.4, '#f3f9fb');
  ctx.restore();
}
function tisch(ctx, x, y) {
  if (sprite('tisch', x, y + 12, 50, false, ctx)) return;
  ell(ctx, x, y + 14, 38, 8, 'rgba(20,30,40,.22)');
  ctx.fillStyle = '#6e4220'; ctx.fillRect(x - 30, y - 6, 5, 20); ctx.fillRect(x + 25, y - 6, 5, 20);
  ctx.fillStyle = '#9b6332'; ctx.beginPath(); ctx.moveTo(x - 36, y - 6); ctx.lineTo(x + 36, y - 6); ctx.lineTo(x + 36, y + 2); ctx.lineTo(x - 36, y + 2); ctx.fill();
  ctx.fillStyle = '#d6a46a'; ctx.beginPath(); ctx.moveTo(x - 36, y - 6); ctx.lineTo(x - 28, y - 22); ctx.lineTo(x + 44, y - 22); ctx.lineTo(x + 36, y - 6); ctx.fill();
  ctx.fillStyle = 'rgba(200,236,246,.75)'; ctx.beginPath(); ctx.moveTo(x - 24, y - 10); ctx.lineTo(x - 19, y - 19); ctx.lineTo(x + 30, y - 19); ctx.lineTo(x + 25, y - 10); ctx.fill();
}
function tresen(ctx, x, y) {
  if (sprite('tresen', x, y + 46, 112, false, ctx)) return;
  ell(ctx, x + 4, y + 48, 34, 10, 'rgba(20,30,40,.24)');
  // Theke (schräg von oben, längs nach unten)
  ctx.fillStyle = '#8a5229'; ctx.fillRect(x - 22, y - 50, 14, 96);
  ctx.fillStyle = '#a8693a'; ctx.fillRect(x - 8, y - 50, 30, 96);
  ctx.strokeStyle = 'rgba(70,40,18,.35)'; ctx.lineWidth = 1.2;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 8, y - 50 + i * 16); ctx.lineTo(x + 22, y - 50 + i * 16); ctx.stroke(); }
  ctx.fillStyle = '#e0ad74'; ctx.beginPath(); ctx.moveTo(x - 24, y - 56); ctx.lineTo(x + 24, y - 56); ctx.lineTo(x + 22, y + 42); ctx.lineTo(x - 22, y + 42); ctx.closePath(); ctx.globalAlpha = 0.0; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#e8b87e'; rrect(ctx, x - 26, y - 58, 52, 12, 5); ctx.fill();
  ell(ctx, x - 8, y - 56, 12, 3, '#f3f9fb');
  // Schild mit Fisch
  ctx.fillStyle = PETROL; rrect(ctx, x - 4, y - 30, 24, 18, 4); ctx.fill();
  fischForm(ctx, x + 8, y - 21, 0, 1.15);
}
function kasse(ctx, x, y, n, hupf) {
  const k = 1 + hupf * 0.25;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, 1 / k);
  if (img.tresen) { const haufen = Math.min(6, Math.ceil(n / 4)); for (let i = 0; i < haufen; i++) muenze(ctx, -14 + (i % 3) * 8, 4 - Math.floor(i / 3) * 4, 4.2); ctx.restore(); return; }
  ctx.fillStyle = '#5b3a1e'; rrect(ctx, -15, -14, 30, 18, 4); ctx.fill();
  ctx.fillStyle = '#7d5130'; rrect(ctx, -15, -18, 30, 8, 4); ctx.fill();
  ctx.fillStyle = GELB; ctx.fillRect(-2, -5, 4, 5);
  const haufen = Math.min(6, Math.ceil(n / 4));
  for (let i = 0; i < haufen; i++) muenze(ctx, -9 + (i % 3) * 9, -20 - Math.floor(i / 3) * 4, 4.2);
  ctx.restore();
}
function band(ctx, laenge, lauf) {
  const ax = BAND_A.x, ay = BAND_A.y, bx = lerp(ax, BAND_B.x, laenge), by = lerp(ay, BAND_B.y, laenge);
  const ang = Math.atan2(by - ay, bx - ax), len = Math.hypot(bx - ax, by - ay);
  if (len < 1) return;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
  ctx.fillStyle = 'rgba(20,30,40,.22)'; rrect(ctx, -4, 6, len + 8, 12, 6); ctx.fill();
  ctx.fillStyle = '#6e4220'; for (let x = 6; x < len; x += 30) ctx.fillRect(x, 4, 4, 12);
  ctx.fillStyle = '#3d4450'; rrect(ctx, -6, -9, len + 12, 18, 9); ctx.fill();
  ctx.save(); rrect(ctx, -3, -7, len + 6, 14, 7); ctx.clip();
  ctx.fillStyle = '#59616f'; ctx.fillRect(-3, -7, len + 6, 14);
  ctx.strokeStyle = '#2b313b'; ctx.lineWidth = 2;
  for (let x = -12 + (lauf % 12); x < len + 12; x += 12) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x + 4, 7); ctx.stroke(); }
  ctx.restore();
  ell(ctx, -3, 0, 7, 9, '#2b313b'); ell(ctx, len + 3, 0, 7, 9, '#2b313b');
  ell(ctx, -3, 0, 3, 4, GELB); ell(ctx, len + 3, 0, 3, 4, GELB);
  ctx.restore();
}
// Bodenfeld für einen Ausbau
// Bodenfeld für einen Ausbau: Bild, Restpreis und Fortschritt
function bodenfeld(ctx, p, anteil, bereit, rest, stehtDrauf) {
  const puls = bereit ? 1 + Math.sin(zeit * 6) * 0.06 : 1;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(puls, puls);
  ell(ctx, 0, 6, 44, 13, 'rgba(20,30,40,.2)');
  ctx.fillStyle = bereit ? 'rgba(255,210,28,.95)' : 'rgba(255,255,255,.7)';
  rrect(ctx, -40, -34, 80, 64, 16); ctx.fill();
  ctx.setLineDash([7, 5]); ctx.lineWidth = 3; ctx.strokeStyle = bereit || stehtDrauf ? '#ff9200' : 'rgba(80,60,40,.45)'; rrect(ctx, -36, -30, 72, 56, 13); ctx.stroke(); ctx.setLineDash([]);
  if (bereit) { ctx.shadowColor = 'rgba(255,210,28,.9)'; ctx.shadowBlur = 18; }
  const bild = { netz: 'feld-netz', band: 'feld-band' }[p.id];
  if (bild && sprite(bild, 0, 2, 36, false, ctx)) { /* ChatGPT-Bild */ }
  else if (p.id === 'gaeste') { for (let i = 0; i < 3; i++) pinguin(ctx, -16 + i * 16, 2, 26, { muetze: ['#FFD21C', '#5aa0e6', '#ff9200'][i], schal: '#e8432e', bild: null }); }
  else if (p.id === 'tor1' || p.id === 'tor2') {
    ctx.fillStyle = '#5b3a1e'; rrect(ctx, -14, -12, 28, 22, 5); ctx.fill();
    ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -12, 9, Math.PI, 0); ctx.stroke();
    ell(ctx, 0, -2, 3.5, 3.5, GELB);
    ctx.fillStyle = PETROL; rrect(ctx, 16, -24, 18, 14, 4); ctx.fill(); fischForm(ctx, 25, -17, 0, 0.8);
  }
  ctx.shadowBlur = 0;
  muenze(ctx, -24, 18, 8);
  ctx.fillStyle = '#11121A'; ctx.font = '700 17px Fredoka, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(String(rest), -13, 19);
  ctx.fillStyle = 'rgba(17,18,26,.2)'; rrect(ctx, 10, 13, 24, 9, 4.5); ctx.fill();
  ctx.fillStyle = '#ff9200'; rrect(ctx, 10, 13, Math.max(6, 24 * anteil), 9, 4.5); ctx.fill();
  ctx.restore();
}
// Bodenmarke (Ring) für Angelplatz, Abgabe und Geld
function marke(ctx, o, farbe, aktiv) {
  ctx.save(); ctx.translate(o.x, o.y);
  const p = aktiv ? 1 + Math.sin(zeit * 5) * 0.05 : 1; ctx.scale(p, p);
  ctx.fillStyle = farbe + (aktiv ? '55' : '30'); ctx.beginPath(); ctx.ellipse(0, 0, o.r, o.r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.setLineDash([6, 5]); ctx.lineWidth = 3; ctx.strokeStyle = farbe + (aktiv ? 'ff' : '99'); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
function stapelTurm(ctx, x, y, n, rot) {
  // bis zu 30 Portionen in drei Säulen – wie der Turm in der Vorlage
  for (let i = 0; i < n; i++) { const sp = Math.floor(i / 10), h = i % 10; portion(ctx, x - 14 + sp * 14, y - 4 - h * 6.4 - sp * 2, 1.0); }
  if (rot > 0) { ctx.globalAlpha = Math.min(1, rot); ctx.fillStyle = '#e8432e'; ctx.beginPath(); ctx.moveTo(x, y - 96); ctx.lineTo(x - 14, y - 72); ctx.lineTo(x + 14, y - 72); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1.5, y - 90, 3, 10); ctx.fillRect(x - 1.5, y - 78, 3, 3); ctx.globalAlpha = 1; }
}
function geldHaufen(ctx, x, y, n) {
  const k = Math.min(n, 24);
  for (let i = 0; i < k; i++) { const sp = i % 4, h = Math.floor(i / 4); muenze(ctx, x - 12 + sp * 8 + (h % 2) * 4, y - h * 4.5, 6.5); }
}

// =============================================================================================================
// Schwarm
// =============================================================================================================
function fischNeu(f, rand) {
  f.a = zufall() * Math.PI * 2; f.r = Math.sqrt(zufall()) * 0.95;
  f.w = (0.18 + zufall() * 0.22) * (zufall() < 0.85 ? 1 : -1); f.ph = zufall() * 10; f.alpha = rand ? 0 : 1;
  f.gefangen = false; f.weg = false;
}
seed = 3;
for (let i = 0; i < 150; i++) { const f = { x: SCHWARM.x, y: SCHWARM.y, ang: 0 }; fischNeu(f, false); fische.push(f); }
function fischeBewegen(dt) {
  for (const f of fische) {
    if (f.gefangen) continue;
    f.a += f.w * dt; f.ph += dt;
    const rx = 150, ry = 92;
    let tx = SCHWARM.x + Math.cos(f.a) * f.r * rx + Math.sin(f.ph * 1.3) * 5;
    let ty = SCHWARM.y + Math.sin(f.a) * f.r * ry + Math.cos(f.ph * 1.7) * 4;
    ty = Math.min(ty, kanteY(tx) - 16);
    const vx = tx - f.x, vy = ty - f.y;
    f.x += vx * Math.min(1, dt * 3); f.y += vy * Math.min(1, dt * 3);
    if (Math.hypot(vx, vy) > 0.2) f.ang = Math.atan2(vy, vx);
    if (f.alpha < 1) f.alpha = Math.min(1, f.alpha + dt * 0.8);
  }
}


// =============================================================================================================
// Netz (folgt der Winde in der Spiellogik)
// =============================================================================================================
function netzLage() {
  const w = g.winde, R0 = w.gross ? NETZ_R.gross : NETZ_R.klein;
  const p = (d) => klemm(w.t / d);
  if (w.phase === 'aus') return { x: FANG.x, y: FANG.y, r: R0, bogen: weich(p(E.ZEIT.aus)) * Math.PI * 2 * 0.98, zu: 0 };
  if (w.phase === 'zu') { const t = weich(p(E.ZEIT.zu)); return { x: FANG.x, y: FANG.y, r: R0 * (1 - 0.38 * t), bogen: Math.PI * 2, zu: t }; }
  if (w.phase === 'ein') { const t = weich(p(E.ZEIT.ein)); return { x: lerp(FANG.x, LANDUNG.x, t), y: lerp(FANG.y, LANDUNG.y, t), r: lerp(R0 * 0.62, 26, t), bogen: Math.PI * 2, zu: 1 }; }
  if (w.phase === 'sort') { const rest = 1 - w.sortiert / Math.max(1, w.anzahl); return { x: TISCH.x - 4, y: TISCH.y - 22, r: 24 * (0.55 + 0.45 * rest), bogen: Math.PI * 2, zu: 1, liegt: true, rest }; }
  return null;
}
let maschen = null;
function maschenMuster(ctx) {
  if (maschen) return maschen;
  const m = document.createElement('canvas'); m.width = m.height = 12; const x = m.getContext('2d');
  x.strokeStyle = 'rgba(240,226,186,.75)'; x.lineWidth = 1;
  x.beginPath(); x.moveTo(0, 0); x.lineTo(12, 12); x.moveTo(12, 0); x.lineTo(0, 12); x.stroke();
  return (maschen = ctx.createPattern(m, 'repeat'));
}
function zeichneNetz(ctx, n) {
  const a0 = Math.atan2(WINDE.y - n.y, WINDE.x - n.x);
  const pts = [];
  const schritte = Math.max(8, Math.round(n.bogen * 10));
  for (let i = 0; i <= schritte; i++) {
    const a = a0 + (n.bogen * i) / schritte, wob = n.liegt ? 0 : Math.sin(a * 5 + zeit * 4) * 2;
    pts.push({ x: n.x + Math.cos(a) * (n.r + wob), y: n.y + Math.sin(a) * (n.r + wob) * 0.82 });
  }
  // Seil von der Winde
  const wx = WINDE.x + (g.aus.netz ? 4 : 0), wy = WINDE.y - 26;
  ctx.strokeStyle = '#e9d6a6'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  if (!n.liegt) { ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo((wx + pts[0].x) / 2, (wy + pts[0].y) / 2 + 12, pts[0].x, pts[0].y); ctx.stroke(); }
  // Maschen
  ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  if (n.bogen < Math.PI * 2 - 0.01) ctx.lineTo(n.x, n.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10,50,70,' + (0.12 + 0.2 * n.zu) + ')'; ctx.fill();
  ctx.fillStyle = maschenMuster(ctx); ctx.globalAlpha = 0.35 + 0.5 * n.zu; ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  // Seil mit Schwimmern
  ctx.strokeStyle = '#f1e1b5'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const p of pts) ctx.lineTo(p.x, p.y); ctx.stroke();
  for (let i = 0; i < pts.length; i += 3) ell(ctx, pts[i].x, pts[i].y, 3.4, 2.8, '#ff7a1a');
  const kopf = pts[pts.length - 1];
  if (!n.liegt && n.zu < 1) { ell(ctx, kopf.x, kopf.y, 5.5, 4.5, '#ff7a1a'); ell(ctx, kopf.x - 1, kopf.y - 1.5, 2, 1.5, '#ffd9a8'); }
}
function netzFischeBewegen(n) {
  if (!n) return;
  const sichtbar = n.rest != null ? Math.ceil(netzFische.length * n.rest) : netzFische.length;
  netzFische.forEach((f, i) => {
    f.versteckt = i >= sichtbar;
    const zappel = Math.sin(zeit * 18 + i * 1.7) * (n.zu > 0.5 ? 1.6 : 0.4);
    f.x = n.x + f.rx * n.r * 0.72 + zappel; f.y = n.y + f.ry * n.r * 0.6 + Math.cos(zeit * 15 + i) * 0.9;
    f.ang = f.ang0 + Math.sin(zeit * 16 + i * 2.1) * 0.6 * n.zu;
  });
}
function fischeFangen() {
  const k = g.winde.gross ? 20 : 13;
  const frei = fische.filter((f) => !f.gefangen && f.alpha > 0.5).sort((a, b) => dist(a, FANG) - dist(b, FANG)).slice(0, k);
  netzFische = frei.map((f) => { f.gefangen = true; const rx = klemm((f.x - FANG.x) / 80, -0.85, 0.85), ry = klemm((f.y - FANG.y) / 70, -0.8, 0.8); return { rx, ry, x: f.x, y: f.y, ang: f.ang, ang0: f.ang, fisch: f }; });
}
function fischeFreigeben() { for (const n of netzFische) fischNeu(n.fisch, true); netzFische = []; }
function funkeln(x, y, farbe, n) { for (let i = 0; i < n; i++) funken.push({ x, y, vx: (zufall() - 0.5) * 120, vy: -40 - zufall() * 90, t: 0, d: 0.6 + zufall() * 0.3, farbe, stern: true }); }
function spritzer(x, y, n) { for (let i = 0; i < n; i++) funken.push({ x: x + (zufall() - 0.5) * 30, y, vx: (zufall() - 0.5) * 90, vy: -60 - zufall() * 80, t: 0, d: 0.5 + zufall() * 0.3, farbe: '#e9fbff' }); }

// =============================================================================================================
// Ton (kurz, freundlich, alles synthetisch)
// =============================================================================================================
let actx = null;
function tonEntsperren() { if (g.mute) return; try { actx ??= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { actx = null; } aufnahmenLaden(); }
// Aufnahmen (Pixabay): Wasser-Platscher, Münze, Pinguin-Quieken. Bis sie geladen sind, klingt der synthetische Ersatz.
const AUFNAHMEN = { platsch: 'platsch.mp3', muenze: 'muenze.mp3', pinguin: 'pinguin.mp3' };
const puffer = {};
let geladen = false;
function aufnahmenLaden() {
  if (geladen || !actx) return; geladen = true;
  for (const [n, d] of Object.entries(AUFNAHMEN)) {
    fetch(new URL(d, import.meta.url)).then((x) => x.arrayBuffer()).then((b) => actx.decodeAudioData(b)).then((p) => { puffer[n] = p; }).catch(() => {});
  }
}
function aufnahme(n, laut) {
  if (g.mute || !actx || !puffer[n]) return false;
  const q = actx.createBufferSource(), v = actx.createGain(); q.buffer = puffer[n]; v.gain.value = laut;
  q.connect(v).connect(actx.destination); q.start(); return true;
}
function ton(freq, dauer, typ = 'sine', laut = 0.12, bis = null, nach = 0) {
  if (g.mute || !actx) return;
  const t0 = actx.currentTime + nach, o = actx.createOscillator(), v = actx.createGain();
  o.type = typ; o.frequency.setValueAtTime(freq, t0); if (bis) o.frequency.exponentialRampToValueAtTime(bis, t0 + dauer);
  v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(laut, t0 + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(v).connect(actx.destination); o.start(t0); o.stop(t0 + dauer + 0.02);
}
function rauschen(dauer, von, bis, laut = 0.1, nach = 0) {
  if (g.mute || !actx) return;
  const t0 = actx.currentTime + nach, n = Math.floor(actx.sampleRate * dauer), b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const q = actx.createBufferSource(); q.buffer = b; const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(von, t0); f.frequency.exponentialRampToValueAtTime(bis, t0 + dauer);
  const v = actx.createGain(); v.gain.setValueAtTime(laut, t0); v.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  q.connect(f).connect(v).connect(actx.destination); q.start(t0);
}
let portionTon = 0;
function sfx(n) {
  switch (n) {
    case 'tipp': ton(660, 0.08, 'triangle', 0.08); break;
    case 'wurf': rauschen(0.7, 400, 2400, 0.08); break;
    case 'platsch': if (!aufnahme('platsch', 0.55)) rauschen(0.35, 1800, 300, 0.12); break;
    case 'zu': ton(300, 0.3, 'triangle', 0.08, 620); break;
    case 'portion': ton(440 * Math.pow(1.12, portionTon++), 0.12, 'sine', 0.13); break;
    case 'muenze': if (!aufnahme('muenze', 0.5)) { ton(1320, 0.09, 'square', 0.04); ton(1760, 0.16, 'square', 0.04, null, 0.07); } break;
    case 'happy': ton(780, 0.08, 'triangle', 0.06); ton(980, 0.1, 'triangle', 0.06, null, 0.06); break;
    case 'winken': if (!aufnahme('pinguin', 0.6)) { ton(520, 0.1, 'triangle', 0.08); ton(700, 0.14, 'triangle', 0.08, null, 0.1); } break;
    case 'kauf': [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.18, 'triangle', 0.1, null, i * 0.09)); break;
    case 'nein': ton(220, 0.12, 'sine', 0.07, 180); break;
  }
}


// =============================================================================================================
// Gäste (Figuren zu den Warteschlangen der Spiellogik)
// =============================================================================================================
function gaesteAbgleichen(dt) {
  for (let i = 0; i < E.offen(g); i++) {
    const T = E.THEKEN[i];
    g.theken[i].gaeste.forEach((q, k) => {
      let f = uiGaeste.get(q.id);
      if (!f) { f = { x: 440, y: T.plaetze[2].y + 70, ziel: null, geht: false, haelt: 0, theke: i }; uiGaeste.set(q.id, f); }
      f.ziel = T.plaetze[k]; f.vorne = k === 0; f.wartet = k === 0 && q.da >= E.ZEIT.gastAnkunft && g.theken[i].vorrat === 0;
    });
  }
  for (const [id, f] of uiGaeste) {
    const z = f.geht ? { x: 450, y: E.THEKEN[f.theke].plaetze[0].y - 90 } : f.ziel;
    if (!z) continue;
    const dx = z.x - f.x, dy = z.y - f.y, d = Math.hypot(dx, dy), v = 240 * dt;
    f.laeuft = d > 1;
    if (d > v) { f.x += dx / d * v; f.y += dy / d * v; f.gang = (f.gang || 0) + dt * 3; } else { f.x = z.x; f.y = z.y; f.gang = null; }
    if (f.geht && f.x > 430) uiGaeste.delete(id);
  }
}

// =============================================================================================================
// Ereignisse aus der Spiellogik
// =============================================================================================================
function speichern() { try { localStorage.setItem(E.STORE, JSON.stringify(E.standVon(g))); g.dirty = false; } catch { /* voll/privat */ } }
let tonUhr = { muenze: 0, pinguin: 0, nehmen: 0 };
function korbOben(n) { const p = g.spieler, k = 76 / 60; return { x: p.x + p.blick * 15 * k, y: p.y - (img.pinguin ? 25 : 21) * k - n * 6.2 * k }; }
function ereignisse() {
  for (const e of E.holeEvents(g)) {
    switch (e.typ) {
      case 'wurf': sfx('wurf'); status('Das Netz fliegt ins Wasser.'); break;
      case 'zu': sfx('platsch'); spritzer(FANG.x, FANG.y, 10); fischeFangen(); sfx('zu'); break;
      case 'ein': spritzer(FANG.x, FANG.y + 20, 6); break;
      case 'gefangen': portionTon = 0; break;
      case 'portion': {
        sfx('portion');
        const S = E.ORTE.stapel; fluege.push({ art: 'portion', x0: TISCH.x, y0: TISCH.y - 24, x1: S.x, y1: S.y - 8 - Math.min(9, (g.stapel - 1) % 10) * 6.4, t: 0, d: 0.3, h: 30 });
        if (e.nr >= g.winde.anzahl) fischeFreigeben();
        break;
      }
      case 'bereit': if (netzFische.length) fischeFreigeben(); break;
      case 'stapelVoll': stapelRot = 2; sfx('nein'); status('Der Stapel ist voll. Bring den Fisch zum Tresen.'); break;
      case 'aufnehmen': { const S = E.ORTE.stapel, o = korbOben(e.korb - 1); fluege.push({ art: 'portion', x0: S.x, y0: S.y - 20, x1: o.x, y1: o.y, folgtKorb: e.korb - 1, t: 0, d: 0.16, h: 14 }); if (tonUhr.nehmen <= 0) { ton(500 + e.korb * 30, 0.06, 'sine', 0.08); tonUhr.nehmen = 0.06; } break; }
      case 'abgeben': { const T = E.THEKEN[e.theke], o = korbOben(g.spieler.korb); fluege.push({ art: 'portion', x0: o.x, y0: o.y, x1: T.x, y1: T.y - 56, t: 0, d: 0.18, h: 18 }); ton(620, 0.05, 'triangle', 0.06); break; }
      case 'verkauf': {
        const f = uiGaeste.get(e.gast), T = E.THEKEN[e.theke];
        if (f) { f.geht = true; f.haelt = 1; funkeln(f.x, f.y - 70, GELB, 4); }
        const gx = f ? f.x : T.plaetze[0].x, gy = f ? f.y - 50 : T.plaetze[0].y - 50;
        for (let k = 0; k < e.preis; k++) fluege.push({ art: 'muenze', x0: gx, y0: gy, x1: T.geld.x, y1: T.geld.y - 8, t: -k * 0.08, d: 0.5, h: 40 });
        if (tonUhr.pinguin <= 0) { sfx('winken'); tonUhr.pinguin = 2.2; }
        break;
      }
      case 'einsammeln': {
        const T = E.THEKEN[e.theke], h = hudPunkt();
        fluege.push({ art: 'muenze', x0: T.geld.x, y0: T.geld.y - 10, x1: h.x, y1: h.y, hud: true, t: 0, d: 0.35, h: 30 });
        if (tonUhr.muenze <= 0) { sfx('muenze'); tonUhr.muenze = 0.14; }
        break;
      }
      case 'einzahlen': { const p = E.AUSBAU.find((a) => a.id === e.id), h = hudPunkt(); fluege.push({ art: 'muenze', x0: h.x, y0: h.y, x1: p.x, y1: p.y, t: 0, d: 0.3, h: 20 }); ton(880, 0.04, 'square', 0.025); break; }
      case 'kauf': {
        sfx('kauf'); kaufAnim = { id: e.id, t: 0 }; speichern();
        const p = E.AUSBAU.find((a) => a.id === e.id); funkeln(p.x, p.y - 20, GELB, 16);
        if (e.id in bau) bau[e.id] = 0;
        if (e.id === 'tor1' || e.id === 'tor2') hgNeu = true;
        status({ netz: 'Das große Netz fängt jetzt mehr Fisch.', band: 'Das Förderband bringt Fisch zum ersten Tresen.', tor1: 'Das Tor ist offen! Unten wartet ein neuer Tresen.', gaeste: 'Jetzt kommen mehr Gäste.', tor2: 'Noch ein Tor! Der dritte Tresen ist offen.' }[e.id]);
        break;
      }
    }
  }
}

// =============================================================================================================
// Eingabe: Finger ziehen (Joystick dort, wo der Finger aufsetzt), Maus ziehen, Pfeiltasten/WASD
// =============================================================================================================
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const tasten = new Set();
let botAn = false;
function eingabe() {
  if (botAn) { const z = E.wegpunkt(g, E.naechstesZiel(g)), p = g.spieler, dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); return d > 8 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; }
  let x = 0, y = 0;
  if (stick.id !== null) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 42) / d; x = dx * k; y = dy * k; } }
  if (tasten.has('l')) x -= 1; if (tasten.has('r')) x += 1; if (tasten.has('o')) y -= 1; if (tasten.has('u')) y += 1;
  return { x, y };
}
can.addEventListener('pointerdown', (e) => {
  e.preventDefault(); tonEntsperren(); ersteEingabe(); letzteEingabe = performance.now();
  if (stick.id !== null) return;
  const r = can.getBoundingClientRect();
  stick.id = e.pointerId; stick.x0 = stick.x = e.clientX - r.left; stick.y0 = stick.y = e.clientY - r.top;
  try { can.setPointerCapture(e.pointerId); } catch { /* egal */ }
});
can.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; const r = can.getBoundingClientRect(); stick.x = e.clientX - r.left; stick.y = e.clientY - r.top; letzteEingabe = performance.now(); });
const loslassen = (e) => { if (e.pointerId === stick.id) stick.id = null; };
can.addEventListener('pointerup', loslassen); can.addEventListener('pointercancel', loslassen);
const TASTEN = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'o', w: 'o', arrowdown: 'u', s: 'u' };
window.addEventListener('keydown', (e) => {
  const z = e.target && e.target.closest ? e.target : null;
  if (z && z.closest('input,textarea,select,[contenteditable],dialog,[role="dialog"]')) return;   // PlaySaal-Dialoge
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (TASTEN[k]) { e.preventDefault(); tasten.add(TASTEN[k]); tonEntsperren(); ersteEingabe(); letzteEingabe = performance.now(); }
  else if (k === 'm') stummUmschalten();
});
window.addEventListener('keyup', (e) => { const k = TASTEN[e.key.toLowerCase()]; if (k) tasten.delete(k); });
window.addEventListener('blur', () => { tasten.clear(); stick.id = null; });

// ---- HUD ----------------------------------------------------------------------------------------------
const hudZahl = $('muenzen'), hudChip = $('chipMuenzen');
let hudAlt = -1, gezeigt = g.muenzen;
function hudZeigen() {
  if (gezeigt !== hudAlt) { hudZahl.textContent = String(gezeigt); hudAlt = gezeigt; }
}
function hudKick() { hudChip.classList.remove('hupf'); void hudChip.offsetWidth; hudChip.classList.add('hupf'); }
function hudPunkt() { const r = hudChip.getBoundingClientRect(), a = can.getBoundingClientRect(); return zuWelt(r.left - a.left + 24, r.top - a.top + r.height / 2); }
const SPK_AN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const SPK_AUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function stummZeigen() { const b = $('btnTon'); b.innerHTML = g.mute ? SPK_AUS : SPK_AN; b.setAttribute('aria-pressed', String(g.mute)); b.setAttribute('aria-label', g.mute ? 'Ton an' : 'Ton aus'); }
function stummUmschalten() { g.mute = !g.mute; speichern(); if (!g.mute) { tonEntsperren(); sfx('tipp'); } stummZeigen(); musikPruefen(); }
$('btnTon').addEventListener('click', (e) => { e.stopPropagation(); stummUmschalten(); });
// Hintergrundlied: startet mit der ersten Eingabe (Browser-Regel), folgt dem Ton-Knopf, pausiert im Hintergrund
const musik = $('musik');
let gestartet = false;
function musikPruefen() {
  if (!musik) return;
  const an = !g.mute && !document.hidden && gestartet;
  if (an && musik.paused) { musik.volume = 0.3; musik.play().catch(() => {}); }
  else if (!an && !musik.paused) musik.pause();
}
function ersteEingabe() { if (!gestartet) { gestartet = true; musikPruefen(); } }
let statusAlt = '';
function status(t) { if (t && t !== statusAlt) { $('status').textContent = t; statusAlt = t; } }

// =============================================================================================================
// Zeichnen
// =============================================================================================================
function hintergrundBauen() {
  const l = -ox / s - 4, r = W + ox / s + 4, o = -Math.max(0, sichtH - H) / 2 - 40, u = WELT_UNTEN + 200;
  const k = s * Math.min(dpr, 2);
  hg = hg || document.createElement('canvas');
  hg.width = Math.ceil((r - l) * k); hg.height = Math.ceil((u - o) * k);
  const h = hg.getContext('2d'); h.setTransform(k, 0, 0, k, -l * k, -o * k);
  zeichneHintergrund(h, l, r, o, H + 30);
  zeichneErweiterungen(h, l, r);
  hg.l = l; hg.o = o; hg.w = r - l; hg.h = u - o;
  hgNeu = false; hgOffen = E.offen(g);
}
function zeichne() {
  if (hgNeu || !hg || hgOffen !== E.offen(g)) hintergrundBauen();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#d4e8f2'; c.fillRect(0, 0, can.width, can.height);
  c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, -dpr * camY * s);
  c.drawImage(hg, hg.l, hg.o, hg.w, hg.h);

  if (!img.hafen) {
    c.strokeStyle = 'rgba(200,245,250,.22)'; c.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { const y = 40 + i * 34, x = ((i * 71 + zeit * 14) % 460) - 40; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 28, y); c.stroke(); }
  }
  for (const f of fische) if (!f.gefangen) fischForm(c, f.x, f.y, f.ang, 1.05, f.alpha * 0.95);
  const n = netzLage();
  netzFischeBewegen(n);
  if (n && !n.liegt) { zeichneNetz(c, n); for (const f of netzFische) if (!f.versteckt) fischForm(c, f.x, f.y, f.ang, 1.05); }

  // Bodenmarken
  const p = g.spieler, ziel = E.naechstesZiel(g);
  marke(c, E.ORTE.angeln, '#137a86', ziel.art === 'angeln');
  marke(c, E.ORTE.stapel, '#ff9200', ziel.art === 'stapel');
  for (let i = 0; i < E.offen(g); i++) {
    const T = E.THEKEN[i];
    marke(c, T.abgabe, '#ff9200', ziel.art === 'abgabe' && ziel.theke === i);
    marke(c, T.geld, '#c98a00', ziel.art === 'geld' && ziel.theke === i);
  }
  const nb = E.naechsterAusbau(g);
  if (nb && !coverModus) { const bez = g.bezahlt[nb.id] || 0; bodenfeld(c, nb, bez / nb.preis, g.muenzen >= nb.preis - bez, nb.preis - bez, E.dist(p, nb) < nb.r); }
  if (g.aus.band) {
    band(c, raus(klemm(bau.band)), zeit * 40);
    for (const b of g.band) { const t = klemm(b.t / E.ZEIT.bandFahrt); portion(c, lerp(BAND_A.x, BAND_B.x, t), lerp(BAND_A.y, BAND_B.y, t) - 7, 1); }
  }

  // Tiefensortiert nach Fußpunkt
  const liste = [];
  const ws = 1 + (bau.netz < 1 ? Math.sin(bau.netz * Math.PI) * 0.3 : 0);
  liste.push({ y: WINDE.y, d: () => { c.save(); c.translate(WINDE.x, WINDE.y); c.scale(ws, ws); c.translate(-WINDE.x, -WINDE.y); winde(c, WINDE.x, WINDE.y, g.aus.netz, g.winde.phase !== 'bereit' ? zeit * 3 : 0, g.winde.phase === 'bereit' ? Math.sin(zeit * 3) * 0.04 : 0); c.restore(); } });
  liste.push({ y: TISCH.y + 12, d: () => { tisch(c, TISCH.x, TISCH.y); if (n && n.liegt) { zeichneNetz(c, n); for (const f of netzFische) if (!f.versteckt) fischForm(c, f.x, f.y, f.ang, 1.05); } } });
  const S = E.ORTE.stapel, zumStapel = fluege.filter((f) => f.art === 'portion' && f.x1 === S.x && f.t < f.d).length;
  liste.push({ y: S.y + 6, d: () => stapelTurm(c, S.x, S.y + 4, Math.max(0, g.stapel - zumStapel), stapelRot) });
  for (let i = 0; i < E.offen(g); i++) {
    const T = E.THEKEN[i], t = g.theken[i];
    liste.push({ y: T.y + 46, d: () => { tresen(c, T.x, T.y); for (let k = 0; k < Math.min(t.vorrat, 12); k++) portion(c, T.x - 8 + (k % 2) * 12, T.y - 50 - Math.floor(k / 2) * 6, 0.9); } });
    liste.push({ y: T.geld.y, d: () => geldHaufen(c, T.geld.x, T.geld.y, t.geld) });
  }
  const amAngeln = E.auf(g, E.ORTE.angeln) && g.winde.phase !== 'bereit';
  const zuKorb = fluege.filter((f) => f.folgtKorb != null && f.t < f.d).length;
  if (!coverModus) liste.push({ y: p.y, d: () => pinguin(c, p.x, p.y, 76, { blick: p.blick, gehen: p.laeuft ? zeit * 2.2 : null, kurbeln: amAngeln && !p.laeuft, korb: true, stapel: Math.max(0, p.korb - zuKorb), wackel: p.laeuft ? 1 : 0.35, muetze: PETROL, bommel: GELB, bild: amAngeln && !p.laeuft ? 'pinguin-kurbel' : p.laeuft ? 'pinguin-lauf' : 'pinguin' }) });
  for (const f of uiGaeste.values()) {
    liste.push({ y: f.y, d: () => {
      pinguin(c, f.x, f.y, 66, { muetze: GELB, schal: '#e8432e', bommel: '#ffe680', blick: f.geht ? 1 : -1, gehen: f.laeuft ? f.gang : null, winkt: f.wartet, bild: f.wartet ? 'gast-winkt' : 'gast', nativLinks: true });
      if (f.haelt) portion(c, f.x + (f.geht ? 12 : -12), f.y - 34, 1);
      if (f.wartet) blase(c, f.x - 6, f.y - 96);
    } });
  }
  liste.sort((a, b) => a.y - b.y).forEach((o) => o.d());

  // Flüge
  for (const f of fluege) {
    if (f.t < 0) continue;
    const t = klemm(f.t / f.d);
    let x1 = f.x1, y1 = f.y1;
    if (f.folgtKorb != null) { const o = korbOben(f.folgtKorb); x1 = o.x; y1 = o.y; }
    if (f.hud) { const h = hudPunkt(); x1 = h.x; y1 = h.y; }
    const x = lerp(f.x0, x1, t), y = lerp(f.y0, y1, t) - Math.sin(t * Math.PI) * f.h;
    if (f.art === 'portion') portion(c, x, y, 1.05); else muenze(c, x, y, 7);
  }
  for (const q of funken) {
    const t = q.t / q.d; c.globalAlpha = 1 - t;
    if (q.stern) { c.fillStyle = q.farbe; c.save(); c.translate(q.x, q.y); c.rotate(q.t * 6); c.fillRect(-3, -1, 6, 2); c.fillRect(-1, -3, 2, 6); c.restore(); }
    else ell(c, q.x, q.y, 2.2, 2.2, q.farbe);
  }
  c.globalAlpha = 1;

  // Hinweis-Pfeil auf das nächste Ziel, sobald man kurz steht (in den ersten Fängen immer)
  if (!coverModus) {
    const ruhe = (performance.now() - letzteEingabe) / 1000;
    if ((g.faenge < 2 || ruhe > 1.2) && E.dist(p, ziel) > (ziel.r || 30)) zeigePfeil(ziel.x, ziel.y - 58);
  }
  // Joystick (Bildschirmkoordinaten)
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (stick.id !== null) {
    const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), k = d > 42 ? 42 / d : 1;
    c.globalAlpha = 0.55; c.fillStyle = '#11121A'; c.beginPath(); c.arc(stick.x0, stick.y0, 48, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.95; c.fillStyle = GELB; c.beginPath(); c.arc(stick.x0 + dx * k, stick.y0 + dy * k, 22, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  } else if (!hatGelaufen && !coverModus) fingerHinweis();
}
function blase(ctx, x, y) {
  const b = 1 + Math.sin(zeit * 6) * 0.06;
  ctx.save(); ctx.translate(x, y); ctx.scale(b, b);
  ctx.fillStyle = '#fff'; rrect(ctx, -20, -15, 40, 28, 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, 12); ctx.lineTo(8, 12); ctx.lineTo(4, 20); ctx.fill();
  portion(ctx, 0, 0, 1);
  ctx.restore();
}
function zeigePfeil(x, y) {
  // außerhalb des Bildes: Pfeil am Rand nach oben/unten
  const oben = camY + 70 / s, unten = camY + sichtH - 40 / s;
  let rand = 0;
  if (y < oben) { y = oben + 20; rand = -1; } else if (y > unten) { y = unten - 30; rand = 1; }
  const h = Math.abs(Math.sin(zeit * 4)) * 10;
  c.save(); c.translate(x, y + (rand ? 0 : -h)); if (rand < 0) c.rotate(Math.PI);
  c.fillStyle = GELB; c.strokeStyle = '#11121A'; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 18 + (rand ? h : 0)); c.lineTo(-16, 0 + (rand ? h : 0)); c.lineTo(-7, 0 + (rand ? h : 0)); c.lineTo(-7, -18 + (rand ? h : 0)); c.lineTo(7, -18 + (rand ? h : 0)); c.lineTo(7, 0 + (rand ? h : 0)); c.lineTo(16, 0 + (rand ? h : 0)); c.closePath(); c.stroke(); c.fill();
  c.restore();
}
function fingerHinweis() {
  // Finger zieht vom Pinguin in Richtung Angelplatz: „Finger auflegen und ziehen“
  const a = zuBild(g.spieler.x, g.spieler.y - 20), z = zuBild(E.ORTE.angeln.x, E.ORTE.angeln.y);
  const t = (zeit * 0.7) % 1, k = weich(klemm(t * 1.4)), x = lerp(a.x, a.x + (z.x - a.x) * 0.6, k), y = lerp(a.y + 80, a.y + 80 + (z.y - a.y) * 0.6, k);
  c.globalAlpha = 0.35 * (1 - t); c.fillStyle = '#11121A'; c.beginPath(); c.arc(a.x, a.y + 80, 44, 0, Math.PI * 2); c.fill();
  c.globalAlpha = 0.9 * (1 - t * 0.6); c.fillStyle = '#ffffff'; c.strokeStyle = '#11121A'; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y, 18, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = GELB; c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill();
  c.globalAlpha = 1;
}

// =============================================================================================================
// Schleife
// =============================================================================================================
let vorher = performance.now(), speicherUhr = 0;
function schleife(jetzt) {
  const dtEcht = Math.min(0.1, (jetzt - vorher) / 1000); vorher = jetzt;
  const dt = dtEcht * SCHNELL;
  zeit += dtEcht;
  const ein = eingabe();
  if (Math.hypot(ein.x, ein.y) > 0.1) hatGelaufen = true;
  // in kleinen Schritten rechnen, damit nichts übersprungen wird
  const schritte = Math.ceil(dt / 0.034);
  for (let i = 0; i < schritte; i++) { E.tick(g, dt / schritte, ein); ereignisse(); }
  gaesteAbgleichen(dt);
  fischeBewegen(dtEcht);
  for (const f of fluege) f.t += dt;
  for (let i = fluege.length - 1; i >= 0; i--) if (fluege[i].t >= fluege[i].d) { const f = fluege.splice(i, 1)[0]; if (f.hud) { gezeigt = Math.min(g.muenzen, gezeigt + 1); hudKick(); } }
  if (gezeigt > g.muenzen) gezeigt = g.muenzen;
  if (!fluege.some((f) => f.hud)) gezeigt = g.muenzen;
  for (const q of funken) { q.t += dtEcht; q.x += q.vx * dtEcht; q.y += q.vy * dtEcht; q.vy += 260 * dtEcht; }
  for (let i = funken.length - 1; i >= 0; i--) if (funken[i].t >= funken[i].d) funken.splice(i, 1);
  for (const k in tonUhr) tonUhr[k] -= dtEcht;
  for (const k in bau) if (bau[k] < 1) bau[k] = Math.min(1, bau[k] + dt * 1.3);
  stapelRot = Math.max(0, stapelRot - dtEcht);
  if (kaufAnim) { kaufAnim.t += dt; if (kaufAnim.t > 1.2) kaufAnim = null; }
  camY += (kameraZiel() - camY) * Math.min(1, dtEcht * 4);
  speicherUhr += dtEcht; if (speicherUhr > 1.5) { speicherUhr = 0; if (g.dirty) speichern(); }
  hudZeigen();
  zeichne();
  requestAnimationFrame(schleife);
}

// ---- Titelbild für Kachel und Teilen-Vorschau (nur über ?cover=…, von tools/fischhafen-cover.mjs genutzt) -----
async function coverZeichnen(art) {
  document.body.classList.add('cover');
  await Promise.all(['700 120px Fredoka', '600 40px Fredoka'].map((f) => document.fonts.load(f))).catch(() => {});
  const quer = art === 'social', bw = quer ? 1200 : 720, bh = quer ? 630 : 720;
  can.style.width = bw + 'px'; can.style.height = bh + 'px';
  can.width = bw; can.height = bh;
  const vorlage = window.__fischhafenVorlage;      // fertiges ChatGPT-Motiv (vom Werkzeug übergeben)
  if (vorlage) {
    const i = new Image(); i.src = vorlage; await i.decode();
    if (quer) {
      const w = bh * i.naturalWidth / i.naturalHeight, x0 = bw - w;
      c.fillStyle = '#07788f'; c.fillRect(0, 0, bw, bh);
      c.drawImage(i, x0, 0, w, bh);
      const v = c.createLinearGradient(0, 0, x0 + 360, 0); v.addColorStop(0, 'rgba(5,52,68,1)'); v.addColorStop(0.62, 'rgba(5,52,68,.85)'); v.addColorStop(1, 'rgba(5,52,68,0)');
      c.fillStyle = v; c.fillRect(0, 0, x0 + 360, bh);
      titel(54, 300, 92, 36, 28);
    } else {
      const sc = Math.max(bw / i.naturalWidth, bh / i.naturalHeight); c.drawImage(i, (bw - i.naturalWidth * sc) / 2, (bh - i.naturalHeight * sc) / 2, i.naturalWidth * sc, i.naturalHeight * sc);
    }
  } else {
    // ohne Motiv: Ausschnitt der Spielszene
    for (let i = 0; i < 240; i++) fischeBewegen(1 / 30);
    dpr = 1; s = quer ? 1.6 : 1.8; ox = bw * 0.5 - 170 * s; sichtH = bh / s; camY = 330 - sichtH / 2; cw = bw; ch = bh;
    g.spieler.x = 120; g.spieler.y = 430; g.spieler.korb = 6; zeichne();
    if (quer) { c.setTransform(1, 0, 0, 1, 0, 0); const v = c.createLinearGradient(0, 0, bw * 0.62, 0); v.addColorStop(0, 'rgba(6,46,62,.92)'); v.addColorStop(1, 'rgba(6,46,62,0)'); c.fillStyle = v; c.fillRect(0, 0, bw, bh); titel(62, 312, 118, 40, 30); }
  }
  document.body.classList.add('cover-fertig');
}
function titel(x, y, gross, mittel, klein) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = '700 ' + gross + 'px Fredoka, sans-serif';
  c.lineWidth = gross * 0.12; c.strokeStyle = '#8a5a00'; c.lineJoin = 'round';
  c.strokeText('Fischhafen', x, y + gross * 0.05); c.fillStyle = GELB; c.fillText('Fischhafen', x, y);
  c.font = '600 ' + mittel + 'px Fredoka, sans-serif'; c.fillStyle = '#ffffff'; c.fillText('Fangen · Stapeln · Verkaufen', x + 4, y + mittel * 1.65);
  c.font = '600 ' + klein + 'px Fredoka, sans-serif'; c.fillStyle = '#FF9200'; c.fillText('PlaySaal · für Kinder ab 4', x + 4, y + mittel * 1.65 + klein * 1.7);
}

// ---- Start ----------------------------------------------------------------------------------------------
stummZeigen();
hudZeigen();
if (COVER) { coverZeichnen(COVER); }
else {
  groesse();
  window.addEventListener('resize', groesse);
  window.addEventListener('pagehide', speichern);
  document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); vorher = performance.now(); musikPruefen(); });
  status('Zieh mit dem Finger, dann läuft der Pinguin. Lauf zur Netzwinde.');
  document.body.classList.add('ready');
  requestAnimationFrame((t) => { vorher = t; schleife(t); });
}

// Für Tests: Zustand lesen, Orte auf dem Bildschirm finden, Pinguin automatisch laufen lassen
window.__fischhafen = {
  get g() { return g; }, get gezeigt() { return gezeigt; }, get aufnahmen() { return Object.keys(puffer).length; }, get gaeste() { return uiGaeste.size; },
  set bot(v) { botAn = !!v; },
  ort(name) {
    const m = /^(abgabe|geld)(\d)$/.exec(name);
    const p = m ? E.THEKEN[+m[2]][m[1]] : name === 'ausbau' ? E.naechsterAusbau(g) : name === 'spieler' ? g.spieler : E.ORTE[name];
    const r = can.getBoundingClientRect(), b = zuBild(p.x, p.y); return { x: r.left + b.x, y: r.top + b.y };
  }
};
