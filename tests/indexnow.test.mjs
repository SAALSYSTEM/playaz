// Bing-Meldung (IndexNow): richtige Adressen, nichts Verstecktes, nichts vor dem Livegang. Gesendet wird nur an einen Ersatz-Empfänger auf diesem Rechner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { HOST, SCHLUESSEL, seiten, melde } from '../tools/indexnow.mjs';
const lies = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const karte = lies('sitemap.xml');

// Nachgestellte Live-Sitemap und Bing-Annahme; gibt zurück, was angekommen ist
async function empfang(urls, { sitemap = karte, status = 202 } = {}) {
  const post = [];
  const s = createServer((q, a) => {
    if (q.method === 'GET') { a.writeHead(sitemap ? 200 : 503); a.end(sitemap || ''); return; }
    let b = ''; q.on('data', (d) => { b += d; }).on('end', () => { post.push({ typ: q.headers['content-type'], ...JSON.parse(b) }); a.writeHead(status); a.end('Antwort'); });
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const basis = `http://127.0.0.1:${s.address().port}`;
  try { return { e: await melde(urls, { endpunkt: basis + '/indexnow', karte: basis + '/sitemap.xml' }), post }; } finally { s.closeAllConnections(); s.close(); }
}

test('Schlüsseldatei liegt im Hauptordner und enthält genau den Schlüssel', () => {
  assert.match(SCHLUESSEL, /^[0-9a-f]{32}$/);
  assert.equal(lies(SCHLUESSEL + '.txt'), SCHLUESSEL);
});
test('Dateien werden zu den Adressen aus der Sitemap', () => {
  const d = ['public/index.html', 'public/kinderspiele.html', 'public/regeln.html', 'public/regeln/muehle.html', 'public/spiele/hitzkoepfe.html', 'public/spiele/hitzkoepfe.html'];
  assert.deepEqual(seiten(d, karte), ['/', '/kinderspiele', '/regeln', '/regeln/muehle', '/spiele/hitzkoepfe'].map((p) => `https://${HOST}${p}`));
});
test('Casino, Admin, Konto, Fehlerseite, Skripte und Bilder werden nie gemeldet', () => {
  const d = ['spiele/texas-holdem.html', 'spiele/roulette.html', 'spiele/rocket-reels.html', 'admin.html', 'konto.html', '404.html', 'umzug.html', 'spiele/muehle/game.js', 'bilder/muehle.webp', 'sitemap.xml'].map((f) => 'public/' + f);
  assert.deepEqual(seiten([...d, 'README.md', 'tools/seo.mjs'], karte), []);
});
test('Meldung enthält Domain, Schlüssel und nur Seiten, die schon online sind', async () => {
  const neu = `https://${HOST}/spiele/gibt-es-noch-nicht`, da = `https://${HOST}/spiele/dame`;
  const { e, post } = await empfang([da, neu]);
  assert.ok(e.ok); assert.equal(post.length, 1); assert.deepEqual(e.offen, [neu]);
  assert.deepEqual(post[0], { typ: 'application/json; charset=utf-8', host: HOST, key: SCHLUESSEL, keyLocation: `https://${HOST}/${SCHLUESSEL}.txt`, urlList: [da] });
});
test('Nichts online: es wird nichts gesendet. Abgelehnte Meldung: Fehler. Sitemap nicht erreichbar: trotzdem melden', async () => {
  const da = `https://${HOST}/spiele/dame`;
  const leer = await empfang([`https://${HOST}/spiele/gibt-es-noch-nicht`]); assert.equal(leer.e.offen.length, 1); assert.equal(leer.post.length, 0);
  const nein = await empfang([da], { status: 403 }); assert.equal(nein.e.ok, false); assert.equal(nein.e.status, 403);
  const blind = await empfang([da], { sitemap: null }); assert.deepEqual(blind.post[0].urlList, [da]);
});
