// FISCHHAFEN – Oberfläche: Szene zeichnen, Tippen/Maus/Tastatur, Ton, Spielstand.
// Regeln und Zeiten stehen in engine.js. Alle Bilder werden gezeichnet, bis ChatGPT-Bilder in bilder.js eingetragen sind.
import * as E from './engine.js';
import { BILDER } from './bilder.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const SCHNELL = Q.has('schnell') ? 4 : 1;          // nur für Tests: alles 4× so schnell
const COVER = Q.get('cover');                       // 'kachel' | 'social' – Motiv für Kachel und Teilen-Vorschau

// ---- Spielfeld (logische Einheiten, Hochformat) ---------------------------------------------------------------
const W = 400, H = 720;
const kanteY = (x) => 344 - 0.43 * x;              // Uferkante wie im Hafenbild: links tiefer, rechts höher
const WINDE = { x: 62, y: 362 };
const AN_WINDE = { x: 104, y: 410 };              // hier steht der Pinguin beim Kurbeln
const TISCH = { x: 150, y: 430 };
const ZUHAUSE = { x: 158, y: 486 };               // Pinguin wartet am Sortiertisch
const AM_TRESEN = { x: 250, y: 548 };
const TRESEN = { x: 304, y: 528 };
const KASSE = { x: 304, y: 470 };
const SCHWARM = { x: 186, y: 160 };
const FANG = { x: 150, y: 192 };                   // Mitte des Netzbogens
const LANDUNG = { x: 146, y: 392 };                // hier kommt das Netz an den Kai
const BAND_A = { x: 192, y: 430 }, BAND_B = { x: 282, y: 488 };
const PLATZ = [{ x: 352, y: 506 }, { x: 362, y: 588 }, { x: 370, y: 666 }];
const AUSGANG = { x: 450, y: 420 }, EINGANG = { x: 450, y: 720 };
const PAD = { netz: { x: 66, y: 486 }, band: { x: 238, y: 452 } };
const NETZ_R = { klein: 78, gross: 104 };

// ---- Zustand -------------------------------------------------------------------------------------------
let stand = E.leererStand();
try { stand = E.standLesen(localStorage.getItem(E.STORE)); } catch { /* privat */ }
const g = E.neuesSpiel(stand);
let gezeigt = g.muenzen;           // HUD-Zähler läuft den echten Münzen hinterher (Münzen fliegen erst in die Kasse)
let letzteEingabe = performance.now(), ersteRunde = g.faenge === 0;
let kaufAnim = null;               // { id, t }
let bandBau = g.band ? 1 : 0, windeBau = g.netz ? 1 : 0;
let padWackel = 0, windeWackel = 0;
const fluege = [];                 // Portionen und Münzen in der Luft
const funken = [];                 // Spritzer, Sterne
const fische = [];
const gaeste = [];
let netzFische = [];               // gefangene Fische (wandern mit dem Netz)
let zeit = 0;
let coverModus = false;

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

