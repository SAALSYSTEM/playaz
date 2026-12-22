#!/usr/bin/env node
// SEO-Angaben aus EINER Quelle: den Kacheln in public/index.html (Name, Bild, Kategorien) plus Texten in tools/seo-daten.mjs.
// Dazu /ueber (Fakten), /regeln (Texte in tools/regeln-daten.mjs) und /llms.txt (dieselben Fakten als Text für KI-Assistenten).
//
//   node tools/seo.mjs            schreibt Startseiten-Metadaten, strukturierte Daten, „Über das Spiel“ je Spiel, Themenseiten, Sitemap
//   node tools/seo.mjs --pruefen  schreibt nichts, meldet veraltete Dateien (Exit 1)
//
// Neues Spiel: Kachel in index.html, Zeile in seo-daten.mjs (SPIELE und Übersicht „alle-spiele“), dann dieses Skript.
// Vorschaubild: public/bilder/<slug>-og.jpg (1200x630) ablegen, das Skript trägt es ein. Mehr ist für SEO nicht nötig.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPIELE, THEMEN, META, UEBER } from './seo-daten.mjs';
import { REGELN, REGELN_START, STAND } from './regeln-daten.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PUB = join(ROOT, 'public');
const PRUEFEN = process.argv.includes('--pruefen');
const lies = (f) => readFileSync(join(PUB, f), 'utf8');
const veraltet = [];
function schreib(f, neu) {
  if (existsSync(join(PUB, f)) && lies(f) === neu) return;
  veraltet.push(f); if (!PRUEFEN) { mkdirSync(dirname(join(PUB, f)), { recursive: true }); writeFileSync(join(PUB, f), neu); }
}
const roh = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const halt = (t) => { console.error(t); process.exit(2); };

// Kleine Fassung eines Kachelbilds (tools/kacheln-klein.py). Der Dateiname enthält den Fingerabdruck des Originals:
// Wird das Original ausgetauscht, passt er nicht mehr, und die Seite nimmt wieder das große Bild, bis das Skript lief.
function klein(src, breit, sizes) {
  const f = src.split('?')[0], name = f.replace(/^.*\/|\.[a-z]+$/g, '');
  if (!f.startsWith('/bilder/') || !existsSync(PUB + f)) return '';
  const k = `/bilder/klein/${name}-${createHash('sha1').update(readFileSync(PUB + f)).digest('hex').slice(0, 8)}.webp`;
  if (!existsSync(PUB + k)) return '';
  const b = readFileSync(PUB + k), i = b.indexOf('VP8 '), breite = i > 0 ? b.readUInt16LE(i + 14) & 0x3fff : 480;
  return ` srcset="${k} ${breite}w, ${src} ${breit}w" sizes="${sizes}"`;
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
const gruppe = (s) => (s.kat.includes('kinder') ? 'kinder' : 'rest');

// Casino-Spiele: keine Kachel, nicht bei Google, nur per direktem Link spielbar
const CASINO = ['texas-holdem', 'roulette', 'rocket-reels'];
for (const s of CASINO) {
  if (new RegExp(`href="/spiele/${s}"|data-slug="${s}"`).test(start)) halt(`index.html: ${s} – Casino-Spiele stehen nicht auf der Startseite`);
  if (!/<meta name="robots" content="noindex/.test(lies(`spiele/${s}.html`))) halt(`spiele/${s}.html: noindex fehlt`);
}

// ---- Verwandte Spiele: Kinderspiele verlinken nur Kinderspiele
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
  if (t.kinder && gruppe(spiele.get(s)) !== 'kinder') halt(`Themenseite ${t.pfad}: ${s} gehört dort nicht hin`);
}
const kinderFehlen = alle.filter((s) => gruppe(s) === 'kinder' && !THEMEN[0].gruppen.some((g) => g.spiele.includes(s.slug)));
if (kinderFehlen.length) halt('Fehlt auf /kinderspiele: ' + kinderFehlen.map((s) => s.slug).join(', '));

for (const t of THEMEN.filter((x) => x.alles)) {
  const drin = t.gruppen.flatMap((g) => g.spiele), fehlt = alle.filter((s) => !drin.includes(s.slug)).map((s) => s.slug);
  if (fehlt.length || drin.length !== N) halt(`/${t.pfad}: jedes Spiel genau einmal; fehlt: ${fehlt.join(', ') || '–'}, Einträge ${drin.length} von ${N}`);
}

// ---- Startseite
const TITEL = 'Kostenlose Online-Spiele ohne Anmeldung – allein & mit Freunden | PlaySaal';
const TEXT = `${N} kostenlose Browserspiele fürs Handy und den PC: Kinderspiele, Rätsel, Brettspiele und Spiele mit Freunden. Ohne App, ohne Werbung, ohne Anmeldung.`;
const meta = (h, art, key, wert) => { const r = new RegExp(`(<meta ${art}="${key}" content=")[^"]*(")`); if (!r.test(h)) halt(`index.html: ${key} fehlt`); return h.replace(r, (_, a, b) => a + esc(wert) + b); };
start = start.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(TITEL)}</title>`);
start = meta(start, 'name', 'description', TEXT);
start = meta(start, 'property', 'og:title', TITEL);
start = meta(start, 'property', 'og:description', TEXT);
const ORG = { '@type': 'Organization', '@id': ORIGIN + '/#organisation', name: 'PlaySaal', url: ORIGIN + '/', logo: ORIGIN + '/icon-512.png', email: 'hi@playsaal.com', description: UEBER.intro(N) };
start = start.replace(/<script type="application\/ld\+json">.*?<\/script>/s, () => `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', name: 'PlaySaal', alternateName: 'PlayAZ', url: ORIGIN + '/', inLanguage: 'de', description: TEXT, publisher: { '@id': ORG['@id'] } }, ORG,
  { '@type': 'ItemList', name: 'Browserspiele auf PlaySaal', numberOfItems: N, itemListElement: alle.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${ORIGIN}/spiele/${s.slug}` })) }] })}</script>`);
