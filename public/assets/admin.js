// Adminbereich. Die Zugriffsprüfung passiert in der Datenbank (admin_*-Funktionen prüfen private.admins).
// Diese Seite blendet nur Oberfläche ein oder aus; ohne Adminrecht liefern die Funktionen keinerlei Daten.
(function () {
  'use strict';
  const PS = window.PlaySaal, C = window.PLAYSAAL_CFG;
  if (!PS || !C) return;
  const $ = (id) => document.getElementById(id);
  const leeren = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };
  const mk = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const meld = (text, art) => { const e = $('meldung'); e.className = 'f' + (art ? ' ' + art : ''); e.textContent = text || ''; };
  const zahl = (n) => Number(n || 0).toLocaleString('de-DE');
  const min = (s) => { s = Number(s || 0); return s >= 3600 ? (s / 3600).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Std.' : Math.round(s / 60).toLocaleString('de-DE') + ' Min.'; };
  const STATUS = { offen: 'Offen', in_arbeit: 'In Arbeit', erledigt: 'Erledigt' };
  let tage = 1, katalog = [], kategorien = [];

  async function rpc(name, args) {
    const r = await PS.rpc(name, args);
    if (r.fehler) return { fehler: r.status === 403 || r.code === '42501' ? 'zugriff' : 'netz' };
    return { daten: r.daten };
  }
  function tab(name) {
    document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name)));
    document.querySelectorAll('[data-bereich]').forEach((s) => { s.hidden = s.dataset.bereich !== name; });
    meld('');
    if (name === 'spieltests') startTests(); else stopTests();
    if (name === 'uebersicht' || name === 'spiele') statistik();
    if (name === 'spiele') blitzStatistik();
    if (name === 'besucher') besucher();
    if (name === 'katalog') katalogLaden();
    if (name === 'fehler') fehlerLaden();
  }

  // Getrennte Laufzeiten und Maßeinheiten. Die Admin-Zeitraumfilter gelten nur für Supabase.
  const tests = !$('st-grid') ? [] : [
    { el:'st-kopf', slug:'kopfgleich', api:'kopfgleich', name:'KOPFGLEICH', unit:'Bestätigte Erstbesuche', key:'newcomers', start:1797785712576, goal:1000, days:30 },
    { el:'st-kritzel', slug:'blindgekritzelt', api:'kritzel', name:'Blind gekritzelt', unit:'Aktive Aufrufe', key:'views', start:1797787722648, goal:5000, days:60 }
  ];
  const tagMs = 86400000;
  const berlin = new Intl.DateTimeFormat('de-DE', { timeZone:'Europe/Berlin', dateStyle:'short', timeStyle:'short' });
  const dez = n => n.toLocaleString('de-DE',{maximumFractionDigits:2});
  const quote = (n,total) => total ? dez(100*n/total)+' %' : '–';
  const gueltig = n => Number.isSafeInteger(n) && n>=0;
  let lauf=0, timer;
  function aktiv(){
    return tests.length>0 && !$('inhalt').hidden && !$('st-grid').parentElement.hidden && !document.hidden;
  }
  function stopTests(){
    ++lauf;
    clearInterval(timer);
    if(tests.length)$('st-refresh').disabled=false;
  }
  function renderTest(t){
    const box=$(t.el), d=t.data, kopf=t.key==='newcomers';
    const expanded=Array.from(box.querySelectorAll('details')).map(x=>x.open);
    leeren(box);
    const top=mk('div',null,'st-title'), img=mk('img'), head=mk('div');
    img.alt='';img.onerror=()=>{img.hidden=true};img.src='/bilder/'+t.slug+'.webp';
    head.append(mk('h2',t.name),mk('div',t.unit+' · '+t.days+' Tage','klein'));
    top.append(img,head);box.append(top);
    if(!d){
      box.append(mk('p',t.error?'Keine aktuellen Daten verfügbar. Bitte erneut laden.':'Wird geladen …',t.error?'f e':'klein'));
      return;
    }
    const now=Date.now(), age=Math.min(t.days,Math.max(0,(now-d.launch)/tagMs));
    const remaining=Math.max(0,(d.end-now)/tagMs), value=d[t.key], gap=Math.max(0,d.goal-value);
    const target=d.goal*age/t.days, reached=value>=d.goal, ended=now>=d.end;
    const state=reached?'Ziel erreicht':ended?'Ziel verfehlt':age<1?'Erster Testtag':value>=target?'Im Plan':'Unter Plan';
    const badge=mk('span',state,'st-state '+(reached||age>=1&&value>=target?'good':age>=1?'warn':''));
    const line=mk('div',null,'st-line'), total=mk('div',zahl(value),'st-value');
    total.append(mk('span',' / '+zahl(d.goal)));line.append(total,badge);box.append(line);
    const bar=mk('div',null,'st-bar'), fill=mk('i'), marker=mk('s');
    fill.style.width=Math.min(100,value*100/d.goal)+'%';
    marker.style.left='clamp(0px, '+(age*100/t.days)+'%, calc(100% - 2px))';
    bar.setAttribute('aria-hidden','true');bar.append(fill,marker);
    box.append(bar,mk('div',quote(value,d.goal)+' erreicht · Weißer Strich = zeitanteiliges Ziel','klein'));
    const tiles=mk('div',null,'zahlen');
    for(const [label,n] of [['Fehlen zum Ziel',zahl(gap)],['Pro Resttag nötig',ended?'–':zahl(Math.ceil(gap/remaining))]]){
      const tile=mk('div',null,'zahl');tile.append(mk('b',n),mk('span',label));tiles.append(tile);
    }
    box.append(tiles);
    function rows(el,arr){
      arr.forEach(([label,n])=>{
        const row=mk('div',null,'st-metric');
        row.append(mk('span',label),mk('b',typeof n==='number'?zahl(n):n));el.append(row);
      });
    }
    let i=0;
    function detail(title,arr){
      const el=mk('details');el.open=!!expanded[i++];el.append(mk('summary',title));rows(el,arr);box.append(el);
    }
    const probe=!$('st-raw').checked&&d.launch===t.start;
    const adjusted=(num,offset)=>Math.max(0,num-(probe?offset:0));
    const starts=adjusted(d.starts,kopf?2:0), done=adjusted(d.done,kopf?2:0);
    rows(box,[
      ['Testende',berlin.format(d.end)],
      ['Tage übrig',dez(remaining)],
      ['Zeitanteiliges Ziel',Math.round(target)],
      ['Runden gestartet',starts],['Abgeschlossen',done],['Abschlussquote',quote(done,starts)],
      ...(kopf?[['Einladungslinks',adjusted(d.links,1)],['Runden mit Teilen / Kopieren',d.shares]]:
        [['Aufrufe mit Zeichnung',d.playingViews],['Galerien erstellt',adjusted(d.rooms,1)],
         ['Gastbilder',adjusted(d.joins,1)],['Teilaktionen',d.shares],['Replays',d.replays??0]])
    ]);
    const source=k=>kopf?d.sources[k]??0:d['from_'+k]??0;
    detail('Herkunft der '+(kopf?'Erstbesuche':'Aufrufe'),[
      ['Einladungslink',source('invite')],['Suche',source('search')],
      [kopf?'KI-Verweis':'Intern',source(kopf?'ai':'internal')],['Direkt / unbekannt',source('direct')],['Sonstige',source('other')]
    ]);
    if(!kopf)detail('Starts je Spielmodus',['Blindzeichnen','Andere Hand','Spiegelverkehrt','Ein Strich','Tageschallenge'].map((label,k)=>[label,d['mode_'+k]??0]));
    box.append(mk('p',kopf?'Freiwillig bestätigte externe Erstbesuche. Mehrere Browser und fehlende Antworten beeinflussen die Zahl.':'Einmal je aktiv genutztem Seitenaufruf. Wiederholte Besuche sind möglich. Eine Teilaktion belegt keinen Versand.','klein'));
    box.append(mk('p','Start '+berlin.format(d.launch)+' · Stand '+berlin.format(t.updated),'st-footer'));
  }
  async function loadTests(){
    if(!aktiv()||$('st-refresh').disabled)return;
    const current=++lauf;
    $('st-refresh').disabled=true;
    await Promise.all(tests.map(async t=>{
      if(!t.data)renderTest(t);
      const controller=new AbortController(),limit=setTimeout(()=>controller.abort(),9000);
      try{
        const r=await fetch('/api/'+t.api+'/stats',{cache:'no-store',signal:controller.signal});
        if(!r.ok)throw Error();
        const d=await r.json();
        if(!d||d.goal!==t.goal||!gueltig(d.launch)||d.end-d.launch!==t.days*tagMs||
          !gueltig(d.end)||d.end>8640000000000000||![d[t.key],d.starts,d.done,d.shares].every(gueltig))throw Error();
        if(t.key==='newcomers'){
          if(!gueltig(d.links)||!d.sources||!Object.values(d.sources).every(gueltig))throw Error();
        }else if(![d.rooms,d.joins,d.playingViews].every(gueltig))throw Error();
        if(current!==lauf)return;
        t.data=d;t.updated=Date.now();t.error=false;
      }catch{
        if(current!==lauf)return;
        t.error=true;t.data=null;
      }finally{clearTimeout(limit)}
      renderTest(t);
    }));
    if(current===lauf)$('st-refresh').disabled=false;
  }
  function startTests(){
    stopTests();
    if(aktiv()){loadTests();timer=setInterval(loadTests,60000)}
  }
  $('st-refresh')?.addEventListener('click',loadTests);
  $('st-raw')?.addEventListener('change',()=>tests.forEach(renderTest));
  document.addEventListener('visibilitychange',startTests);

  // Blitzduell hat keinen befristeten Test. Die Summen sind unabhängig vom Supabase-Zeitraum.
  async function blitzStatistik() {
    const box=$('duellZahlen'), button=$('duellNeu');
    if (!box || button.disabled || $('inhalt').hidden) return;
    button.disabled=true;
    box.textContent='Wird geladen …';
    try {
      const r=await fetch('/api/blitzduell/stats',{cache:'no-store',signal:AbortSignal.timeout(9000)});
      if(!r.ok)throw Error();
      const d=await r.json();
      if(![d.rooms,d.joined,d.started,d.completed,d.draws,d.rematches].every(gueltig))throw Error();
      leeren(box);
      for(const [label,value] of [['Räume',d.rooms],['Zu zweit besetzt',d.joined],['Gestartete Partien',d.started],
        ['Abgeschlossen',d.completed],['Unentschieden',d.draws],['Revanchen',d.rematches],['Abschlussquote',quote(d.completed,d.started)]]){
        const el=mk('div',null,'zahl');
        el.append(mk('b',typeof value==='number'?zahl(value):value),mk('span',label));
        box.append(el);
      }
    } catch {box.textContent='Blitzduell-Zahlen aktuell nicht verfügbar.'}
    finally {button.disabled=false}
  }
  $('duellNeu')?.addEventListener('click',blitzStatistik);

  async function statistik() {
    const r = await rpc('admin_statistik', { p_tage: tage });
    if (r.fehler) { meld('Auswertung konnte nicht geladen werden.', 'e'); return; }
    const d = r.daten, s = d.summe;
    $('zeitraum').textContent = (tage === 1 ? 'Heute' : 'Zeitraum') + ': ' + d.von + (d.von !== d.bis ? ' bis ' + d.bis : '') + ' (Kalendertage in Europe/Berlin)';
    const z = $('zahlen'); leeren(z);
    [['Spielstarts', zahl(s.starts)], ['Aktive Spielzeit', min(s.spielzeit_s)], ['Fortschritte', zahl(s.abschluesse)], ['Fehlermeldungen', zahl(d.fehler)], ['Davon offen (gesamt)', zahl(d.fehler_offen)], ['Konten gesamt', zahl(d.konten)], ['Neue Konten', zahl(d.konten_neu)]].forEach(([l, v]) => { const e = mk('div', null, 'zahl'); e.append(mk('b', v), mk('span', l)); z.append(e); });
    if (!s.starts && !s.spielzeit_s) $('zeitraum').textContent += ' · Keine Daten im Zeitraum (die Erfassung ist evtl. noch ausgeschaltet).';
    const t = $('tage'); leeren(t);
    const kopf = mk('tr'); ['Tag', 'Spielstarts', 'Aktive Spielzeit'].forEach((h, i) => { const th = mk('th', h); if (i) th.className = 'z'; kopf.append(th); }); t.append(kopf);
    (d.tage || []).forEach((x) => { const tr = mk('tr'); tr.append(mk('td', x.day), Object.assign(mk('td', zahl(x.starts)), { className: 'z' }), Object.assign(mk('td', min(x.spielzeit_s)), { className: 'z' })); t.append(tr); });
    const sp = $('spieleTab'); leeren(sp);
    const k2 = mk('tr'); ['Spiel', 'Spielstarts', 'Aktive Spielzeit', 'Ø je Start', 'Fortschritte', 'Fehler'].forEach((h, i) => { const th = mk('th', h); if (i) th.className = 'z'; k2.append(th); }); sp.append(k2);
    (d.spiele || []).forEach((x) => { const tr = mk('tr'); const avg = x.starts ? min(x.spielzeit_s / x.starts) : '–'; tr.append(mk('td', x.name)); [zahl(x.starts), min(x.spielzeit_s), avg, zahl(x.abschluesse), zahl(x.fehler)].forEach((v) => tr.append(Object.assign(mk('td', v), { className: 'z' }))); sp.append(tr); });
  }

  // Besuchermessung: eigene Tabellen, unabhängig von Spielstatistik und Spieltests (docs/BESUCHERMESSUNG.md)
  let bTage = 7, bLauf = 0;
  const QUELLEN = { google: 'Google', bing: 'Bing', suche: 'Andere Suche', ki: 'KI-Suche', social: 'Social Media', einladung: 'Einladung', andere: 'Andere Website', direkt: 'Direkt / unbekannt' };
  const DREI = { blitzduell: 'Blitzduell', blindgekritzelt: 'Blind gekritzelt', kopfgleich: 'KOPFGLEICH' };
  const datum = (x) => x.split('-').reverse().join('.');
  const minusTag = (x, n) => { const d = new Date(x + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  function tabelle(id, kopf, zeilen) {
    const t = $(id); leeren(t);
    const reihe = (tag, werte) => { const tr = mk('tr'); werte.forEach((w, i) => tr.append(mk(tag, w, i ? 'z' : ''))); t.append(tr); };
    if (!zeilen.length) { reihe('td', ['Keine Daten im Zeitraum.']); return; }
    reihe('th', kopf); zeilen.forEach((z) => reihe('td', z));
  }
  function geraet() {
    const B = window.PlaySaalBesuche, aus = B.ausgeschlossen();
    $('besGeraet').textContent = aus ? 'Dieser Browser wird nicht mitgezählt.' : 'Dieser Browser wird mitgezählt. Schließe ihn auf jedem eigenen Gerät einmal aus.';
    $('besFlag').textContent = aus ? 'Wieder mitzählen' : 'Dieses Gerät nicht mitzählen';
  }
  async function besucher() {
    const lauf = ++bLauf; geraet();
    const heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
    const feld = $('besBis'); feld.max = heute; if (!feld.value || feld.value > heute) feld.value = minusTag(heute, 1);
    const r = await rpc('admin_besuche', { p_tage: bTage, p_bis: feld.value });
    if (lauf !== bLauf) return;
    const zeit = $('besZeit'), box = $('besZahlen'); leeren(box);
    if (r.fehler) { ['besQuellen', 'besSpiele', 'besTage'].forEach((id) => leeren($(id))); zeit.textContent = 'Noch keine Besucherzahlen verfügbar. Die Messung ist nicht eingerichtet oder die Verbindung fehlt.'; return; }
    const d = r.daten, s = d.summe, v = d.vorher, mehr = bTage > 1;
    // Der erste Messtag ist angebrochen; eine Vorperiode zählt nur, wenn sie ganz dahinter liegt. Heute ist nie vollständig.
    const vergleichbar = !!d.beginn && d.vor_von > d.beginn && d.bis < d.heute;
    zeit.textContent = datum(d.von) + (mehr ? ' bis ' + datum(d.bis) : '') + (!d.beginn ? ' · Es liegen noch keine Messwerte vor.'
      : vergleichbar ? ' · Vergleich mit ' + datum(d.vor_von) + (mehr ? ' bis ' + datum(d.vor_bis) : '')
        : d.bis >= d.heute ? ' · Der laufende Tag ist unvollständig, deshalb ohne Vergleich.' : ' · Kein vollständiger Vergleichszeitraum (Messung seit ' + datum(d.beginn) + ').')
      + (window.PlaySaalBesuche.an ? '' : ' · Die Messung ist ausgeschaltet.');
    const prozent = (a, b) => b ? 100 * a / b : null, pz = (x) => x === null ? '–' : dez(Math.round(x * 10) / 10) + ' %';
    const diff = (a, b, basis) => { if (!vergleichbar) return ''; const n = a - b; return (n > 0 ? '+' : n < 0 ? '−' : '±') + zahl(Math.abs(n)) + (basis >= 30 && b ? ' (' + (n < 0 ? '−' : '+') + dez(Math.round(1000 * Math.abs(n) / b) / 10) + ' %)' : '') + ' zur Vorperiode'; };
    const punkte = (a, b) => { if (!vergleichbar || a === null || b === null) return ''; const n = Math.round((a - b) * 10) / 10; return (n > 0 ? '+' : n < 0 ? '−' : '±') + dez(Math.abs(n)) + ' Punkte zur Vorperiode'; };
    const kachel = (wert, name, zusatz) => { const e = mk('div', null, 'zahl'); e.append(mk('b', wert), mk('span', name)); if (zusatz) e.append(document.createElement('br'), mk('span', zusatz)); box.append(e); };
    const summ = mehr ? 'Summierte Tagesbesucher' : 'Tagesbesucher';
    kachel(zahl(s.besucher), summ, diff(s.besucher, v.besucher, v.besucher));
    if (mehr) kachel(dez(Math.round(10 * s.besucher / bTage) / 10), 'Ø Tagesbesucher', '');
    kachel(zahl(s.aktiv10), 'Aktiv ab 10 Sek.' + (mehr ? ' (summiert)' : ''), diff(s.aktiv10, v.aktiv10, v.besucher));
    kachel(zahl(s.aktiv60), 'Aktiv ab 60 Sek.' + (mehr ? ' (summiert)' : ''), diff(s.aktiv60, v.aktiv60, v.besucher));
    kachel(pz(prozent(s.aktiv10, s.besucher)), 'Conversion ab 10 Sek.', punkte(prozent(s.aktiv10, s.besucher), prozent(v.aktiv10, v.besucher)));
    kachel(pz(prozent(s.aktiv60, s.besucher)), 'Conversion ab 60 Sek.', punkte(prozent(s.aktiv60, s.besucher), prozent(v.aktiv60, v.besucher)));
    kachel(zahl(s.aufrufe), 'Seitenaufrufe', diff(s.aufrufe, v.aufrufe, v.besucher));
    kachel(zahl(s.starts), 'Spielstarts', diff(s.starts, v.starts, v.besucher));
    const abbruch = (x) => x.starts ? Math.max(0, 100 - 100 * x.laeufe10 / x.starts) : null;
    kachel(pz(abbruch(s)), 'Abbruchquote', punkte(abbruch(s), abbruch(v)));
    const vk = vergleichbar ? ['Vorperiode'] : [], vw = (x) => vergleichbar ? [zahl(x.vorher)] : [];
    tabelle('besQuellen', ['Herkunft', summ, ...vk, 'Ab 10 Sek.', 'Ab 60 Sek.', 'Conv. 10', 'Conv. 60'], d.quellen.map((x) => [QUELLEN[x.quelle] || x.quelle, zahl(x.besucher), ...vw(x), zahl(x.aktiv10), zahl(x.aktiv60), pz(prozent(x.aktiv10, x.besucher)), pz(prozent(x.aktiv60, x.besucher))]));
    tabelle('besSpiele', ['Spiel', summ, 'Aufrufe', 'Starts', 'Ab 10 Sek.', ...vk, 'Ab 60 Sek.', 'Conv. 10', 'Conv. 60', 'Abbruch'], d.spiele.map((x) => [DREI[x.spiel] || C.namen[x.spiel] || x.spiel, zahl(x.besucher), zahl(x.aufrufe), zahl(x.starts), zahl(x.aktiv10), ...vw(x), zahl(x.aktiv60), pz(prozent(x.aktiv10, x.besucher)), pz(prozent(x.aktiv60, x.besucher)), pz(abbruch(x))]));
    tabelle('besTage', ['Tag', 'Tagesbesucher', 'Ab 10 Sek.', 'Ab 60 Sek.', 'Seitenaufrufe'], d.tage.map((x) => [datum(x.day), zahl(x.besucher), zahl(x.aktiv10), zahl(x.aktiv60), zahl(x.aufrufe)]));
  }
  $('besFlag').addEventListener('click', () => { const B = window.PlaySaalBesuche; B.ausschliessen(!B.ausgeschlossen()); geraet(); });
  $('besBis').addEventListener('change', besucher);
  document.querySelectorAll('[data-btage]').forEach((b) => b.addEventListener('click', () => { bTage = Number(b.dataset.btage); document.querySelectorAll('[data-btage]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); besucher(); }));

  async function katalogLaden() {
    try {
      const c = await PS.client();
      const [g, k] = await Promise.all([c.from('games').select('slug,name,categories,hot,hot_rank,listed').order('name'), c.from('categories').select('slug,name,rank,active').order('rank')]);
      if (g.error || k.error) throw new Error('x');
      katalog = g.data; kategorien = k.data;
    } catch (e) { meld('Katalog konnte nicht geladen werden.', 'e'); return; }
    const box = $('katalogListe'); leeren(box);
    katalog.forEach((s) => {
      const row = mk('div', null, 'fehler'); const kopf = mk('div', null, 'zeile'); kopf.append(mk('b', s.name), mk('small', s.slug));
      const chips = mk('div', null, 'chips'); const cbs = {};
      kategorien.forEach((kat) => { const l = document.createElement('label'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = s.categories.includes(kat.slug); cbs[kat.slug] = cb; l.append(cb, document.createTextNode(kat.name)); chips.append(l); });
      const opt = mk('div', null, 'chips');
      const hot = document.createElement('input'); hot.type = 'checkbox'; hot.checked = s.hot; const lh = document.createElement('label'); lh.append(hot, document.createTextNode('Hot'));
      const rang = document.createElement('input'); rang.type = 'text'; rang.inputMode = 'numeric'; rang.value = s.hot_rank == null ? '' : String(s.hot_rank); rang.style.cssText = 'width:64px;min-height:34px'; rang.setAttribute('aria-label', 'Rang in Hot für ' + s.name); const lr = document.createElement('label'); lr.append(document.createTextNode('Rang'), rang);
      const gel = document.createElement('input'); gel.type = 'checkbox'; gel.checked = s.listed; const lg = document.createElement('label'); lg.append(gel, document.createTextNode('Gelistet'));
      const sp = mk('button', 'Speichern', 'btn klein ja'); sp.type = 'button';
      opt.append(lh, lr, lg, sp);
      sp.addEventListener('click', async () => {
        sp.disabled = true;
        const r = await rpc('admin_spiel_speichern', { p_slug: s.slug, p_categories: Object.keys(cbs).filter((x) => cbs[x].checked), p_hot: hot.checked, p_hot_rank: rang.value ? Number(rang.value) : null, p_listed: gel.checked });
        sp.disabled = false; meld(r.daten && r.daten.ok ? s.name + ' gespeichert.' : 'Speichern fehlgeschlagen.', r.daten && r.daten.ok ? 'g' : 'e');
      });
      row.append(kopf, chips, opt); box.append(row);
    });
    const kl = $('katListe'); leeren(kl);
    kategorien.forEach((kat) => {
      const z = mk('div', null, 'zeile'); const name = document.createElement('input'); name.type = 'text'; name.value = kat.name; name.maxLength = 40; name.setAttribute('aria-label', 'Name ' + kat.slug); name.style.maxWidth = '220px';
      const rang = document.createElement('input'); rang.type = 'text'; rang.value = String(kat.rank); rang.style.cssText = 'width:64px'; rang.setAttribute('aria-label', 'Rang ' + kat.slug);
      const akt = document.createElement('input'); akt.type = 'checkbox'; akt.checked = kat.active; const la = document.createElement('label'); la.append(akt, document.createTextNode(' aktiv'));
      const b = mk('button', 'Speichern', 'btn klein'); b.type = 'button';
      b.addEventListener('click', async () => { const r = await rpc('admin_kategorie_speichern', { p_slug: kat.slug, p_name: name.value, p_rank: Number(rang.value) || 0, p_active: akt.checked }); meld(r.daten && r.daten.ok ? 'Kategorie gespeichert.' : 'Speichern fehlgeschlagen.', r.daten && r.daten.ok ? 'g' : 'e'); });
      z.append(mk('small', kat.slug), name, rang, la, b); kl.append(z);
    });
  }
  $('katNeu').addEventListener('click', async () => {
    const slug = $('katSlug').value.trim(), name = $('katName').value.trim();
    if (!/^[a-z0-9-]{2,30}$/.test(slug) || name.length < 2) { meld('Kennung: 2–30 Zeichen (a–z, 0–9, -). Name: mindestens 2 Zeichen.', 'e'); return; }
    const r = await rpc('admin_kategorie_speichern', { p_slug: slug, p_name: name, p_rank: 50, p_active: true });
    if (r.daten && r.daten.ok) { $('katSlug').value = ''; $('katName').value = ''; meld('Kategorie angelegt.', 'g'); katalogLaden(); } else meld('Anlegen fehlgeschlagen.', 'e');
  });

  async function fehlerLaden() {
    const f = $('fehlerFilter').value || null;
    const r = await rpc('admin_fehler', { p_status: f });
    if (r.fehler) { meld('Fehlermeldungen konnten nicht geladen werden.', 'e'); return; }
    const box = $('fehlerListe'); leeren(box);
    const liste = r.daten || [];
    $('fehlerZahl').textContent = '';
    if (!liste.length) { box.append(mk('p', 'Keine Meldungen.', 'klein')); return; }
    liste.forEach((x) => {
      const row = mk('div', null, 'fehler');
      const kopf = mk('div', null, 'zeile'); const l = mk('div'); l.append(mk('b', x.spielname));
      if (x.test) l.append(document.createTextNode(' '), mk('span', 'TEST', 'test'));
      l.append(document.createElement('br'), mk('small', new Date(x.erstellt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) + (x.version ? ' · Version ' + x.version : '')));
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Status');
      Object.entries(STATUS).forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === x.status) o.selected = true; sel.append(o); });
      sel.addEventListener('change', async () => { const rr = await rpc('admin_fehler_status', { p_id: x.id, p_status: sel.value }); meld(rr.daten && rr.daten.ok ? 'Status gespeichert.' : 'Status konnte nicht gespeichert werden.', rr.daten && rr.daten.ok ? 'g' : 'e'); });
      kopf.append(l, sel);
      row.append(kopf, mk('p', x.text));
      const t = x.technik || {}; const teile = [t.ansicht && 'Ansicht ' + t.ansicht, t.touch === true ? 'Touch' : t.touch === false ? 'kein Touch' : '', t.browser].filter(Boolean);
      if (teile.length) row.append(mk('small', teile.join(' · ')));
      box.append(row);
    });
  }

  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => tab(b.dataset.tab)));
  document.querySelectorAll('[data-tage]').forEach((b) => b.addEventListener('click', () => { tage = Number(b.dataset.tage); document.querySelectorAll('[data-tage]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); statistik(); }));
  $('fehlerFilter').addEventListener('change', fehlerLaden);
  $('anmelden').addEventListener('click', () => PS.anmelden());
  $('abmelden').addEventListener('click', async () => { await PS.abmelden({ erzwingen: true }); location.reload(); });

  let pruefstand=0;
  async function pruefen() {
    const stand=++pruefstand;
    stopTests();
    tests.forEach(t=>{ t.data=null; t.error=false; leeren($(t.el)); });
    $('laden').hidden = true; ['login', 'keinZugriff', 'inhalt'].forEach((id) => { $(id).hidden = true; });
    if (!PS.user()) { $('login').hidden = false; PS.anbieter().then((a) => { $('anmelden').hidden = !(a.email || a.google || a.apple); }); return; }
    const r = await rpc('ist_admin', {});
    if (stand!==pruefstand) return;
    if (r.daten === true) { $('inhalt').hidden = false; tab('uebersicht'); } else $('keinZugriff').hidden = false;
  }
  PS.on('auth', pruefen);
  PS.on('bereit', pruefen);
  if (PS.bereit()) pruefen();
})();
