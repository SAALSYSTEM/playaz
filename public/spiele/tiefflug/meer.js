/* Voxel-space terrain. Cast the 3-D heightfield from near to far, retaining the
   upper silhouette for each column. The sea uses rays intersecting y=0. */
(function(host){
  "use strict";
  const {ease,clamp}=Ikarus;
  function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  const N=512,M=1024,rand=rng(621015);
  const noise=new Float32Array(65536);
  for(let i=0;i<noise.length;i++)noise[i]=rand()*2-1;
  function n(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,
      a=(j&255)*256,b=((j+1)&255)*256,c=i&255,d=(i+1)&255;
    return (noise[a+c]*(1-u)+noise[a+d]*u)*(1-v)+(noise[b+c]*(1-u)+noise[b+d]*u)*v;
  }
  class Meer{
    constructor(){
      this.can=document.createElement('canvas');this.c=this.can.getContext('2d');
      this.terrain=new Float32Array(N*M);
      this.shade=new Float32Array(N*M);
      const H=this.terrain,L=this.shade;
      for(let j=0;j<M;j++){
        for(const s of [-1,1]){
          const z=j;const off=(s+1)*36;
          const coast=30+9*(1+n(off,z/32))+28*(1+n(off,z/128))+5*n(off,z/8);
          const base=46+39*n(off+40,z/64)+15*n(off+48,z/32);
          for(let k=1;k<255;k++){
            const i=j*N+256+s*k;
            const x=k+off,d=k-coast;
            if(d<-19)continue;
            const a=n(x/32,z/32),b=n(x/16,z/16),c=n(x/8,z/8),e=n(x/4,z/4),f=n(x/2,z/2);
            const ridges=32*a+18*b+10*c+6*e+3*f;
            const detail=3*(rand()-.5)+Math.max(0,1-Math.abs(b)*2)*5;
            const h=Math.max(0,(base+ridges*1.35+detail)*ease(-9,55,d+12*a+9*b)+Math.min(15,Math.max(0,d*.25))+2.6*n(x,z));
            H[i]=d<-8?0:h;
          }
        }
      }
      for(let j=0;j<M;j++)for(let k=1;k<N-1;k++){
        const i=j*N+k,dh=H[i+1]-H[i-1],dz=H[((j+1)&1023)*N+k]-H[((j-1)&1023)*N+k];
        const shade=(.48*dh-1.6*dz+1.15)/Math.sqrt(dh*dh+dz*dz+6);
        L[i]=(.36+rand()*.45)*clamp(shade*.5+.32,0,1)*clamp(.17+H[i]*.018,.16,1);
      }
      // Directional wavelets. Independent scales and phases keep the specular streak moving.
      this.wav=new Float32Array(256*256);
      for(let j=0;j<256;j++)for(let k=0;k<256;k++){
        const noiseWave=(x,y)=>n(x/8,y/4)*.68+n(x/4,y/2)*.34+n(x/2,y)*.19;
        const u=ease(206,256,k),v=ease(211,256,j);
        const first=noiseWave(k,j)*(1-u)+noiseWave(k-256,j)*u;
        const last=noiseWave(k,j-256)*(1-u)+noiseWave(k-256,j-256)*u;
        this.wav[j*256+k]=first*(1-v)+last*v+rand()*.078;
      }
    }
    resize(w,h){
      this.w=this.can.width=w;this.h=this.can.height=h;
      this.pixels=this.c.createImageData(w,h);this.rgba=new Uint32Array(this.pixels.data.buffer);
      this.edge=new Int32Array(w);
    }
    draw(ctx,C,g,quality,eco){
      const size=Math.min(1,Math.sqrt((quality?490000:eco?119000:248000)/(C.w*C.h)));
      const w=Math.ceil(C.w*size),h=Math.ceil(C.h*size);
      if(this.w!==w||this.h!==h)this.resize(w,h);
      const F=C.f*size,ox=C.ox*size,oy=C.oy*size,sea=oy|0;
      const col=this.rgba,ed=this.edge,sw=this.wav,t=g.t,st=C.storm;
      const sunX=C.sunX*size;
      const z=C.travel-C.d;
      col.fill(0,0,(sea+1)*w);
      for(let j=sea+1;j<h;j++){
        const slope=(j-oy)/F,d=C.y/slope,step=d/F;
        const row=(Math.floor((z+d+t*1.8)*3)&255)*256;
        const row2=(Math.floor((z+d-t*2.7)*1.61)&255)*256;
        const fog=1-ease(65,480,d),opacity=(255*ease(3,62,j-sea))|0;
        const jx=Math.abs(n(32,d))*.1;
        const inv=1/(14+F*(.037+slope*.16));
        const start=(C.x-ox*step);
        for(let i=0,p=j*w;i<w;i++,p++){
          const wx=start+i*step;
          const u=sw[row+(Math.floor(wx*2.35+t*3)&255)],v=sw[row2+(Math.floor(wx*.86-t*1.8)&255)];
          const a=u+v*.74;
          const dx=(i-sunX)*inv+v+.25*u;
          const spec=(.96+.64*(1-fog))*(.2+.65*Math.max(0,a+.55)+Math.max(0,u+.14)*.46)/(1+dx*dx);
          const side=.46+.54/(1+.00105*wx*wx);
          const gold=spec*side*(1-st*.62),ambient=clamp((.55+.53*u+.37*v)*side+.12,0,1.3);
          const foam=Math.max(0,a-1.04)*126;
          const haze=(1-fog)*(.74+jx);
          const r=Math.min(255,2+ambient*9+gold*238+foam*1.05+haze*117)|0;
          const gr=Math.min(255,12+ambient*49+gold*(86+Math.max(0,gold-.54)*72)+foam+haze*44)|0;
          const b=Math.min(255,19+ambient*52+gold*39+foam+haze*30+st*14)|0;
          col[p]=(opacity<<24)|(b<<16)|(gr<<8)|r;
        }
      }
      const H=this.terrain,L=this.shade;
      ed.fill(h);
      const widen=1+ease(20,27,t)*.45-ease(30,36,t)*.58+ease(48,55,t)*.72+ease(71,79,t)*1.6;
      const rise=1+ease(26,35,t)*.75-ease(46,56,t)*1.0;
      const tint=1-st*.61;
      let d=9;
      while(d<495){
        const scale=F/d,ds=1/scale/widen,x0=C.x/widen-ox*ds+256;
        const row=(Math.floor((z+d)/1.52)&1023)*N;
        const seaY=Math.min(h,Math.round(oy+C.y*scale));
        const opacity=Math.round(255*(1-ease(280,490,d)))<<24;
        const fog=ease(4,395,d),glow=fog*tint;
        const r0=4+fog*58+glow*71,g0=13+fog*65+glow*11,b0=21+fog*82-glow*32;
        const strength=(1-fog*.65)*tint;
        let lo=clamp(Math.round((2-x0)/ds),0,w),hi=clamp(Math.round((509-x0)/ds),0,w);
        const midl=(232-x0)/ds|0,midr=(279-x0)/ds|0;
        for(let i=lo;i<hi;i++){
          if(i>=midl&&i<midr){i=midr-1;continue}
          if(ed[i]<1)continue;
          const x=x0+i*ds,k=x|0,zp=row+k;
          const elev=(H[zp]+(H[zp+1]-H[zp])*(x-k))*rise;
          if(elev<.25)continue;
          const y=Math.max(0,Math.floor(oy+(C.y-elev)*scale));
          const end=Math.min(ed[i],seaY);
          if(y>=end)continue;
          const frost=clamp(1-elev/17,0,1)*(.18+fog)*.92;
          const light=L[zp]*strength,rim=light*light*light;
          const r=Math.min(255,r0+rim*182+light*25+frost*65)|0,
                a=Math.min(255,g0+rim*58+light*30+frost*68)|0,b=Math.min(255,b0+light*36+frost*81)|0;
          const co=opacity|(b<<16)|(a<<8)|r;
          for(let o=y*w+i,stop=end*w+i;o<stop;o+=w)col[o]=co;
          if(ed[i]>=seaY&&seaY<h-1&&elev<5&&d<245){
            const foam=Math.min(121,(25+45*L[zp]+12*elev*(1-fog)))|0;
            col[seaY*w+i]=0xff000000|((foam+24)<<16)|((foam+12)<<8)|foam;
          }
          ed[i]=y;
        }
        d+=Math.max(.93,d*(quality?.019:.028));
      }
      this.c.putImageData(this.pixels,0,0);ctx.drawImage(this.can,0,0,C.w,C.h);
    }
  }
  host.Meer=Meer;
})(window);