// Erster Satz unter „Über PlaySaal“: Google zeigt ihn gern als Beschreibung, darum mit aktueller Zahl
if (!/<p id="ueberText">[^<]*<\/p>/.test(start)) halt('index.html: Absatz ueberText fehlt');
start = start.replace(/<p id="ueberText">[^<]*<\/p>/, () => `<p id="ueberText">PlaySaal bietet ${N} kostenlose Browserspiele: Kinderspiele, Rätsel, Brettspiele, Action und Spiele mit Freunden. Du öffnest ein Spiel und spielst sofort: ohne Download, ohne Konto, am Handy wie am Rechner.</p>`);
// Links zu allen Themenseiten unter „Passende Spiele finden“
if (!/<ul class="seo-chips">.*?<\/ul>/s.test(start)) halt('index.html: Liste seo-chips fehlt');
start = start.replace(/<ul class="seo-chips">.*?<\/ul>/s, () => `<ul class="seo-chips">\n        ${[...THEMEN.map((t) => ['/' + t.pfad, t.h1]), ['/' + REGELN_START.pfad, 'Spielregeln für Brettspiele'], ['/' + UEBER.pfad, UEBER.h1]].map(([h, n]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}\n      </ul>`);
start = start.replace(/(<li class="kachel"[^>]*>.*?<img src="([^"]+)" width="(\d+)" height="\d+")(?: srcset="[^"]*" sizes="[^"]*")?/g, (_, a, src, b) => a + klein(src, b, '(min-width:1024px) 320px, 34vw'));
schreib('index.html', start);

