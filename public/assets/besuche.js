// Besuchermessung (docs/BESUCHERMESSUNG.md). Getrennt von Spielstatistik und Spielwetten; ändert an den Spielen nichts.
// AN bleibt false, bis Rechtsgrundlage und Datenschutztext geprüft sind und die Migration 20261222081000_besuchermessung.sql läuft.
(function () {
  'use strict';
  const AN = false;
  const C = window.PLAYSAAL_CFG;
  const FLAG = 'playsaal.nichtzaehlen'; // nur auf Geräten gesetzt, deren Nutzer das ausdrücklich gewählt hat
  const nicht = () => { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } };
  window.PlaySaalBesuche = {
    an: AN, ausgeschlossen: nicht,
    ausschliessen(ja) { try { if (ja) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch (e) {} return nicht(); }
  };
  // Knopf "Auf diesem Gerät nicht mitzählen" (Datenschutzseite)
  document.querySelectorAll('[data-besuche-knopf]').forEach((b) => {
    const zeig = () => { b.textContent = nicht() ? 'Auf diesem Gerät wieder mitzählen' : 'Auf diesem Gerät nicht mitzählen'; };
    b.addEventListener('click', () => { window.PlaySaalBesuche.ausschliessen(!nicht()); zeig(); }); zeig();
  });

  if (!AN || !C || location.hostname !== new URL(C.siteUrl).hostname) return;
  if (/^\/(admin|konto|datenschutz|impressum|umzug)/.test(location.pathname)) return;
  const n = navigator;
  if (n.doNotTrack === '1' || window.doNotTrack === '1' || n.globalPrivacyControl || n.webdriver) return;
  let test = /[?&]playsaal-test\b/.test(location.search); try { test = test || sessionStorage.getItem('playsaal.test') === '1'; } catch (e) {}
  if (test || nicht()) return;

  const SPIEL = (location.pathname.match(/^\/spiele\/([a-z0-9-]+)\/?$/) || [])[1] || '';

  // Nur eine grobe Gruppe verlässt den Browser, nie die Adresse der verweisenden Seite.
  function quelle() {
    const q = new URLSearchParams(location.search);
    const gruppe = (h) =>
      /(^|\.)(chatgpt\.com|chat\.openai\.com|openai|perplexity(\.ai)?|gemini\.google\.com|gemini|copilot\.microsoft\.com|copilot|claude\.ai|claude|mistral\.ai|deepseek\.com|you\.com)$/.test(h) || h === 'chatgpt' ? 'ki'
        : /^(www\.)?google(\.[a-z]{2,3}){1,2}$/.test(h) || h === 'google' || h === 'com.google.android.googlequicksearchbox' ? 'google'
          : /(^|\.)bing\.com$/.test(h) || h === 'bing' ? 'bing'
            : /(^|\.)(duckduckgo\.com|ecosia\.org|startpage\.com|qwant\.com|search\.brave\.com|(search\.)?yahoo\.[a-z.]+|yandex\.[a-z.]+)$/.test(h) ? 'suche'
              : /(^|\.)(instagram|facebook|tiktok|youtube|reddit|pinterest|linkedin|twitter|x|threads|whatsapp|telegram|snapchat)\.[a-z.]{2,6}$/.test(h) || /^(t\.co|t\.me|youtu\.be|instagram|facebook|tiktok|youtube|reddit|pinterest|whatsapp)$/.test(h) ? 'social' : '';
    let host = ''; try { host = new URL(document.referrer).hostname.toLowerCase(); } catch (e) {}
    if (host === location.hostname) return 'intern';
    const g = gruppe((q.get('utm_source') || '').toLowerCase()) || gruppe(host);
    // Spiel mit eigenen Angaben in der Adresse = geteilter Herausforderungs- oder Raumlink
    ['fbclid', 'gclid', 'srsltid', 'igshid', 'msclkid'].concat([...q.keys()].filter((k) => k.startsWith('utm_'))).forEach((k) => q.delete(k));
    if (SPIEL && g !== 'google' && g !== 'bing' && g !== 'suche' && g !== 'ki' && ([...q.keys()].length || /^#[^:]/.test(location.hash))) return 'einladung';
    return g || (host || (new URLSearchParams(location.search).get('utm_source')) ? 'andere' : 'direkt');
  }
  const Q = quelle();
  function melden(art) {
    // Ohne Wiederholung: lieber ein fehlender als ein doppelter Wert
    try {
      fetch(C.url + '/rest/v1/rpc/besuch_melden', { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_art: art, p_seite: SPIEL, p_quelle: Q }) }).catch(() => {});
    } catch (e) {}
  }

  // Aufruf zählt erst, wenn die Seite wirklich zu sehen ist (kein Hintergrundtab, kein Vorladen)
  const sichtbar = () => document.visibilityState === 'visible' && !document.prerendering;
  let gezeigt = false;
  function zeigen() { if (!gezeigt && sichtbar()) { gezeigt = true; melden('aufruf'); } }
  zeigen(); ['visibilitychange', 'prerenderingchange'].forEach((e) => document.addEventListener(e, zeigen));
  if (!SPIEL) return;

  // Aktive Spielzeit: nur sichtbare Seite und Eingabe in den letzten 15 Sekunden, in echten Sekunden gemessen
  let gestartet = false, letzte = 0, aktiv = 0, zuletzt = 0, stufe = 0;
  function eingabe(ev) {
    if (!ev.isTrusted) return;
    if (/move$/.test(ev.type) && (!gestartet || (ev.type === 'pointermove' && !ev.buttons))) return; // bloßes Mausbewegen ist kein Spielen
    if (!gestartet) {
      if (ev.composedPath && ev.composedPath().some((x) => x.tagName === 'A' && x.href)) return; // Klick auf einen Link ist kein Spielstart
      gestartet = true; melden('start');
    }
    letzte = Date.now();
  }
  ['pointerdown', 'keydown', 'touchstart', 'pointermove', 'touchmove'].forEach((e) => addEventListener(e, eingabe, { capture: true, passive: true }));
  const uhr = setInterval(() => {
    const jetzt = Date.now(), d = zuletzt ? jetzt - zuletzt : 0; zuletzt = jetzt;
    // Gedrosselte oder schlafende Tabs liefern lange Abstände: nie mehr als 2 Sekunden je Schritt gutschreiben
    if (gestartet && sichtbar() && jetzt - letzte < 15000) aktiv += Math.min(d, 2000);
    if (stufe < 1 && aktiv >= 10000) { stufe = 1; melden('a10'); }
    if (aktiv >= 60000) { clearInterval(uhr); melden('a60'); }
  }, 1000);
})();
