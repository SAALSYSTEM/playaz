// Hitzköpfe: Tische für Live-Runden. Ein Durable Object je Tisch, eines vermittelt offene Runden, eines zählt. Verbindung nur über WebSocket.
// Die Regeln stehen in public/spiele/hitzkoepfe/regeln.js und laufen genauso im Browser. Gewürfelt wird hier.
import {TISCHE,ZEIT,neuerTisch,betritt,schritt,naechster,nachricht,anwesend,sicht,menschen} from '../public/spiele/hitzkoepfe/regeln.js';
import {Reserviert,freierCode,JE_MINUTE} from './reserviert.js';
const SEITE='/spiele/hitzkoepfe',NACHRUECKEN=150000;                                   // so lange nach dem Start darf man in einer offenen Runde noch einen Computer ablösen
const codeOK=c=>typeof c==='string'&&/^[1-9]\d{5}$/.test(c);
const antwort=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
const fehler=(msg='Ungültige Eingabe.',status=400)=>antwort({error:msg},status);
const vorbei=()=>fehler('Diesen Tisch gibt es nicht mehr oder der Code stimmt nicht.',404);
const hole=(env,id)=>env.HITZ.get(env.HITZ.idFromName(id),{locationHint:'weur'});
const neuerCode=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
const post=(ziel,op,b)=>ziel.fetch('https://hitz/'+op,{method:'POST',body:JSON.stringify(b)});

export async function hitzkoepfe(req,env,u,meta){
  const vor=u.hostname==='playsaal.com'?'main':'test-'+u.hostname;                      // Vorschau-Adressen und playsaal.com teilen sich keine Tische
  if(u.pathname===SEITE){
    if(!u.searchParams.has('tisch'))return env.ASSETS.fetch(req);
    const seite=await env.ASSETS.fetch(new Request(new URL(SEITE,u.origin),req));if(!seite.ok)return seite;
    const h=new Headers(seite.headers);for(const k of ['content-length','content-encoding','etag'])h.delete(k);
    h.set('X-Robots-Tag','noindex, nofollow');h.set('Cache-Control','private, no-store');h.set('Referrer-Policy','no-referrer');
    let html=await seite.text();const c=u.searchParams.get('tisch');
    if(codeOK(c)){
      for(const k of ['og:title','twitter:title'])html=meta(html,k,'Hitzköpfe: Setz dich dazu!');
      for(const k of ['og:description','twitter:description'])html=meta(html,k,'Ich hab dir einen Platz am Tisch freigehalten. Link antippen, Figur wählen, mitspielen. Ohne Anmeldung.');
      html=meta(html,'og:url','https://playsaal.com'+SEITE+'?tisch='+c);
    }
    return new Response(req.method==='HEAD'?null:html,{headers:h});
  }
  const op=u.pathname.slice('/api/hitzkoepfe/'.length);
  if(op==='stats'&&req.method==='GET')return hole(env,vor+'-stats').fetch('https://hitz/stats');
  if(op==='offen'&&req.method==='GET')return hole(env,vor+'-vermittler').fetch('https://hitz/offen');
  if(req.headers.get('Origin')!==u.origin)return fehler('Falscher Ursprung.',403);
  if(op==='ws'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
    const c=u.searchParams.get('code');return codeOK(c)?hole(env,vor+'-'+c).fetch(new Request('https://hitz/ws',req)):vorbei();
  }
  if(!['neu','rein','suche'].includes(op)||req.method!=='POST'||Number(req.headers.get('Content-Length')||0)>400||!req.headers.get('Content-Type')?.startsWith('application/json'))return fehler();
  let b;try{b=JSON.parse((await req.text()).slice(0,400))}catch{return fehler()}
  if(!b||typeof b!=='object'||op!=='rein'&&![4,6,8,10].includes(b.n))return fehler();
  if(op==='rein'&&!codeOK(b.code))return vorbei();
  const darf=await hole(env,vor+'-stats').fetch('https://hitz/darf');if(!darf.ok)return darf;
  const wer={figur:b.figur,name:b.name,vor};
  if(op==='suche')return post(hole(env,vor+'-vermittler'),'suche',{...wer,n:b.n});
  if(op==='rein')return post(hole(env,vor+'-'+b.code),'rein',{...wer,code:b.code});
  for(let i=0;i<5;i++){const code=neuerCode(),r=await post(hole(env,vor+'-'+code),'neu',{...wer,code,n:b.n,laenge:b.laenge,art:'freunde'});if(r.status!==409)return r}
  return fehler('Bitte gleich noch einmal versuchen.',503);
}

