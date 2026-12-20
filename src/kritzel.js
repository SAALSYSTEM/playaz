// Separate Datenbank pro Umgebung. Keine externen Zeichen- oder Analyse-Dienste.
import {prompts,modes} from '../public/assets/blindgekritzelt/motive.mjs';
const DAY=86400000, base='/spiele/blindgekritzelt', api='/api/kritzel/';
const uuid=()=>crypto.randomUUID().replaceAll('-','');
const token=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const int=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const reply=(body,status=200)=>Response.json(body,{status,headers:{
  'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'
}});
const fail=(msg='Ungültige Eingabe.',status=400)=>reply({error:msg},status);
const gone=()=>fail('Galerie unbekannt oder abgelaufen.',404);
export function validDrawing(p){
  return Array.isArray(p)&&p.length>=2&&p.length<=850&&p[0]?.[3]===1&&p.every((v,i)=>
    Array.isArray(v)&&v.length===4&&int(v[0],1001)&&int(v[1],1001)&&
    int(v[2],15001)&&(!i||v[2]>=p[i-1][2])&&int(v[3],2));
}
export async function kritzel(req,env,u,meta){
  const pool=env.KRITZEL;
  const store=()=>pool.get(pool.idFromName(u.hostname==='playsaal.com'?'v1':'dev-'+u.hostname),{locationHint:'weur'});
  const g=u.searchParams.get('g');
  if(u.pathname===base){
    if(g===null)return env.ASSETS.fetch(req);
    const page=await env.ASSETS.fetch(new Request(new URL(base,u.origin),req));
    if(!page.ok)return page;
    const h=new Headers(page.headers);
    for(const k of ['content-length','content-encoding','etag'])h.delete(k);
    h.set('X-Robots-Tag','noindex, nofollow');h.set('Cache-Control','private, no-store');
    h.set('Referrer-Policy','no-referrer');
    let html=(await page.text()).replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
    if(token(g)){
      const info=await store().fetch('https://internal/info?g='+g).then(r=>r.json()).catch(()=>null);
      if(info?.name){
        for(const k of ['og:title','twitter:title'])html=meta(html,k,info.name+' fordert dich zum Zeichnen heraus!');
        for(const k of ['og:description','twitter:description'])html=meta(html,k,prompts[info.motif]+' in 15 Sekunden. Schaffst du das besser?');
        html=meta(html,'og:url','https://playsaal.com'+base+'?g='+g);
      }
    }
    return new Response(req.method==='HEAD'?null:html,{headers:h});
  }
  const op=u.pathname.slice(api.length);
  if(req.method==='GET'&&(op==='stats'||op==='info')){
    if(op==='info'&&!token(g))return gone();
    return store().fetch('https://internal/'+op+(op==='info'?'?g='+g:''));
  }
  if(req.method!=='POST'||req.headers.get('Origin')!==u.origin||
     !req.headers.get('Content-Type')?.startsWith('application/json')||!req.body||
     !['event','create','join','gallery','vote','report','remove'].includes(op))return fail();
  if(op==='event'&&/bot\b|spider|crawler|facebookexternalhit|whatsapp|preview|telegrambot|headless/i.test(req.headers.get('User-Agent')||''))return reply({ignored:true});
  const limit=['create','join'].includes(op)?22000:800;
  const reader=req.body.getReader(),decoder=new TextDecoder();
  let body='',n=0;
  while(true){
    const part=await reader.read();
    if(part.done)break;
    n+=part.value.length;
    if(n>limit){reader.cancel();return fail()}
    body+=decoder.decode(part.value,{stream:true});
  }
  return store().fetch('https://internal/'+op,{method:'POST',body:body+decoder.decode()});
}

