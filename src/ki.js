// Schnittstelle für KI-Assistenten (ChatGPT, Claude): MCP-Server unter /mcp, ohne Anmeldung und ohne Sitzung.
// Zwei Werkzeuge: Spiele finden und einen Raum reservieren. Spricht die Fassung 2026-07-28 und die älteren mit initialize.
import {reserviereHitzkoepfe} from './hitzkoepfe.js';
import {reserviereMauMau} from './mau-mau.js';
import {reserviereSchneeball} from './schneeball.js';
import {reserviereBlitzduell} from './blitzduell.js';

const NEU='2026-07-28',ALT=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'],META='io.modelcontextprotocol/';
const INFO={name:'playsaal',title:'PlaySaal',version:'1.0.0',websiteUrl:'https://playsaal.com/'};
const HILFE='PlaySaal bietet kostenlose Browserspiele auf Deutsch, ohne Werbung, Anmeldung und Download. spiele_finden nennt passende Spiele für mehrere Personen, raum_erstellen reserviert einen Raum und liefert den Link für alle.';

// art: live = jeder am eigenen Gerät, zeitversetzt = nacheinander per Link, ein_geraet = gemeinsam an einem Gerät
const SPIELE=[
  {id:'hitzkoepfe',name:'Hitzköpfe',text:'Würfelspiel zum Rauswerfen: Wer bringt seine Figuren zuerst ins Haus? Freie Plätze übernehmen Computer.',min:2,max:10,art:'live',minuten:'7 bis 25',raum:true},
  {id:'mau-mau',name:'Mau-Mau',text:'Der Kartenklassiker: gleiche Farbe oder gleichen Wert legen, bei einer Sieben zieht der Nächste zwei. Freie Plätze übernehmen Computer.',min:2,max:6,art:'live',minuten:'2 bis 5 je Runde',raum:true},
  {id:'schneeballschlacht',name:'Schneeballschlacht',text:'Duell hinter Schneemauern: ducken, Schneebälle formen und werfen.',min:2,max:2,art:'live',raum:true},
  {id:'blitzduell',name:'Blitzduell',text:'Fünf kurze Runden gegeneinander: Reaktion, Gedächtnis, Tempo, Adlerauge und Zeitgefühl.',min:2,max:2,art:'live',raum:true},
  {id:'kopfgleich',name:'KOPFGLEICH',text:'Sieben verrückte Fragen: Wie viele Antworten stimmen überein? Erst selbst antworten, dann den Link verschicken.',min:2,max:30,art:'zeitversetzt'},
  {id:'blindgekritzelt',name:'Blind gekritzelt',text:'15 Sekunden zeichnen, ohne die Linie zu sehen. Die Gruppe sammelt ihre Bilder in einer Galerie und stimmt ab.',min:2,max:30,art:'zeitversetzt'},
  {id:'muehle',name:'Mühle',text:'Der Brettspiel-Klassiker mit je neun Steinen.',min:2,max:2,art:'ein_geraet'},
  {id:'dame',name:'Dame',text:'Dame auf dem 8×8-Brett mit Schlagpflicht.',min:2,max:2,art:'ein_geraet'},
  {id:'schach',name:'Schach',text:'Schach mit allen Regeln.',min:2,max:2,art:'ein_geraet'},
  {id:'backgammon',name:'Backgammon',text:'Würfeln, ziehen, schlagen, abtragen.',min:2,max:2,art:'ein_geraet'},
  {id:'halma',name:'Halma',text:'Mit Sprungketten in die gegenüberliegende Ecke.',min:2,max:2,art:'ein_geraet'}
];
const RAEUME={
  hitzkoepfe:{feld:'tisch',reserviere:(env,u,a)=>reserviereHitzkoepfe(env,u,{n:[4,6,8,10].find(n=>n>=(a.personen||2)),laenge:a.laenge||'kurz'})},
  'mau-mau':{feld:'tisch',reserviere:(env,u,a)=>reserviereMauMau(env,u,{n:a.personen||4})},
  schneeballschlacht:{feld:'raum',reserviere:reserviereSchneeball},
  blitzduell:{feld:'raum',reserviere:reserviereBlitzduell}
};
const ARTEN=['live','zeitversetzt','ein_geraet'];

