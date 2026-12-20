// Separate from PlaySaal accounts. Only the challenge owner can read its leaderboard.
const day = 86400000, base = '/spiele/kopfgleich';
const uid = () => crypto.randomUUID().replaceAll('-', '');
const valid = s => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const nickname = s => typeof s === 'string' && /^[\p{L}\p{N} _-]{1,16}$/u.test(s) && s.trim();
const ok = (data,status=200) => Response.json(data,{status,headers:{
  'Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'
}});
const missing=()=>ok({error:'Diese Runde ist abgelaufen oder unbekannt.'},404);
const bad=()=>ok({error:'Bitte prüfe deine Eingabe.'},400);

export async function kopfgleich(request,env,url,meta){
  const name=url.hostname==='playsaal.com'?'launch-v1':'test-'+url.hostname;
  const store=()=>env.KOPF.get(env.KOPF.idFromName(name),{locationHint:'weur'});
  if(url.pathname===base){
    const c=url.searchParams.get('c');
    const page=await env.ASSETS.fetch(new Request(new URL(base,url.origin),request));
    if(!page.ok || !url.searchParams.has('c'))return page;
    const headers=new Headers(page.headers);
    headers.set('X-Robots-Tag','noindex, nofollow');
    headers.set('Cache-Control','private, no-store');
    for(const k of ['etag','content-length','content-encoding'])headers.delete(k);
    let html=(await page.text()).replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
    if(valid(c)){
      const room=await store().fetch('https://internal/info?c='+c).then(r=>r.json()).catch(()=>null);
      if(room?.name){
        for(const k of ['og:title','twitter:title'])html=meta(html,k,room.name+' fordert dich heraus! | KOPFGLEICH');
        for(const k of ['og:description','twitter:description'])html=meta(html,k,'7 Entscheidungen. Wie oft wählst du dasselbe wie '+room.name+'?');
        html=meta(html,'og:url','https://playsaal.com'+base+'?c='+c);
      }
    }
    return new Response(request.method==='HEAD'?null:html,{headers});
  }
  const route=url.pathname.slice('/api/kopfgleich/'.length);
  if(['stats','info'].includes(route)&&request.method==='GET'){
    return store().fetch('https://internal/'+route+'?c='+encodeURIComponent(url.searchParams.get('c')||''));
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||
    !request.headers.get('Content-Type')?.startsWith('application/json')||
    !['start','finish','invite','board','join','count','delete','shared'].includes(route))return bad();
  const length=Number(request.headers.get('Content-Length'));
  if(length>1500||!request.body)return bad();
  const reader=request.body.getReader(),decoder=new TextDecoder();
  let body='',bytes=0;
  while(true){
    const part=await reader.read();
    if(part.done)break;
    bytes+=part.value.byteLength;
    if(bytes>1500){reader.cancel();return bad()}
    body+=decoder.decode(part.value,{stream:true});
  }
  return store().fetch('https://internal/'+route,{method:'POST',body:body+decoder.decode()});
}