// ---- Canvas -----------------------------------------------------------------------------------------------
const can = $('game');
const c = can.getContext('2d');
let cw = 0, ch = 0, dpr = 1, s = 1, ox = 0, oy = 0, hg = null, hgNeu = true;
function groesse() {
  const r = can.getBoundingClientRect();
  cw = r.width; ch = r.height; dpr = Math.min(2.5, window.devicePixelRatio || 1);
  can.width = Math.round(cw * dpr); can.height = Math.round(ch * dpr);
  s = Math.min(cw / W, ch / H); ox = (cw - W * s) / 2; oy = (ch - H * s) / 2;
  hgNeu = true;
}
const zuLogisch = (px, py) => ({ x: (px - ox) / s, y: (py - oy) / s });
const zuBild = (x, y) => ({ x: ox + x * s, y: oy + y * s });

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
function zeichneHintergrund(ctx) {
  const l = -ox / s - 4, r = W + ox / s + 4, o = -oy / s - 4, u = H + oy / s + 4;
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
function bodenfeld(ctx, id, p, anteil, bereit, wackel) {
  const puls = bereit ? 1 + Math.sin(zeit * 6) * 0.06 : 1;
  ctx.save(); ctx.translate(p.x + Math.sin(wackel * 40) * wackel * 8, p.y); ctx.scale(puls, puls);
  ell(ctx, 0, 6, 42, 12, 'rgba(20,30,40,.2)');
  ctx.fillStyle = bereit ? 'rgba(255,210,28,.95)' : 'rgba(255,255,255,.55)';
  rrect(ctx, -38, -32, 76, 58, 16); ctx.fill();
  ctx.setLineDash([7, 5]); ctx.lineWidth = 3; ctx.strokeStyle = bereit ? '#ff9200' : 'rgba(80,60,40,.45)'; rrect(ctx, -34, -28, 68, 50, 13); ctx.stroke(); ctx.setLineDash([]);
  if (bereit) { ctx.shadowColor = 'rgba(255,210,28,.9)'; ctx.shadowBlur = 18; }
  if (sprite(id === 'netz' ? 'feld-netz' : 'feld-band', 0, 4, 40, false, ctx)) { /* ChatGPT-Bild */ }
  else if (id === 'netz') {
    // größeres Netz: Kreis mit Maschen und Schwimmern + Pfeil nach außen
    ctx.save(); ctx.beginPath(); ctx.arc(-6, -6, 16, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 1.2;
    for (let i = -24; i < 24; i += 5) { ctx.beginPath(); ctx.moveTo(-30, i - 6); ctx.lineTo(20, i + 14); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-30, i + 14); ctx.lineTo(20, i - 6); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#e9d6a6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, -6, 16, 0, Math.PI * 2); ctx.stroke();
    for (let a = 0; a < 6; a++) ell(ctx, -6 + Math.cos(a) * 16, -6 + Math.sin(a) * 16, 2.6, 2.6, '#ff7a1a');
    fischForm(ctx, -9, -8, 0.4, 0.9); fischForm(ctx, -2, -2, -0.3, 0.9);
    ctx.fillStyle = '#137a86'; ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(26, -20); ctx.lineTo(24, -7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#137a86'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(22, -14); ctx.stroke();
  } else {
    ctx.save(); ctx.translate(-24, -6); ctx.scale(0.5, 0.5);
    ctx.fillStyle = '#3d4450'; rrect(ctx, 0, -9, 96, 18, 9); ctx.fill(); ctx.fillStyle = '#59616f'; rrect(ctx, 3, -7, 90, 14, 7); ctx.fill();
    ell(ctx, 3, 0, 6, 8, '#2b313b'); ell(ctx, 93, 0, 6, 8, '#2b313b');
    ctx.restore();
    portion(ctx, -10, -12, 0.8); portion(ctx, 12, -12, 0.8);
  }
  ctx.shadowBlur = 0;
  // Preis-Fortschritt: Münze + Balken
  muenze(ctx, -24, 14, 7);
  ctx.fillStyle = 'rgba(17,18,26,.25)'; rrect(ctx, -13, 9, 44, 10, 5); ctx.fill();
  ctx.fillStyle = bereit ? '#ff9200' : '#FFD21C'; rrect(ctx, -13, 9, Math.max(10, 44 * anteil), 10, 5); ctx.fill();
  ctx.restore();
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
// Ablauf sichtbar machen
// =============================================================================================================
function netzLage() {
  const R0 = g.fangGross ? NETZ_R.gross : NETZ_R.klein;
  if (g.phase !== 'fang' || g.schritt === 'hin') return null;
  const p = (d) => klemm(g.t / d);
  if (g.schritt === 'aus') return { x: FANG.x, y: FANG.y, r: R0, bogen: weich(p(E.ZEIT.aus)) * Math.PI * 2 * 0.98, zu: 0 };
  if (g.schritt === 'zu') { const t = weich(p(E.ZEIT.zu)); return { x: FANG.x, y: FANG.y, r: R0 * (1 - 0.38 * t), bogen: Math.PI * 2, zu: t }; }
  if (g.schritt === 'ein') { const t = weich(p(E.ZEIT.ein)); return { x: lerp(FANG.x, LANDUNG.x, t), y: lerp(FANG.y, LANDUNG.y, t), r: lerp(R0 * 0.62, 26, t), bogen: Math.PI * 2, zu: 1 }; }
  if (g.schritt === 'sort') { const rest = 1 - g.sortiert / Math.max(1, g.fangAnzahl); return { x: TISCH.x - 4, y: TISCH.y - 22, r: 24 * (0.55 + 0.45 * rest), bogen: Math.PI * 2, zu: 1, liegt: true, rest }; }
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
  const wx = WINDE.x + (g.netz ? 4 : 0), wy = WINDE.y - 26;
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
  const k = g.fangGross ? 20 : 13;
  const frei = fische.filter((f) => !f.gefangen && f.alpha > 0.5).sort((a, b) => dist(a, FANG) - dist(b, FANG)).slice(0, k);
  netzFische = frei.map((f) => { f.gefangen = true; const rx = klemm((f.x - FANG.x) / 80, -0.85, 0.85), ry = klemm((f.y - FANG.y) / 70, -0.8, 0.8); return { rx, ry, x: f.x, y: f.y, ang: f.ang, ang0: f.ang, fisch: f }; });
}
function fischeFreigeben() { for (const n of netzFische) fischNeu(n.fisch, true); netzFische = []; }

// Pinguin-Position aus der Phase
function pinguinLage() {
  const p = (d) => klemm(g.t / d);
  if (g.phase === 'fang') {
    if (g.schritt === 'hin') { const t = p(E.ZEIT.hin); return { x: lerp(ZUHAUSE.x, AN_WINDE.x, weich(t)), y: lerp(ZUHAUSE.y, AN_WINDE.y, weich(t)), blick: -1, gehen: t * 2, korb: true }; }
    if (g.schritt === 'sort') { const t = klemm(g.t / 0.3); return { x: lerp(AN_WINDE.x, ZUHAUSE.x, weich(t)), y: lerp(AN_WINDE.y, ZUHAUSE.y, weich(t)), blick: -1, gehen: t < 1 ? t * 1.5 : null, korb: !g.band }; }
    return { ...AN_WINDE, blick: -1, kurbeln: true, korb: true };
  }
  if (g.phase === 'liefern') {
    if (g.schritt === 'hin') { const t = p(E.ZEIT.lHin); return { x: lerp(ZUHAUSE.x, AM_TRESEN.x, weich(t)), y: lerp(ZUHAUSE.y, AM_TRESEN.y, weich(t)), blick: 1, gehen: t * 3, korb: true }; }
    if (g.schritt === 'geben') return { ...AM_TRESEN, blick: 1, korb: true };
    const t = p(E.ZEIT.lZurueck); return { x: lerp(AM_TRESEN.x, ZUHAUSE.x, weich(t)), y: lerp(AM_TRESEN.y, ZUHAUSE.y, weich(t)), blick: -1, gehen: t * 2.4, korb: true };
  }
  return { ...ZUHAUSE, blick: g.phase === 'voll' ? 1 : -1, korb: !g.band || g.stapel > 0 };
}
function korbOben(pl, n) { const k = 76 / 60, mitBild = !!img.pinguin; return { x: pl.x + (pl.blick || 1) * 15 * k, y: pl.y - (mitBild ? 25 : 21) * k - n * 6.2 * k }; }

// Gäste
const FARBEN = [
  { muetze: '#FFD21C', schal: '#e8432e', bommel: '#ffe680' }, { schal: '#e8432e' }, { muetze: '#5aa0e6', schal: '#5aa0e6', bommel: '#fff' },
  { muetze: '#ff9200', bommel: '#fff' }, { muetze: '#7bc96f', schal: '#ffffff', bommel: '#fff' }, { schal: '#b56ad8' }
];
let farbNr = 0;
function gastNeu(platz, x, y) { const f = FARBEN[farbNr++ % FARBEN.length]; gaeste.push({ platz, x, y, ...f, geht: false, haelt: 0, t: 0 }); }
for (let i = 0; i < 3; i++) gastNeu(i, PLATZ[i].x, PLATZ[i].y);
function gastBedienen(vonX, vonY) {
  const vorne = gaeste.find((q) => q.platz === 0 && !q.geht) || gaeste.find((q) => !q.geht);
  if (!vorne) return null;
  vorne.platz = -1;
  for (const q of gaeste) if (!q.geht && q.platz > 0) q.platz--;
  gastNeu(2, EINGANG.x, EINGANG.y);
  fluege.push({ art: 'portion', x0: vonX, y0: vonY, ziel: vorne, t: 0, d: 0.28, h: 26, fertig: () => { vorne.haelt = 1; vorne.geht = true; vorne.t = 0; muenzeFliegt(vorne.x, vorne.y - 50); sfx('happy'); funkeln(vorne.x, vorne.y - 60, '#FFD21C', 5); } });
  return vorne;
}
function gaesteBewegen(dt) {
  for (const q of gaeste) {
    q.t += dt;
    const z = q.geht ? (q.t > 0.25 ? AUSGANG : { x: q.x, y: q.y }) : PLATZ[Math.max(0, q.platz)];
    const dx = z.x - q.x, dy = z.y - q.y, d = Math.hypot(dx, dy), v = 230 * dt;
    q.laeuft = d > 1;
    if (d > v) { q.x += dx / d * v; q.y += dy / d * v; q.gang = (q.gang || 0) + dt * 3; } else { q.x = z.x; q.y = z.y; q.gang = null; }
  }
  for (let i = gaeste.length - 1; i >= 0; i--) if (gaeste[i].geht && gaeste[i].x > W + 30) gaeste.splice(i, 1);
}
function muenzeFliegt(x, y) {
  fluege.push({ art: 'muenze', x0: x, y0: y, x1: KASSE.x, y1: KASSE.y - 18, t: 0, d: 0.5, h: 46, fertig: () => { gezeigt = Math.min(g.muenzen, gezeigt + 1); kasseHupf = 1; sfx('muenze'); hudZeigen(true); } });
}
let kasseHupf = 0;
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
// Ereignisse aus der Spiellogik
// =============================================================================================================
function speichern() { try { localStorage.setItem(E.STORE, JSON.stringify(E.standVon(g))); } catch { /* voll/privat */ } }
function ereignisse() {
  for (const e of E.holeEvents(g)) {
    if (e.typ === 'los') { sfx('tipp'); windeWackel = 0; status('Der Pinguin wirft das Netz aus.'); }
    else if (e.typ === 'wurf') sfx('wurf');
    else if (e.typ === 'zu') { sfx('platsch'); spritzer(FANG.x, FANG.y, 10); fischeFangen(); sfx('zu'); }
    else if (e.typ === 'ein') spritzer(FANG.x, FANG.y + 20, 6);
    else if (e.typ === 'gefangen') { portionTon = 0; }
    else if (e.typ === 'portion') {
      sfx('portion');
      if (e.aufsBand) fluege.push({ art: 'portion', x0: TISCH.x, y0: TISCH.y - 24, x1: BAND_A.x + 4, y1: BAND_A.y - 6, t: 0, d: 0.26, h: 22 });
      else fluege.push({ art: 'portion', zuKorb: true, x0: TISCH.x, y0: TISCH.y - 24, t: 0, d: 0.3, h: 30 });
      if (e.nr >= g.fangAnzahl) fischeFreigeben();
    }
    else if (e.typ === 'winken') { sfx('winken'); status('Ein Gast winkt. Tippe auf den Gast.'); }
    else if (e.typ === 'liefern') { sfx('tipp'); status('Der Pinguin bringt den Fisch zum Tresen.'); }
    else if (e.typ === 'muenze') {
      if (e.quelle === 'band') gastBedienen(BAND_B.x, BAND_B.y - 6);
      else { const pl = pinguinLage(), o = korbOben(pl, g.stapel); gastBedienen(o.x, o.y); }
    }
    else if (e.typ === 'bereit') status('Die Winde ist bereit. Tippe auf die Winde.');
    else if (e.typ === 'kauf') {
      sfx('kauf'); kaufAnim = { id: e.id, t: 0 }; padWackel = 0;
      const p = PAD[e.id], hud = hudPunkt();
      for (let i = 0; i < 6; i++) fluege.push({ art: 'muenze', x0: hud.x, y0: hud.y, x1: p.x, y1: p.y - 6, t: -i * 0.06, d: 0.45, h: 30 });
      gezeigt = g.muenzen; hudZeigen(true);
      if (e.id === 'netz') { windeBau = 0; funkeln(WINDE.x, WINDE.y - 30, '#FFD21C', 14); status('Das große Netz ist gekauft. Es fängt jetzt mehr Fisch.'); }
      else { bandBau = 0; funkeln((BAND_A.x + BAND_B.x) / 2, (BAND_A.y + BAND_B.y) / 2, '#FFD21C', 14); status('Das Förderband ist gebaut. Der Fisch fährt jetzt selbst zu den Gästen.'); }
    }
    else if (e.typ === 'speichern') speichern();
  }
}

// =============================================================================================================
// Eingabe
// =============================================================================================================
function aufWinde(p) { return dist(p, { x: WINDE.x, y: WINDE.y - 20 }) < 78 || (p.y < kanteY(p.x) - 6); }
function aufGast(p) { return (p.x > 215 && p.y > 420) || gaeste.some((q) => !q.geht && dist(p, { x: q.x, y: q.y - 30 }) < 52) || dist(p, { x: ZUHAUSE.x, y: ZUHAUSE.y - 40 }) < 50; }
function aufPad(p) { const id = E.ausbau(g); return id && dist(p, PAD[id]) < 50 ? id : null; }
function tippen(p) {
  letzteEingabe = performance.now(); tonEntsperren(); ersteEingabe();
  const pad = aufPad(p);
  if (pad) { if (!E.kaufe(g, pad)) { padWackel = 0.35; sfx('nein'); } ereignisse(); return; }
  if (g.phase === 'bereit' && aufWinde(p)) { E.tippeWinde(g); ereignisse(); return; }
  if (g.phase === 'voll' && aufGast(p)) { E.tippeGast(g); ereignisse(); return; }
  // Tipp ins Leere: zeigen, wo es weitergeht
  if (g.phase === 'bereit') windeWackel = 0.4;
  hinweisJetzt = true;
}
can.addEventListener('pointerdown', (e) => { e.preventDefault(); const r = can.getBoundingClientRect(); tippen(zuLogisch(e.clientX - r.left, e.clientY - r.top)); });
window.addEventListener('keydown', (e) => {
  const z = e.target && e.target.closest ? e.target : null;
  if (z && z.closest('input,textarea,select,[contenteditable],dialog,[role="dialog"]')) return;   // PlaySaal-Dialoge (Anmeldung, Fehler melden)
  if (z && z.closest('a,button') && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter' || 'w1g2k3b'.includes(k) || k.startsWith('arrow')) ersteEingabe();
  if (k === ' ' || k === 'enter') { e.preventDefault(); letzteEingabe = performance.now(); tonEntsperren(); E.naechsteAktion(g); ereignisse(); }
  else if (k === 'w' || k === '1' || k === 'arrowleft') { tonEntsperren(); letzteEingabe = performance.now(); E.tippeWinde(g); ereignisse(); }
  else if (k === 'g' || k === '2' || k === 'arrowright') { tonEntsperren(); letzteEingabe = performance.now(); E.tippeGast(g); ereignisse(); }
  else if (k === 'k' || k === 'b' || k === '3') { tonEntsperren(); letzteEingabe = performance.now(); if (!E.kaufe(g)) { padWackel = 0.35; sfx('nein'); } ereignisse(); }
  else if (k === 'm') stummUmschalten();
});

// ---- HUD ----------------------------------------------------------------------------------------------
const hudZahl = $('muenzen'), hudChip = $('chipMuenzen');
let hudAlt = -1;
function hudZeigen(hupf) {
  if (gezeigt !== hudAlt) { hudZahl.textContent = String(gezeigt); hudAlt = gezeigt; }
  if (hupf) { hudChip.classList.remove('hupf'); void hudChip.offsetWidth; hudChip.classList.add('hupf'); }
}
function hudPunkt() { const r = hudChip.getBoundingClientRect(), a = can.getBoundingClientRect(); return zuLogisch(r.left - a.left + 22, r.top - a.top + r.height / 2); }
const SPK_AN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const SPK_AUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function stummZeigen() { const b = $('btnTon'); b.innerHTML = g.mute ? SPK_AUS : SPK_AN; b.setAttribute('aria-pressed', String(g.mute)); b.setAttribute('aria-label', g.mute ? 'Ton an' : 'Ton aus'); }
function stummUmschalten() { g.mute = !g.mute; speichern(); if (!g.mute) { tonEntsperren(); sfx('tipp'); } stummZeigen(); musikPruefen(); }
// Hintergrundlied: startet mit dem ersten Tipp (Browser-Regel), folgt dem Ton-Knopf, pausiert im Hintergrund
const musik = $('musik');
function musikPruefen() {
  if (!musik) return;
  const an = !g.mute && !document.hidden && gestartet;
  if (an && musik.paused) { musik.volume = 0.32; musik.play().catch(() => {}); }
  else if (!an && !musik.paused) musik.pause();
}
let gestartet = false;
function ersteEingabe() { if (!gestartet) { gestartet = true; musikPruefen(); } }
$('btnTon').addEventListener('click', (e) => { e.stopPropagation(); stummUmschalten(); });
let statusAlt = '';
function status(t) { if (t !== statusAlt) { $('status').textContent = t; statusAlt = t; } }

// =============================================================================================================
// Zeichnen
// =============================================================================================================
let hinweisJetzt = false;
function zeichne() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (hgNeu || !hg) {
    hg = hg || document.createElement('canvas'); hg.width = can.width; hg.height = can.height;
    const h = hg.getContext('2d'); h.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy); zeichneHintergrund(h); hgNeu = false;
  }
  c.drawImage(hg, 0, 0);
  c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);

  // Wellen
  if (!img.hafen) {
    c.strokeStyle = 'rgba(200,245,250,.22)'; c.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { const y = 40 + i * 34, x = ((i * 71 + zeit * 14) % 460) - 40; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 4, x + 28, y); c.stroke(); }
  }
  // Fische im Wasser
  for (const f of fische) if (!f.gefangen) fischForm(c, f.x, f.y, f.ang, 1.05, f.alpha * 0.95);
  // Netz
  const n = netzLage();
  netzFischeBewegen(n);
  if (n && !n.liegt) { zeichneNetz(c, n); for (const f of netzFische) if (!f.versteckt) fischForm(c, f.x, f.y, f.ang, 1.05); }

  // Ausbau-Feld
  const id = E.ausbau(g);
  if (id && !coverModus && !(kaufAnim && kaufAnim.t < 0.5)) bodenfeld(c, id, PAD[id], klemm(g.muenzen / E.PREIS[id]), E.kannKaufen(g, id), padWackel);

  // Förderband
  if (g.band) {
    band(c, raus(klemm(bandBau)), zeit * 40);
    for (const b of g.bandTeile) { const t = klemm(b.t / E.ZEIT.bandFahrt); portion(c, lerp(BAND_A.x, BAND_B.x, t), lerp(BAND_A.y, BAND_B.y, t) - 7, 1); }
  }

  // Tiefensortierte Objekte (nach Fußpunkt y)
  const pl = pinguinLage();
  const liste = [];
  const ws = 1 + (windeBau < 1 ? Math.sin(windeBau * Math.PI) * 0.3 : 0);
  liste.push({ y: WINDE.y, d: () => { c.save(); c.translate(WINDE.x, WINDE.y); c.scale(ws, ws); c.translate(-WINDE.x, -WINDE.y); winde(c, WINDE.x, WINDE.y, g.netz, g.phase === 'fang' && g.schritt !== 'hin' ? zeit * 3 : 0, g.phase === 'bereit' ? Math.sin(zeit * 3) * 0.05 + Math.sin(windeWackel * 30) * windeWackel * 0.3 : 0); c.restore(); } });
  liste.push({ y: TISCH.y + 12, d: () => { tisch(c, TISCH.x, TISCH.y); if (n && n.liegt) { zeichneNetz(c, n); for (const f of netzFische) if (!f.versteckt) fischForm(c, f.x, f.y, f.ang, 1.05); } } });
  liste.push({ y: TRESEN.y + 46, d: () => { tresen(c, TRESEN.x, TRESEN.y); kasse(c, KASSE.x, KASSE.y, gezeigt, kasseHupf); } });
  const zuKorb = fluege.filter((f) => f.zuKorb).length;
  if (!coverModus) liste.push({ y: pl.y, d: () => pinguin(c, pl.x, pl.y, 76, { ...pl, muetze: PETROL, bommel: GELB, stapel: Math.max(0, g.stapel - zuKorb), wackel: pl.gehen != null ? 1 : 0.35, bild: pl.kurbeln ? 'pinguin-kurbel' : pl.gehen != null ? 'pinguin-lauf' : 'pinguin' }) });
  if (!coverModus) gaeste.forEach((q, i) => {
    const winkt = !q.geht && q.platz === 0 && g.phase === 'voll';
    liste.push({ y: q.y, d: () => {
      pinguin(c, q.x, q.y, 66, { muetze: q.muetze, schal: q.schal, bommel: q.bommel, blick: q.geht ? 1 : -1, gehen: q.laeuft ? q.gang : null, winkt, bild: winkt ? 'gast-winkt' : 'gast', nativLinks: true });
      if (q.haelt) portion(c, q.x + (q.geht ? 12 : -12), q.y - 30, 1);
      if (winkt) blase(c, q.x - 6, q.y - 96);
    } });
  });
  liste.sort((a, b) => a.y - b.y).forEach((o) => o.d());

  // Flüge
  for (const f of fluege) {
    if (f.t < 0) continue;
    const t = klemm(f.t / f.d);
    let x1 = f.x1, y1 = f.y1;
    if (f.zuKorb) { const o = korbOben(pl, Math.max(0, g.stapel - 1)); x1 = o.x; y1 = o.y; }
    if (f.ziel) { x1 = f.ziel.x - 12; y1 = f.ziel.y - 30; }
    const x = lerp(f.x0, x1, t), y = lerp(f.y0, y1, t) - Math.sin(t * Math.PI) * f.h;
    if (f.art === 'portion') portion(c, x, y, 1.05); else muenze(c, x, y, 7);
  }
  // Funken
  for (const p of funken) {
    const t = p.t / p.d; c.globalAlpha = 1 - t;
    if (p.stern) { c.fillStyle = p.farbe; c.save(); c.translate(p.x, p.y); c.rotate(p.t * 6); c.fillRect(-3, -1, 6, 2); c.fillRect(-1, -3, 2, 6); c.restore(); }
    else ell(c, p.x, p.y, 2.2, 2.2, p.farbe);
  }
  c.globalAlpha = 1;

  // Hinweis-Pfeil, wenn das Kind kurz nichts tut
  const ruhe = (performance.now() - letzteEingabe) / 1000;
  const schwelle = ersteRunde ? 1.0 : 3.5;
  if (!coverModus && (hinweisJetzt || ruhe > schwelle)) {
    let ziel = null;
    if (g.phase === 'bereit') ziel = E.kannKaufen(g) && ruhe > 6 && !ersteRunde ? PAD[E.ausbau(g)] : { x: WINDE.x, y: WINDE.y - 70 };
    else if (g.phase === 'voll') { const v = gaeste.find((q) => q.platz === 0 && !q.geht); ziel = v ? { x: v.x, y: v.y - 108 } : null; }
    if (ziel) zeigePfeil(ziel.x, ziel.y);
  }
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
  const h = Math.abs(Math.sin(zeit * 4)) * 10;
  c.save(); c.translate(x, y - h);
  c.fillStyle = GELB; c.strokeStyle = '#11121A'; c.lineWidth = 3; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 18); c.lineTo(-16, 0); c.lineTo(-7, 0); c.lineTo(-7, -18); c.lineTo(7, -18); c.lineTo(7, 0); c.lineTo(16, 0); c.closePath(); c.stroke(); c.fill();
  c.restore();
  const r = (zeit * 1.3) % 1;
  c.strokeStyle = 'rgba(255,210,28,' + (1 - r) + ')'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(x, y + 52, 14 + r * 26, (14 + r * 26) * 0.45, 0, 0, Math.PI * 2); c.stroke();
}

