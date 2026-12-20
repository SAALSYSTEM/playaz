import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {KritzelSpiel,validDrawing} from '../src/kritzel.js';
import {daily,prompts,modes} from '../public/assets/blindgekritzelt/motive.mjs';

const day=86400000;
function simulated(){
  const db=new DatabaseSync(':memory:');
  return new KritzelSpiel({storage:{sql:{exec(q,...params){
    if(q.includes(';')){db.exec(q);return {toArray:()=>[]}}
    return {toArray:()=>db.prepare(q).all(...params)};
  }}}});
}
test('200 verschiedene Motive, gleiche Tagesaufgabe bis Berliner Mitternacht',()=>{
  assert.equal(new Set(prompts).size,200);
  assert.equal(modes.length,5);
  for(const stamp of ['2026-07-14T22:00Z','2026-12-20T23:00Z']){
    const t=Date.parse(stamp);
    assert.notEqual(daily(new Date(t-1)),daily(new Date(t)));
    assert.equal(daily(new Date(t)),daily(new Date(t+80000000)));
  }
});
test('Nur zulässige Striche, verdeckte Einladung, Berechtigungen, Stimmen und Ablauf',async()=>{
  const app=simulated(),now=app.launch;
  const call=(op,b)=>app.handle(op,b,now);
  const ink=[[2,50,0,1],[120,90,100,0],[1,1,200,1]];
  assert.ok(validDrawing(ink));
  for(const bad of [null,[],[...ink,[0,0,15001,1]],[...ink,[8,9,180,1]],[...ink,[8,1800,300,0]]])assert.equal(validDrawing(bad),false);
  const args={mode:0,motif:12,ink,name:'Max'};
  assert.equal(call('create',{...args,name:'<x>'}).status,400);
  const a=await call('create',args).json(),g=a.g;
  const b=await call('join',{g,ink,name:'Nina'}).json();
  assert.deepEqual(Object.keys(await call('info',{g}).json()).sort(),['expires','mode','motif','name']);
  assert.equal(call('gallery',{g,secret:'wrong'}).status,403);
  assert.equal(call('remove',{...b,target:a.id}).status,403);
  assert.equal(call('vote',{...b,target:b.id,category:0}).status,400);
  for(let i=0;i<6;i++)assert.equal(call('vote',{...b,target:a.id,category:i%3}).status,200);
  assert.deepEqual((await call('gallery',a).json()).rows[0].votes,[1,1,1]);
  call('report',{...a,target:b.id});
  assert.equal((await call('gallery',a).json()).rows[1].ink,null);
  assert.equal(app.handle('info',{g},now+7*day).status,404);
  app.clean(now+7*day);
  for(const t of ['votes','rooms','drawings'])assert.equal(app.sql('SELECT * FROM '+t).length,0);
});
test('Aktive Aufrufe einmal pro Seite, Zähler endet nach 60 Tagen',async()=>{
  const app=simulated(),event={page:'a'.repeat(32),action:'views',source:'invite'};
  for(let i=0;i<3;i++)app.handle('event',event,app.launch);
  for(let i=0;i<2;i++)app.handle('event',{...event,active:true,action:'starts',mode:2},app.launch+1);
  app.handle('event',{...event,page:'b'.repeat(32)},app.end);
  const stats=await app.handle('stats',{},app.end).json();
  assert.equal(stats.views,1);assert.equal(stats.playingViews,1);assert.equal(stats.starts,2);assert.equal(stats.from_invite,1);assert.equal(stats.goal,5000);
  assert.equal(stats.end-stats.launch,60*day);
});
const root=process.env.KRITZEL_LOCAL;
test('Mobil und Desktop, fünf Modi, Replay, Einladung, Abstimmung und Export',{skip:!root,timeout:85000},async()=>{
  assert.match(root,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  const url=root+'/spiele/blindgekritzelt',errors=[];
  async function open(w,h,mobile){
    const p=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,permissions:['clipboard-read','clipboard-write']});
    p.setDefaultTimeout(5200);p.on('pageerror',e=>errors.push(String(e)));return p;
  }
  async function sketch(p,k,timeout=false){
    await p.waitForSelector('#pad');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const r=await p.locator('#pad').boundingBox();
    const title=await p.innerText('#app h2');
    await p.mouse.move(r.x+r.width*.16,r.y+80);await p.mouse.down();
    await p.mouse.move(r.x+r.width*.32,r.y+145,{steps:10});await p.mouse.up();
    if(k!==3){
      await p.waitForTimeout(360);
      const side=await p.locator('#pad').evaluate(canvas=>{
        const c=canvas.getContext('2d'),n=canvas.width;
        const data=c.getImageData(0,0,n,n).data;
        for(let i=0;i<data.length;i+=4)if(data[i]<60&&data[i+3]>100)return (i/4%n)/n;
        return -1;
      });
      if(k===0||k===4)assert.equal(side,-1);
      if(k===2)assert.ok(side>.5);
      if(k===1)assert.ok(side>=0&&side<.5);
      if(!timeout)await p.click('#finish');
    }
    await p.waitForSelector('#challenge',{timeout:timeout?18000:5000});
    return title;
  }
  try{
    const a=await open(390,844,true),b=await open(1152,820,false);
    await a.goto(url);await a.click('#start');const title=await sketch(a,0);
    await a.click('#replay');await a.waitForFunction(()=>!document.querySelector('#replay').disabled);
    const dl=a.waitForEvent('download');await a.click('#image');const img=await dl;
    assert.match(img.suggestedFilename(),/\.png$/);
    if(process.env.EXPORT_TEST)await img.saveAs('/tmp/bg.png');
    if(await a.locator('#movie').count()){
      await a.click('#movie');await a.waitForFunction(()=>document.querySelector('#movie').textContent.includes('teilen'),null,{timeout:16000});
      const wait=a.waitForEvent('download');await a.click('#movie');const file=await wait;
      assert.match(file.suggestedFilename(),/\.(mp4|webm)$/);
      if(process.env.EXPORT_TEST)await file.saveAs('/tmp/bg.video');
    }
    await a.click('#challenge');await a.fill('#alias','Matthias');await a.click('#send');await a.click('#copy');
    await a.waitForSelector('#toast:not([hidden])');
    const link=await a.evaluate(()=>navigator.clipboard.readText());
    assert.match(link,/\?g=[a-f0-9]{32}$/);
    const res=await b.goto(link);assert.match(res.headers()['x-robots-tag'],/noindex/);
    assert.match(await b.locator('[property="og:title"]').getAttribute('content'),/Matthias/);
    await b.click('#accept');assert.equal(await sketch(b,0),title);
    await b.click('#challenge');await b.fill('#alias','Nina');await b.click('#send');
    await b.waitForSelector('#them');await b.click('[data-vote="0-1"]');
    await b.waitForSelector('.winner');await a.click('#refresh');await a.waitForSelector('#them');
    assert.match(await a.innerText('.winner'),/Matthias/);
    await b.reload();await b.click('#accept');await b.waitForSelector('#them');
    b.once('dialog',d=>d.accept());await b.click('[data-remove="1"]');await b.waitForSelector('#app a');
    a.once('dialog',d=>d.accept());await a.click('[data-remove="0"]');await a.getByText('Keine Galerien mehr.').waitFor();
    assert.equal((await fetch(root+'/api/kritzel/info?g='+link.split('=')[1])).status,404);
    await a.setViewportSize({width:320,height:640});
    for(const mode of [1,2,3,4]){
      await a.goto(url);await a.click('#modes');await a.click('[data-mode="'+mode+'"]');await sketch(a,mode,mode===4);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
