// Hitzköpfe – Prüfung ohne Browser: Regeln, Brettanordnung, Computer, Dauer einer Partie, Ablauf am Tisch (offene Runde, Freunde, Aussetzer, Nachrücken).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as R from '../public/spiele/hitzkoepfe/regeln.js';
import { anordnung, luft, FARBE } from '../public/spiele/hitzkoepfe/brett.js';
import { lage, obenauf, sichtbar } from '../public/spiele/hitzkoepfe/wuerfel.js';
import { SPRUCH } from '../public/spiele/hitzkoepfe/sprueche.js';

const ORT = new URL('../public/spiele/hitzkoepfe/', import.meta.url), lies = (p) => readFileSync(new URL(p, ORT), 'utf8');
const wuerfler = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const GROESSEN = [4, 6, 8, 10], { ZEIT } = R;
const spiel = (n, pos, l = 'lang') => { const G = R.neuesSpiel(n, l); for (const [p, q] of Object.entries(pos)) G.pos[p] = [...q]; return G; };

// ---------------------------------------------------------------- Regeln
test('Tische: Startfelder, Wege und Häuser passen zusammen', () => {
  for (const n of GROESSEN) {
    const G = R.neuesSpiel(n), T = R.TISCHE[n], starts = Array.from({ length: n }, (_, p) => R.feld(G, p, 0)), enden = Array.from({ length: n }, (_, p) => R.feld(G, p, G.weg - 1));
    assert.equal(new Set(starts).size, n); assert.equal(new Set(enden).size, n); assert.ok(enden.every((f) => !starts.includes(f)), 'Vor keinem Haus liegt ein Startfeld'); assert.ok(G.weg <= G.ring);
    assert.deepEqual(G.pos, Array.from({ length: n }, () => [0, ...Array(T.k.lang - 1).fill(-1)]), 'Eine Figur steht schon draußen'); assert.equal(R.neuesSpiel(n, 'kurz').k, 2);
    for (let p = 0; p < n; p++) assert.ok([...Array(n).keys()].some((o) => o !== p && Array.from({ length: G.weg }, (_, q) => R.feld(G, o, q)).includes(R.feld(G, p, 3))), 'Jeder begegnet jemandem');
  }
  assert.equal(R.TISCHE[4].weg, R.TISCHE[4].s * 4, 'Zu viert geht es einmal ganz herum');
});
test('Züge: Sechs bringt heraus, Startfeld räumen, eigene Figuren blockieren, im Haus wird nicht gesprungen', () => {
  let G = spiel(4, { 0: [5, -1, -1, 20] }); assert.deepEqual(R.zuege(G, 0, 6).map((z) => [z.k, z.nach]), [[1, 0]], 'Mit einer 6 muss eine Figur heraus'); assert.deepEqual(R.zuege(G, 0, 3).map((z) => z.k), [0, 3]);
  G = spiel(4, { 0: [0, 5, -1, -1] }); assert.deepEqual(R.zuege(G, 0, 6).map((z) => z.k), [0], 'Start besetzt: erst wegziehen'); assert.deepEqual(R.zuege(G, 0, 2).map((z) => z.k), [0], 'Startfeld räumen geht vor'); assert.deepEqual(R.zuege(G, 0, 5).map((z) => z.k), [1], 'Startfigur blockiert, dann darf die andere');
  G = spiel(4, { 0: [0, 5, 12, 20] }); assert.equal(R.zuege(G, 0, 2).length, 4, 'Ohne Wartende ist das Startfeld frei wählbar');
  G = spiel(4, { 0: [38, 41, 43, 20] }); assert.deepEqual(R.zuege(G, 0, 2).map((z) => [z.k, z.nach]), [[0, 40], [3, 22]], 'ins erste Hausfeld'); assert.deepEqual(R.zuege(G, 0, 4).map((z) => z.k), [3], 'nicht über die eigene Figur im Haus springen'); assert.deepEqual(R.zuege(G, 0, 1).map((z) => z.k), [0, 1, 3], 'im Haus nachrücken');
  G = spiel(4, { 0: [36, 41, 42, 43] }); assert.deepEqual([4, 5, 6].map((w) => R.zuege(G, 0, w).length), [1, 0, 0], 'nur genau ins freie Feld, nie darüber hinaus');
});
test('Rauswurf: genau treffen, nie im Haus, auch auf dem Startfeld', () => {
  const G = spiel(4, { 0: [3, -1, -1, -1], 1: [37, 41, -1, -1] }); assert.equal(R.feld(G, 0, 3) + 4, R.feld(G, 1, 37)); const z = R.zuege(G, 0, 4)[0]; assert.deepEqual(z.raus, [1, 0]); assert.equal(R.zuege(G, 0, 3)[0].raus, null);
  R.ziehe(G, 0, z); assert.equal(G.pos[1][0], -1); assert.equal(G.pos[1][1], 41); assert.deepEqual([G.raus[0], G.geflogen[1]], [1, 1]);
  const H = spiel(4, { 0: [-1, -1, -1, -1], 2: [20, -1, -1, -1] }); assert.equal(R.feld(H, 2, 20), R.feld(H, 0, 0)); assert.deepEqual(R.zuege(H, 0, 6)[0].raus, [2, 0], 'Wer auf einem fremden Startfeld steht, fliegt');
  const F = spiel(6, { 0: [28, 29, -1], 3: [5, -1, -1] }); assert.ok(R.zuege(F, 0, 2).every((x) => !x.raus)); const S = spiel(4, { 0: [40, 41, 42, 39] }); R.ziehe(S, 0, { k: 3, von: 39, nach: 43 }); assert.equal(S.sieger, 0); assert.equal(R.rangliste(S)[0], 0);
});

