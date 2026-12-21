import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,draw,order} from '../public/assets/kopfgleich/fragen.mjs';
import {createRequire} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {KopfSpiel} from '../src/kopfgleich.js';

test('150 Fragen, sechs Themen und eindeutige Runden',()=>{
  assert.equal(questions.length,150);
  assert.equal(new Set(questions.map(q=>q.title)).size,150);
  for(const [i,q] of questions.entries()){
    assert.equal(new Set(q.choices).size,3);
    assert.deepEqual(order(i).slice().sort(),[0,1,2]);
  }
  for(let n=0;n<1000;n++){
    const ids=draw(n);
    assert.deepEqual(draw(n),ids);
    assert.equal(new Set(ids).size,7);
    assert.equal(new Set(ids.map(i=>questions[i].topic)).size,6);
  }
});
function simulation(){
  const db=new DatabaseSync(':memory:');
  return new KopfSpiel({storage:{sql:{exec(sql,...args){
    if(!args.length && sql.includes(';')){db.exec(sql);return {toArray:()=>[]}}
    return {toArray:()=>db.prepare(sql).all(...args)};
  }}}});
}
test('Testende: Statistiksperre, keine automatische Löschung',async()=>{
  for(const n of [999,1000]){
    const app=simulation(),now=app.summary().end;
    app.sql("INSERT INTO sources VALUES('invite',?)",n);
    const {id}=await app.handle('start',{ids:draw(7)},now-10000).json();
    app.handle('finish',{id,answers:'0000111'},now-5000);
    const invite=await app.handle('invite',{id,name:'Tester',answers:'0000111'},now-4000).json();
    assert.equal(app.handle('board',{...invite,owner:'x'},now-3000).status,404);
    app.clean(now);
    assert.equal(app.summary().closed,false);
    assert.equal(app.sql('SELECT * FROM rooms').length,1);
    assert.notEqual(app.handle('start',{ids:draw(7)},now+1).status,410);
    app.handle('count',{id},now+1);
    assert.equal(app.summary().newcomers,n);
    app.clean(now+31*86400000);
    assert.equal(app.sql('SELECT * FROM rooms').length,0);
  }
});
test('Nur externe fertige Runden zählen, höchstens einmal pro Runde',async()=>{
  const app=simulation(),now=app.summary().launch;
  for(const source of ['direct','internal']){
    const {id}=await app.handle('start',{ids:draw(7),source},now).json();
    assert.equal(app.handle('count',{id},now+4000).status,400);
    app.handle('finish',{id,answers:'0211221'},now+5000);
    for(let i=0;i<2;i++)app.handle('count',{id},now+6000);
  }
  assert.equal(app.summary().newcomers,1);
  assert.deepEqual(app.summary().sources,{direct:1});
});
const url=process.env.KOPF_LOCAL;
test('Zwei getrennte Spieler, Vergleich, Rangliste, erneutes Teilen und Löschen',{skip:!url,timeout:40000},async()=>{
  assert.match(url,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  const errors=[];
  try{
    async function page(width,height){
      const ctx=await browser.newContext({viewport:{width,height},permissions:['clipboard-read','clipboard-write']});
      const p=await ctx.newPage();p.setDefaultTimeout(4500);
      p.on('pageerror',e=>errors.push(String(e)));
      return p;
    }
    const a=await page(390,844),b=await page(1280,820);
    async function shot(p,n){
      await p.evaluate(()=>document.fonts.ready);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.SHOTS)await p.screenshot({path:'/tmp/'+n+'.png',animations:'disabled'});
    }
    async function play(p,mode,choice=0){
      await p.click(mode);
      const qs=[];
      for(let i=0;i<7;i++){
        await p.waitForFunction(n=>document.querySelector('.step span:last-child')?.textContent===n+' / 7',i+1);
        qs.push(await p.innerText('.ask'));
        if(i===0)await shot(p,'frage'+mode.slice(1));
        await p.locator('.choice').nth(i?0:choice).click();
      }
      await p.waitForSelector('#invite');return qs;
    }
    async function link(p,name){
      await p.fill('#name',name);await p.click('#invite');await p.click('#copy');
      await p.waitForSelector('#toast:not([hidden])');
      const l=await p.evaluate(()=>navigator.clipboard.readText());
      assert.match(l,/kopfgleich\?c=[a-f0-9]{32}$/);return l;
    }
    await a.goto(url+'/spiele/kopfgleich');await a.waitForSelector('#start');await shot(a,'intro');
    const qa=await play(a,'#start');await shot(a,'result');
    const l=await link(a,'Matthias');await shot(a,'liste');
    const resp=await b.goto(l);
    assert.match(resp.headers()['x-robots-tag'],/noindex/);
    assert.match(await b.locator('[property="og:title"]').getAttribute('content'),/Matthias/);
    const qb=await play(b,'#start',1);assert.deepEqual(qb,qa);
    assert.equal(await b.innerText('.big'),'86 %');
    await b.click('#count');await b.getByText('Danke fürs Mitspielen!').waitFor();
    await b.fill('#name','Daniel');await b.click('#join');await b.waitForSelector('#join',{state:'hidden'});
    await a.click('#refresh');await a.getByText('1. Daniel').waitFor();
    assert.match(await a.innerText('#ranking'),/86 %/);
    await b.click('#invite');await b.waitForSelector('#copy');
    await b.click('#copy');await b.waitForSelector('#toast:not([hidden])');
    const l2=await b.evaluate(()=>navigator.clipboard.readText());assert.notEqual(l,l2);
    await a.goto(l2);await play(a,'#start',1);assert.equal(await a.innerText('.big'),'100 %');
    await a.click('#lists');await a.click('[data-index="0"]');await a.getByText('1. Daniel').waitFor();
    a.once('dialog',d=>d.accept());await a.click('#delete');await a.getByText('Noch keine Listen.').waitFor();
    assert.equal((await fetch(url+'/api/kopfgleich/info?c='+l.split('=')[1])).status,404);
    await b.goto(url+'/spiele/kopfgleich');await b.setViewportSize({width:320,height:640});
    await play(b,'#daily');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
