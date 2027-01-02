// KI-Schnittstelle /mcp und reservierte Räume am lokalen Worker, dazu zwei Handys über denselben Link.
// Start: npx wrangler dev --local --port 8787, dann KI_LOCAL=http://127.0.0.1:8787 node --test tests/ki.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { Reserviert, freierCode, DAUER } from '../src/reserviert.js';

const ROOT = process.env.KI_LOCAL, skip = !ROOT, NEU = '2026-07-28', P = 'io.modelcontextprotocol/';
const lade = () => { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return r(join(execSync('npm root -g').toString().trim(), 'playwright')); } };
const sende = async (body, kopf = {}) => { const r = await fetch(ROOT + '/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...kopf }, body: typeof body === 'string' ? body : JSON.stringify(body) }); const t = await r.text(); return { status: r.status, kopf: r.headers, ...(t ? JSON.parse(t) : {}) }; };
const alt = (method, params) => sende({ jsonrpc: '2.0', id: 1, method, params }, { 'MCP-Protocol-Version': '2025-11-25' });
const neu = (method, params = {}, kopf = {}, meta = {}) => sende({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta: { [P + 'protocolVersion']: NEU, [P + 'clientCapabilities']: {}, ...meta } } }, { 'MCP-Protocol-Version': NEU, 'Mcp-Method': method, ...(params.name ? { 'Mcp-Name': params.name } : {}), ...kopf });
const hier = (link) => { assert.ok(link.startsWith('https://playsaal.com/spiele/') || link.startsWith(ROOT + '/spiele/'), link); return ROOT + new URL(link).pathname + new URL(link).search; };   // wrangler dev gibt sich als playsaal.com aus
const rufe = async (name, args) => (await alt('tools/call', { name, arguments: args })).result;
const raum = async (args) => { const r = await rufe('raum_erstellen', args); assert.ok(!r.isError, JSON.stringify(r)); return r.structuredContent; };
const post = async (weg, b) => { const r = await fetch(`${ROOT}/api/${weg}`, { method: 'POST', headers: { Origin: ROOT, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...await r.json() }; };

test('Reservierung: gilt 24 Stunden, bleibt ohne Raum bestehen und räumt sich danach weg; belegte Codes werden übersprungen', async () => {
  const werte = new Map(), db = { alarm: null, async get(k) { return werte.get(k); }, async put(k, v) { werte.set(k, v); }, async delete(k) { werte.delete(k); }, async setAlarm(t) { db.alarm = t; }, async deleteAlarm() { db.alarm = null; } };
  const r = new Reserviert(db); await r.lade(); assert.equal(r.gilt(0), false); assert.equal(await r.setze({ vor: 'main', n: 4 }, 1000), 1000 + DAUER); assert.equal(db.alarm, 1000 + DAUER);
  const wieder = new Reserviert(db); await wieder.lade(); assert.equal(wieder.r.n, 4); db.alarm = 5; await wieder.ohneRaum(2000); assert.equal(db.alarm, 1000 + DAUER); assert.ok(werte.has('frei'));
  assert.equal(wieder.gilt(999 + DAUER), true); assert.equal(wieder.gilt(1000 + DAUER), false); await wieder.ohneRaum(1000 + DAUER); assert.equal(werte.size, 0); assert.equal(db.alarm, null);
  let n = 0; const p = await freierCode(async (c) => { assert.match(c, /^[1-9]\d{5}$/); return ++n < 3 ? new Response('', { status: 409 }) : Response.json({ bis: 7 }); }); assert.equal(n, 3); assert.equal(p.bis, 7);
  assert.equal(await freierCode(async () => new Response('', { status: 409 })), null);
});

test('Protokoll: ältere Fassungen mit initialize', { skip }, async () => {
  const i = await sende({ jsonrpc: '2.0', id: 'a', method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } }); assert.equal(i.status, 200); assert.equal(i.id, 'a'); assert.equal(i.result.protocolVersion, '2025-06-18'); assert.equal(i.result.serverInfo.title, 'PlaySaal');
  assert.equal((await sende({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } })).result.protocolVersion, '2025-11-25');
  assert.equal((await sende({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202); assert.deepEqual((await alt('ping')).result, {});
  const { tools } = (await alt('tools/list')).result; assert.deepEqual(tools.map((t) => t.name), ['spiele_finden', 'raum_erstellen']); for (const t of tools) { assert.ok(t.title); for (const h of ['readOnlyHint', 'destructiveHint', 'openWorldHint']) assert.equal(typeof t.annotations[h], 'boolean'); }
  assert.equal((await alt('quatsch')).error.code, -32601); assert.equal((await alt('tools/call', { name: 'toString' })).error.code, -32602);
});

test('Protokoll: Fassung 2026-07-28 ohne Sitzung, Kopfzeilen müssen passen', { skip }, async () => {
  const d = await neu('server/discover'); assert.equal(d.result.resultType, 'complete'); assert.ok(d.result.supportedVersions.includes(NEU)); assert.equal(d.result.cacheScope, 'public'); assert.equal(d.result._meta[P + 'serverInfo'].title, 'PlaySaal');
  assert.equal((await neu('tools/list')).result.tools.length, 2); assert.equal((await neu('tools/call', { name: 'spiele_finden', arguments: {} })).result.resultType, 'complete');
  assert.equal((await neu('tools/call', { name: 'spiele_finden' }, { 'Mcp-Name': `=?base64?${btoa('spiele_finden')}?=` })).status, 200);
  for (const [k, code] of [[{ 'Mcp-Method': 'ping' }, -32020], [{ 'MCP-Protocol-Version': '2025-11-25' }, -32020]]) { const r = await neu('tools/list', {}, k); assert.equal(r.status, 400); assert.equal(r.error.code, code); }
  const falsch = await neu('tools/call', { name: 'spiele_finden' }, { 'Mcp-Name': 'raum_erstellen' }); assert.equal(falsch.status, 400); assert.equal(falsch.error.code, -32020);
  const v = await neu('tools/list', {}, { 'MCP-Protocol-Version': '1900-01-01' }, { [P + 'protocolVersion']: '1900-01-01' }); assert.equal(v.error.code, -32022); assert.ok(v.error.data.supported.includes(NEU));
  assert.equal((await neu('tools/list', {}, {}, { [P + 'clientCapabilities']: undefined })).error.code, -32602); const q = await neu('quatsch'); assert.equal(q.status, 404); assert.equal(q.error.code, -32601);
});

test('Protokoll: fremder Ursprung, kaputte und zu große Anfragen', { skip }, async () => {
  const b = { jsonrpc: '2.0', id: 1, method: 'ping' }; assert.equal((await sende(b, { Origin: 'https://fremd.example' })).status, 403); assert.equal((await sende(b, { Origin: 'https://claude.ai' })).kopf.get('access-control-allow-origin'), 'https://claude.ai');
  assert.equal((await sende('{')).error.code, -32700); for (const x of [[b], null, { id: 1, method: 'ping' }, { ...b, id: {} }]) assert.equal((await sende(x)).status, 400); assert.equal((await sende({ ...b, x: 'x'.repeat(20000) })).status, 413); assert.equal((await sende(b, { 'Content-Type': 'text/plain' })).status, 415); assert.equal((await fetch(ROOT + '/mcp')).status, 405);
});

test('Spiele finden: nach Personenzahl und Art, Links führen zu echten Seiten, keine Kinderspiele-Sammlung', { skip }, async () => {
  const ids = async (a) => (await rufe('spiele_finden', a)).structuredContent.spiele.map((s) => s.id); assert.deepEqual(await ids({ personen: 5, art: 'live' }), ['hitzkoepfe', 'mau-mau']); assert.deepEqual(await ids({ personen: 2, art: 'live' }), ['hitzkoepfe', 'mau-mau', 'schneeballschlacht', 'blitzduell']); assert.deepEqual(await ids({ personen: 8, art: 'live' }), ['hitzkoepfe']); assert.deepEqual(await ids({ personen: 20, art: 'live' }), []);
  const alle = (await rufe('spiele_finden')).structuredContent.spiele; for (const s of alle) assert.equal((await fetch(hier(s.link))).status, 200, s.link);
  for (const a of [{ personen: 1 }, { personen: '3' }, { art: 'x' }, { quatsch: 1 }, [], { __proto__x: 1 }]) assert.equal((await rufe('spiele_finden', a)).isError, true, JSON.stringify(a));
});

test('Raum erstellen: falsche Angaben werden erklärt', { skip }, async () => {
  for (const [a, text] of [[{}, /fehlt/], [{ spiel: 'schach' }, /muss eines davon/], [{ spiel: 'blitzduell', personen: 4 }, /hitzkoepfe/], [{ spiel: 'hitzkoepfe', personen: 11 }, /2 bis 10/]]) { const r = await rufe('raum_erstellen', a); assert.equal(r.isError, true); assert.match(r.content[0].text, text); }
});

test('Reservierter Raum: Erster macht auf, Plätze zählen, nach dem Schließen öffnet derselbe Link neu', { skip }, async () => {
  for (const [spiel, weg, rein, wer, plaetze] of [['schneeballschlacht', 'schneeball', 'rein', {}, 2], ['blitzduell', 'blitzduell', 'join', { name: 'Mia' }, 2], ['hitzkoepfe', 'hitzkoepfe', 'rein', { name: 'Mia' }, 6], ['mau-mau', 'mau-mau', 'rein', { name: 'Mia' }, 6]]) {
    const r = await raum({ spiel, ...(plaetze > 2 ? { personen: 5 } : {}) }); assert.match(r.link, new RegExp(`/spiele/${spiel}\\?(raum|tisch)=${r.code}$`)); assert.ok(Math.abs(new Date(r.gueltig_bis) - Date.now() - DAUER) < 10000);
    let erster; const zugleich = await raum({ spiel }), zwei = await Promise.all([1, 2].map(() => post(`${weg}/${rein}`, { ...wer, code: zugleich.code }))); assert.deepEqual(zwei.map((p) => p.status), [200, 200]); assert.equal((await post(`${weg}/${rein}`, { ...wer, code: zugleich.code })).status, plaetze > 2 ? 200 : 409, 'Beide sitzen im selben Raum: ' + spiel);
    for (let i = 0; i < plaetze; i++) { const p = await post(`${weg}/${rein}`, { ...wer, code: r.code }); assert.equal(p.status, 200, spiel + i); assert.match(p.secret, /^[0-9a-f]{32}$/); erster ||= p; } assert.equal((await post(`${weg}/${rein}`, { ...wer, code: r.code })).status, 409, spiel);
    if (plaetze > 2) continue;                                                        // hier geht jeder einzeln, das prüft der Browser-Test
    const hallo = spiel === 'blitzduell' ? ['hello', 'leave'] : ['hallo', 'weg'], ws = new WebSocket(`${ROOT.replace('http', 'ws')}/api/${weg}/ws?code=${r.code}`, { headers: { Origin: ROOT } });
    await new Promise((gut, schlecht) => { ws.onopen = () => { ws.send(JSON.stringify({ type: hallo[0], secret: erster.secret, t: 1 })); ws.send(JSON.stringify({ type: hallo[1] })); }; ws.onclose = gut; ws.onerror = () => schlecht(new Error('ws ' + spiel)); setTimeout(() => schlecht(new Error('bleibt offen ' + spiel)), 8000).unref(); });
    assert.equal((await post(`${weg}/${rein}`, { ...wer, code: r.code })).status, 200, 'Link lebt weiter: ' + spiel);
  }
  assert.equal((await post('schneeball/rein', { code: '999999' })).status, 404); assert.ok((await (await fetch(ROOT + '/api/hitzkoepfe/stats')).json()).ki > 0);
});

test('Zwei Handys öffnen denselben Link und spielen los, auch nachdem der Tisch leer war', { skip, timeout: 120000 }, async () => {
  const b = await lade().chromium.launch({ args: ['--mute-audio'] }), fehler = [];
  const handy = async (n) => { const c = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }); await c.route('**/assets/playsaal*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: '' })); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(n + ': ' + e.message)); return p; };
  try {
    const A = await handy('A'), B = await handy('B');
    let r = await raum({ spiel: 'hitzkoepfe', personen: 2 }); const sitz = async (p) => { await p.goto(hier(r.link)); await p.tap('#btnLos'); await p.waitForFunction(() => window.__hk.raum?.phase === 'warten'); };
    await sitz(A); await A.goto('about:blank'); await A.goto(hier(r.link)); await A.waitForFunction(() => window.__hk.raum?.sitze.length === 1); await A.evaluate(() => window.__hk.quelle.sende({ type: 'weg' })); await A.waitForTimeout(300); await A.evaluate(() => sessionStorage.clear());
    await sitz(A); await sitz(B); await A.waitForFunction(() => window.__hk.raum.sitze.length === 2); assert.equal(await A.evaluate(() => window.__hk.raum.n), 4); await A.locator('#warteKnoepfe .los').last().tap(); for (const p of [A, B]) await p.waitForFunction(() => window.__hk.ort === 'spiel');
    r = await raum({ spiel: 'schneeballschlacht' }); for (const p of [A, B]) { await p.goto(hier(r.link)); await p.getByText('Annehmen').tap(); } for (const p of [A, B]) await p.getByText('Ich bin bereit!').tap(); for (const p of [A, B]) await p.waitForFunction(() => window.__back.ansicht === 'kampf');
    r = await raum({ spiel: 'blitzduell' }); for (const p of [A, B]) { await p.goto(hier(r.link)); await p.tap('#start'); } for (const p of [A, B]) await p.tap('#ready'); for (const p of [A, B]) await p.waitForFunction(() => !/Beide sind da/.test(document.getElementById('arena').textContent));
    assert.deepEqual(fehler, []);
  } finally { await b.close(); }
});