// =============================================================================================================
// Schleife
// =============================================================================================================
let vorher = performance.now();
function schleife(jetzt) {
  const dtEcht = Math.min(0.1, (jetzt - vorher) / 1000); vorher = jetzt;
  const dt = dtEcht * SCHNELL;
  zeit += dtEcht;
  E.tick(g, dt);
  ereignisse();
  if (g.faenge > 0 && g.verkauft > 0) ersteRunde = false;
  if (g.phase !== 'bereit' && g.phase !== 'voll') hinweisJetzt = false;
  fischeBewegen(dtEcht);
  gaesteBewegen(dt);
  for (const f of fluege) f.t += dt;
  for (let i = fluege.length - 1; i >= 0; i--) if (fluege[i].t >= fluege[i].d) { const f = fluege.splice(i, 1)[0]; f.fertig && f.fertig(); }
  for (const p of funken) { p.t += dtEcht; p.x += p.vx * dtEcht; p.y += p.vy * dtEcht; p.vy += 260 * dtEcht; }
  for (let i = funken.length - 1; i >= 0; i--) if (funken[i].t >= funken[i].d) funken.splice(i, 1);
  if (kaufAnim) { kaufAnim.t += dt; if (kaufAnim.t > 1.2) kaufAnim = null; }
  if (windeBau < 1) windeBau = Math.min(1, windeBau + dt * 1.6);
  if (bandBau < 1) bandBau = Math.min(1, bandBau + dt * 1.2);
  padWackel = Math.max(0, padWackel - dtEcht); windeWackel = Math.max(0, windeWackel - dtEcht);
  kasseHupf = Math.max(0, kasseHupf - dtEcht * 5);
  if (gezeigt > g.muenzen) gezeigt = g.muenzen;
  hudZeigen(false);
  zeichne();
  requestAnimationFrame(schleife);
}

