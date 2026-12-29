// Guten Rutsch! – einfache Zeichnungen, solange ein Bild von ChatGPT fehlt. Wird nur dann geladen.
const TAU = Math.PI * 2;
let g = null;
const ell = (x, y, rx, ry, f, dreh = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, dreh, 0, TAU); g.fill(); };
const eck = (x, y, w, h, f, r = 0) => { g.fillStyle = f; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
const vieleck = (p, f) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const strich = (p, f, b, rund = true) => { g.strokeStyle = f; g.lineWidth = b; g.lineCap = g.lineJoin = rund ? 'round' : 'butt'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const lauf = (x0, y0, x1, y1, ...f) => { const v = g.createLinearGradient(x0, y0, x1, y1); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
const kugel = (x, y, r, a, b) => { const v = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); v.addColorStop(0, a); v.addColorStop(1, b); return v; };
const ringel = (n, x0, y0, x1, y1, b) => { for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n; strich([[x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]], i % 2 ? '#ffffff' : '#e02b2b', b, false); } };
const zufall = (a) => () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };

// ---------------------------------------------------------------- Pinguine (384 x 384, Sitzpunkt unten in der Mitte)
const RUECKEN = '#2b3550', HELL = '#4a5878';
function muetze(y, art = 'pitter') {
  if (art === 'pitter') { g.save(); g.beginPath(); g.ellipse(192, y, 74, 62, 0, Math.PI, 0); g.lineTo(266, y + 22); g.lineTo(118, y + 22); g.closePath(); g.clip(); for (let i = 0; i < 6; i++) eck(110, y - 66 + i * 17, 170, 17, i % 2 ? '#fff' : '#e02b2b'); g.restore(); eck(110, y + 6, 164, 24, '#fff', 12); ell(192, y - 70, 32, 30, kugel(192, y - 70, 32, '#fff', '#ccd9ee')); }
  if (art === 'clown') { for (const [dx, dy, r] of [[-62, 20, 40], [62, 20, 40], [-46, -22, 42], [46, -22, 42], [0, -34, 44], [-70, 56, 30], [70, 56, 30], [0, 10, 60]]) ell(192 + dx, y + dy, r, r, kugel(192 + dx, y + dy, r, '#ffb14a', '#f07a12')); eck(160, y - 100, 64, 44, '#2f9e44', 8); eck(140, y - 62, 104, 12, '#23793a', 6); }
  if (art === 'gardist') { vieleck([[82, y + 6], [130, y - 50], [192, y - 66], [254, y - 50], [302, y + 6], [192, y + 26]], '#20222b'); strich([[84, y + 6], [130, y - 48], [192, y - 64], [254, y - 48], [300, y + 6]], '#f4f4f4', 6); ell(262, y - 66, 14, 40, '#fff', 0.5); }
  if (art === 'biene') { for (const v of [-1, 1]) { strich([[192 + v * 26, y - 44], [192 + v * 50, y - 100]], '#20222b', 7); ell(192 + v * 52, y - 104, 14, 14, '#ffd21c'); } }
  if (art === 'cowboy') { ell(192, y + 8, 122, 26, '#7a4a21'); eck(136, y - 62, 112, 66, '#8f5a2b', 26); eck(136, y - 14, 112, 14, '#5b3516'); }
}
function pinguin({ art = 'pitter', arme = 0, blick = false } = {}) {
  const anzug = { gardist: ['#2f9e44', '#1f7a33'], biene: ['#ffd21c', '#f0b400'] }[art] || [HELL, RUECKEN];
  for (const v of [-1, 1]) ell(192 + v * 52, 352, 36, 15, '#ff9200');
  for (const v of [-1, 1]) { const w = arme ? -v * 1.25 : v * 0.42; g.save(); g.translate(192 + v * 84, 226); g.rotate(-w); ell(0, arme ? -0 : 44, 24, 74, RUECKEN); g.restore(); if (arme) ell(192 + v * 132, 204, 74, 25, RUECKEN, -v * 0.35); }
  ell(192, 256, 100, 104, kugel(192, 256, 104, anzug[0], anzug[1]));
  if (art === 'biene') { g.save(); g.beginPath(); g.ellipse(192, 256, 100, 104, 0, 0, TAU); g.clip(); for (let i = 0; i < 4; i++) eck(80, 196 + i * 46, 230, 20, '#20222b'); g.restore(); for (const v of [-1, 1]) ell(192 + v * 46, 214, 46, 26, 'rgba(255,255,255,.85)', v * 0.6); }
  if (art === 'gardist') { strich([[130, 190], [252, 320]], '#fff', 14); strich([[254, 190], [132, 320]], '#fff', 14); }
  ell(192, 142, 72, 68, kugel(192, 142, 72, HELL, RUECKEN));
  if (blick) { ell(212, 150, 48, 44, '#fff'); for (const v of [-18, 20]) { ell(214 + v, 140, 15, 18, '#fff'); ell(218 + v, 142, 8, 10, '#1a1d28'); } vieleck([[208, 158], [246, 166], [208, 176]], '#ff9200'); }
  if (art === 'clown') for (let i = 0; i < 9; i++) ell(112 + i * 20, 200 + Math.sin(i / 8 * Math.PI) * 12, 17, 15, '#ffd21c');
  if (art === 'cowboy') vieleck([[126, 184], [258, 184], [192, 240]], '#2f6fe0');
  if (art === 'pitter') { ringel(9, 122, 196, 262, 196, 26); ringel(6, 244, 204, 318, arme ? 84 : 142, 22); ringel(6, 236, 206, 284, arme ? 70 : 118, 20); }
  muetze(116, art);
}
const HALTUNG = {
  sitz: () => pinguin({}), blick: () => pinguin({ blick: true }), flug: () => pinguin({ arme: 1 }),
  kurve: () => { g.translate(192, 350); g.rotate(-0.38); g.translate(-192, -350); pinguin({}); },
  bauch: () => { for (const v of [-1, 1]) ell(192 + v * 44, 300, 40, 26, '#ff9200'); ell(192, 262, 128, 62, kugel(192, 240, 128, HELL, RUECKEN)); for (const v of [-1, 1]) ell(192 + v * 112, 268, 60, 17, RUECKEN, v * 0.3); ell(192, 196, 58, 46, RUECKEN); g.save(); g.translate(40, 62); g.scale(0.8, 0.8); muetze(150); g.restore(); },
  purzel: () => { g.translate(192, 200); g.rotate(Math.PI * 0.92); g.translate(-192, -212); pinguin({ arme: 1 }); }
};
function vorn(art) {                                          // 512 x 512
  if (art === 'blitz') { eck(96, 392, 320, 34, '#b8793a', 14); eck(150, 366, 212, 32, '#d23b32', 12); for (const v of [-1, 1]) strich([[256 + v * 150, 330], [256 + v * 176, 420], [256 + v * 140, 462]], '#8a5426', 20); }
  if (art === 'weg') ell(256, 446, 220, 62, '#fff');
  const hoch = art === 'blitz' || art === 'jubel';
  for (const v of [-1, 1]) { const w = hoch || (art === 'winkt' && v > 0) ? -v * 0.5 : v * 0.5; ell(256 + v * 138, hoch || (art === 'winkt' && v > 0) ? 196 : 306, 34, 88, RUECKEN, -w); ell(256 + v * 66, 430, 48, 22, '#ff9200'); }
  ell(256, 296, 138, 140, kugel(256, 296, 140, HELL, RUECKEN)); ell(256, 318, 104, 112, '#fff'); ell(256, 178, 96, 88, RUECKEN); ell(256, 196, 78, 62, '#fff');
  for (const v of [-1, 1]) { ell(256 + v * 34, 176, 20, 25, '#fff'); ell(256 + v * 32, 180, 11, 14, '#1a1d28'); ell(256 + v * 58, 214, 15, 9, '#ffb3b8'); }
  if (hoch) { vieleck([[222, 202], [290, 202], [256, 222]], '#ff9200'); ell(256, 226, 26, 18, '#c23b2a'); } else vieleck([[228, 204], [284, 204], [256, 232]], '#ff9200');
  ringel(11, 160, 262, 352, 262, 34); ringel(5, 324, 270, hoch ? 430 : 350, hoch ? 210 : 370, 30);
  g.save(); g.translate(256 - 192 * 1.25, 148 - 116 * 1.25); g.scale(1.25, 1.25); muetze(116); g.restore(); if (art === 'weg') for (const [x, y] of [[214, 70], [256, 54], [300, 72]]) ell(x, y, 34, 20, '#fff');
}

