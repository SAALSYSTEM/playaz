// Guten Rutsch! – 3D-Köln (three.js r128): Straßenschlucht, Schnee, Figuren, Wahrzeichen, Tageszeiten, Kamera.
// Die Straße wird stückweise aus der Strecke gebaut. Häuser, Figuren und Hindernisse sind Bilder; alles Leuchtende bleibt abends hell.
import * as E from './engine.js';
import { bild, FERTIG, FIGUR_HOCH, TOR } from './bilder.js';

const T = window.THREE, TAU = Math.PI * 2;
const klemm = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, weich = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
const HF = 9, STUECK = 40, SCHRITT = 1.25, VOR = 270, HINTER = 88;     // Häuserkante, Straßenstücke, Sichtweite

// ---------------------------------------------------------------- Tageszeiten: jede Runde durch Köln eine andere
const ZEITEN = [
  { ton: [1, 1, 1], oben: '#2f7fe8', mitte: '#7fc2fb', unten: '#b7e1fd', misch: 0, dunst: '#b7e0fc', glut: 0.12, sterne: 0 },
  { ton: [1.0, 0.8, 0.76], oben: '#4a5bb8', mitte: '#e58bb0', unten: '#ffbe8f', misch: 0.95, dunst: '#ffc198', glut: 0.75, sterne: 0 },
  { ton: [0.27, 0.37, 0.73], oben: '#070d30', mitte: '#1b2c6c', unten: '#38539f', misch: 0.97, dunst: '#38539f', glut: 1, sterne: 1 },
  { ton: [0.86, 0.87, 1.0], oben: '#6a8fe0', mitte: '#b9b4ee', unten: '#fbd3da', misch: 0.88, dunst: '#f6d3de', glut: 0.45, sterne: 0.12 }
];
const U = { uTon: { value: new T.Vector3(1, 1, 1) }, uGlut: { value: 0 }, uDunst: { value: new T.Color() } };

// Grundstoff: keine Lichtberechnung, dafür Tagesfarbe, abends leuchtende Fenster (glut) und Dunst für ferne Wahrzeichen (fern).
// nah: Was dicht an der Kamera vorbeizieht, löst sich auf, damit es nie den Blick auf Pitter verdeckt
function stoff(opt, { glut = 0, hell = 0, fern = null, nah = false } = {}) {
  const m = new T.MeshBasicMaterial(opt);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); if (fern) s.uniforms.uFern = fern;
    s.fragmentShader = `uniform vec3 uTon; uniform float uGlut; uniform vec3 uDunst; ${fern ? 'uniform float uFern;' : ''}\n` + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      ${nah ? 'float weite = 1.0 / gl_FragCoord.w; if (weite < 5.2 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) > (weite - 2.8) / 2.4) discard;' : ''}
      vec3 grund = diffuseColor.rgb; float warm = ${glut ? `smoothstep(0.08, 0.32, grund.r - grund.b) * smoothstep(0.32, 0.62, grund.r) * uGlut * ${glut.toFixed(2)}` : '0.0'};
      diffuseColor.rgb = mix(grund * mix(uTon, vec3(1.0), ${hell.toFixed(2)}), grund * 1.25 + vec3(0.05, 0.025, 0.0), warm);${fern ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uDunst, uFern);' : ''}`);
  };
  m.customProgramCacheKey = () => `gr${glut}|${hell}|${fern ? 1 : 0}|${nah ? 1 : 0}`; return m;
}
function leinwand(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }

