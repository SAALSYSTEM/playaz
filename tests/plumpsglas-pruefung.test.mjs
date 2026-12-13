// Prüf-Funktion für PLUMPSGLAS (supabase/functions/plumpsglas-lauf/handler.js), ohne Netzwerk.
// Start: node --test tests/plumpsglas-pruefung.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { behandle, berlinTag } from '../supabase/functions/plumpsglas-lauf/handler.js';
import * as E from '../supabase/functions/plumpsglas-lauf/engine.js';

const UID = '33333333-3333-4333-8333-333333333333';
const env = { url: 'https://x.supabase.co', serviceKey: 'service-geheim' };
const JETZT = new Date('2026-12-13T10:00:00Z');
const SEED = berlinTag(JETZT);

function botLauf(seed) {
  const st = E.neu(seed, E.TAG_LIMIT); let r = 11;
  const rand = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  while (!st.over) {
    if (E.bereit(st) && st.t % 33 === 0) { let z = null; for (const b of st.bodies) if (b.s === st.held && (!z || b.y < z.y)) z = b; E.abwerfen(st, z ? z.x : E.W * rand()); }
    E.schritt(st);
  }
  return { v: E.SIM_VERSION, seed, zuege: E.kodiere(st.zuege), punkte: st.score, best: st.best };
}
const LAUF = botLauf(SEED);

function ersatz({ sitzungOk = true, rpcAntwort = { ok: true, platz_heute: 2, spieler_heute: 7, platz_monat: 4 } } = {}) {
  const aufrufe = [];
  const f = async (url, o) => {
    aufrufe.push({ url, o });
    if (url.endsWith('/auth/v1/user')) return sitzungOk ? new Response(JSON.stringify({ id: UID }), { status: 200 }) : new Response('{}', { status: 401 });
    if (url.endsWith('/rpc/plumpsglas_eintragen')) return new Response(JSON.stringify(rpcAntwort), { status: 200 });
    throw new Error('unerwartet ' + url);
  };
  return { f, aufrufe };
}
const anfrage = (body, { token = 'tok', origin = 'https://playsaal.com', methode = 'POST' } = {}) =>
  new Request('https://x.supabase.co/functions/v1/plumpsglas-lauf', { method: methode, headers: { origin, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: methode === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });
const json = async (r) => ({ status: r.status, ...(await r.json()) });
const rpcs = (a) => a.filter((x) => x.url.includes('/rpc/')).length;

test('Kopie der Engine ist aktuell', () => {
  assert.equal(readFileSync(new URL('../supabase/functions/plumpsglas-lauf/engine.js', import.meta.url), 'utf8'),
    readFileSync(new URL('../public/spiele/plumpsglas/engine.js', import.meta.url), 'utf8'), 'node tools/edge-sync.mjs ausführen');
});

test('echtes Glas wird nachgespielt und eingetragen (Punkte vom Server)', async () => {
  const { f, aufrufe } = ersatz();
  const r = await json(await behandle(anfrage(LAUF), env, f, JETZT));
  assert.equal(r.verifiziert, true); assert.equal(r.punkte, LAUF.punkte); assert.equal(r.platz_heute, 2);
  const body = JSON.parse(aufrufe.find((a) => a.url.includes('/rpc/')).o.body);
  assert.deepEqual([body.p_user, body.p_seed, body.p_punkte, body.p_best, body.p_version], [UID, SEED, LAUF.punkte, LAUF.best, E.SIM_VERSION]);
  assert.equal(aufrufe.find((a) => a.url.includes('/rpc/')).o.headers.authorization, 'Bearer service-geheim');
});

test('erfundene Punkte, geänderte Züge oder fremder Tag werden abgelehnt', async () => {
  const teile = LAUF.zuege.split(';');
  const verschoben = [...teile]; verschoben[5] = verschoben[5].split('.')[0] + '.' + ((Number(verschoben[5].split('.')[1]) + 400) % 3200);
  for (const lauf of [{ ...LAUF, punkte: LAUF.punkte + 10 }, { ...LAUF, zuege: teile.slice(0, -3).join(';') }, { ...LAUF, zuege: verschoben.join(';') }, { ...LAUF, zuege: 'x' }]) {
    const { f, aufrufe } = ersatz();
    const r = await json(await behandle(anfrage(lauf), env, f, JETZT));
    assert.equal(r.verifiziert, false, JSON.stringify(r));
    assert.equal(rpcs(aufrufe), 0, 'nichts eingetragen');
  }
});

test('nur heute und gestern zählen, alte Version nicht', async () => {
  const { f } = ersatz();
  const vorgestern = botLauf(berlinTag(JETZT, -2));
  assert.equal((await json(await behandle(anfrage(vorgestern), env, f, JETZT))).grund, 'tag');
  assert.equal((await json(await behandle(anfrage({ ...LAUF, v: E.SIM_VERSION + 1 }), env, f, JETZT))).grund, 'version');
  const gestern = botLauf(berlinTag(JETZT, -1));
  assert.equal((await json(await behandle(anfrage(gestern), env, f, JETZT))).verifiziert, true);
});

test('ohne Anmeldung, falsche Methode, kaputtes JSON, CORS nur für playsaal.com, Datenbank-Gründe', async () => {
  const { f } = ersatz();
  assert.equal((await behandle(anfrage(LAUF, { token: '' }), env, f, JETZT)).status, 401);
  assert.equal((await behandle(anfrage(LAUF), env, ersatz({ sitzungOk: false }).f, JETZT)).status, 401);
  assert.equal((await behandle(anfrage('{kaputt'), env, f, JETZT)).status, 400);
  assert.equal((await behandle(anfrage({ ...LAUF, punkte: 0 }), env, f, JETZT)).status, 400);
  assert.equal((await behandle(anfrage(null, { methode: 'GET' }), env, f, JETZT)).status, 405);
  const o = await behandle(anfrage(null, { methode: 'OPTIONS' }), env, f, JETZT);
  assert.equal(o.headers.get('access-control-allow-origin'), 'https://playsaal.com');
  const fremd = await behandle(anfrage(LAUF, { origin: 'https://boese.example' }), env, ersatz().f, JETZT);
  assert.equal(fremd.headers.get('access-control-allow-origin'), null);
  assert.equal((await json(await behandle(anfrage(LAUF), env, ersatz({ rpcAntwort: { ok: false, grund: 'zu_oft' } }).f, JETZT))).grund, 'zu_oft');
});