// ---- Spielseiten: strukturierte Daten (nur wo noch keine von Hand stehen) und „Über das Spiel“
const thema = (s) => THEMEN.filter((t) => !t.alles && t.gruppen.some((g) => g.spiele.includes(s.slug)) && (gruppe(s) !== 'kinder' || t.kinder));
for (const k of Object.keys(META)) if (!spiele.has(k)) halt(`tools/seo-daten.mjs: META „${k}“ ist kein Spiel`);
// Titel/Beschreibung aus META und das eigene Vorschaubild. Ohne eigenes Bild (nur Logo) hilft das Kachelbild.
function mitMeta(h, s) {
  const [titel, text] = META[s.slug] || [];
  if (titel) h = h.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(titel)}</title>`);
  if (text) { s.beschreibung = text; h = h.replace(/(<meta name="description" content=")[^"]*(")/, (_, a, b) => a + esc(text) + b); }
  const eigen = `/bilder/${s.slug}-og.jpg`, kachel = `/bilder/${s.slug}.jpg`;
  const neu = existsSync(PUB + eigen) ? (s.og.includes(eigen) ? null : [eigen, 1200, 630]) : s.og.includes('/og-playsaal') && existsSync(PUB + kachel) ? [kachel, 960, 600] : null;
  if (neu) {
    s.og = ORIGIN + neu[0];
    h = h.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(")/g, (_, a, b) => a + s.og + b)
      .replace(/(<meta property="og:image:width" content=")[^"]*(")/, `$1${neu[1]}$2`).replace(/(<meta property="og:image:height" content=")[^"]*(")/, `$1${neu[2]}$2`);
  }
  return h;
}
const EIGENE_TEXTE = FREUNDE; // haben Regeln sichtbar auf der Seite, dort nur die Links
function linkliste(s) {
  const l = [...verwandt.get(s.slug).map((x) => [`/spiele/${x.slug}`, x.name]), ...REGELN.filter((r) => r.spiel === s.slug).map((r) => ['/' + r.pfad, `${r.name}: Regeln mit Bildern`]), ...thema(s).map((t) => ['/' + t.pfad, 'Alle ' + t.kurz])];
  return `<ul>${l.map(([h, n]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}</ul>`;
}
for (const s of alle) {
  const f = `spiele/${s.slug}.html`;
  let h = lies(f).replace(/\n?<!--seo-ld-->.*?<!--\/seo-ld-->/s, '').replace(/<!--seo-info-->.*?<!--\/seo-info-->/s, '');
  h = mitMeta(h, s);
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
  schreib(f, h);
}

// ---- Themenseiten im Portal-Rahmen (Kopf, Menü und Fuß aus dem Impressum)
const rahmen = lies('impressum.html');
const kopf = rahmen.match(/<header class="site-head">.*?<\/dialog>/s)[0];
const fuss = rahmen.match(/<footer class="site-foot">.*<\/html>/s)[0];
const icons = rahmen.match(/<link rel="icon" type="image\/svg\+xml".*?<link rel="stylesheet" href="\/assets\/site\.css">/s)[0];
// ld = Einträge für @graph, inhalt = alles in <main>
function portalseite({ pfad, titel, beschreibung, ld, inhalt, vorschau }) {
  const url = `${ORIGIN}/${pfad}`, eigen = vorschau || `/bilder/themen/${pfad}-og.jpg`, bild = ORIGIN + (existsSync(PUB + eigen) ? eigen : '/og-playsaal-1200x630.jpg');
  schreib(`${pfad}.html`, `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(titel)}</title><meta name="description" content="${esc(beschreibung)}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="PlaySaal"><meta property="og:title" content="${esc(titel)}"><meta property="og:description" content="${esc(beschreibung)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${bild}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">${icons}<link rel="stylesheet" href="/assets/themen.css"><script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': ld })}</script></head><body><!-- erzeugt von tools/seo.mjs, Texte in tools/seo-daten.mjs -->${kopf}
<main class="thema">
${inhalt}
</main>
${fuss}`);
}
const krumen = (name, url) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'PlaySaal', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name, item: url }] });
const fragenTeil = (l) => `<section class="fragen"><h2>Häufige Fragen</h2>\n${l.map(([f, a]) => `<h3>${esc(f)}</h3><p>${esc(a)}</p>`).join('\n')}</section>`;
const weiterTeil = (l) => `<nav class="weiter-themen" aria-label="Weitere Themen"><h2>Weiter stöbern</h2><ul>${l.map(([h, n]) => `<li><a href="${h}">${esc(n)}</a></li>`).join('')}</ul></nav>`;
for (const t of THEMEN) {
  const url = `${ORIGIN}/${t.pfad}`, liste = t.gruppen.flatMap((g) => g.spiele).map((x) => spiele.get(x));
  let nr = 0;
  const karte = (x) => { const s = spiele.get(x); nr++; return `<li><a href="/spiele/${s.slug}"><img src="${s.bild}" width="${s.b}" height="${s.h}"${klein(s.bild, s.b, '112px')} alt="" decoding="async"${nr > 3 ? ' loading="lazy"' : ''}><div><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p><small>${esc(s.ab ? `Ab ${s.ab} Jahren · ${s.spieler}` : s.spieler)}</small><span class="btn">Spielen</span></div></a></li>`; };
  const ld = [
    { '@type': 'CollectionPage', name: t.h1, url, description: t.beschreibung, inLanguage: 'de', isPartOf: { '@type': 'WebSite', name: 'PlaySaal', url: ORIGIN + '/' },
      mainEntity: { '@type': 'ItemList', numberOfItems: liste.length, itemListElement: liste.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${ORIGIN}/spiele/${s.slug}` })) } }, krumen(t.h1, url)];
  portalseite({ ...t, ld, inhalt: `<h1>${esc(t.h1)}</h1>
<p class="intro">${esc(t.intro)}</p>
${t.gruppen.map((g) => `<section><h2>${esc(g.titel)}</h2><p>${esc(g.text)}</p>\n<ul class="karten">\n${g.spiele.map(karte).join('\n')}\n</ul></section>`).join('\n')}
${fragenTeil(t.fragen)}
${weiterTeil([...THEMEN.filter((x) => x !== t).map((x) => ['/' + x.pfad, x.h1]), ...(t.mehr || [])])}` });
}

