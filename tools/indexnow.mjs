#!/usr/bin/env node
// Meldet neue und geänderte Seiten per IndexNow an Bing. Bing gibt sie an Yandex, Seznam, Naver und Yep weiter, Google macht nicht mit.
// Läuft nach jedem Push auf main von selbst bei GitHub: .github/workflows/bing-meldung.yml
//
//   node tools/indexnow.mjs --seit <commit>            zeigt nur, was gemeldet würde
//   node tools/indexnow.mjs --seit <commit> --senden   meldet die Seiten
//
// Gemeldet wird nur, was in der Sitemap steht, also nie Casino, Admin oder Konto.
// Bing will nur neue und geänderte Seiten hören. Deshalb gibt es bewusst keinen Schalter für „alle Seiten“.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('..', import.meta.url);
export const HOST = 'playsaal.com';
// Kein Geheimnis: Der Schlüssel liegt öffentlich unter /<schlüssel>.txt und beweist Bing nur, dass die Meldung von der Seite selbst kommt.
export const SCHLUESSEL = '351a99bc8dde757345fd4d9ec930d61b';

const adressen = (sitemap) => new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

// Geänderte Dateien -> Adressen: public/index.html -> /, public/spiele/dame.html -> /spiele/dame
export function seiten(dateien, sitemap) {
  const erlaubt = adressen(sitemap);
  const alle = dateien.filter((d) => /^public\/.+\.html$/.test(d)).map((d) => `https://${HOST}/` + d.slice(7, -5).replace(/^index$/, ''));
  return [...new Set(alle)].filter((u) => erlaubt.has(u));
}

// Fragt bewusst nur die Sitemap ab und nie die Spielseiten selbst, damit keine Besuche in der Statistik oder den Spielwetten landen.
export async function melde(urls, { endpunkt = 'https://api.indexnow.org/indexnow', karte = `https://${HOST}/sitemap.xml` } = {}) {
  const a = await fetch(karte).catch(() => null);
  const live = a?.ok ? adressen(await a.text()) : null;
  if (!live) console.warn('Live-Sitemap nicht erreichbar, melde ohne Gegenprobe.');
  const offen = live ? urls.filter((u) => !live.has(u)) : [];
  for (const u of offen) console.warn('Noch nicht online, übersprungen: ' + u);
  const liste = urls.filter((u) => !offen.includes(u));
  if (!liste.length) return { ok: true, status: 0, liste, offen };
  const r = await fetch(endpunkt, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: SCHLUESSEL, keyLocation: `https://${HOST}/${SCHLUESSEL}.txt`, urlList: liste })
  });
  return { ok: r.status === 200 || r.status === 202, status: r.status, liste, offen, text: await r.text() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seit = process.argv[process.argv.indexOf('--seit') + 1];
  if (!process.argv.includes('--seit') || !/^[0-9a-f]{7,40}$/.test(seit || '')) { console.error('Aufruf: node tools/indexnow.mjs --seit <commit> [--senden]'); process.exit(2); }
  const dateien = execFileSync('git', ['diff', '--name-only', '--no-renames', '--diff-filter=AM', seit, 'HEAD', '--', 'public'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  const urls = seiten(dateien, readFileSync(new URL('public/sitemap.xml', ROOT), 'utf8'));
  console.log(urls.length ? `${urls.length} neue oder geänderte Seiten:\n` + urls.join('\n') : 'Keine neue oder geänderte Seite.');
  if (urls.length && process.argv.includes('--senden')) {
    const e = await melde(urls);
    console.log(e.status ? `Antwort ${e.status}, gemeldet: ${e.liste.length}` : 'Nichts gemeldet.');
    if (!e.ok) console.error(e.text);
    // Rot statt still übergehen: In GitHub genügt dann „Re-run jobs“, verglichen wird wieder mit demselben Stand.
    if (e.offen.length) console.error(`${e.offen.length} Seiten waren noch nicht online. Diesen Lauf später wiederholen.`);
    if (!e.ok || e.offen.length) process.exit(1);
  }
}
