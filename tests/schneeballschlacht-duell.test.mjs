// Schneeballschlacht, Handy gegen Handy: zwei Browser über echte WebSockets am lokalen Worker.
// Start: npx wrangler dev --local --port 8787, dann SCHNEE_LOCAL=http://127.0.0.1:8787 node --test tests/schneeballschlacht-duell.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = process.env.SCHNEE_LOCAL, SEITE = ROOT + '/spiele/schneeballschlacht';
const lade = () => { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return r(join(execSync('npm root -g').toString().trim(), 'playwright')); } };
const stand = (p) => p.evaluate(() => { const B = window.__back, D = B.D, r = B.fern?.raum; return { phase: r?.phase, runde: r?.runde, lauf: r?.lauf, siege: r?.siege, ich: D?.ich.herzen, er: D?.drueben.leute[0]?.herzen, meine: D?.hier.mauer, seine: D?.drueben.mauer, x: D?.ich.x, seinX: D?.drueben.leute[0]?.x, kampf: D?.phase === 'kampf' }; });
const warte = (p, f, a, ms = 15000) => p.waitForFunction(f, a, { timeout: ms });

test('Schnittstelle: Ursprung, Codes und Plätze werden geprüft', { skip: !ROOT }, async () => {
  const post = (op, b, origin = ROOT) => fetch(`${ROOT}/api/schneeball/${op}`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  assert.equal((await post('neu', { figur: 'hase' }, 'https://fremd.example')).status, 403); assert.equal((await post('rein', { code: '123' })).status, 404); assert.equal((await post('rein', { code: '999999' })).status, 404);
  const { code, secret } = await (await post('neu', { figur: 'drache' })).json(); assert.match(code, /^[1-9]\d{5}$/); assert.match(secret, /^[0-9a-f]{32}$/); assert.equal((await post('rein', { code, figur: 'baer' })).status, 200); assert.equal((await post('rein', { code })).status, 409);
  const s = await fetch(`${SEITE}?raum=${code}`); assert.match(s.headers.get('x-robots-tag'), /noindex/); assert.match(await s.text(), /og:title" content="Ich fordere dich/); assert.equal((await fetch(SEITE)).headers.get('x-robots-tag'), null);
});

test('Zwei Handys: einladen, werfen, neu laden, zwei Runden, Revanche, verlassen', { skip: !ROOT, timeout: 150000 }, async () => {
  const b = await lade().chromium.launch({ args: ['--mute-audio'] }), fehler = [];
  const handy = async (n) => { const c = await b.newContext({ viewport: { width: 402, height: 714 }, hasTouch: true, isMobile: true }); await c.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' })); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(n + ': ' + e.message)); return p; };
  try {
    const A = await handy('A'), B = await handy('B'), C = await handy('C'); await A.goto(SEITE); await A.waitForSelector('body.ready'); await A.tap('#btnFreund'); await A.tap('#raum .los'); const code = (await A.textContent('.code')).trim(); assert.match(code, /^[1-9]\d{5}$/);
    await B.goto(`${SEITE}?raum=${code}`); assert.match(await B.textContent('#freundTitel'), /herausgefordert/); await B.tap('#figuren button:nth-child(3)'); await B.tap('#raum .los'); await A.waitForSelector('.paar'); await B.waitForSelector('.paar');
    await C.goto(`${SEITE}?raum=${code}`); await C.tap('#raum .los'); await warte(C, () => /schon zwei/.test(document.getElementById('raum').textContent));
    await A.tap('#raum .los'); await B.tap('#raum .los'); for (const p of [A, B]) await warte(p, () => window.__back.D?.phase === 'kampf' && window.__back.D.fern);
    assert.equal(await A.evaluate(() => window.__back.D.drueben.leute[0].art), 'pinguin'); assert.equal(await B.evaluate(() => window.__back.D.drueben.leute[0].art), 'hase');
    // B rutscht in Deckung nach rechts: Bei A taucht er links ab. A wirft auf die Mauer.
    await B.evaluate(() => { const { D, E, finger } = window.__back; finger.set(9, { rolle: 'x' }); E.halte(D, true); E.rutsche(D, 0.8); }); await warte(A, () => window.__back.D.drueben.leute[0].x < -0.75 && window.__back.D.drueben.leute[0].h < 0.1);
    await A.evaluate(() => { const { D, E } = window.__back; E.wirf(D, { ziel: -0.8 }); }); await warte(B, () => window.__back.D.hier.mauer[3] === 2); await warte(A, () => window.__back.D.drueben.mauer[1] === 2); assert.equal((await stand(B)).ich, 5);
    // B steht auf und wird getroffen
    await B.evaluate(() => { window.__back.E.halte(window.__back.D, false); }); await warte(A, () => window.__back.D.drueben.leute[0].h > 0.9); await A.evaluate(() => { const { D, E } = window.__back; E.wirf(D, { ziel: D.drueben.leute[0].x }); }); await warte(B, () => window.__back.D.ich.herzen === 4); await warte(A, () => window.__back.D.drueben.leute[0].herzen === 4);
    // B lädt mitten in der Runde neu: gleicher Platz, die Runde beginnt von vorn
    const lauf = (await stand(A)).lauf; await B.reload(); await warte(B, (l) => window.__back.fern?.raum?.phase === 'laeuft' && window.__back.fern.raum.lauf > l && window.__back.D.phase === 'kampf', lauf, 20000); assert.equal((await stand(B)).ich, 5); await warte(A, () => window.__back.D.phase === 'kampf' && window.__back.D.drueben.leute[0].herzen === 5);
    // Zwei Runden an A
    for (const n of [1, 2]) { await B.evaluate(() => { window.__back.D.ich.herzen = 1; }); await A.evaluate(() => { const { D, E } = window.__back; D.mann = null; D.ding = null; D.ich.sperre = 0; E.wirf(D, { ziel: D.drueben.leute[0].x }); }); await warte(A, (n) => window.__back.fern.raum.siege[0] === n, n); assert.deepEqual((await stand(B)).siege.reverse()[0], n); if (n === 1) for (const p of [A, B]) await warte(p, () => window.__back.fern.raum.runde === 2 && window.__back.D.phase === 'kampf', null, 20000); }
    for (const p of [A, B]) await p.waitForSelector('#ende[open]', { timeout: 20000 }); assert.match(await A.textContent('#endeTitel'), /gewonnen/); assert.match(await B.textContent('#endeTitel'), /Dein Gegner/); await A.tap('#btnNochmal'); await warte(B, () => /will eine Revanche/.test(document.getElementById('endeText').textContent)); await B.tap('#btnNochmal'); for (const p of [A, B]) await warte(p, () => window.__back.fern.raum.spiel === 2 && window.__back.D.phase === 'kampf', null, 20000);
    await B.tap('#btnPause'); await B.tap('#btnMenueP'); await warte(A, () => window.__back.ansicht === 'menu'); assert.equal(await B.evaluate(() => location.search), ''); assert.deepEqual(fehler, []);
  } finally { await b.close(); }
});
