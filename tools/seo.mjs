#!/usr/bin/env node
// SEO-Angaben aus EINER Quelle: den Kacheln in public/index.html (Name, Bild, Kategorien) plus Texten in tools/seo-daten.mjs.
//
//   node tools/seo.mjs            schreibt Startseiten-Metadaten, strukturierte Daten, „Über das Spiel“ je Spiel, Themenseiten, Sitemap
//   node tools/seo.mjs --pruefen  schreibt nichts, meldet veraltete Dateien (Exit 1)
//
// Neues Spiel: Kachel in index.html, Zeile in seo-daten.mjs, dann dieses Skript. Mehr ist für SEO nicht nötig.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPIELE, THEMEN } from './seo-daten.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PUB = join(ROOT, 'public');
const PRUEFEN = process.argv.includes('--pruefen');
const lies = (f) => readFileSync(join(PUB, f), 'utf8');
const veraltet = [];
function schreib(f, neu) {
  if (existsSync(join(PUB, f)) && lies(f) === neu) return;
  veraltet.push(f); if (!PRUEFEN) writeFileSync(join(PUB, f), neu);
}
const roh = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const halt = (t) => { console.error(t); process.exit(2); };

// Besuchermessung (assets/besuche.js) immer als Letztes vor </body>; Konfiguration nur, wo sie noch fehlt
function mitMessung(seite) {
  const h = seite.replace(/<!--besuche-->.*?<!--\/besuche-->/s, ''), i = h.lastIndexOf('</body>');
  if (i < 0) halt('</body> fehlt: ' + h.slice(0, 200));
  const cfg = h.includes('/assets/playsaal-config.js') ? '' : '<script src="/assets/playsaal-config.js" defer></script>';
  return h.slice(0, i) + `<!--besuche-->${cfg}<script src="/assets/besuche.js" defer></script><!--/besuche-->` + h.slice(i);
}

// ---- Quelle: Kacheln
let start = lies('index.html');
const ORIGIN = start.match(/<link rel="canonical" href="(https:\/\/[^/"]+)/)[1];
const spiele = new Map();
for (const m of start.matchAll(/<li class="kachel" ([^>]*)>.*?<img src="([^"]+)" width="(\d+)" height="(\d+)"/g)) {
  const a = Object.fromEntries([...m[1].matchAll(/data-([a-z]+)="([^"]*)"/g)].map((x) => [x[1], roh(x[2])]));
  if (spiele.has(a.slug)) continue;
  const d = SPIELE[a.slug]; if (!d) halt(`tools/seo-daten.mjs: Eintrag für „${a.slug}“ fehlt`);
  const seite = lies(`spiele/${a.slug}.html`);
  spiele.set(a.slug, { slug: a.slug, name: a.name, kat: a.kategorien.split(','), arten: a.arten.split(','), bild: m[2], b: m[3], h: m[4], ...d,
    og: (seite.match(/property="og:image" content="([^"]+)"/) || [])[1], beschreibung: roh((seite.match(/name="description" content="([^"]*)"/) || [, ''])[1]) });
}
for (const k of Object.keys(SPIELE)) if (!spiele.has(k)) halt(`tools/seo-daten.mjs: „${k}“ hat keine Kachel in index.html`);
const alle = [...spiele.values()], N = alle.length;
const gruppe = (s) => (s.kat.includes('casino') ? 'casino' : s.kat.includes('kinder') ? 'kinder' : 'rest');

// Casino-Kacheln stehen nur im eigenen, zugeklappten Abschnitt
const casinoTeil = (start.match(/<section class="block block-casino".*?<\/section>/s) || [''])[0];
for (const s of alle) if ((gruppe(s) === 'casino') !== casinoTeil.includes(`data-slug="${s.slug}"`)) halt(`index.html: ${s.slug} – Casino-Spiele gehören nur in <section id="casino">`);

