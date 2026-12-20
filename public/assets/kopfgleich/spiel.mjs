import {questions,draw,order} from './fragen.mjs';
const $=s=>document.querySelector(s), game=$('#game'), lists=$('#lists');
const base='/spiele/kopfgleich', api='/api/kopfgleich/';
const c=new URLSearchParams(location.search).get('c'), key='kopfgleich.listen.v1';
const mark='<div class="mark">Kopf<span>gleich</span></div>';
const home='<a class="plain" href="'+base+'">Neue Runde</a>';
const escape=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';');
const valid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const source=(()=>{
  if(!document.referrer)return 'direct';
  const h=new URL(document.referrer).hostname;
  if(h===location.hostname)return 'internal';
  if(/(^|\.)(chatgpt\.com|perplexity\.ai|gemini\.google\.com|claude\.ai)$/.test(h))return 'ai';
  if(/(^|\.)(google|bing|duckduckgo|ecosia)\./.test(h))return 'search';
  return 'other';
})();
let host,ids,id,end,answers='',score=-1,other='',timer,sound,rooms=[],nickname='',active=false,skipped=false;
function toast(message){
  const t=$('#toast');t.hidden=false;t.textContent=message;
  clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3500);
}
function ping(hz=560){
  if(!sound)return;
  const osc=sound.createOscillator(),gain=sound.createGain();
  osc.connect(gain);gain.connect(sound.destination);
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(.055,sound.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,sound.currentTime+.17);
  osc.start();osc.stop(sound.currentTime+.18);
}
$('#sound').onclick=e=>{
  try{
    if(sound){sound.close();sound=null}else{sound=new AudioContext();ping()}
    e.target.textContent=sound?'Ton an':'Ton aus';
    e.target.setAttribute('aria-pressed',!!sound);
    e.target.setAttribute('aria-label',sound?'Ton ausschalten':'Ton einschalten');
  }catch{toast('Ton ist hier nicht verfügbar.')}
};
async function request(path,data){
  const res=await fetch(api+path,{...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}),
    cache:'no-store',signal:AbortSignal.timeout(10000)});
  const result=await res.json();
  if(!res.ok)throw Error(result.error||'Bitte später erneut versuchen.');
  return result;
}
function click(selector,fn){
  const button=$(selector);
  if(!button)return;
  button.onclick=async()=>{
    button.disabled=true;
    try{await fn()}catch(err){toast(err.message||'Verbindung prüfen und erneut versuchen.')}
    finally{button.disabled=false}
  };
}
function panel(html){
  game.innerHTML=`<div class="panel">${mark}${html}</div>`;
  window.scrollTo(0,0);
}
function save(){
  lists.hidden=!rooms.length||active;
  try{localStorage.setItem(key,JSON.stringify(rooms))}
  catch{toast('Liste nur bis zum Schließen dieser Seite verfügbar.')}
}
try{
  const saved=JSON.parse(localStorage.getItem(key)||'[]');
  rooms=saved.filter(r=>valid(r?.owner)&&valid(r.c)&&r.expires>Date.now());
  if(saved.length!==rooms.length)save();
}catch{}
lists.hidden=!rooms.length;
lists.onclick=()=>showLists();
function showLists(){
  panel(`<h2>Meine Listen</h2><p>Nur in diesem Browser. Tippe auf eine Runde, um den Stand zu sehen und den Link erneut zu teilen.</p>
    ${rooms.map((r,i)=>`<button data-index="${i}">${escape(r.name)} · ${new Date(r.expires-30*86400000).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} ›</button>`).join('')||'<p>Noch keine Listen.</p>'}${home}`);
  rooms.forEach((r,i)=>click('[data-index="'+i+'"]',()=>showBoard(r)));
}
async function init(){
  const status=await request('stats');
  if(status.closed){
    panel('<h2>Diese Spielrunde ist vorbei.</h2><a href="/">Weitere Spiele auf PlaySaal entdecken →</a>');
    return;
  }
  if(c!==null){
    if(!valid(c))throw Error('Dieser Link ist unvollständig.');
    host=await request('info?c='+c);
    $('#hook').textContent=host.name+' fordert dich heraus!';
    $('#lead').textContent='Wie oft wählt ihr dasselbe? Antworte spontan. Danach siehst du alle 7 Antworten im Vergleich.';
  }
  $('#actions').innerHTML=`<button class="primary" id="start">${host?'Einladung annehmen':'Jetzt spielen'} &nbsp; →</button>
    ${host?'':'<button class="secondary" id="daily">☀ &nbsp; Tagesrunde</button>'}`;
  click('#start',()=>start(false));
  click('#daily',()=>start(true));
}
init().catch(err=>panel(`<h2>Runde nicht verfügbar</h2><p>${escape(err.message)}</p><button onclick="location.reload()">Erneut versuchen</button>${home}`));
async function start(daily){
  if(active)return;
  active=true;lists.hidden=true;
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
  ids=host?.ids||draw(daily?Number(date.replaceAll('-','')):crypto.getRandomValues(new Uint32Array(1))[0]);
  try{
    ({id,end}=await request('start',{c,ids,source}));
    ping();ask();
  }catch(err){active=false;lists.hidden=!rooms.length;throw err}
}
function ask(){
  const n=answers.length,q=questions[ids[n]];
  panel(`<div class="step"><span>${q.topic}</span><span>${n+1} / 7</span></div>
    <div class="track">${ids.map((_,i)=>`<i class="${i<n?'on':i===n?'now':''}"></i>`).join('')}</div>
    <h2 class="ask">${q.title}</h2><div class="panel">
    ${order(ids[n]).map(k=>{
      const [icon,...label]=q.choices[k].split(' ');
      return `<button class="choice" data-k="${k}"><span aria-hidden="true">${icon}</span>${label.join(' ')}<b aria-hidden="true">›</b></button>`;
    }).join('')}</div>
    ${n?'<button class="plain" id="undo">‹ Zurück</button>':'<small>Dein erster Impuls zählt.</small>'}`);
  click('#undo',()=>{answers=answers.slice(0,-1);ask()});
  for(const btn of game.querySelectorAll('.choice'))btn.onclick=()=>{
    game.querySelectorAll('button').forEach(b=>b.disabled=true);
    btn.classList.add('chosen');ping(520+n*52);
    answers+=btn.dataset.k;
    setTimeout(answers.length===7?finish:ask,170);
  };
}
async function finish(){
  panel('<h2>Der große Vergleich …</h2>');
  try{
    ({score,answers:other}=await request('finish',{id,answers}));
    active=false;lists.hidden=!rooms.length;
    result();
  }catch(err){
    panel(`<p>${escape(err.message)}</p><button id="retry">Nochmal versuchen</button>${home}`);
    click('#retry',finish);
  }
}
function personality(){
  const tally=[0,1,2].map(n=>answers.split(n).length-1);
  const max=Math.max(...tally);
  if(max===3 && tally.filter(v=>v===3).length===2)return ['🎲','Die Wundertüte','Mal Bauch, mal Kopf. Mit dir wird kein Plan langweilig.'];
  return [
    ['🚀','Abenteuerkopf','Dein erster Gedanke? Klingt verrückt. Wann geht’s los?'],
    ['💗','Herzmensch','Du denkst sofort daran, wer mitkommen könnte.'],
    ['🧭','Strategiekopf','Du hast schon einen Plan B, während die anderen noch packen.']
  ][tally.indexOf(max)];
}
const percent=s=>Math.round(s/7*100)+' %';
function result(){
  const [emoji,type,phrase]=personality();
  const line=['Seid ihr euch wenigstens hier einig?','Ein Treffer. Immerhin!','Zwei Welten, ein Team.','Fast die Hälfte!','Mehr gleich als anders!','Ihr tickt verdammt ähnlich!','Fast schon unheimlich!','Gedankenzwillinge!'][score];
  const tiles=[...answers].map((v,i)=>v===other?.[i]);
  const diff=tiles.indexOf(false);
  const comparison=host?`<div class="tag">Du &amp; ${escape(host.name)}</div><div class="big">${percent(score)}</div><h2>${line}</h2>
    <div class="tiles">${tiles.map(s=>s?'<i class="yes">✓</i>':'<i>×</i>').join('')}</div>
    <p>${score} von 7 gleich · Dein Typ: ${type}</p>
    ${diff>=0?`<div class="box"><small>Hier seid ihr euch uneinig</small><h3>${questions[ids[diff]].title}</h3>
      <div class="pair"><strong>Du<br>${questions[ids[diff]].choices[answers[diff]]}</strong><span>${escape(host.name)}<br>${questions[ids[diff]].choices[other[diff]]}</span></div></div>`:''}
    <details><summary>Alle 7 Antworten vergleichen</summary><p>Du links · ${escape(host.name)} rechts</p>
    ${ids.map((v,i)=>`<br><b>${questions[v].title}</b><div class="pair"><strong>${questions[v].choices[answers[i]]}</strong>${tiles[i]?'✓':'×'}<span>${questions[v].choices[other[i]]}</span></div>`).join('')}</details>`:
    `<div class="tag">Dein Spieltyp</div><div class="big">${emoji}</div><h2>${type}</h2><p>${phrase}</p>`;
  panel(`${comparison}
    <div class="box"><label for="name">Dein Spitzname <small>· optional</small></label>
    <input id="name" maxlength="16" placeholder="z. B. Blitzfuchs" autocomplete="off">
    ${host?`<button class="secondary" id="join">In die Liste von ${escape(host.name)} eintragen</button><small id="hint">Nur ${escape(host.name)} sieht deinen Spitznamen und Trefferwert.</small>`:''}
    <button class="primary" id="invite">${host?'Eigene Freunde herausfordern':'Meinen Link erstellen'} →</button>
    <small>Alle mit deinem Link sehen den Spitznamen und nach dem Spiel deine Antworten. Der Zugang zu deiner Liste bleibt in diesem Browser.</small></div>
    <div id="survey"></div><button id="card">Ergebnis als Bild teilen</button>${home}`);
  if(score===7)confetti();
  ping(820);
  function name(){
    const n=nickname||$('#name').value.trim()||'Blitzfuchs';
    if(!/^[\p{L}\p{N} _-]{1,16}$/u.test(n))throw Error('Bitte nur Buchstaben, Zahlen, Leerzeichen, - oder _ nutzen.');
    return n;
  }
  click('#join',async()=>{
    nickname=name();
    await request('join',{id,name:nickname});
    $('#join').hidden=true;$('#hint').textContent='✓ Eingetragen als '+nickname;
    $('#name').value=nickname;$('#name').readOnly=true;
  });
  click('#invite',async()=>{
    const r=await request('invite',{id,name:name(),answers});
    rooms.unshift(r);save();await showBoard(r,true);
  });
  click('#card',()=>shareCard(type));
  survey();
}
function survey(){
  const el=$('#survey');
  if(skipped||!el||source==='internal'||Date.now()>=end)return;
  try{
    const previous=Number(localStorage.getItem('kopfgleich.gezaehlt'));
    if(previous>Date.now())return;
    if(previous)localStorage.removeItem('kopfgleich.gezaehlt');
  }catch{return}
  el.innerHTML=`<div class="box"><b>Ist das dein allererster Besuch auf PlaySaal?</b><small>Freiwillig ab 16. Wir zählen deinen Erstbesuch anonym nach Zugangsweg und merken deine Teilnahme hier bis Testende. <a href="/datenschutz#kopfgleich"><u>Details</u></a></small>
    <div class="row"><button id="count">Ja, mich zählen</button><button id="skip">Nein / überspringen</button></div></div>`;
  click('#count',async()=>{
    const res=await request('count',{id});
    if(res.counted)localStorage.setItem('kopfgleich.gezaehlt',end);
    el.textContent='Danke fürs Mitspielen!';
  });
  click('#skip',()=>{skipped=true;el.hidden=true});
}
async function showBoard(r,fresh=false){
  const url=location.origin+base+'?c='+r.c;
  const text='🧠 Wie ähnlich ticken wir? Ich wette, wir schaffen mindestens 5 von 7! 😂';
  panel(`<h2>${fresh?'Dein Link ist fertig!':'Deine Herausforderung'}</h2>
    <p>${escape(r.name)} · Schicke allen denselben Link. Sie spielen genau deine 7 Fragen.</p>
    <button class="primary" id="share">Freunde einladen →</button>
    <div class="row"><button id="copy">Link kopieren</button><button id="wa">WhatsApp</button></div>
    <input hidden readonly aria-label="Einladungslink" id="manual">
    <div class="box"><div class="step"><span>Meine Rangliste</span><button style="width:auto" class="plain" id="refresh">↻ Aktualisieren</button></div><div id="ranking">Lädt …</div>
    <small>Unter „Meine Listen“ in diesem Browser wieder öffnen.</small></div>
    ${fresh?'<div id="survey"></div><button id="card">Ergebnis als Bild teilen</button>':''}
    ${home}<button class="plain" id="delete">Link und Liste löschen</button>`);
  const shared=()=>{if(fresh)request('shared',{id}).catch(()=>{})};
  async function copy(){
    try{await navigator.clipboard.writeText(url);toast('Link kopiert!');shared()}
    catch{const input=$('#manual');input.hidden=false;input.value=url;input.select();toast('Link markieren und kopieren.')}
  }
  click('#copy',copy);
  click('#share',async()=>{
    if(!navigator.share)return copy();
    try{await navigator.share({text,url});shared()}catch(err){if(err.name!=='AbortError')await copy()}
  });
  click('#wa',()=>{shared();location.href='https://wa.me/?text='+encodeURIComponent(text+'\n'+url)});
  click('#card',()=>shareCard(personality()[1]));
  click('#delete',async()=>{
    if(!confirm('Diese Einladung und alle Einträge endgültig löschen?'))return;
    try{await request('delete',{owner:r.owner,c:r.c})}catch(err){if(!err.message.includes('abgelaufen'))throw err}
    rooms=rooms.filter(x=>x.c!==r.c);save();showLists();
  });
  if(fresh)survey();
  const ranking=$('#ranking');
  async function update(){
    try{
      const data=await request('board',{owner:r.owner,c:r.c});
      ranking.innerHTML=data.rows.map((v,i)=>`<div class="pair"><strong>${i+1}. ${escape(v.name)}</strong><span>${percent(v.score)}</span></div>`).join('')||'<p>Noch keine Einträge. Freunde können sich nach dem Vergleich eintragen.</p>';
    }catch(err){ranking.textContent=err.message}
  }
  click('#refresh',update);await update();
}
async function shareCard(type){
  const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;
  const g=cv.getContext('2d'),img=new Image();img.src='/bilder/kopfgleich.webp';
  await img.decode();g.fillStyle='#16092d';g.fillRect(0,0,1080,1920);
  g.drawImage(img,0,160,1080,1080);
  g.textAlign='center';
  function write(txt,y,px,color='#fff'){g.fillStyle=color;g.font='700 '+px+'px Fredoka, sans-serif';g.fillText(txt,540,y,1000)}
  write('KOPFGLEICH',172,118,'#66edff');write(host?percent(score):type,1380,host?180:110,'#ffdf40');
  write(host?score+' von 7 gleich!':'Wer tickt so wie ich?',1510,75);
  write('playsaal.com/spiele/kopfgleich',1710,57,'#66edff');
  const file=new File([await new Promise(done=>cv.toBlob(done))],'KOPFGLEICH.png',{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){
    try{return await navigator.share({files:[file]})}catch(e){if(e.name==='AbortError')return}
  }
  const link=document.createElement('a');link.download=file.name;link.href=URL.createObjectURL(file);
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(let i=0;i<55;i++){
    const bit=document.createElement('i');bit.className='confetti';
    bit.style.cssText=`left:${Math.random()*99}%;animation-delay:${Math.random()}s;background:${['#ffe33e','#55eeff','#ff72de'][i%3]}`;
    document.body.append(bit);setTimeout(()=>bit.remove(),4200);
  }
}
