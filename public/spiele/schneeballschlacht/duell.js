// Schneeballschlacht – Duell Handy gegen Handy: Raum anlegen oder beitreten, Verbindung halten, beide Spiele im Gleichschritt.
// Jedes Handy rechnet seine eigene Seite. Drüben steht nur eine Puppe, die nachmacht, was das andere Handy meldet.
// Beide schauen sich an: Was bei mir rechts ist, ist drüben links. Deshalb werden alle x-Werte beim Empfang gespiegelt.
const WEG = '/api/schneeball/', MERK = 'schneeball.raum';

async function frage(op, daten) {
  const r = await fetch(WEG + op, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten), cache: 'no-store', signal: AbortSignal.timeout(9000) });
  const b = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(b.error || 'Bitte noch einmal versuchen.'), { status: r.status }); return b;
}

// ---------------------------------------------------------------- Leitung: WebSocket mit Wiederverbinden und gemeinsamer Uhr
function Leitung(platz, empfang, lage) {
  const L = { zu: false, offen: false, versatz: 0, laufzeit: 0.12 }; let ws = null, versuche = 0, proben = [], puls = 0, spaeter = 0, letzte = 0;
  L.jetzt = () => Date.now() + L.versatz;
  L.sende = (o) => { if (ws && ws.readyState === 1 && L.offen) ws.send(JSON.stringify(o)); };
  function verbinde() {
    if (L.zu) return; clearTimeout(spaeter); L.offen = false; const u = new URL(WEG + 'ws', location.href); u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; u.searchParams.set('code', platz.code);
    let mein; try { mein = ws = new WebSocket(u); } catch { return nochmal(); } const start = Date.now(); clearInterval(puls);
    puls = setInterval(() => { if (mein !== ws) return; if (Date.now() - (L.offen ? letzte : start) > 7000) { mein.close(); if (mein === ws) getrennt(mein); return; } if (L.offen) L.sende({ type: 'ping', t: Date.now() }); }, 1500);
    mein.onopen = () => mein.send(JSON.stringify({ type: 'hallo', secret: platz.secret, t: Date.now() }));
    mein.onmessage = (e) => {
      if (L.zu || mein !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } letzte = Date.now(); L.offen = true;
      if (m.pong) { const rtt = letzte - m.pong; if (rtt >= 0 && rtt < 4000) { proben.push({ rtt, v: m.now - letzte + rtt / 2 }); if (proben.length > 8) proben.shift(); const b = proben.reduce((a, c) => a.rtt <= c.rtt ? a : c); L.versatz = b.v; L.laufzeit = b.rtt / 1000; } return; }
      if (m.raum) { if (!proben.length) L.versatz = m.raum.now - letzte; versuche = 0; lage('da'); } empfang(m);
    };
    mein.onclose = (e) => { if (mein !== ws || L.zu) return; if (e.code === 4001) return L.ende('Das Duell ist in einem anderen Fenster offen.'); if (e.code === 4003 || e.code === 4004) return L.ende('Das Duell ist beendet.'); getrennt(mein); };
    mein.onerror = () => { /* onclose folgt */ };
  }
  function getrennt(alt) { if (alt !== ws) return; ws = null; clearInterval(puls); L.offen = false; nochmal(); }
  function nochmal() { if (L.zu) return; lage('weg'); versuche++; if (versuche > 12) return L.ende('Keine Verbindung mehr. Seid ihr beide online?'); spaeter = setTimeout(verbinde, Math.min(4000, 350 * versuche)); }
  L.schliesse = () => { L.zu = true; clearTimeout(spaeter); clearInterval(puls); const alt = ws; ws = null; try { alt?.close(); } catch { /* egal */ } };
  L.ende = (grund) => { if (L.zu) return; L.schliesse(); lage('ende', grund); };
  L.schlafe = () => { const alt = ws; ws = null; clearInterval(puls); clearTimeout(spaeter); L.offen = false; try { alt?.close(); } catch { /* egal */ } };
  L.wecke = () => { if (!L.zu && (!ws || ws.readyState > 1 || Date.now() - letzte > 3500)) { const alt = ws; ws = null; try { alt?.close(); } catch { /* egal */ } versuche = 0; verbinde(); } };
  verbinde(); return L;
}

