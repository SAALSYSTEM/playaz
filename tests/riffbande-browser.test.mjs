import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const require=createRequire(import.meta.url);
function playwright(){
  try{return require('playwright')}catch{
    return require(join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'playwright'));
  }
}
const {chromium}=playwright();
const html=readFileSync(new URL('../public/spiele/riffbande.html',import.meta.url),'utf8');
const url='https://riffbande.test/spiele/riffbande';
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})});
after(async()=>{await browser?.close()});

async function open(t,options={}){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',...options});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.route('**/*',route=>{
    if(route.request().url()===url) return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
    // Gemeinsame PlaySaal-Skripte kommen aus dem Repo, Supabase ist nicht erreichbar: Das Spiel muss auch dann laufen.
    const u=new URL(route.request().url());
    if(u.host==='riffbande.test'&&/^\/assets\/(playsaal-config|playsaal|besuche|umzug)\.js$/.test(u.pathname))
      return route.fulfill({body:readFileSync(new URL('../public'+u.pathname,import.meta.url)),contentType:'text/javascript'});
    if(u.hostname.endsWith('.supabase.co')) return route.abort();
    errors.push(route.request().url());
    return route.abort();
  });
  t.after(async()=>{await page.close();assert.deepEqual(errors,[])});
  await page.goto(url);
  return page;
}
async function points(page,p){
  const r=await page.locator('#field').boundingBox();
  return p.map(i=>({x:r.x+(i%6+.5)*r.width/6,y:r.y+(Math.floor(i/6)+.5)*r.height/6}));
}
async function drag(page,path){
  const [start,...rest]=await points(page,path);
  await page.mouse.move(start.x,start.y);
  await page.mouse.down();
  for(const {x,y} of rest) await page.mouse.move(x,y);
  await page.mouse.up();
}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('riffbande.v1')));

test('Handy, Querformat und Desktop zeigen alle Bedienelemente',async t=>{
  const page=await open(t);
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[568,320],[820,390],[1024,768],[1366,768],[1920,1080]]){
    await page.setViewportSize({width,height});
    const visible=await page.evaluate(()=>[...document.querySelectorAll('header,footer,.status,#field,button,.cell')].every(el=>{
      const r=el.getBoundingClientRect();
      return r.x>=0&&r.y>=0&&r.right<=innerWidth+.1&&r.bottom<=innerHeight+.1;
    }));
    assert.ok(visible,width+' × '+height);
    const frei=await page.evaluate(()=>{
      const t=document.querySelector('#playsaal-ui').shadowRoot.querySelector('.tab').getBoundingClientRect();
      return [...document.querySelectorAll('.cell,button')].every(el=>{const r=el.getBoundingClientRect();return r.left+r.width/4>=t.right||r.right<=t.left||r.bottom<=t.top||r.top>=t.bottom});
    });
    assert.ok(frei,'PlaySaal-Menü verdeckt ein Bedienelement bei '+width+' × '+height);
  }
});
test('Touch mit Animation, Abbruch, Speicherstand und Ton',async t=>{
  const page=await open(t,{hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
  const session=await page.context().newCDPSession(page);
  const coords=await points(page,[0,7,14]);
  const touch=(type,p)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
  for(const end of ['touchCancel','touchEnd']){
    await touch('touchStart',coords[0]);
    for(const p of coords.slice(1)) await touch('touchMove',p);
    await touch(end);
    if(end==='touchCancel') assert.equal(await page.textContent('#moves'),'8');
  }
  await page.waitForFunction(()=>document.querySelector('#moves').textContent==='7');
  assert.deepEqual((await stored(page)).history,[[0,7,14]]);
  await page.click('#sound');
  await page.reload();
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false');
  assert.equal(await page.textContent('#moves'),'7');
  await page.click('#menu');
  await page.getByText('Level neu starten').click();
  assert.equal(await page.textContent('#moves'),'8');
});
test('Maus, kurzer Zug, Tipp, Sieg, Freischaltung, nächstes Level und Hilfe',async t=>{
  const page=await open(t);
  await drag(page,[0,7]);
  assert.equal(await page.textContent('#moves'),'8');
  await page.click('#hint');
  assert.ok(await page.locator('.hint').count()>=3);
  await drag(page,[0,7,13,14,21,28,23]);
  await drag(page,[4,10,15,14,13,18,25,32]);
  await page.locator('dialog[open]').waitFor();
  assert.equal((await stored(page)).records[0],3);
  await page.reload();
  await page.getByText('Weiter zu Level 2').click();
  assert.equal(await page.textContent('#level'),'2');
  await page.click('#map');
  assert.equal(await page.locator('.levels button:disabled').count(),22);
  await page.keyboard.press('Escape');
  await page.click('#help');
  await page.getByText('Verstanden').click();
  assert.equal(await page.locator('dialog[open]').count(),0);
});
test('Tastatur, ungültige Daten und blockierter Speicher',async t=>{
  const page=await open(t);
  await page.evaluate(()=>localStorage.setItem('riffbande.v1','{'));
  await page.reload();
  await page.focus('#field');
  for(const k of ['Space','ArrowRight','ArrowDown','Space','ArrowRight','ArrowDown','Space','Enter']) await page.keyboard.press(k);
  assert.deepEqual((await stored(page)).history,[[0,7,14]]);
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
  await page.reload();
  await drag(page,[0,7,14]);
  assert.equal(await page.textContent('#moves'),'7');
  await page.click('#menu');
  assert.match(await page.textContent('#panel'),/gesperrt/);
});

test('Alle 24 Level per Maus über die sichtbaren Tipps abschließen',async t=>{
  const page=await open(t);
  await page.click('#sound');
  for(let n=1;n<=24;n++){
    assert.equal(await page.textContent('#level'),String(n));
    const max=Number(await page.textContent('#moves'));
    for(let i=0;i<max;i++){
      await page.locator('#hint').evaluate(btn=>btn.click());
      const path=await page.evaluate(()=>{
        const svg=document.querySelector('#thread');
        const p=Array.from(svg.querySelectorAll('text'),node=>{
          const x=Number(node.getAttribute('x')), y=Number(node.getAttribute('y'));
          return Math.floor(y/100)*6+Math.floor(x/100);
        });
        if(svg.dataset.ring==='true') p.push(p[0]);
        return p;
      });
      assert.ok(path.length>=3);
      await drag(page,path);
      const data=await stored(page);
      assert.deepEqual(data.history.at(-1),path,'Level '+n+', Zug '+(i+1));
      if(data.records[n-1]) break;
    }
    assert.equal((await stored(page)).records[n-1],3);
    if(n<24) await page.locator('dialog .primary').evaluate(btn=>btn.click());
  }
  assert.equal(await page.textContent('#heading'),'Alle Riffe geschafft!');
  assert.match(await page.textContent('#panel'),/72 von 72/);
});
