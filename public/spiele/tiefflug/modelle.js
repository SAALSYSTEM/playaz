/* Real triangular spacecraft models. Coordinates: X starboard, Y up, Z aft.
   A small z-buffer keeps the silhouettes and self-occlusion correct on browsers without WebGL. */
(function(host){
  "use strict";
  const TAU=2*Math.PI;
  const white=0xe6e1d7,gray=0x9ca5a9,ink=0x121e29,frame=0x394550,slate=0x697580,
        hot=0xff5210,black=0x080e14,glass=0x143244,glow=0x104eaff,amber=0x1ffaa38;
  class Hull{
    constructor(){this.xyz=[];this.mat=[];this.emit=[];this.v=1}
    tri(a,b,c,m){this.xyz.push(...a,...b,...c);this.mat.push(m)}
    face(a,b,c,d,m){this.tri(a,b,c,m);this.tri(c,d,a,m)}
    tube(x,y,rows,n=12){
      let prev=null;
      rows.forEach(([z,w,h,c,cy=0],ri)=>{
        const cur=[];
        for(let i=0;i<n;i++){
          const a=(i+.5)*TAU/n;
          cur.push([x+w*Math.sin(a),y+cy+h*Math.cos(a),z]);
        }
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          this.face(prev[i],cur[i],cur[j],prev[j],Array.isArray(c)?c[i%c.length]:c);
        }
        if(ri===0||ri===rows.length-1)for(let i=1;i<n-1;i++)this.tri(cur[0],cur[i],cur[i+1],Array.isArray(c)?c[0]:c);
        prev=cur;
      });
    }
    box(x,y,z,w,h,d,m,top=m){
      const p=(a,b,c)=>[x+w*a/2,y+h*b/2,z+d*c/2];
      for(const i of [-1,1]){
        this.face(p(-1,i,-1),p(1,i,-1),p(1,i,1),p(-1,i,1),i===1?top:m);
        this.face(p(i,1,-1),p(i,-1,-1),p(i,-1,1),p(i,1,1),m);
        this.face(p(-1,-1,i),p(1,-1,i),p(1,1,i),p(-1,1,i),m);
      }
    }
    finish(){
      const mesh=new THREE.BufferGeometry();
      mesh.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
      mesh.computeVertexNormals();mesh.computeBoundingSphere();
      this.mesh=mesh;this.p=mesh.attributes.position.array;this.n=mesh.attributes.normal.array;
      this.xy=new Float32Array(this.p.length);
      this.rot=new THREE.Matrix4();this.euler=new THREE.Euler(0,0,0,'YXZ');
      return this;
    }
  }
  function falke(){
    const m=new Hull();
    m.tube(0,0,[[-5.65,.045,.045,ink],[-5.22,.19,.16,black],[-4.86,.28,.22,hot],[-3.4,.59,.42,white],[-1.85,.88,.55,white],
      [-1.76,.91,.55,frame],[-.7,1.14,.67,gray],[1.65,1.05,.74,white],[2.5,.9,.68,slate],[2.7,.78,.62,ink],[3.3,.73,.61,frame],[3.5,.64,.53,black]],10);
    // Glazed cockpit, raised central spine and intake.
    m.tube(0,.27,[[-4.16,.06,.12,ink],[-3.32,.42,.51,glass],[-2.65,.53,.76,0x194358],[-2.59,.55,.77,0xee912f],[-2.51,.55,.77,ink],[-1.28,.58,.73,0x102e42],[-1.18,.59,.72,slate],[-.48,.61,.62,white],[.5,.52,.56,white],[.58,.53,.53,frame],[1.74,.47,.51,gray],[2.42,.34,.47,white]],12);
    m.box(0,.817,1.11,.22,.036,1.15,hot);
    for(let i=0;i<6;i++)m.box(0,.71,2.38+i*.127,1.15-i*.04,.067,.078,black,slate);
    m.box(0,.07,3.54,.95,.53,.1,frame);
    m.box(0,.08,3.599,.77,.34,.06,black);
    m.box(0,.11,3.637,.35,.045,.02,glow);
    for(const s of [-1,1]){
      const wing=(u,v,h=0)=>[s*(.78+u*4.52),.2-.44*u-.065*v+h, -2.94+u*5.05+v*(5.03-u*4.24)+(v>.98?.12*(1-u):0)];
      const panel=(a,b,c,d,h,col)=>m.face(wing(a,c,h),wing(b,c,h),wing(b,d,h),wing(a,d,h),col);
      for(const [a,b,col] of [[0,.212,gray],[.212,.238,ink],[.238,.274,hot],[.274,.432,white],[.432,.437,slate],[.437,.6,0xcacbc6],[.6,.608,frame],[.608,.708,white],[.708,.763,hot],[.763,.816,white],[.816,.979,hot],[.979,1,ink]]){
        panel(a,b,0,1,-.17,frame);
        panel(a,b,0,.066,.002,slate);panel(a,b,.066,.75,0,col);panel(a,b,.75,.765,0,ink);
        panel(a,b,.765,.948,0,col);panel(a,b,.948,1,0,frame);
        m.face(wing(a,1),wing(b,1),wing(b,1,-.17),wing(a,1,-.17),black);
        m.face(wing(a,0),wing(b,0),wing(b,0,-.17),wing(a,0,-.17),frame);
      }
      panel(.38,.57,.45,.695,.012,ink);
      for(let j=0;j<5;j++)panel(.39,.56,.47+.043*j,.496+.043*j,.02,slate);
      for(let j=0;j<9;j++)panel(.32+j*.065,.327+j*.065,.78,.8,.022,black);
      for(let j=0;j<3;j++)panel(.627,.68,.39+.06*j,.42+.06*j,.012,frame);
      for(let j=0;j<2;j++)panel(.281+j*.55,.348+j*.55,.981,1.01,.024,amber);
      m.face(wing(1,0),wing(1,1),wing(1,1,-.17),wing(1,0,-.17),black);
      m.tube(s*5.23,-.27,[[2.15,.048,.045,gray],[2.58,.083,.086,black],[2.96,.07,.07,hot],[3.04,.05,.05,amber]],6);
      // Double-walled, canted tails.
      const fin=(a,v,b=0)=>[s*(1.55+a*.79+b),.37+a*1.98,-.25+a*2.69+v*(3.28-2.37*a)];
      for(const r of [-1,1]){
        const edge=r*.063;
        for(const [a,b,col] of [[0,.16,ink],[.16,.29,frame],[.29,.34,hot],[.34,.73,white],[.73,.79,ink],[.79,.977,hot],[.977,1,slate]]){
          m.face(fin(a,0,edge),fin(a,1,edge),fin(b,1,edge),fin(b,0,edge),col);
          m.face(fin(a,1,-.064),fin(a,1,.064),fin(b,1,.064),fin(b,1,-.064),col===hot?hot:slate);
        }
        for(const j of [0,1,2])m.face(fin(.49,.24+j*.16,r*.068),fin(.64,.24+j*.16,r*.068),fin(.64,.33+j*.16,r*.068),fin(.49,.33+j*.16,r*.068),frame);
      }
      m.face(fin(1,0,.063),fin(1,0,-.063),fin(1,1,-.063),fin(1,1,.063),gray);
      const x=s*1.29;
      m.tube(x,.02,[[-2.85,.24,.25,ink],[-2.52,.42,.43,gray],[-2.47,.45,.44,ink],[-1.67,.59,.53,white],[-1.52,.64,.57,hot],[-.32,.7,.66,white],[-.25,.72,.69,frame],[.45,.76,.72,gray],[.57,.79,.74,hot],[1.63,.8,.74,white],[1.74,.81,.76,slate],[2.22,.84,.77,[gray,slate,gray,frame]],[2.28,.82,.75,black],[2.59,.8,.73,frame],[2.73,.79,.73,ink],[3.13,.77,.71,[frame,ink,slate,ink]],[3.19,.79,.73,gray],[3.46,.74,.7,ink],[3.55,.72,.68,slate],[3.71,.66,.64,[ink,frame]],[3.78,.57,.55,black],[3.81,.49,.48,glow],[3.85,.45,.44,0x1ceffff]],16);
      m.emit.push([x,.02,3.89,.44]);
      for(let j=0;j<5;j++)m.box(x,.735,.71+j*.14,.38,.045,.095,frame,ink);
      m.box(s*.66,.697,1.69,.105,.08,1.84,slate,0xb6b9b7);
      m.box(s*.48,.18,3.57,.05,.35,.066,amber);
    }
    return m.finish();
  }
  function ferry(){
    const m=new Hull();
    m.tube(0,0,[[-11,1,1,ink],[-9,2,1.7,white],[-7,2.4,1.8,hot],[-3,2.5,2,gray],[3,2.6,2.1,frame],[6,2.45,2,gray],[7,2,1.68,ink]],8);
    m.box(0,2,-4,3.8,1.4,5,ink,white);
    for(let i=0;i<9;i++)m.box(0,1.9,-1+i*.7,3.6,.85,.58,slate,gray);
    for(const s of [-1,1]){
      m.box(s*3,0,1,2,1.3,12,slate,white);
      for(let j=0;j<9;j++){
        m.box(s*2.55,-.26,-6+j*1.35,1.1,2.84,1.16,frame,j%3===0?hot:gray);
        m.box(s*3.13,.4,-6+j*1.35,.04,.22,.58,amber);
      }
      for(let j=0;j<3;j++)m.box(s*(2.5+j*1.2),.36,3+j*1.6,1.96,.76,5.9,slate,gray);
      for(const x of [1.32,4.6]){
        m.tube(s*x,0,[[2,.72,.76,gray],[4,1.15,1.22,slate],[5,1.14,1.21,hot],[7,1,1.05,ink],[7.3,1,1,slate],[7.8,.87,.91,frame],[8,.66,.66,glow]],10);
        m.emit.push([s*x,0,8.05,.6]);
      }
    }return m.finish();
  }
  function mine(){
    const m=new Hull();
    m.tube(0,0,[[-1.8,1,1,frame],[-1.15,1.89,1.89,slate],[.19,2.03,2.03,ink],[.94,1.74,1.74,[ink,0x8e2010]],[1.1,1.58,1.58,0x1ff2e09],[1.55,1.25,1.25,black],[1.75,.88,.88,0x1ff2b08],[1.96,.58,.58,0x1ffecd9]],12);
    for(let i=0;i<6;i++){
      const p=(r,t,z)=>[Math.cos(t+i*TAU/6)*r,Math.sin(t+i*TAU/6)*r,z];
      m.face(p(1.61,-.37,.6),p(3.4,-.085,.94),p(3.4,.085,.94),p(1.61,.37,.6),frame);
      m.face(p(1.7,-.37,.6),p(3.4,-.085,.94),p(3.6,0,-.4),p(1.59,-.34,-.68),ink);
      m.face(p(2.94,-.106,.94),p(3.42,-.082,.98),p(3.42,.082,.98),p(2.94,.106,.94),0x1ff3d13);
    }return m.finish();
  }
  // Rasterize only the on-screen bounding rectangle. Perspective-correct inverse depth for every pixel.
  class Raster{
    constructor(){
      this.can=document.createElement('canvas');this.c=this.can.getContext('2d');
      this.falke=falke();this.ferry=ferry();this.mine=mine();this.alloc(640,350);
    }
    alloc(w,h){
      this.w=this.can.width=w;this.h=this.can.height=h;
      this.img=this.c.createImageData(w,h);this.rgba=new Uint32Array(this.img.data.buffer);
      this.depth=new Float32Array(w*h);
    }
    draw(ctx,model,C,x,y,d,pitch,yaw,roll,scale=1,alpha=1){
      const {p,n,xy,mat,rot,euler}=model;
      const R=rot.makeRotationFromEuler(euler.set(pitch,yaw,roll)).elements;
      const X=x-C.x,Y=y-C.y,Z=d+C.d,F=C.f;
      let minx=1e7,maxx=-1e7,miny=1e7,maxy=-1e7;
      for(let i=0;i<p.length;i+=3){
        const a=p[i],b=p[i+1],c=p[i+2];
        const w=1/(Z-scale*(R[2]*a+R[6]*b+R[10]*c));
        if(w<0)return [];
        const u=(X+scale*(R[0]*a+R[4]*b+R[8]*c))*F*w,v=-(Y+scale*(R[1]*a+R[5]*b+R[9]*c))*F*w;
        xy[i]=u;xy[i+1]=v;xy[i+2]=w;
        minx=Math.min(minx,u);miny=Math.min(miny,v);maxx=Math.max(maxx,u);maxy=Math.max(maxy,v);
      }
      if(maxx<-C.ox||maxy<-C.oy||minx>C.w-C.ox||miny>C.h-C.oy)return [];
      const S=Math.min(model===this.falke?1.52:1.04,(model===this.falke?775:470)/(maxx-minx+1),540/(maxy-miny+1));
      const w=Math.ceil((maxx-minx)*S)+3,h=Math.ceil((maxy-miny)*S)+3;
      if(w>this.w||h>this.h)this.alloc(Math.max(w,this.w),Math.max(h,this.h));
      const stride=this.w,z=this.depth,pix=this.rgba;
      pix.fill(0,0,h*stride);z.fill(0,0,h*stride);
      for(let i=0,j=0;i<p.length;i+=9,j++){
        const ax=(xy[i]-minx)*S+1,ay=(xy[i+1]-miny)*S+1,az=xy[i+2],
              bx=(xy[i+3]-minx)*S+1,by=(xy[i+4]-miny)*S+1,bz=xy[i+5],
              cx=(xy[i+6]-minx)*S+1,cy=(xy[i+7]-miny)*S+1,cz=xy[i+8];
        const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
        if(Math.abs(area)<.025)continue;
        const l=Math.ceil(Math.min(ax,bx,cx)),r=Math.floor(Math.max(ax,bx,cx)),
              t=Math.ceil(Math.min(ay,by,cy)),b=Math.floor(Math.max(ay,by,cy));
        if(r<l||b<t)continue;
        const c=mat[j];let color=c;
        if(c<=0xffffff){
          const sign=area>0?-1:1;
          const nx=(R[0]*n[i]+R[4]*n[i+1]+R[8]*n[i+2])*sign,
                ny=(R[1]*n[i]+R[5]*n[i+1]+R[9]*n[i+2])*sign,
                nz=(R[2]*n[i]+R[6]*n[i+1]+R[10]*n[i+2])*sign;
          const warm=Math.max(0,.36*nx+.61*ny-.71*nz),
                sky=Math.max(0,.9*ny-.34*nx+.25*nz),shine=Math.pow(Math.max(0,ny*.935+nx*.31+nz*.16),13);
          const edge=Math.pow(1-Math.min(1,Math.abs(nz-ny*ay/F-nx*ax/F)),4);
          const L=.24+.39*sky+.59*warm;
          const v1=Math.min(255,(c>>16)*L+warm*38+shine*130+edge*14)|0;
          const v2=Math.min(255,((c>>8)&255)*(.96*L+.016)+shine*76+edge*11+6)|0;
          const v3=Math.min(255,(c&255)*(.86*L+sky*.12+.066)+shine*38+edge*13+11)|0;
          color=v1<<16|v2<<8|v3;
        }
        const rgba=0xff000000|((color&255)<<16)|(color&65280)|((color>>16)&255);
        const u=ey/area,v=-ex/area,k=-dy/area,q=dx/area;
        for(let yy=t;yy<=b;yy++){
          let A=(l-ax)*u+(yy-ay)*v,B=(l-ax)*k+(yy-ay)*q;
          for(let xx=l,o=yy*stride+l;xx<=r;xx++,o++,A+=u,B+=k){
            if(A<-.00001||B<-.00001||A+B>1.00001)continue;
            const inv=az+(bz-az)*A+(cz-az)*B;
            if(inv>=z[o]){z[o]=inv;pix[o]=rgba}
          }
        }
      }
      this.c.putImageData(this.img,0,0,0,0,w,h);
      ctx.globalAlpha=alpha;
      ctx.drawImage(this.can,0,0,w,h,C.ox+minx-1/S,C.oy+miny-1/S,w/S,h/S);
      ctx.globalAlpha=1;
      const pt=(a,b,c)=>{
        const f=F/(Z-scale*(R[2]*a+R[6]*b+R[10]*c));
        return [C.ox+(X+scale*(R[0]*a+R[4]*b+R[8]*c))*f,C.oy-(Y+scale*(R[1]*a+R[5]*b+R[9]*c))*f,f*scale];
      };
      return model.emit.map(([a,b,c,r])=>({pos:pt(a,b,c),tail:pt(a,b-.12,c+5.4),r}));
    }
  }
  host.Raster=Raster;
})(window);