// ---------------------------------------------------------------- Brett
test('Brett: Auf jedem Bildschirm berühren sich keine Felder, Wege hängen zusammen, Häuser schließen an', () => {
  for (const n of GROESSEN) for (const k of new Set(Object.values(R.TISCHE[n].k))) for (const [w, h] of [[350, 330], [335, 470], [365, 540], [380, 640], [460, 344], [960, 700], [1500, 900]]) {
    const g = anordnung(n, k, w, h), T = R.TISCHE[n], l = luft(g), wo = `${n} Spieler, ${k} Figuren, ${w}x${h}`; assert.equal(g.ring.length, n * T.s, wo); assert.equal(g.haus.length, n); assert.ok(g.haus.every((x) => x.length === k)); assert.ok(g.basis.every((x) => x.plaetze.length === k));
    assert.ok(l.felder > 0.02, `Felder zu eng ${l.felder.toFixed(3)}: ${wo}`); assert.ok(l.basis > -0.04, `Startplätze zu eng ${l.basis.toFixed(3)}: ${wo}`);
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / g.p; g.ring.forEach((q, i) => { const x = d(q, g.ring[(i + 1) % g.ring.length]); assert.ok(x < 1.65, `Lücke im Weg ${x.toFixed(2)}: ${wo}`); });
    for (let v = 0; v < n; v++) { const vor = g.ring[(v * T.s + T.weg - 1) % g.ring.length]; assert.ok(d(vor, g.haus[v][0]) < 1.5, `Haus ${v} hängt am falschen Feld: ${wo}`); assert.ok(d(g.basis[v], g.ring[v * T.s]) < (n === 4 ? 3.1 : 2.8), `Startplatz ${v} liegt weit weg: ${wo}`); }
    for (const q of [...g.ring, ...g.haus.flat()]) assert.ok(Math.abs(q.x) + g.r <= w / 2 + 1 && Math.abs(q.y) + g.r <= h / 2 + 1, `Feld ragt heraus: ${wo}`);
    if (Math.min(w, h) > 340) assert.ok(g.p >= (n === 4 ? 28 : 21), `Felder zu klein (${g.p.toFixed(1)} px): ${wo}`); assert.equal(g.teller.length, T.becher); assert.ok(g.basis[0].y > 0 && Math.abs(g.basis[0].x) < w * 0.42, 'Ich sitze unten');
  }
});

