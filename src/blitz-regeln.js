// Alle Zeiten in Millisekunden. Nur der Raum erzeugt Aufgaben, Punkte und Ergebnis.
const random=n=>Math.floor(Math.random()*n);
const array=(n,fn)=>Array.from({length:n},fn);
const player=()=>({n:0,done:false,time:null,last:0});
export function create(code,now){
  return {code,created:now,expires:now+1200000,players:[],phase:'lobby',round:0,match:0,
    ready:[false,false],scores:[0,0],history:[],turn:0,until:0,start:0,inputs:[player(),player()]};
}
export function enter(s,name,now){
  if(s.players.length>=2||s.phase!=='lobby')return null;
  const secret=crypto.randomUUID().replaceAll('-','');
  s.players.push({name,secret,seen:now,rtt:0});
  s.ready=[false,false];
  return secret;
}
function begin(s,n,now){
  s.round=n;s.turn++;s.phase='play';s.start=now+5000;s.inputs=[player(),player()];
  s.until=s.start+[6500,13600,10000,8500,10000][n];
  s.sequence=n===1?array(6,()=>random(4)):[];
  s.go=n===0?s.start+1250+random(2950):0;
  s.green=false;
  s.targets=[];
  if(n===2){
    let last=-1;
    for(let i=0;i<140;i++){
      let next=random(9);
      if(next===last)next=(next+1+random(8))%9;
      s.targets.push(next);last=next;
    }
  }
  s.symbol=n===3?random(25):0;
  s.variant=random(5);
}
function value(n,p){
  if(n===1||n===2)return p.n;
  if(p.time===null)return -1e6;
  return n===4?-Math.abs(p.time-5000):-p.time;
}
function finish(s,now,metric){
  const [a,b]=s.inputs,n=s.round;
  let diff=value(n,a)-value(n,b);
  if(n===1&&diff===0&&a.n===6)diff=b.time-a.time;
  if(n!==2&&Math.abs(diff)<=20&&(n!==1||a.n===6&&b.n===6))diff=0;
  const winner=diff===0?-1:diff>0?0:1;
  if(winner>=0)s.scores[winner]++;
  s.history.push({winner,values:s.inputs.map(p=>({n:p.n,time:p.time,fault:!!p.fault}))});
  s.phase=n===4?'end':'score';s.until=now+4200;s.ready=[false,false];
  if(s.phase==='end'){metric('completed');if(s.scores[0]===s.scores[1])metric('draws')}
}
export function advance(s,now,metric){
  if(s.phase==='closed')return false;
  if(now>=s.expires||s.players.some(p=>now-p.seen>45000)){
    s.phase='closed';return true;
  }
  if(s.phase==='score'&&now>=s.until){begin(s,s.round+1,now);return true}
  if(s.phase!=='play')return false;
  if(now>=s.until+160||s.inputs.every(p=>p.done)){finish(s,now,metric);return true}
  if(s.round===0&&!s.green&&now>=s.go){s.green=true;s.go=now;return true}
  return false;
}
export function action(s,i,m,now,metric){
  if(s.phase==='closed')return false;
  if(m.type==='leave'){s.phase='closed';return true}
  if(m.type==='ready'&&m.turn===s.turn&&s.players.length===2&&['lobby','end'].includes(s.phase)){
    if(s.ready[i])return false;
    s.ready[i]=true;
    if(s.ready.every(Boolean)&&s.players.every(p=>now-p.seen<10000)){
      if(s.match>0)metric('rematches');
      metric('started');s.match++;s.scores=[0,0];s.ready=[false,false];s.history=[];
      begin(s,0,now);
    }else if(s.ready.every(Boolean))s.ready=[false,false];
    return true;
  }
  if(m.type!=='tap'||s.phase!=='play'||m.turn!==s.turn||now<s.start||!Number.isInteger(m.key))return false;
  const p=s.inputs[i],r=s.round;
  if(p.done||m.index!==p.n||now-p.last<55)return false;
  const lag=Math.min(150,Math.round(s.players[i].rtt/2));
  const elapsed=Math.max(0,now-s.start-lag);
  if(now-lag>s.until)return false;
  p.last=now;
  switch(r){
    case 0:{
      const reaction=now-s.go-2*lag;
      if(!s.green||reaction<70)p.fault=true;
      else p.time=reaction;
      p.done=true;break;
    }
    case 1:
      if(elapsed<3590)return false;
      if(m.key===s.sequence[p.n])p.n++;else p.done=true;
      if(p.n===6){p.time=elapsed-3600;p.done=true}
      break;
    case 2:
      if(m.key!==s.targets[p.n]||elapsed>=10000)return false;
      p.n++;if(p.n>=s.targets.length)p.done=true;
      break;
    case 3:
      if(m.key===s.symbol&&elapsed>=100)p.time=elapsed;else p.fault=true;
      p.done=true;break;
    case 4:
      p.time=elapsed;p.done=true;break;
  }
  return true;
}
export function snapshot(s,i,now){
  const data={phase:s.phase,match:s.match,turn:s.turn,round:s.round,ready:s.ready,scores:s.scores,
    history:s.history,expires:s.expires,now,start:s.start,until:s.until,you:i,
    players:s.players.map(p=>({name:p.name,online:now-p.seen<10000})),
    inputs:s.inputs.map(p=>({n:p.n,done:p.done}))};
  if(s.phase!=='play')return data;
  if(s.round===0)data.green=s.green;
  if(s.round===1&&now<s.start+3600)data.sequence=s.sequence;
  if(s.round===2)data.targets=s.targets;
  if(s.round===3){data.symbol=s.symbol;data.variant=s.variant}
  return data;
}
