// Hitzköpfe, Live-Tische: mehrere Browser über echte WebSockets am lokalen Worker.
// Start: npx wrangler dev --local --port 8787, dann HITZ_LOCAL=http://127.0.0.1:8787 node --test tests/hitzkoepfe-tisch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = process.env.HITZ_LOCAL, SEITE = ROOT + '/spiele/hitzkoepfe', skip = !ROOT;
const lade = () => { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return r(join(execSync('npm root -g').toString().trim(), 'playwright')); } };
const post = async (op, b, origin = ROOT) => { const r = await fetch(`${ROOT}/api/hitzkoepfe/${op}`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...await r.json().catch(() => ({})) }; };
const warte = (p, f, a, ms = 15000) => p.waitForFunction(f, a, { timeout: ms }), pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function mitBrowser(tun) {
  const b = await lade().chromium.launch({ args: ['--mute-audio'] }), fehler = [];
  const handy = async (n) => { const c = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }); await c.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' })); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(n + ': ' + e.message)); return p; };
  try { await tun(handy); assert.deepEqual(fehler, []); } finally { await b.close(); }
}
const namen = (p) => p.evaluate(() => window.__hk.raum.sitze.map((s) => s.name + (s.npc ? '*' : '')).join());
// spielt von selbst: Becher antippen, erste Figur wählen
const spieltSelbst = (p) => p.evaluate(() => { window.__auto = setInterval(() => { const e = document.getElementById('becher'), k = (t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1 })); if (e.classList.contains('dran')) { k('pointerdown'); setTimeout(() => k('pointerup'), 40); } if (window.__hk.wahl.length) window.__hk.waehle(window.__hk.wahl[0]); }, 120); });

test('Schnittstelle: Ursprung, Größen, Codes und Plätze werden geprüft, Einladungen kommen nicht in Suchmaschinen', { skip }, async () => {
  assert.equal((await post('neu', { n: 4 }, 'https://fremd.example')).status, 403); for (const n of [2, 5, 12, '__proto__', null]) assert.equal((await post('neu', { n })).status, 400, String(n)); assert.equal((await post('rein', { code: '12' })).status, 404); assert.equal((await post('rein', { code: '999999' })).status, 404); assert.equal((await post('quatsch', {})).status, 400);
  const { code, secret } = await post('neu', { n: 4, laenge: 'kurz', figur: 'rot' }); assert.match(code, /^[1-9]\d{5}$/); assert.match(secret, /^[0-9a-f]{32}$/); for (let i = 0; i < 3; i++) assert.equal((await post('rein', { code, figur: 'rot' })).status, 200); assert.equal((await post('rein', { code })).status, 409, 'Der fünfte bekommt keinen Platz');
  const s = await fetch(`${SEITE}?tisch=${code}`); assert.match(s.headers.get('x-robots-tag'), /noindex/); assert.match(await s.text(), /og:title" content="Hitzköpfe: Setz dich dazu!/); assert.equal((await fetch(SEITE)).headers.get('x-robots-tag'), null);
  for (const k of ['tische', 'beigetreten', 'gestartet', 'beendet']) assert.equal(typeof (await (await fetch(ROOT + '/api/hitzkoepfe/stats')).json())[k], 'number');
});

