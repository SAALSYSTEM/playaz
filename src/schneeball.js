// Schneeballschlacht: Räume für das Duell Handy gegen Handy. Ein Durable Object je Raum, Verbindung nur über WebSocket.
import {neuerRaum,betritt,schritt,naechster,nachricht,sicht} from './schnee-regeln.js';
import {Reserviert,freierCode,JE_MINUTE} from './reserviert.js';
const codeOK=c=>typeof c==='string'&&/^[1-9]\d{5}$/.test(c);
const antwort=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
const fehler=(msg='Ungültige Eingabe.',status=400)=>antwort({error:msg},status);
const vorbei=()=>fehler('Das Duell ist abgelaufen oder der Code stimmt nicht.',404);
const hole=(env,id)=>env.SCHNEE.get(env.SCHNEE.idFromName(id),{locationHint:'weur'});
export async function schneeball(req,env,u,meta){
  const vor=u.hostname==='playsaal.com'?'main':'test-'+u.hostname;                 // Vorschau-Adressen und playsaal.com teilen sich keine Räume
  if(u.pathname==='/spiele/schneeballschlacht'){
    if(!u.searchParams.has('raum'))return env.ASSETS.fetch(req);
    const seite=await env.ASSETS.fetch(new Request(new URL('/spiele/schneeballschlacht',u.origin),req));
    if(!seite.ok)return seite;
    const h=new Headers(seite.headers);
    for(const k of ['content-length','content-encoding','etag'])h.delete(k);
    h.set('X-Robots-Tag','noindex, nofollow');h.set('Cache-Control','private, no-store');h.set('Referrer-Policy','no-referrer');
    let html=await seite.text();const c=u.searchParams.get('raum');
    if(codeOK(c)){
      for(const k of ['og:title','twitter:title'])html=meta(html,k,'Ich fordere dich zur Schneeballschlacht heraus!');
      for(const k of ['og:description','twitter:description'])html=meta(html,k,'Link antippen, Figur wählen, werfen. Handy gegen Handy, ohne Anmeldung.');
      html=meta(html,'og:url','https://playsaal.com/spiele/schneeballschlacht?raum='+c);
    }
    return new Response(req.method==='HEAD'?null:html,{headers:h});
  }
  const op=u.pathname.slice('/api/schneeball/'.length);
  if(op==='stats'&&req.method==='GET')return hole(env,vor+'-stats').fetch('https://schnee/stats');
  if(req.headers.get('Origin')!==u.origin)return fehler('Falscher Ursprung.',403);
  if(op==='ws'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
    const c=u.searchParams.get('code');
    return codeOK(c)?hole(env,vor+'-'+c).fetch(new Request('https://schnee/ws',req)):vorbei();
  }
  if(!['neu','rein'].includes(op)||req.method!=='POST'||Number(req.headers.get('Content-Length')||0)>400||!req.headers.get('Content-Type')?.startsWith('application/json'))return fehler();
  let b;try{b=JSON.parse((await req.text()).slice(0,400))}catch{return fehler()}
  if(!b||typeof b!=='object')return fehler();
  if(op==='rein'&&!codeOK(b.code))return vorbei();
  const darf=await hole(env,vor+'-stats').fetch('https://schnee/darf');
  if(!darf.ok)return darf;
  for(let n=0;n<5;n++){
    const code=op==='neu'?String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000):b.code;
    const res=await hole(env,vor+'-'+code).fetch('https://schnee/'+op,{method:'POST',body:JSON.stringify({code,figur:b.figur,vor})});
    if(op==='rein'||res.status!==409)return res;
  }
  return fehler('Bitte gleich noch einmal versuchen.',503);
}

// Für KI-Assistenten (src/ki.js): leeren Raum reservieren, beide Spieler kommen über denselben Link
export async function reserviereSchneeball(env,u){
  const vor=u.hostname==='playsaal.com'?'main':'test-'+u.hostname,darf=await hole(env,vor+'-stats').fetch('https://schnee/darfki');
  if(!darf.ok)return null;
  return freierCode(code=>hole(env,vor+'-'+code).fetch('https://schnee/reserviere',{method:'POST',body:JSON.stringify({vor})}));
}