// ---------------------------------------------------------------- Rutschgeräte (512 x 300)
const GERAET = {
  holz: () => { for (const v of [-1, 1]) strich([[256 + v * 190, 90], [256 + v * 208, 230], [256 + v * 170, 262]], '#8a5426', 26); for (let i = 0; i < 5; i++) eck(82, 108 + i * 30, 348, 22, lauf(82, 0, 430, 0, '#d39a55', '#b8793a'), 8); eck(130, 96, 252, 96, '#d23b32', 26); },
  blech: () => { eck(36, 80, 440, 180, '#6f7885', 30); eck(58, 98, 396, 144, lauf(0, 98, 0, 242, '#a9b3c2', '#7f8a9a'), 20); for (const [x, y] of [[110, 130], [380, 210], [330, 120], [150, 214]]) ell(x, y, 15, 9, '#c98a45'); },
  reifen: () => { ell(256, 180, 226, 104, '#23262e'); ell(256, 166, 222, 98, kugel(256, 150, 222, '#4b5160', '#23262e')); ell(256, 164, 96, 38, '#0f1116'); eck(92, 146, 54, 34, '#ff6bb3', 8); eck(372, 170, 50, 32, '#4cc3ff', 8); },
  reibekuchen: () => { ell(256, 190, 232, 88, '#a7631a'); ell(256, 174, 230, 86, kugel(256, 150, 230, '#f3bb52', '#c97f24')); const r = zufall(7); for (let i = 0; i < 46; i++) { const a = r() * TAU, q = Math.sqrt(r()); strich([[256 + Math.cos(a) * q * 200, 172 + Math.sin(a) * q * 70], [256 + Math.cos(a) * q * 200 + 22 * r(), 172 + Math.sin(a) * q * 70 + 8]], r() < 0.5 ? '#8f5312' : '#ffd987', 7); } },
  wanne: () => { eck(56, 70, 400, 180, lauf(56, 0, 456, 0, '#8d99aa', '#dfe7f1', '#8d99aa'), 60); eck(40, 62, 432, 26, '#eef3f9', 13); for (const x of [110, 170, 236, 300, 366, 410]) ell(x, 58, 34, 24, '#fff'); },
  sofa: () => { eck(50, 30, 412, 220, kugel(200, 60, 420, '#e8545a', '#a81f2c'), 44); for (const v of [-1, 1]) eck(v < 0 ? 24 : 432, 96, 56, 156, '#b72735', 26); strich([[80, 200], [432, 200]], '#8a1622', 5); for (const v of [-1, 1]) eck(256 + v * 170 - 12, 246, 24, 30, '#5b3516', 5); }
};

