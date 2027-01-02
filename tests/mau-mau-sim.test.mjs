// Mau-Mau – Regeln, Computergegner und Ablauf eines Tischs ohne Browser: node --test tests/mau-mau-sim.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/spiele/mau-mau/regeln.js';

const [HERZ, KARO, PIK, KREUZ] = [0, 1, 2, 3], karte = (f, w, blatt = 0) => blatt * 32 + f * 8 + R.WERTE.indexOf(w);
function folge(start) { let a = start >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Tisch mit lauter Menschen in einer bestimmten Lage; dran ist Platz 0
function lage(haende, oben, extra = {}) {
  const T = R.neuerTisch({ art: 'freunde', n: haende.length }, 0), leute = haende.map(() => { const s = R.betritt(T, {}, 0); s.da = true; return s; }); R.starte(T, 0); T.sitze = leute;
  const weg = new Set([...haende.flat(), oben]), G = T.G; Object.assign(G, { hand: haende.map((h) => [...h]), ablage: [oben], stapel: [...Array(64).keys()].filter((k) => !weg.has(k) && k < (haende.length > 3 ? 64 : 32)), ph: 'zug', dran: 0, ab: 0, bis: R.ZEIT.frist, ...extra }); T.ev = []; return T;
}
const art = (T) => T.ev.splice(0).map((e) => e.a), weiter = (T, now = T.G.bis) => { R.schritt(T, now); return now; };

test('Blatt: jede Karte einmal, sechs auf der Hand, oben nie eine Sonderkarte', () => {
  for (const n of [2, 3, 4, 5, 6]) for (let i = 0; i < 40; i++) {
    R.setzeZufall(folge(i * 31 + n)); const G = R.neuesSpiel(n), alle = [...G.hand.flat(), ...G.stapel, ...G.ablage]; assert.equal(alle.length, n > 3 ? 64 : 32); assert.equal(new Set(alle).size, alle.length);
    assert.ok(G.hand.every((h) => h.length === 6)); assert.ok(!['7', '8', 'B'].includes(R.WERTE[R.wert(G.ablage[0])]));
  }
  R.setzeZufall();
});

test('Was passt: gleiche Farbe, gleicher Wert, Bube auf alles außer Bube, Wunsch, Sieben nur mit Sieben', () => {
  const G = { ablage: [karte(HERZ, '9')], strafe: 0, wunsch: -1 }, p = (f, w) => R.passt(G, karte(f, w)); assert.ok(p(HERZ, 'K') && p(PIK, '9') && p(KREUZ, 'B') && !p(PIK, 'K'));
  G.ablage = [karte(HERZ, 'B')]; G.wunsch = PIK; assert.ok(p(PIK, '7') && !p(HERZ, '7') && !p(PIK, 'B') && !p(KARO, 'B'), 'Bube auf Bube stinkt');
  G.ablage = [karte(HERZ, '7')]; G.wunsch = -1; G.strafe = 2; assert.ok(p(KARO, '7') && !p(HERZ, '9') && !p(HERZ, 'B')); G.strafe = 0; assert.ok(p(HERZ, '9') && p(HERZ, 'B'), 'Nach dem Ziehen gilt die Farbe der Sieben');
});

test('Siebener stapeln sich, der Letzte zieht alles und ist nicht mehr dran', () => {
  const T = lage([[karte(HERZ, '7'), 1, 2], [karte(PIK, '7'), 3, 4], [karte(KARO, '9'), 5, 6]], karte(HERZ, '9')), G = T.G; assert.ok(R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, '7') }, 1000)); assert.equal(G.strafe, 2); let t = weiter(T); assert.equal(G.dran, 1);
  assert.equal(R.nachricht(T, 1, { type: 'karte', k: 3 }, t + 10), false, 'Nur eine Sieben geht jetzt'); assert.ok(R.nachricht(T, 1, { type: 'karte', k: karte(PIK, '7') }, t + 600)); assert.equal(G.strafe, 4); t = weiter(T); assert.equal(G.dran, 2); T.ev = [];
  assert.ok(R.nachricht(T, 2, { type: 'zieh' }, t + 600)); assert.equal(G.hand[2].length, 7); assert.equal(G.strafe, 0); assert.equal(G.geschluckt[2], 4); assert.deepEqual([T.ev[0].a, T.ev[0].n, T.ev[0].strafe], ['zieht', 4, true]); weiter(T); assert.equal(G.dran, 0, 'Der Nächste ist dran');
});