// ---------------------------------------------------------------- Ganze Partien: Computer allein und Menschen mit Bedenkzeit
function partie(n, laenge, leute, rnd) {
  R.setzeZufall(rnd); let now = 0; const T = R.neuerTisch({ art: 'freunde', n, laenge }, now); for (let i = 0; i < leute; i++) R.betritt(T, {}, now).da = true; R.starte(T, now); const plan = new Map(); let raus = 0, auto = 0;
  while (T.phase === 'laeuft' || T.phase === 'schluss') {
    for (const e of T.ev) { if (e.a === 'zug' && e.raus) raus++; if (e.a === 'auto') auto++; } T.ev = []; let t = R.naechster(T);
    for (const [c, b] of T.G.becher.entries()) {
      const s = T.sitze[b.p]; if (s.npc || b.ph !== 'wurf' && b.ph !== 'zug') continue; const id = c + b.ph + b.ab; if (!plan.has(id)) plan.set(id, b.ab + (b.ph === 'wurf' ? 700 + rnd() * 1800 : 900 + rnd() * 2600)); const m = plan.get(id); if (m > now) { t = Math.min(t, m); continue; }
      plan.set(id, 1e15); R.nachricht(T, b.p, b.ph === 'wurf' ? { type: 'wurf' } : { type: 'zug', k: b.opt[Math.floor(rnd() * b.opt.length)] }, now); t = now;
    }
    now = Math.max(now, t); for (const s of T.sitze) s.gesehen = now; R.schritt(T, now); assert.ok(now < 4 * 3600e3, 'Partie endet nicht');
    for (const [p, l] of T.G.pos.entries()) { const f = l.filter((q) => q >= 0); assert.equal(new Set(f).size, f.length, 'zwei eigene Figuren auf einem Feld'); assert.ok(l.every((q) => q < T.G.weg + T.G.k)); if (p) for (const q of f) if (q < T.G.weg) for (let o = 0; o < p; o++) assert.ok(!T.G.pos[o].some((r) => r >= 0 && r < T.G.weg && R.feld(T.G, o, r) === R.feld(T.G, p, q)), 'zwei Figuren auf einem Feld'); }
  }
  R.setzeZufall(null); return { min: now / 60000, raus, auto, T };
}
test('Partien enden immer, dauern so lange wie angekündigt und werfen genug raus', () => {
  const min = Function('return ' + lies('game.js').match(/const MIN = (\{.*?\});/)[1])(), rnd = wuerfler(77);
  for (const n of GROESSEN) for (const l of ['kurz', 'lang']) {
    const L = Array.from({ length: 40 }, (_, i) => partie(n, l, i % 2 ? n : 1, rnd)), m = L.map((x) => x.min).sort((a, b) => a - b)[20], r = L.reduce((a, x) => a + x.raus, 0) / 40;
    assert.ok(m > min[l][n] * 0.6 && m < min[l][n] * 1.5, `${n} ${l}: angekündigt ${min[l][n]} Min., gemessen ${m.toFixed(1)}`); assert.ok(r >= (l === 'kurz' ? 2 : 5), `${n} ${l}: nur ${r.toFixed(1)} Rauswürfe`); assert.ok(L.every((x) => !x.auto), 'Wer in Ruhe spielt, wird nie abgelöst');
    for (const { T } of L) { assert.equal(T.phase, 'ende'); assert.equal(T.rang.length, n); assert.equal(T.rang[0], T.G.sieger); assert.ok(R.fertig(T.G, T.rang[0])); }
  }
});
test('Würfel ist fair', () => { const z = Array(7).fill(0), T = R.neuerTisch({ art: 'allein', n: 4 }, 0); R.betritt(T, {}, 0).da = true; let now = 0; R.starte(T, now); for (let i = 0; i < 60000 && z.reduce((a, b) => a + b) < 12000; i++) { now = Math.max(now + 1, R.naechster(T)); R.schritt(T, now); for (const e of T.ev.splice(0)) if (e.a === 'wurf') z[e.w]++; if (T.phase === 'ende') R.starte(T, now); } for (const x of z.slice(1)) assert.ok(Math.abs(x / 12000 - 1 / 6) < 0.018, z.join(' ')); });
test('Würfel: Die gewürfelte Zahl liegt oben, ist die größte Fläche und liegt fast gerade', () => {
  for (let w = 1; w <= 6; w++) for (let v = 0; v < 4; v++) for (const s of [-0.085, 0, 0.085]) {
    const M = lage(w, v, s), f = sichtbar(M), oben = f.find((x) => x.w === w); assert.equal(obenauf(M), w); assert.ok(oben.n[2] > 0.999); assert.ok(f.every((x) => x === oben || x.flaeche < oben.flaeche * 0.45), `${w} geht neben den Seiten unter`); assert.ok(f.length <= 3 && f.every((x) => x === oben || x.w !== 7 - w), 'Gegenseite sichtbar');
    const kante = Math.atan2(oben.u[1], oben.u[0]) / Math.PI * 180, schief = Math.abs(kante - Math.round(kante / 90) * 90); assert.ok(schief <= 5, `${schief.toFixed(1)} Grad schief`);
  }
  assert.match(lies('wuerfel.js'), /\(Math\.random\(\) - 0\.5\) \* 0\.17\)/, 'Drehung beim Liegenbleiben passt zur Prüfung');
});
test('Computer jagt, wenn er kann, und rettet Figuren ins Haus', () => {
  R.setzeZufall(wuerfler(5)); let jagt = 0, heim = 0; const G = spiel(4, { 0: [3, 20, -1, -1], 1: [37, -1, -1, -1] }), l = R.zuege(G, 0, 4), H = spiel(4, { 0: [38, 10, -1, -1] }), m = R.zuege(H, 0, 3);
  for (let i = 0; i < 400; i++) { const f = R.FIGUREN[i % 10]; if (R.waehle(G, 0, l, f).raus) jagt++; if (R.waehle(H, 0, m, f).k === 0) heim++; } R.setzeZufall(null); assert.ok(jagt > 340, 'jagt ' + jagt); assert.ok(heim > 340, 'heim ' + heim);
});

