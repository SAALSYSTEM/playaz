// Normierte Stützpunkte [x,y,Millisekunden,neuerStrich]. Darstellung auf beliebigen Flächen.
export function paint(ctx,ink,until=Infinity,from=-Infinity){
  ctx.save();
  ctx.lineWidth=10;ctx.strokeStyle=ctx.fillStyle='#211c26';ctx.lineCap=ctx.lineJoin='round';
  let prev;
  ctx.beginPath();
  for(const [x,y,t,start] of ink){
    if(t>until)break;
    if(t<from)continue;
    if(start||!prev){ctx.moveTo(x,y);ctx.lineTo(x+.1,y)}
    else ctx.lineTo(x,y);
    prev=true;
  }
  ctx.stroke();ctx.restore();
}
export function display(canvas,ink,t=Infinity,from=-Infinity){
  const ctx=canvas.getContext('2d');
  ctx.save();ctx.scale(canvas.width/1000,canvas.height/1000);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,1000);
  paint(ctx,ink,t,from);ctx.restore();
}
export function replay(canvas,ink,button){
  const now=performance.now(),duration=ink.at(-1)[2];
  button.disabled=true;button.textContent='Läuft …';
  function tick(){
    if(!canvas.isConnected)return;
    const f=Math.min(1,(performance.now()-now)/3100);
    display(canvas,ink,duration*f);
    if(f<1)requestAnimationFrame(tick);
    else{button.disabled=false;button.textContent='▶ Replay'}
  }
  tick();
}
export function frame(canvas,ink,title,mode,f=1,intro=false){
  const ctx=canvas.getContext('2d');
  ctx.save();ctx.scale(canvas.width/720,canvas.height/1280);
  ctx.fillStyle='#fff8e6';ctx.fillRect(0,0,720,1280);
  ctx.fillStyle='#d5e7e6';
  for(let i=0;i<1280;i+=36){ctx.fillRect(i,0,2,1280);ctx.fillRect(0,i,720,2)}
  function write(txt,y,px,color='#1c1821',font='Fredoka'){
    ctx.fillStyle=color;ctx.font=`700 ${px}px "${font}",sans-serif`;
    ctx.textAlign='center';ctx.fillText(txt,360,y,650);
  }
  write('BLIND GEKRITZELT',133,59,'#1c1821','Bungee');
  write(mode+' · 15 Sekunden',210,36);
  write(title,296,55,'#c60957');
  ctx.fillStyle='#1c1821';ctx.fillRect(44,349,650,650);
  ctx.fillStyle='white';ctx.fillRect(32,337,650,650);
  ctx.strokeStyle='#1c1821';ctx.lineWidth=6;ctx.strokeRect(32,337,650,650);
  if(intro)write('Bereit?',685,90);
  else{
    ctx.save();ctx.translate(38,343);ctx.scale(.638,.638);
    paint(ctx,ink,ink.at(-1)[2]*f);ctx.restore();
  }
  ctx.fillStyle='#ffda25';ctx.fillRect(70,1051,580,80);
  write('Kannst du es besser?',1108,47);
  write('playsaal.com/spiele/blindgekritzelt',1208,32);
  ctx.restore();
}
export function videoType(){
  try{
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return '';
    return ['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';
  }catch{return ''}
}
export async function makeFile(ink,title,mode,video,progress){
  await document.fonts.ready;
  const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;
  if(!video){
    frame(canvas,ink,title,mode);
    const blob=await new Promise(r=>canvas.toBlob(r));
    if(!blob)throw Error('Bild konnte nicht erstellt werden.');
    return new File([blob],'Blind-gekritzelt.png',{type:'image/png'});
  }
  const mimeType=videoType();
  if(!mimeType)throw Error('Bitte das Bild teilen.');
  const stream=canvas.captureStream(25),chunks=[];
  let tick,timer,rec;
  try{
    rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:3500000});
    await new Promise((resolve,reject)=>{
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      rec.onerror=()=>reject(Error('Video nicht verfügbar.'));
      rec.onstop=resolve;
      frame(canvas,ink,title,mode,0,true);
      rec.start();
      const start=performance.now();
      tick=setInterval(()=>{
        const elapsed=performance.now()-start;
        progress(Math.min(100,Math.floor(elapsed/80)));
        frame(canvas,ink,title,mode,Math.max(0,Math.min(1,(elapsed-1900)/3200)),elapsed<1900);
        if(elapsed>=8000){clearInterval(tick);if(rec.state==='recording')rec.stop()}
      },40);
      timer=setTimeout(()=>reject(Error('Video nicht verfügbar.')),13000);
    });
    if(!chunks.length)throw Error('Keine Videodaten.');
    const mp4=mimeType.includes('mp4');
    return new File(chunks,['Blind-gekritzelt',mp4?'mp4':'webm'].join('.'),{type:mp4?'video/mp4':'video/webm'});
  }finally{
    clearInterval(tick);clearTimeout(timer);
    if(rec?.state==='recording')rec.stop();
    stream.getTracks().forEach(t=>t.stop());
  }
}
export async function shareFile(file){
  if(navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});return true}
    catch(e){if(e.name==='AbortError')return false}
  }
  const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return false;
}
