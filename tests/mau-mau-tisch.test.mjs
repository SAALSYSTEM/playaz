// Mau-Mau, Live-Tische: mehrere Browser über echte WebSockets am lokalen Worker.
// Start: npx wrangler dev --local --port 8787, dann MAU_LOCAL=http://127.0.0.1:8787 node --test tests/mau-mau-tisch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = process.env.MAU_LOCAL, SEITE = ROOT + '/spiele/mau-mau', skip = !ROOT;
const lade = () => { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return r(join(execSync('npm root -g').toString().trim(), 'playwright')); } };
const post = async (op, b, origin = ROOT) => { const r = await fetch(`${ROOT}/api/mau-mau/${op}`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...await r.json().catch(() => ({})) }; };
const warte = (p, f, a, ms = 15000) => p.waitForFunction(f, a, { timeout: ms });
async function mitBrowser(tun) {
  const b = await lade().chromium.launch({ args: ['--mute-audio'] }), fehler = [];
  const handy = async (n) => { const c = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }); await c.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' })); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(n + ': ' + e.message)); return p; };
  try { await tun(handy); assert.deepEqual(fehler, []); } finally { await b.close(); }
}
const namen = (p) => p.evaluate(() => window.__mm.raum.sitze.map((s) => s.name + (s.npc ? '*' : '')).join());
// spielt von selbst: erste passende Karte, sonst ziehen; ruft immer rechtzeitig „Mau“
const spieltSelbst = (p) => p.evaluate(() => { window.__auto = setInterval(() => { const { raum, quelle, amZug, R } = window.__mm, s = raum?.spiel; if (!s || raum.phase !== 'laeuft' || !amZug) return; if (s.hand.length === 2) quelle.sende({ type: 'mau' }); const k = s.hand.find((x) => R.passt(s, x)); quelle.sende(k === undefined ? { type: 'zieh' } : { type: 'karte', k, w: 0 }); }, 350); });
// Spielt ohne Browser direkt auf der Leitung (zieht immer) und schreibt mit: Was schickt der Server wirklich?
const lausche = (code, secret, ms) => new Promise((gut) => { const alles = [], ws = new WebSocket(`${ROOT.replace('http', 'ws')}/api/mau-mau/ws?code=${code}`, { headers: { Origin: ROOT } }); ws.onopen = () => ws.send(JSON.stringify({ type: 'hallo', secret, t: 1 })); ws.onmessage = (e) => { const m = JSON.parse(e.data), s = m.raum?.spiel; alles.push(m); if (s?.dran === m.raum?.ich && ['zug', 'passt'].includes(s?.ph)) setTimeout(() => ws.send(JSON.stringify({ type: s.ph === 'zug' ? 'zieh' : 'behalte' })), 60); }; setTimeout(() => { ws.close(); gut(alles); }, ms); ws.sende = (o) => ws.send(JSON.stringify(o)); lausche.ws = ws; });

test('Schnittstelle: Ursprung, Codes und Plätze werden geprüft, Einladungen kommen nicht in Suchmaschinen', { skip }, async () => {
  assert.equal((await post('neu', {}, 'https://fremd.example')).status, 403); assert.equal((await post('rein', { code: '12' })).status, 404); assert.equal((await post('rein', { code: '999999' })).status, 404); assert.equal((await post('quatsch', {})).status, 400); assert.equal((await post('neu', [1, 2])).status, 200, 'Unsinnige Angaben fallen auf den Normalfall zurück');
  const { code, secret } = await post('neu', { figur: 'rot', name: 'Mia' }); assert.match(code, /^[1-9]\d{5}$/); assert.match(secret, /^[0-9a-f]{32}$/); for (let i = 0; i < 5; i++) assert.equal((await post('rein', { code, figur: 'rot' })).status, 200); assert.equal((await post('rein', { code })).status, 409, 'Der siebte bekommt keinen Platz');
  const s = await fetch(`${SEITE}?tisch=${code}`); assert.match(s.headers.get('x-robots-tag'), /noindex/); assert.match(await s.text(), /og:title" content="Mau-Mau: Setz dich dazu!/); assert.equal((await fetch(SEITE)).headers.get('x-robots-tag'), null);
  for (const k of ['tische', 'beigetreten', 'gestartet', 'beendet']) assert.equal(typeof (await (await fetch(ROOT + '/api/mau-mau/stats')).json())[k], 'number');
});

