// UI-Test mit lokalen Dateien und simulierten Rollen. Keine produktiven Konten oder Schreibzugriffe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';

test('Admin · Spieltests, Rollen, Ausfall und mobile Darstellung',async()=>{
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  try{
    const p=await browser.newPage({viewport:{width:1100,height:940}});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    const kopf={launch:1797785712576,end:1800377712576,starts:5,done:5,links:3,shares:2,sources:{direct:1},newcomers:1,goal:1000,closed:false};
    const kritzel={launch:1797787722648,end:1802971722648,goal:5000,views:0,playingViews:0,starts:0,done:0,rooms:1,joins:1,shares:0};
    let role='out',count=0,broken=false;
    await p.route('**/*',route=>{
      const path=new URL(route.request().url()).pathname;
      if(path==='/assets/playsaal.js'){
        const code=`window.PLAYSAAL_CFG={};window.PlaySaal={
          user:()=>${role==='out'?'null':'({})'},bereit:()=>true,on:()=>{},anbieter:async()=>({email:true}),
          rpc:async n=>({daten:n==='ist_admin'?${role==='admin'}:{summe:{},tage:[],spiele:[]}})
        }`;
        return route.fulfill({contentType:'text/javascript',body:code});
      }
      if(path.startsWith('/api/')){
        count++;
        if(path==='/api/blitzduell/stats')return route.fulfill({json:{rooms:10,joined:8,started:12,completed:9,rematches:4,draws:2}});
        if(broken&&path.includes('kritzel'))return route.fulfill({status:503,body:'offline'});
        return route.fulfill({json:path.includes('kritzel')?kritzel:kopf});
      }
      const file=resolve('public'+(path==='/admin'?'/admin.html':path));
      if(existsSync(file))return route.fulfill({path:file});
      return route.fulfill({status:404,body:''});
    });
    const load=()=>p.goto('https://local.test/admin');
    await load();await p.waitForSelector('#login');
    role='normal';await load();await p.waitForSelector('#keinZugriff');
    assert.equal(await p.isVisible('[data-tab="spieltests"]'),false);
    role='admin';await load();await p.waitForSelector('#zahlen .zahl');
    assert.equal(count,0);
    await p.click('[data-tab="spieltests"]');await p.waitForSelector('#st-kritzel .st-value');
    assert.equal(count,2);
    assert.match(await p.innerText('#st-kopf'),/1 \/ 1\.000/);
    assert.match(await p.innerText('#st-kritzel'),/0 \/ 5\.000/);
    const starts=()=>p.locator('#st-kopf .st-metric').filter({hasText:'Runden gestartet'}).locator('b').innerText();
    assert.equal(await starts(),'3');
    if(process.env.ADMIN_SHOTS)await p.locator('#admin').screenshot({path:'/tmp/admin-wide.png'});
    await p.check('#st-raw');assert.equal(await starts(),'5');
    await p.setViewportSize({width:360,height:800});
    await p.click('#st-kritzel summary');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.ADMIN_SHOTS)await p.locator('#admin').screenshot({path:'/tmp/admin-small.png'});
    broken=true;await p.click('#st-refresh');await p.waitForSelector('#st-kritzel .e');
    assert.equal(await p.isVisible('#st-kopf .st-value'),true);
    assert.equal(await p.isVisible('#st-kritzel .st-value'),false);
    broken=false;kritzel.views=5001;await p.click('#st-refresh');
    await p.getByText('Ziel erreicht').waitFor();
    await p.click('[data-tab="spiele"]');await p.waitForSelector('#spieleTab th');await p.waitForSelector('#duellZahlen .zahl');
    assert.match(await p.innerText('#duellZahlen'),/75 %/);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