export function Szene(cv) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding;
  const sc = new T.Scene(), kam = new T.PerspectiveCamera(74, 1, 0.3, 3200), ANI = Math.min(8, R.capabilities.getMaxAnisotropy()); sc.fog = new T.Fog(0xffffff, 70, VOR);
  const S = { R, sc, kam, ruhig: false, fertig: false }, V = () => new T.Vector3(), v1 = V(), v2 = V(), v3 = V(), M4 = new T.Matrix4();
  let strecke = null, dpr = Math.min(window.devicePixelRatio || 1, 2), quer = false, flach = false, zeit = 0;

  function textur(b, { wiederholen = false, spiegeln = false } = {}) { const t = new T.Texture(b); t.encoding = T.sRGBEncoding; t.anisotropy = ANI; if (wiederholen) t.wrapS = t.wrapT = T.RepeatWrapping; if (spiegeln) t.wrapS = T.MirroredRepeatWrapping; t.needsUpdate = true; return t; }
  const P = (s, x, y, v = V()) => { const l = strecke.lage(s), c = Math.cos(l.a), q = Math.sin(l.a); return v.set(l.x + c * x, y, l.z + q * x); };
  const masse = {}, tex = {};
  async function hole(name, opt) { if (!tex[name]) { const b = await bild(name); masse[name] = b.width / b.height; tex[name] = textur(b, opt); R.initTexture(tex[name]); } return tex[name]; }
  // Was erst nach etlichen Sekunden Fahrt ins Bild kommt, lädt im Hintergrund nach. Bis dahin hält ein durchsichtiger Punkt den Platz frei.
  const offen = new Map(); function spaeter(name, opt, danach) { masse[name] = FERTIG[name]; tex[name] = textur(leinwand(1, 1, () => {}), opt); offen.set(name, danach); }
  S.nachzug = async () => { for (const [name, danach] of [...offen]) { const b = await bild(name); tex[name].image = b; tex[name].needsUpdate = true; R.initTexture(tex[name]); offen.delete(name); if (danach) danach(name); } };

  // ---------------------------------------------------------------- Himmel und Sterne
  const himmelMat = new T.ShaderMaterial({
    side: T.BackSide, fog: false, depthWrite: false, uniforms: { map: { value: null }, oben: { value: new T.Color() }, mitte: { value: new T.Color() }, unten: { value: new T.Color() }, misch: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // Tagsüber das Bild selbst, sonst ein Farbverlauf, der Wolken und die Stadt im Dunst aus dem Bild übernimmt
    fragmentShader: `uniform sampler2D map; uniform vec3 oben, mitte, unten; uniform float misch; varying vec2 vUv;
      void main() {
        vec3 b = texture2D(map, vUv).rgb; float h = vUv.y; vec3 v = mix(mix(unten, mitte, smoothstep(0.2, 0.46, h)), oben, smoothstep(0.42, 0.8, h));
        v = mix(v, mix(unten * 0.9, min(unten * 1.1 + 0.1, 1.0), smoothstep(0.7, 1.0, b.r)), 0.78 * smoothstep(0.62, 0.95, min(b.r, b.g)) * smoothstep(0.38, 0.5, h));
        v *= mix(clamp(b.r / 0.7, 0.75, 1.25), 1.0, smoothstep(0.17, 0.26, h)); gl_FragColor = vec4(mix(b, v, misch), 1.0);
      }`
  });
  const himmel = new T.Mesh((() => { const g = new T.SphereGeometry(2600, 40, 40), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const hoch = Math.asin(klemm(p.getY(i) / 2600, -1, 1)) * 180 / Math.PI; u.setXY(i, u.getX(i) * 4, klemm((hoch + 14) / 66, 0.002, 0.998)); } return g; })(), himmelMat); himmel.renderOrder = -10; himmel.frustumCulled = false; sc.add(himmel);
  const sterne = new T.Points((() => { const g = new T.BufferGeometry(), a = [], r = E.zufall(77); for (let i = 0; i < 420; i++) { const w = r() * TAU, h = 0.06 + r() * 1.25; a.push(Math.cos(w) * Math.cos(h) * 2400, Math.sin(h) * 2400, Math.sin(w) * Math.cos(h) * 2400); } g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); return g; })(), new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); sterne.renderOrder = -9; sterne.frustumCulled = false; sc.add(sterne);

  // ---------------------------------------------------------------- Bilder in der Szene: viele gleiche als ein Zeichenaufruf
  let blick = 0;                                                // Drehung zur Kamera
  function schwarm(name, max, { mat = {}, stil = {}, mitte = false, boden = false } = {}) {
    const g = new T.PlaneGeometry(1, 1); g.translate(0, mitte ? 0 : 0.5, 0);
    const m = new T.InstancedMesh(g, stoff({ map: tex[name] || null, alphaTest: 0.45, side: T.DoubleSide, ...mat }, { nah: !mat.transparent, ...stil }), max); m.material.alphaToCoverage = !mat.transparent; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(m); let n = 0;
    return {
      mesh: m, an() { n = 0; }, aus() { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; },
      dazu(p, b, h, dreh = 0) { if (n >= max) return; const c = Math.cos(blick), q = Math.sin(blick), cd = Math.cos(dreh), sd = Math.sin(dreh); M4.set(c * cd * b, -c * sd * h, q, p.x, sd * b, cd * h, 0, p.y, -q * cd * b, q * sd * h, c, p.z, 0, 0, 0, 1); m.setMatrixAt(n++, M4); },
      flach(p, b, l, m0, a) { if (n >= max) return; const c = Math.cos(a), q = Math.sin(a), k = 1 / Math.sqrt(1 + m0 * m0); M4.set(c * b, q * l * k, 0, p.x, 0, m0 * l * k, 1, p.y, q * b, -c * l * k, 0, p.z, 0, 0, 0, 1); m.setMatrixAt(n++, M4); }
    };
  }

  // ---------------------------------------------------------------- Schnee, Eis, Spuren
  const schneeTex = textur(leinwand(512, 512, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); const r = E.zufall(3);
    for (let i = 0; i < 1900; i++) { const x = r() * 512, y = r() * 512, w = 1 + r() * 4, l = 10 + r() * 120; g.fillStyle = `rgba(${110 + r() * 50 | 0},${150 + r() * 40 | 0},225,${(r() * 0.075).toFixed(3)})`; for (const d of [0, -512]) g.fillRect(x, y + d, w, l); }
    for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, q = 6 + r() * 26; for (const dx of [0, -512]) for (const dy of [0, -512]) { const v = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); v.addColorStop(0, 'rgba(150,180,235,.10)'); v.addColorStop(1, 'rgba(150,180,235,0)'); g.fillStyle = v; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } }
    for (const x of [96, 118, 301, 322, 430]) { g.fillStyle = 'rgba(120,155,220,.12)'; g.fillRect(x, 0, 7, 512); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x + 7, 0, 3, 512); }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(r() * 512, r() * 512, 2, 2); }
  }), { wiederholen: true });
  const schneeMat = stoff({ map: schneeTex, vertexColors: true, side: T.DoubleSide });
  const farbMat = stoff({ vertexColors: true, side: T.DoubleSide });
  // Brandwand am Ende einer Häuserreihe: Ziegel, ein paar kleine Fenster (abends hell), Schnee auf der Kante. Der Farbton kommt vom Haus.
  const wandMat = stoff({ vertexColors: true, side: T.DoubleSide, map: textur(leinwand(256, 256, (g) => {
    const r = E.zufall(4), schnee = (x, y, b, h) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y); for (let i = 0; i <= 8; i++) g.lineTo(x + b * i / 8, y + h * (0.55 + 0.45 * Math.sin(i * 2.4 + x))); g.lineTo(x + b, y); g.fill(); };
    g.fillStyle = '#eeeaf0'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 32; y++) for (let x = -1; x < 13; x++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,40,60' : '255,250,240'},${0.05 + r() * 0.13})`; g.fillRect(x * 21 + (y % 2) * 10, y * 8, 20, 7); }
    for (const [x, y, an] of [[44, 58, 1], [168, 58, 0], [44, 134, 0], [168, 134, 1], [106, 96, 0]]) { g.fillStyle = '#fff'; g.fillRect(x - 4, y - 4, 48, 58); g.fillStyle = an ? '#ffcf5e' : '#4c5f86'; g.fillRect(x, y, 40, 50); g.fillStyle = '#fff'; g.fillRect(x + 18, y, 4, 50); g.fillRect(x, y + 20, 40, 4); g.fillRect(x - 8, y + 50, 56, 7); }
    schnee(0, 0, 256, 20); g.translate(0, 256); g.scale(1, -1); schnee(0, 0, 256, 24);
  })) }, { glut: 1 });
  const eisTex = textur(leinwand(128, 256, (g) => { const v = g.createLinearGradient(0, 0, 128, 0); v.addColorStop(0, 'rgba(120,205,255,0)'); v.addColorStop(0.12, 'rgba(120,205,255,.85)'); v.addColorStop(0.5, 'rgba(170,230,255,.95)'); v.addColorStop(0.88, 'rgba(120,205,255,.85)'); v.addColorStop(1, 'rgba(120,205,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 256); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 15; g.lineJoin = 'round'; for (const y of [60, 188]) { g.beginPath(); g.moveTo(28, y + 34); g.lineTo(64, y); g.lineTo(100, y + 34); g.stroke(); } }), { wiederholen: true });
  const eisMat = stoff({ map: eisTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide }, { hell: 0.5 });
  const wasserTex = textur(leinwand(512, 512, (g) => { g.fillStyle = '#2f6f96'; g.fillRect(0, 0, 512, 512); const r = E.zufall(9); for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, q = 12 + r() * 36, n = 6 + (r() * 3 | 0), w = r() * 6; for (const [dy, f] of [[5, 'rgba(20,60,95,.5)'], [0, i % 3 ? '#eaf4fd' : '#cfe4f6']]) for (const ox of [0, -512, 512]) for (const oy of [0, -512, 512]) { g.fillStyle = f; g.beginPath(); for (let k = 0; k < n; k++) { const a = w + k / n * TAU, d = q * (0.72 + 0.28 * Math.sin(k * 7.3 + i)); g[k ? 'lineTo' : 'moveTo'](x + ox + Math.cos(a) * d, y + oy + dy + Math.sin(a) * d * 0.7); } g.fill(); } } }), { wiederholen: true });
  const fleckTex = textur(leinwand(64, 64, (g) => { const v = g.createRadialGradient(32, 32, 3, 32, 32, 31); v.addColorStop(0, 'rgba(38,62,120,.62)'); v.addColorStop(0.6, 'rgba(38,62,120,.32)'); v.addColorStop(1, 'rgba(38,62,120,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); }));
  const punktTex = textur(leinwand(48, 48, (g) => { const v = g.createRadialGradient(24, 24, 2, 24, 24, 23); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.55, 'rgba(255,255,255,.85)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 48, 48); }));
  tex.fleck = fleckTex; tex.schein = textur(leinwand(96, 96, (g) => { const v = g.createRadialGradient(48, 48, 4, 48, 48, 47); v.addColorStop(0, 'rgba(255,240,170,.95)'); v.addColorStop(0.4, 'rgba(255,215,90,.45)'); v.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = v; g.fillRect(0, 0, 96, 96); }));

  // ---------------------------------------------------------------- Häuserzeilen
  const HAUS = { 'haus-e1': 22.5, 'haus-e2': 21, 'haus-e3': 23, 'haus-e4': 22, 'haus-a1': 18.5, 'haus-a2': 17.5, 'haus-a3': 18, 'haus-a4': 19, 'haus-a5': 17.5 };
  const EHREN = ['haus-e1', 'haus-e2', 'haus-e3', 'haus-e4'], ALT = ['haus-a1', 'haus-a2', 'haus-a3', 'haus-a4', 'haus-a5'], TOENE = ['#ffffff', '#ffffff', '#f3ecff', '#fff3e2', '#e9f4ff'];
  const LUECKE = { ehrenfeld: [1, 290, 24, 'helios', 47, 19], altstadt: [-1, 330, 40, 'martin', 76, -27] };   // Seite, ab, Länge, Bild, Höhe, x
  const hausAlle = new Map(), hausSchwarm = {}; let koerper = null, waende = null; const hausTon = {};
  const mitHaeusern = (id) => id === 'ehrenfeld' || id === 'ring' || id === 'altstadt';
  function haeuser(nr) {                                        // alle Häuser eines Stadtteils, nr = laufende Nummer
    if (hausAlle.has(nr)) return hausAlle.get(nr);
    const i = nr % 6, ab = Math.floor(nr / 6) * E.RUNDE + E.VEEDEL[i].ab, bis = ab + E.VEEDEL[i].lang, id = E.VEEDEL[i].id, r = E.zufall(strecke.seed * 31 + nr * 977), liste = [];
    if (mitHaeusern(id)) for (const seite of [-1, 1]) {
      let s = ab, vorher = '', gleich = r() * 5 | 0, frei = id === 'ehrenfeld'; const l = LUECKE[id];
      while (s < bis - 1) {
        if (l && l[0] === seite && s >= ab + l[1] && s < ab + l[1] + l[2]) { s = ab + l[1] + l[2]; frei = true; continue; }
        const auswahl = id === 'altstadt' ? ALT : id === 'ring' && r() < 0.3 ? ALT : EHREN; let typ = auswahl[gleich++ % auswahl.length]; if (typ === vorher || r() < 0.25) typ = auswahl[r() * auswahl.length | 0]; vorher = typ;
        const h = HAUS[typ] * (0.94 + r() * 0.14); let b = h * masse[typ]; if (l && l[0] === seite && s < ab + l[1] && s + b > ab + l[1]) b = Math.max(3, ab + l[1] - s); if (bis - s - b < 4) b = bis - s;
        liste.push({ typ, seite, s0: s, s1: s + b, h, ton: TOENE[r() * 5 | 0], frei0: frei, frei1: id === 'altstadt' && s + b > bis - 1 || !!l && l[0] === seite && Math.abs(s + b - ab - l[1]) < 0.01 }); s += b; frei = false;
      }
    }
    liste.sort((a, b) => a.s0 - b.s0); hausAlle.set(nr, liste); return liste;
  }
  const veedelNr = (s) => { const o = E.ort(Math.max(0, s)); return o.runde * 6 + o.i; };
  // Wie weit reicht der Schatten der linken Häuser auf die Straße? Folgt Giebeln und Dächern
  function schattenKante(s) {
    const o = E.ort(Math.max(0, s)); if (!mitHaeusern(o.id)) return -99; const h = haeuser(o.runde * 6 + o.i).find((e) => e.seite < 0 && s >= e.s0 && s < e.s1); if (!h) return -99;
    const u = (s - h.s0) / (h.s1 - h.s0), spitz = h.typ[5] === 'a' ? 0.76 + 0.24 * (1 - Math.abs(2 * u - 1)) : 0.97; return -HF + h.h * spitz * 0.44;
  }

  // ---------------------------------------------------------------- Straßenstücke
  const XS = [-9.3, -8.5, -7.9, -7.2, -6.5, -6, -5.5, -4.4, -3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3, 4.4, 5.5, 6, 6.5, 7.2, 7.9, 8.5, 9.3], WEIT = [-120, -84, -58, -40, -27, -18, -12.5, ...XS, 12.5, 18, 27, 40, 58, 84, 120];
  const LICHT = lin('#ffffff'), SCHATTEN = lin('#9fb9ea'), KUHLE = lin('#dfe9fb'), c1 = new T.Color();
  function hoehe(s, x) {                                        // Schneehöhe auch neben der Straße
    const d = Math.abs(x) - E.W, y = strecke.h(s); if (d <= 0) return y; if (d < E.RAND) return y + 1.35 * (d / E.RAND) ** 2;
    const q = Math.max(0, Math.abs(x) - 10); return y + 1.35 + (q > 0 ? Math.min(1, q / 26) * (3.2 + 3 * Math.sin(s * 0.045 + x * 0.06) + 1.6 * Math.sin(s * 0.11 - x * 0.13)) - Math.max(0, q - 70) * 0.25 : 0);
  }
  const stuecke = new Map();
  function stueckBauen(n) {
    const s0 = n * STUECK, id = E.ort(Math.max(0, s0 + STUECK / 2)).id, xs = id === 'dom' || id === 'rheinpark' ? WEIT : XS, zeilen = Math.round(STUECK / SCHRITT) + 1, m = xs.length, pos = new Float32Array(zeilen * m * 3), uv = new Float32Array(zeilen * m * 2), far = new Float32Array(zeilen * m * 3), idx = [];
    let k = 0, q = 0;
    for (let i = 0; i < zeilen; i++) {
      const s = s0 + i * SCHRITT, l = strecke.lage(s), c = Math.cos(l.a), w = Math.sin(l.a), steig = strecke.m(s), kante = schattenKante(s), hang = 0.93 + 0.12 * klemm(steig + 0.25, -0.5, 0.6);
      for (let j = 0; j < m; j++) {
        const x = xs[j]; pos[k] = l.x + c * x; pos[k + 1] = hoehe(s, x); pos[k + 2] = l.z + w * x; uv[q++] = x / 7; uv[q++] = s / 7;
        const ax = Math.abs(x), sch = klemm((kante - x) / 1.1, 0, 1), nah = ax > 7.4 && ax < 10 && kante > -90 ? 0.55 : 0, rand = ax > 5.4 && ax < 7.6 ? (x > 0 ? 0.5 : -0.1) : 0;
        c1.copy(LICHT).lerp(KUHLE, klemm(0.18 + rand + 0.14 * Math.sin(s * 0.31 + x * 1.7), 0, 1)).lerp(SCHATTEN, Math.max(sch * 0.82, nah)).multiplyScalar(hang); far[k] = c1.r; far[k + 1] = c1.g; far[k + 2] = c1.b; k += 3;
      }
      if (i) for (let j = 0; j < m - 1; j++) { const a = (i - 1) * m + j; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(far, 3)); g.setIndex(idx); g.computeBoundingSphere();
    const mesh = new T.Mesh(g, schneeMat); sc.add(mesh); return mesh;
  }

  // ---------------------------------------------------------------- Körper aus Flächen und Balken (Bahn, Schanze, Tor, Brücke)
  function bauer() {
    const pos = [], uv = [], far = [];
    const B = {
      viereck(a, b, c, d, f, u = [0, 0, 1, 1], g = f) { const p = [a, b, c, a, c, d], t = [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[1]], [u[2], u[3]], [u[0], u[3]]], q = [f, f, g, f, g, g]; for (let i = 0; i < 6; i++) { pos.push(p[i].x, p[i].y, p[i].z); uv.push(...t[i]); far.push(q[i].r, q[i].g, q[i].b); } },
      balken(a, b, d, f, oben) { const r = v1.subVectors(b, a).normalize(), s = v2.set(-r.z, 0, r.x); if (s.lengthSq() < 0.01) s.set(1, 0, 0); s.normalize().multiplyScalar(d / 2); const h = v3.crossVectors(s, r).normalize().multiplyScalar(d / 2), e = (o, i, j) => new T.Vector3(o.x + s.x * i + h.x * j, o.y + s.y * i + h.y * j, o.z + s.z * i + h.z * j), dun = f.clone().multiplyScalar(0.72), hell = f.clone().multiplyScalar(1.18); B.viereck(e(a, -1, -1), e(b, -1, -1), e(b, -1, 1), e(a, -1, 1), dun); B.viereck(e(a, 1, -1), e(b, 1, -1), e(b, 1, 1), e(a, 1, 1), hell); B.viereck(e(a, -1, 1), e(b, -1, 1), e(b, 1, 1), e(a, 1, 1), oben || hell); B.viereck(e(a, -1, -1), e(b, -1, -1), e(b, 1, -1), e(a, 1, -1), dun); },
      mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(far, 3)); g.computeBoundingSphere(); return new T.Mesh(g, mat); }
    }; return B;
  }
  const WEISS = lin('#ffffff'), BLAU = lin('#b9cff2'), GELB = lin('#ffd21c'), STAHL = lin('#6f9488'), STEIN = lin('#8b9099'), STEIND = lin('#565b66'), ORANGE = lin('#ff9200');
  let mats = {};
  function bahnBauen(b) {
    const G = new T.Group(), dach = bauer(), seite = bauer(), heck = bauer(), h0 = (s) => strecke.h(s) - 0.05, w = b.w - 0.1, p = (s, x, y) => P(s, b.x + x, h0(s) + y);
    for (let i = 0; i < b.wagen; i++) {
      const a = b.a + i * 11 + 0.15, e = a + 10.7, H = b.h - 0.02;
      seite.viereck(p(a, -w, 0), p(e, -w, 0), p(e, -w, H), p(a, -w, H), WEISS, [1, 0, 0, 1]); seite.viereck(p(e, w, 0), p(a, w, 0), p(a, w, H), p(e, w, H), WEISS, [1, 0, 0, 1]); heck.viereck(p(a, -w, 0), p(a, w, 0), p(a, w, H), p(a, -w, H), WEISS);
      dach.viereck(p(a, -w - 0.06, H), p(a, w + 0.06, H), p(e, w + 0.06, H), p(e, -w - 0.06, H), WEISS, [0, 0, 0.4, 1.5]);
    }
    const r0 = b.a - b.rampe; for (let i = 0; i < 8; i++) { const a = r0 + b.rampe * i / 8, e = r0 + b.rampe * (i + 1) / 8, ya = b.h * i / 8 + 0.05, ye = b.h * (i + 1) / 8 + 0.05; dach.viereck(p(a, -w - 0.1, ya), p(a, w + 0.1, ya), p(e, w + 0.1, ye), p(e, -w - 0.1, ye), WEISS, [0, i / 8, 0.4, (i + 1) / 8]); for (const v of [-1, 1]) dach.viereck(p(a, v * (w + 0.1), -0.2), p(e, v * (w + 0.1), -0.2), p(e, v * (w + 0.1), ye), p(a, v * (w + 0.1), ya), v < 0 ? BLAU : KUHLE); }
    const pfeil = bauer(); for (const q of [0.2, 0.45, 0.7]) { const s = r0 + b.rampe * q, y = (x) => b.h * (s + x - r0) / b.rampe + 0.1; for (const v of [-1, 1]) pfeil.viereck(p(s, v * 1.1, y(0)), p(s + 1.5, 0, y(1.5)), p(s + 2.5, 0, y(2.5)), p(s + 1, v * 1.1, y(1)), ORANGE); }
    G.add(dach.mesh(schneeMat), seite.mesh(mats.bahnSeite), heck.mesh(mats.bahnHeck), pfeil.mesh(mats.farbe)); return G;
  }
  function schanzeBauen(b) {
    const B = bauer(), n = 8, l = b.b - b.a, y = (t) => b.h * t * t + 0.03, p = (t, x, h) => { const s = b.a + l * t; return P(s, b.x + x, strecke.h(s) + h); };
    for (let i = 0; i < n; i++) { const t = i / n, e = (i + 1) / n; B.viereck(p(t, -b.w, y(t)), p(t, b.w, y(t)), p(e, b.w, y(e)), p(e, -b.w, y(e)), t % 0.5 < 0.25 ? WEISS : KUHLE); for (const v of [-1, 1]) B.viereck(p(t, v * b.w, -0.3), p(e, v * b.w, -0.3), p(e, v * b.w, y(e)), p(t, v * b.w, y(t)), BLAU); }
    for (const q of [0.3, 0.62]) for (const v of [-1, 1]) B.viereck(p(q, v * 1.15, y(q) + 0.05), p(q + 0.2, 0, y(q + 0.2) + 0.05), p(q + 0.33, 0, y(q + 0.33) + 0.05), p(q + 0.13, v * 1.15, y(q + 0.13) + 0.05), GELB);
    B.viereck(p(1, -b.w, -0.3), p(1, b.w, -0.3), p(1, b.w, y(1)), p(1, -b.w, y(1)), SCHATTEN); return B.mesh(mats.farbe);
  }
  function eisBauen(e) { const B = bauer(), n = Math.max(3, Math.round((e.b - e.a) / 1.6)), p = (t, x) => { const s = mix(e.a, e.b, t); return P(s, e.x + x, strecke.h(s) + 0.04); }; for (let i = 0; i < n; i++) B.viereck(p(i / n, -e.w), p(i / n, e.w), p((i + 1) / n, e.w), p((i + 1) / n, -e.w), WEISS, [0, i * 1.6 / 5, 1, (i + 1) * 1.6 / 5]); const m = B.mesh(eisMat); m.renderOrder = 1; return m; }
  function torBauen(s) {
    const G = new T.Group(), l = strecke.lage(s), y = strecke.h(s) - 0.6, B = bauer(), h = TOR.breite / masse.tor, bog = 4.3, oben = h * TOR.ansatz;
    for (const d of [-1.9, 1.9]) { const m = new T.Mesh(new T.PlaneGeometry(TOR.breite, h), d < 0 ? mats.tor : mats.torHinten); P(s + d, 0, y + h / 2 + (strecke.h(s + d) - strecke.h(s)), m.position); m.rotation.y = -l.a; G.add(m); }
    const n = 10, p = (d, i) => { const w = Math.PI * i / n; return P(s + d, -Math.cos(w) * bog, y + oben + Math.sin(w) * bog); };                 // Gewölbe zwischen Vorder- und Rückseite
    for (let i = 0; i < n; i++) B.viereck(p(-1.9, i), p(1.9, i), p(1.9, i + 1), p(-1.9, i + 1), i < 5 ? STEIND : STEIN); for (const v of [-1, 1]) B.viereck(P(s - 1.9, v * bog, y), P(s + 1.9, v * bog, y), P(s + 1.9, v * bog, y + oben), P(s - 1.9, v * bog, y + oben), v < 0 ? STEIND : STEIN);
    G.add(B.mesh(mats.farbe)); return G;
  }
  function brueckeBauen(ab, bis) {
    const G = new T.Group(), B = bauer(), n = 3, l = (bis - ab - 40) / n, h = (s) => strecke.h(s);
    for (let i = 0; i < n; i++) {
      const a = ab + 20 + i * l, f = 12, t = (k) => a + (l - 4) * k / f, oben = (k) => 3.2 + 15.5 * Math.sin(Math.PI * k / f);
      for (const v of [-1, 1]) for (let k = 0; k < f; k++) {
        const u = (j) => P(t(j), v * 9.4, h(t(j)) + 1.6), o = (j) => P(t(j), v * 9.4, h(t(j)) + oben(j)); B.balken(o(k), o(k + 1), 0.75, STAHL, WEISS); B.balken(u(k), u(k + 1), 0.6, STAHL, WEISS); if (k) B.balken(u(k), o(k), 0.42, STAHL); if (k > 0 && k < f - 1) B.balken(k < f / 2 ? u(k) : o(k), k < f / 2 ? o(k + 1) : u(k + 1), 0.3, STAHL);
      }
      for (let k = 3; k <= f - 3; k++) B.balken(P(t(k), -9.4, h(t(k)) + oben(k)), P(t(k), 9.4, h(t(k)) + oben(k)), 0.5, STAHL, WEISS);
    }
    G.add(B.mesh(mats.farbe)); const Z = bauer();                 // Geländer voller Schlösser
    for (let s = ab + 4; s < bis - 6; s += 5.1) for (const v of [-1, 1]) Z.viereck(P(s, v * 8.2, h(s) + 0.75), P(s + 5.1, v * 8.2, h(s + 5.1) + 0.75), P(s + 5.1, v * 8.2, h(s + 5.1) + 2.55), P(s, v * 8.2, h(s) + 2.55), WEISS, (v < 0) === (Math.round((s - ab - 4) / 5.1) % 2 === 0) ? [0, 0, 1, 1] : [1, 0, 0, 1]); G.add(Z.mesh(mats.schloesser));
    const W = bauer(), wy = E.rhein(strecke, ab, bis); for (let s = ab - 6; s < bis + 6; s += 22) for (const [x0, x1] of [[-190, -60], [-60, 60], [60, 190]]) W.viereck(P(s, x0, wy(s)), P(s, x1, wy(s)), P(s + 22, x1, wy(s + 22)), P(s + 22, x0, wy(s + 22)), WEISS, [x0 / 46, s / 46, x1 / 46, (s + 22) / 46]); G.add(W.mesh(mats.wasser));
    const K = bauer(); for (const s of [ab, bis]) K.viereck(P(s, -120, wy(s) - 2), P(s, 120, wy(s) - 2), P(s, 120, h(s) - 0.05), P(s, -120, h(s) - 0.05), STEIN, undefined, WEISS); for (let s = ab; s < bis - 1; s += 10) for (const v of [-1, 1]) K.viereck(P(s, v * 9.3, h(s) - 2.4), P(s + 10, v * 9.3, h(s + 10) - 2.4), P(s + 10, v * 9.3, h(s + 10) + 1.35), P(s, v * 9.3, h(s) + 1.35), STAHL); G.add(K.mesh(mats.farbe)); return G;
  }

  // Gelbes Ortsschild am Anfang jedes Stadtteils, Spruchband für Rekord und Herausforderung
  const tafel = (w, h, f) => { const c = leinwand(w, h, f); c.fluechtig = true; return stoff({ map: textur(c), side: T.DoubleSide }, { hell: 0.35 }); }, SCHRIFT = '"Fredoka","Barlow",sans-serif';
  function schildBauen(s, name, seite) {
    const G = new T.Group(), B = bauer(), y = hoehe(s, seite * 7.7) - 0.3, p = (x, h) => P(s, seite * 7.7 + x, y + h), Z = bauer(); for (const x of [-1.15, 1.15]) B.balken(p(x, 0), p(x, 3.5), 0.13, STEIN);
    Z.viereck(p(-1.6, 1.75), p(1.6, 1.75), p(1.6, 3.65), p(-1.6, 3.65), WEISS); G.add(B.mesh(mats.farbe), Z.mesh(tafel(384, 228, (g, w, h) => { g.fillStyle = '#ffd000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 9; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 22); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; let q = 66; do { g.font = `700 ${q}px ${SCHRIFT}`; q -= 2; } while (g.measureText(name).width > w - 60); g.fillText(name, w / 2, 112); g.font = `600 38px ${SCHRIFT}`; g.fillText('Stadt Köln', w / 2, 176); }))); return G;
  }
  function bandBauen(s, text, farbe) {
    const G = new T.Group(), B = bauer(), Z = bauer(), h = (x) => strecke.h(s) + x, n = 8; for (const v of [-1, 1]) B.balken(P(s, v * 6.6, h(-0.2)), P(s, v * 6.6, h(6.7)), 0.24, WEISS);
    for (let i = 0; i < n; i++) { const x = (k) => -6.5 + 13 * k / n, d = (k) => -0.55 * Math.sin(Math.PI * k / n); Z.viereck(P(s, x(i), h(4.95) + d(i)), P(s, x(i + 1), h(4.95) + d(i + 1)), P(s, x(i + 1), h(6.5) + d(i + 1)), P(s, x(i), h(6.5) + d(i)), WEISS, [i / n, 0, (i + 1) / n, 1]); }
    G.add(B.mesh(mats.farbe), Z.mesh(tafel(1024, 124, (g, w, q) => { g.fillStyle = farbe; g.fillRect(0, 0, w, q); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 0, w, 7); g.fillRect(0, q - 7, w, 7); g.fillStyle = farbe === '#ffd21c' ? '#16203f' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 72px ${SCHRIFT}`; g.fillText(text, w / 2, q / 2 + 5); }))); return G;
  }

  // ---------------------------------------------------------------- Einzelstücke, die kommen und gehen
  const teile = new Map(), fernbild = [];
  const teil = (key, da, bau) => { if (da && !teile.has(key)) { const m = bau(); sc.add(m); teile.set(key, m); } else if (!da && teile.has(key)) { const m = teile.get(key); sc.remove(m); m.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map.image && o.material.map.image.fluechtig) { o.material.map.dispose(); o.material.dispose(); } }); teile.delete(key); } };
  function wahrzeichen(name, s, x, y, h, a, weit) {              // steht fest in der Landschaft, verschwindet in der Ferne im Dunst
    const fern = { value: 0 }, m = new T.Mesh(new T.PlaneGeometry(h * masse[name], h).translate(0, h / 2, 0), stoff({ map: tex[name], alphaTest: 0.4, fog: false, side: T.DoubleSide }, { glut: 1, fern })); m.material.alphaToCoverage = true; P(s, x, y, m.position); m.rotation.y = -a; m.userData = { fern, weit }; fernbild.push(m); return m;
  }
  function domBauen(d) { const l = strecke.lage(d.s), v = 158, q = d.s + 128, m = wahrzeichen('dom', d.s, 0, Math.min(hoehe(q, 30), hoehe(q, 52), hoehe(q, 78)) - 4, 122, d.kurs, 900); m.position.x = l.x + Math.sin(d.kurs) * v + Math.cos(d.kurs) * 19; m.position.z = l.z - Math.cos(d.kurs) * v + Math.sin(d.kurs) * 19; return m; }

  // ---------------------------------------------------------------- Spuren im Schnee
  const SPUR = 84;
  const SPURBILD = {
    ringel: (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : '#e02b2b'; g.fillRect(0, i * 32, 64, 32); } }, blau: (g) => { g.fillStyle = '#2f86ff'; g.fillRect(0, 0, 64, 128); },
    konfetti: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128); const r = E.zufall(8); for (let i = 0; i < 90; i++) { g.fillStyle = ['#e02b2b', '#ffd21c', '#37b24d', '#1b6ff0', '#ff6bb3', '#ff9200'][i % 6]; g.fillRect(r() * 60, r() * 122, 6, 6); } },
    regenbogen: (g) => { ['#ff4d4d', '#ff9f1c', '#ffe135', '#3ecf5d', '#2f9bff', '#a05be0'].forEach((f, i) => { g.fillStyle = f; g.fillRect(i * 64 / 6, 0, 11, 128); }); }, gold: (g) => { const v = g.createLinearGradient(0, 0, 64, 128); ['#ffb700', '#fff3b0', '#ffb700', '#ffe27a', '#ffb700'].forEach((f, i) => v.addColorStop(i / 4, f)); g.fillStyle = v; g.fillRect(0, 0, 64, 128); },
    clown: '#ff9200', gardist: '#2f9e44', biene: '#ffc400', cowboy: '#8f5a2b'
  };
  const spurTex = {};
  const spurTextur = (art) => spurTex[art] || (spurTex[art] = textur(leinwand(84, 128, (g) => { g.save(); g.translate(10, 0); const f = SPURBILD[art]; if (typeof f === 'string') { g.fillStyle = f; g.fillRect(0, 0, 64, 128); } else f(g); g.restore(); for (const x of [0, 74]) { g.fillStyle = '#f2f7ff'; g.fillRect(x, 0, 10, 128); g.fillStyle = 'rgba(130,165,225,.55)'; g.fillRect(x ? 81 : 0, 0, 3, 128); } }), { wiederholen: true }));
  function spur(art, hoch) {                                    // hoch: jede Spur auf eigener Höhe, sonst flimmern sie, wo sie sich kreuzen
    const pos = new Float32Array(SPUR * 6), uv = new Float32Array(SPUR * 4), idx = []; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2).setUsage(T.DynamicDrawUsage));
    const mat = stoff({ map: spurTextur(art), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide }, { hell: 0.35 }), m = new T.Mesh(g, mat); m.frustumCulled = false; sc.add(m); let pkt = [];
    return {
      mesh: m, art: (a) => { mat.map = spurTextur(a); }, leer: () => { pkt = []; m.visible = false; }, weg: () => { sc.remove(m); g.dispose(); mat.dispose(); },
      dazu(s, x, y, luft, halb) { const l = pkt[pkt.length - 1]; if (l && Math.abs(s - l.s) < 0.55) { if (!luft) { P(s, x - halb, y, l.a); P(s, x + halb, y, l.b); } return; } pkt.push({ s, luft, a: P(s, x - halb, y), b: P(s, x + halb, y) }); if (pkt.length > SPUR) pkt.shift(); },
      zeichnen() { idx.length = 0; pkt.forEach((p, i) => { pos.set([p.a.x, p.a.y + hoch, p.a.z, p.b.x, p.b.y + hoch, p.b.z], i * 6); uv.set([0, p.s / 1.7, 1, p.s / 1.7], i * 4); if (i && !p.luft && !pkt[i - 1].luft) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }); m.visible = idx.length > 0; if (!m.visible) return; g.setIndex(idx); g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; }
    };
  }

  // ---------------------------------------------------------------- Teilchen (Schnee, Funken, Konfetti) und Flocken im Fahrtwind
  const TN = 260, tPos = new Float32Array(TN * 3).fill(-9999), tFar = new Float32Array(TN * 3), tV = new Float32Array(TN * 3), tL = new Float32Array(TN), tG = new Float32Array(TN); let tI = 0;
  const tGeo = new T.BufferGeometry(); tGeo.setAttribute('position', new T.BufferAttribute(tPos, 3)); tGeo.setAttribute('color', new T.BufferAttribute(tFar, 3)); const teilchen = new T.Points(tGeo, new T.PointsMaterial({ map: punktTex, size: 0.27, vertexColors: true, transparent: true, depthWrite: false })); teilchen.frustumCulled = false; teilchen.renderOrder = 6; sc.add(teilchen);
  function streu(p, n, farben, { kraft = 1, hoch = 1, richtung = null, leben = 0.7, schwer = 11, breit = 0.5 } = {}) {
    if (S.ruhig) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const k = tI = (tI + 1) % TN, f = lin(farben[Math.random() * farben.length | 0]); tPos.set([p.x + (Math.random() - 0.5) * breit, p.y + Math.random() * 0.3, p.z + (Math.random() - 0.5) * breit], k * 3); tV.set([(Math.random() - 0.5) * 7 * kraft + (richtung ? richtung.x : 0), (1 + Math.random() * 4) * hoch, (Math.random() - 0.5) * 7 * kraft + (richtung ? richtung.z : 0)], k * 3); tFar.set([f.r, f.g, f.b], k * 3); tL[k] = leben * (0.6 + Math.random() * 0.7); tG[k] = schwer; }
  }
  const FN = 150, fPos = new Float32Array(FN * 6), fOrt = new Float32Array(FN * 3); for (let i = 0; i < FN; i++) fOrt.set([Math.random() * 40 - 20, Math.random() * 26 - 8, -Math.random() * 46], i * 3);
  const fGeo = new T.BufferGeometry(); fGeo.setAttribute('position', new T.BufferAttribute(fPos, 3)); const flocken = new T.LineSegments(fGeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false, depthWrite: false })); flocken.frustumCulled = false; flocken.renderOrder = 7; kam.add(flocken); sc.add(kam);

  // ---------------------------------------------------------------- Figuren: Schlitten und Pinguin als zwei Bilder
  const SITZ = { holz: [1.62, 0.44], blech: [1.85, 0.32], reifen: [1.8, 0.46], reibekuchen: [1.95, 0.36], wanne: [1.7, 0.5, true], sofa: [1.95, 0.62, true] };   // Breite, Sitzhöhe, liegt vor der Figur
  const flaecheGeo = new T.PlaneGeometry(1, 1);
  function figur() {
    const G = new T.Group(), mk = (o) => { const m = new T.Mesh(flaecheGeo, stoff({ transparent: true, depthWrite: false, side: T.DoubleSide }, { hell: 0.25 })); m.renderOrder = o; G.add(m); return m; }, schlitten = mk(3), pinguin = mk(4); sc.add(G);
    return {
      G, setzen(p, schl, bildname, { roll = 0, kipp = 0, stauch = 0, spiegel = false, dy = 0, gross = 1 } = {}) {
        const [b, sitz, vorn] = SITZ[schl], ts = tex[schl], tp = tex[bildname]; if (!ts || !tp) { G.visible = false; return; }
        G.visible = true; G.position.copy(p); G.position.y += dy; G.quaternion.copy(kam.quaternion); G.rotateZ(roll); G.scale.set((1 + stauch * 0.5) * gross, (1 - stauch) * gross, 1);
        if (schlitten.material.map !== ts) { schlitten.material.map = ts; schlitten.material.needsUpdate = true; } if (pinguin.material.map !== tp) { pinguin.material.map = tp; pinguin.material.needsUpdate = true; }
        const hs = b / masse[schl], hp = 1.95 * FIGUR_HOCH; schlitten.scale.set(b, hs, 1); schlitten.position.set(0, hs * 0.5 - 0.06, vorn ? 0.02 : 0); schlitten.rotation.z = -kipp; pinguin.scale.set(hp * (spiegel ? -1 : 1) * (masse[bildname] || 1), hp, 1); pinguin.position.set(0, sitz + hp * 0.5 - 0.16 - (vorn ? hs * 0.2 : 0), 0.01); schlitten.renderOrder = vorn ? 5 : 3;
      }, weg() { G.visible = false; }, deck(a) { schlitten.material.opacity = pinguin.material.opacity = a; }
    };
  }
  const held = figur(), jecke = [0, 1, 2, 3].map(figur), jeckSpur = [], heldSpur = spur('ringel', 0.085);
  const schwimmring = new T.Mesh((() => { const g = new T.TorusGeometry(1.0, 0.21, 10, 40), c = [], n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const w = Math.floor((Math.atan2(p.getY(i), p.getX(i)) / TAU + 0.5) * 12) % 2, f = lin(w ? '#ffffff' : '#ff6bb3').multiplyScalar(0.72 + 0.3 * n.getZ(i)); c.push(f.r, f.g, f.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; })(), stoff({ vertexColors: true })); schwimmring.visible = false; schwimmring.renderOrder = 5; sc.add(schwimmring);
  const landung = new T.Mesh(new T.RingGeometry(0.72, 1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd21c, transparent: true, opacity: 0.75, depthWrite: false, depthTest: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); landung.visible = false; landung.renderOrder = 2; sc.add(landung);

  // Omas Schal zwischen zwei Laternen
  const schalGeo = new T.BufferGeometry(); schalGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 2 * 3), 3)); { const uv = [], ix = []; for (let i = 0; i < 16; i++) { uv.push(0, i * 0.55, 1, i * 0.55); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } schalGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); schalGeo.setIndex(ix); }
  const schal = new T.Mesh(schalGeo, stoff({ map: (() => { const t = textur(leinwand(32, 64, (g) => { g.fillStyle = '#e02b2b'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#fff'; g.fillRect(0, 32, 32, 32); for (let y = 0; y < 64; y += 4) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(0, y, 32, 1.5); } }), { wiederholen: true }); return t; })(), side: T.DoubleSide }, { hell: 0.2 })); schal.frustumCulled = false; schal.renderOrder = 6; schal.visible = false; sc.add(schal);

  // ---------------------------------------------------------------- Laden
  const DING = { mann: [2.2, 40], baum: [2.9, 30], tonnen: [2.65, 40], roller: [2.05, 30], bake: [3.0, 40], saeule: [1.45, 30], 'auto-rot': [2.05, 20], 'auto-tuerkis': [2.1, 20], 'auto-taxi': [2.05, 20] }, AUTOS = ['auto-rot', 'auto-tuerkis', 'auto-taxi'];     // Breite in Metern
  const RAND = { laterne: 5.6, blitzer: 3.4, bude: 3.7, tanne: 6.4, gondel: 3.6, heinzel: 2.1 };                                                                                                                                                                    // Höhe in Metern
  const SACHEN = ['kam0', 'kam1', 'kam2', 'gold', 'strauss', 'schirm', 'seife', 'ring', 'schwein'], KAM = ['kam0', 'kam1', 'kam2', 'gold', 'strauss'], X = {}; let schatten, schein;
  const JECKSCHLITTEN = { clown: 'blech', gardist: 'reifen', biene: 'reibekuchen', cowboy: 'holz' };
  // in der Reihenfolge, in der sie auf der Strecke auftauchen
  const SPAETER = ['vorn_blitz', 'vorn_weg', 'vorn_jubel', ...E.JECKE.map((j) => `jeck_${j}-flug`), ...ALT, 'tor', 'bahn-seite', 'bahn-heck', 'martin', 'schloesser', 'gondel', 'rad'];
  function hausfarbe(n) {                                       // mittlerer Farbton der Fassade für den Hauskörper dahinter
    const q = tex[n].image, c = leinwand(8, 8, (g) => g.drawImage(q, q.width * 0.1, q.height * 0.45, q.width * 0.8, q.height * 0.3, 0, 0, 8, 8)).getContext('2d').getImageData(0, 0, 8, 8).data; let r = 0, gr = 0, b = 0;
    for (let i = 0; i < 256; i += 4) { r += c[i]; gr += c[i + 1]; b += c[i + 2]; } hausTon[n] = new T.Color(r / 16320, gr / 16320, b / 16320).convertSRGBToLinear(); letzteReihe = -999;
  }
  S.laden = async (fortschritt = () => {}, sofort = []) => {
    const opt = { himmel: { spiegeln: true }, schloesser: { wiederholen: true } }, spaet = SPAETER.filter((n) => FERTIG[n] && !sofort.includes(n)); for (const n of spaet) spaeter(n, opt[n], HAUS[n] && hausfarbe);
    const namen = [...new Set(['himmel', ...EHREN, 'dom', ...Object.keys(DING), ...Object.keys(RAND), ...SACHEN, 'helios', 'pflug', 'pitter_sitz', 'pitter_kurve', 'pitter_flug', 'pitter_bauch', 'pitter_purzel', 'pitter_blick', ...Object.values(JECKSCHLITTEN), ...E.JECKE.map((j) => `jeck_${j}-sitz`), ...SPAETER, ...sofort])].filter((n) => !spaet.includes(n)); let da = 0;
    await Promise.all(namen.map((n) => hole(n, opt[n]).then(() => fortschritt(++da / namen.length))));
    himmelMat.uniforms.map.value = tex.himmel;
    for (const n of Object.keys(HAUS)) {
      const g = new T.PlaneGeometry(1, 1); g.translate(0.5, 0.5, 0); const m = new T.InstancedMesh(g, stoff({ map: tex[n], alphaTest: 0.5, side: T.DoubleSide }, { glut: 1 }), 40); m.material.alphaToCoverage = true; m.frustumCulled = false; for (let i = 0; i < 40; i++) m.setColorAt(i, WEISS); m.count = 0; sc.add(m); hausSchwarm[n] = m;
      if (offen.has(n)) hausTon[n] = lin('#c9a58a'); else hausfarbe(n);
    }
    { const B = bauer(), e = (x, y, z) => new T.Vector3(x, y, z), D = new T.Color(0.62, 0.64, 0.74), H = new T.Color(0.8, 0.82, 0.9), O = new T.Color(1.9, 1.95, 2.05); B.viereck(e(0, 0, 0.04), e(0, 0, 1), e(0, 1, 1), e(0, 1, 0.04), D); B.viereck(e(1, 0, 0.04), e(1, 0, 1), e(1, 1, 1), e(1, 1, 0.04), H); B.viereck(e(0, 1, 0.04), e(1, 1, 0.04), e(1, 1, 1), e(0, 1, 1), O); const t = B.mesh(farbMat); koerper = new T.InstancedMesh(t.geometry, farbMat, 160); koerper.frustumCulled = false; for (let i = 0; i < 160; i++) koerper.setColorAt(i, WEISS); koerper.count = 0; sc.add(koerper);
      const W = bauer(); W.viereck(e(0, 0, 0), e(0, 0, 1), e(0, 1, 1), e(0, 1, 0), H); waende = new T.InstancedMesh(W.mesh(wandMat).geometry, wandMat, 24); waende.frustumCulled = false; for (let i = 0; i < 24; i++) waende.setColorAt(i, WEISS); waende.count = 0; sc.add(waende); }
    schatten = schwarm('fleck', 120, { mat: { transparent: true, alphaTest: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, mitte: true }); schatten.mesh.renderOrder = 1; schein = schwarm('schein', 12, { mat: { transparent: true, alphaTest: 0, depthWrite: false, blending: T.AdditiveBlending }, stil: { hell: 1 }, mitte: true });
    for (const n of Object.keys(DING)) X[n] = schwarm(n, DING[n][1]); for (const n of Object.keys(RAND)) X[n] = schwarm(n, n === 'tanne' ? 90 : 24, { stil: { glut: n === 'laterne' || n === 'bude' ? 1 : 0 } }); for (const n of SACHEN) X[n] = schwarm(n, KAM.includes(n) ? 70 : 6, { mitte: true, stil: { hell: 0.55 } });
    X.pflug = schwarm('pflug', 1); X.vorn_weg = schwarm('vorn_weg', 1);
    mats = { farbe: farbMat, bahnSeite: stoff({ map: tex['bahn-seite'], side: T.DoubleSide, alphaTest: 0.3 }, { glut: 1 }), bahnHeck: stoff({ map: tex['bahn-heck'], side: T.DoubleSide, alphaTest: 0.3 }, { glut: 1 }), tor: stoff({ map: tex.tor, alphaTest: 0.5, side: T.DoubleSide }, { glut: 1 }), torHinten: stoff({ map: tex.tor, alphaTest: 0.5, side: T.DoubleSide, color: 0x8890a4 }), schloesser: stoff({ map: tex.schloesser, alphaTest: 0.5, side: T.DoubleSide }), wasser: stoff({ map: wasserTex, side: T.DoubleSide }) };
    S.fertig = true;
  };
  S.nachladen = (namen) => Promise.all(namen.map((n) => hole(n)));

  // ---------------------------------------------------------------- Neue Strecke
  S.neueStrecke = (t) => { strecke = t; for (const m of stuecke.values()) { sc.remove(m); m.geometry.dispose(); } stuecke.clear(); hausAlle.clear(); dekoAlle.clear(); fernbild.length = 0; for (const k of [...teile.keys()]) teil(k, false); heldSpur.leer(); for (const j of jeckSpur) j && j.weg(); jeckSpur.length = 0; letzteReihe = -999; kamera.neu = true; fliegend.length = 0; };
  let letzteReihe = -999, domFern = null; const fliegend = [], dekoAlle = new Map();

  // Straßenrand: Laternen, Heinzelmännchen, Buden, Tannen
  function deko(nr) {
    if (dekoAlle.has(nr)) return dekoAlle.get(nr);
    const i = nr % 6, ab = Math.floor(nr / 6) * E.RUNDE + E.VEEDEL[i].ab, bis = ab + E.VEEDEL[i].lang, id = E.VEEDEL[i].id, r = E.zufall(strecke.seed * 17 + nr * 331), l = [], tor = strecke.tore.find((t) => t > ab && t < bis) || -99;
    if (mitHaeusern(id)) { let v = 1; for (let s = Math.max(ab, 14); s < bis; s += 23 + r() * 7) { v = -v; if (Math.abs(s - tor) > 8) l.push({ n: 'laterne', s, x: v * 8.35, g: 1 }); const q = r(); if (Math.abs(s - tor) > 12) { if (q < 0.34) l.push({ n: 'heinzel', s: s + 9, x: -v * 8.3, g: 0.9 + r() * 0.2 }); else if (q < (id === 'altstadt' ? 0.72 : 0.42)) l.push({ n: 'bude', s: s + 10, x: -v * 8.9, g: 1 }); else if (q < 0.8) l.push({ n: 'tanne', s: s + 12, x: v * 8.5, g: 0.5 + r() * 0.12 }); } } } else if (id !== 'bruecke') {
      for (let k = 0; k < (id === 'dom' ? 40 : 190); k++) { const v = r() < 0.5 ? -1 : 1, x = v * (12.5 + r() * r() * 73), s = ab + r() * (bis - ab); l.push({ n: 'tanne', s, x, g: Math.min(0.75 + r() * 0.75, 0.46 + (Math.abs(x) - 12.5) * 0.055 + r() * 0.16) }); }   // am Weg klein, damit keine den Blick verdeckt
      for (let s = ab + 12; s < bis; s += 26) { l.push({ n: 'laterne', s, x: 8.6 * (Math.floor(s / 26) % 2 ? 1 : -1), g: 1 }); if (r() < 0.5) l.push({ n: r() < 0.6 ? 'heinzel' : 'bude', s: s + 8, x: (r() < 0.5 ? -1 : 1) * 9.4, g: 1 }); }
    }
    dekoAlle.set(nr, l); return l;
  }

  // ---------------------------------------------------------------- Kamera
  const kamera = { neu: true, s: 0, x: 0, y: 0, weg: 6, zy: 0, zx: 0, a: 0, fov: 74, ruettel: 0 };
  S.ruetteln = (n) => { if (!S.ruhig) kamera.ruettel = Math.max(kamera.ruettel, n); };
  function kameraSetzen(st, ui, dt) {
    const k = kamera, w = k.neu ? 1 : 1 - Math.exp(-dt * 7), wl = k.neu ? 1 : 1 - Math.exp(-dt * 4.5), v = st.luft ? st.vh : st.u, hoch = st.y - strecke.h(st.s); k.weg = mix(k.weg, 5.7 + (st.luft ? 0.8 : 0) + v * 0.014 + klemm(hoch - 6, 0, 24) * 0.11, w);
    const s = st.s - (ui.zug || 0) * 0.42, cs = s - k.weg, vs = s + 13, boden = hoehe(cs, st.x * 0.8);
    k.x = mix(k.x, st.x * 0.8, w); const y = Math.max(boden + 2.35, mix(boden, st.y, 0.55) + 2.35 + Math.min(2.2, hoch * 0.18), st.y - 0.2); k.y = k.neu ? y : Math.max(mix(k.y, y, 1 - Math.exp(-dt * 13)), boden + 1.1);
    k.zy = mix(k.zy, mix(strecke.h(vs) + 0.9, st.y + 0.6 + strecke.m(st.s) * 6, 0.42), 1 - Math.exp(-dt * (k.neu ? 999 : 10))); k.zx = mix(k.zx, st.x * 0.62, wl);
    if (hoch > 2) k.zy = Math.max(k.zy, k.y + Math.tan(Math.atan2(st.y + 0.9 - k.y, k.weg) - (quer ? 0.18 : 0.3)) * (k.weg + 13));   // bei weiten Sprüngen bleibt Pitter im oberen Drittel
    P(cs, k.x, k.y, kam.position); P(vs, k.zx, k.zy, v3); const tempo = weich(17, 43, v); k.fov = mix(k.fov, (quer ? 54 : 74) + tempo * (quer ? 12 : 13) + (st.turbo ? 5 : 0), k.neu ? 1 : 1 - Math.exp(-dt * 3));
    if (k.ruettel > 0.01) { k.ruettel *= Math.exp(-dt * 7); kam.position.x += Math.sin(zeit * 61) * k.ruettel * 0.16; kam.position.y += Math.sin(zeit * 73) * k.ruettel * 0.2; }
    kam.up.set(0, 1, 0); kam.lookAt(v3); if (!S.ruhig) kam.rotateZ(klemm(-st.vx * 0.0065, -0.09, 0.09)); k.neu = false; if (Math.abs(kam.fov - k.fov) > 0.02) { kam.fov = k.fov; kam.updateProjectionMatrix(); }
  }
  function kameraVonVorn(st, t) {                               // Schlussbild: Blick zurück, der Räumdienst steht hinter Pitter
    const y = strecke.h(st.s); const q = st.s + (quer ? 7 : 9.4) - Math.min(t, 2) * 0.5; P(q, 1.1, Math.max(strecke.h(q) + 1.3, y + 0.4 + t * 0.1), kam.position); P(st.s - 3, quer ? (flach ? 4.9 : 2.6) * weich(0.8, 1.5, t) * -1 : -0.1, y + 1.9 - (quer ? 0 : 3.7 * weich(0.8, 1.5, t)), v3); kam.up.set(0, 1, 0); kam.lookAt(v3); kam.fov = quer ? 46 : 66; kam.updateProjectionMatrix(); kamera.neu = true;
  }

  // ---------------------------------------------------------------- Tageszeit mischen
  const za = [new T.Color(), new T.Color()];
  function tageszeit(s) { const o = E.ort(s), a = ZEITEN[o.runde % 4], b = ZEITEN[(o.runde + 1) % 4], t = o.id === 'rheinpark' ? weich(o.ab + 120, o.bis - 20, s) : 0; U.uTon.value.set(...a.ton.map((v, i) => mix(v, b.ton[i], t))); U.uGlut.value = mix(a.glut, b.glut, t); za[0].set(a.dunst); za[1].set(b.dunst); za[0].lerp(za[1], t); R.setClearColor(za[0]); sc.fog.color.copy(za[0]); U.uDunst.value.copy(za[0]).convertSRGBToLinear(); himmelMat.uniforms.oben.value.set(a.oben).lerp(za[1].set(b.oben), t); himmelMat.uniforms.mitte.value.set(a.mitte).lerp(za[1].set(b.mitte), t); himmelMat.uniforms.unten.value.set(a.unten).lerp(za[1].set(b.unten), t); himmelMat.uniforms.misch.value = mix(a.misch, b.misch, t); sterne.material.opacity = mix(a.sterne, b.sterne, t); sterne.visible = sterne.material.opacity > 0.02; }

  // ---------------------------------------------------------------- Ein Bild
  const pHeld = V(), pB = { y: 0, m: 0, auf: 0 };
  S.hoehe = (s, x) => hoehe(s, x); S.punkt = P; S.streu = streu; S.held = pHeld; S.jecke = jecke;
  S.wegfliegen = (d) => { const p = P(d.s, d.x, strecke.h(d.s)), l = strecke.lage(d.s), v = 12 + Math.random() * 6; fliegend.push({ d, p, v: new T.Vector3(Math.sin(l.a) * v + (Math.random() - 0.5) * 8, 7 + Math.random() * 3, -Math.cos(l.a) * v), dreh: 0, w: (Math.random() - 0.5) * 14, t: 0 }); };
  S.schweben = (k, st) => { if (typeof k.art === 'number') fliegend.push({ k, p: P(k.s, k.x, k.y), t: 0 }); };
  const bildVon = (d) => d.typ === 'auto' ? AUTOS[d.nr % 3] : d.typ;

  S.bild = (st, ui, dt) => {
    zeit += dt; const s = st.s, vonvorn = ui.schluss > 0; tageszeit(Math.max(0, s));
    if (vonvorn) kameraVonVorn(st, ui.schluss); else kameraSetzen(st, ui, dt);
    kam.getWorldDirection(v1); blick = Math.atan2(-v1.x, -v1.z); himmel.position.copy(kam.position); sterne.position.copy(kam.position);
    // Straße und Einzelstücke rund um den Spieler
    const n0 = Math.floor((s - HINTER) / STUECK), n1 = Math.floor((s + VOR) / STUECK); let neu = 0;
    for (const [n, m] of stuecke) if (n < n0 || n > n1) { sc.remove(m); m.geometry.dispose(); stuecke.delete(n); }
    for (let n = n0; n <= n1; n++) if (!stuecke.has(n) && (neu < 2 || kamera.neu || stuecke.size < 4)) { stuecke.set(n, stueckBauen(n)); neu++; }
    strecke.bis(s + VOR);
    strecke.bahnen.forEach((b, i) => teil('b' + i, b.b > s - 12 && b.a - b.rampe < s + VOR, () => bahnBauen(b))); strecke.schanzen.forEach((b, i) => teil('s' + i, b.b > s - 8 && b.a < s + VOR, () => schanzeBauen(b))); strecke.eis.forEach((e, i) => teil('e' + i, e.b > s - 8 && e.a < s + VOR, () => eisBauen(e))); strecke.tore.forEach((t, i) => teil('t' + i, t > s - 10 && t < s + VOR, () => torBauen(t)));
    const o = E.ort(Math.max(0, s)), rab = o.runde * E.RUNDE; let naechster = null;
    (ui.fahnen || []).forEach((f) => teil('f' + f.text, s > f.s - VOR && s < f.s + 9, () => bandBauen(f.s, f.text, f.farbe)));
    for (const r of [rab, rab + E.RUNDE]) {
      const ab = r + E.VEEDEL[4].ab, bis = ab + E.VEEDEL[4].lang; teil('br' + r, s > ab - VOR && s < bis + 30, () => brueckeBauen(ab, bis));
      for (const [i, id] of [[0, 'ehrenfeld'], [2, 'altstadt']]) { const l = LUECKE[id], q = r + E.VEEDEL[i].ab + l[1] + l[2] / 2; teil(id + r, s > q - 330 && s < q + 12, () => wahrzeichen(l[3], q, l[5], strecke.h(q) - 1, l[4], strecke.lage(q).a, 420)); }
      E.VEEDEL.forEach((w, i) => { const q = r + w.ab + 9; if (q > 20) teil('o' + r + '|' + i, s > q - 170 && s < q + 9, () => schildBauen(q, w.name, i % 2 ? -1 : 1)); });
      const rad = r + E.VEEDEL[5].ab + 210; teil('rad' + r, s > rad - 420 && s < rad + 10, () => wahrzeichen('rad', rad, -36, strecke.h(rad), 46, strecke.lage(rad).a, 500));
      const d = s > r + E.DOM - 1700 && s < r + E.DOM + 420 ? (strecke.h(r + E.DOM + 330), strecke.doeme.find((e) => e.s > r + E.DOM && e.s < r + E.DOM + 330)) : null; teil('dom' + r, !!d && d.kurs != null && s > d.s - 420, () => domBauen(d)); if (d && s < d.s) naechster = d;
    }
    // Solange der Dom noch weit weg ist, steht er klein im Dunst am Ende der Straße und wächst mit jedem Meter
    if (naechster && !vonvorn) {
      if (!domFern) { const fern = { value: 0 }; domFern = new T.Mesh(new T.PlaneGeometry(122 * masse.dom, 122).translate(0, 61, 0), stoff({ map: tex.dom, alphaTest: 0.4, fog: false, side: T.DoubleSide }, { fern })); domFern.material.alphaToCoverage = true; domFern.userData.fern = fern; sc.add(domFern); }
      const weit = naechster.s + 158 - s, f = s + 262, w = kamera.neu || !domFern.visible ? 1 : 1 - Math.exp(-dt * 1.6); P(f, 0, strecke.h(f) - 5, v1); domFern.position.lerp(v1, w); domFern.rotation.y = blick; domFern.scale.setScalar(klemm(430 / weit, 0.26, 0.9)); domFern.userData.fern.value = 0.42 + 0.58 * weich(naechster.s - 420, naechster.s - 330, s); domFern.visible = domFern.userData.fern.value < 0.99;
    } else if (domFern) domFern.visible = false;
    for (const m of fernbild) if (m.parent) m.userData.fern.value = klemm((m.position.distanceTo(kam.position) - 130) / m.userData.weit, 0, 1) ** 0.6 * 0.8;
    // Häuser
    if (Math.abs(s - letzteReihe) > 6) {
      letzteReihe = s; const zahl = {}; let kn = 0, wn = 0; for (const n in hausSchwarm) zahl[n] = 0;
      for (const nr of new Set([veedelNr(s - HINTER), veedelNr(s), veedelNr(s + 130), veedelNr(s + VOR)])) for (const h of haeuser(nr)) {
        if (h.s1 < s - HINTER || h.s0 > s + VOR - 6 || zahl[h.typ] >= 40) continue; const [a, b] = h.seite < 0 ? [h.s0, h.s1] : [h.s1, h.s0]; P(a, h.seite * HF, strecke.h(a) + 0.85, v1); P(b, h.seite * HF, strecke.h(b) + 0.85, v2); const q = strecke.lage((a + b) / 2).a, nx = Math.cos(q) * h.seite, nz = Math.sin(q) * h.seite, m = hausSchwarm[h.typ];
        M4.set(v2.x - v1.x, 0, nx, v1.x, v2.y - v1.y, h.h, 0, v1.y, v2.z - v1.z, 0, nz, v1.z, 0, 0, 0, 1); m.setMatrixAt(zahl[h.typ], M4); c1.set(h.ton).convertSRGBToLinear(); if (h.seite < 0) { c1.r *= 0.66; c1.g *= 0.75; c1.b *= 0.96; } m.setColorAt(zahl[h.typ]++, c1);
        if (kn < 160) { M4.elements[5] = h.h * 0.76; M4.elements[8] *= 8; M4.elements[10] *= 8; koerper.setMatrixAt(kn, M4); koerper.setColorAt(kn++, hausTon[h.typ]); }
        for (const e of [h.frei0 && h.s0 - 0.04, h.frei1 && h.s1 + 0.04]) if (e !== false && wn < 24) { P(e, h.seite * HF, strecke.h(e) + 0.85, v1); M4.elements[12] = v1.x; M4.elements[13] = v1.y; M4.elements[14] = v1.z; waende.setMatrixAt(wn, M4); waende.setColorAt(wn++, hausTon[h.typ]); }
      }
      for (const n in hausSchwarm) { const m = hausSchwarm[n]; m.count = zahl[n]; m.visible = zahl[n] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } waende.count = wn; waende.visible = wn > 0; waende.instanceMatrix.needsUpdate = true; waende.instanceColor.needsUpdate = true; koerper.count = kn; koerper.visible = kn > 0; koerper.instanceMatrix.needsUpdate = true; koerper.instanceColor.needsUpdate = true;
    }
    // Bilder in der Szene
    for (const n in X) X[n].an(); schatten.an(); schein.an();
    const boden = (q, x, b, l) => { P(q, x, hoehe(q, x) + 0.05, v2); schatten.flach(v2, b, l, strecke.m(q), strecke.lage(q).a); };
    for (const nr of new Set([veedelNr(s - 5), veedelNr(s + 130), veedelNr(s + 230)])) for (const d of deko(nr)) { if (d.s < s - 7 || d.s > s + 235) continue; const h = RAND[d.n] * d.g; P(d.s, d.x, hoehe(d.s, d.x) - 0.12, v1); X[d.n].dazu(v1, h * masse[d.n], h * (d.n === 'heinzel' ? 1 + 0.06 * Math.abs(Math.sin(zeit * 7 + d.s)) : 1)); if (d.s < s + 90 && d.n !== 'laterne') boden(d.s, d.x, h * masse[d.n] * 1.1, 1.6); }
    if (o.id === 'rheinpark' || o.id === 'bruecke') { const q = (Math.floor(s / E.RUNDE) * E.RUNDE) + E.VEEDEL[5].ab + 70; for (let i = 0; i < 4; i++) { const x = ((zeit * 3 + i * 32) % 128) - 64; P(q, x, strecke.h(q) + 19 + Math.sin(x * 0.03) * 2 - RAND.gondel, v1); X.gondel.dazu(v1, RAND.gondel * masse.gondel, RAND.gondel); } }
    strecke.blitzer.forEach((b) => { if (b.s > s - 7 && b.s < s + 220) { P(b.s, b.x, hoehe(b.s, b.x) - 0.1, v1); X.blitzer.dazu(v1, RAND.blitzer * masse.blitzer, RAND.blitzer); } });
    const D = strecke.dinge; for (let i = st.iD; i < D.length; i++) { const d = D[i]; if (d.s > s + 235) break; if (d.um || d.typ === 'torwand' || d.s < s - 7 || vonvorn && d.s < s + 9) continue; const n = bildVon(d); P(d.s, d.x, hoehe(d.s, d.x) - 0.06, v1); if (d.typ === 'tanne') X.tanne.dazu(v1, 4.8 * masse.tanne, 4.8); else X[n].dazu(v1, DING[n][0], DING[n][0] / masse[n]); if (d.s < s + 110) boden(d.s, d.x, d.w * 2.7, d.l * 2 + 1.1); }
    const K = strecke.kamelle; for (let i = st.iK; i < K.length; i++) { const k = K[i]; if (k.s > s + 150) break; if (k.weg || vonvorn || k.s < s - 1) continue; const ex = typeof k.art === 'string', n = ex ? k.art : KAM[k.art], g = ex ? 1.7 : k.art >= 3 ? 1.2 : 0.86; P(k.s, k.x, k.y + 0.12 + Math.sin(zeit * 4 + k.s) * 0.09, v1); { const q = masse[n]; X[n].dazu(v1, g * Math.min(1, q), g / Math.max(1, q), Math.sin(zeit * 3 + k.s * 1.3) * 0.28); } if (ex || k.art === 3) schein.dazu(v1, 3.1 + Math.sin(zeit * 5) * 0.3, 3.1); }
    // Fliegendes: umgefahrene Sachen und Kamelle auf dem Weg zum Schirm
    for (let i = fliegend.length - 1; i >= 0; i--) { const f = fliegend[i]; f.t += dt; if (f.k) { v1.copy(f.p).lerp(pHeld, Math.min(1, f.t / 0.2)); v1.y += 0.9; if (f.t > 0.2) { fliegend.splice(i, 1); continue; } X[KAM[f.k.art]].dazu(v1, 0.8, 0.8 / Math.max(1, masse[KAM[f.k.art]]), f.t * 20); } else { f.v.y -= 20 * dt; f.p.addScaledVector(f.v, dt); f.dreh += f.w * dt; if (f.t > 1.5) { fliegend.splice(i, 1); continue; } const n = bildVon(f.d); if (f.d.typ === 'tanne') X.tanne.dazu(f.p, 5.4 * masse.tanne, 5.4, f.dreh * 0.4); else X[n].dazu(f.p, DING[n][0], DING[n][0] / masse[n], f.dreh); } }

    // Spieler
    P(s - (ui.zug || 0), st.x, st.y - (ui.zug ? strecke.h(s) - strecke.h(s - ui.zug) : 0), pHeld); const auf = strecke.boden(s, st.x, pB).y, hoch = st.y - auf;
    if (vonvorn) { held.weg(); heldSpur.zeichnen(); schwimmring.visible = landung.visible = schal.visible = false; P(s, 0, strecke.h(s) - 0.1, v1); X.vorn_weg.dazu(v1, 2.7 * masse.vorn_weg, 2.7 * (1 + 0.02 * Math.sin(zeit * 9))); P(s - 4.4, -0.2, strecke.h(s - 4.4) - 0.2, v1); X.pflug.dazu(v1, 6.6, 6.6 / masse.pflug * (1 + 0.008 * Math.sin(zeit * 31))); } else {
      const nah = E.abstand(st), P0 = ui.figur === 'pitter'; let n = 'sitz', roll = klemm(-st.vx * 0.035, -0.42, 0.42), spiegel = false, dreh = 0;
      if (st.purzel > 0) { n = 'purzel'; dreh = st.purzel * 9; } else if (st.luft && st.tLuft > 0.1) { n = st.tauch ? 'bauch' : 'flug'; if (st.salto) dreh = -st.salto * TAU; roll *= 0.6; } else if (Math.abs(st.vx) > 4.5) { n = 'kurve'; spiegel = st.vx > 0; roll *= 0.45; } else if (nah < 24 && st.phase === 'fahrt' && zeit % 2.4 < 1.3) n = 'blick';
      const name = P0 ? 'pitter_' + n : `jeck_${ui.figur}-${n === 'flug' || n === 'purzel' ? 'flug' : 'sitz'}`; if (!P0 && n === 'kurve') roll *= 2;
      held.setzen(pHeld, ui.schlitten, name, { roll: roll + dreh, spiegel, stauch: ui.stauch || 0, dy: st.luft ? 0 : Math.sin(zeit * 31) * 0.012 * Math.min(1, st.u / 20) }); held.deck(st.schutz > 0 && st.purzel <= 0 && zeit % 0.2 < 0.09 ? 0.45 : 1);
      heldSpur.dazu(s, st.x, auf, st.luft && hoch > 0.12, 0.5); heldSpur.zeichnen(); schwimmring.visible = !!st.ring; if (st.ring) { schwimmring.position.copy(pHeld); schwimmring.position.y += 0.26; schwimmring.rotation.set(-Math.PI / 2 + Math.atan(pB.m), 0, 0); schwimmring.scale.setScalar(1.12 + 0.02 * Math.sin(zeit * 9)); }
      P(s, st.x, auf + 0.06, v2); const gr = klemm(1 - hoch * 0.05, 0.45, 1); schatten.flach(v2, 2.3 * gr, 2.0 * gr, pB.m, strecke.lage(s).a);
      if (st.schirm > 0) { v1.copy(pHeld); v1.y += 2.75; X.schirm.dazu(v1, 1.7 * masse.schirm, 1.7, Math.sin(zeit * 8) * 0.12); }
      // Landekreis: gelb am Hang, orange in der Senke
      landung.visible = st.luft && ui.ziel && st.vy < 6 && hoch > 1; if (landung.visible) { P(ui.ziel.s, st.x, strecke.h(ui.ziel.s) + 0.12, landung.position); landung.rotation.set(0, 0, 0); landung.rotation.order = 'YXZ'; landung.rotation.y = -strecke.lage(ui.ziel.s).a; landung.rotation.x = Math.atan(strecke.m(ui.ziel.s)); landung.material.color.set(ui.ziel.m < -0.2 ? 0xffd21c : 0xff6a2a); const q = 1.15 + Math.sin(zeit * 11) * 0.12; landung.scale.set(q, 1, q); }
      schal.visible = st.phase === 'start' || ui.schalT > 0; if (schal.visible) schalZeichnen(st, ui);
    }
    jecke.forEach((f, i) => { const j = st.jecke[i]; if (!j || j.s < s - 9 || j.s > s + 200 || vonvorn && j.s < s) { f.weg(); if (!j && jeckSpur[i]) { jeckSpur[i].weg(); jeckSpur[i] = null; } return; } P(j.s, j.x, j.y, v1); const y = strecke.h(j.s); f.setzen(v1, JECKSCHLITTEN[j.art], `jeck_${j.art}-${(j.luft && j.y - y > 0.5 || j.purzel) && !offen.has(`jeck_${j.art}-flug`) ? 'flug' : 'sitz'}`, { roll: klemm(-j.vx * 0.05, -0.4, 0.4) + j.purzel * 6 }); P(j.s, j.x, y + 0.06, v2); schatten.flach(v2, 2.1, 1.9, strecke.m(j.s), strecke.lage(j.s).a); if (!jeckSpur[i] || jeckSpur[i].wer !== j) { if (jeckSpur[i]) jeckSpur[i].weg(); jeckSpur[i] = spur(j.art, 0.03 + i * 0.013); jeckSpur[i].wer = j; } jeckSpur[i].dazu(j.s, j.x, y, j.luft, 0.46); jeckSpur[i].zeichnen(); });
    for (const n in X) X[n].aus(); schatten.aus(); schein.aus(); eisTex.offset.y = -zeit * 1.3 % 1;
    // Teilchen
    for (let i = 0; i < TN; i++) { if (tL[i] <= 0) continue; if ((tL[i] -= dt) <= 0) { tPos[i * 3 + 1] = -9999; continue; } tV[i * 3 + 1] -= tG[i] * dt; for (let k = 0; k < 3; k++) tPos[i * 3 + k] += tV[i * 3 + k] * dt; } tGeo.attributes.position.needsUpdate = true; tGeo.attributes.color.needsUpdate = true;
    const v = vonvorn || st.phase === 'start' ? 0 : st.luft ? st.vh : st.u, strich = 0.012 + v * 0.0011; for (let i = 0; i < FN; i++) { const q = i * 3; fOrt[q + 2] += (v * 0.9 + 1.5) * dt; fOrt[q + 1] -= 1.6 * dt; fOrt[q] += Math.sin(zeit + i) * dt; if (fOrt[q + 2] > -1 || fOrt[q + 1] < -9) { fOrt[q] = Math.random() * 40 - 20; fOrt[q + 1] = Math.random() * 26 - 8; fOrt[q + 2] = -28 - Math.random() * 20; } const z = 1 + v * strich / Math.max(6, -fOrt[q + 2]) * 1.6; fPos.set([fOrt[q], fOrt[q + 1], fOrt[q + 2], fOrt[q] * z, fOrt[q + 1] * z - 0.05, fOrt[q + 2] - 0.02 - v * 0.012], i * 6); } fGeo.attributes.position.needsUpdate = true;
    R.render(sc, kam);
  };
  function schalZeichnen(st, ui) {
    const a = E.ANFANG + 1.1, q = schalGeo.attributes.position, l = P(a, -3.1, strecke.h(a) + 1.75, V()), r = P(a, 3.1, strecke.h(a) + 1.75, V()), los = st.phase !== 'start', m = los ? P(a + 1.6 * Math.sin(ui.schalT * 22) * ui.schalT, 0, strecke.h(a) + 1.4, V()) : V().copy(pHeld).add(v1.set(Math.sin(kam.rotation.y) * 0.3, 0.95, Math.cos(kam.rotation.y) * 0.3)); const c = Math.cos(blick) * 0.62, w = -Math.sin(blick) * 0.62, ml = los ? m : V().set(m.x - c, m.y, m.z - w), mr = los ? m : V().set(m.x + c, m.y, m.z + w);
    const weg = [l, ml, mr, r]; for (let i = 0; i < 16; i++) { const t = i / 15 * 3, k = Math.min(2, Math.floor(t)), f = t - k, x = v2.copy(weg[k]).lerp(weg[k + 1], f); q.setXYZ(i * 2, x.x, x.y + 0.26, x.z); q.setXYZ(i * 2 + 1, x.x, x.y - 0.26, x.z); } q.needsUpdate = true;
  }
  const model = new T.Mesh(flaecheGeo, stoff({ transparent: true, depthWrite: false, side: T.DoubleSide }, { hell: 0.3 })); model.visible = false; model.renderOrder = 4; sc.add(model); const model2 = new T.Mesh(flaecheGeo, stoff({ transparent: true, depthWrite: false, side: T.DoubleSide }, { hell: 0.3 })); model2.visible = false; model2.renderOrder = 5; sc.add(model2);
  S.foto = (st, ui, b, h) => {
    const vorn = ui.figur === 'pitter', name = ui.schlitten === 'holz' ? 'vorn_blitz' : 'vorn_jubel', alt = { p: kam.position.clone(), q: kam.quaternion.clone(), f: kam.fov, a: kam.aspect }, y = st.y, zeigen = [held.G, landung, schwimmring, schal, flocken, teilchen, heldSpur.mesh], war = zeigen.map((o) => o.visible);
    if (vorn && (!tex[name] || offen.has(name))) return null; const d = vorn ? 4.3 : -4.6, q = st.s + d, qx = st.x * 0.75 + (vorn ? 0.7 : 0.4); P(q, qx, Math.max(hoehe(q, qx) + 0.75, vorn ? y + 0.3 : y + 1.3), kam.position); P(st.s, st.x, y + (vorn ? 1.75 : 1.2), v3); kam.up.set(0, 1, 0); kam.lookAt(v3); kam.rotateZ(-0.05); kam.fov = 66; kam.aspect = b / h; kam.updateProjectionMatrix(); kam.updateMatrixWorld(true); himmel.position.copy(kam.position);
    zeigen.forEach((o) => { o.visible = false; }); held.G.visible = !vorn; if (!vorn) { held.deck(1); held.G.quaternion.copy(kam.quaternion); }
    if (vorn) { const g = name === 'vorn_blitz' ? 2.7 : 2.3, hebe = name === 'vorn_blitz' ? 0 : 0.35; model.material.map = tex[name]; model.material.needsUpdate = true; model.scale.set(g * masse[name], g, 1); P(st.s, st.x, y + g / 2 + 0.06 + hebe, model.position); model.quaternion.copy(kam.quaternion); model.rotateZ(0.09); model.visible = true; if (hebe && tex[ui.schlitten]) { const [w] = SITZ[ui.schlitten], hs = w / masse[ui.schlitten]; model2.material.map = tex[ui.schlitten]; model2.material.needsUpdate = true; model2.scale.set(w, hs, 1); P(st.s + 0.3, st.x, y + hs * 0.45, model2.position); model2.quaternion.copy(model.quaternion); model2.visible = true; } }
    const ziel = new T.WebGLRenderTarget(b, h, { encoding: T.sRGBEncoding }), roh = new Uint8Array(b * h * 4), c = leinwand(b, h, () => {}), g = c.getContext('2d'); let bild = null;
    try { R.setRenderTarget(ziel); R.clear(); R.render(sc, kam); R.readRenderTargetPixels(ziel, 0, 0, b, h, roh); const im = g.createImageData(b, h); for (let z = 0; z < h; z++) im.data.set(roh.subarray((h - 1 - z) * b * 4, (h - z) * b * 4), z * b * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); bild = c; } catch { bild = null; }
    R.setRenderTarget(null); ziel.dispose(); model.visible = model2.visible = false; zeigen.forEach((o, i) => { o.visible = war[i]; }); kam.position.copy(alt.p); kam.quaternion.copy(alt.q); kam.fov = alt.f; kam.aspect = alt.a; kam.updateProjectionMatrix(); return bild;
  };
  S.spurArt = (a) => heldSpur.art(a);
  S.groesse = () => { const w = window.innerWidth, h = window.innerHeight; quer = w > h * 0.95; flach = w > h * 1.9; R.setPixelRatio(dpr); R.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); kamera.neu = true; };
  S.gemuetlich = () => { if (dpr <= 1) return false; dpr = Math.max(1, dpr - 0.35); R.setPixelRatio(dpr); R.setSize(window.innerWidth, window.innerHeight, false); return true; };   // langsames Gerät: weniger Bildpunkte
  S.aufrufe = () => R.info.render.calls; S.kameraNeu = () => { kamera.neu = true; };
  S.groesse(); return S;
}
