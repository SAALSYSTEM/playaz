import {Channel,post} from './raum.mjs';
const $=q=>document.querySelector(q),arena=$('#arena');
const base='/spiele/blitzduell',storage='blitzduell.v1';
const fromUrl=new URLSearchParams(location.search).get('raum');
const titles=['Reaktion','Gedächtnis','Tempo','Adlerauge','Zeitgefühl'];
const rules=['Tippe erst, wenn das Feld grün ist. Rot bedeutet Fehlstart!','Merke dir sechs Felder. Tippe sie danach in derselben Reihenfolge.','Triff in zehn Sekunden möglichst viele gelbe Ziele.','Ein Zeichen ist anders. Finde es mit einem einzigen Tipp.','Zähle ab „Los“ genau fünf Sekunden und tippe dann auf Stopp.'];
const symbols=[['O','Q'],['B','8'],['P','R'],['M','W'],['6','9']];
const colors=['#48deff','#ff697d','#ffda32','#93f47c'];
const esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const valid=s=>typeof s==='string'&&/^[1-9]\d{5}$/.test(s);
let access,channel,state,screen='',sub='',join=fromUrl!==null,notice,audio,seq,lit,localIndex=0,lastTap=0,localAt=0;
function toast(text){
  const n=$('#notice');n.hidden=false;n.textContent=text;
  clearTimeout(notice);notice=setTimeout(()=>n.hidden=true,3200);
}
function ping(hz=480){
  if(!audio)return;
  const g=audio.createGain(),o=audio.createOscillator();o.frequency.value=hz;
  o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.055,audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);o.start();o.stop(audio.currentTime+.19);
}
$('#sound').onclick=e=>{
  try{
    if(audio){audio.close();audio=null}else{audio=new AudioContext();ping()}
    e.target.textContent=audio?'Ton an':'Ton aus';e.target.setAttribute('aria-pressed',!!audio);
  }catch{toast('Ton nicht verfügbar.')}
};
function toggle(){
  $('#codeBox').hidden=!join;$('#code').required=join;
  $('#start').disabled=false;
  $('#start').textContent=join?'Raum beitreten →':'Duell erstellen →';
  $('#switch').textContent=join?'Eigenes Duell erstellen':'Mit Code beitreten';
  $('#title').textContent=join?'Bereit für dein Duell?':'Fünf Runden. Wer gewinnt?';
  $('#lead').textContent=join?'Nutze den Code deines Mitspielers.':'Spielt gleichzeitig auf zwei Geräten.';
}
$('#switch').onclick=()=>{join=!join;toggle();if(join)$('#code').focus()};
$('#code').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)};
$('#form').onsubmit=async e=>{
  e.preventDefault();
  const name=$('#nick').value.trim()||(join?'Komet':'Blitz');
  if(!/^[\p{L}\p{N} _-]{1,14}$/u.test(name))return toast('Nur Buchstaben, Zahlen, Leerzeichen, - oder _ nutzen.');
  const code=$('#code').value;
  if(join&&!valid(code))return toast('Bitte den sechsstelligen Raumcode prüfen.');
  $('#start').disabled=$('#switch').disabled=true;
  try{connect(await post(join?'join':'create',{name,code}))}
  catch(err){toast(err.status?err.message:'Keine Verbindung. Bitte erneut versuchen.')}
  finally{$('#start').disabled=$('#switch').disabled=false}
};
function connect(a){
  access=a;
  try{sessionStorage.setItem(storage,JSON.stringify(a))}catch{toast('Bitte den Tab nicht neu laden.')}
  history.replaceState(null,'',base+'?raum='+a.code);
  document.body.classList.add('live');$('#home').hidden=true;$('#room').hidden=false;$('#exit').hidden=false;
  $('#roomcode').textContent='Raum '+a.code;window.scrollTo(0,0);
  channel=new Channel(a,render,t=>$('#status').textContent=t,quit);
}
function quit(message,clear=true){
  if(clear)try{sessionStorage.removeItem(storage)}catch{}
  state=null;$('#status').textContent='Beendet';$('#exit').hidden=true;
  arena.innerHTML=`<h2>${esc(message)}</h2><a href="${base}">Neues Duell starten</a>`;
  history.replaceState(null,'',base);
}
$('#exit').onclick=()=>{
  if(!confirm('Raum für beide Spieler schließen?'))return;
  channel.send({type:'leave'});channel.end('Du hast den Raum verlassen.');
};
function start(){
  if(valid(fromUrl)){
    $('#code').value=fromUrl;
    try{
      const a=JSON.parse(sessionStorage.getItem(storage));
      if(a?.code===fromUrl&&/^[0-9a-f]{32}$/.test(a.secret)){connect(a);return}
    }catch{}
  }
  toggle();
}
const url=()=>location.origin+base+'?raum='+access.code;
const message='⚡ Du gegen mich! Fünf kurze Minispiele. Bist du schneller?';
async function copy(){
  try{await navigator.clipboard.writeText(url());toast('Link kopiert.')}
  catch{const input=$('#manual');if(input){input.hidden=false;input.value=url();input.select()}}
}
function invite(){
  $('#copy').onclick=copy;
  $('#wa').onclick=()=>{location.href='https://wa.me/?text='+encodeURIComponent(message+'\n'+url())};
  $('#share').onclick=async()=>{
    if(!navigator.share)return copy();
    try{await navigator.share({text:message,url:url()})}catch(e){if(e.name!=='AbortError')await copy()}
  };
}
function name(i){return esc(state.players[i]?.name||'Wartet …')}
function board(){
  const {players,scores,phase,ready,you}=state;
  const team=i=>{
    const p=players[i];
    const hint=!p?'Platz frei':!p.online?'Verbindet …':(phase==='lobby'||phase==='end')&&ready[i]?'Bereit ✓':you===i?'Du':'Gegenüber';
    return `<div class="${i?'red':'blue'}">${name(i)}<small>${hint}</small></div>`;
  };
  $('#score').innerHTML=team(0)+'<b>'+scores[0]+' : '+scores[1]+'</b>'+team(1);
}
function readyButton(end){
  const me=state.you;
  if(state.ready[me])return '<p>Du bist bereit. Warte auf die andere Seite …</p>';
  return `<button class="primary" id="ready">${end?'Revanche':'Ich bin bereit'} →</button>`;
}
function bindReady(){
  const b=$('#ready');
  if(b)b.onclick=()=>channel.send({type:'ready',turn:state.turn});
}
function lobby(){
  if(state.players.length===2){
    arena.innerHTML=`<div class="big">1 vs 1</div><h2>Beide sind da!</h2><p>Los geht’s, sobald ihr beide bereit seid. Lasst den Tab offen.</p>
      ${readyButton(false)}<div class="box stack">${titles.map((t,i)=>`<div class="row"><b>${i+1} · ${t}</b></div>`).join('')}</div>`;
    bindReady();return;
  }
  arena.innerHTML=`<h2>Lade deinen Gegner ein</h2><p>Teile den Link oder sag den Raumcode.</p>
    <div class="box stack"><div class="label">Raumcode</div><div class="big code">${access.code}</div>
    <button class="primary" id="share">Freund einladen →</button>
    <div class="row"><button id="copy">Link kopieren</button><button id="wa">WhatsApp</button></div>
    <input id="manual" hidden readonly aria-label="Einladung"></div>
    <p>Warte auf den zweiten Spieler …</p><small>Der Raum gilt 20 Minuten. Halte den Tab offen. Wer den Code kennt, kann den freien Platz belegen.</small>`;
  invite();
}
function value(r,p){
  if(p.fault)return r===0?'Fehlstart':'Daneben';
  if(r===1)return p.n+'/6'+(p.n===6?' · '+(p.time/1000).toFixed(2).replace('.',',')+' s':'');
  if(r===2)return p.n+' Treffer';
  if(p.time===null)return 'Zu spät';
  if(r===4)return (p.time/1000).toFixed(3).replace('.',',')+' s';
  return p.time+' ms';
}
function results(end){
  const {history,round,scores,you}=state;
  const winner=end?Math.sign(scores[0]-scores[1])===0?-1:scores[0]>scores[1]?0:1:history[round].winner;
  const title=winner===-1?'Unentschieden':winner===you?(end?'Du gewinnst!':'Punkt für dich!'):name(winner)+' gewinnt!';
  const line=(r,i)=>`<div class="line"><b class="${r.winner===0?'blue':''}">${value(i,r.values[0])}</b><span>${titles[i]}</span><b class="${r.winner===1?'red':''}">${value(i,r.values[1])}</b></div>`;
  arena.innerHTML=`<p class="label">${end?'Endstand':'Runde '+(round+1)+' / 5'}</p><h2>${title}</h2>
   <div class="big">${scores.join(' : ')}</div>
   <div class="box"><div class="line"><b class="blue">${name(0)}</b><span>Disziplin</span><b class="red">${name(1)}</b></div>${end?history.map(line).join(''):line(history[round],round)}</div>
   ${end?readyButton(true):`<p>Als Nächstes · ${titles[round+1]}</p>`}`;
  bindReady();ping(winner===you?820:340);
}
function render(data){
  state=data;board();
  const key=[data.phase,data.turn,data.players.length,...data.ready].join('-');
  if(screen!==key){
    screen=key;sub='';lit=-1;localIndex=0;lastTap=0;
    window.scrollTo(0,0);
    if(data.phase==='lobby')return lobby();
    if(data.phase==='score'||data.phase==='end')return results(data.phase==='end');
    seq=data.sequence;
    const r=data.round;
    arena.innerHTML=`<div class="step">${titles.map((t,i)=>`<i class="${i<r?'past':i===r?'current':''}"></i>`).join('')}</div>
      <div id="play"><div class="label">Runde ${r+1} / 5</div><h2>${titles[r]}</h2><p id="instruction">${rules[r]}</p>
      <div id="field"></div><div class="tiny" id="feedback"></div></div>`;
  }
  if(data.phase==='play')paint();
}
function paint(){
  const {round:r,start,inputs,you,until,green,symbol,variant}=state;
  const t=channel.now()-start,me=inputs[you],other=inputs[1-you];
  const field=$('#field'),fb=$('#feedback');
  if(!field)return;
  const scene=(key,html,cls='')=>{
    if(sub===key)return;
    sub=key;field.className=cls;field.innerHTML=html;
  };
  if(t<0){
    const sec=Math.ceil(-t/1000);
    if(sub!=='c'+sec&&sec<=3)ping(390);
    scene('c'+sec,`<div class="center"><div class="count">${sec}</div><b>Mach dich bereit</b></div>`);
    fb.textContent='Gemeinsamer Countdown';return;
  }
  if(me.done||channel.now()>=until){
    scene('wait','<div class="center"><h2>Runde beendet</h2><p>Die Runde wird ausgewertet …</p></div>');
    fb.textContent=other.done?'Beide fertig':'Dein Gegner spielt noch';return;
  }
  if(sub.startsWith('c'))ping(700);
  if(r===0){
    if(green&&sub!=='go')ping(900);
    scene(green?'go':'red',`<button data-k="0" class="dial ${green?'go':'wait'}">${green?'JETZT!':'Warten'}</button>`);
    fb.textContent=green?'Tippe sofort!':'Erst bei Grün tippen';return;
  }
  if(r===4){
    scene('timer','<button data-k="0" class="dial">Stopp</button>');
    fb.textContent=t<900?'Los!':'Wann sind fünf Sekunden um?';return;
  }
  if(r===3){
    scene('eye',Array.from({length:25},(_,i)=>`<button data-k="${i}">${symbols[variant][i===symbol?1:0]}</button>`).join(''),'eye');
    fb.textContent='Nur ein Versuch';return;
  }
  if(r===1){
    const watch=t<3600;
    scene('memory',colors.map((c,i)=>`<button data-k="${i}" style="--tone:${c}">${i+1}</button>`).join(''),'memory');
    const active=watch&&t%600<435?seq?.[Math.floor(t/600)]:-1;
    if(lit!==active||field.dataset.watch!==String(watch)){
      field.dataset.watch=String(watch);
      [...field.children].forEach((el,i)=>{el.className=(i===active?'lit ':'')+(watch?'watch':'')});
      if(active>=0)ping(400+90*active);lit=active;
    }
    fb.textContent=watch?'Zuschauen · '+(Math.floor(t/600)+1)+' / 6':'Jetzt nachtippen · '+me.n+' / 6';return;
  }
  const index=Math.max(me.n,localIndex);
  scene('targets',Array.from({length:9},(_,i)=>`<button data-k="${i}" aria-label="Feld ${i+1}"></button>`).join(''),'targets');
  if(lit!==index){
    lit=index;
    [...field.children].forEach((el,i)=>{
      const active=state.targets[index]===i;
      el.className=active?'target':'';el.textContent=active?'●':'';
    });
  }
  fb.textContent=`Du ${me.n}  ·  ${Math.max(0,Math.ceil((until-channel.now())/1000))} s  ·  Gegner ${other.n}`;
}
function tap(e){
  const b=e.target.closest('#field [data-k]');
  if(!b||!state||state.phase!=='play')return;
  const {round,inputs,you,start,turn}=state,me=inputs[you];
  const key=Number(b.dataset.k),now=channel.now(),t=now-start;
  if(me.done||t<0||now-lastTap<68||round===1&&t<3600)return;
  if(round===2&&!b.classList.contains('target'))return;
  const index=Math.max(localIndex,me.n);
  if(round===1||round===2){
    localIndex=index+1;localAt=now;ping(430+key*50);
    if(round===1){b.classList.add('lit');setTimeout(()=>b.classList.remove('lit'),140)}
  }
  lastTap=now;
  channel.send({type:'tap',key,index,turn});
  if(round===2)paint();
}
arena.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)tap(e)});
arena.addEventListener('click',e=>{if(e.detail===0)tap(e)});
setInterval(()=>{
  if(!state||state.phase!=='play')return;
  if(localIndex>state.inputs[state.you].n&&channel.now()-localAt>750)localIndex=state.inputs[state.you].n;
  paint();
},32);
start();