test('Acht: der Nächste setzt aus, zu zweit ist man gleich noch einmal dran', () => {
  for (const n of [2, 3]) { const T = lage([[karte(HERZ, '8'), 1, 2], [3, 4, 5], [6, 9, 10]].slice(0, n), karte(HERZ, '9')); R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, '8') }, 1000); T.ev = []; weiter(T); assert.deepEqual(art(T), ['setztaus']); weiter(T); assert.equal(T.G.dran, 2 % n); }
});

test('Bube: Wunsch gilt, ohne gültigen Wunsch zählt die häufigste Farbe auf der Hand', () => {
  for (const w of [KREUZ, 7, undefined]) { const T = lage([[karte(HERZ, 'B'), karte(PIK, '9'), karte(PIK, 'K'), karte(KARO, 'A')], [karte(KREUZ, '9'), karte(PIK, '10'), 1]], karte(KARO, '10')); R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, 'B'), w }, 1000); assert.equal(T.G.wunsch, w === KREUZ ? KREUZ : PIK); assert.equal(R.sicht(T, 1, 0).spiel.wunsch, T.G.wunsch); }
});

test('Ziehen: passt die Karte, darf man legen oder behalten, sonst ist der Nächste dran', () => {
  const neu = () => lage([[karte(PIK, 'K'), karte(PIK, 'D')], [1, 2, 3]], karte(HERZ, '9')); let T = neu(); T.G.stapel.push(karte(KARO, 'A')); R.nachricht(T, 0, { type: 'zieh' }, 1000); assert.equal(T.G.ph, 'tut'); weiter(T); assert.equal(T.G.dran, 1);
  T = neu(); T.G.stapel.push(karte(HERZ, 'A')); R.nachricht(T, 0, { type: 'zieh' }, 1000); assert.equal(T.G.ph, 'passt'); assert.equal(R.nachricht(T, 0, { type: 'zieh' }, 1100), false, 'Nur eine Karte je Zug'); assert.ok(R.nachricht(T, 0, { type: 'behalte' }, 2000)); weiter(T); assert.equal(T.G.dran, 1); assert.equal(T.G.hand[0].length, 3);
  T = neu(); T.G.stapel.push(karte(HERZ, 'A')); R.nachricht(T, 0, { type: 'zieh' }, 1000); assert.ok(R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, 'A') }, 2000)); assert.equal(T.G.hand[0].length, 2);
});

test('Leerer Stapel: Ablage wird neu gemischt, die oberste Karte bleibt liegen', () => {
  const T = lage([[karte(PIK, 'K')], [1, 2, 3]], karte(HERZ, '9')), G = T.G; G.ablage = [karte(KREUZ, '7'), karte(KREUZ, '9'), karte(HERZ, '9')]; G.stapel = [karte(KARO, 'A')]; G.strafe = 0; R.nachricht(T, 0, { type: 'zieh' }, 1000); assert.equal(G.hand[0].length, 2); assert.equal(G.stapel.length, 0);
  G.ph = 'zug'; G.dran = 0; T.ev = []; R.nachricht(T, 0, { type: 'zieh' }, 2000); assert.deepEqual(art(T).slice(0, 2), ['mischt', 'zieht']); assert.deepEqual(G.ablage, [karte(HERZ, '9')]); assert.equal(G.stapel.length, 1);
  G.stapel = []; G.ablage = [karte(HERZ, '9')]; G.ph = 'zug'; G.dran = 0; G.hand[0] = [karte(PIK, 'K')]; R.nachricht(T, 0, { type: 'zieh' }, 3000); assert.equal(G.ph, 'tut', 'Gar keine Karte mehr da: weiter mit dem Nächsten');
});