test('Freunde: Link und Code, gemeinsame Partie, Neuladen, Nachrücken, Weggehen', { skip, timeout: 120000 }, () => mitBrowser(async (handy) => {
  const A = await handy('A'), B = await handy('B'), C = await handy('C'); await A.goto(SEITE); await A.tap('#btnFreunde'); await A.tap('#groessen button:nth-child(1)'); await A.tap('#figuren button:nth-child(1)'); await A.fill('#name', 'Mia'); await A.tap('#btnLos'); const code = (await A.textContent('.code b')).trim(); assert.match(code, /^[1-9]\d{5}$/); assert.match(await A.textContent('#warteText'), /Verschick den Link/);
  await B.goto(`${SEITE}?tisch=${code}`); assert.match(await B.textContent('#wahlTitel'), /eingeladen/); await B.tap('#figuren button:nth-child(1)'); await B.fill('#name', 'Papa'); await B.tap('#btnLos'); await warte(A, () => window.__hk.raum.sitze.length === 2); await warte(B, () => /Warte, bis Mia/.test(document.getElementById('warteText').textContent)); assert.equal(await B.locator('#warteKnoepfe .los').count(), 1, 'Nur der Gastgeber kann starten'); assert.equal(await A.evaluate(() => new Set(window.__hk.raum.sitze.map((s) => s.figur)).size), 2, 'Jede Figur nur einmal');
  await A.locator('#warteKnoepfe .los').last().tap(); for (const p of [A, B]) await warte(p, () => window.__hk.ort === 'spiel'); assert.equal(await namen(A), await namen(B)); assert.equal((await namen(A)).split(',').filter((n) => n.endsWith('*')).length, 2); assert.equal(await A.locator('.kopf:first-child b').textContent(), 'Du'); for (const p of [A, B]) await spieltSelbst(p);
  await warte(A, () => window.__hk.raum.spiel.pos.flat().some((q) => q > 5), null, 40000); for (let i = 0; i < 60; i++) { const [a, b] = await Promise.all([A, B].map((p) => p.evaluate(() => ({ pos: window.__hk.raum.spiel.pos.join(), bild: window.__hk.B.figuren.map((l) => l.map((f) => f.q)).join(), offen: window.__hk.offen })))); if (!a.offen && !b.offen && a.pos === b.pos) { assert.equal(a.bild, a.pos); assert.equal(b.bild, b.pos); break; } assert.ok(i < 59, 'Beide zeigen nie denselben Stand'); await pause(150); }
  const platz = await B.evaluate(() => window.__hk.raum.ich); await B.reload(); await warte(B, () => window.__hk?.ort === 'spiel'); assert.equal(await B.evaluate(() => window.__hk.raum.ich), platz, 'Nach dem Neuladen sitzt man wieder am selben Platz'); assert.equal(await B.evaluate(() => window.__hk.B.figuren.map((l) => l.map((f) => f.q)).join() === window.__hk.raum.spiel.pos.join()), true);
  await C.goto(SEITE); await C.tap('#btnFreunde'); await C.tap('#btnCode'); await C.fill('#codeFeld', code); await C.tap('#codeForm .los'); await C.tap('#btnLos'); await warte(C, () => window.__hk.ort === 'spiel'); assert.match(await C.textContent('#banner'), /Du bist/); await warte(A, () => window.__hk.raum.sitze.filter((s) => s.npc).length === 1); await warte(A, () => /echter Mensch/.test(document.getElementById('toast').textContent));
  await C.tap('.kopf:nth-child(2)'); await C.locator('#wurfmenue button').first().tap(); await warte(C, () => document.querySelector('.kopf:nth-child(2) .fleck')); await B.tap('#btnPause'); assert.match(await B.textContent('#pauseText'), /läuft weiter/); await B.tap('#btnRaus'); await warte(B, () => window.__hk.ort === 'menu'); await warte(A, () => /macht der Computer weiter/.test(document.getElementById('toast').textContent)); assert.equal(await A.evaluate(() => window.__hk.raum.sitze.filter((s) => s.npc).length), 2);
}));

test('Offene Runde: allein sofort starten, später nachrücken; wer 30 Sekunden wartet, spielt gegen Computer', { skip, timeout: 120000 }, () => mitBrowser(async (handy) => {
  const A = await handy('A'), B = await handy('B'), C = await handy('C'), suche = async (p, n) => { await p.goto(SEITE); await p.tap('#btnSuche'); await p.tap(`#groessen button:nth-child(${n / 2 - 1})`); assert.ok(await p.locator('#fName').isHidden()); await p.tap('#btnLos'); await warte(p, () => window.__hk.raum); };
  await suche(A, 8); assert.equal(await A.evaluate(() => window.__hk.raum.phase), 'warten'); const t = Date.now(); await A.waitForTimeout(1500); const uhr = +await A.textContent('#warteUhr b'); assert.ok(uhr >= 25 && uhr <= 30, 'Uhr zeigt ' + uhr);
  await suche(B, 10); await B.locator('#warteKnoepfe .los').tap(); await warte(B, () => window.__hk.ort === 'spiel'); assert.equal((await namen(B)).split(',').filter((n) => n.endsWith('*')).length, 9); await suche(C, 10); await warte(C, () => window.__hk.ort === 'spiel'); assert.equal(await C.evaluate(() => window.__hk.raum.code), await B.evaluate(() => window.__hk.raum.code), 'Der Nächste rückt in die laufende Runde nach');
  await warte(A, () => window.__hk.raum.phase === 'laeuft', null, 40000); const s = (Date.now() - t) / 1000; assert.ok(s > 28 && s < 35, `gestartet nach ${s.toFixed(1)} s`); assert.equal(await A.locator('.kopf').count(), 8); assert.ok(!/Mia|Papa/.test(await namen(A)));
}));
