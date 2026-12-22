/* Music and effects share a single user-activated audio context. */
window.FlugAudio=class {
  constructor(){
    this.track=new Audio('/spiele/tiefflug/ikarus.mp3');this.track.preload='auto';
    this.enabled=true;this.live=false;
    try{this.enabled=localStorage.getItem('tiefflug.ton')!=='0'}catch{}
  }
  init(){
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      try{
        const c=this.ctx=new AC();
        this.mix=c.createGain();const limiter=c.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=5;
        this.mix.gain.value=this.enabled?.86:0;this.mix.connect(limiter);limiter.connect(c.destination);
        const src=c.createMediaElementSource(this.track);this.music=c.createGain();src.connect(this.music);this.music.connect(this.mix);this.music.gain.value=.62;
        this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
        const ar=this.noise.getChannelData(0);for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1;
        this.jet=c.createGain();this.jet.gain.value=0;this.enginePan=c.createStereoPanner?.()||c.createGain();
        this.jet.connect(this.enginePan);this.enginePan.connect(this.mix);
        const blower=c.createBufferSource();blower.buffer=this.noise;blower.loop=true;
        this.wind=c.createBiquadFilter();this.wind.type='bandpass';this.wind.frequency.value=700;this.wind.Q.value=.47;
        blower.connect(this.wind);this.wind.connect(this.jet);blower.start();
        this.turbines=[48,96,98,290].map((hz,i)=>{
          const o=c.createOscillator(),gain=c.createGain();o.frequency.value=hz;o.type=i===0?'triangle':'sine';
          gain.gain.value=[.43,.2,.17,.052][i];o.connect(gain);gain.connect(this.jet);o.start();return o;
        });
      }catch{this.ctx=null}
    }
    if(this.ctx?.state==='suspended'||this.ctx?.state==='interrupted')this.ctx.resume().catch(()=>{});
  }
  toggle(){
    this.enabled=!this.enabled;this.init();
    try{localStorage.setItem('tiefflug.ton',this.enabled?'1':'0')}catch{}
    if(this.mix)this.mix.gain.setTargetAtTime(this.enabled?.86:0,this.ctx.currentTime,.017);
    else this.track.muted=!this.enabled;
    if(this.enabled)this.tone(550,830,.13,.09);
  }
  pan(node,v){
    if(!v||!this.ctx.createStereoPanner){node.connect(this.mix);return}
    const p=this.ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,v));node.connect(p);p.connect(this.mix);
  }
  tone(hz,end,len,vol,delay=0,pan=0,wave='sine'){
    const c=this.ctx;if(!c||!this.enabled)return;
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;
    o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g);this.pan(g,pan);o.start(t);o.stop(t+len+.01);
  }
  air(f1,f2,len,vol,pan=0,delay=0){
    const c=this.ctx;if(!c||!this.enabled)return;
    const n=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter(),t=c.currentTime+delay;
    n.buffer=this.noise;n.loop=true;f.type='bandpass';f.Q.value=.85;
    f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+len);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.07,len*.11));g.gain.exponentialRampToValueAtTime(.0001,t+len);
    n.connect(f);f.connect(g);this.pan(g,pan);n.start(t,Math.random());n.stop(t+len+.01);
  }
  start(time=0){
    this.init();this.live=true;this.track.currentTime=time;
    if(!this.ctx){this.track.muted=!this.enabled;this.track.volume=.64}
    if(this.music)this.music.gain.setTargetAtTime(.60,this.ctx.currentTime,.012);
    this.track.play().catch(()=>{});
    if(!time){this.air(100,1850,3.8,1);this.tone(37,130,3.3,.28);this.tone(147,73,1.9,.26)}
  }
  pause(){
    this.live=false;this.track.pause();
    if(this.jet)this.jet.gain.setTargetAtTime(0,this.ctx.currentTime,.025);
  }
  tick(g){
    if(!this.live)return;
    const t=g.t,rate=1+t*.006,b=Math.min(1,Math.abs(g.roll)),rush=Math.max(0,1-(t-g.pulseTime)/1.2);
    if(this.ctx&&this.jet){
      const n=this.ctx.currentTime;
      this.jet.gain.setTargetAtTime((.127+.088*b+.14*rush+.043*t/80)*Math.min(1,t/2),n,.08);
      this.wind.frequency.setTargetAtTime(585*rate+b*620+rush*1140,n,.06);
      if(this.enginePan.pan)this.enginePan.pan.setTargetAtTime(-g.roll*.7,n,.08);
      this.turbines.forEach((v,i)=>v.frequency.setTargetAtTime([48,96,98,290][i]*(rate+.32*rush+.06*b),n,.13));
    }
    if(this.track.readyState>2&&!this.track.paused&&Math.abs(t-this.track.currentTime)>.5&&t<79)this.track.currentTime=t;
  }
  cue(e,g,d={}){
    const p=d.o?Math.max(-1,Math.min(1,(d.o.x-g.x)/12)):0;
    if(e==='hit'){
      const h=[587.33,698.46,880,1046.5,1174.66,1396.91][(g.combo-1)%6];
      this.air(2480,240,.62,.44);this.tone(165,48,.43,.36);
      this.tone(h,h*1.001,.62,.152,0,p);this.tone(h*1.5,h*1.5,.62,.085,.082,-p);
      if(d.center)this.tone(h*2,h*2,.51,.048,.12,p);
      if(g.combo%3===0){this.air(240,2450,1.25,.48);this.tone(55,185,1.14,.23)}
    }else if(e==='miss'){this.air(1000,250,.49,.19,p);this.tone(155,113,.39,.082,0,p)}
    else if(e==='damage'||e==='crash'){
      this.air(2000,53,1.75,1.35);this.tone(161,30,1.3,.54,0,0,'triangle');
      if(e==='damage')for(let i=0;i<2;i++)this.tone(527,405,.26,.13,.14+i*.19,0,'triangle');
    }else if(e==='pass'||e==='close'){this.air(870,115,.53,e==='close'?.58:.19,p)}
    else if(e==='success'){
      this.air(4000,95,2.4,.74);[146.83,220,293.66,349.23,440,587.33].forEach((v,i)=>this.tone(v,v,2.35,.14,i*.1));
    }else if(e==='short'){this.air(1600,70,2.5,.79);this.tone(100,26,2.2,.36)}
    else if(e==='thunder'){this.air(320,52,2.9,1.5,-.4);this.tone(61,33,1.54,.36)}
    else if(e==='ship'){this.air(182,780,3.3,.91,.72);this.tone(121,49,3.5,.23,0,.4,'triangle')}
    else if(e==='gate'){this.air(285,2250,2.6,.89);this.tone(51,296,2.5,.26)}
  }
};