// ---------------------------------------------------------------- Tisch
const leute = (T, now, ...l) => l.map((w) => { const s = R.betritt(T, w, now); if (s) s.da = true; return s; }), platz = (T, s) => T.sitze.indexOf(s);
test('Offene Runde: 30 Sekunden ab dem letzten Neuen, dann füllen Computer auf', () => {
  const T = R.neuerTisch({ art: 'offen', n: 6 }, 0), [a] = leute(T, 0, { figur: 'rot', name: 'Geheim' }); assert.equal(T.laenge, 'kurz'); assert.equal(a.name, '', 'Fremde sehen keinen Namen'); R.schritt(T, 20000); assert.equal(T.phase, 'warten');
  const [b] = leute(T, 20000, { figur: 'rot' }); assert.notEqual(b.figur, 'rot'); assert.equal(R.nachricht(T, 0, { type: 'start' }, 21000), false, 'zu zweit wird gewartet'); R.schritt(T, 49900); assert.equal(T.phase, 'warten'); R.schritt(T, 50001); assert.equal(T.phase, 'laeuft'); assert.equal(T.sitze.length, 6); assert.equal(T.sitze.filter((s) => s.npc).length, 4); assert.equal(new Set(T.sitze.map((s) => s.figur)).size, 6);
  const [c] = leute(T, 60000, {}); assert.equal(T.ev.at(-1).a, 'neu'); assert.equal(T.sitze.filter((s) => s.npc).length, 3); assert.ok(T.sitze.includes(c)); assert.ok(!JSON.stringify(R.sicht(T, platz(T, c), 60000)).includes(a.secret));
  const V = R.neuerTisch({ art: 'offen', n: 4 }, 0); leute(V, 0, {}, {}, {}, {}); assert.equal(R.betritt(V, {}, 10), null); R.schritt(V, ZEIT.voll + 1); assert.equal(V.phase, 'laeuft'); assert.equal(R.betritt(V, {}, 5000), null, 'Voll ist voll');
  const E = R.neuerTisch({ art: 'offen', n: 8 }, 0); leute(E, 0, {}); assert.equal(R.nachricht(E, 0, { type: 'start' }, 500), true); assert.equal(E.phase, 'laeuft', 'Wer allein wartet, darf sofort los'); assert.equal(E.G.becher.length, 2); assert.equal(Math.abs(E.G.becher[0].p - E.G.becher[1].p), 4);
});
test('Freunde: Nur der Gastgeber startet, geht er, übernimmt der Nächste; Revanche, wenn alle wollen', () => {
  const T = R.neuerTisch({ art: 'freunde', n: 4, laenge: 'kurz' }, 0), [a, b] = leute(T, 0, { figur: 'blau', name: '  Mia <b>  ' }, { figur: 'blau', name: 'Papa' }); assert.equal(a.name, 'Mia b'); assert.equal(R.sicht(T, 1, 0).wirt, 0); assert.equal(R.nachricht(T, 1, { type: 'start' }, 10), false);
  assert.equal(R.nachricht(T, 1, { type: 'figur', f: 'pink' }, 10), true); assert.equal(b.figur, 'pink'); assert.equal(R.nachricht(T, 1, { type: 'figur', f: 'blau' }, 10), false); R.nachricht(T, 0, { type: 'weg' }, 20); assert.equal(T.sitze.length, 1); assert.equal(R.sicht(T, 0, 20).wirt, 0);
  const [c] = leute(T, 30, { name: 'Oma' }); assert.equal(R.nachricht(T, 0, { type: 'start' }, 40), true); T.G.pos[platz(T, b)] = [41, 38]; T.G.becher[0] = { p: platz(T, b), ph: 'zug', ab: 100, bis: 9e9, w: 2, v: 0, opt: [1] }; assert.equal(R.nachricht(T, platz(T, b), { type: 'zug', k: 1 }, 200), true); assert.equal(T.phase, 'schluss'); assert.equal(T.ev.at(-1).a, 'sieg');
  R.schritt(T, 5000); assert.equal(T.phase, 'ende'); assert.equal(T.rang[0], platz(T, b)); R.nachricht(T, platz(T, b), { type: 'bereit' }, 5100); assert.equal(T.phase, 'ende'); R.nachricht(T, platz(T, c), { type: 'bereit' }, 5200); assert.equal(T.phase, 'laeuft'); assert.equal(T.partie, 2); assert.equal(R.wirt(T), b.id, 'Gastgeber bleibt, wer zuerst da war'); assert.ok(T.sitze.includes(b) && T.sitze.includes(c));
});
test('Aussetzer: Der Computer springt ein, wer sich rührt, spielt wieder selbst; wer geht, wird ersetzt', () => {
  R.setzeZufall(wuerfler(9)); const T = R.neuerTisch({ art: 'freunde', n: 4, laenge: 'lang' }, 0), [a, b] = leute(T, 0, {}, {}); R.starte(T, 0); let now = 0; for (let i = 0; i < 4000 && !a.auto; i++) { now += 100; for (const s of T.sitze) s.gesehen = now; R.schritt(T, now); } assert.ok(a.auto || b.auto, 'nach zwei verpassten Fristen spielt der Computer');
  const s = a.auto ? a : b; assert.ok(now < 120000); assert.equal(R.nachricht(T, platz(T, s), { type: 'wach' }, now), true); assert.equal(s.auto, false); const n = T.sitze.filter((x) => x.npc).length; R.nachricht(T, platz(T, s), { type: 'weg' }, now); assert.equal(T.sitze.filter((x) => x.npc).length, n + 1); assert.equal(T.phase, 'laeuft');
  const r = s === a ? b : a; R.anwesend(T, platz(T, r), false, now); R.schritt(T, now + 5000); assert.equal(T.phase, 'laeuft'); R.schritt(T, now + ZEIT.leer + 1000); assert.equal(T.phase, 'zu', 'Ist niemand mehr da, wird abgeräumt'); R.setzeZufall(null);
});
test('Früher Wurf zählt: Wer gleich beim Start tippt, muss nicht warten', () => {
  const T = R.neuerTisch({ art: 'allein', n: 4 }, 0), [a] = leute(T, 0, {}); do { T.phase = 'warten'; R.starte(T, 0); } while (T.G.becher[0].p !== platz(T, a)); const b = T.G.becher[0]; assert.ok(b.ab > 1000); T.ev = [];
  assert.equal(R.nachricht(T, platz(T, a), { type: 'wurf' }, 50), true); assert.equal(T.ev[0].a, 'wurf'); assert.notEqual(b.ph, 'wurf'); assert.ok(b.bis > b.ab - 1 && b.bis < 20000);
});
test('Werfen: nur alle fünf Sekunden, nie auf sich selbst, Wecker nur für den, der dran ist', () => {
  const T = R.neuerTisch({ art: 'freunde', n: 4 }, 0); leute(T, 0, {}, {}); R.starte(T, 0); T.sitze.sort((a, b) => a.npc - b.npc); T.G.becher[0].p = 1; T.ev = []; const w = (m, now) => R.nachricht(T, 0, { type: 'wirf', ...m }, now);
  assert.equal(w({ an: 0, was: 'tomate' }, 10), false); assert.equal(w({ an: 1, was: 'stein' }, 10), false); assert.equal(w({ an: 9, was: 'torte' }, 10), false); assert.equal(w({ an: 1, was: 'torte' }, 10), true); assert.equal(w({ an: 1, was: 'torte' }, 4000), false); assert.equal(w({ an: 1, was: 'wecker' }, 5100), true); assert.equal(w({ an: 2, was: 'wecker' }, 11000), false); assert.deepEqual(T.ev.map((e) => e.was), ['torte', 'wecker']);
  for (const [m, i] of [[{ type: 'zug', k: 7 }, 1], [{ type: 'wurf' }, 0], [{ type: 'start' }, 0], [{ type: 'quatsch' }, 0], [{ type: 'wurf' }, 3]]) assert.equal(R.nachricht(T, i, m, 11000), false, JSON.stringify(m));
});
test('Namen werden gesäubert', () => { for (const [a, b] of [['<img onerror=1>', 'img onerror1'], ['  Oma   Lotte ', 'Oma Lotte'], ['Käthe-Zoë', 'Käthe-Zoë'], [null, ''], [{}, ''], ['ABCDEFGHIJKLMNOP', 'ABCDEFGHIJKL'], ['😀Ben', 'Ben']]) assert.equal(R.saubererName(a), b); });

