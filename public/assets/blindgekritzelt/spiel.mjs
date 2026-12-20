import {prompts,modes,pick,remarks,awards} from './motive.mjs';
import {display,replay,videoType,makeFile,shareFile} from './strich.mjs';
const $=q=>document.querySelector(q),app=$('#app'),lists=$('#lists');
const base='/spiele/blindgekritzelt',galleryId=new URLSearchParams(location.search).get('g');
const api='/api/kritzel/',key='blindgekritzelt.galerien.v1';
const esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const valid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const home=`<a class="plain" href="${base}">Zur Spielauswahl</a>`;
const page=crypto.randomUUID().replaceAll('-','');
let saved=[],audio,toastTimer,viewed=false,invitation=null,busy=false;
function toast(message){
  const t=$('#toast');t.hidden=false;t.textContent=message;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3400);
}
function ping(hz=420,length=.1){
  if(!audio)return;
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.connect(gain);gain.connect(audio.destination);osc.frequency.value=hz;
  gain.gain.setValueAtTime(.09,audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+length);
  osc.start();osc.stop(audio.currentTime+length+.02);
}
$('#audio').onclick=e=>{
  try{
    if(audio){audio.close();audio=null}else{audio=new AudioContext();ping()}
    e.target.textContent=audio?'Ton an':'Ton aus';e.target.setAttribute('aria-pressed',!!audio);
  }catch{toast('Ton nicht verfügbar.')}
};
async function request(path,data){
  const res=await fetch(api+path,{cache:'no-store',signal:AbortSignal.timeout(14000),
    ...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:path==='event'}:{})});
  const body=await res.json();
  if(!res.ok)throw Error(body.error||'Bitte später erneut versuchen.');
  return body;
}
function event(action,extra={}){request('event',{page,action,...extra}).catch(()=>{})}
// Nur einmal je aktiv genutzter Navigation, keine Reloads, Linkvorschauen oder Hintergrundtabs.
function countView(e){
  if(viewed||!e.isTrusted||document.visibilityState!=='visible'||navigator.webdriver||
    performance.getEntriesByType('navigation')[0]?.type==='reload')return;
  viewed=true;
  const ref=document.referrer?new URL(document.referrer).hostname:'';
  const source=valid(galleryId)?'invite':!ref?'direct':ref===location.hostname?'internal':
    /(^|\.)(google|bing|duckduckgo|ecosia)\./.test(ref)?'search':'other';
  event('views',{source});
}
for(const type of ['pointerdown','keydown','wheel'])document.addEventListener(type,countView,{capture:true,passive:true});
function on(selector,fn){
  const button=$(selector);
  if(!button)return;
  button.onclick=async()=>{
    if(busy)return;
    busy=true;button.disabled=true;
    try{await fn(button)}catch(e){toast(e.message||'Verbindung prüfen.')}
    finally{button.disabled=false;busy=false}
  };
}
function panel(html,scroll=true){
  app.innerHTML=`<div class="panel">${html}</div>`;
  if(scroll)window.scrollTo(0,0);
}
function save(){
  lists.hidden=!saved.length;
  try{localStorage.setItem(key,JSON.stringify(saved))}
  catch{toast('Galeriezugang nur bis zum Schließen verfügbar.')}
}
try{
  const prev=JSON.parse(localStorage.getItem(key)||'[]');
  saved=prev.filter(r=>valid(r?.g)&&valid(r.secret)&&valid(r.id)&&r.expires>Date.now());
  if(prev.length!==saved.length)save();
}catch{}
lists.hidden=!saved.length;
function forget(g){saved=saved.filter(r=>r.g!==g);save()}
function showLists(){
  panel(`<h2>Deine Galerien</h2><p>Auf diesem Gerät gespeichert. Jeder Link gilt sieben Tage.</p>
    ${saved.map((r,i)=>`<button data-list="${i}">${esc(prompts[r.motif])} · ${esc(r.name)}<br><small>bis ${new Date(r.expires).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})}</small></button>`).join('')||'<p>Keine Galerien mehr.</p>'}${home}`);
  saved.forEach((r,i)=>on('[data-list="'+i+'"]',()=>gallery(r)));
}
on('#lists',showLists);
function selectMode(){
  panel(`<span class="tag">15 Sekunden</span><h2>Wie willst du zeichnen?</h2>
   ${modes.map(([title,text],i)=>`<button data-mode="${i}" class="mode ${i===4?'pink':''}"><b>${i+1}. ${title}</b><small>${text}</small></button>`).join('')}${home}`);
  modes.forEach((_,i)=>on('[data-mode="'+i+'"]',()=>draw(i,pick(i))));
}
async function init(){
  if(galleryId===null){
    $('#actions').innerHTML='<button class="primary" id="start">Blind zeichnen →</button><button id="modes">Alle Modi &amp; Tageschallenge</button>';
    on('#start',()=>draw(0,pick(0)));on('#modes',selectMode);return;
  }
  if(!valid(galleryId))throw Error('Der Link ist unvollständig.');
  invitation=await request('info?g='+galleryId);
  const own=saved.find(r=>r.g===galleryId);
  $('#hook').textContent=own?'Deine Galerie':invitation.name+' fordert dich heraus!';
  $('#lead').textContent=prompts[invitation.motif]+' · '+modes[invitation.mode][0]+' · 15 Sekunden';
  $('#actions').innerHTML=`<button class="primary" id="accept">${own?'Galerie öffnen':'Ich mach mit!'} →</button>${home}`;
  on('#accept',()=>own?gallery(own):draw(invitation.mode,invitation.motif,galleryId));
}
init().catch(err=>panel(`<h2>Einladung nicht verfügbar</h2><p>${esc(err.message)}</p>${home}`));