export class KritzelSpiel{
  constructor(ctx){
    this.storage=ctx.storage;
    this.sql=(q,...v)=>ctx.storage.sql.exec(q,...v).toArray();
    this.one=(...a)=>this.sql(...a)[0];
    this.sql(`CREATE TABLE IF NOT EXISTS meta(launch INTEGER PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS counts(k TEXT PRIMARY KEY,n INTEGER);
      CREATE TABLE IF NOT EXISTS visits(id TEXT PRIMARY KEY,stamp INTEGER,played INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS rooms(g TEXT PRIMARY KEY, motif INTEGER, mode INTEGER, created INTEGER, host TEXT);
      CREATE TABLE IF NOT EXISTS drawings(id TEXT PRIMARY KEY,g TEXT,secret TEXT,alias TEXT,ink TEXT,hidden INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS votes(g TEXT,voter TEXT,category INTEGER,target TEXT,PRIMARY KEY(g,voter,category));
      CREATE INDEX IF NOT EXISTS expiration ON rooms(created);
      CREATE INDEX IF NOT EXISTS guests ON drawings(g);
      CREATE INDEX IF NOT EXISTS old_visits ON visits(stamp);`);
    if(!this.one('SELECT * FROM meta'))this.sql('INSERT INTO meta VALUES(?)',Date.now());
    this.launch=this.one('SELECT * FROM meta').launch;
    this.end=this.launch+60*DAY;
  }
  count(k,now){
    if(now<this.end)this.sql('INSERT INTO counts VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1',k);
  }
  clear(g){
    this.sql('DELETE FROM votes WHERE g=?',g);
    this.sql('DELETE FROM drawings WHERE g=?',g);
    this.sql('DELETE FROM rooms WHERE g=?',g);
  }
  clean(now){
    this.sql('DELETE FROM visits WHERE stamp<=?',now-3600000);
    for(const {g} of this.sql('SELECT g FROM rooms WHERE created<=?',now-7*DAY))this.clear(g);
  }
  async alarm(){
    this.clean(Date.now());
    if(this.one('SELECT 1 FROM rooms LIMIT 1')||this.one('SELECT 1 FROM visits LIMIT 1'))
      await this.storage.setAlarm(Date.now()+3600000);
  }
  async fetch(req){
    const u=new URL(req.url),op=u.pathname.slice(1);
    const b=req.method==='POST'?await req.json().catch(()=>null):{g:u.searchParams.get('g')};
    if(!b||typeof b!=='object')return fail();
    if(['create','event'].includes(op)&&await this.storage.getAlarm()===null)await this.storage.setAlarm(Date.now()+3600000);
    return this.storage.transactionSync(()=>this.handle(op,b,Date.now()));
  }
  handle(op,b,now){
    if(op==='stats'){
      const counts=Object.fromEntries(this.sql('SELECT * FROM counts').map(({k,n})=>[k,n]));
      return reply({launch:this.launch,end:this.end,goal:5000,views:0,playingViews:0,starts:0,done:0,rooms:0,joins:0,shares:0,...counts});
    }
    if(op==='event'){
      if(now>=this.end)return reply({counted:false});
      if(!token(b.page)||!['views','starts','done','shares','replays'].includes(b.action))return fail();
      if(b.action==='views'){
        if(this.one('SELECT id FROM visits WHERE id=?',b.page))return reply({counted:false});
        if(this.one('SELECT COUNT(*) n FROM visits WHERE stamp>?',now-60000).n>=500)return fail('Bitte kurz warten.',429);
        this.sql('INSERT INTO visits(id,stamp) VALUES(?,?)',b.page,now);
        if(['invite','internal','direct','search','other'].includes(b.source))this.count('from_'+b.source,now);
      }
      if(b.action==='starts'&&int(b.mode,modes.length)){
        this.count('mode_'+b.mode,now);
        if(b.active===true && this.one('UPDATE visits SET played=1 WHERE id=? AND played=0 RETURNING id',b.page))
          this.count('playingViews',now);
      }
      this.count(b.action,now);
      return reply({counted:true});
    }
    const room=token(b.g)&&this.one('SELECT * FROM rooms WHERE g=? AND created>?',b.g,now-7*DAY);
    if(!room&&op!=='create')return gone();
    if(op==='info'){
      const host=this.one('SELECT alias FROM drawings WHERE id=?',room.host);
      return reply({name:host.alias,mode:room.mode,motif:room.motif,expires:room.created+7*DAY});
    }
    if(op==='create'||op==='join'){
      if(typeof b.name!=='string'||!/^[\p{L}\p{N} _-]{1,16}$/u.test(b.name)||!b.name.trim()||!validDrawing(b.ink))return fail();
      const id=uuid(),secret=uuid(),g=op==='create'?uuid():b.g;
      if(op==='create'){
        if(!int(b.mode,modes.length)||!int(b.motif,prompts.length))return fail();
        if(this.one('SELECT COUNT(*) n FROM rooms WHERE created>?',now-60000).n>=100)return fail('Bitte gleich erneut versuchen.',429);
        this.sql('INSERT INTO rooms VALUES(?,?,?,?,?)',g,b.motif,b.mode,now,id);
        this.count('rooms',now);
      }else{
        if(this.one('SELECT COUNT(*) n FROM drawings WHERE g=?',g).n>=30)return fail('Galerie voll. Erstelle eine eigene Runde.',409);
        this.count('joins',now);
      }
      this.sql('INSERT INTO drawings(id,g,secret,alias,ink) VALUES(?,?,?,?,?)',id,g,secret,b.name.trim(),JSON.stringify(b.ink));
      return reply({g,id,secret,expires:(room?.created??now)+7*DAY});
    }
    const me=token(b.secret)&&this.one('SELECT id,hidden FROM drawings WHERE g=? AND secret=?',b.g,b.secret);
    if(!me)return fail('Bitte zuerst mitzeichnen.',403);
    const host=room.host===me.id;
    if(op==='gallery'){
      const rows=this.sql('SELECT id,alias,ink,hidden FROM drawings WHERE g=? ORDER BY rowid',b.g);
      const votes=this.sql('SELECT category,target,COUNT(*) n FROM votes WHERE g=? GROUP BY category,target',b.g);
      return reply({host,mode:room.mode,motif:room.motif,expires:room.created+7*DAY,
        mine:this.sql('SELECT category,target FROM votes WHERE g=? AND voter=?',b.g,me.id),
        rows:rows.map(r=>({id:r.id,name:r.alias,ink:r.hidden?null:JSON.parse(r.ink),
          votes:[0,1,2].map(c=>votes.find(v=>v.category===c&&v.target===r.id)?.n||0)}))});
    }
    const target=token(b.target)&&this.one('SELECT id,hidden FROM drawings WHERE g=? AND id=?',b.g,b.target);
    if(!target)return gone();
    if(op==='remove'){
      if(!host&&target.id!==me.id)return fail('Keine Berechtigung.',403);
      if(target.id===room.host)this.clear(b.g);
      else{
        this.sql('DELETE FROM votes WHERE g=? AND (voter=? OR target=?)',b.g,target.id,target.id);
        this.sql('DELETE FROM drawings WHERE id=?',target.id);
      }
      return reply({deleted:true});
    }
    if(target.id===me.id||target.hidden)return fail();
    if(op==='report'){
      this.sql("UPDATE drawings SET hidden=1,ink='[]',alias='Ausgeblendet' WHERE id=?",target.id);
      this.sql('DELETE FROM votes WHERE g=? AND target=?',b.g,target.id);
      this.count('reports',now);
      return reply({hidden:true});
    }
    if(op==='vote'&&int(b.category,3)&&!me.hidden){
      this.sql('INSERT OR REPLACE INTO votes VALUES(?,?,?,?)',b.g,me.id,b.category,target.id);
      return reply({voted:true});
    }
    return fail();
  }
}
