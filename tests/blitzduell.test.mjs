import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {create,enter,advance,action,snapshot} from '../src/blitz-regeln.js';
const noop=()=>{};
function game(){
  const s=create('123456',1000000);
  enter(s,'A',1000000);enter(s,'B',1000000);
  for(const i of [0,1])action(s,i,{type:'ready',turn:0},1000000,noop);
  return s;
}
test('Zwei Plätze, Bereitschaft, Fehlstart, abgelaufene Verbindung',()=>{
  const s=game(),t=s.start;
  assert.equal(enter(s,'C',t),null);
  const a=snapshot(s,0,t);
  assert.equal(a.green,false);
  assert.ok(!JSON.stringify(a).includes(s.players[1].secret));
  assert.equal(a.go,undefined);
  assert.equal(action(s,0,{type:'tap',key:0,turn:5,index:0},t+200,noop),false);
  action(s,0,{type:'tap',key:0,turn:1,index:0},t+200,noop);
  assert.equal(s.inputs[0].fault,true);
  advance(s,s.go,noop);
  action(s,1,{type:'tap',key:0,turn:1,index:0},s.go+210,noop);
  advance(s,s.go+211,noop);
  assert.deepEqual(s.scores,[0,1]);
  advance(s,1045001,noop);assert.equal(s.phase,'closed');
});
test('Alle Disziplinen, Zeitmessung, Zielreihenfolge und Revanche',()=>{
  const s=game(),metrics=[];
  const tap=(i,key,dt)=>action(s,i,{type:'tap',turn:s.turn,key,index:s.inputs[i].n},s.start+dt,noop);
  function next(){
    for(const p of s.players)p.seen=s.until;
    advance(s,s.until+200,k=>metrics.push(k));
    if(s.phase==='score')advance(s,s.until,noop);
  }
  advance(s,s.go,noop);tap(0,0,s.go-s.start+150);tap(1,0,s.go-s.start+168);next();
  assert.equal(s.history[0].winner,-1);
  assert.ok(!snapshot(s,0,s.start+4000).sequence);
  s.sequence.forEach((v,j)=>tap(0,v,3800+j*300));tap(1,(s.sequence[0]+1)%4,3900);next();
  assert.equal(s.scores[0],1);
  assert.equal(tap(0,(s.targets[0]+1)%9,100),false);
  tap(1,s.targets[0],100);tap(1,s.targets[1],200);next();
  tap(1,s.symbol,500);tap(0,(s.symbol+2)%25,600);next();
  tap(0,0,5000);tap(1,0,5200);next();
  assert.equal(s.phase,'end');assert.deepEqual(s.scores,[2,2]);
  assert.deepEqual(metrics,['completed','draws']);
  for(const i of [0,1])action(s,i,{type:'ready',turn:5},s.players[i].seen+200,noop);
  assert.equal(s.match,2);assert.equal(s.history.length,0);assert.deepEqual(s.scores,[0,0]);
});
const root=process.env.BLITZ_LOCAL;
test('Zwei Browser über echte WebSockets plus voller Raum, Reload, 5 Runden und Revanche',{skip:!root,timeout:140000},async()=>{
  assert.match(root,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  const url=root+'/spiele/blitzduell',errors=[];
  async function tab(width,height){
    const p=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500});
    p.setDefaultTimeout(15500);
    p.on('pageerror',e=>errors.push(String(e)));
    return p;
  }
  try{
    const a=await tab(390,844),b=await tab(1024,840),c=await tab(320,648);
    await a.goto(url);await a.fill('#nick','Mia');await a.click('#start');await a.waitForSelector('#share');
    assert.match(a.url(),/\?raum=[1-9]\d{5}$/);
    const link=a.url(),code=link.split('=')[1];
    const res=await b.goto(link);assert.match(res.headers()['x-robots-tag'],/noindex/);
    await b.fill('#nick','Ben');await b.click('#start');await b.waitForSelector('#ready');
    await c.goto(url);await c.click('#switch');await c.fill('#code',code);await c.click('#start');await c.waitForSelector('#notice:not([hidden])');
    assert.match(await c.innerText('#notice'),/belegt/);
    await b.reload();await b.waitForSelector('#ready');
    assert.match(await b.innerText('#score'),/Ben/);
    for(const p of [a,b])assert.match(await p.innerText('#status'),/live/i);
    await a.click('#ready');await b.click('#ready');
    await a.waitForSelector('#field .wait');await a.tap('#field .wait');
    await b.waitForSelector('#field .go');await b.waitForTimeout(190);await b.click('#field .go');
    await a.waitForSelector('#arena .big');assert.match(await a.innerText('#arena'),/Fehlstart/);
    await a.waitForSelector('.memory .lit');
    await a.waitForSelector('.memory button:not(.watch)');
    for(let i=0;i<6;i++){
      await Promise.all([a,b].map(p=>p.evaluate(()=>document.querySelector('.memory button')?.click())));
      await a.waitForTimeout(160);
    }
    await a.waitForSelector('.targets .target',{timeout:26000});
    for(let i=0;i<8;i++){await a.tap('.target');await a.waitForTimeout(165)}
    await b.click('.target');
    await a.waitForSelector('#arena .big');assert.match(await a.innerText('#arena'),/8 Treffer/);
    await a.waitForSelector('.eye button');
    const odd=await a.evaluate(()=>{
      const keys=[...document.querySelectorAll('.eye button')].map(b=>b.textContent);
      return keys.findIndex(k=>keys.indexOf(k)===keys.lastIndexOf(k));
    });
    await a.waitForTimeout(250);await a.locator('.eye button').nth(odd).tap();await b.locator('.eye button').nth((odd+1)%25).click();
    await a.waitForSelector('#field .dial');await a.waitForTimeout(4750);await a.tap('.dial');await b.waitForTimeout(750);await b.click('.dial');
    await a.waitForSelector('#ready');await b.waitForSelector('#ready');
    assert.equal(await a.locator('.line').count(),6);
    assert.equal(await a.innerText('#score b'),await b.innerText('#score b'));
    assert.equal(await a.innerText('#ready'),'Revanche →');
    if(process.env.SHOTS)await a.screenshot({path:'/tmp/blitz-end.png'});
    await a.click('#ready');await b.click('#ready');
    await a.waitForSelector('#field');assert.equal(await a.innerText('#score b'),'0 : 0');
    a.once('dialog',d=>d.accept());await a.click('#exit');
    await b.getByText('Das Duell wurde beendet.').waitFor();
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});