test('Niemand bekommt fremde Karten geschickt, auch nicht über die Leitung', { skip, timeout: 60000 }, async () => {
  const a = await post('neu', { name: 'A' }), b = await post('rein', { code: a.code, name: 'B' }); const hoertB = lausche(b.code, b.secret, 14000), hoertA = lausche(a.code, a.secret, 14000), ws = lausche.ws; await new Promise((r) => setTimeout(r, 600)); ws.sende({ type: 'start' }); const [vonB, vonA] = await Promise.all([hoertB, hoertA]);
  for (const alles of [vonA, vonB]) {
    const spiele = alles.filter((m) => m.raum?.spiel && m.raum.phase === 'laeuft'); assert.ok(spiele.length > 15, 'Es kam etwas an: ' + spiele.length); let fremd = 0;
    for (const m of spiele) { const { raum, ev } = m; assert.ok(!/"secret"/.test(JSON.stringify(m))); assert.equal(raum.spiel.haende, null); assert.equal(raum.spiel.hand.length, raum.spiel.zahl[raum.ich]); for (const e of ev) if (e.a === 'zieht' && e.p !== raum.ich) { fremd++; assert.equal(e.k, undefined); } } assert.ok(fremd > 0, 'Auch andere haben gezogen');
  }
  const erste = (l) => l.find((m) => m.raum?.spiel?.ph === 'gibt').raum, x = erste(vonA), y = erste(vonB); assert.notEqual(x.ich, y.ich); assert.equal(new Set([...x.spiel.hand, ...y.spiel.hand]).size, 12);
});

test('Freunde: Link und Code, Computer einstellen, gemeinsame Runde, Neuladen, Nachrücken, Weggehen', { skip, timeout: 150000 }, () => mitBrowser(async (handy) => {
  const A = await handy('A'), B = await handy('B'), C = await handy('C'); await A.goto(SEITE); await A.tap('#btnFreunde'); await A.tap('#figuren button:nth-child(1)'); await A.fill('#name', 'Mia'); await A.tap('#btnLos'); const code = (await A.textContent('.code b')).trim(); assert.match(code, /^[1-9]\d{5}$/); assert.match(await A.textContent('#warteText'), /Verschick den Link/);
  await B.goto(`${SEITE}?tisch=${code}`); assert.match(await B.textContent('#wahlTitel'), /eingeladen/); await B.tap('#figuren button:nth-child(1)'); await B.fill('#name', 'Papa'); await B.tap('#btnLos'); await warte(A, () => window.__mm.raum.sitze.length === 2); await warte(B, () => /Warte, bis Mia/.test(document.getElementById('warteText').textContent)); assert.equal(await B.locator('#warteKnoepfe .los').count(), 1, 'Nur der Gastgeber kann starten'); assert.equal(await B.locator('.zaehler').count(), 0);
  assert.equal(await A.textContent('.zaehler b'), '2'); await A.tap('.zaehler button:last-child'); await warte(A, () => document.querySelector('.zaehler b').textContent === '3'); await A.tap('.zaehler button:nth-child(2)'); await A.waitForFunction(() => document.querySelector('.zaehler b').textContent === '2'); await A.tap('.zaehler button:nth-child(2)'); await warte(A, () => window.__mm.raum.n === 3);
  await A.locator('#warteKnoepfe .los').last().tap(); for (const p of [A, B]) await warte(p, () => window.__mm.ort === 'spiel'); assert.equal(await namen(A), await namen(B)); assert.equal((await namen(A)).split(',').filter((n) => n.endsWith('*')).length, 1); for (const p of [A, B]) assert.equal(await p.locator('.sitz').count(), 2);
  for (const p of [A, B]) await warte(p, () => window.__mm.T.hand.length === 6 && window.__mm.T.liegt.length >= 1, null, 20000); const haende = await Promise.all([A, B].map((p) => p.evaluate(() => window.__mm.raum.spiel.hand))); assert.equal(new Set(haende.flat()).size, haende.flat().length, 'Keine Karte doppelt');
  const platz = await B.evaluate(() => window.__mm.raum.ich); await B.reload(); await warte(B, () => window.__mm?.ort === 'spiel'); assert.equal(await B.evaluate(() => window.__mm.raum.ich), platz, 'Nach dem Neuladen sitzt man wieder am selben Platz'); assert.deepEqual(await B.evaluate(() => window.__mm.T.hand.map((o) => o.k).sort()), await B.evaluate(() => [...window.__mm.raum.spiel.hand].sort()));
  await C.goto(SEITE); await C.tap('#btnFreunde'); await C.tap('#btnCode'); await C.fill('#codeFeld', code); await C.tap('#codeForm .los'); await C.tap('#btnLos'); await warte(C, () => window.__mm.ort === 'spiel'); assert.match(await C.textContent('#banner'), /Du bist/); await warte(A, () => window.__mm.raum.sitze.every((s) => !s.npc)); await warte(A, () => /echter Mensch/.test(document.getElementById('toast').textContent));
  await C.evaluate(() => document.querySelector('.sitz').click()); await C.locator('#wurfmenue button').first().tap(); await warte(C, () => document.querySelector('.fleck')); await B.tap('#btnPause'); assert.match(await B.textContent('#pauseText'), /läuft weiter/); await B.tap('#btnRaus'); await warte(B, () => window.__mm.ort === 'menu'); await warte(A, () => /macht der Computer weiter/.test(document.getElementById('toast').textContent)); assert.equal(await A.evaluate(() => window.__mm.raum.sitze.filter((s) => s.npc).length), 1);
  for (const p of [A, C]) await spieltSelbst(p); for (const p of [A, C]) await p.waitForSelector('#ende[open]', { timeout: 90000 }); assert.equal(await A.evaluate(() => window.__mm.raum.rang.join()), await C.evaluate(() => window.__mm.raum.rang.join()));
  for (const p of [A, C]) await p.evaluate(() => clearInterval(window.__auto)); await C.tap('#btnNochmal'); await warte(C, () => /1 von 2/.test(document.getElementById('btnNochmal').textContent)); await A.tap('#btnNochmal'); for (const p of [A, C]) await warte(p, () => window.__mm.raum.partie === 2 && !document.getElementById('ende').open); assert.equal(await A.evaluate(() => window.__mm.raum.sitze.reduce((a, s) => a + s.siege, 0)), 1, 'Die Krone bleibt stehen');
}));