export class SchneeRaum{
  constructor(ctx,env){
    this.ctx=ctx;this.env=env;this.db=ctx.storage;this.frei=new Reserviert(ctx.storage);
    ctx.blockConcurrencyWhile(async()=>{await this.frei.lade();this.s=await this.db.get('raum');if(this.s)this.plane()});
  }
  async fetch(req){
    const op=new URL(req.url).pathname.slice(1),now=Date.now();
    if(['stats','darf','darfki','raeume','beigetreten','gestartet','beendet'].includes(op))return this.zaehler(op,now);
    const b=req.method==='POST'?await req.json():null;                                    // zuerst lesen: Öffnen zwei gleichzeitig denselben Link, darf danach nichts mehr dazwischenkommen
    const offen=!!this.s&&this.s.phase!=='zu'&&now<this.s.ablauf;
    if(op==='reserviere'){
      if(offen||this.frei.gilt(now))return fehler('Belegt',409);
      return antwort({bis:await this.frei.setze(b,now)});
    }
    if(op==='neu'){
      if(offen||this.frei.gilt(now))return fehler('Belegt',409);
      this.s=neuerRaum(b.code,now);this.s.vor=b.vor;const secret=betritt(this.s,b.figur,now);
      this.zaehle('raeume');this.sichere();await this.db.setAlarm(now+60000);
      return antwort({code:b.code,secret});
    }
    if(!offen&&op==='rein'&&this.frei.gilt(now)){                                     // reservierter Link: Der Erste macht den Raum auf
      this.s=neuerRaum(b.code,now);this.s.vor=this.frei.r.vor;const secret=betritt(this.s,b.figur,now);
      this.zaehle('raeume');this.sichere();await this.db.setAlarm(now+60000);
      return antwort({code:b.code,secret});
    }
    if(!offen)return vorbei();
    if(op==='rein'){
      const secret=betritt(this.s,b.figur,now);
      if(!secret)return fehler('In diesem Duell sind schon zwei.',409);
      this.zaehle('beigetreten');this.sichere();this.allen();
      return antwort({code:b.code,secret});
    }
    if(op==='ws'){
      if(this.ctx.getWebSockets().length>=8)return fehler('Zu viele Verbindungen.',409);
      const [kunde,server]=Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);server.serializeAttachment({i:-1});
      setTimeout(()=>{try{if(server.deserializeAttachment()?.i===-1)server.close(4003,'Anmeldung fehlt')}catch{}},6500);
      return new Response(null,{status:101,webSocket:kunde});
    }
    return fehler();
  }
  zaehler(op,now){
    const sql=this.db.sql;sql.exec('CREATE TABLE IF NOT EXISTS zahlen (k TEXT PRIMARY KEY, n INTEGER)');
    if(op==='stats')return antwort({raeume:0,beigetreten:0,gestartet:0,beendet:0,...Object.fromEntries(sql.exec("SELECT * FROM zahlen WHERE k NOT LIKE 'min%'").toArray().map(r=>[r.k,r.n]))});
    if(op==='darf'||op==='darfki'){                                                   // höchstens 240 neue Räume und Beitritte je Minute, 20 Reservierungen durch KI-Assistenten
      const ki=op==='darfki',m=Math.floor(now/60000),k=(ki?'minki':'min')+m;sql.exec("DELETE FROM zahlen WHERE k LIKE 'min%' AND k NOT LIKE ?",'%'+m);
      if(sql.exec('INSERT INTO zahlen VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',k).one().n>(ki?JE_MINUTE:240))return fehler('Gerade ist viel los. Bitte gleich noch einmal versuchen.',429);
      if(ki)sql.exec("INSERT INTO zahlen VALUES('ki',1) ON CONFLICT(k) DO UPDATE SET n=n+1");
      return antwort({});
    }
    sql.exec('INSERT INTO zahlen VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1',op);return antwort({});
  }
  zaehle(k){this.ctx.waitUntil(hole(this.env,this.s.vor+'-stats').fetch('https://schnee/'+k).then(r=>r.text()).catch(()=>{}))}
  sichere(){if(this.s.phase==='zu'){clearTimeout(this.uhr);this.db.delete('raum');this.frei.ohneRaum(Date.now())}else this.db.put('raum',this.s)}
  plane(){
    clearTimeout(this.uhr);const t=naechster(this.s);
    if(t)this.uhr=setTimeout(()=>{if(!this.weiter(Date.now()))this.plane()},Math.max(5,t-Date.now()+2));
  }
  weiter(now){
    if(!this.s||!schritt(this.s,now,k=>this.zaehle(k)))return false;
    this.sichere();this.allen();if(this.s.phase!=='zu')this.plane();return true;
  }
  schicke(ws,o){try{ws.send(JSON.stringify(o))}catch{}}
  anPlatz(i,o){for(const ws of this.ctx.getWebSockets())if(ws.deserializeAttachment()?.i===i)this.schicke(ws,o)}
  allen(){
    const now=Date.now();
    for(const ws of this.ctx.getWebSockets()){
      const i=ws.deserializeAttachment()?.i;if(i>=0&&this.s.spieler[i])this.schicke(ws,sicht(this.s,i,now));
      if(this.s.phase==='zu')try{ws.close(4004,'Beendet')}catch{}
    }
  }
  async alarm(){                                                                      // räumt verlassene Räume weg
    const now=Date.now();if(!this.s||this.s.phase==='zu')return this.frei.ohneRaum(now);
    this.verbunden();this.weiter(now);if(this.s.phase!=='zu')await this.db.setAlarm(now+30000);
  }
  // Wer hat gerade eine offene Leitung?
  verbunden(){
    const da=new Set(this.ctx.getWebSockets().filter(ws=>ws.readyState===1).map(ws=>ws.deserializeAttachment()?.i));let neu=false;
    this.s.spieler.forEach((p,i)=>{const j=da.has(i)&&Date.now()-p.gesehen<9000;if(p.da!==j){p.da=j;neu=true}});
    return neu;
  }
  webSocketMessage(ws,roh){
    const now=Date.now(),a=ws.deserializeAttachment();
    if(!this.s||this.s.phase==='zu'||typeof roh!=='string'||roh.length>500)return ws.close(4004,'Beendet');
    let m;try{m=JSON.parse(roh)}catch{return ws.close(4003,'Format')}
    if(!m||typeof m!=='object')return;
    if(a.i<0){
      const i=typeof m.secret==='string'?this.s.spieler.findIndex(p=>p.secret===m.secret):-1;
      if(m.type!=='hallo'||i<0)return ws.close(4003,'Zugang');
      for(const alt of this.ctx.getWebSockets())if(alt!==ws&&alt.deserializeAttachment()?.i===i){alt.serializeAttachment({i:-2});try{alt.close(4001,'Anderer Tab')}catch{}}
      a.i=i;ws.serializeAttachment(a);
    }
    if(this.sek!==Math.floor(now/1000)){this.sek=Math.floor(now/1000);this.menge=[0,0]}
    if(++this.menge[a.i]>55)return ws.close(4008,'Zu schnell');
    const p=this.s.spieler[a.i];if(!p)return;p.gesehen=now;
    if(m.type==='ping'||m.type==='hallo'){
      const neu=this.verbunden();
      if(neu||m.type==='hallo'){if(!this.weiter(now)){this.sichere();this.allen()}}
      this.schicke(ws,{pong:Number(m.t)||0,now:Date.now()});
      return;
    }
    if(this.weiter(now)&&this.s.phase==='zu')return;
    const r=nachricht(this.s,a.i,m,now,k=>this.zaehle(k));
    if(r.an)this.anPlatz(1-a.i,r.an);
    if(r.alle)for(const i of [0,1])this.anPlatz(i,r.alle);
    if(r.neu){this.sichere();this.allen();if(this.s.phase!=='zu')this.plane()}
  }
  abgemeldet(){if(this.s&&this.s.phase!=='zu'&&this.verbunden()&&!this.weiter(Date.now())){this.sichere();this.allen()}}
  webSocketClose(ws){try{ws.close(1000,'Ende')}catch{}ws.serializeAttachment({i:-2});this.abgemeldet()}
  webSocketError(ws){try{ws.close(1011,'Verbindung')}catch{}this.abgemeldet()}
}