// ---------------------------------------------------------------- Dateien
test('Bilder, Klänge und Sprüche sind vollständig, alle Knöpfe der Seite gibt es', () => {
  const da = new Set(readdirSync(new URL('img/', ORT))), html = readFileSync(new URL('../hitzkoepfe.html', ORT), 'utf8'), game = lies('game.js'), css = lies('style.css');
  for (const f of R.FIGUREN) { assert.ok(da.has(`figur-${f}.webp`) && da.has(`kopf-${f}.webp`), f); assert.ok(FARBE[f] && R.NAMEN[f]); for (const art of ['wirft', 'fliegt']) { assert.equal(SPRUCH[f][art].length, 3); for (const s of SPRUCH[f][art]) assert.ok(s.length <= 22, s); } }
  for (const w of [...R.WURFSACHEN, 'klatscher-1', 'klatscher-2', 'klatscher-3', 'klatscher-4', 'roboter', 'becher', 'becher-leer', 'haus', 'tisch', 'stube', 'titel', 'titelbild']) assert.ok(da.has(w + '.webp'), w);
  for (const m of (html + css).matchAll(/(?:hitzkoepfe\/)?img\/([a-z0-9-]+\.webp)/g)) assert.ok(da.has(m[1]), m[1]); for (const m of lies('ton.js').replace(/\/\/.*$/gm, '').matchAll(/['"`]([./a-z0-9-]+\.mp3)/g)) assert.ok(existsSync(new URL(m[1], m[1].startsWith('.') ? ORT : new URL('sound/', ORT))), m[1]);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])); for (const m of game.matchAll(/(?:\$|tipp|oeffne)\('([A-Za-z]+)'/g)) assert.ok(ids.has(m[1]), 'fehlt in der Seite: ' + m[1]);
  assert.ok(existsSync(new URL('../../bilder/hitzkoepfe.webp', ORT)) && existsSync(new URL('../../bilder/hitzkoepfe-og.jpg', ORT)));
});