// ---------------------------------------------------------------- Kamelle und Extras (192 x 192)
function bonbon(a, b) { for (const v of [-1, 1]) vieleck([[96 + v * 44, 96], [96 + v * 88, 62], [96 + v * 80, 96], [96 + v * 88, 130]], b); ell(96, 96, 52, 46, kugel(96, 96, 52, a, b)); strich([[70, 70], [88, 124]], 'rgba(255,255,255,.75)', 9); strich([[100, 66], [116, 122]], 'rgba(255,255,255,.45)', 9); }
const SACHE = {
  kam0: () => bonbon('#ff7a72', '#e02b2b'), kam1: () => bonbon('#6fb6ff', '#1b6ff0'), kam2: () => bonbon('#e6f36a', '#9ac71c'),
  gold: () => { bonbon('#fff2a8', '#f5b800'); for (const [x, y] of [[40, 34], [156, 40], [150, 158]]) { strich([[x - 12, y], [x + 12, y]], '#fff', 5); strich([[x, y - 12], [x, y + 12]], '#fff', 5); } },
  strauss: () => { vieleck([[62, 100], [130, 100], [104, 184], [88, 184]], '#fff'); for (const [x, y, f] of [[66, 72, '#ff6bb3'], [96, 50, '#ffd21c'], [128, 74, '#ff4a13'], [84, 96, '#a05be0'], [112, 98, '#fff']]) { for (let i = 0; i < 6; i++) ell(x + Math.cos(i) * 13, y + Math.sin(i) * 13, 11, 11, f); ell(x, y, 9, 9, '#ffb000'); } },
  schirm: () => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#e02b2b'; g.beginPath(); g.moveTo(96, 176); g.lineTo(12 + i * 28, 78); g.lineTo(40 + i * 28, 78); g.fill(); } strich([[96, 170], [96, 30], [112, 20], [122, 34]], '#5b3516', 8); ell(96, 78, 84, 15, '#b91f1f'); },
  seife: () => { eck(34, 78, 124, 74, kugel(80, 90, 120, '#ffc3e0', '#ff7fb8'), 30); for (const [x, y, r] of [[40, 66, 20], [76, 48, 26], [122, 58, 20], [150, 86, 14], [100, 26, 12]]) { ell(x, y, r, r, 'rgba(255,255,255,.9)'); ell(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, '#fff'); } },
  ring: () => { g.lineWidth = 40; g.strokeStyle = '#ff6bb3'; g.beginPath(); g.ellipse(96, 100, 64, 52, 0, 0, TAU); g.stroke(); for (let i = 0; i < 7; i++) ell(96 + Math.cos(i * 0.9) * 64, 100 + Math.sin(i * 0.9) * 52, 9, 9, '#fff'); },
  schwein: () => { ell(96, 108, 72, 56, kugel(96, 108, 72, '#ffd0d8', '#ff9db0')); for (const v of [-1, 1]) { vieleck([[96 + v * 58, 74], [96 + v * 40, 40], [96 + v * 24, 66]], '#ff8aa2'); ell(96 + v * 30, 92, 7, 9, '#23262e'); } ell(96, 118, 28, 20, '#ff8aa2'); for (const v of [-1, 1]) ell(96 + v * 10, 118, 5, 8, '#b34a62'); strich([[120, 134], [150, 150]], '#2f9e44', 5); for (const [x, y] of [[150, 140], [164, 150], [152, 162], [140, 152]]) ell(x, y, 10, 10, '#37b24d'); }
};