// Für KI-Assistenten (src/ki.js): leeren Tisch reservieren, alle kommen über denselben Link. Wer sich zuerst setzt, startet die Partie.
export async function reserviereHitzkoepfe(env,u,{n,laenge}){
  const vor=u.hostname==='playsaal.com'?'main':'test-'+u.hostname,darf=await hole(env,vor+'-stats').fetch('https://hitz/darfki');
  if(!darf.ok)return null;
  return freierCode(code=>post(hole(env,vor+'-'+code),'reserviere',{vor,n,laenge}));
}

export class HitzTisch{
  constructor(ctx,env){
    this.ctx=ctx;this.env=env;this.db=ctx.storage;this.frei=new Reserviert(ctx.storage);this.gesichert=0;this.reihe=Promise.resolve();
    ctx.blockConcurrencyWhile(async()=>{await this.frei.lade();this.T=await this.db.get('tisch');if(this.T){this.T.ev=[];this.plane()}});
  }
  async fetch(req){
    const op=new URL(req.url).pathname.slice(1),now=Date.now();
    if(['stats','darf','darfki','tische','beigetreten','gestartet','beendet'].includes(op))return this.zaehler(op,now);
    if(['suche','stand','offen'].includes(op))return this.vermittler(op,op==='offen'?null:await req.json(),now);
    const b=req.method==='POST'?await req.json():null;                                    // zuerst lesen: Öffnen zwei gleichzeitig denselben Link, darf danach nichts mehr dazwischenkommen
    const offen=!!this.T&&this.T.phase!=='zu'&&now<this.T.ablauf;
    if(op==='reserviere'){
      if(offen||this.frei.gilt(now))return fehler('Belegt',409);
      return antwort({bis:await this.frei.setze(b,now)});
    }
    if(op==='neu'){
      if(offen||this.frei.gilt(now))return fehler('Belegt',409);
      this.T=neuerTisch(b,now);this.T.vor=b.vor;const p=betritt(this.T,b,now);this.zaehle('tische');this.sichere(true);this.plane();await this.db.setAlarm(now+45000);
      return antwort({code:b.code,secret:p.secret});
    }
    if(!offen&&op==='rein'&&this.frei.gilt(now)){                                     // reservierter Link: Der Erste macht den Tisch auf
      const {vor,n,laenge}=this.frei.r;
      this.T=neuerTisch({code:b.code,n,laenge,art:'freunde'},now);this.T.vor=vor;const p=betritt(this.T,b,now);this.zaehle('tische');this.sichere(true);this.plane();await this.db.setAlarm(now+45000);
      return antwort({code:b.code,secret:p.secret});
    }
    if(!offen)return vorbei();
    if(op==='rein'){
      this.weiter(now);const p=betritt(this.T,b,now);if(!p)return fehler(this.T.phase==='warten'?'An diesem Tisch ist kein Platz mehr frei.':'Die Partie läuft schon und alle Plätze sind besetzt.',409);
      this.zaehle('beigetreten');this.sichere(true);this.allen();this.plane();return antwort({code:b.code,secret:p.secret,nachgerueckt:this.T.phase==='laeuft'});
    }
    if(op==='ws'){
      if(this.ctx.getWebSockets().length>=24)return fehler('Zu viele Verbindungen.',409);
      const [kunde,server]=Object.values(new WebSocketPair());this.ctx.acceptWebSocket(server);server.serializeAttachment({id:0});
      setTimeout(()=>{try{if(server.deserializeAttachment()?.id===0)server.close(4003,'Anmeldung fehlt')}catch{}},6500);
      return new Response(null,{status:101,webSocket:kunde});
    }
    return fehler();
  }