test('HTTPS-Ersatz, Raumcode, keine fremden Eingaben und Raumende',{skip:!root,timeout:35000},async()=>{
  assert.match(root,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  try{
    const a=await browser.newPage(),b=await browser.newPage();
    for(const p of [a,b]){
      p.setDefaultTimeout(7500);
      await p.addInitScript(()=>{window.WebSocket=class{constructor(){throw Error('Offline')}}});
      await p.goto(root+'/spiele/blitzduell');
    }
    await a.click('#start');await a.waitForSelector('#share');
    const code=a.url().split('=')[1];
    const request=(origin)=>fetch(root+'/api/blitzduell/sync',{method:'POST',
      headers:{'Content-Type':'application/json',Origin:origin},
      body:JSON.stringify({code,secret:'0'.repeat(32),msg:{type:'leave'}})});
    assert.equal((await request(root)).status,404);
    assert.equal((await request('https://example.org')).status,403);
    await b.click('#switch');await b.fill('#code',code);await b.click('#start');
    await a.waitForSelector('#ready');await b.waitForSelector('#ready');
    assert.match(await a.innerText('#status'),/HTTPS/);
    await a.click('#ready');await b.click('#ready');
    await a.waitForSelector('#field');await b.waitForSelector('#field');
    b.once('dialog',d=>d.accept());await b.click('#exit');
    await a.waitForFunction(()=>document.querySelector('#status').textContent==='Beendet');
  }finally{await browser.close()}
});