// ---------------------------------------------------------------- Hindernisse (384 x 384, Unterkante = Boden)
const haube = (x, y, w, h) => { eck(x, y, w, h, '#fff', h / 2); eck(x + 4, y + h * 0.62, w - 8, h * 0.3, '#d8e6fa', h * 0.15); };
function auto(farbe, dunkel, art) {
  const hoch = art === 'laster' ? 60 : 130; eck(60, hoch, 264, 300 - hoch, lauf(0, hoch, 0, 320, farbe, dunkel), art === 'laster' ? 26 : 60); eck(36, 210, 312, 130, lauf(0, 210, 0, 340, farbe, dunkel), 40); eck(92, hoch + 32, 200, 66, lauf(0, hoch, 0, hoch + 110, '#9cc4e8', '#4a6c94'), 18);
  for (const v of [-1, 1]) { eck(192 + v * 124 - 26, 238, 52, 34, '#ff3b30', 12); eck(192 + v * 104 - 30, 326, 60, 50, '#20222b', 14); } eck(144, 284, 96, 28, '#f7f4ec', 6); haube(52, hoch - 34, 280, 56); haube(28, 186, 90, 40); haube(266, 186, 90, 40); if (art === 'taxi') eck(150, hoch - 52, 84, 30, '#ffd21c', 8);
}
const HINDERNIS = {
  mann: () => { ell(192, 300, 110, 90, kugel(192, 290, 110, '#fff', '#bcd2ef')); ell(192, 180, 78, 70, kugel(192, 180, 78, '#fff', '#c4d8f2')); ringel(9, 122, 232, 262, 232, 26); for (const v of [-1, 1]) { ell(192 + v * 26, 168, 9, 11, '#23262e'); strich([[192 + v * 96, 270], [192 + v * 168, 214]], '#6b431f', 10); vieleck([[192, 130], [192 + v * 74, 122], [192 + v * 92, 40]], v < 0 ? '#e02b2b' : '#ffd21c'); ell(192 + v * 92, 40, 14, 14, '#ff9200'); } vieleck([[188, 182], [240, 194], [188, 200]], '#ff9200'); },
  tonnen: () => { ['#6b7280', '#2563eb', '#f5c400'].forEach((f, i) => { const x = 14 + i * 122; eck(x + 6, 130, 100, 246, lauf(x, 0, x + 110, 0, f, f), 14); eck(x, 112, 112, 30, f, 10); eck(x + 14, 160, 84, 8, 'rgba(0,0,0,.18)', 4); haube(x - 4, 74, 120, 50); }); },
  roller: () => { for (const [y, f, d] of [[330, '#22c55e', 1], [290, '#ff6b35', -1]]) { strich([[70, y], [310, y - 26 * d]], f, 24); ell(66, y + 8, 28, 28, '#20222b'); ell(318, y - 18 * d, 28, 28, '#20222b'); strich([[300, y - 24 * d], [230, y - 120]], '#9aa3af', 13); strich([[196, y - 110], [262, y - 132]], '#20222b', 14); } haube(110, 262, 150, 28); },
  baum: () => { eck(16, 270, 60, 32, '#7a4a21', 8); for (let i = 0; i < 5; i++) vieleck([[60 + i * 58, 286], [128 + i * 58, 180 + i * 18], [150 + i * 50, 286], [128 + i * 58, 384 - i * 16]], i % 2 ? '#2b7a3f' : '#23693a'); ell(170, 262, 15, 15, '#e02b2b'); ell(262, 316, 15, 15, '#e02b2b'); haube(96, 186, 120, 28); haube(210, 224, 110, 24); },
  bake: () => { for (const x of [60, 300]) eck(x, 150, 22, 230, '#8b94a3', 6); g.save(); g.beginPath(); g.roundRect(10, 176, 364, 96, 12); g.clip(); eck(10, 176, 364, 96, '#fff'); for (let i = -1; i < 6; i++) vieleck([[10 + i * 74, 272], [47 + i * 74, 272], [100 + i * 74, 176], [63 + i * 74, 176]], '#e02b2b'); g.restore(); for (const x of [71, 311]) { ell(x, 136, 24, 24, kugel(x, 136, 24, '#fff3b0', '#ffb000')); } haube(4, 156, 376, 30); },
  saeule: () => { eck(110, 70, 164, 312, lauf(110, 0, 274, 0, '#e8dfcf', '#fff8ea', '#c9bda6')); [['#ff6bb3', 124, 100, 66, 90], ['#4cc3ff', 196, 112, 66, 76], ['#ffd21c', 128, 204, 58, 84], ['#37b24d', 196, 200, 64, 96], ['#ff7a30', 134, 300, 116, 60]].forEach(([f, x, y, w, h]) => { eck(x, y, w, h, f); ell(x + w / 2, y + h / 2, w * 0.28, h * 0.28, 'rgba(255,255,255,.65)'); }); eck(94, 52, 196, 26, '#5d7a4a', 8); haube(90, 14, 204, 50); },
  'auto-rot': () => auto('#f0564e', '#a81f2c'), 'auto-tuerkis': () => auto('#4fd0cc', '#1b8f92', 'laster'), 'auto-taxi': () => auto('#fbf3dc', '#cdbf97', 'taxi')
};

