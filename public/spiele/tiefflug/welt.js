/* Chase camera, terrain, vehicles, storm and portal. */
(function(host){
  "use strict";
  const {clamp,ease,dist,next}=Ikarus,TAU=Math.PI*2;
  const FOG='#e4faff';
  function line(c,x,y,u,v,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function arc(c,x,y,r,a,b,color,w){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,a,b);c.stroke();
  }
  function disc(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function flare(c,x,y,w,h,color,amount=1){
    if(w<.5||h<.5)return;
    c.save();c.globalAlpha*=amount;c.globalCompositeOperation='lighter';
    c.translate(x,y);c.scale(w,h);
    const grad=c.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color+'ff');grad.addColorStop(.24,color+'8a');grad.addColorStop(.6,color+'20');grad.addColorStop(1,color+'00');
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
  function diamond(c,x,y,r,col,sw,fill=false){
    c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();
    if(fill){c.fillStyle=col;c.fill()}else{c.lineWidth=sw;c.strokeStyle=col;c.stroke()}
  }
  const bolts=[
    [31, .75,.21],[35.2,-.63,.19],[42.85,-.44,.15],[45.62,.65,.15],[50.19,.21,.23],[51.1,-.38,.22],[64,.78,.2],[73.35,-.73,.27]
  ];
  class World{
    constructor(parent,sky,reduced){
      this.view=document.createElement('canvas');this.view.setAttribute('aria-label','3D-Flug über den Fjord von Ikarus');
      parent.replaceChildren(this.view);this.ctx=this.view.getContext('2d',{alpha:false});
      this.sky=sky;this.hull=new Raster();this.sea=new Meer();this.quality=true;this.reduced=reduced;
      this.spray=Array.from({length:280},()=>[Math.random(),Math.random(),Math.random()]);
      this.sparks=[];this.resize();
    }
    resize(){
      const a=innerWidth,b=innerHeight;
      const ratio=Math.min(devicePixelRatio||1,Math.sqrt((this.quality?1400000:this.eco?387000:880000)/(a*b)),2);
      this.w=this.view.width=Math.round(a*ratio);this.h=this.view.height=Math.round(b*ratio);this.px=ratio;
    }
    project(x,y,d){
      const c=this.C,f=c.f/(d+c.d);
      return [c.ox+(x-c.x)*f,c.oy-(y-c.y)*f,f];
    }
    effect(type,g){
      const count=type==='crash'?125:type==='damage'?55:35;
      for(let i=0;i<count;i++){
        const a=Math.random()*TAU,r=(type==='hit'?5.8:1.75)*Math.sqrt(Math.random());
        this.sparks.push({x:g.x+Math.cos(a)*r,y:g.y+Math.sin(a)*r,a,r,speed:Math.random()*18+3,type,t:g.t,ttl:.16+Math.random()*.61});
      }
    }
    camera(g){
      const w=this.w,h=this.h,t=g.t,port=w/h<.84,red=this.reduced;
      const intro=red?0:1-ease(0.13,3.55,t);
      const flash=Math.max(0,1-(t-g.pulseTime)/1.20),power=Math.max(0,1-(t-g.hitTime)/.51);
      const shake=red?0:Math.pow(Math.max(0,1-(t-g.damageTime+g.endTime)/.7),2);
      const crash=g.status==='crash'?g.endTime:0;
      const gate=ease(76,80,t),storm=ease(24,32,t)*(1-ease(50,56,t))+.18*ease(58,72,t);
      const travel=g.z+g.endTime*(g.status==='crash'?30:42);
      const tilt=(red?0:g.roll*.087+.036*Math.sin(t*.68)*storm-intro*.122+shake*.074*Math.sin(t*56));
      const f=Math.min(h*.89,w*.98)*(1-(red?0:(flash*.055+power*.047+gate*.16)));
      const d=(port?22:19.2)-intro*(port?2.3:4.7)+crash*4;
      const x=g.x*(port?.78:.73)+intro*(port?-3.8:-6.9)+shake*.42*Math.sin(t*184);
      const y=g.y+(port?Math.min(11,4.35*h/w):5.7)+(15-g.y)*.234+intro*1.35+shake*.5*Math.sin(140*t);
      const ox=w*.5+intro*(port?-.13:-.16)*w,oy=h*(port?.405:.388)-h*.057*intro;
      this.C={w,h,x,y,ox,oy,d,f,t,tilt,storm,travel,port,red,gate,crash,flash,power,intro};
      this.C.sunX=ox+Math.max(w,h*1.47)*.028;
    }
    paint(g){
      this.camera(g);
      const c=this.ctx,C=this.C,{w,h,ox,oy,storm,tilt,gate,travel,port,intro,crash,power,flash}=C,t=g.t;
      c.globalAlpha=1;c.globalCompositeOperation='source-over';c.setTransform(1,0,0,1,0,0);
      c.fillStyle='#061521';c.fillRect(0,0,w,h);
      c.save();c.translate(w/2,h/2);c.rotate(tilt);c.scale(1+Math.abs(tilt)*.7,1+Math.abs(tilt)*.7);c.translate(-w/2,-h/2);
      const bw=Math.max(w*1.15,h*1.47),bh=bw*941/1672;
      if(this.sky.naturalWidth)c.drawImage(this.sky,ox-bw*.5,oy-bh*.557,bw,bh);
      else{const bg=c.createLinearGradient(0,0,0,oy);bg.addColorStop(0,'#1c253b');bg.addColorStop(1,'#ff9348');c.fillStyle=bg;c.fillRect(0,0,w,h)}
      this.sea.draw(c,C,g,this.quality,this.eco);
      if(storm>0){
        c.globalAlpha=storm*.65;c.fillStyle='#132444';c.globalCompositeOperation='multiply';c.fillRect(0,0,w,h);
        c.globalCompositeOperation='source-over';c.globalAlpha=storm*.25;c.fillStyle='#143360';c.fillRect(0,0,w,h);c.globalAlpha=1;
      }
      this.lightning(c,t);
      if(t<12||t>=50)flare(c,C.sunX,oy-h*.044,w*.42,h*.012,'#ff7b32',.23);
      if(t>=70)this.portal(c,g);
      if((t>17&&t<28)||(t>74&&t<80))this.carrier(c,g);
      this.wake(c,g);
      const near=next(g);
      for(let i=g.objects.length-1;i>=0;i--){
        const o=g.objects[i],d=o.z-travel;
        if(d>440||d<-C.d+2||o.broken)continue;
        if(o.kind==='ring')this.ring(c,o,g,d,near===o);
        else if(d>-2)this.mine(c,o,g,d);
      }
      if(near&&t>3.18&&g.status==='flight')this.guidance(c,near,g);
      if(crash<.84){
        const roll=g.roll+intro*.37-(crash?crash*5:0)+(C.red?0:Math.sin(t*2.15)*.024);
        const pitch=g.pitch-.032-intro*.09-crash*.65;
        const yaw=roll*.17+intro*.10;
        const pos=this.project(g.x,g.y,0);
        const lamps=this.hull.draw(c,this.hull.falke,C,g.x,g.y+Math.sin(t*3)*.06-crash*crash*12,0,pitch,yaw,roll);
        this.engines(c,lamps,1+power*.55+flash*.72,t);
        if(t-g.damageTime<.54&&crash<.15)flare(c,pos[0],pos[1],pos[2]*7,pos[2]*3,'#ff551f',.55*(1-(t-g.damageTime)/.54));
      }
      this.particles(c,g);c.restore();
      if(power>.01&&!this.reduced)this.glass(c,'#31eaff',power*.23);
      if(t-g.damageTime+g.endTime<.82)this.glass(c,'#ff341a',.74*(1-(t-g.damageTime+g.endTime)/.82));
      if(g.shield===1)this.glass(c,'#ff4221',.14+.078*Math.sin(t*5));
      if(g.status==='success'){
        this.warp(c,g);c.fillStyle='rgba(200,254,255,'+.9*Math.exp(-g.endTime*2.5)+')';c.fillRect(0,0,w,h);
      }
      if(g.status==='short'||crash>.7){c.fillStyle='rgba(35,4,0,'+clamp(g.endTime*.68,0,.7)+')';c.fillRect(0,0,w,h)}
      if(t<.5){c.fillStyle='rgba(1,6,9,'+(1-ease(0,.5,t))+')';c.fillRect(0,0,w,h)}
    }
    glass(c,col,amount){
      const {w,h}=this.C,g=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.2,w/2,h/2,Math.hypot(w,h)*.54);
      g.addColorStop(0,col+'00');g.addColorStop(.6,col+'1a');g.addColorStop(1,col);
      c.fillStyle=g;c.globalAlpha=amount;c.fillRect(0,0,w,h);c.globalAlpha=1;
    }
    lightning(c,t){
      if(this.reduced)return;
      const {w,h,oy}=this.C;
      for(const [when,x,d] of bolts){
        let s=t-when;if(s<0||s>d*2.6)continue;
        const strength=(1-s/(d*2.6))*(.6+.4*Math.cos(s*41));
        c.globalAlpha=strength;
        let X=w*(.5+x*.4),Y=-.1*h;
        flare(c,X,0,w*.5,h*.65,'#806aff',.43);
        for(let i=1;i<=29;i++){
          const a=X+w*(Math.sin(i*when*11)-x*.18)*.019,b=Y+(h*.1+oy)*.033;
          line(c,X,Y,a,b,'#7375ff77',this.px*6);line(c,X,Y,a,b,'#e1faff',this.px*1.5);
          X=a;Y=b;
        }
        c.globalAlpha=strength*.078;c.fillStyle='#b8d7ff';c.fillRect(0,0,w,h);c.globalAlpha=1;
      }
    }
    wake(c,g){
      const C=this.C,t=g.t;
      c.save();c.globalCompositeOperation='lighter';
      for(const [a,b,l] of this.spray){
        const k=a<.5?-1:1, d=(((b*234-C.travel)%234)+234)%234;
        const s=(a*2%1)*41+3.5;
        const y=l<.71?.05:C.y+(l-.85)*152;
        const [u,v,f]=this.project(s*k,y,d-14);
        if(u<0||u>C.w||v<0||v>C.h)continue;
        const q=Math.min(.59,(l<.71?.14:.093)*f/6)*ease(200,42,d);
        const len=this.reduced?.026:(.052+C.flash*.16+C.power*.12);
        c.globalAlpha=q;
        line(c,u,v,u+(u-C.ox)*len,v+(v-C.oy)*len,l<.71?'#8aa9ac':'#dfedfe',Math.max(1,f*.035));
      }
      c.restore();
    }
    ring(c,o,g,d,current){
      const [x,y,f]=this.project(o.x,o.y,d),r=o.r*f,C=this.C,k=this.px;
      if(r<=0||x+r*1.4<0||x-r*1.4>C.w||y+r*1.4<0||y-r*1.4>C.h)return;
      const good=Math.hypot(o.x-g.x,o.y-g.y)<=o.r;
      const col=o.caught?'#64ffe3':'#31eaff',hot=o.caught?'#b3ffea':'#e4fffe';
      c.save();c.globalAlpha=o.done?(o.caught?.91:.39):(current?1:.55)*(1-ease(240,430,d));
      const a=o.i*2+g.t*.18;
      // The rear face and front hub are projected at different depths.
      const [u,v,f2]=this.project(o.x,o.y,d+1.55);
      arc(c,u,v,o.r*f2*1.085,0,TAU,'#081622',Math.max(2,r*.204));
      arc(c,x,y,r*1.1,0,TAU,'#26384c',Math.max(2,r*.16));
      arc(c,x,y,r*1.167,0,TAU,'#aac1cc',Math.max(.7,r*.012));
      arc(c,x,y,r*1.065,0,TAU,'#040f18',Math.max(1,r*.14));
      arc(c,x,y,r*.972,0,TAU,'#1ac6ff23',Math.max(6,r*.21));
      arc(c,x,y,r*1.01,0,TAU,'#1be1ff85',Math.max(4,r*.10));
      arc(c,x,y,r,0,TAU,col,Math.max(2.4,r*.046));
      arc(c,x,y,r*.983,0,TAU,hot,Math.max(1.05,r*.014));
      const seg=r>32?12:6;
      for(let i=0;i<seg;i++){
        const beg=a+TAU*i/seg,end=beg+TAU/seg;
        arc(c,x,y,r*1.102,beg+.06,end-.045,i%2?'#576271':'#364457',r*.088);
        arc(c,x,y,r*1.102,beg+.085,end-.105,col,Math.max(1,r*.026));
        if(r>38){
          arc(c,x,y,r*1.16,beg-.027,beg+.028,'#192535',r*.15);
          if(i%3===0){
            const ax=x+Math.cos(beg)*r*1.13,ay=y+Math.sin(beg)*r*1.13;
            flare(c,ax,ay,r*.3,r*.24,col,.92);flare(c,ax,ay,r*.36,r*.024,col,.88);
          }
        }
      }
      if(current){
        const inner=c.createRadialGradient(x,y,0,x,y,r);inner.addColorStop(0,'#15dffc00');inner.addColorStop(.75,'#14eeff10');inner.addColorStop(1,'#29ffff61');
        c.fillStyle=inner;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
        const unit=clamp(r*.22,7*k,14*k);
        const aim=good?'#65ffc3':'#91f7ff';
        diamond(c,x,y,unit,'#10252bd0',3.3*k);diamond(c,x,y,unit,aim,1.9*k);
        if(good)diamond(c,x,y,unit*.62,'#55ffae',0,true);
        else disc(c,x,y,unit*.21,'white');
      }
      c.restore();
    }
    mine(c,o,g,d){
      if(d>280)return;
      const [x,y,f]=this.project(o.x,o.y,d),r=o.r*f,C=this.C;
      if(x<-r*2||x>C.w+r*2||y<-r*2||y>C.h+r*2)return;
      const a=(1-ease(185,280,d))*ease(-2,4,d);
      const spin=g.t*1.42+o.x;
      this.hull.draw(c,this.hull.mine,C,o.x,o.y,d,.11*Math.cos(spin),.15*Math.sin(spin),spin,1.14,a);
      c.save();c.globalAlpha=a;
      flare(c,x,y,r*1.44,r*1.44,'#ff2608',.52+.08*Math.sin(g.t*7));
      flare(c,x,y,r*1.4,r*.082,'#ff3a12',.84);
      disc(c,x,y,Math.max(1.45*this.px,r*.16),'#fff4cd');
      for(let i=0;i<3;i++){
        const u=TAU*i/3+spin;
        arc(c,x,y,r,u,u+1.5,'#400c12',Math.max(2.5,r*.089));
        arc(c,x,y,r,u,u+1.5,'#ff4629',Math.max(1.6,r*.056));
      }
      if(Math.hypot(o.x-g.x,o.y-g.y)<o.r&&d>0){
        arc(c,x,y,r*1.25,0,TAU,'#ff4924',2*this.px);
        const s=clamp(r*.5,10*this.px,27*this.px);
        c.fillStyle='#ff4026';c.font='700 '+(s*1.5)+'px Titel';c.textAlign='center';c.fillText('!',x,y-r*1.34);
      }
      c.restore();
    }
    guidance(c,o,g){
      const C=this.C,p=this.px;
      const d=o.z-C.travel;
      const [x,y,f]=this.project(g.x,g.y,d),[tx,ty]=this.project(o.x,o.y,d);
      const aligned=Math.hypot(o.x-g.x,o.y-g.y)<=o.r;
      const r=clamp(7.5*p,6,16),col=aligned?'#80ffb7':'white';
      if(!aligned){
        c.save();c.setLineDash([3*p,5*p]);line(c,x,y,tx,ty,'#ecffff99',p*1.35);c.restore();
      }
      for(const sign of [-1,1]){
        const a=x+sign*r*1.22;
        line(c,a,y,x+sign*r*2.7,y,'#031c2b9e',4*p);
        line(c,a,y,x+sign*r*2.7,y,col,1.9*p);
        line(c,a,y,a+sign*3*p,y-4*p,col,1.8*p);
      }
      if(!aligned){disc(c,x,y,3*p,'#182c32');disc(c,x,y,1.65*p,col)}
    }
    engines(c,lights,boost,t){
      for(const {pos:[x,y,f],tail:[u,v],r} of lights){
        const q=f*r;
        if(!isFinite(q)||q<.25)continue;
        c.save();c.globalCompositeOperation='lighter';
        const len=(4.65+.24*Math.sin(t*65+x*.1))*q*boost;
        c.translate(x,y);
        const angle=Math.atan2(v-y,u-x);
        c.rotate(angle);
        const grad=c.createLinearGradient(0,0,len*2.6,0);
        grad.addColorStop(0,'#b7ffff');grad.addColorStop(.21,'#2fdfffaa');grad.addColorStop(.64,'#248cfe38');grad.addColorStop(1,'#117aff00');
        c.fillStyle=grad;c.save();c.globalAlpha=.25;
        for(let i=0;i<5;i++){
          const base=q*(.62+i*.115),end=q*(.46+i*.62);
          c.beginPath();c.moveTo(0,-base);
          c.lineTo(len*2.6,-end);c.lineTo(len*2.6,end);c.lineTo(0,base);c.fill();
        }
        c.restore();
        flare(c,len*.76,0,len*.92,q*1.2,'#24beff',.63);
        flare(c,0,0,q*3.7,q*3.7,'#32cfff',.82);
        disc(c,0,0,q*.72,'#e1ffff');c.restore();
        flare(c,x,y,q*6.5,q*.13,'#48ceff',.88);
      }
    }
    carrier(c,g){
      const t=g.t,C=this.C,last=t>70;
      let x,y,d,yaw,roll,scale;
      if(!last){
        const k=(t-17)/11;
        d=320-36*(t-17);x=110-15*(t-17);y=56+5*k;roll=-.29;yaw=.71;scale=3.45;
        if(d<6)return;
      }else{
        const k=ease(75.35,79.7,t);
        x=-63+63*k;y=34-12*k;d=41+51*k;roll=.35*(1-k);yaw=-.51*(1-k);scale=1.55;
        if(g.hits>=g.limit&&t>79.3)return;
      }
      const lamps=this.hull.draw(c,this.hull.ferry,C,x,y,d,.025,yaw,roll,scale,.96);
      this.engines(c,lamps,1.2,t);
    }
    portal(c,g){
      const C=this.C,t=g.t,d=dist(80)-C.travel;if(d<-10)return;
      const [x,y,f]=this.project(0,19,d),r=24*f;
      const open=g.hits>=g.limit,col=open?'#52f6ff':'#ff6233';
      const k=ease(70,73,t);
      c.save();c.globalAlpha=k;
      arc(c,x,y,r*1.13,0,TAU,'#06101b',r*.32);
      arc(c,x,y,r*1.25,0,TAU,'#809097',r*.035);
      arc(c,x,y,r*.998,0,TAU,col,r*.028);
      for(let i=0;i<24;i++){
        const a=i/24*TAU+t*.088;
        arc(c,x,y,r*1.133,a+.012,a+.248,'#303a40',r*.187);
        arc(c,x,y,r*1.14,a+.036,a+.21,col,r*.027);
        if(i%3===0)flare(c,x+r*1.11*Math.cos(a),y+r*1.11*Math.sin(a),r*.48,r*.48,col,.82);
      }
      if(t>75){
        const gk=ease(75,78.5,t);
        const light=c.createRadialGradient(x,y,0,x,y,r);
        light.addColorStop(0,col+'05');light.addColorStop(.44,col+'52');light.addColorStop(.84,col+'9a');light.addColorStop(1,'#fff');
        c.globalAlpha=gk;c.fillStyle=light;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
        for(let i=0;i<35;i++){
          const a=t*.88+TAU*i/35,z=(t*.93+(i*.327)%1)%1;
          arc(c,x,y,r*(.28+z*.72),a,a+.9,col+'73',Math.max(1,2.7*z*this.px));
        }
        flare(c,x,y,r*gk,r*gk,col,.9);
      }
      c.restore();
    }
    warp(c,g){
      const {w,h}=this.C,et=g.endTime;
      const k=clamp(et/.36,0,1);
      const grad=c.createRadialGradient(.5*w,.44*h,0,.5*w,.44*h,.77*Math.max(w,h));
      grad.addColorStop(0,'#affbff');grad.addColorStop(.13,'#3eb6ef');grad.addColorStop(.44,'#174071');grad.addColorStop(1,'#030916');
      c.globalAlpha=k;c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(const [a,b,l] of this.spray){
        const p=TAU*a,q=Math.pow((b+et*1.3)%1,2),x=Math.cos(p)*w,y=Math.sin(p)*h;
        line(c,w*.5+x*q*.62,h*.44+y*q*.62,w*.5+x*q*1.22,h*.44+y*q*1.22,'#acffff88',l*q*6+.15);
      }
      c.globalAlpha=1;
      const pos=et*et*132;
      const lights=this.hull.draw(c,this.hull.falke,this.C,0,17+et*3,pos,.14,0,et*.46);
      this.engines(c,lights,3,g.t+et);
    }
    particles(c,g){
      const et=g.t+g.endTime;
      c.save();c.globalCompositeOperation='lighter';
      this.sparks=this.sparks.filter(a=>{
        const dt=et-a.t;if(dt>a.ttl)return false;
        const cs=Math.cos(a.a),sn=Math.sin(a.a),r=dt*a.speed;
        const [x,y,f]=this.project(a.x+cs*r,a.y+sn*r,-dt*9);
        c.globalAlpha=clamp(1-dt/a.ttl,0,1);
        line(c,x,y,x+cs*f*.89,y-sn*f*.89,a.type==='hit'?'#65feff':'#ffac40',Math.max(.7,f*.034));return true;
      });c.restore();
    }
  }
  host.World=World;
})(window);
