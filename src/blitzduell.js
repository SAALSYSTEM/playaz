import {create,enter,advance,action,snapshot} from './blitz-regeln.js';
import {Reserviert,freierCode,JE_MINUTE} from './reserviert.js';
const codeOK=c=>typeof c==='string'&&/^[1-9]\d{5}$/.test(c);
const secretOK=s=>typeof s==='string'&&/^[0-9a-f]{32}$/.test(s);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
const error=(msg='Ungültige Eingabe.',status=400)=>reply({error:msg},status);
const gone=()=>error('Der Raum ist abgelaufen oder der Code stimmt nicht.',404);
const randomCode=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
const get=(env,id)=>env.BLITZ.get(env.BLITZ.idFromName(id),{locationHint:'weur'});
export async function blitz(req,env,u,meta){
  const prefix=u.hostname==='playsaal.com'?'main':'test-'+u.hostname;
  if(u.pathname==='/spiele/blitzduell'){
    if(!u.searchParams.has('raum'))return env.ASSETS.fetch(req);
    const page=await env.ASSETS.fetch(new Request(new URL('/spiele/blitzduell',u.origin),req));
    if(!page.ok)return page;
    const h=new Headers(page.headers);
    for(const k of ['content-length','content-encoding','etag'])h.delete(k);
    h.set('X-Robots-Tag','noindex, nofollow');h.set('Cache-Control','private, no-store');h.set('Referrer-Policy','no-referrer');
    let html=await page.text();
    const c=u.searchParams.get('raum');
    if(codeOK(c)){
      html=meta(html,'og:title','Ich fordere dich zum Blitzduell heraus!');
      html=meta(html,'og:url','https://playsaal.com/spiele/blitzduell?raum='+c);
    }
    return new Response(req.method==='HEAD'?null:html,{headers:h});
  }
  const op=u.pathname.slice('/api/blitzduell/'.length);
  if(op==='stats'&&req.method==='GET')return get(env,prefix+'-stats').fetch('https://blitz/stats');
  if(req.headers.get('Origin')!==u.origin)return error('Falscher Ursprung.',403);
  if(op==='ws'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
    const c=u.searchParams.get('code');
    if(!codeOK(c))return gone();
    return get(env,prefix+'-'+c).fetch(new Request('https://blitz/ws',req));
  }
  if(!['create','join','sync'].includes(op)||req.method!=='POST'||!req.body||
      !req.headers.get('Content-Type')?.startsWith('application/json'))return error();
  const reader=req.body.getReader(),decoder=new TextDecoder();
  let body='',n=0;
  while(true){
    const part=await reader.read();if(part.done)break;
    n+=part.value.length;if(n>1024){reader.cancel();return error()}
    body+=decoder.decode(part.value,{stream:true});
  }
  let b;
  try{b=JSON.parse(body+decoder.decode())}catch{return error()}
  if(!b||typeof b!=='object')return error();
  if(op!=='create'&&!codeOK(b.code))return gone();
  if(op!=='sync'){
    if(typeof b.name!=='string'||!/^[\p{L}\p{N} _-]{1,14}$/u.test(b.name)||!b.name.trim())return error('Bitte 1 bis 14 Buchstaben oder Zahlen nutzen.');
    b.name=b.name.trim();
    const permission=await get(env,prefix+'-stats').fetch('https://blitz/allow');
    if(!permission.ok)return permission;
  }
  for(let tries=0;tries<5;tries++){
    const c=op==='create'?randomCode():b.code;
    const res=await get(env,prefix+'-'+c).fetch('https://blitz/'+op,{method:'POST',body:JSON.stringify({...b,code:c,prefix})});
    if(op!=='create'||res.status!==409)return res;
  }
  return error('Bitte gleich erneut versuchen.',503);
}

// Für KI-Assistenten (src/ki.js): leeren Raum reservieren, beide Spieler kommen über denselben Link
export async function reserviereBlitzduell(env,u){
  const prefix=u.hostname==='playsaal.com'?'main':'test-'+u.hostname,allowed=await get(env,prefix+'-stats').fetch('https://blitz/allowki');
  if(!allowed.ok)return null;
  return freierCode(code=>get(env,prefix+'-'+code).fetch('https://blitz/reserve',{method:'POST',body:JSON.stringify({prefix})}));
}