// ---------------------------------------------------------------- Straßenrand
const STRASSE = {
  laterne: [192, 640, () => { eck(84, 170, 24, 470, lauf(84, 0, 108, 0, '#3c4454', '#20252f')); eck(62, 600, 68, 40, '#2a303c', 8); vieleck([[48, 60], [144, 60], [126, 176], [66, 176]], kugel(96, 116, 80, '#fff6cf', '#ffc857')); vieleck([[36, 64], [156, 64], [96, 14]], '#2a303c'); haube(34, 26, 124, 34); for (let i = 0; i < 9; i++) ell(96 + Math.sin(i * 1.1) * 20, 214 + i * 34, 24, 18, i % 2 ? '#2b7a3f' : '#23693a'); }],
  blitzer: [192, 512, () => { eck(76, 220, 40, 292, '#8b94a3', 6); eck(24, 60, 144, 176, lauf(24, 0, 168, 0, '#b6bdc9', '#7f8794'), 18); for (const y of [108, 184]) { ell(96, y, 36, 32, '#2a303c'); ell(96, y, 25, 22, kugel(96, y, 26, '#c9e8ff', '#2f5f9e')); } haube(14, 26, 164, 48); }],
  bude: [512, 448, () => { eck(56, 170, 400, 278, lauf(0, 170, 0, 448, '#a9682f', '#7a4a21')); for (let i = 0; i < 8; i++) eck(56 + i * 50, 170, 4, 278, 'rgba(0,0,0,.18)'); eck(94, 214, 324, 130, lauf(0, 214, 0, 344, '#ffe9a8', '#ffb84d'), 10); eck(76, 340, 360, 22, '#5b3516', 6); vieleck([[20, 176], [492, 176], [420, 60], [92, 60]], '#8a2a24'); haube(10, 40, 492, 70); for (let i = 0; i < 12; i++) ell(44 + i * 38.6, 186 + Math.sin(i * 1.4) * 8, 10, 12, ['#e02b2b', '#ffd21c', '#37b24d', '#4cc3ff'][i % 4]); }],
  tanne: [320, 560, () => { eck(140, 500, 40, 60, '#6b431f'); for (let i = 0; i < 5; i++) { const y = 40 + i * 92, b = 56 + i * 24; vieleck([[160, y], [160 + b, y + 150], [160 - b, y + 150]], i % 2 ? '#256b46' : '#1f5c3c'); vieleck([[160, y], [160 + b * 0.62, y + 92], [160 + b * 0.2, y + 74], [160 - b * 0.25, y + 96], [160 - b * 0.62, y + 88]], '#fff'); } }],
  gondel: [320, 400, () => { strich([[160, 0], [160, 130]], '#5a6373', 16); eck(30, 120, 260, 250, lauf(30, 0, 290, 0, '#ff6a5e', '#c22030'), 50); eck(58, 160, 204, 110, lauf(0, 160, 0, 270, '#cfeaff', '#6fa6d6'), 24); haube(34, 98, 252, 44); }],
  heinzel: [448, 320, () => { [['#e02b2b', 90, 0], ['#2f9e44', 224, -18], ['#1b6ff0', 358, 4]].forEach(([f, x, d]) => { for (const v of [-1, 1]) { strich([[x + v * 34, 220 + d], [x + v * 62, 130 + d]], f, 24); ell(x + v * 64, 120 + d, 14, 14, '#f7c9a4'); ell(x + v * 72, 98 + d, 15, 11, v < 0 ? '#ffd21c' : '#ff6bb3'); } eck(x - 44, 196 + d, 88, 124 - d, f, 30); ell(x, 164 + d, 38, 36, '#f7c9a4'); vieleck([[x - 34, 178 + d], [x + 34, 178 + d], [x, 246 + d]], '#fff'); vieleck([[x - 44, 146 + d], [x + 44, 146 + d], [x + 14, 40 + d]], f); ell(x + 14, 40 + d, 13, 13, '#fff'); for (const v of [-1, 1]) ell(x + v * 13, 160 + d, 5, 6, '#23262e'); }); }]
};
function bahn(w, seite) {
  const h = 360; eck(0, 40, w, h - 40, '#f7f7f4'); eck(0, 232, w, 128, lauf(0, 232, 0, 360, '#e0302a', '#a81f2c')); eck(0, 40, w, 26, '#c9cfd8');
  if (seite) { for (let i = 0; i < 6; i++) { const x = 28 + i * (w - 40) / 6; eck(x, 84, (w - 40) / 6 - 20, 124, lauf(0, 84, 0, 208, '#ffe9a8', '#ffb84d'), 14); } for (const x of [w * 0.32, w * 0.66]) { eck(x, 76, 70, 270, 'rgba(60,66,80,.28)', 8); eck(x + 33, 76, 4, 270, 'rgba(40,44,54,.6)'); } } else { eck(34, 92, w - 68, 136, lauf(0, 92, 0, 228, '#9cc4e8', '#33516f'), 18); eck(w * 0.25, 60, w * 0.5, 28, '#20222b', 6); for (const v of [0.14, 0.86]) ell(w * v, 290, 24, 20, '#ff5148'); }
  haube(-10, 0, w + 20, 62);
}
function pflug() {                                            // 640 x 560
  eck(120, 90, 400, 330, lauf(0, 90, 0, 420, '#ff9a2e', '#e46a00'), 34); eck(156, 126, 328, 130, lauf(0, 126, 0, 256, '#bfe0f7', '#4a6c94'), 18); eck(140, 262, 360, 60, '#3a2a1a', 12);
  for (const v of [-1, 1]) { ell(320 + v * 142, 330, 34, 30, kugel(320 + v * 142, 330, 34, '#fff', '#ffe08a')); ell(320 + v * 118, 72, 40, 30, kugel(320 + v * 118, 72, 40, '#fff3c0', '#ff9200')); eck(320 + v * 118 - 44, 86, 88, 16, '#3a2a1a', 6); strich([[320 + v * 40, 150], [320 + v * 140, 118]], '#b34a00', 16); }
  g.save(); g.beginPath(); g.moveTo(14, 372); g.quadraticCurveTo(320, 330, 626, 372); g.lineTo(640, 540); g.quadraticCurveTo(320, 560, 0, 540); g.closePath(); g.clip(); eck(0, 330, 640, 230, '#fff'); for (let i = -2; i < 10; i++) vieleck([[i * 80, 560], [i * 80 + 40, 560], [i * 80 + 130, 330], [i * 80 + 90, 330]], '#e02b2b'); eck(0, 524, 640, 36, '#5a6373'); g.restore();
}