export class KopfSpiel {
  constructor(ctx){
    this.storage=ctx.storage;
    this.sql=(s,...args)=>ctx.storage.sql.exec(s,...args).toArray();
    this.one=(...args)=>this.sql(...args)[0];
    this.sql(`CREATE TABLE IF NOT EXISTS stats (id INTEGER PRIMARY KEY, launch INTEGER, starts INTEGER DEFAULT 0,
      done INTEGER DEFAULT 0, links INTEGER DEFAULT 0, shares INTEGER DEFAULT 0, closed INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS sources (source TEXT PRIMARY KEY, n INTEGER);
      CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, owner TEXT, name TEXT, ids TEXT, answers TEXT, expires INTEGER);
      CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, start INTEGER, room TEXT, ids TEXT, source TEXT,
        score INTEGER, counted INTEGER DEFAULT 0, shared INTEGER DEFAULT 0, invite TEXT);
      CREATE TABLE IF NOT EXISTS ranks (id TEXT PRIMARY KEY, room TEXT, name TEXT, score INTEGER);
      CREATE INDEX IF NOT EXISTS ranking ON ranks(room,score);
      CREATE INDEX IF NOT EXISTS expiry ON rooms(expires);
      CREATE INDEX IF NOT EXISTS runtime ON runs(start);`);
    this.sql('INSERT OR IGNORE INTO stats(id,launch) VALUES(1,?)',Date.now());
  }
  summary(){
    const {launch,starts,done,links,shares,closed}=this.one('SELECT * FROM stats WHERE id=1');
    const sources=Object.fromEntries(this.sql('SELECT * FROM sources').map(r=>[r.source,r.n]));
    const newcomers=Object.values(sources).reduce((a,b)=>a+b,0);
    return {launch,end:launch+30*day,starts,done,links,shares,sources,newcomers,goal:1000,closed:!!closed};
  }
  clean(now){
    const s=this.summary();
    if(now>=s.end && !s.closed && s.newcomers<s.goal){
      this.sql('DELETE FROM rooms; DELETE FROM runs; DELETE FROM ranks; UPDATE stats SET closed=1;');
      return;
    }
    this.sql('DELETE FROM runs WHERE start<?',now-3600000);
    this.sql('DELETE FROM ranks WHERE room IN (SELECT id FROM rooms WHERE expires<=?)',now);
    this.sql('DELETE FROM rooms WHERE expires<=?',now);
  }
  async alarm(){
    this.clean(Date.now());
    await this.schedule();
  }
  async schedule(){
    const s=this.summary();
    if(s.closed)return;
    const now=Date.now();
    const next=Math.min(now+3600000,s.end>now?s.end:Infinity);
    if((await this.storage.getAlarm())===null)await this.storage.setAlarm(next);
  }
  async fetch(req){
    const url=new URL(req.url), op=url.pathname.slice(1);
    const b=req.method==='POST'?await req.json().catch(()=>null):{c:url.searchParams.get('c')};
    if(!b || typeof b!=='object')return bad();
    await this.schedule();
    const now=Date.now();
    const test=this.summary();
    if(now>=test.end&&!test.closed&&test.newcomers<test.goal)this.clean(now);
    return this.storage.transactionSync(()=>this.handle(op,b,now));
  }
  handle(op,b,now){
    const s=this.summary();
    if(op==='stats')return ok(s);
    if(s.closed)return ok({error:'Der Testzeitraum ist beendet.'},410);
    const metric=key=>{if(now<s.end)this.sql('UPDATE stats SET '+key+'='+key+'+1')};
    const room=id=>valid(id)&&this.one('SELECT * FROM rooms WHERE id=? AND expires>?',id,now);
    const r=room(b.c);
    if(op==='info')return r?ok({name:r.name,ids:JSON.parse(r.ids)}):missing();
    if(op==='board'||op==='delete'){
      if(!r||r.owner!==b.owner)return missing();
      if(op==='delete'){
        this.sql('DELETE FROM ranks WHERE room=?',b.c);
        this.sql('DELETE FROM rooms WHERE id=?',b.c);
        return ok({deleted:true});
      }
      return ok({name:r.name,expires:r.expires,rows:this.sql('SELECT name,score FROM ranks WHERE room=? ORDER BY score DESC,rowid LIMIT 100',b.c)});
    }
    if(op==='start'){
      if(b.c&&!r)return missing();
      const ids=r?JSON.parse(r.ids):b.ids;
      if(!Array.isArray(ids)||ids.length!==7||new Set(ids).size!==7||ids.some(i=>!Number.isInteger(i)||i<0||i>=150))return bad();
      if(this.one('SELECT COUNT(*) n FROM runs WHERE start>?',now-60000).n>=300)return ok({error:'Bitte gleich erneut versuchen.'},429);
      const id=uid(),source=b.source==='internal'?'internal':r?'invite':['search','ai','other','direct'].includes(b.source)?b.source:'direct';
      this.sql('INSERT INTO runs(id,start,room,ids,source) VALUES(?,?,?,?,?)',id,now,r?r.id:'',JSON.stringify(ids),source);
      metric('starts');
      return ok({id,end:s.end});
    }
    const run=valid(b.id)&&this.one('SELECT * FROM runs WHERE id=? AND start>?',b.id,now-3600000);
    if(!run)return missing();
    const host=room(run.room);
    if(op==='finish'){
      if(typeof b.answers!=='string'||!(/^[012]{7}$/).test(b.answers))return bad();
      if(run.room&&!host)return missing();
      const score=host?[...b.answers].filter((a,i)=>a===host.answers[i]).length:-1;
      if(run.score===null){
        this.sql('UPDATE runs SET score=? WHERE id=?',score,b.id);
        metric('done');
      }
      return ok({score:run.score??score,answers:host?host.answers:null});
    }
    if(run.score===null)return bad();
    if(op==='count'){
      if(run.source==='internal'||now>=s.end||run.counted||now-run.start<3000)return ok({counted:false});
      this.sql('UPDATE runs SET counted=1 WHERE id=?',b.id);
      this.sql('INSERT INTO sources VALUES(?,1) ON CONFLICT(source) DO UPDATE SET n=n+1',run.source);
      return ok({counted:true});
    }
    if(op==='shared'&&run.invite){
      if(!run.shared){metric('shares');this.sql('UPDATE runs SET shared=1 WHERE id=?',b.id)}
      return ok({saved:true});
    }
    if(!nickname(b.name))return bad();
    const name=b.name.trim();
    if(op==='join'&&host){
      if(this.one('SELECT COUNT(*) n FROM ranks WHERE room=?',host.id).n>=100)return ok({error:'Diese Liste ist voll.'},409);
      this.sql('INSERT OR IGNORE INTO ranks VALUES(?,?,?,?)',run.id,host.id,name,run.score);
      return ok({joined:true});
    }
    if(op==='invite'){
      if(typeof b.answers!=='string'||!(/^[012]{7}$/).test(b.answers))return bad();
      let entry=room(run.invite);
      if(!entry){
        const c=uid(),owner=uid();
        this.sql('INSERT INTO rooms VALUES(?,?,?,?,?,?)',c,owner,name,run.ids,b.answers,now+30*day);
        this.sql('UPDATE runs SET invite=? WHERE id=?',c,run.id);
        metric('links');
        entry=room(c);
      }
      return ok({c:entry.id,owner:entry.owner,name:entry.name,expires:entry.expires});
    }
    return bad();
  }
}