export class BlitzRaum{
  constructor(ctx,env){
    this.ctx=ctx;this.env=env;this.db=ctx.storage;this.frei=new Reserviert(ctx.storage);
    this.ctx.blockConcurrencyWhile(async()=>{
      await this.frei.lade();this.s=await this.db.get('room');
      if(this.s)this.plan();
    });
  }
  async fetch(req){
    const op=new URL(req.url).pathname.slice(1),now=Date.now();
    if(['stats','allow','allowki','rooms','joined','completed','started','rematches','draws'].includes(op)){
      const sql=this.db.sql;
      sql.exec('CREATE TABLE IF NOT EXISTS metrics (k TEXT PRIMARY KEY, n INTEGER)');
      if(op==='stats'){
        const data=Object.fromEntries(sql.exec("SELECT * FROM metrics WHERE k NOT LIKE 'limit%'").toArray().map(r=>[r.k,r.n]));
        return reply({rooms:0,joined:0,started:0,completed:0,draws:0,rematches:0,...data});
      }
      if(op==='allow'||op==='allowki'){
        const ki=op==='allowki',minute=Math.floor(now/60000),k=(ki?'limitki':'limit')+minute;
        sql.exec("DELETE FROM metrics WHERE k LIKE 'limit%' AND k NOT LIKE ?",'%'+minute);
        const row=sql.exec('INSERT INTO metrics VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',k).one();
        if(ki&&row.n<=JE_MINUTE)sql.exec("INSERT INTO metrics VALUES('ki',1) ON CONFLICT(k) DO UPDATE SET n=n+1");
        return row.n>(ki?JE_MINUTE:240)?error('Viele Duelle gleichzeitig. Bitte gleich erneut versuchen.',429):reply({});
      }
      sql.exec('INSERT INTO metrics VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1',op);
      return reply({});
    }
    const b=op==='ws'?{}:await req.json();
    const time=Date.now();
    const open=!!this.s&&this.s.phase!=='closed'&&time<this.s.expires;
    if(op==='reserve'){
      if(open||this.frei.gilt(time))return error('Belegt',409);
      return reply({bis:await this.frei.setze(b,time)});
    }
    if(op==='join'&&this.frei.gilt(time)&&(!open||this.tick(time)&&this.s.phase==='closed')){   // reservierter Link: Der Erste macht den Raum auf
      this.s=create(b.code,time);this.s.prefix=this.frei.r.prefix;
      const secret=enter(this.s,b.name,time);
      this.metric('rooms');this.save();await this.db.setAlarm(time+48000);
      return reply({code:b.code,secret});
    }
    if(op==='create'){
      if(this.frei.gilt(time)||this.s&&this.s.expires>time)return error('Belegt',409);
      this.s=create(b.code,time);this.s.prefix=b.prefix;
      const secret=enter(this.s,b.name,time);
      this.metric('rooms');this.db.setAlarm(time+48000);this.save();
      return reply({code:b.code,secret});
    }
    if(!this.s||this.s.phase==='closed'||time>=this.s.expires)return gone();
    if(this.tick(time)&&this.s.phase==='closed')return gone();
    if(op==='join'){
      const secret=enter(this.s,b.name,time);
      if(!secret)return error('Beide Plätze sind bereits belegt.',409);
      this.metric('joined');this.save();this.push();
      return reply({code:b.code,secret});
    }
    if(op==='ws'){
      if(this.ctx.getWebSockets().length>=6)return error('Raum belegt.',409);
      const pair=new WebSocketPair(),client=pair[0],server=pair[1];
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({i:-1});
      setTimeout(()=>{if(server.deserializeAttachment()?.i===-1)server.close(4003,'Anmeldung fehlt')},6500);
      return new Response(null,{status:101,webSocket:client});
    }
    const i=this.index(b.secret);if(i<0)return gone();
    const p=this.s.players[i];
    if(p.pull&&time-p.pull<100&&b.msg?.type==='ping')return error('Bitte kurz warten.',429);
    p.pull=time;
    this.input(i,b.msg,time);
    return reply(snapshot(this.s,i,Date.now()));
  }
  index(secret){
    return this.s&&secretOK(secret)?this.s.players.findIndex(p=>p.secret===secret):-1;
  }
  metric(k){
    this.ctx.waitUntil(get(this.env,this.s.prefix+'-stats').fetch('https://blitz/'+k).then(r=>r.text()).catch(()=>{}));
  }
  save(){
    if(this.s.phase==='closed'){
      clearTimeout(this.timer);
      this.db.delete('room');this.frei.ohneRaum(Date.now());
    }else this.db.put('room',this.s);
  }
  plan(){
    clearTimeout(this.timer);
    const s=this.s;
    if(!s||!['play','score'].includes(s.phase))return;
    const next=s.phase==='score'?s.until:s.round===0&&!s.green?s.go:s.until+160;
    this.timer=setTimeout(()=>{if(!this.tick(Date.now()))this.plan()},Math.max(1,next-Date.now()+1));
  }
  tick(now){
    if(!this.s||!advance(this.s,now,k=>this.metric(k)))return false;
    this.save();this.push();this.plan();return true;
  }
  async alarm(){
    const now=Date.now();
    if(!this.s||this.s.phase==='closed')return this.frei.ohneRaum(now);
    this.tick(now);
    if(this.s.phase!=='closed'){
      const next=Math.min(this.s.expires,...this.s.players.map(p=>p.seen+46000));
      await this.db.setAlarm(Math.max(now+1000,next));
    }
  }
  frame(ws,i,echo){
    try{ws.send(JSON.stringify({...snapshot(this.s,i,Date.now()),echo}))}catch{}
  }
  push(){
    for(const ws of this.ctx.getWebSockets()){
      const a=ws.deserializeAttachment();
      if(a?.i>=0)this.frame(ws,a.i);
      if(this.s.phase==='closed')try{ws.close(1000,'Beendet')}catch{}
    }
  }
  input(i,msg,now){
    const s=this.s,p=s.players[i];
    if(!msg||typeof msg!=='object'||s.phase==='closed')return;
    const wasOffline=now-p.seen>=10000;
    p.seen=now;
    if(action(s,i,msg,now,k=>this.metric(k))){
      if(!this.tick(now)){this.save();this.push();this.plan()}
    }else if(msg.type==='ping'||msg.type==='hello'){
      if(!p.saved||now-p.saved>5500){p.saved=now;this.save()}
      if(wasOffline||msg.type==='hello')this.push();
    }
  }
  webSocketMessage(ws,raw){
    const now=Date.now(),a=ws.deserializeAttachment();
    if(!this.s||this.s.phase==='closed'||typeof raw!=='string'||raw.length>600)return ws.close(4004,'Beendet');
    let m;try{m=JSON.parse(raw)}catch{return ws.close(4003,'Format')}
    if(!m||typeof m!=='object')return;
    if(a.i<0){
      const i=this.index(m.secret);
      if(m.type!=='hello'||i<0)return ws.close(4003,'Zugang');
      for(const old of this.ctx.getWebSockets())if(old!==ws&&old.deserializeAttachment()?.i===i){
        old.serializeAttachment({i:-2});old.close(4001,'Anderer Tab');
      }
      a.i=i;
    }
    if(a.window!==Math.floor(now/1000)){a.window=Math.floor(now/1000);a.count=0}
    if(++a.count>38)return ws.close(4008,'Zu schnell');
    if(this.tick(now)&&this.s.phase==='closed')return;
    if(m.type==='ack'&&a.probe&&m.nonce===a.probe){
      const rtt=now-a.sent,p=this.s.players[a.i];
      if(rtt>0&&rtt<600)p.rtt=p.rtt?Math.min(p.rtt+10,rtt):rtt;
      delete a.probe;ws.serializeAttachment(a);return;
    }
    if(m.type==='ping'||m.type==='hello'){
      a.probe=crypto.randomUUID();a.sent=now;
      ws.send(JSON.stringify({probe:a.probe}));
    }
    ws.serializeAttachment(a);
    this.input(a.i,m,now);
    if(m.type==='ping'||m.type==='hello')this.frame(ws,a.i,Number(m.echo));
  }
  webSocketClose(ws,code,reason){
    try{ws.close(1000,'Ende')}catch{}
  }
  webSocketError(ws){try{ws.close(1011,'Verbindung')}catch{}}
}