// ---------------------------------------------------------------- Häuser von vorn
function haus({ w = 360, h = 920, farbe, achsen = 3, etagen = 4, giebel = 'flach', laden = '#8a2a24', erker = false, seed = 1, wand = false }) {
  const r = zufall(seed * 7919), dach = giebel === 'flach' ? 70 : giebel === 'spitz' ? w * 0.78 : w * 0.62, eg = 210, ob = h - eg - dach;
  if (giebel === 'spitz') vieleck([[0, dach], [w / 2, 24], [w, dach]], farbe); else if (giebel === 'treppe') for (let i = 0; i < 4; i++) eck(i * w * 0.115, dach - (i + 1) * dach * 0.22, w - i * w * 0.23, dach * 0.24, farbe); else eck(0, 30, w, dach, '#5b6577');
  eck(0, dach - 1, w, h - dach, lauf(0, 0, w, 0, farbe, farbe)); eck(0, dach, w, h - dach, lauf(0, dach, 0, h, 'rgba(255,255,255,.12)', 'rgba(20,20,50,.12)'));
  if (giebel === 'spitz') { strich([[-4, dach], [w / 2, 22], [w + 4, dach]], '#fff', 30); ell(w / 2, dach - 60, 26, 30, '#fff'); ell(w / 2, dach - 60, 20, 24, '#ffd98a'); } else if (giebel === 'treppe') for (let i = 0; i < 4; i++) haube(i * w * 0.115 - 4, dach - (i + 1) * dach * 0.22 - 14, w - i * w * 0.23 + 8, 24); else { haube(-6, 10, w + 12, 54); for (let i = 0; i < achsen; i++) { const x = (i + 0.5) * w / achsen; eck(x - 24, 40, 48, 50, '#3e4757', 8); eck(x - 17, 50, 34, 34, '#ffd98a', 5); } }
  const ew = ob / etagen, aw = w / achsen;
  for (let e = 0; e < etagen; e++) {
    const y = dach + e * ew; eck(0, y + ew - 9, w, 9, 'rgba(255,255,255,.55)'); haube(-4, y + ew - 16, w + 8, 12);
    for (let a = 0; a < achsen; a++) {
      const x = (a + 0.5) * aw, fw = aw * 0.5, fh = ew * 0.62, fy = y + ew * 0.14, an = r() < 0.55;
      if (wand && a > 0 && e > 0) continue; eck(x - fw / 2 - 8, fy - 8, fw + 16, fh + 14, '#f8f5ee', 5); eck(x - fw / 2, fy, fw, fh, an ? lauf(0, fy, 0, fy + fh, '#fff0bd', '#ffbf57') : lauf(0, fy, 0, fy + fh, '#8fb0d2', '#41587a')); eck(x - 3, fy, 6, fh, '#f8f5ee'); eck(x - fw / 2, fy + fh * 0.36, fw, 5, '#f8f5ee'); haube(x - fw / 2 - 12, fy + fh, fw + 24, 14);
    }
  }
  if (erker) { eck(w * 0.33, dach + ew * 0.1, w * 0.34, ew * 2.1, farbe, 6); eck(w * 0.33, dach + ew * 0.1, w * 0.34, ew * 2.1, 'rgba(255,255,255,.22)', 6); for (let e = 0; e < 2; e++) eck(w * 0.38, dach + ew * (0.3 + e), w * 0.24, ew * 0.55, lauf(0, 0, 0, h, '#ffe9a8', '#ffb84d')); haube(w * 0.31, dach + ew * 0.02, w * 0.38, 24); }
  if (wand) { ell(w * 0.6, dach + ew * 2.3, w * 0.24, ew * 0.95, '#22b8cf', 0.2); ell(w * 0.62, dach + ew * 1.55, w * 0.17, ew * 0.42, '#37b24d'); ell(w * 0.68, dach + ew * 1.5, 13, 13, '#fff'); vieleck([[w * 0.76, dach + ew * 1.5], [w * 0.9, dach + ew * 1.72], [w * 0.74, dach + ew * 1.8]], '#ffb000'); ell(w * 0.46, dach + ew * 2.5, w * 0.12, ew * 0.7, '#e8590c', 0.35); strich([[w * 0.55, dach + ew * 3.1], [w * 0.42, dach + ew * 3.8]], '#f03e3e', 24); }
  const y = h - eg; eck(0, y, w, eg, laden); eck(18, y + 46, w * 0.6, eg - 64, lauf(0, y, 0, h, '#fff3c4', '#ffb545'), 8); eck(w * 0.6 + 40, y + 40, w * 0.4 - 60, eg - 40, '#3a2a1a', 8); eck(w * 0.6 + 52, y + 54, w * 0.4 - 84, eg * 0.42, '#ffd98a', 6); for (let i = 0; i < 3; i++) ell(60 + i * w * 0.19, h - 60, 24, 30, ['#e02b2b', '#37b24d', '#1b6ff0'][(i + seed) % 3]);
  for (let i = 0; i < 9; i++) vieleck([[i * w / 9, y + 4], [(i + 1) * w / 9, y + 4], [(i + 1) * w / 9 + 2, y + 44], [i * w / 9 - 2, y + 44]], i % 2 ? '#fff' : laden); for (let i = 0; i < 15; i++) { ell(i * w / 14, y + 2 + Math.sin(i * 1.2) * 5, 15, 12, '#23693a'); ell(i * w / 14, y + 8 + Math.sin(i * 1.2) * 5, 5, 5, ['#ffe27a', '#ff8a7a', '#9fe0ff'][i % 3]); }
}
const HAUS = {
  'haus-e1': { farbe: '#a8d8c4', seed: 3, laden: '#2f6f5e' }, 'haus-e2': { farbe: '#b0513f', seed: 5, achsen: 2, etagen: 3, laden: '#23305a' }, 'haus-e3': { farbe: '#e2ae4c', seed: 9, giebel: 'treppe', erker: true, laden: '#7a2f52' }, 'haus-e4': { farbe: '#e0a3a6', seed: 11, wand: true, laden: '#2a5d86' },
  'haus-a1': { w: 280, farbe: '#a9cdea', seed: 13, achsen: 2, giebel: 'spitz' }, 'haus-a2': { w: 280, farbe: '#f0b9bd', seed: 17, achsen: 2, giebel: 'spitz', laden: '#2f6f5e' }, 'haus-a3': { w: 280, farbe: '#f5cf54', seed: 19, achsen: 2, giebel: 'treppe', laden: '#23305a' }, 'haus-a4': { w: 280, farbe: '#f4f1ea', seed: 23, achsen: 2, giebel: 'spitz', laden: '#a12a24' }, 'haus-a5': { w: 280, farbe: '#b9d98a', seed: 29, achsen: 2, giebel: 'spitz', laden: '#5b3516' }
};

