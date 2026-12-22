import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const {mission, advance, next, dist} = createRequire(import.meta.url)('../public/spiele/tiefflug/mission.js');
const dir = new URL('../public/',import.meta.url);
const file = path => readFileSync(new URL(path,dir));
function simulate(fps, aim, keys=false) {
  const g=mission(), events=[];
  for(let i=0;i<fps*85 && g.status==='flight';i++) {
    const o=next(g), controls={};
    if(o&&aim&&g.t>3) {
      const [x,y]=aim(g,o);
      if(keys){
        Object.assign(controls,{l:g.tx>x+.42,r:g.tx<x-.42,u:g.ty<y-.42,d:g.ty>y+.42});
      }else{g.tx=x;g.ty=y}
    }
    advance(g,1/fps,controls,e=>events.push(e));
    assert.ok(g.x>=-17&&g.x<=17&&g.y>=5&&g.y<=25);
  }
  return {g,events};
}
const center=(_,o)=>[o.x,o.y];
test('Strecke enthält 24 erreichbare Ringe mit freier Durchflugmitte',()=>{
  const g=mission();assert.equal(g.rings.length,24);
  for(const [i,r] of g.rings.entries()){
    assert.equal(r.z,dist(r.t));
    if(i>0)assert.ok(r.t-g.rings[i-1].t>=2.8);
    for(const m of g.mines.filter(m=>m.t===r.t))
      assert.ok(Math.hypot(m.x-r.x,m.y-r.y)>m.r+r.r);
  }
});
test('Fingerziel und Tastatur schaffen die ganze Mission bei unterschiedlichen Bildraten',()=>{
  for(const fps of [10,24,30,60,120])for(const keys of [true,false]){
    const {g,events}=simulate(fps,center,keys);
    assert.equal(g.status,'success');assert.equal(g.t,80);assert.equal(g.maxCombo,24);
    assert.equal(g.shield,3);assert.equal(g.hits,24);
    assert.equal(events.filter(x=>x==='hit').length,24);
    assert.equal(events.at(-1),'success');assert.equal(g.score,14450);
    advance(g,1,{});assert.equal(g.score,14450);
  }
});
test('Genau zwölf reichen, elf lassen das Tor geschlossen',()=>{
  for(const count of [11,12]){
    const {g}=simulate(30,(g,o)=>{
      if(o.i<count)return center(g,o);
      return [[-17,5],[17,5],[-17,25],[17,25]].find(([x,y])=>Math.hypot(x-o.x,y-o.y)>o.r+1&&
        g.mines.every(m=>m.t!==o.t||Math.hypot(x-m.x,y-m.y)>m.r+1));
    });
    assert.equal(g.hits,count);assert.equal(g.shield,3);
    assert.equal(g.status,count===12?'success':'short');
  }
});
test('Ohne Steuerung bricht der Flug beim dritten Minentreffer ab',()=>{
  const {g,events}=simulate(60,null);
  assert.equal(g.status,'crash');assert.equal(g.shield,0);
  assert.equal(events.filter(e=>e==='damage').length,3);assert.equal(events.at(-1),'crash');
});
test('Kanonischer Link, Open Graph, X und VideoGame zeigen auf dasselbe Spiel und dasselbe JPG',()=>{
  const html=file('spiele/tiefflug.html').toString(), image='https://playsaal.com/bilder/tiefflug-og.jpg';
  const page='https://playsaal.com/spiele/tiefflug';
  const meta=Object.fromEntries([...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  const game=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.ok(html.includes('<link rel="canonical" href="'+page+'">'));
  assert.equal(meta['og:url'],page);assert.equal(game.url,page);
  assert.equal(game.image,image);assert.equal(meta['og:image'],image);assert.equal(meta['twitter:image'],image);
  assert.equal(meta['twitter:card'],'summary_large_image');assert.ok(meta['og:image:alt'].length>20);
  assert.equal(meta['og:image:width'],'1200');assert.equal(meta['og:image:height'],'630');
  const jpg=file('bilder/tiefflug-og.jpg');
  assert.equal(jpg.readUInt16BE(0),0xffd8);assert.ok(jpg.length<250000);
  const marker=jpg.indexOf(Buffer.from([255,192]));assert.ok(marker>=2);
  assert.equal(jpg.readUInt16BE(marker+5),630);assert.equal(jpg.readUInt16BE(marker+7),1200);
  for(const [,path] of html.matchAll(/(?:src|href)="\/((?:bilder|brand|assets|spiele\/tiefflug)\/[^"]+)"/g))
    assert.ok(existsSync(new URL(path,dir)),path);
  assert.ok(file('spiele/tiefflug/ikarus.mp3').length>100000);
  const index=file('index.html').toString();
  assert.match(index,/<ul class="kacheln" data-lay="neu">[\s\S]*?data-slug="tiefflug"/);
  assert.ok(index.includes('href="/spiele/tiefflug"'));
});