const mascot=`<svg class="mascot" viewBox="0 0 124 120" aria-hidden="true" fill="none" stroke="#1c1821" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <g transform="rotate(18 60 60)">
    <path d="M37 18 Q37 6 49 6 H67 Q79 6 79 18 V30 H37Z" fill="#ff3885"/>
    <path d="M37 25 H79 V82 L58 115 L37 82Z" fill="#ffda25"/>
    <path d="M37 82 L45 76 L57 83 L70 76 L79 82 L58 115Z" fill="#ffdda0"/>
    <path d="M50 103 H66 L58 115Z" fill="#1c1821"/>
    <path d="M37 46 H79 M37 42 H79" stroke-width="12"/>
    <path d="M47 58 Q56 76 69 56Z" fill="#ff3885" stroke-width="3"/>
    <path d="M37 60 Q9 72 8 38"/><path class="arm" d="M80 56 Q108 50 107 14"/>
  </g></svg>`;
function draw(mode,motif,g=null){
  document.body.classList.add('drawing');lists.hidden=true;
  panel(`<span class="tag">${modes[mode][0]}</span><h2>${prompts[motif]}</h2><p>${modes[mode][1]}</p>
    <div class="clock"><div><i id="bar"></i></div><span id="seconds">15 s</span></div>
    <div class="sheet"><canvas width="900" height="900" id="pad" aria-label="Zeichenfläche"></canvas><div id="tip"><span>✎</span>Mit dem ersten Strich geht’s los</div></div>
    <button class="primary" id="finish" disabled>Bild aufdecken</button>
    <button class="plain" id="cancel">Abbrechen</button>`);
  const pad=$('#pad'),ink=[],invisible=mode===0||mode===4,bar=$('#bar'),seconds=$('#seconds');
  let ended=false,pointer=null,start=null,lastSecond=15,raf,lastDraw=-1;
  function reset(){
    ended=true;cancelAnimationFrame(raf);document.body.classList.remove('drawing');lists.hidden=!saved.length;
  }
  function finish(){
    if(ended||!ink.length)return;
    reset();
    if(ink.length===1)ink.push([...ink[0]]);
    event('done');
    panel(mascot+'<span class="tag">Trommelwirbel</span><h2>Und dein Kunstwerk ist …</h2>');
    const stage=app.firstElementChild;
    [170,220,260,330,490,700].forEach((hz,i)=>setTimeout(()=>ping(hz,.14),i*75));
    setTimeout(()=>{if(stage.isConnected)result({mode,motif,ink,g})},790);
  }
  function frame(){
    if(ended)return;
    const t=performance.now()-start;
    if(t>=15000)return finish();
    const s=Math.ceil((15000-t)/1000);
    bar.style.transform='scaleX('+(1-t/15000)+')';
    if(s!==lastSecond){seconds.textContent=s+' s';lastSecond=s;if(s<=3)ping(600)}
    if(lastDraw!==ink.length||(invisible&&t-ink.at(-1)[2]<300)){
      display(pad,ink,Infinity,invisible?t-100:-Infinity);lastDraw=ink.length;
    }else if(invisible)pad.getContext('2d').clearRect(0,0,pad.width,pad.height);
    raf=requestAnimationFrame(frame);
  }
  function point(e,first=false,force=false){
    const t=Math.round(performance.now()-start);
    if(t>15000)return finish();
    const last=ink.at(-1);
    if(!first&&!force&&last&&t-last[2]<21)return;
    const rect=pad.getBoundingClientRect();
    const norm=n=>Math.min(1000,Math.max(0,Math.round(n*1000)));
    const x=norm((e.clientX-rect.left)/rect.width),y=norm((e.clientY-rect.top)/rect.height);
    if(ink.length<850)ink.push([mode===2?1000-x:x,y,t,first?1:0]);
    if(ink.length===850)finish();
  }
  pad.onpointerdown=e=>{
    if(ended||pointer!==null||e.button!==0)return;
    e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);
    if(start===null){
      start=performance.now();$('#tip').hidden=true;$('#finish').disabled=false;
      event('starts',{mode,active:viewed});raf=requestAnimationFrame(frame);
    }
    point(e,true);
  };
  pad.onpointermove=e=>{if(pointer===e.pointerId&&!ended)point(e)};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(pointer!==e.pointerId||ended)return;
    pointer=null;
    if(e.type==='pointerup')point(e,false,true);
    if(mode===3)finish();
  };
  $('#finish').onclick=finish;
  $('#cancel').onclick=()=>{reset();if(g)location.reload();else selectMode()};
}