  // ---- Zähler: nur Summen, keine Personen
  zaehler(op,now){
    const sql=this.db.sql;sql.exec('CREATE TABLE IF NOT EXISTS zahlen (k TEXT PRIMARY KEY, n INTEGER)');
    if(op==='stats')return antwort({tische:0,beigetreten:0,gestartet:0,beendet:0,...Object.fromEntries(sql.exec("SELECT * FROM zahlen WHERE k NOT LIKE 'min%'").toArray().map(r=>[r.k,r.n]))});
    if(op==='darf'||op==='darfki'){                                                   // höchstens 240 neue Tische und Beitritte je Minute, 20 Reservierungen durch KI-Assistenten
      const ki=op==='darfki',m=Math.floor(now/60000),k=(ki?'minki':'min')+m;sql.exec("DELETE FROM zahlen WHERE k LIKE 'min%' AND k NOT LIKE ?",'%'+m);
      if(sql.exec('INSERT INTO zahlen VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',k).one().n>(ki?JE_MINUTE:240))return fehler('Gerade ist viel los. Bitte gleich noch einmal versuchen.',429);
      if(ki)sql.exec("INSERT INTO zahlen VALUES('ki',1) ON CONFLICT(k) DO UPDATE SET n=n+1");
      return antwort({});
    }
    sql.exec('INSERT INTO zahlen VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1',op);return antwort({});
  }
  zaehle(k){this.ctx.waitUntil(hole(this.env,this.T.vor+'-stats').fetch('https://hitz/'+k).then(r=>r.text()).catch(()=>{}))}

  // ---- Vermittler: kennt je Tischgröße den wartenden Tisch und den zuletzt gestarteten mit Computern. Nur im Arbeitsspeicher, geht nichts verloren.
  vermittler(op,b,now){
    const V=this.V||={wartet:{},laeuft:{}};
    if(op==='offen'){
      const l={};for(const n of Object.keys(TISCHE)){const w=V.wartet[n],r=V.laeuft[n];l[n]={wartet:w&&now<w.bis+3000?w.menschen:0,laeuft:r&&now<r.bis&&r.frei?r.menschen:0}}
      return antwort(l);
    }
    if(op==='stand'){
      for(const art of ['wartet','laeuft'])if(V[art][b.n]?.code===b.code)delete V[art][b.n];
      if(b.art==='wartet'&&b.frei)V.wartet[b.n]=b;else if(b.art==='laeuft'&&b.frei&&b.menschen&&now<b.bis)V.laeuft[b.n]=b;return antwort({});
    }
    return this.reihe=this.reihe.catch(()=>{}).then(async()=>{                         // einer nach dem anderen, sonst sitzt jeder allein am eigenen Tisch
      for(const art of ['wartet','laeuft']){
        const t=V[art][b.n];if(!t||Date.now()>(art==='laeuft'?t.bis:t.bis+3000))continue;
        const r=await post(hole(this.env,b.vor+'-'+t.code),'rein',{...b,code:t.code});if(r.ok)return r;await r.text();if(V[art][b.n]===t)delete V[art][b.n];
      }
      for(let i=0;i<5;i++){
        const code=neuerCode(),r=await post(hole(this.env,b.vor+'-'+code),'neu',{...b,code,art:'offen'});
        if(r.ok){V.wartet[b.n]={n:b.n,code,art:'wartet',menschen:1,frei:b.n-1,bis:Date.now()+ZEIT.suche};return r}
      }
      return fehler('Bitte gleich noch einmal versuchen.',503);
    });
  }
  meldeStand(){                                                                        // Tisch sagt dem Vermittler, was bei ihm los ist
    const T=this.T;if(T.art!=='offen')return;const m=menschen(T).filter(s=>s.da||T.phase==='warten').length,laeuft=T.phase==='laeuft';if(laeuft&&!this.gestartet)this.gestartet=T.ablauf-ZEIT.spiel;
    const b={n:T.n,code:T.code,art:T.phase==='warten'?'wartet':laeuft?'laeuft':'weg',menschen:m,frei:laeuft?T.sitze.filter(s=>s.npc).length:T.n-T.sitze.length,bis:laeuft?this.gestartet+NACHRUECKEN:T.start},k=[b.art,b.menschen,b.frei,b.bis].join();
    if(k===this.stand)return;this.stand=k;this.ctx.waitUntil(post(hole(this.env,T.vor+'-vermittler'),'stand',b).then(r=>r.text()).catch(()=>{}));
  }

