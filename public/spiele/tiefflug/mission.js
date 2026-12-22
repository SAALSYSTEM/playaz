/* TIEFFLUG • Flugbahn, Kollisionszeitpunkte und Wertung. Alle Maße in Metern und Sekunden. */
(function(host){
  "use strict";
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
  const dist=t=>53*t+.235*t*t;
  const route=[
    [0,15], [10,15], [12,22], [2,22], [-10,13], [-13,9], [0,11], [10,19],
    [14,10], [3,20], [-12,22], [-8,10], [8,12], [13,22], [0,16], [-13,10],
    [0,21], [13,16], [6,8], [-11,12], [-9,22], [10,20], [12,9], [0,15]
  ];
  const limit=12,finish=80;
  function mission(){
    const rings=route.map(([x,y],i)=>({x,y,i,t:6+i*3,z:dist(6+i*3),r:7.25,kind:'ring'}));
    const mines=[];
    // The safe approach to each ring is kept open, including at the last two crossovers.
    const add=(t,x,y,r=4.75)=>mines.push({x,y,t,z:dist(t),r,kind:'mine'});
    add(15,-13,10);add(18,5,17);add(21,1,9);add(24,12,23);add(27,-5,12);
    add(30,0,13);add(30,15,24);add(33,-11,11);add(33,14,9);
    add(36,1,16);add(39,7,10);add(39,-10,24);add(42,-6,9);add(42,9,25);
    add(45,0,14);add(48,-14,18);add(48,14,18);add(51,1,16);
    add(54,0,8);add(54,-14,18);add(57,0,15);add(57,5,6);
    add(60,-7,11);add(60,7,22);add(63,1,17);add(63,-14,25);
    add(66,4,15);add(66,-12,8);add(69,-4,18);add(69,12,7);
    add(72,0,14);add(72,13,22);add(75,-13,15);add(75,13,15);
    const objects=rings.concat(mines).sort((a,b)=>a.t-b.t);
    return {t:0,z:0,x:0,y:15,tx:0,ty:15,vx:0,vy:0,roll:0,pitch:0,score:0,hits:0,combo:0,maxCombo:0,shield:3,
      status:'flight',endTime:0,hitTime:-30,pulseTime:-30,grazeTime:-30,objects,rings,mines,seen:0,damageTime:-10,limit,finish};
  }
  function next(g){return g.rings[g.seen]}
  function advance(g,dt,keys={},event=()=>{}){
    if(g.status!=='flight'){g.endTime+=dt;return}
    while(dt>1e-8 && g.status==='flight'){
      const h=Math.min(dt,1/100);dt-=h;
      const t=g.t,hx=(+!!keys.r)-(+!!keys.l),hy=(+!!keys.u)-(+!!keys.d);
      if(t<2.8){g.tx=0;g.ty=15}
      else if(t>75.15){g.tx*=Math.exp(-h*1.5);g.ty=15+(g.ty-15)*Math.exp(-h*1.5)}
      else {g.tx+=hx*23*h;g.ty+=hy*18*h}
      g.tx=clamp(g.tx,-17,17);g.ty=clamp(g.ty,5,25);
      const ox=g.x,oy=g.y;
      // Stable, critically damped steering. Limit bank and climb rates even for very fast swipes.
      const k=1-Math.exp(-h*16);
      g.vx+=(clamp((g.tx-g.x)*12,-33,33)-g.vx)*k;
      g.vy+=(clamp((g.ty-g.y)*12,-24,24)-g.vy)*k;
      g.x=clamp(g.x+g.vx*h,-17,17);g.y=clamp(g.y+g.vy*h,5,25);
      g.roll+=(-.028*g.vx-g.roll)*(1-Math.exp(-h*7));
      g.pitch+=(.012*g.vy-g.pitch)*(1-Math.exp(-h*7));
      g.t=Math.min(finish,t+h);g.z=dist(g.t);
      for(const o of g.objects){
        if(o.t>g.t)break;
        if(o.done)continue;
        o.done=true;
        const u=clamp((o.t-t)/h,0,1),x=ox+(g.x-ox)*u,y=oy+(g.y-oy)*u;
        const d=Math.hypot(o.x-x,o.y-y);
        if(o.kind==='ring'){
          ++g.seen;
          if(d<=o.r){
            o.caught=true;g.hits++;g.combo++;g.maxCombo=Math.max(g.combo,g.maxCombo);
            const center=d<=o.r*.38,bonus=(center?150:100)*Math.min(5,1+Math.floor((g.combo-1)/3));
            g.score+=bonus;g.hitTime=g.t;
            if(g.combo%3===0)g.pulseTime=g.t;
            event('hit',{center,bonus,o});
          }else{g.combo=0;event('miss',{o})}
        }else if(d<=o.r && g.t-g.damageTime>1.3){
          g.damageTime=g.t;g.shield--;g.combo=0;o.broken=true;event('damage',{o});
          if(g.shield<=0){g.status='crash';event('crash');break}
        }else if(d>o.r && d<o.r+2.35){
          g.grazeTime=t;g.score+=50;event('close',{o});
        }else if(d>o.r)event('pass',{o,d});
      }
      if(g.t>=finish){
        g.status=g.hits>=limit?'success':'short';
        if(g.status==='success')g.score+=500+g.shield*150;
        event(g.status);
      }
    }
  }
  const api={dist,mission,next,advance,clamp,ease,limit,finish};
  if(typeof module!=='undefined')module.exports=api;else host.Ikarus=api;
})(globalThis);