const WERKZEUGE=[
  {
    name:'spiele_finden',title:'Spiele für mehrere Personen finden',
    description:'Nennt kostenlose deutschsprachige Browserspiele von PlaySaal für zwei oder mehr Personen, mit Personenzahl, Spielweise und Link. Geeignet, wenn jemand ein Spiel mit Freunden, Familie oder zu zweit sucht.',
    inputSchema:{type:'object',additionalProperties:false,properties:{
      personen:{type:'integer',minimum:2,maximum:30,description:'Wie viele Personen zusammen mitspielen, die fragende Person eingeschlossen.'},
      art:{type:'string',enum:ARTEN,description:'live: gleichzeitig, jeder am eigenen Gerät. zeitversetzt: nacheinander per Link. ein_geraet: zusammen an einem Gerät.'}
    }},
    outputSchema:{type:'object',required:['spiele'],properties:{spiele:{type:'array',items:{type:'object',required:['id','name','beschreibung','personen','art','raum_moeglich','link'],properties:{
      id:{type:'string'},name:{type:'string'},beschreibung:{type:'string'},personen:{type:'string'},art:{type:'string',enum:ARTEN},minuten:{type:'string'},raum_moeglich:{type:'boolean',description:'true: raum_erstellen kann einen Raum reservieren.'},link:{type:'string'}
    }}}}},
    annotations:{title:'Spiele für mehrere Personen finden',readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
  },
  {
    name:'raum_erstellen',title:'Spielraum erstellen',
    description:'Reserviert einen privaten Raum für Hitzköpfe (2 bis 10 Personen), Mau-Mau (2 bis 6 Personen), Schneeballschlacht oder Blitzduell (je genau 2) und liefert einen Link. Alle Mitspieler, auch die fragende Person, öffnen denselben Link. Er gilt 24 Stunden. Geeignet, wenn jemand eines dieser Spiele gemeinsam online spielen möchte.',
    inputSchema:{type:'object',additionalProperties:false,required:['spiel'],properties:{
      spiel:{type:'string',enum:Object.keys(RAEUME),description:'Das Spiel, für das der Raum reserviert wird.'},
      personen:{type:'integer',minimum:2,maximum:10,description:'Wie viele Personen mitspielen, die fragende Person eingeschlossen. Mehr als 2 nur bei hitzkoepfe und mau-mau.'},
      laenge:{type:'string',enum:['kurz','lang'],description:'Nur für hitzkoepfe: kurz etwa 8 Minuten (Standard), lang etwa 13 bis 25 Minuten.'}
    }},
    outputSchema:{type:'object',required:['spiel','link','code','gueltig_bis','hinweis'],properties:{
      spiel:{type:'string'},link:{type:'string',description:'Einladungslink für alle Mitspieler.'},code:{type:'string',description:'Sechsstelliger Code, falls jemand ihn lieber eintippt.'},gueltig_bis:{type:'string',description:'Zeitpunkt nach ISO 8601.'},hinweis:{type:'string'}
    }},
    annotations:{title:'Spielraum erstellen',readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}
  }
];

class Eingabe extends Error{}
function pruefe(schema,a){                                                          // genau die Regeln, die in den Schemata oben vorkommen
  if(a===undefined)a={};
  if(!a||typeof a!=='object'||Array.isArray(a))throw new Eingabe('Die Angaben müssen ein Objekt sein.');
  const p=schema.properties;
  for(const k of schema.required||[])if(a[k]===undefined)throw new Eingabe(`„${k}“ fehlt.${p[k].enum?' Möglich: '+p[k].enum.join(', ')+'.':''}`);
  for(const [k,v] of Object.entries(a)){
    const s=Object.hasOwn(p,k)?p[k]:null;if(!s)throw new Eingabe(`„${k}“ gibt es nicht. Möglich: ${Object.keys(p).join(', ')}.`);
    if(s.enum&&!s.enum.includes(v))throw new Eingabe(`„${k}“ muss eines davon sein: ${s.enum.join(', ')}.`);
    if(s.type==='integer'&&(!Number.isInteger(v)||v<s.minimum||v>s.maximum))throw new Eingabe(`„${k}“ muss eine ganze Zahl von ${s.minimum} bis ${s.maximum} sein.`);
  }
  return a;
}
const basis=u=>u.hostname==='playsaal.com'?'https://playsaal.com':u.origin,seite=(u,id)=>`${basis(u)}/spiele/${id}`;       // Vorschau-Adressen verlinken auf sich selbst
function finde({personen,art},u){
  const l=SPIELE.filter(s=>(!personen||personen>=s.min&&personen<=s.max)&&(!art||s.art===art));
  const spiele=l.map(s=>({id:s.id,name:s.name,beschreibung:s.text,personen:s.min===s.max?String(s.min):`${s.min} bis ${s.max}`,art:s.art,...(s.minuten?{minuten:s.minuten}:{}),raum_moeglich:!!s.raum,link:seite(u,s.id)}));
  return {daten:{spiele},text:spiele.length?spiele.map(s=>`${s.name} (${s.personen} Personen, ${s.art}${s.raum_moeglich?', Raum möglich':''}): ${s.beschreibung} ${s.link}`).join('\n'):'Dafür gibt es gerade kein passendes Spiel. Ohne Angabe der Art oder mit anderer Personenzahl gibt es mehr Auswahl.'};
}
async function erstelle(a,env,u){
  const s=SPIELE.find(x=>x.id===a.spiel),r=RAEUME[a.spiel];
  if(a.personen>s.max)throw new Eingabe(`${s.name} ist nur für ${s.max} Personen. Für bis zu 10 Personen passt hitzkoepfe.`);
  const platz=await r.reserviere(env,u,a);
  if(!platz)throw new Eingabe('Gerade ist viel los. Bitte in einer Minute noch einmal versuchen.');
  const link=`${seite(u,s.id)}?${r.feld}=${platz.code}`;
  const hinweis=r.feld==='tisch'?'Alle öffnen denselben Link. Wer sich zuerst an den Tisch setzt, startet die Partie. Freie Plätze übernehmen Computer.':'Beide öffnen denselben Link und sollten ungefähr gleichzeitig online sein.';
  return {daten:{spiel:s.name,link,code:platz.code,gueltig_bis:new Date(platz.bis).toISOString(),hinweis},text:`Raum für ${s.name}: ${link}\n${hinweis} Der Link gilt 24 Stunden.`};
}
async function rufe(name,args,env,u){
  const w=WERKZEUGE.find(x=>x.name===name);
  try{
    const a=pruefe(w.inputSchema,args),{daten,text}=name==='spiele_finden'?finde(a,u):await erstelle(a,env,u);
    return {content:[{type:'text',text}],structuredContent:daten};
  }catch(e){
    if(!(e instanceof Eingabe))console.error('ki',e);
    return {content:[{type:'text',text:e instanceof Eingabe?e.message:'Der Raum konnte gerade nicht erstellt werden. Bitte gleich noch einmal versuchen.'}],isError:true};
  }
}

// ---- Protokoll: eine JSON-RPC-Nachricht je POST, Antwort als JSON
const ERLAUBT=['https://claude.ai','https://chatgpt.com'];                          // Anfragen von Servern haben keinen Origin, fremde Webseiten sollen hier nicht anklopfen
function dekodiere(v){                                                             // Kopfzeilen dürfen Werte als =?base64?…?= enthalten
  const m=/^=\?base64\?(.*)\?=$/.exec(v||'');if(!m)return v;
  try{return new TextDecoder().decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)))}catch{return null}
}
export async function ki(req,env,u){
  const origin=req.headers.get('Origin'),kopf={'Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
  const sende=(body,status=200)=>Response.json(body,{status,headers:kopf});
  const fehler=(id,code,message,status,data)=>sende({jsonrpc:'2.0',...(id===undefined?{}:{id}),error:{code,message,...(data?{data}:{})}},status);
  if(origin&&origin!==u.origin&&!ERLAUBT.includes(origin))return fehler(undefined,-32600,'Origin not allowed',403);
  if(origin){kopf['Access-Control-Allow-Origin']=origin;kopf.Vary='Origin'}
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...kopf,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name','Access-Control-Max-Age':'86400'}});
  if(req.method!=='POST')return new Response('PlaySaal für KI-Assistenten (MCP). Diese Adresse im Assistenten als Connector eintragen.',{status:405,headers:{...kopf,Allow:'POST, OPTIONS','Content-Type':'text/plain; charset=utf-8'}});
  if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return fehler(undefined,-32600,'Content-Type must be application/json',415);
  if(Number(req.headers.get('Content-Length')||0)>16384)return fehler(undefined,-32600,'Request too large',413);
  const roh=await req.text();if(roh.length>16384)return fehler(undefined,-32600,'Request too large',413);
  let m;try{m=JSON.parse(roh)}catch{return fehler(undefined,-32700,'Parse error',400)}
  if(!m||typeof m!=='object'||Array.isArray(m)||m.jsonrpc!=='2.0'||typeof m.method!=='string')return fehler(undefined,-32600,'Invalid Request',400);
  if(m.id===undefined)return new Response(null,{status:202,headers:kopf});             // Mitteilungen brauchen keine Antwort
  if(typeof m.id!=='string'&&typeof m.id!=='number')return fehler(undefined,-32600,'Invalid Request',400);
  const {id,method}=m,p=m.params&&typeof m.params==='object'?m.params:{},meta=p._meta&&typeof p._meta==='object'?p._meta:{};
  const gewollt=meta[META+'protocolVersion'],version=req.headers.get('MCP-Protocol-Version'),modern=gewollt!==undefined||version===NEU;
  if(modern){
    if(version!==(gewollt??null))return fehler(id,-32020,'Header mismatch: MCP-Protocol-Version',400);
    if(gewollt!==NEU)return fehler(id,-32022,'Unsupported protocol version',400,{supported:[NEU,...ALT],requested:gewollt});
    if(req.headers.get('Mcp-Method')!==method)return fehler(id,-32020,'Header mismatch: Mcp-Method',400);
    if(method==='tools/call'&&dekodiere(req.headers.get('Mcp-Name'))!==p.name)return fehler(id,-32020,'Header mismatch: Mcp-Name',400);
    if(!meta[META+'clientCapabilities']||typeof meta[META+'clientCapabilities']!=='object')return fehler(id,-32602,'Missing clientCapabilities',400);
  }else if(version&&!ALT.includes(version))return fehler(id,-32022,'Unsupported protocol version',400,{supported:[NEU,...ALT],requested:version});
  const symbol={...INFO,icons:[{src:basis(u)+'/icon-512.png',mimeType:'image/png',sizes:['512x512']}]};
  const gut=(r,lager)=>sende({jsonrpc:'2.0',id,result:modern?{resultType:'complete',...r,...(lager?{ttlMs:3600000,cacheScope:'public'}:{}),_meta:{[META+'serverInfo']:symbol}}:r});
  if(modern&&method==='server/discover')return gut({supportedVersions:[NEU,...ALT],capabilities:{tools:{}},instructions:HILFE},true);
  if(!modern&&method==='initialize')return gut({protocolVersion:ALT.includes(p.protocolVersion)?p.protocolVersion:ALT[0],capabilities:{tools:{}},serverInfo:symbol,instructions:HILFE});
  if(!modern&&method==='ping')return gut({});
  if(method==='tools/list')return gut({tools:WERKZEUGE},true);
  if(method==='tools/call')return WERKZEUGE.some(w=>w.name===p.name)?gut(await rufe(p.name,p.arguments,env,u)):fehler(id,-32602,'Unknown tool',modern?400:200);
  return fehler(id,-32601,'Method not found',modern?404:200);
}