// ---- Verwandte Spiele: Kinderspiele verlinken nur Kinderspiele, Casino wird nur von Casino verlinkt
const eingehend = new Map(alle.map((s) => [s.slug, 0]));
const verwandt = new Map();
const FREUNDE = ['blitzduell', 'blindgekritzelt', 'kopfgleich'];
for (const s of alle) {
  const g = gruppe(s);
  const wahl = alle.filter((x) => x !== s && gruppe(x) === g).map((x) => {
    const p = 3 * x.kat.filter((k) => k !== 'kinder' && s.kat.includes(k)).length + 2 * x.arten.filter((k) => s.arten.includes(k)).length + (s.ab && s.ab === x.ab ? 1 : 0) + (FREUNDE.includes(s.slug) && FREUNDE.includes(x.slug) ? 20 : 0);
    return { x, p: p - 1.5 * eingehend.get(x.slug) };
  }).sort((a, b) => b.p - a.p || a.x.slug.localeCompare(b.x.slug)).slice(0, 4).map((e) => e.x);
  wahl.forEach((x) => eingehend.set(x.slug, eingehend.get(x.slug) + 1));
  verwandt.set(s.slug, wahl);
}
const ohne = [...eingehend].filter(([, n]) => !n).map(([s]) => s);
if (ohne.length) halt('Ohne eingehenden Link: ' + ohne.join(', '));
for (const t of THEMEN) for (const g of t.gruppen) for (const s of g.spiele) {
  if (!spiele.has(s)) halt(`Themenseite ${t.pfad}: unbekanntes Spiel ${s}`);
  if (gruppe(spiele.get(s)) === 'casino' || (t.kinder && gruppe(spiele.get(s)) !== 'kinder')) halt(`Themenseite ${t.pfad}: ${s} gehört dort nicht hin`);
}
const kinderFehlen = alle.filter((s) => gruppe(s) === 'kinder' && !THEMEN[0].gruppen.some((g) => g.spiele.includes(s.slug)));
if (kinderFehlen.length) halt('Fehlt auf /kinderspiele: ' + kinderFehlen.map((s) => s.slug).join(', '));

// ---- Startseite
const TITEL = 'Kostenlose Online-Spiele ohne Anmeldung – allein & mit Freunden | PlaySaal';
const TEXT = `${N} kostenlose Browserspiele fürs Handy und den PC: Kinderspiele, Rätsel, Brettspiele und Spiele mit Freunden. Ohne App, ohne Werbung, ohne Anmeldung.`;
const meta = (h, art, key, wert) => { const r = new RegExp(`(<meta ${art}="${key}" content=")[^"]*(")`); if (!r.test(h)) halt(`index.html: ${key} fehlt`); return h.replace(r, (_, a, b) => a + esc(wert) + b); };
start = start.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(TITEL)}</title>`);
start = meta(start, 'name', 'description', TEXT);
start = meta(start, 'property', 'og:title', TITEL);
start = meta(start, 'property', 'og:description', TEXT);
const offen = alle.filter((s) => gruppe(s) !== 'casino');
start = start.replace(/<script type="application\/ld\+json">.*?<\/script>/s, () => `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', name: 'PlaySaal', alternateName: 'PlayAZ', url: ORIGIN + '/', inLanguage: 'de' },
  // Casino bewusst nicht: die Liste beschreibt, was die Startseite ohne Auswahl zeigt
  { '@type': 'ItemList', name: 'Browserspiele auf PlaySaal', numberOfItems: offen.length, itemListElement: offen.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${ORIGIN}/spiele/${s.slug}` })) }] })}</script>`);
schreib('index.html', start);

