const api='/api/blitzduell/';
export async function post(op,data){
  const res=await fetch(api+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(8500)});
  const body=await res.json();
  if(!res.ok)throw Object.assign(Error(body.error||'Bitte nochmals versuchen.'),{status:res.status});
  return body;
}

// Zeitbasis aus dem schnellsten der letzten acht Pings. Die Wertung läuft nur auf dem Server.
export class Channel{
  constructor(access,render,status,quit){
    Object.assign(this,{access,render,status,quit,tries:0,samples:[],offset:0,stamp:0,last:0});
    this.connect();
  }
  now(){return Date.now()+this.offset}
  update(data,sent){
    if(this.closed||data.now<this.stamp)return;
    const time=Date.now();
    if(sent){
      const rtt=time-sent;
      this.samples.push({rtt,offset:data.now-time+rtt/2});
      if(this.samples.length>8)this.samples.shift();
      this.offset=this.samples.reduce((a,b)=>a.rtt<=b.rtt?a:b).offset;
    }else if(!this.stamp)this.offset=data.now-time;
    this.last=time;this.stamp=data.now;
    if(data.phase==='closed')return this.end('Das Duell wurde beendet.');
    this.status(this.http?'Verbunden · HTTPS':'Live · verbunden');
    this.render(data);
  }
  connect(){
    if(this.closed)return;
    this.status(this.tries?'Verbinde erneut …':'Verbinde …');
    const url=new URL(api+'ws',location.origin);
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    url.searchParams.set('code',this.access.code);
    let ws;
    try{ws=this.socket=new WebSocket(url)}catch{return this.fallback()}
    const started=Date.now();
    let joined=false;
    const check=setInterval(()=>{
      if(this.closed||ws!==this.socket){clearInterval(check);return}
      if(Date.now()-(joined?this.last:started)> (joined?8500:4300)){ws.close();return}
      if(joined)this.send({type:'ping',echo:Date.now()});
    },2100);
    ws.onopen=()=>ws.send(JSON.stringify({type:'hello',secret:this.access.secret,echo:Date.now()}));
    ws.onmessage=e=>{
      if(this.closed||ws!==this.socket)return;
      const data=JSON.parse(e.data);
      if(data.probe){this.send({type:'ack',nonce:data.probe});return}
      joined=true;this.tries=0;
      this.update(data,data.echo);
    };
    ws.onclose=e=>{
      clearInterval(check);
      if(this.closed||ws!==this.socket)return;
      if(e.code===4001)return this.end('Dieser Platz ist in einem anderen Tab geöffnet.',false);
      if([4003,4004].includes(e.code))return this.end('Der Raum ist nicht mehr verfügbar.');
      this.status('Verbinde erneut …');
      if(++this.tries>=2)this.fallback();
      else this.retry=setTimeout(()=>this.connect(),650);
    };
  }
  fallback(){
    if(this.closed)return;
    this.http=true;
    const poll=async()=>{
      if(this.closed)return;
      if(!this.pending)await this.pull({type:'ping'});
      this.retry=setTimeout(poll,this.phase==='play'?300:1100);
    };
    poll();
  }
  async pull(msg){
    const time=Date.now();
    this.pending=(this.pending||0)+1;
    try{
      const data=await post('sync',{...this.access,msg});
      this.phase=data.phase;this.update(data,time);
    }catch(e){
      if(e.status===404||e.status===403)this.end('Raum beendet oder Zugang abgelaufen.');
      else if(!this.closed)this.status('Verbinde erneut …');
    }finally{this.pending--}
  }
  send(m){
    if(this.closed)return;
    if(this.http){this.pull(m);return}
    if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(m));
    else this.status('Verbinde erneut …');
  }
  close(){
    this.closed=true;clearTimeout(this.retry);this.socket?.close();
  }
  end(reason,clear=true){
    if(this.closed)return;
    this.close();this.quit(reason,clear);
  }
}