test('Zu zweit spielen, ein Dritter kommt mitten in der Runde dazu und ist ab der nächsten dabei', { skip, timeout: 120000 }, () => mitBrowser(async (handy) => {
  const A = await handy('A'), B = await handy('B'), C = await handy('C'), rein = async (p, c) => { await p.goto(`${SEITE}?tisch=${c}`); await p.tap('#btnLos'); await warte(p, () => window.__mm.raum); }; await A.goto(SEITE); await A.tap('#btnFreunde'); await A.tap('#btnLos'); await warte(A, () => window.__mm.raum); const code = await A.evaluate(() => window.__mm.raum.code); await rein(B, code); await warte(A, () => window.__mm.raum.sitze.length === 2); for (let i = 0; i < 2; i++) { const n = await A.evaluate(() => window.__mm.raum.n); await A.tap('.zaehler button:nth-child(2)'); await warte(A, (n) => window.__mm.raum.n < n, n); }
  assert.ok(await A.locator('.zaehler button:nth-child(2)').isDisabled()); await A.locator('#warteKnoepfe .los').last().tap(); await warte(A, () => window.__mm.ort === 'spiel'); assert.equal(await A.locator('.sitz').count(), 1); await rein(C, code); assert.match(await C.textContent('#warteText'), /Ab der nächsten Runde/); assert.equal(await C.evaluate(() => window.__mm.raum.spiel.hand.length), 0);
  for (const p of [A, B]) await spieltSelbst(p); for (const p of [A, B]) { await p.waitForSelector('#ende[open]', { timeout: 90000 }); await p.evaluate(() => clearInterval(window.__auto)); } for (const p of [A, B]) await p.tap('#btnNochmal'); for (const p of [A, B, C]) await warte(p, () => window.__mm.ort === 'spiel' && window.__mm.raum.partie === 2); for (const p of [A, B, C]) assert.equal(await p.locator('.sitz').count(), 2);
}));

test('Offene Runde: zwei Suchende sitzen am selben Tisch, allein darf man sofort starten und der Nächste rückt nach', { skip, timeout: 120000 }, () => mitBrowser(async (handy) => {
  const A = await handy('A'), B = await handy('B'), C = await handy('C'), suche = async (p) => { await p.goto(SEITE); await p.tap('#btnSuche'); assert.ok(await p.locator('#fName').isHidden()); await p.tap('#btnLos'); await warte(p, () => window.__mm.raum); };
  await suche(A); assert.equal(await A.evaluate(() => window.__mm.raum.phase), 'warten'); await A.waitForTimeout(1200); const uhr = +await A.textContent('#warteUhr b'); assert.ok(uhr >= 25 && uhr <= 30, 'Uhr zeigt ' + uhr); assert.ok((await (await fetch(ROOT + '/api/mau-mau/offen')).json()).wartet >= 1);
  await suche(B); assert.equal(await B.evaluate(() => window.__mm.raum.code), await A.evaluate(() => window.__mm.raum.code)); const t = Date.now(); await warte(A, () => window.__mm.raum.phase === 'laeuft', null, 40000); const s = (Date.now() - t) / 1000; assert.ok(s > 27 && s < 34, `gestartet nach ${s.toFixed(1)} s`); assert.equal(await A.locator('.sitz').count(), 3); assert.equal((await namen(A)).split(',').filter((n) => n.endsWith('*')).length, 2);
  await suche(C); await warte(C, () => window.__mm.ort === 'spiel'); assert.equal(await C.evaluate(() => window.__mm.raum.code), await A.evaluate(() => window.__mm.raum.code), 'Der Nächste rückt in die laufende Runde nach');
}));