// ---- Regelseiten
{
  const autor = { '@type': 'Organization', name: 'PlaySaal', url: ORIGIN + '/' };
  const knopf = (r) => `<p class="spielen"><a class="btn" href="/spiele/${r.spiel}">${r.name} kostenlos spielen</a></p>`;
  for (const r of REGELN) {
    if (!spiele.has(r.spiel)) halt(`tools/regeln-daten.mjs: Spiel „${r.spiel}“ unbekannt`);
    const url = `${ORIGIN}/${r.pfad}`, vorschau = `/bilder/${r.spiel}-og.jpg`, k = krumen(r.name + ': Regeln', url);
    k.itemListElement.splice(1, 1, { '@type': 'ListItem', position: 2, name: REGELN_START.h1, item: `${ORIGIN}/${REGELN_START.pfad}` }, { '@type': 'ListItem', position: 3, name: r.h1, item: url });
    portalseite({ ...r, vorschau, ld: [{ '@type': 'Article', headline: r.h1, description: r.beschreibung, url, mainEntityOfPage: url, image: ORIGIN + vorschau, inLanguage: 'de', datePublished: r.seit || STAND, dateModified: r.stand || STAND, author: autor, publisher: autor, about: { '@type': 'Game', name: r.name } }, k],
      inhalt: `<article class="regel"><p class="pfad"><a href="/${REGELN_START.pfad}">Spielregeln</a></p><h1>${esc(r.h1)}</h1>
<p class="intro">${esc(r.kurz)}</p>
${knopf(r)}
${r.teile.map(([h, t]) => `<section><h2>${esc(h)}</h2>${t}</section>`).join('\n')}
${fragenTeil(r.fragen)}
${knopf(r)}</article>
${weiterTeil([...REGELN.filter((x) => x !== r).map((x) => ['/' + x.pfad, x.name + ': Regeln']), ['/brettspiele', 'Brettspiele online spielen'], ['/raetselspiele', 'Rätsel und Denkspiele']])}` });
  }
  const url = `${ORIGIN}/${REGELN_START.pfad}`;
  portalseite({ ...REGELN_START, ld: [{ '@type': 'CollectionPage', name: REGELN_START.h1, url, description: REGELN_START.beschreibung, inLanguage: 'de', mainEntity: { '@type': 'ItemList', numberOfItems: REGELN.length, itemListElement: REGELN.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.h1, url: `${ORIGIN}/${r.pfad}` })) } }, krumen(REGELN_START.h1, url)],
    inhalt: `<h1>${esc(REGELN_START.h1)}</h1>
<p class="intro">${esc(REGELN_START.intro)}</p>
<section><h2>Die Spiele im Überblick</h2>
<ul class="karten">
${REGELN.map((r, i) => { const s = spiele.get(r.spiel); return `<li><a href="/${r.pfad}"><img src="${s.bild}" width="${s.b}" height="${s.h}"${klein(s.bild, s.b, '112px')} alt="" decoding="async"${i > 3 ? ' loading="lazy"' : ''}><div><h3>${esc(r.name)}</h3><p>${esc(r.tabelle[2])}</p><small>${esc(r.tabelle[0] === '1' ? '1 Person' : r.tabelle[0] + ' Personen')}</small><span class="btn">Regeln lesen</span></div></a></li>`; }).join('\n')}
</ul></section>
<section><h2>Material, Ziel und Glück im Vergleich</h2><div class="tabelle"><table><thead><tr><th>Spiel</th><th>Personen</th><th>Material</th><th>Ziel</th><th>Glück dabei?</th></tr></thead><tbody>${REGELN.map((r) => `<tr><th>${esc(r.name)}</th>${r.tabelle.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
${weiterTeil([['/brettspiele', 'Brettspiele online spielen'], ['/raetselspiele', 'Rätsel und Denkspiele'], ['/spiele-zu-zweit', 'Online-Spiele zu zweit'], ['/tipps/zeichenspiele', '5 Zeichenspiele für Freunde']])}` });
}

// ---- Faktenseite /ueber und dieselben Fakten als /llms.txt
const kinderZahl = alle.filter((s) => gruppe(s) === 'kinder').length, fakten = UEBER.fakten(N, kinderZahl);
{
  const url = `${ORIGIN}/${UEBER.pfad}`;
  portalseite({ ...UEBER, ld: [{ '@type': 'AboutPage', name: UEBER.h1, url, description: UEBER.beschreibung, inLanguage: 'de', mainEntity: ORG }, krumen(UEBER.h1, url)], inhalt: `<h1>${esc(UEBER.h1)}</h1>
<p class="intro">${esc(UEBER.intro(N))}</p>
<section><h2>Auf einen Blick</h2><dl class="fakten">${fakten.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><p>Betreiber und Anschrift stehen im <a href="/impressum">Impressum</a>, Einzelheiten zu Daten in der <a href="/datenschutz">Datenschutzerklärung</a>.</p></section>
${fragenTeil(UEBER.fragen)}
${weiterTeil(THEMEN.map((x) => ['/' + x.pfad, x.h1]))}` });
}
schreib('llms.txt', `# PlaySaal

> ${UEBER.intro(N)}

${fakten.map(([a, b]) => `- ${a}: ${b}`).join('\n')}

## Übersichten

${[...THEMEN, REGELN_START, UEBER].map((t) => `- [${t.h1}](${ORIGIN}/${t.pfad}): ${t.beschreibung}`).join('\n')}

## Spielregeln

${REGELN.map((r) => `- [${r.h1}](${ORIGIN}/${r.pfad}): ${r.kurz}`).join('\n')}

${THEMEN.find((t) => t.alles).gruppen.map((g) => `## ${g.titel}\n\n${g.spiele.map((x) => { const s = spiele.get(x); return `- [${s.name}](${ORIGIN}/spiele/${s.slug}): ${s.text} (${s.ab ? `ab ${s.ab} Jahren, ` : ''}${s.spieler})`; }).join('\n')}`).join('\n\n')}
`);

// ---- Sitemap und Adressprüfung
if (!PRUEFEN) execFileSync('node', [join(ROOT, 'tools/domain.mjs'), ORIGIN, '--umzug-aus'], { stdio: 'inherit' });
else { try { execFileSync('node', [join(ROOT, 'tools/domain.mjs')], { stdio: 'pipe' }); } catch (e) { veraltet.push('Adresse/Sitemap: ' + e.stderr); } }
if (PRUEFEN && veraltet.length) { console.error('Veraltet, bitte node tools/seo.mjs ausführen:\n' + veraltet.join('\n')); process.exit(1); }
console.log(PRUEFEN ? `OK: SEO-Angaben für ${N} Spiele aktuell.` : `${N} Spiele, ${THEMEN.length} Themenseiten; geändert: ${veraltet.length} Dateien.`);