// ---- Spielseiten: strukturierte Daten (nur wo noch keine von Hand stehen) und „Über das Spiel“
const thema = (s) => THEMEN.filter((t) => t.gruppen.some((g) => g.spiele.includes(s.slug)) && (gruppe(s) !== 'kinder' || t.kinder));
const EIGENE_TEXTE = FREUNDE; // haben Regeln sichtbar auf der Seite, dort nur die Links
function linkliste(s) {
  const l = [...verwandt.get(s.slug).map((x) => [`/spiele/${x.slug}`, x.name]), ...thema(s).map((t) => ['/' + t.pfad, 'Alle ' + t.kurz])];
  return `<ul>${l.map(([h, n]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}</ul>`;
}
for (const s of alle) {
  const f = `spiele/${s.slug}.html`;
  let h = lies(f).replace(/\n?<!--seo-ld-->.*?<!--\/seo-ld-->/s, '').replace(/<!--seo-info-->.*?<!--\/seo-info-->/s, '');
  if (!/"@type":\s*"VideoGame"/.test(h)) {
    const ld = { '@context': 'https://schema.org', '@type': 'VideoGame', name: s.name, url: `${ORIGIN}/spiele/${s.slug}`, description: s.beschreibung, image: s.og || ORIGIN + s.bild.split('?')[0], inLanguage: 'de',
      genre: s.arten, gamePlatform: 'Webbrowser', applicationCategory: 'Game', operatingSystem: 'Webbrowser', isAccessibleForFree: true,
      ...(s.ab ? { audience: { '@type': 'PeopleAudience', suggestedMinAge: s.ab } } : {}), offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@type': 'Organization', name: 'PlaySaal', url: ORIGIN + '/' } };
    // direkt hinter den Canonical-Link: der steht auf jeder Seite im <head>
    h = h.replace(/<link rel="canonical"[^>]*>/, (m) => `${m}\n<!--seo-ld--><script type="application/ld+json">${json(ld)}</script><!--/seo-ld-->`);
  }
  let block;
  if (EIGENE_TEXTE.includes(s.slug)) {
    block = `<nav class="mehr-spiele" aria-label="Weitere Spiele" style="display:block;max-width:690px;margin:24px auto 0;padding:0 16px;text-align:center"><h2>Weitere Spiele</h2>${linkliste(s).replace('<ul>', '<ul style="list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 20px">').replace(/<a /g, '<a style="display:inline-block;padding:10px 0" ')}</nav>`;
    const i = h.lastIndexOf('</main>'); if (i < 0) halt(f + ': </main> fehlt');
    h = h.slice(0, i) + `<!--seo-info-->${block}<!--/seo-info-->` + h.slice(i);
  } else {
    // Zugeklappt; öffnet sich im Spiel über das PlaySaal-Menü (assets/playsaal.js) bzw. das Spielmenü von Riffbande
    const zeilen = [['Spieler', s.spieler], ...(s.ab ? [['Alter', `ab ${s.ab} Jahren`]] : []), ['Geräte', 'Handy, Tablet und Computer'], ['Kosten', 'kostenlos, ohne Anmeldung und ohne Werbung']];
    block = `<section id="ps-info" hidden style="display:none"><h2>Über ${esc(s.name)}</h2><p>${esc(s.text)}</p><ul>${zeilen.map(([a, b]) => `<li>${a}: ${esc(b)}</li>`).join('')}</ul><h3>Ähnliche Spiele</h3>${linkliste(s)}</section>`;
    const i = h.lastIndexOf('</body>'); if (i < 0) halt(f + ': </body> fehlt');
    h = h.slice(0, i) + `<!--seo-info-->${block}<!--/seo-info-->` + h.slice(i);
  }
  schreib(f, mitMessung(h));
}

// ---- Themenseiten im Portal-Rahmen (Kopf, Menü und Fuß aus dem Impressum)
const rahmen = lies('impressum.html');
const kopf = rahmen.match(/<header class="site-head">.*?<\/dialog>/s)[0];
const fuss = rahmen.match(/<footer class="site-foot">.*<\/html>/s)[0];
const icons = rahmen.match(/<link rel="icon" type="image\/svg\+xml".*?<link rel="stylesheet" href="\/assets\/site\.css">/s)[0];
for (const t of THEMEN) {
  const url = `${ORIGIN}/${t.pfad}`, liste = t.gruppen.flatMap((g) => g.spiele).map((x) => spiele.get(x));
  let nr = 0;
  const karte = (x) => { const s = spiele.get(x); nr++; return `<li><a href="/spiele/${s.slug}"><img src="${s.bild}" width="${s.b}" height="${s.h}" alt="" decoding="async"${nr > 3 ? ' loading="lazy"' : ''}><div><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p><small>${esc(s.ab ? `Ab ${s.ab} Jahren · ${s.spieler}` : s.spieler)}</small><span class="btn">Spielen</span></div></a></li>`; };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: t.h1, url, description: t.beschreibung, inLanguage: 'de', isPartOf: { '@type': 'WebSite', name: 'PlaySaal', url: ORIGIN + '/' },
      mainEntity: { '@type': 'ItemList', numberOfItems: liste.length, itemListElement: liste.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${ORIGIN}/spiele/${s.slug}` })) } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'PlaySaal', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: t.h1, item: url }] }] };
  const bild = ORIGIN + '/og-playsaal-1200x630.jpg';
  const mehr = [...THEMEN.filter((x) => x !== t).map((x) => ['/' + x.pfad, x.h1]), ...(t.mehr || [])];
  schreib(`${t.pfad}.html`, mitMessung(`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(t.titel)}</title><meta name="description" content="${esc(t.beschreibung)}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="PlaySaal"><meta property="og:title" content="${esc(t.titel)}"><meta property="og:description" content="${esc(t.beschreibung)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${bild}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">${icons}<link rel="stylesheet" href="/assets/themen.css"><script type="application/ld+json">${json(ld)}</script></head><body><!-- erzeugt von tools/seo.mjs, Texte in tools/seo-daten.mjs -->${kopf}
<main class="thema">
<h1>${esc(t.h1)}</h1>
<p class="intro">${esc(t.intro)}</p>
${t.gruppen.map((g) => `<section><h2>${esc(g.titel)}</h2><p>${esc(g.text)}</p>\n<ul class="karten">\n${g.spiele.map(karte).join('\n')}\n</ul></section>`).join('\n')}
<section class="fragen"><h2>Häufige Fragen</h2>
${t.fragen.map(([f, a]) => `<h3>${esc(f)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
<nav class="weiter-themen" aria-label="Weitere Themen"><h2>Weiter stöbern</h2><ul>${mehr.map(([h, n]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}</ul></nav>
</main>
${fuss}`));
}

// ---- Besuchermessung auf Startseite, Ratgebern und allen Spielseiten (Themenseiten bekommen sie oben)
const gezaehlt = ['index.html', ...readdirSync(join(PUB, 'tipps')).filter((f) => f.endsWith('.html')).map((f) => 'tipps/' + f), ...readdirSync(join(PUB, 'spiele')).filter((f) => f.endsWith('.html')).map((f) => 'spiele/' + f)];
for (const f of gezaehlt) {
  schreib(f, mitMessung(lies(f)));
}

// ---- Sitemap und Adressprüfung
if (!PRUEFEN) execFileSync('node', [join(ROOT, 'tools/domain.mjs'), ORIGIN, '--umzug-aus'], { stdio: 'inherit' });
else { try { execFileSync('node', [join(ROOT, 'tools/domain.mjs')], { stdio: 'pipe' }); } catch (e) { veraltet.push('Adresse/Sitemap: ' + e.stderr); } }
if (PRUEFEN && veraltet.length) { console.error('Veraltet, bitte node tools/seo.mjs ausführen:\n' + veraltet.join('\n')); process.exit(1); }
console.log(PRUEFEN ? `OK: SEO-Angaben für ${N} Spiele aktuell.` : `${N} Spiele, ${THEMEN.length} Themenseiten; geändert: ${veraltet.length} Dateien.`);