  // ---- Tisch
  sichere(sofort){                                                                     // Während der Partie reicht ein Stand alle paar Sekunden
    const T=this.T,now=Date.now();if(T.phase==='zu'){clearTimeout(this.uhr);this.db.delete('tisch');this.frei.ohneRaum(now);return}
    if(!sofort&&T.phase===this.phase&&now-this.gesichert<8000)return;this.phase=T.phase;this.gesichert=now;this.db.put('tisch',{...T,ev:[]});
  }
  plane(){clearTimeout(this.uhr);const t=naechster(this.T);if(t)this.uhr=setTimeout(()=>{if(!this.weiter(Date.now()))this.plane()},Math.max(5,t-Date.now()+2))}
  weiter(now){if(!this.T||!schritt(this.T,now,k=>this.zaehle(k)))return false;this.neues();return true}
  neues(sofort){this.sichere(sofort);this.allen();if(this.T.phase!=='zu')this.plane()}
  schicke(ws,o){try{ws.send(JSON.stringify(o))}catch{}}
  platz(ws){const id=ws.deserializeAttachment()?.id;return id>0?this.T.sitze.findIndex(s=>s.id===id&&!s.npc):-1}
  allen(){
    const now=Date.now(),T=this.T,ev=T.ev.splice(0);this.meldeStand();
    for(const ws of this.ctx.getWebSockets()){
      const i=this.platz(ws);if(i>=0)this.schicke(ws,{raum:sicht(T,i,now),ev});
      if(T.phase==='zu')try{ws.close(4004,'Beendet')}catch{}
    }
  }
  async alarm(){                                                                       // räumt verlassene Tische weg
    const now=Date.now();if(!this.T||this.T.phase==='zu')return this.frei.ohneRaum(now);if(this.verbunden())this.neues();this.weiter(now);if(this.T.phase!=='zu')await this.db.setAlarm(now+45000);
  }
  verbunden(){                                                                         // Wer hat gerade eine offene Leitung?
    const now=Date.now(),da=new Set(this.ctx.getWebSockets().filter(ws=>ws.readyState===1).map(ws=>ws.deserializeAttachment()?.id));let neu=false;
    this.T.sitze.forEach((s,i)=>{if(!s.npc&&anwesend(this.T,i,da.has(s.id)&&now-s.gesehen<16000,now))neu=true});return neu;
  }
  webSocketMessage(ws,roh){
    const now=Date.now(),a=ws.deserializeAttachment()||{id:0},T=this.T;
    if(!T||T.phase==='zu'||typeof roh!=='string'||roh.length>300)return ws.close(4004,'Beendet');
    let m;try{m=JSON.parse(roh)}catch{return ws.close(4003,'Format')}
    if(!m||typeof m!=='object')return;
    if(a.id<=0){
      const s=typeof m.secret==='string'&&m.secret?T.sitze.find(p=>p.secret===m.secret&&!p.npc):null;if(m.type!=='hallo'||!s)return ws.close(4003,'Zugang');
      for(const alt of this.ctx.getWebSockets())if(alt!==ws&&alt.deserializeAttachment()?.id===s.id){alt.serializeAttachment({id:-1});try{alt.close(4001,'Anderer Tab')}catch{}}
      a.id=s.id;ws.serializeAttachment(a);
    }
    if(this.sek!==Math.floor(now/1000)){this.sek=Math.floor(now/1000);this.menge={}}
    if((this.menge[a.id]=(this.menge[a.id]||0)+1)>20)return ws.close(4008,'Zu schnell');
    const i=this.platz(ws);if(i<0)return ws.close(4003,'Zugang');T.sitze[i].gesehen=now;
    if(m.type==='ping'||m.type==='hallo'){
      const neu=this.verbunden();if(m.type==='hallo')this.schicke(ws,{raum:sicht(T,i,now),ev:[],frisch:true});if(neu)this.neues(true);
      return this.schicke(ws,{pong:Number(m.t)||0,now:Date.now()});
    }
    this.weiter(now);if(this.T.phase==='zu')return;const j=this.platz(ws);
    if(j>=0&&nachricht(T,j,m,now,k=>this.zaehle(k)))this.neues(['weg','start','bereit'].includes(m.type));
    if(m.type==='weg'){ws.serializeAttachment({id:-1});try{ws.close(1000,'Tschüss')}catch{}}
  }
  abgemeldet(){if(this.T&&this.T.phase!=='zu'&&this.verbunden())this.neues()}
  webSocketClose(ws){try{ws.close(1000,'Ende')}catch{}ws.serializeAttachment({id:-1});this.abgemeldet()}
  webSocketError(ws){try{ws.close(1011,'Verbindung')}catch{}this.abgemeldet()}
}