function result(round){
  const {mode,motif,ink,g}=round,title=prompts[motif];
  const joke=motif===0?'Wir informieren vorsichtshalber den Zoo.':remarks[Math.floor(Math.random()*remarks.length)];
  panel(`<span class="tag">Dein Motiv</span><h2>${title}</h2>
    <div class="sheet result"><canvas width="820" height="820" id="art"></canvas></div>
    <p class="caption">„${joke}“</p>
    <button id="challenge" class="primary">${g?'Mit der Gruppe vergleichen':'Freunde herausfordern'} →</button>
    <div id="publish" hidden></div>
    <div class="row"><button id="replay">▶ Replay</button><button id="image">Bild teilen</button></div>
    ${videoType()?'<button id="movie">8-Sekunden-Video erstellen</button>':''}
    <button id="retry">Noch mal zeichnen</button>
    ${g?'':(mode===4?'':'<button id="next">Nächstes Motiv</button>')}${home}`);
  display($('#art'),ink);
  $('#replay').onclick=e=>{event('replays');replay($('#art'),ink,e.target)};
  on('#retry',()=>draw(mode,motif,g));
  on('#next',()=>draw(mode,pick(mode,motif)));
  let image,video;
  on('#image',async()=>{
    image??=await makeFile(ink,title,modes[mode][0],false);
    if(await shareFile(image))event('shares');
  });
  on('#movie',async btn=>{
    if(video){if(await shareFile(video))event('shares');return}
    try{
      btn.textContent='Video wird erstellt …';
      video=await makeFile(ink,title,modes[mode][0],true,n=>btn.textContent='Video · '+n+' %');
      btn.textContent='Video teilen oder speichern';
    }catch{btn.hidden=true;toast('Video hier nicht verfügbar. Bitte das Bild teilen.')}
  });
  on('#challenge',btn=>{
    btn.hidden=true;
    const el=$('#publish');el.hidden=false;
    el.innerHTML=`<div class="box"><label for="alias">Spitzname (freiwillig)</label><input id="alias" maxlength="16" placeholder="Kritzelprofi" autocomplete="off">
      <small>Alle mit dem Link können mitzeichnen und dann Bild, Striche und Spitznamen sehen. Keine privaten oder anstößigen Inhalte. Die Galerie läuft nach sieben Tagen ab.</small>
      <button class="primary" id="send">${g?'Bild zur Galerie hinzufügen':'Galerie erstellen'}</button>
      ${g?'<button id="own">Eigene Galerie erstellen</button>':''}</div>`;
    el.scrollIntoView({block:'nearest'});
    async function publish(target){
      const name=$('#alias').value.trim()||('Kritzelprofi '+(10+Math.floor(Math.random()*90)));
      if(!/^[\p{L}\p{N} _-]{1,16}$/u.test(name))throw Error('Bitte nur Buchstaben, Zahlen, Leerzeichen, - oder _ nutzen.');
      const access=await request(target?'join':'create',{g:target,mode,motif,ink,name});
      const r={...access,motif,name};saved.unshift(r);save();
      await gallery(r);
    }
    on('#send',()=>publish(g));on('#own',()=>publish(null));
  });
}
async function gallery(r,keep=false){
  const access={g:r.g,secret:r.secret};
  let data;
  try{data=await request('gallery',access)}
  catch(e){
    panel(`<h2>Galerie nicht erreichbar</h2><p>${esc(e.message)}</p>
      <button id="again">Erneut versuchen</button><button id="forget">Zugang von diesem Gerät entfernen</button>${home}`);
    on('#again',()=>gallery(r));
    on('#forget',()=>{if(confirm('Der Zugang geht auf diesem Gerät verloren. Fortfahren?')){forget(r.g);showLists()}});
    return;
  }
  const {rows,host,motif,mode,mine}=data;
  const url=location.origin+base+'?g='+r.g;
  const title=prompts[motif];
  const msg=`Ich hatte 15 Sekunden für „${title}“. 😂 Schaffst du das besser?`;
  const active=rows.filter(v=>v.ink),self=active.find(v=>v.id===r.id),other=active.find(v=>v.id!==r.id);
  const position=scrollY;
  const winners=awards.map((a,i)=>{
    const high=Math.max(0,...active.map(v=>v.votes[i]));
    return high?`<div class="winner">${a} · ${high}<br><b>${active.filter(v=>v.votes[i]===high).map(v=>esc(v.name)).join(', ')}</b></div>`:'';
  }).join('');
  panel(`<span class="tag">${modes[mode][0]} · Galerie</span><h2>${title}</h2>
    ${self&&other?`<div class="duel"><div><canvas width="480" height="480" id="me"></canvas><b>Du</b></div><div><canvas width="480" height="480" id="them"></canvas><b>${esc(other.name)}</b></div></div>`:''}
    <p>${rows.length===1?'Dein Bild ist drin. Sende denselben Link an deine Freunde.':'Stimme unten ab. Pro Kategorie hast du eine Stimme und kannst sie ändern.'}</p>
    <button class="primary" id="share">Freunde einladen →</button>
    <div class="row"><button id="wa">WhatsApp</button><button id="copy">Link kopieren</button></div>
    <input id="manual" hidden readonly aria-label="Einladung">
    <small>Unter „Galerien“ in diesem Browser bis ${new Date(data.expires).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} erreichbar.</small>
    <div class="row"><b>${active.length} / 30 Bilder</b><button id="refresh">Aktualisieren</button></div>
    ${winners?'<div class="box"><h3>🏆 Zwischenstand</h3>'+winners+'</div>':''}
    ${rows.map((v,i)=>`<div class="card box">
      <h3>${esc(v.name)}${v.id===r.id?' · Du':''}</h3>
      ${v.ink?`<canvas data-art="${i}" width="640" height="640"></canvas>
      <button class="plain" data-play="${i}">▶ Replay</button>
      <div class="votes">${awards.map((a,k)=>`<button data-vote="${i}-${k}" ${v.id===r.id||!self?'disabled':''} class="${mine.some(m=>m.target===v.id&&m.category===k)?'on':''}"><strong>${v.votes[k]}</strong>${a}</button>`).join('')}</div>`:'<p>Dieses Bild wurde entfernt.</p>'}
      <div class="row">
      ${v.ink&&v.id!==r.id?`<button class="plain" data-report="${i}">Melden</button>`:''}
      ${host||v.id===r.id?`<button class="plain" data-remove="${i}">${host&&v.id===r.id?'Galerie löschen':'Bild löschen'}</button>`:''}
      </div></div>`).join('')}${home}`,!keep);
  if(self&&other){display($('#me'),self.ink);display($('#them'),other.ink)}
  if(keep)window.scrollTo(0,position);
  async function copy(){
    try{await navigator.clipboard.writeText(url);toast('Einladungslink kopiert!');event('shares')}
    catch{const input=$('#manual');input.hidden=false;input.value=url;input.select();toast('Link auswählen und kopieren.')}
  }
  on('#share',async()=>{
    if(!navigator.share)return copy();
    try{await navigator.share({text:msg,url});event('shares')}
    catch(err){if(err.name!=='AbortError')await copy()}
  });
  on('#copy',copy);
  on('#wa',()=>{event('shares');location.href='https://wa.me/?text='+encodeURIComponent(msg+'\n'+url)});
  on('#refresh',()=>gallery(r,true));
  rows.forEach((v,i)=>{
    const target=v.id,canvas=$('[data-art="'+i+'"]');
    if(v.ink){
      display(canvas,v.ink);
      $('[data-play="'+i+'"]').onclick=e=>replay(canvas,v.ink,e.target);
      awards.forEach((_,k)=>on('[data-vote="'+i+'-'+k+'"]',async()=>{
        await request('vote',{...access,target,category:k});
        await gallery(r,true);toast('Stimme gespeichert.');
      }));
    }
    on('[data-report="'+i+'"]',async()=>{
      if(!confirm('Unangebrachtes Bild melden? Es wird für alle dauerhaft entfernt.'))return;
      await request('report',{...access,target});await gallery(r,true);
    });
    on('[data-remove="'+i+'"]',async()=>{
      if(!confirm(host&&target===r.id?'Gesamte Galerie endgültig löschen?':'Bild und zugehörige Stimmen löschen?'))return;
      await request('remove',{...access,target});
      if(target===r.id){forget(r.g);showLists()}else await gallery(r,true);
    });
  });
}
