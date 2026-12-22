(function(){
  "use strict";
  const $=s=>document.getElementById(s),{mission,advance,clamp,ease}=Ikarus;
  const fmt=new Intl.NumberFormat('de-DE'),num=n=>fmt.format(n);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky=new Image();sky.src='/spiele/tiefflug/ikarus.webp';
  const sound=new FlugAudio();
  const fine=matchMedia('(pointer:fine)').matches;
  let state='home',g=null,world=null,controls={},drag=null,mode='',last=performance.now(),best=0;
  let shownUntil=0,subUntil=0,noticeTimer=0,tickMenu=0,badFrames=0;
  const fx=$('fx'),ctx=fx.getContext('2d');
  const motes=Array.from({length:65},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  function size(){
    fx.width=innerWidth;fx.height=innerHeight;world?.resize();
    if(world&&g&&state!=='home')world.paint(g);
  }
  function homeScene(t){
    if(reduce||t-tickMenu<1/28)return;tickMenu=t;
    const w=fx.width,h=fx.height;
    ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='lighter';
    for(const [a,b,r,k] of motes){
      const x=w*((a+t*(r+.3)*.008)%1),y=h*(1-(b+t*(.012+k*.012))%1);
      const bright=.4+.4*Math.sin(a*50+t*1.6);ctx.globalAlpha=bright*.67;
      ctx.fillStyle='#ff964a';ctx.beginPath();ctx.ellipse(x,y,.42+r*.85,.6+k*2.35,.56,0,Math.PI*2);ctx.fill();
    }ctx.restore();
  }
  function save(key,v){try{localStorage.setItem(key,v)}catch{}}
  function readBest(){
    try{best=Number(JSON.parse(localStorage.getItem('tiefflug.v1'))?.best)||0}catch{}
    $('bestValue').textContent=num(best);$('best').hidden=best===0;$('home').classList.toggle('has-best',best>0);
  }
  function toast(text){clearTimeout(noticeTimer);$('toast').hidden=false;$('toast').textContent=text;noticeTimer=setTimeout(()=>$('toast').hidden=true,2400)}
  function icon(id,key,title){
    const b=$(id);b.querySelector('use').setAttribute('href','#i-'+key);b.title=title;b.setAttribute('aria-label',title);
  }
  function muteUI(){icon('sound',sound.enabled?'sound':'muted',sound.enabled?'Ton ausschalten':'Ton einschalten')}
  function notify(s,color='#fff',dur=1.05){
    $('notice').textContent=s;$('notice').style.color=color;shownUntil=g.t+dur;
  }
  function sub(s,dur){$('message').textContent=s;subUntil=g.t+dur}
  function screen(on){
    $('stage').classList.toggle('flying',on);$('home').hidden=$('poster').hidden=on;$('viewport').hidden=!on;
    $('fullscreen').hidden=on||!document.fullscreenEnabled;$('pause').hidden=!on;
    $('layer').hidden=true;$('hud').hidden=true;$('cinema').hidden=true;$('tools').hidden=false;
  }
  function start(){
    if(state==='boot')return;
    state='boot';$('layer').hidden=true;$('loading').hidden=false;
    sound.init();clearKeys();
    $('notice').textContent=$('message').textContent='';shownUntil=0;subUntil=0;badFrames=0;
    ctx.clearRect(0,0,fx.width,fx.height);
    save('playsaal.zuletzt',JSON.stringify({s:'tiefflug',t:Date.now()}));
    g=mission();if(world)world.sparks.length=0;
    sound.start(0);
    requestAnimationFrame(()=>{
      try{
        if(!world)world=new World($('viewport'),sky,reduce);
        screen(true);world.paint(g);state='flying';last=performance.now();
        $('loading').hidden=true;$('start').blur();$('go').blur();
        if(document.hidden)pause();
      }catch(err){
        sound.pause();$('loading').hidden=true;toMenu();toast('Start fehlgeschlagen. Bitte lade die Seite neu.');console.error(err);
      }
    });
  }
  function toMenu(){
    clearKeys();sound.pause();screen(false);g=null;state='home';readBest();$('start').focus({preventScroll:true});
  }
  function dialog(which){
    mode=which;
    const explain=which==='help',stop=which==='pause',result=which==='result';
    $('layer').hidden=false;$('explainer').hidden=result;$('summary').hidden=!result;
    $('prehead').textContent=explain?'Operation Ikarus':stop?'Flug unterbrochen':'Flugbericht';
    $('heading').textContent=explain?'So geht’s':stop?'Pause':g.status==='success'?'Fähre gerettet':g.status==='crash'?'Jet verloren':'Tor geschlossen';
    $('go').querySelector('span').textContent=explain?'Flug starten':stop?'Weiterfliegen':'Nochmal fliegen';
    $('back').hidden=explain;$('close').hidden=result;
    if(result){
      const win=g.status==='success',lost=g.status==='crash',record=g.score>best;
      if(record){best=g.score;save('tiefflug.v1',JSON.stringify({best}))}
      $('story').textContent=win?(g.hits===24?'Alle 24 Ringe getroffen. Die Fähre ist sicher durch das Tor gesprungen.':'Das Sprungtor ist offen. Die letzte Fähre hat es vor dem Sonnensturm hindurchgeschafft.'):lost?'Dein letzter Schutzschild ist ausgefallen. Weiche den roten Minen aus, auch wenn du dafür einen Ring auslassen musst.':'Für die Rettung fehl'+(12-g.hits===1?'t dir ein Ring.':'en dir '+(12-g.hits)+' Ringe.')+' Fliege auf die Raute zu, bis sie grün wird.';
      $('points').textContent=num(g.score);$('total').textContent=g.hits+' / 24';$('chain').textContent=g.maxCombo+'×';
      $('record').textContent=record?'Neuer Rekord!':'Rekord '+num(best);
    }
    $('card').scrollTop=0;$('go').focus({preventScroll:true});
  }
  function pause(){
    if(state!=='flying'||g.status!=='flight')return;
    clearKeys();sound.pause();state='paused';dialog('pause');
  }
  function resume(){
    if(state!=='paused')return;
    clearKeys();$('layer').hidden=true;sound.start(g.t);state='flying';last=performance.now();$('go').blur();
  }
  function dismiss(){
    if(state==='paused')resume();
    else if(state==='help'){state='home';$('layer').hidden=true;$('brief').focus({preventScroll:true})}
    else if(state==='end')toMenu();
  }
  function clearKeys(){controls={};drag=null}
  function events(e,d){
    sound.cue(e,g,d);
    if(e==='damage'||e==='hit'||e==='crash')world.effect(e,g);
    if(e==='hit'){
      if(g.hits===g.limit)notify('Sprungtor geladen','#7fffd9',1.8);
      else notify((d.center?'Perfekt  ':'Ring  ')+'+'+d.bonus,d.center?'#a1ffe2':'#9aefff');
    }
    if(e==='miss')notify('Ring verpasst','#ffdbb3',.79);
    if(e==='damage')notify(g.shield===1?'Letzter Schutzschild':'Schild verloren','#ff9c6a',1.4);
    if(e==='close'&&g.t-g.hitTime>.15)notify('Knapp vorbei  +50','#ffbd6d',.87);
  }
  const timeEvents=[
    [3.02,()=>sub(fine?'Pfeiltasten oder Maus ziehen zum Lenken':'Zum Lenken mit dem Finger ziehen',3.35)],
    [6.82,()=>sub('Die grüne Raute zeigt den richtigen Kurs.',3.1)],
    [12.42,()=>sub('Weiche den roten Minen aus.',2.24)],
    [21.54,()=>sound.cue('ship',g)],
    [25.37,()=>sub('Die Fähre folgt dir ins Gewitterfeld.',2.75)],
    [31,()=>sound.cue('thunder',g)],[42.85,()=>sound.cue('thunder',g)],
    [50.19,()=>sound.cue('thunder',g)],
    [52.36,()=>sub('Letzter Abschnitt bis zum Sprungtor',2.24)],
    [64,()=>sound.cue('thunder',g)],
    [72.34,()=>sub(g.hits>=12?'Die Fähre ist im Anflug.':'Letzter Ring voraus',2.1)],
    [75.4,()=>sound.cue('gate',g)]
  ];
  const shield=Array.from(document.querySelectorAll('.energy b'));
  function hud(){
    const t=g.t,intro=t<3.01,outro=t>=75.76,ending=g.status!=='flight';
    $('hud').hidden=intro||outro||ending;$('cinema').hidden=!(intro||outro||ending);
    $('pause').hidden=ending;
    if(!$('cinema').hidden){
      $('cinema').style.opacity=intro?ease(.25,.82,t)*(1-ease(2.28,3,t)):1;
      $('cutlabel').textContent=intro?'Operation Ikarus':ending?'':g.hits>=12?'Sprungtor offen':'Zu wenig Energie';
      return;
    }
    $('tally').textContent=g.hits;$('target').textContent=g.hits>=12?' / 24':' / 12';
    $('tally').style.color=g.hits>=12?'#8cffdd':'#fff';
    shield.forEach((s,i)=>s.classList.toggle('gone',i>=g.shield));
    shield[0].parentNode.classList.toggle('danger',g.shield===1);
    $('velocity').firstElementChild.textContent=Math.round((53+.47*t)*3.6);
    $('score').textContent=num(g.score);$('streak').textContent=g.combo>0?'Serie '+g.combo:'';
    $('travel').style.width=t/80*100+'%';
    $('leg').textContent=t<28?'Der Fjord':t<52?'Gewitterfeld':'Sprungtor';
    if(t>shownUntil)$('notice').textContent='';
    if(t>subUntil)$('message').textContent='';
  }
  function frame(now){
    const delta=Math.max(0,(now-last)/1000);last=now;
    if(state==='home'||state==='help')homeScene(now*.001);
    if(state==='flying'){
      if(delta>.045)badFrames+=delta>.074?3:1;else badFrames=Math.max(0,badFrames-1);
      if(badFrames>14 && (world.quality||!world.eco)){if(world.quality)world.quality=false;else world.eco=true;world.resize();badFrames=0}
      const before=g.t;advance(g,Math.min(.111,delta),controls,events);
      for(const [at,act] of timeEvents)if(before<at&&g.t>=at)act();
      if(g.status==='flight')sound.tick(g);
      world.paint(g);hud();
      if(g.status!=='flight'&&g.endTime>(g.status==='success'?2.45:1.55)){
        state='end';sound.pause();clearKeys();dialog('result');
      }
    }
    requestAnimationFrame(frame);
  }
  const keymap={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Tab'&&!$('layer').hidden){
      const opts=[...$('card').querySelectorAll('button')].filter(el=>el.offsetWidth);
      if(opts.length){let i=opts.indexOf(document.activeElement);opts[(i+(e.shiftKey?-1:1)+opts.length)%opts.length].focus();e.preventDefault()}return;
    }
    if(keymap[e.code]){if(state==='flying'){e.preventDefault();controls[keymap[e.code]]=true}return}
    if(e.repeat)return;
    if(e.code==='KeyM'){$('sound').click();return}
    if(['Escape','KeyP'].includes(e.code)){
      if(state==='flying')pause();else if(state==='paused'||e.code==='Escape')dismiss();return;
    }
    if(e.code==='Space'&&state==='flying'){e.preventDefault();pause();return}
    if(document.activeElement?.matches('button,a'))return;
    if(e.code==='Enter'||e.code==='Space'){
      e.preventDefault();if(state==='home'||state==='end'||state==='help')start();else if(state==='paused')resume();
    }
  });
  window.addEventListener('keyup',e=>{if(keymap[e.code])delete controls[keymap[e.code]]});
  const pad=$('viewport');
  pad.addEventListener('pointerdown',e=>{
    if(state!=='flying'||drag||e.button!==0)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};clearFocus();
  });
  function clearFocus(){if(document.activeElement instanceof HTMLElement)document.activeElement.blur()}
  pad.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||state!=='flying')return;
    const r=Math.min(innerWidth,innerHeight);
    const sens=(e.pointerType==='mouse'?57:72)/Math.max(300,r);
    if(g.t>=2.8&&g.t<=75.15){
      g.tx=clamp(g.tx+(e.clientX-drag.x)*sens,-17,17);
      g.ty=clamp(g.ty-(e.clientY-drag.y)*sens,5,25);
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null});
  document.addEventListener('pointerdown',e=>{if(state==='flying'&&!$('stage').contains(e.target))pause()},true);
  pad.oncontextmenu=e=>e.preventDefault();
  async function share(result){
    const url=document.querySelector('link[rel=canonical]').href;
    const text=result&&g?'Ich habe '+num(g.score)+' Punkte und '+g.hits+' von 24 Ringen bei Tiefflug geschafft. Schlägst du meinen Flug?':'80 Sekunden bis zum Sonnensturm. Kannst du die letzte Fähre retten?';
    if(navigator.share){try{await navigator.share({title:'Tiefflug · PlaySaal',text,url});return}catch(err){if(err.name==='AbortError')return}}
    try{await navigator.clipboard.writeText(text+' '+url);toast('Spiel-Link kopiert')}catch{window.prompt('Link zum Kopieren',url)}
  }
  $('share').onclick=()=>share(false);$('shareScore').onclick=()=>share(true);
  $('sound').onclick=()=>{sound.toggle();muteUI();clearFocus()};
  $('fullscreen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Vollbild ist hier nicht verfügbar.')}
    clearFocus();
  };
  document.addEventListener('fullscreenchange',()=>icon('fullscreen',document.fullscreenElement?'exit':'full',document.fullscreenElement?'Vollbild verlassen':'Vollbild'));
  $('start').onclick=start;$('brief').onclick=()=>{state='help';dialog('help')};
  $('pause').onclick=pause;$('close').onclick=dismiss;$('go').onclick=()=>mode==='pause'?resume():start();
  $('back').onclick=toMenu;
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(state==='flying')sound.pause()}});
  window.addEventListener('blur',()=>{clearKeys();pause()});
  window.addEventListener('pagehide',()=>{pause();sound.pause()});
  window.addEventListener('resize',size);
  window.addEventListener('storage',e=>{if(e.key==='tiefflug.v1')readBest()});
  muteUI();readBest();size();screen(false);requestAnimationFrame(frame);
})();