test('Mau: vorher oder gleich danach rufen; wer es vergisst, kann ertappt werden oder hat Glück', () => {
  const neu = () => lage([[karte(HERZ, 'K'), karte(HERZ, 'D')], [1, 2, 3]], karte(HERZ, '9')), legt = (T) => R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, 'K') }, 2000);
  let T = neu(); assert.ok(R.nachricht(T, 0, { type: 'mau' }, 1000)); assert.equal(R.nachricht(T, 0, { type: 'mau' }, 1100), false, 'Einmal reicht'); legt(T); assert.equal(T.G.offen.length, 0); assert.ok(T.G.mau[0]);
  T = neu(); legt(T); assert.equal(T.G.offen.length, 1); assert.ok(R.nachricht(T, 0, { type: 'mau' }, 2500)); assert.equal(T.G.offen.length, 0); assert.equal(R.nachricht(T, 1, { type: 'fang' }, 2600), false, 'Zu spät');
  T = neu(); legt(T); T.ev = []; assert.ok(R.nachricht(T, 1, { type: 'fang' }, 2500)); assert.equal(T.G.hand[0].length, 2); assert.deepEqual([T.G.ertappt[1], T.G.vergessen[0]], [1, 1]); assert.equal(T.ev[0].a, 'ertappt'); assert.equal(R.ereignisse(T.ev, 1)[0].k, undefined, 'Die Strafkarte sieht nur, wer sie zieht'); assert.equal(R.ereignisse(T.ev, 0)[0].k.length, 1);
  T = neu(); legt(T); for (let t = 2100; t < 9000; t += 100) R.schritt(T, t); assert.equal(T.G.offen.length, 0); assert.equal(T.G.hand[0].length, 1, 'Keiner hat es gemerkt');
  T = lage([[karte(HERZ, 'K'), karte(HERZ, 'D'), 9], [1, 2, 3]], karte(HERZ, '9')); assert.equal(R.nachricht(T, 0, { type: 'mau' }, 1000), false, 'Mit drei Karten ist es zu früh');
});

test('Ende: Rangliste nach Karten, der Letzte fängt an, drei Kronen machen den Meister', () => {
  const T = lage([[karte(HERZ, 'K')], [1, 2, 3], [4, 5]], karte(HERZ, '9')), ids = T.sitze.map((s) => s.id); R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, 'K') }, 1000); assert.equal(T.phase, 'schluss'); assert.equal(T.G.sieger, 0); R.schritt(T, T.start); assert.equal(T.phase, 'ende'); assert.deepEqual(T.rang, [0, 2, 1]); assert.equal(T.sitze[0].siege, 1); assert.ok(R.sicht(T, 2, 0).spiel.haende);
  T.sitze[0].siege = 2; for (const i of [0, 1, 2]) R.nachricht(T, i, { type: 'bereit' }, 9000); assert.equal(T.phase, 'laeuft'); assert.equal(T.G.naechst, 1, 'Wer die meisten Karten hatte, fängt an'); assert.deepEqual(T.sitze.map((s) => s.id), ids, 'Alle bleiben auf ihrem Platz');
  Object.assign(T.G, { hand: [[karte(HERZ, 'K')], [1], [2]], ablage: [karte(HERZ, '9')], ph: 'zug', dran: 0 }); T.ev = []; R.nachricht(T, 0, { type: 'karte', k: karte(HERZ, 'K') }, 10000); assert.equal(T.ev.at(-1).meister, true); R.schritt(T, T.start); R.nachricht(T, 0, { type: 'start' }, 20000); assert.deepEqual(T.sitze.map((s) => s.siege), [0, 0, 0]);
});

