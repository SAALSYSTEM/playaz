// Schneeballschlacht, Duell Handy gegen Handy: Ablauf eines Raums (ohne Netz, damit er sich testen lässt).
// Der Raum führt Runden, Siege und Fundstücke. Ob ein Ball trifft, entscheidet das Handy, auf das er zufliegt, denn nur dort stimmt der Moment des Duckens.
export const FIGUREN=['hase','hoernchen','pinguin','fuchs','eule','baer'];
export const ZEIT={vorlauf:3600,nachRunde:4800,rundeMax:150000,weg:45000,warten:15*60000,leben:30*60000,dingErst:6500,dingPause:7500,dingLebt:11000};
export const RUNDEN=[
  {ort:'dorf',dinge:['kakao','riesen','schaufel','hund']},
  {ort:'wald',mann:0,dinge:['schlitten','riesen','hund','kakao']},
  {ort:'eisburg',dach:1,dinge:['eis','kakao','riesen','schaufel']}
];
const HERZEN=5;
const zahl=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):null;
const geheim=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
export function neuerRaum(code,now){
  return {code,phase:'warten',spieler:[],spiel:0,runde:0,lauf:0,siege:[0,0],sieger:-1,start:0,bis:0,ding:null,dingAb:0,dingNr:0,ablauf:now+ZEIT.leben};
}
export function betritt(s,figur,now){
  if(s.spieler.length>=2)return null;
  const secret=geheim();
  s.spieler.push({secret,figur:FIGUREN.includes(figur)?figur:'hase',bereit:false,herzen:HERZEN,gesehen:now,da:false});
  if(s.spieler.length===2)s.phase='bereit';
  return secret;
}
const wahl=l=>l[Math.floor(Math.random()*l.length)];
export const feld=s=>RUNDEN[((s.spiel-1)*2+s.runde-1)%3];                 // jede Runde ein anderer Ort, die erste immer im Dorf
function runde(s,now){
  s.phase='laeuft';s.lauf++;s.sieger=-1;s.start=now+ZEIT.vorlauf;s.bis=s.start+ZEIT.rundeMax;s.ding=null;s.dingAb=s.start+ZEIT.dingErst;
  for(const p of s.spieler)p.herzen=HERZEN;
}
function neuesSpiel(s,now,zaehle){
  s.spiel++;s.runde=1;s.siege=[0,0];s.ablauf=now+ZEIT.leben;for(const p of s.spieler)p.bereit=false;runde(s,now);zaehle?.('gestartet');
}
function rundeAus(s,sieger,now){
  if(s.phase!=='laeuft')return;
  s.sieger=sieger;if(sieger>=0)s.siege[sieger]++;s.phase='rundenende';s.bis=now+ZEIT.nachRunde;s.ding=null;
}
// Lässt den Raum bis zum Zeitpunkt now weiterlaufen. true: Zustand hat sich geändert.
export function schritt(s,now,zaehle){
  if(s.phase==='zu')return false;
  const zwei=s.spieler.length===2,fehlt=s.spieler.findIndex(p=>!p.da);
  if(now>=s.ablauf||s.spieler.some(p=>!p.da&&now-p.gesehen>(zwei&&s.phase!=='bereit'?ZEIT.weg:ZEIT.warten))){s.phase='zu';return true}
  if(s.phase==='laeuft'){
    if(fehlt>=0){s.phase='unterbrochen';s.ding=null;return true}
    if(now>=s.bis){const [a,b]=s.spieler;rundeAus(s,a.herzen===b.herzen?-1:a.herzen>b.herzen?0:1,now);return true}
    if(s.ding&&now>=s.ding.t0+ZEIT.dingLebt){s.ding=null;s.dingAb=now+ZEIT.dingPause}
    if(!s.ding&&now>=s.dingAb&&now<s.start+46000){
      const f=feld(s),mitte=f.mann===undefined;
      s.ding={id:++s.dingNr,typ:wahl(f.dinge),x:mitte?(Math.random()-.5)*.7:Math.random()<.5?-.85:.85,p:Math.random()*6,weite:mitte?.3+Math.random()*.4:.12,t0:now};
      return true;
    }
  }else if(s.phase==='unterbrochen'){
    if(fehlt<0){runde(s,now);return true}
  }else if(s.phase==='rundenende'&&now>=s.bis){
    if(s.siege.some(n=>n>=2)){s.phase='ende';for(const p of s.spieler)p.bereit=false;zaehle?.('beendet')}
    else{s.runde++;if(s.runde>5){s.phase='ende';for(const p of s.spieler)p.bereit=false}else runde(s,now)}
    return true;
  }
  return false;
}
// Nächster Zeitpunkt, an dem sich ohne Zutun etwas ändert
export function naechster(s){
  if(s.phase==='laeuft')return Math.min(s.bis,s.ding?s.ding.t0+ZEIT.dingLebt:s.dingAb<s.start+46000?s.dingAb:s.bis);
  return s.phase==='rundenende'?s.bis:0;
}
// Nachricht von Spieler i. Ergebnis: {neu} = Raumzustand an beide, {an} = geprüfte Nachricht an den anderen
export function nachricht(s,i,m,now,zaehle){
  const p=s.spieler[i],laeuft=s.phase==='laeuft';
  switch(m.type){
    case 'figur':
      if(!FIGUREN.includes(m.f)||!['warten','bereit','ende'].includes(s.phase))return {};
      p.figur=m.f;return {neu:true};
    case 'bereit':
      if(!['bereit','ende'].includes(s.phase)||s.spieler.length<2)return {};
      p.bereit=true;if(s.spieler.every(q=>q.bereit))neuesSpiel(s,now,zaehle);
      return {neu:true};
    case 'weg':s.phase='zu';return {neu:true};
    case 'z':{                                                          // Stand der eigenen Seite
      if(!laeuft)return {};
      const x=zahl(m.x,-1.6,1.6),mauer=Array.isArray(m.m)&&m.m.length===5?m.m.map(v=>zahl(v,0,3)):null;
      if(x===null||!mauer||mauer.includes(null))return {};
      return {an:{z:{x,u:m.u?1:0,m:mauer.map(Math.round),h:Math.round(zahl(m.h,0,9)??5),s:m.s?1:0,f:m.f?1:0,c:Math.round(zahl(m.c,0,5)??0),a:m.a?1:0,d:m.d?1:0}}};
    }
    case 'w':{                                                          // Wurf
      if(!laeuft||now<s.start-300||!['flach','hoch','riesen','eis'].includes(m.art))return {};
      const x0=zahl(m.x0,-2,2),x1=zahl(m.x1,-2.5,2.5),dr=zahl(m.dr,-1,1),da=zahl(m.da,.5,2.5),id=zahl(m.id,0,1e9);
      if([x0,x1,dr,da,id].includes(null)||p.wurf&&now-p.wurf<140)return {};
      p.wurf=now;return {an:{w:{id,art:m.art,x0,x1,dr,da,t0:zahl(m.t0,now-500,now+60)??now}}};
    }
    case 'e':{                                                          // was auf der eigenen Seite passiert ist
      if(!laeuft||!['treffer','mauer','daneben','schild','dach','flick','aufgetaut'].includes(m.e))return {};
      const an={e:{e:m.e,id:zahl(m.id,0,1e9)??0,x:zahl(m.x,-3,3)??0,c:Math.round(zahl(m.c,0,4)??0),art:['flach','hoch','riesen','eis','dach'].includes(m.art)?m.art:'flach',schaden:Math.round(zahl(m.schaden,1,3)??1),herzen:Math.round(zahl(m.herzen,0,9)??0),traf:m.traf?1:0,stark:Math.round(zahl(m.stark,0,3)??0)}};
      if(m.e==='treffer'){p.herzen=an.e.herzen;if(!p.herzen){rundeAus(s,1-i,now);return {an,neu:true}}}
      return {an};
    }
    case 'm':{const id=zahl(m.id,0,1e9),stark=zahl(m.stark,0,4);return laeuft&&id!==null&&stark!==null?{an:{m:{id,stark:Math.round(stark)}}}:{}}      // Schneemann getroffen
    case 'f':                                                           // Fundstück getroffen: Der Erste bekommt es
      {const an={b:{id:zahl(m.b,0,1e9)??0}};                                   // der Ball ist in jedem Fall weg
      if(!laeuft)return {};
      if(!s.ding||s.ding.id!==m.id)return {an};
      const {id,typ}=s.ding;s.ding=null;s.dingAb=now+ZEIT.dingPause;if(typ==='kakao')p.herzen=Math.min(HERZEN,p.herzen+1);return {an,alle:{f:{id,typ,von:i}},neu:true}}
  }
  return {};
}
// Der Raum aus Sicht von Spieler i: eigene Werte zuerst. x-Werte zählen für Spieler 0, Spieler 1 spiegelt sie.
export function sicht(s,i,now){
  const a=s.spieler[i],b=s.spieler[1-i],f=s.runde?feld(s):null;
  return {raum:{code:s.code,phase:s.phase,platz:i,now,spiel:s.spiel,runde:s.runde,lauf:s.lauf,siege:[s.siege[i],s.siege[1-i]],figur:[a.figur,b?.figur||null],bereit:[a.bereit,!!b?.bereit],da:[a.da,!!b?.da],
    sieger:s.sieger<0?-1:s.sieger===i?0:1,start:s.start,bis:s.bis,ort:f?.ort||null,mann:f?.mann??null,dach:!!f?.dach,ding:s.ding}};
}
