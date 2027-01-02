// Mau-Mau – woher die Partie kommt: vom Server (Live-Runde) oder aus dem eigenen Browser (gegen Computer). Beide melden sich gleich: empfang({ raum, ev, frisch }).
import { neuerTisch, betritt, starte, schritt, nachricht, sicht, ereignisse } from './regeln.js';
const WEG = '/api/mau-mau/';

export async function frage(op, daten) {
  const r = await fetch(WEG + op, daten ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten), cache: 'no-store', signal: AbortSignal.timeout?.(9000) } : { cache: 'no-store', signal: AbortSignal.timeout?.(6000) });
  const b = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(b.error || 'Bitte noch einmal versuchen.'), { status: r.status }); return b;
}

// ---------------------------------------------------------------- Gegen Computer: der ganze Tisch läuft hier, im Takt der Bilder. Pausiert von selbst, wenn niemand zuschaut.
export function Solo({ n, figur }, empfang) {
  let now = 1000; const T = neuerTisch({ art: 'allein', n }, now), ich = betritt(T, { figur }, now); ich.da = true;
  const platz = () => T.sitze.indexOf(ich), melde = (frisch) => { const i = platz(); empfang({ raum: sicht(T, i, now), ev: ereignisse(T.ev.splice(0), i), frisch }); };
  starte(T, now); queueMicrotask(() => melde(false));
  return { art: 'allein', offen: true, jetzt: () => now, takt(ms) { now += ms; if (schritt(T, now)) melde(false); }, sende(m) { if (nachricht(T, platz(), m, now)) melde(false); }, schliesse() { }, schlafe() { }, wecke() { melde(true); }, T };
}

// ---------------------------------------------------------------- Live: WebSocket mit Wiederverbinden und gemeinsamer Uhr
export function Leitung(platz, empfang, lage) {
  const Q = { art: 'live', offen: false, platz }; let ws = null, zu = false, versuche = 0, proben = [], versatz = 0, puls = 0, spaeter = 0, letzte = 0;
  Q.jetzt = () => Date.now() + versatz;
  Q.sende = (o) => { if (ws && ws.readyState === 1 && Q.offen) ws.send(JSON.stringify(o)); };
  function verbinde() {
    if (zu) return; clearTimeout(spaeter); Q.offen = false; const u = new URL(WEG + 'ws', location.href); u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; u.searchParams.set('code', platz.code);
    let mein; try { mein = ws = new WebSocket(u); } catch { return nochmal(); } const start = Date.now(); clearInterval(puls);
    puls = setInterval(() => { if (mein !== ws) return; if (Date.now() - (Q.offen ? letzte : start) > 12000) { try { mein.close(); } catch { /* egal */ } getrennt(mein); } else Q.sende({ type: 'ping', t: Date.now() }); }, 4000);
    mein.onopen = () => mein.send(JSON.stringify({ type: 'hallo', secret: platz.secret, t: Date.now() }));
    mein.onmessage = (e) => {
      if (zu || mein !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } letzte = Date.now(); const erste = !Q.offen; Q.offen = true;
      if (m.pong) { const rtt = letzte - m.pong; if (rtt >= 0 && rtt < 4000) { proben.push({ rtt, v: m.now - letzte + rtt / 2 }); if (proben.length > 8) proben.shift(); versatz = proben.reduce((a, c) => (a.rtt <= c.rtt ? a : c)).v; } return; }
      if (m.raum) { if (!proben.length) versatz = m.raum.now - letzte; versuche = 0; if (erste) lage('da'); empfang(m); }
    };
    mein.onclose = (e) => { if (mein !== ws || zu) return; if (e.code === 4001) return ende('Der Tisch ist in einem anderen Fenster offen.'); if (e.code === 4005) return ende('Die nächste Runde läuft schon. Such dir einfach einen neuen Platz!'); if (e.code === 4003 || e.code === 4004) return ende('Dieser Tisch ist nicht mehr da.'); getrennt(mein); };
    mein.onerror = () => { /* onclose folgt */ };
  }
  function getrennt(alt) { if (alt !== ws) return; ws = null; clearInterval(puls); Q.offen = false; nochmal(); }
  function nochmal() { if (zu) return; lage('weg'); if (++versuche > 14) return ende('Keine Verbindung mehr. Bist du online?'); spaeter = setTimeout(verbinde, Math.min(4000, 350 * versuche)); }
  function ende(grund) { if (zu) return; Q.schliesse(); lage('ende', grund); }
  Q.schliesse = () => { zu = true; clearTimeout(spaeter); clearInterval(puls); const alt = ws; ws = null; try { alt?.close(); } catch { /* egal */ } };
  Q.verlasse = () => { Q.sende({ type: 'weg' }); zu = true; setTimeout(Q.schliesse, 250); };
  Q.schlafe = () => { /* Leitung offen lassen, solange das Handy es erlaubt: Der Platz bleibt so länger besetzt */ };
  Q.wecke = () => { if (zu) return; if (!ws || ws.readyState > 1 || Date.now() - letzte > 5000) { const alt = ws; ws = null; try { alt?.close(); } catch { /* egal */ } versuche = 0; verbinde(); } else Q.sende({ type: 'hallo', t: Date.now() }); };
  verbinde(); return Q;
}
