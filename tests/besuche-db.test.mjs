// Datenbankteil der Besuchermessung gegen PGlite (alle Migrationen, kein Netzwerk).
// Frühere Tage werden durch Zurückdatieren der Zeilen nachgestellt.
// Start: npm i --no-save @electric-sql/pglite && node --test tests/besuche-db.test.mjs   (oder PGLITE_PATH=…)
import { test as echt, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const MIG = join(dirname(fileURLToPath(import.meta.url)), '../supabase/migrations');
const ADM = '33333333-3333-4333-8333-333333333333', A = '11111111-1111-4111-8111-111111111111';
let db, fehlt = false, funktionenVorher, funktionenNachher;
const test = (n, f) => echt(n, (t) => (fehlt ? t.skip('PGlite nicht installiert') : f(t)));
const q = async (sql, p) => (await db.query(sql, p)).rows;
const eins = async (sql, p) => (await q(sql, p))[0];
const NEU = '20261222081000_besuchermessung.sql';
const fingerabdruck = () => q(`select p.oid::regprocedure::text as f, md5(pg_get_functiondef(p.oid)) as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','private') and p.proname !~ 'besuch' order by 1`);

async function als(rolle, uid, sql, p, ip = '203.0.113.7', ua = 'Mozilla/5.0 Handy A') {
  await db.query("select set_config('request.jwt.claim.sub', $1, false), set_config('request.headers', $2, false)", [uid || '', JSON.stringify({ 'cf-connecting-ip': ip, 'user-agent': ua })]);
  await db.exec('set role ' + rolle);
  try { return (await db.query(sql, p)).rows; } finally { await db.exec('reset role'); }
}
const melde = async (art, seite = '', quelle = 'direkt', ip, ua) => (await als('anon', null, 'select public.besuch_melden($1,$2,$3) as r', [art, seite, quelle], ip, ua))[0].r;
const leer = () => db.exec('truncate private.besuch_salz, private.besuch_heute, private.besuch_heute_spiel, private.besuch_tag, private.besuch_quelle, private.besuch_spiel, private.rate_limits');
const admin = async (tage, bis) => (await als('authenticated', ADM, 'select public.admin_besuche($1,$2) as r', [tage, bis]))[0].r;
const heute = async () => (await eins("select (now() at time zone 'Europe/Berlin')::date::text as d")).d;

before(async () => {
  const P = process.env.PGLITE_PATH; let pg, crypto;
  try {
    pg = await import(P ? pathToFileURL(join(P, 'dist/index.js')).href : '@electric-sql/pglite');
    crypto = await import(P ? pathToFileURL(join(P, 'dist/contrib/pgcrypto.js')).href : '@electric-sql/pglite/contrib/pgcrypto');
  } catch (e) { fehlt = true; return; }
  db = new pg.PGlite({ extensions: { pgcrypto: crypto.pgcrypto } });
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema extensions; create extension pgcrypto with schema extensions;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, extensions, auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated; grant select on auth.users to service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    insert into auth.users values ('${A}','a@example.org'), ('${ADM}','admin@example.org');`);
  for (const f of readdirSync(MIG).filter((x) => x.endsWith('.sql')).sort()) {
    if (f === NEU) funktionenVorher = await fingerabdruck();
    await db.exec(readFileSync(join(MIG, f), 'utf8'));
    if (f === NEU) funktionenNachher = await fingerabdruck();
  }
  await db.query('insert into private.admins (user_id) values ($1)', [ADM]);
});

test('Migration ändert keine bestehende Funktion; Meldungen fassen die Spielstatistik nicht an', async () => {
  assert.ok(funktionenVorher.length > 20); assert.deepEqual(funktionenNachher, funktionenVorher);
  await leer(); const vorher = await q('select * from private.stat_daily');
  for (const a of ['aufruf', 'start', 'a10', 'a60']) await melde(a, 'glibber');
  assert.deepEqual(await q('select * from private.stat_daily'), vorher);
  assert.equal((await eins('select count(*)::int n from private.stat_seen')).n, 0);
});
test('Mehrfachbesuche: gleicher Browser im selben Netz zählt am Tag einmal, Seitenaufrufe zählen alle', async () => {
  await leer();
  await melde('aufruf', '', 'google'); await melde('aufruf', '', 'direkt'); await melde('aufruf', 'glibber', 'intern'); await melde('aufruf', 'kruemel', 'intern');
  await melde('aufruf', '', 'bing', '203.0.113.7', 'Mozilla/5.0 Handy B'); await melde('aufruf', '', 'ki', '198.51.100.2');
  const t = await eins('select * from private.besuch_tag');
  assert.equal(t.aufrufe, 6); assert.equal(t.besucher, 3);
  assert.deepEqual(await q('select quelle, besucher from private.besuch_quelle order by 1'), [{ quelle: 'bing', besucher: 1 }, { quelle: 'google', besucher: 1 }, { quelle: 'ki', besucher: 1 }]);
});
test('Aktiv ab 10 und 60 Sekunden: je Besucher einmal am Tag, je Spiel getrennt, erste Herkunft bleibt', async () => {
  await leer();
  await melde('aufruf', '', 'google');
  for (const g of ['glibber', 'kruemel', 'glibber']) for (const a of ['aufruf', 'start', 'a10']) await melde(a, g, 'intern');
  await melde('a60', 'glibber', 'intern'); await melde('aufruf', 'glibber', 'direkt', '198.51.100.9'); await melde('start', 'glibber', 'direkt', '198.51.100.9');
  const t = await eins('select * from private.besuch_tag');
  assert.deepEqual([t.aufrufe, t.starts, t.laeufe10, t.laeufe60, t.besucher, t.aktiv10, t.aktiv60], [5, 4, 3, 1, 2, 1, 1]);
  assert.deepEqual(await q('select quelle, besucher, aktiv10, aktiv60 from private.besuch_quelle order by 1'), [{ quelle: 'direkt', besucher: 1, aktiv10: 0, aktiv60: 0 }, { quelle: 'google', besucher: 1, aktiv10: 1, aktiv60: 1 }]);
  const g = await eins("select * from private.besuch_spiel where spiel = 'glibber'");
  assert.deepEqual([g.aufrufe, g.starts, g.laeufe10, g.laeufe60, g.besucher, g.aktiv10, g.aktiv60], [3, 3, 2, 1, 2, 1, 1]);
});
test('Gespeichert wird weder IP noch Browserkennung; Spielzeilen sind nicht mit dem Besucher verknüpft', async () => {
  await leer(); await melde('a60', 'glibber', 'google', '203.0.113.77', 'Mozilla/5.0 Geheimgerät'); await melde('a10', 'kruemel', 'intern', '203.0.113.77', 'Mozilla/5.0 Geheimgerät');
  let alles = '';
  for (const t of ['besuch_salz', 'besuch_heute', 'besuch_heute_spiel', 'besuch_tag', 'besuch_quelle', 'besuch_spiel', 'rate_limits']) alles += JSON.stringify(await q('select * from private.' + t));
  assert.doesNotMatch(alles, /203\.0\.113|Geheim|Mozilla/);
  const h = (await q('select pruefwert from private.besuch_heute')).map((x) => x.pruefwert), s = (await q('select pruefwert from private.besuch_heute_spiel')).map((x) => x.pruefwert);
  assert.equal(new Set([...h, ...s]).size, 3);
});
test('Tageswechsel: Zufallswert und Prüfwerte verschwinden, derselbe Browser ist wieder neu, Summen bleiben', async () => {
  await leer(); await melde('a10', 'glibber', 'google'); const alt = (await eins('select pruefwert from private.besuch_heute')).pruefwert;
  for (const t of ['besuch_salz', 'besuch_heute', 'besuch_heute_spiel', 'besuch_tag', 'besuch_quelle', 'besuch_spiel']) await db.exec(`update private.${t} set day = day - 1`);
  await db.exec("update private.rate_limits set window_start = window_start - interval '1 day 1 hour'");
  await melde('aufruf', '', 'direkt'); // erstes Signal des neuen Tages räumt auf
  const h = await q('select day::text as day, pruefwert from private.besuch_heute');
  assert.equal(h.length, 1); assert.equal(h[0].day, await heute()); assert.notEqual(h[0].pruefwert, alt);
  assert.equal((await eins('select count(*)::int n from private.besuch_salz')).n, 1); assert.equal((await eins('select count(*)::int n from private.besuch_heute_spiel')).n, 0);
  assert.equal((await eins('select sum(besucher)::int n from private.besuch_tag')).n, 2);
  await db.exec("update private.besuch_heute set day = day - 1; update private.besuch_salz set day = day - 1; select private.besuch_aufraeumen()");
  assert.equal((await eins('select (select count(*) from private.besuch_heute)::int + (select count(*) from private.besuch_salz)::int n')).n, 0);
});
test('Ungültiges, Bots und Fluten zählen nicht', async () => {
  await leer();
  for (const a of [['quatsch', ''], [null, ''], ['aufruf', 'gibtsnicht'], ['a10', '']]) assert.equal((await melde(a[0], a[1])).ok, false);
  for (const ua of ['Googlebot/2.1', 'HeadlessChrome', '']) assert.equal((await melde('aufruf', '', 'google', '203.0.113.7', ua)).ok, false);
  assert.equal((await q('select * from private.besuch_tag')).length, 0);
  await melde('aufruf', '', 'https://geheim.example/pfad'); assert.equal((await eins('select quelle from private.besuch_quelle')).quelle, 'direkt');
  let n = 0; for (let i = 0; i < 320; i++) if ((await melde('aufruf', '', 'direkt', '192.0.2.1', 'Mozilla ' + i)).ok) n++;
  assert.equal(n, 300);
});
test('Alle vier bisherigen Lücken in der Spielliste sind meldbar (Riffbande und die drei Freundespiele)', async () => {
  await leer(); for (const g of ['riffbande', 'blitzduell', 'blindgekritzelt', 'kopfgleich']) assert.equal((await melde('start', g)).ok, true, g);
  const r = (await als('anon', null, "select public.statistik_melden('44444444-4444-4444-8444-444444444444', 'riffbande', '[{\"k\":\"start\",\"r\":\"p\"}]') as r"))[0].r;
  assert.equal(r.ok, true); assert.equal((await eins("select starts from private.stat_daily where game_slug = 'riffbande'")).starts, 1);
  await db.exec("delete from private.stat_daily where game_slug = 'riffbande'; delete from private.stat_seen");
});
test('Rechte: Tabellen gesperrt, Auswertung nur für Admins', async () => {
  for (const t of ['besuch_heute', 'besuch_salz', 'besuch_tag']) for (const r of ['anon', 'authenticated']) await assert.rejects(als(r, A, 'select * from private.' + t), /permission denied/);
  await assert.rejects(als('anon', null, 'select public.admin_besuche(7, null)'), /permission denied/);
  await assert.rejects(als('authenticated', A, 'select public.admin_besuche(7, null)'), /Keine Berechtigung/);
  await assert.rejects(als('anon', null, 'select private.besuch_aufraeumen()'), /permission denied/);
  await assert.rejects(admin(5, null), /Zeitraum/);
});
test('Vorperiode: Tag, 7 und 30 Tage grenzen lückenlos und ohne Überschneidung an', async () => {
  await leer(); const h = await heute();
  await db.query("insert into private.besuch_tag (day, aufrufe, besucher, aktiv10) select $1::date - g, 10, 1, 1 from generate_series(0, 70) g", [h]);
  await db.query("insert into private.besuch_quelle (day, quelle, besucher) select $1::date - g, 'google', 1 from generate_series(0, 70) g", [h]);
  await db.query("insert into private.besuch_spiel (day, spiel, besucher, aktiv10) select $1::date - g, 'glibber', 1, 1 from generate_series(0, 70) g", [h]);
  for (const n of [1, 7, 30]) {
    const r = await admin(n, null); // ohne Angabe: bis gestern
    assert.equal(Number(r.summe.besucher), n); assert.equal(Number(r.vorher.besucher), n); assert.equal(r.tage.length, n);
    assert.equal(Number(r.quellen[0].besucher), n); assert.equal(Number(r.quellen[0].vorher), n); assert.equal(Number(r.spiele[0].vorher), n);
    assert.equal((new Date(h) - new Date(r.bis)) / 864e5, 1); assert.equal((new Date(r.von) - new Date(r.vor_bis)) / 864e5, 1);
  }
});