// ---------------------------------------------------------------- Wahrzeichen
const stein = (x, y, w, h, a = '#8f949e', b = '#6c717c') => eck(x, y, w, h, lauf(x, 0, x + w, 0, a, '#b3b8c2', b));
function spitze(x, y, w, h) { vieleck([[x - w / 2, y], [x + w / 2, y], [x, y - h]], '#6a707c'); for (let i = 1; i < 6; i++) for (const v of [-1, 1]) ell(x + v * w / 2 * (1 - i / 6), y - h * i / 6, 5, 5, '#fff'); strich([[x, y - h - 26], [x, y - h]], '#5a606b', 5); strich([[x - 9, y - h - 14], [x + 9, y - h - 14]], '#5a606b', 5); }
const WAHR = {
  dom: [800, 1320, () => {
    for (const x of [30, 520]) { stein(x, 620, 250, 700); stein(x + 30, 420, 190, 220); for (let i = 0; i < 3; i++) { const y = 660 + i * 200; for (const q of [44, 142]) { eck(x + q, y, 64, 150, '#3f444f', 30); eck(x + q + 12, y + 20, 40, 122, i === 1 ? '#ffcf73' : '#59606e', 18); } haube(x - 6, y + 172, 262, 16); } for (const q of [48, 120]) eck(x + q, 450, 50, 160, '#3f444f', 24); for (const q of [10, 125, 240]) spitze(x + q, 620, 40, 120); for (const q of [36, 214]) spitze(x + q, 430, 34, 110); spitze(x + 125, 420, 150, 370); haube(x + 20, 408, 210, 20); }
    stein(270, 760, 260, 560); vieleck([[262, 770], [538, 770], [400, 560]], '#7b818d'); strich([[262, 768], [400, 560], [538, 768]], '#fff', 12); eck(320, 800, 160, 270, '#3f444f', 80); eck(338, 822, 124, 240, lauf(0, 822, 0, 1062, '#ffe9a8', '#ff9f43'), 62); for (let i = 1; i < 4; i++) eck(338 + i * 31 - 3, 830, 6, 232, '#4a505c'); for (const x of [90, 310, 580]) { vieleck([[x, 1320], [x, 1180], [x + 80, 1090], [x + 160, 1180], [x + 160, 1320]], '#4a505c'); eck(x + 26, 1200, 108, 120, lauf(0, 1200, 0, 1320, '#ffd98a', '#c9762a'), 40); }
  }],
  tor: [900, 900, () => {
    g.fillStyle = lauf(0, 0, 900, 0, '#a3a7ae', '#8b8f98'); g.beginPath(); g.rect(170, 250, 560, 650); g.moveTo(675, 900); g.lineTo(675, 560); g.arc(450, 560, 225, 0, Math.PI, true); g.lineTo(225, 900); g.closePath(); g.fill('evenodd'); for (let i = 0; i < 9; i++) if (i % 2 === 0) stein(170 + i * 62, 200, 62, 56); haube(166, 186, 568, 22); for (const x of [285, 420, 555]) { eck(x, 290, 60, 84, '#3f444f', 28); eck(x + 10, 304, 40, 66, '#ffcf73', 18); }
    for (const x of [0, 660]) { eck(x, 180, 240, 720, lauf(x, 0, x + 240, 0, '#7c818c', '#b9bdc5', '#767b86')); for (let i = 0; i < 5; i += 2) stein(x + i * 48, 120, 48, 64); haube(x - 6, 100, 252, 26); for (const y of [260, 430]) { eck(x + 98, y, 44, 90, '#3f444f', 20); } } const r = zufall(5); for (let i = 0; i < 90; i++) { const x = r() < 0.5 ? r() * 200 : 670 + r() * 200; eck(x, 200 + r() * 680, 40, 16, 'rgba(60,64,74,.13)', 3); }
  }],
  martin: [700, 1000, () => { for (const x of [150, 470]) { stein(x, 380, 80, 620, '#c2ab8c', '#957f62'); vieleck([[x - 8, 384], [x + 88, 384], [x + 40, 190]], '#5d6b78'); strich([[x - 6, 384], [x + 40, 192], [x + 86, 384]], '#fff', 9); } stein(220, 430, 260, 570, '#c8b08f', '#a08865'); vieleck([[210, 436], [490, 436], [350, 70]], '#64727f'); strich([[210, 434], [350, 72], [490, 434]], '#fff', 14); stein(40, 720, 620, 280, '#c2ab8c', '#957f62'); haube(30, 700, 640, 34); for (let e = 0; e < 3; e++) for (let i = 0; i < 4; i++) { eck(240 + i * 58, 480 + e * 90, 38, 62, '#4a3c2c', 18); if ((e + i) % 2) eck(246 + i * 58, 488 + e * 90, 26, 50, '#ffcf73', 12); } for (let i = 0; i < 8; i++) eck(70 + i * 72, 790, 44, 110, '#ffcf73', 22); }],
  helios: [420, 1000, () => { vieleck([[90, 1000], [330, 1000], [280, 260], [140, 260]], lauf(90, 0, 330, 0, '#8f3f2f', '#c96a52', '#833527')); for (let i = 0; i < 4; i++) eck(188, 380 + i * 150, 44, 74, '#ffcf73', 20); eck(110, 230, 200, 36, '#e8e2d4', 8); eck(140, 110, 140, 124, kugel(210, 170, 130, '#fffbe0', '#ffc13d'), 12); for (const x of [140, 186, 228, 274]) eck(x, 110, 6, 124, '#3e4757'); vieleck([[120, 114], [300, 114], [210, 30]], '#3e4757'); haube(112, 76, 196, 40); haube(100, 218, 220, 24); }],
  rad: [900, 960, () => { strich([[450, 430], [250, 950]], '#dfe7f1', 26); strich([[450, 430], [650, 950]], '#dfe7f1', 26); g.lineWidth = 16; g.strokeStyle = '#eef3f9'; g.beginPath(); g.arc(450, 430, 370, 0, TAU); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(450, 430, 320, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = 450 + Math.cos(a) * 370, y = 430 + Math.sin(a) * 370; strich([[450, 430], [x, y]], '#cfd9e6', 7); eck(x - 34, y - 4, 68, 60, ['#e02b2b', '#ffd21c', '#1b6ff0', '#37b24d'][i % 4], 18); haube(x - 38, y - 16, 76, 22); } for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; ell(450 + Math.cos(a) * 345, 430 + Math.sin(a) * 345, 7, 7, ['#ffe27a', '#ff9ec4', '#9fe0ff'][i % 3]); } ell(450, 430, 40, 40, '#e02b2b'); }]
};
function schloesser() {                                       // 1536 x 512
  eck(0, 66, 1536, 446, '#5d6b78'); const r = zufall(41), f = ['#e02b2b', '#ffd21c', '#1b6ff0', '#37b24d', '#ff6bb3', '#a05be0', '#d8a23a', '#c0c7d2', '#ff9200', '#1cc4c4'];
  for (let i = 0; i < 620; i++) { const x = r() * 1536, y = 110 + r() * 380, q = 24 + r() * 22; g.lineWidth = 6; g.strokeStyle = '#d5dce6'; for (const v of [x, x - 1536 * Math.sign(x - 768)]) { g.beginPath(); g.arc(v, y - q * 0.3, q * 0.32, Math.PI, 0); g.stroke(); eck(v - q / 2, y - q * 0.3, q, q * 0.86, f[Math.floor(r() * 10)], 6); } } haube(-20, 14, 1576, 84);
}
function himmel() {                                           // 1536 x 1024
  eck(0, 0, 1536, 1024, lauf(0, 0, 0, 1024, '#2464c8', '#4f93e6', '#9ccaf6', '#d9ebfb', '#dcecfb')); const r = zufall(12);
  for (let i = 0; i < 9; i++) { const x = r() * 1536, y = 90 + r() * 430, q = 50 + r() * 90; for (let k = 0; k < 9; k++) { const cx = x + (r() - 0.5) * q * 3.4, cy = y + (r() - 0.5) * q * 0.5, v = g.createRadialGradient(cx, cy, 0, cx, cy, q * 0.7); v.addColorStop(0, 'rgba(255,255,255,.5)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(cx - q, cy - q, q * 2, q * 2); } }
  for (let l = 0; l < 3; l++) for (let x = -20; x < 1536; x += 24 + r() * 40) { const b = 26 + r() * 46, h = 20 + r() * 46 + (r() < 0.08 ? 60 : 0), y = 800 + l * 34; g.globalAlpha = 0.5; vieleck([[x, y + 60], [x, y - h * 0.5], [x + b / 2, y - h], [x + b, y - h * 0.5], [x + b, y + 60]], ['#c2d8f0', '#cde0f4', '#d6e6f7'][l]); g.globalAlpha = 1; } eck(0, 880, 1536, 144, lauf(0, 880, 0, 960, 'rgba(220,236,251,0)', '#dcecfb', '#dcecfb'));
}

function eng(c) {                                             // leeren Rand abschneiden
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const e = document.createElement('canvas'); e.width = x1 - x0 + 1; e.height = y1 - y0 + 1; e.getContext('2d').drawImage(c, -x0, -y0); return e;
}
export function zeichne(name) {
  const c = document.createElement('canvas'), mal = (w, h, f) => { c.width = w; c.height = h; g = c.getContext('2d', { willReadFrequently: true }); f(); return c; };
  const [a, b] = name.split('_');
  if (a === 'pitter' && HALTUNG[b]) return mal(384, 384, HALTUNG[b]);
  if (a === 'vorn') return eng(mal(512, 512, () => vorn(b)));
  if (a === 'jeck') { const [art, wie] = b.split('-'); return mal(384, 384, () => pinguin({ art, arme: wie === 'flug' ? 1 : 0 })); }
  if (GERAET[name]) return eng(mal(512, 300, GERAET[name]));
  if (SACHE[name]) return eng(mal(192, 192, SACHE[name]));
  if (HINDERNIS[name]) return eng(mal(384, 384, HINDERNIS[name]));
  if (STRASSE[name]) return eng(mal(...STRASSE[name]));
  if (HAUS[name]) { const o = { w: 360, h: 920, ...HAUS[name] }; if (o.w < 300) o.h = 860; return mal(o.w, o.h, () => haus(o)); }
  if (WAHR[name]) return mal(...WAHR[name]);
  if (name === 'bahn-seite') return mal(1100, 360, () => bahn(1100, true));
  if (name === 'bahn-heck') return mal(320, 360, () => bahn(320, false));
  if (name === 'pflug') return mal(640, 560, pflug);
  if (name === 'schloesser') return mal(1536, 512, schloesser);
  if (name === 'himmel') return mal(1536, 1024, himmel);
  throw new Error('Kein Bild: ' + name);
}
export const ALLE = ['pitter_sitz', 'pitter_kurve', 'pitter_flug', 'pitter_bauch', 'pitter_purzel', 'pitter_blick', 'vorn_blitz', 'vorn_jubel', 'vorn_weg', 'vorn_winkt', ...['clown', 'gardist', 'biene', 'cowboy'].flatMap((j) => [`jeck_${j}-sitz`, `jeck_${j}-flug`]), ...Object.keys(GERAET), ...Object.keys(SACHE), ...Object.keys(HINDERNIS), ...Object.keys(STRASSE), 'bahn-seite', 'bahn-heck', 'pflug', ...Object.keys(HAUS), ...Object.keys(WAHR), 'schloesser', 'himmel'];