// ---- Titelbild für Kachel und Teilen-Vorschau (nur über ?cover=…, von tools/fischhafen-cover.mjs genutzt) -----
async function coverZeichnen(art) {
  document.body.classList.add('cover');
  await Promise.all(['700 120px Fredoka', '600 40px Fredoka'].map((f) => document.fonts.load(f))).catch(() => {});
  const quer = art === 'social', bw = quer ? 1200 : 720, bh = quer ? 630 : 720;
  can.style.width = bw + 'px'; can.style.height = bh + 'px';
  can.width = bw; can.height = bh; dpr = 1;
  const vorlage = window.__fischhafenVorlage;      // fertiges ChatGPT-Motiv (vom Werkzeug übergeben)
  if (vorlage) {
    const i = new Image(); i.src = vorlage; await i.decode();
    if (quer) {
      // Motiv rechtsbündig in voller Höhe, links ruhige Wasserfläche für den Titel
      const w = bh * i.naturalWidth / i.naturalHeight, x0 = bw - w;
      c.fillStyle = '#07788f'; c.fillRect(0, 0, bw, bh);
      c.drawImage(i, x0, 0, w, bh);
      const v = c.createLinearGradient(0, 0, x0 + 360, 0); v.addColorStop(0, 'rgba(5,52,68,1)'); v.addColorStop(0.62, 'rgba(5,52,68,.85)'); v.addColorStop(1, 'rgba(5,52,68,0)');
      c.fillStyle = v; c.fillRect(0, 0, x0 + 360, bh);
      titel(54, 300, 92, 36, 28);
      document.body.classList.add('cover-fertig');
      return;
    }
    const sc = Math.max(bw / i.naturalWidth, bh / i.naturalHeight); c.drawImage(i, (bw - i.naturalWidth * sc) / 2, (bh - i.naturalHeight * sc) / 2, i.naturalWidth * sc, i.naturalHeight * sc);
  } else {
    // Gezeichnetes Motiv: Ausschnitt aus der Spielszene, mitten im Fang mit vollem Netz und wartendem Gast
    for (let i = 0; i < 240; i++) fischeBewegen(1 / 30);
    coverModus = true;
    g.fangGross = true; g.phase = 'fang'; g.schritt = 'zu'; g.t = E.ZEIT.zu * 0.75; fischeFangen(); zeit = 1.3;
    const sc = quer ? 2.0 : 2.15, zx = quer ? 160 : 160, zy = quer ? 330 : 322;
    s = sc; ox = bw * (quer ? 0.7 : 0.5) - zx * sc; oy = bh * (quer ? 0.5 : 0.5) - zy * sc; hgNeu = true;
    zeichne();
    // Hafenpinguin mit Stapel an der Winde, daneben ein winkender Gast mit Sprechblase
    c.setTransform(s, 0, 0, s, ox, oy);
    pinguin(c, 132, 452, 76, { blick: -1, kurbeln: true, muetze: PETROL, bommel: GELB, korb: true, stapel: 4, wackel: 0.6 });
    pinguin(c, 236, 470, 64, { blick: -1, winkt: true, muetze: GELB, schal: '#e8432e', bommel: '#ffe680' });
    blase(c, 228, 376);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  if (quer) {
    const v = c.createLinearGradient(0, 0, bw * 0.62, 0); v.addColorStop(0, 'rgba(6,46,62,.92)'); v.addColorStop(0.7, 'rgba(6,46,62,.55)'); v.addColorStop(1, 'rgba(6,46,62,0)');
    c.fillStyle = v; c.fillRect(0, 0, bw, bh);
    titel(62, 312, 118, 40, 30);
  }
  document.body.classList.add('cover-fertig');
}

function titel(x, y, gross, mittel, klein) {
  c.textBaseline = 'alphabetic'; c.font = '700 ' + gross + 'px Fredoka, sans-serif';
  c.lineWidth = gross * 0.12; c.strokeStyle = '#8a5a00'; c.lineJoin = 'round';
  c.strokeText('Fischhafen', x, y + gross * 0.05); c.fillStyle = GELB; c.fillText('Fischhafen', x, y);
  c.font = '600 ' + mittel + 'px Fredoka, sans-serif'; c.fillStyle = '#ffffff'; c.fillText('Fangen · Stapeln · Verkaufen', x + 4, y + mittel * 1.65);
  c.font = '600 ' + klein + 'px Fredoka, sans-serif'; c.fillStyle = '#FF9200'; c.fillText('PlaySaal · für Kinder ab 4', x + 4, y + mittel * 1.65 + klein * 1.7);
}

// ---- Start ----------------------------------------------------------------------------------------------
stummZeigen();
hudZeigen(false);
if (COVER) { coverZeichnen(COVER); }
else {
  groesse();
  window.addEventListener('resize', groesse);
  window.addEventListener('pagehide', speichern);
  document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); vorher = performance.now(); musikPruefen(); });
  status(g.phase === 'voll' ? 'Ein Gast winkt. Tippe auf den Gast.' : 'Tippe auf die Netzwinde.');
  document.body.classList.add('ready');
  requestAnimationFrame((t) => { vorher = t; schleife(t); });
}

// Für Tests: Zustand lesen und Punkte auf dem Bildschirm finden
window.__fischhafen = {
  get g() { return g; }, get gezeigt() { return gezeigt; }, get aufnahmen() { return Object.keys(puffer).length; }, get gaeste() { return gaeste.length; },
  punkt(name) {
    const p = name === 'winde' ? { x: WINDE.x, y: WINDE.y - 20 } : name === 'gast' ? { x: PLATZ[0].x, y: PLATZ[0].y - 30 } : name === 'tresen' ? TRESEN : name === 'netzfeld' ? PAD.netz : name === 'bandfeld' ? PAD.band : name === 'leer' ? { x: 60, y: 600 } : null;
    const r = can.getBoundingClientRect(), b = zuBild(p.x, p.y); return { x: r.left + b.x, y: r.top + b.y };
  }
};