export function Duell(api, einladung) {
  const { $, E, S, K, Ton, name, adresse } = api; let leitung = null, platz = null, raum = null, D = null, lauf = -1, zu = false, sendeT = 0, zuletzt = '', zaehlt = 0, dran = false, gemeldet = 0, wegSeit = 0;
  const frei = E.figurenFrei(api.save); let figur = frei.includes(api.save.figur) ? api.save.figur : 'hase';
  const merke = (p) => { try { if (p) sessionStorage.setItem(MERK, JSON.stringify(p)); else sessionStorage.removeItem(MERK); } catch { /* privat */ } };
  const link = () => `${location.hostname === 'playsaal.com' ? api.HIER : location.origin + '/spiele/schneeballschlacht'}?raum=${platz.code}`;
  const box = $('raum');

  // ---------------------------------------------------------------- Vor dem Duell
  function figurenWahl() {
    const f = document.createElement('div'); f.id = 'figuren'; f.setAttribute('role', 'group'); f.setAttribute('aria-label', 'Figur wählen');
    for (const a of E.FIGUREN) {
      const b = document.createElement('button'), offen = frei.includes(a); b.type = 'button'; b.disabled = !offen; b.setAttribute('aria-pressed', String(a === figur)); b.innerHTML = `<img alt="" src="${adresse('jubel-' + a)}"><b>${offen ? name(a) : 'Erst besiegen!'}</b>`; if (!offen) b.setAttribute('aria-label', `${name(a)}: erst im Turnier besiegen`);
      b.addEventListener('click', () => { figur = a; api.save.figur = a; api.sichern(); [...f.children].forEach((x, i) => x.setAttribute('aria-pressed', String(E.FIGUREN[i] === a))); leitung?.sende({ type: 'figur', f: a }); }); f.append(b);
    } return f;
  }
  const absatz = (t, art = 'p') => { const p = document.createElement(art); p.textContent = t; return p; };
  function knopf(text, klein, klasse, tat) { const b = document.createElement('button'); b.type = 'button'; b.className = klasse; const g = document.createElement('b'); g.textContent = text; b.append(g); if (klein) { const s = document.createElement('small'); s.textContent = klein; b.append(s); } b.addEventListener('click', tat); return b; }
  function start(hinweis = '') {
    box.innerHTML = ''; $('freundTitel').textContent = einladung ? 'Du wirst herausgefordert!' : 'Gegen Freunde'; if (hinweis) box.append(absatz(hinweis)); box.append(absatz('Wer willst du sein?', 'h3'), figurenWahl());
    if (einladung) box.append(knopf('Annehmen', 'Los zur Schneeballschlacht!', 'los', (e) => rein(einladung, e.currentTarget))); else {
      box.append(knopf('Einladung verschicken', 'Du bekommst einen Link, zum Beispiel für WhatsApp', 'los', async (e) => { const b = e.currentTarget; b.disabled = true; try { platz = await frage('neu', { figur }); merke(platz); verbinde(); } catch (f) { b.disabled = false; api.toast(f.status ? f.message : 'Keine Verbindung. Bist du online?'); } }));
      const f = document.createElement('form'); f.className = 'codezeile'; f.innerHTML = '<label for="codeFeld">Oder hast du einen Code bekommen?</label><input id="codeFeld" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" placeholder="6 Ziffern" autocomplete="off" required><button type="submit">Los</button>'; f.addEventListener('submit', (e) => { e.preventDefault(); rein(f.elements[0].value.trim(), f.elements[1]); }); box.append(f);
    }
  }
  async function rein(code, b) { b.disabled = true; try { platz = { ...await frage('rein', { code, figur }), code }; merke(platz); verbinde(); } catch (f) { b.disabled = false; einladung = ''; start(f.status ? f.message : 'Keine Verbindung. Bist du online?'); } }
  function verbinde() { leitung = Leitung(platz, empfang, lage); box.innerHTML = ''; box.append(absatz('Verbinde …')); }
  function lage(was, grund) { if (zu) return; if (was === 'ende') { merke(null); api.zuDialoge(); api.menue(); api.toast(grund, 4200); } else if (was === 'weg') { wegSeit = wegSeit || Date.now(); if (D && raum?.phase === 'laeuft') api.sage('Verbindung wird gesucht …'); } else { if (wegSeit && D) api.sage(''); wegSeit = 0; } }
  const einladen = () => api.teilen('Ich fordere dich zur Schneeballschlacht heraus! Handy gegen Handy, tipp auf den Link:', link());
  function lobby() {
    const r = raum, da = r.figur[1] !== null; api.zeige('freund'); $('freundTitel').textContent = da ? 'Gleich geht’s los!' : 'Warte auf deinen Gegner'; const alt = box.dataset.bild, neu = [da, r.figur, r.bereit, r.da].join(); if (alt === neu && box.children.length > 1) return; box.dataset.bild = neu; box.innerHTML = '';
    if (!da) {
      const c = document.createElement('div'); c.className = 'code'; c.textContent = r.code; box.append(absatz('Verschick den Link. Wer ihn antippt, tritt gegen dich an.'), knopf('Link verschicken', 'zum Beispiel per WhatsApp', 'los', einladen), absatz('Oder verrate diesen Code:'), c, absatz('Komm danach wieder hierher zurück.')); return;
    }
    const v = document.createElement('div'); v.className = 'paar'; const seite = (i, text) => `<figure class="${r.da[i] ? '' : 'fehlt'}"><img alt="" src="${adresse('jubel-' + r.figur[i])}">${text}<small class="${r.bereit[i] ? 'da' : ''}">${!r.da[i] ? 'nicht da' : r.bereit[i] ? 'bereit!' : 'noch nicht bereit'}</small></figure>`;
    v.innerHTML = `${seite(0, 'Du')}<em>gegen</em>${seite(1, 'Dein Gegner')}`; box.append(v);
    if (!r.bereit[0]) box.append(knopf('Ich bin bereit!', 'Wer zuerst zwei Runden holt, gewinnt', 'los', () => { K.ding(); leitung.sende({ type: 'bereit' }); }), figurenWahl(), absatz('Wischen wirft. Finger draufhalten duckt und macht neue Schneebälle.')); else box.append(absatz(r.da[1] ? 'Warte, bis dein Gegner bereit ist …' : 'Dein Gegner ist kurz weg …'));
    if (!r.da[1]) box.append(knopf('Link noch mal schicken', '', 'zweit', einladen));
  }

  // ---------------------------------------------------------------- Nachrichten vom Server
  function empfang(m) {
    if (zu) return; if (m.raum) zustand(m.raum); else if (!D || raum?.phase !== 'laeuft') return; else if (m.z) puppe(m.z); else if (m.w) wurf(m.w); else if (m.e) geschehen(m.e); else if (m.m) mann(m.m); else if (m.f) fundstueck(m.f); else if (m.b) { const b = D.baelle.find((q) => q.fern === m.b.id); if (b) b.weg = true; }
  }
  function zustand(r) {
    const vorher = raum; raum = r; if (r.phase === 'zu') return leitung.ende('Dein Gegner hat das Duell verlassen.');
    if (r.phase === 'warten' || r.phase === 'bereit') { D = null; api.D = null; return lobby(); }
    if (r.phase === 'laeuft') { if (r.lauf !== lauf) neueRunde(r); if (D) dinge(r); return; }
    if (r.phase === 'unterbrochen') { api.banner('Moment!', r.da[0] ? 'Dein Gegner ist kurz weg. Gleich geht die Runde neu los.' : 'Verbinde neu …', 60000); if (D) { D.phase = 'start'; D.t = -999; D.baelle = []; } lauf = -1; return; }
    if (r.phase === 'rundenende' && vorher?.phase !== 'rundenende') return rundeAus(r); if (r.phase === 'ende') { if (vorher?.phase !== 'ende') schluss(r); else abwarten(r); }
  }
  async function neueRunde(r) {
    lauf = r.lauf; api.zuDialoge(); api.lehreAus(); api.fingerWeg(); api.los(); S.leeren(); api.zoom = 0; const seite = r.platz === 0 ? 1 : -1;
    D = E.neuesDuell({ g: [[r.figur[1], 1, E.HERZEN]], ort: r.ort, mann: r.mann === null ? null : r.mann * seite, seed: r.start + r.platz, fern: true, sturmAb: 52 });
    const p = D.drueben.leute[0]; p.h = 1; p.unten = false; p.zx = p.x; if (r.dach) { D.hier.dach = { x: 1.42, da: true, t: 0 }; D.drueben.dach = { x: -1.42, da: true, t: 0 }; }
    api.D = D; api.modus = 'fern'; api.pausiert = false; S.ort(r.ort); api.zeige('kampf'); api.tafeln(); stand(); zaehlt = 0; dran = true; zuletzt = ''; Ton.wach(); Ton.musikStart();
    api.lade(['mauer', 'schanze', 'ball', 'hand-formt', 'hand-ball', 'hand-leer', 'tier-' + r.figur[1], 'jubel-' + r.figur[1], 'jubel-' + r.figur[0], 'klatscher-1', 'klatscher-2', 'klatscher-3', 'klatscher-4', 'riesenball', 'eisball', 'schlitten', 'dachschnee', 'kakao', 'schaufel', 'hund', 'hand-riese', 'mann-rumpf', 'mann-kopf']);
  }
  function stand() { const e = $('stand'); e.hidden = false; e.textContent = `Runde ${raum.runde} · ${raum.siege[0]} : ${raum.siege[1]}`; }
  function dinge(r) { const seite = r.platz === 0 ? 1 : -1, d = r.ding; if (!d) { if (D.ding) D.ding = null; return; } if (D.ding?.id === d.id || gemeldet === d.id) return; E.neuesDing(D, d.typ, d.x * seite, d.p + (seite < 0 ? Math.PI : 0), d.weite, d.id); D.ding.t = Math.max(0, (leitung.jetzt() - d.t0) / 1000); }

  // ---------------------------------------------------------------- Drüben: die Puppe
  const er = () => D.drueben.leute[0];
  function puppe(z) { const p = er(); p.zx = -z.x; p.unten = !!z.u; D.drueben.mauer = [...z.m].reverse(); p.schild = z.c; p.blind = z.s; p.zielt = z.a; if (z.f) p.gefroren = 0.6; else if (p.gefroren > 0) p.gefroren = 0; if (p.herzen !== z.h) { p.herzen = z.h; api.tafeln(); } if (D.drueben.dach) { const d = D.drueben.dach; if (z.d && !d.da) d.da = true; } }
  function wurf(w) { const p = er(), b = { id: 'f' + w.id, fern: w.id, von: 'drueben', wer: p, art: w.art, x0: -w.x0, x1: -w.x1, drall: -w.dr, t: E.klemme((leitung.jetzt() - w.t0) / 1000, 0, w.da * 0.6), dauer: w.da }; D.baelle.push(b); p.wirft = 0.34; D.ev.push({ e: 'wurf', von: 'drueben', art: w.art, b, p }); }
  function geschehen(e) {
    const p = er(), b = D.baelle.find((q) => q.von === 'ich' && q.id === e.id), x = -e.x; if (b) b.weg = true; if (e.e === 'flick') { D.ev.push({ e: 'flick', seite: 'drueben', c: 4 - e.c }); return; }
    if (e.e === 'aufgetaut') { p.gefroren = 0; return; } if (e.e === 'dach' && D.drueben.dach) { D.drueben.dach.da = false; D.drueben.dach.t = 0; }
    if (e.e === 'treffer') { p.herzen = e.herzen; p.benommen = E.T.benommen; if (e.art === 'eis') p.gefroren = E.T.gefroren; D.zahl.treffer++; D.zahl.serie++; }
    D.ev.push({ e: e.e, seite: 'drueben', p, art: e.art, x: e.e === 'dach' ? D.drueben.dach?.x ?? x : x, c: 4 - e.c, schaden: e.schaden, herzen: e.herzen, serie: D.zahl.serie, traf: e.traf, stark: e.stark, rest: 1 });
  }
  function mann(m) { if (!D.mann) return; const b = D.baelle.find((q) => q.fern === m.id); if (b) { D.mann.stark = m.stark + (b.art === 'riesen' ? D.mann.stark : 1); E.trifftMann(D, b); } }
  function fundstueck(f) { D.ding = null; gemeldet = f.id; E.bekommt(D, f.von === raum.platz ? 'ich' : 'drueben', f.typ); }

  // ---------------------------------------------------------------- Meine Seite melden
  function ereignis(e) {
    if (!D || raum?.phase !== 'laeuft') return;
    if (e.e === 'wurf' && e.von === 'ich') { const b = e.b; leitung.sende({ type: 'w', id: b.id, art: b.art, x0: +b.x0.toFixed(3), x1: +b.x1.toFixed(3), dr: +b.drall.toFixed(2), da: b.dauer, t0: Math.round(leitung.jetzt()) }); b.dauer += Math.min(0.28, leitung.laufzeit * 1.2); } else if (e.e === 'dingTreffer' && e.von === 'ich') { gemeldet = e.id; D.ding = null; leitung.sende({ type: 'f', id: e.id, b: e.b }); } else if (e.e === 'mann' && e.von === 'ich') leitung.sende({ type: 'm', id: e.id, stark: Math.max(0, e.stark) });
    else if (e.seite === 'hier' && ['treffer', 'mauer', 'daneben', 'schild', 'dach', 'flick'].includes(e.e)) { leitung.sende({ type: 'e', e: e.e, id: e.ball || 0, x: +(e.x ?? 0).toFixed(3), c: e.c, art: e.art, schaden: e.schaden, herzen: e.herzen, traf: e.traf ? 1 : 0, stark: e.stark }); melde(true); } else if (e.e === 'aufgetaut') leitung.sende({ type: 'e', e: 'aufgetaut' }); else if (e.e === 'geformt' || e.e === 'duckt' || e.e === 'steht' || e.e === 'ding') melde(true);
  }
  function melde(sofort) {
    if (!D || raum?.phase !== 'laeuft') return; const i = D.ich, z = { x: +i.x.toFixed(2), u: i.unten ? 1 : 0, m: D.hier.mauer, h: i.herzen, s: S.bedeckt > 0.12 ? 1 : 0, f: i.gefroren > 0 ? 1 : 0, c: i.schild, a: api.zielt() ? 1 : 0, d: D.hier.dach?.da ? 1 : 0 }, t = JSON.stringify(z);
    if (t === zuletzt && sendeT < 0.6 || !sofort && t !== zuletzt && sendeT < 0.075) return; zuletzt = t; sendeT = 0; leitung.sende({ type: 'z', ...z });
  }

  // ---------------------------------------------------------------- Jeder Bildtakt
  function takt(dt) {
    if (!D || !raum || !leitung) return; const p = er(), bis = (raum.start - leitung.jetzt()) / 1000;
    if (raum.phase === 'laeuft') {
      if (bis > 0) { D.phase = 'start'; D.t = Math.min(0, E.T.start - bis - 0.05); const n = Math.ceil(bis); if (n !== zaehlt && n <= 3) { zaehlt = n; api.banner(String(n), n === 3 ? `Runde ${raum.runde}` : '', 900); K.zaehl(false); } } else if (dran) { dran = false; D.t = 0; D.phase = 'kampf'; api.banner('Los!', '', 800); K.zaehl(true); }
      for (const b of D.baelle) if (b.wartet) b.unsichtbar = true; sendeT += dt; melde(false);
    }
    // Die Puppe bewegt sich weich zu dem, was gemeldet wurde
    p.vx = E.klemme(p.zx - p.x, -5 * dt, 5 * dt); p.x += p.vx; p.h = E.klemme(p.h + (p.unten && !(p.benommen > 0.6) ? -dt / E.T.runter : dt / E.T.rauf), 0, 1); if (p.blind && !p.gefroren) p.benommen = Math.max(p.benommen, 0.2); if (p.benommen > 0) p.benommen -= dt; if (p.gefroren > 0) p.gefroren -= dt;
    if (p.wirft > 0) { p.wirft -= dt; p.pose = 'geworfen'; } else { p.pose = p.zielt ? 'holt' : 'lauert'; p.holt = p.zielt ? 0.3 : 0; }
  }

  // ---------------------------------------------------------------- Runde und Duell zu Ende
  function rundeAus(r) {
    if (!D) return; D.phase = 'ende'; D.baelle = []; D.ding = null; api.lehreAus(); api.fingerWeg(); stand(); const p = er(); if (r.sieger === 0) { p.herzen = 0; S.zx = p.kopfX || S.w / 2; S.zy = p.kopfY || S.h * 0.3; api.zoom = 1; setTimeout(() => { if (!zu) api.zoom = 0; }, 1500); K.sieg(2); S.konfetti(50); } else if (r.sieger === 1) { p.lacht = 3; K.aus(); }
    api.banner(r.sieger < 0 ? 'Unentschieden!' : r.sieger === 0 ? 'Runde gewonnen!' : 'Runde verloren', r.siege.some((n) => n >= 2) ? '' : `${r.siege[0]} : ${r.siege[1]} · Gleich geht’s weiter`, 3600);
  }
  function schluss(r) {
    const sieg = r.siege[0] > r.siege[1], gleich = r.siege[0] === r.siege[1]; api.save.duelle++; api.sichern(); Ton.musikStopp(); $('stand').hidden = true; $('endeBild').src = adresse('jubel-' + r.figur[sieg || gleich ? 0 : 1]); $('endeTitel').textContent = gleich ? 'Unentschieden!' : sieg ? 'Du hast gewonnen!' : 'Dein Gegner hat gewonnen'; api.sterne(0, false);
    $('endeText').textContent = `${r.siege[0]} : ${r.siege[1]} Runden. ${sieg ? 'Traut sich dein Gegner noch mal?' : 'Das schreit nach einer Revanche!'}`; $('tuer').hidden = $('kontoBox').hidden = true; $('btnNaechstes').hidden = true; const b = $('btnNochmal'); b.className = 'los'; b.disabled = false; b.innerHTML = '<b>Revanche!</b>'; $('ende').showModal(); if (sieg) { K.sieg(3); S.konfetti(120); } else K.aus();
  }
  function abwarten(r) { if (!$('ende').open) return; const b = $('btnNochmal'); if (!r.da[1]) $('endeText').textContent = 'Dein Gegner ist gerade nicht da.'; else if (r.bereit[0]) $('endeText').textContent = 'Warte auf deinen Gegner …'; else if (r.bereit[1]) $('endeText').textContent = 'Dein Gegner will eine Revanche!'; b.disabled = r.bereit[0]; }

  if (einladung) { let alt = null; try { alt = JSON.parse(sessionStorage.getItem(MERK)); } catch { alt = null; } if (alt && alt.code === einladung && alt.secret) { platz = alt; verbinde(); } else start(); } else start();
  return {
    ereignis, takt, weg() { leitung?.schlafe(); }, zurueck() { leitung?.wecke(); }, nochmal() { $('btnNochmal').disabled = true; leitung?.sende({ type: 'bereit' }); },
    zu() { if (zu) return; zu = true; leitung?.sende({ type: 'weg' }); const l = leitung; setTimeout(() => l?.schliesse(), 120); merke(null); $('btnNochmal').disabled = false; $('stand').hidden = true; if (location.search.includes('raum=')) history.replaceState(null, '', location.pathname); },
    get raum() { return raum; }, get platz() { return platz; }, get leitung() { return leitung; }
  };
}