test('Ganze Runden: alle enden, keine Karte geht verloren, niemand sieht fremde Karten', () => {
  let ertappt = 0; for (const n of [2, 3, 4, 5, 6]) {
    const zuege = [];
    for (let i = 0; i < 150; i++) {
      R.setzeZufall(folge(i * 977 + n)); let now = 0; const T = R.neuerTisch({ n }, now), ich = R.betritt(T, {}, now); ich.da = true; R.starte(T, now); ich.auto = true; let r = 0;
      while (T.phase !== 'ende') {
        now = Math.max(now + 1, R.naechster(T)); R.schritt(T, now); assert.ok(r++ < 3000, 'Runde endet nicht'); const G = T.G, alle = [...G.hand.flat(), ...G.stapel, ...G.ablage]; assert.equal(new Set(alle).size, n > 3 ? 64 : 32); assert.equal(alle.length, n > 3 ? 64 : 32);
        for (let p = 0; p < n; p++) { const S = R.sicht(T, p, now), text = JSON.stringify({ ...S, spiel: { ...S.spiel, hand: 0 } }); assert.deepEqual(S.spiel.hand, G.hand[p]); if (T.phase === 'laeuft') assert.equal(S.spiel.haende, null); assert.ok(!/secret|stapel":\[/.test(text)); for (const e of R.ereignisse(T.ev, p)) if (Array.isArray(e.k)) assert.equal(e.p, p); }
        T.ev = [];
      }
      assert.equal(T.G.hand[T.rang[0]].length, 0); zuege.push(T.G.zuege); ertappt += T.G.ertappt.reduce((a, b) => a + b, 0);
    }
    zuege.sort((a, b) => a - b); assert.ok(zuege[75] > 14 && zuege[75] < 60, `${n} Spieler: ${zuege[75]} Züge in der Mitte`);
  }
  assert.ok(ertappt > 0, 'Auch Computer werden ertappt'); R.setzeZufall();
});

test('Computer entscheiden nur nach eigener Hand und offenen Karten', () => {
  for (let i = 0; i < 200; i++) {
    R.setzeZufall(folge(i)); const G = R.neuesSpiel(4); if (i % 3 === 0) { G.ablage = [karte(HERZ, 'B')]; G.wunsch = i % 4; } const H = structuredClone(G), rest = [...H.stapel, ...H.hand[1], ...H.hand[2], ...H.hand[3]].reverse(); for (const p of [1, 2, 3]) H.hand[p] = rest.splice(0, 6); H.stapel = rest;
    for (const f of R.FIGUREN) { R.setzeZufall(folge(i + 99)); const a = R.denke(G, 0, f); R.setzeZufall(folge(i + 99)); assert.deepEqual(R.denke(H, 0, f), a); if (a) { assert.ok(R.passt(G, a.k)); assert.equal(R.wert(a.k) === R.BUBE, a.w >= 0); } }
  }
  R.setzeZufall();
});

test('Ein vergessenes Mau: Computer ertappen Menschen und lassen ihnen vorher Zeit', () => {
  let gefangen = 0, frueh = 1e9; for (let i = 0; i < 400; i++) {
    R.setzeZufall(folge(i * 13)); const T = R.neuerTisch({ n: 3 }, 0), ich = R.betritt(T, {}, 0); ich.da = true; R.starte(T, 0); const p = T.sitze.indexOf(ich), G = T.G; G.hand[p] = [karte(HERZ, 'K'), karte(HERZ, 'D')]; G.ablage = [karte(HERZ, '9')]; G.dran = p; G.ph = 'zug'; G.ab = 0; G.bis = 9e6; R.nachricht(T, p, { type: 'karte', k: karte(HERZ, 'K') }, 1000);
    for (let t = 1000; t < 8000 && !G.vergessen[p]; t += 20) { R.schritt(T, t); if (G.vergessen[p]) { gefangen++; frueh = Math.min(frueh, t - 1000 - R.ZEIT.legen); } if (G.sieger >= 0 || G.hand[p].length !== 1) break; }
  }
  assert.ok(gefangen > 120 && gefangen < 320, `ertappt: ${gefangen} von 400`); assert.ok(frueh >= 1700, `frühestens nach ${frueh} ms`); R.setzeZufall();
});

test('Wer trödelt, wird vertreten; zweimal hintereinander übernimmt der Computer, bis man sich rührt', () => {
  const T = lage([[karte(HERZ, 'K'), karte(HERZ, 'D'), 9, 10], [1, 2, 3, 4]], karte(HERZ, '9')), G = T.G, s = T.sitze[0]; weiter(T); assert.equal(s.faul, 1); assert.equal(s.auto, false); Object.assign(G, { dran: 0, ph: 'zug', zuSpaet: false, offen: [], hand: [[karte(HERZ, 'D'), 9, 10], [1, 2, 3, 4]], ablage: [karte(HERZ, 'K')] }); weiter(T); assert.equal(s.auto, true);
  assert.ok(R.nachricht(T, 0, { type: 'wach' }, G.bis)); assert.equal(s.auto, false); assert.equal(s.faul, 0);
});

test('Freundestisch: Plätze wachsen mit, Nachzügler rücken nach oder warten auf die nächste Runde', () => {
  const T = R.neuerTisch({ art: 'freunde', n: 2, code: '123456' }, 0), rein = (name, now = 0) => { const s = R.betritt(T, { name, figur: 'rot' }, now); if (s) s.da = true; return s; }; const mia = rein('Mia'); rein('Tom'); assert.equal(new Set(T.sitze.map((s) => s.figur)).size, 2);
  rein('Opa'); assert.equal(T.n, 3, 'Der dritte bekommt einen Platz'); assert.equal(R.nachricht(T, 1, { type: 'plaetze', n: 5 }, 0), false, 'Nur der Gastgeber ändert die Plätze'); R.nachricht(T, 0, { type: 'plaetze', n: 4 }, 0); R.nachricht(T, 0, { type: 'plaetze', n: 2 }, 0); assert.equal(T.n, 3); R.nachricht(T, 0, { type: 'plaetze', n: 4 }, 0);
  assert.equal(R.nachricht(T, 1, { type: 'start' }, 0), false); assert.ok(R.nachricht(T, 0, { type: 'start' }, 0)); assert.equal(T.G.n, 4); assert.equal(T.sitze.filter((s) => s.npc).length, 1);
  const ina = rein('Ina', 5000); assert.ok(T.sitze.indexOf(ina) < 4, 'Ina löst den Computer ab'); const leo = rein('Leo', 6000); assert.equal(T.sitze.indexOf(leo), 4); assert.equal(R.sicht(T, 4, 0).spiel.hand.length, 0); assert.equal(R.nachricht(T, 4, { type: 'karte', k: T.G.hand[0][0] }, 6000), false, 'Leo wartet noch');
  const eva = rein('Eva', 6000); assert.ok(eva); assert.equal(rein('Zuviel', 6000), null); const i = T.sitze.indexOf(eva); R.nachricht(T, i, { type: 'weg' }, 6100); assert.equal(T.sitze.length, 5);
  T.G.sieger = 0; T.phase = 'schluss'; T.start = 7000; R.schritt(T, 7000); for (const s of T.sitze) if (s !== leo && !s.npc) R.nachricht(T, T.sitze.indexOf(s), { type: 'bereit' }, 8000); assert.equal(T.phase, 'laeuft', 'Leo musste nichts bestätigen'); assert.equal(T.G.n, 5); assert.ok(T.sitze.every((s) => !s.npc)); assert.equal(R.wirt(T), mia.id);
});

test('Offene Runde: vier Plätze, ohne Namen, nach 30 Sekunden füllen Computer auf, danach weiter mit allen, die wollen', () => {
  const T = R.neuerTisch({ art: 'offen', n: 6 }, 0), a = R.betritt(T, { name: 'Geheim' }, 0), b = R.betritt(T, {}, 10000); a.da = b.da = true; assert.equal(T.n, 4); assert.equal(a.name, ''); R.schritt(T, 39000); assert.equal(T.phase, 'warten'); R.schritt(T, 40001); assert.equal(T.phase, 'laeuft'); assert.equal(T.sitze.filter((s) => s.npc).length, 2);
  const c = R.betritt(T, {}, 41000); c.da = true; assert.equal(T.sitze.filter((s) => s.npc).length, 1); T.phase = 'schluss'; T.G.sieger = 0; T.start = 50000; R.schritt(T, 50000); R.nachricht(T, T.sitze.indexOf(a), { type: 'bereit' }, 51000); assert.equal(T.phase, 'ende'); assert.ok(R.naechster(T) > 51000); R.nachricht(T, T.sitze.indexOf(c), { type: 'bereit' }, 52000); R.schritt(T, 60500);
  assert.equal(T.phase, 'laeuft'); assert.ok(!T.sitze.includes(b), 'Wer nicht will, räumt den Platz'); assert.equal(R.menschen(T).length, 2); assert.equal(T.sitze.length, 4);
});

test('Verbindung weg: der Computer spielt weiter; sind alle weg, schließt der Tisch', () => {
  const T = lage([[1, 2, 3, 4], [5, 6, 9, 10]], karte(HERZ, '9')); R.anwesend(T, 0, false, 1000); assert.ok(T.G.bis <= 3500); R.anwesend(T, 1, false, 1000); R.schritt(T, 30000); assert.notEqual(T.phase, 'zu'); R.schritt(T, 61001); assert.equal(T.phase, 'zu');
  const U = lage([[1, 2, 3], [4, 5, 6]], karte(HERZ, '9')); R.nachricht(U, 0, { type: 'weg' }, 500); assert.ok(U.sitze[0].npc); assert.equal(U.sitze[0].name, ''); R.nachricht(U, 1, { type: 'weg' }, 600); assert.equal(U.phase, 'zu');
});

test('Branch-Vorschau: jeder Live-Tisch aus wrangler.jsonc ist auch unter previews eingetragen', async () => {
  const { readFileSync } = await import('node:fs'); const c = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(c.previews.durable_objects, c.durable_objects); const klassen = c.migrations.flatMap((m) => m.new_sqlite_classes); for (const b of c.durable_objects.bindings) assert.ok(klassen.includes(b.class_name), b.class_name);
});
