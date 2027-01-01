// Reservierte Räume: Ein KI-Assistent erstellt den Link, bevor jemand mitspielt. Der Raum entsteht erst, wenn der Erste ihn betritt.
// Solange die Reservierung gilt, öffnet derselbe Link nach einem beendeten oder verlassenen Raum einfach einen neuen.
export const DAUER=24*60*60000,JE_MINUTE=20;                                        // 20 je Minute und Spiel: höchstens 28.800 der 900.000 Codes gleichzeitig vergeben
export class Reserviert{
  constructor(db){this.db=db;this.r=null}
  async lade(){this.r=await this.db.get('frei')||null}
  gilt(now){return !!this.r&&now<this.r.bis}
  async setze(r,now){this.r={...r,bis:now+DAUER};await this.db.put('frei',this.r);await this.db.setAlarm(this.r.bis);return this.r.bis}
  // Gerade ist kein Raum offen: Reservierung bis zum Ablauf behalten, danach alles wegräumen
  ohneRaum(now){if(this.gilt(now))return this.db.setAlarm(this.r.bis);if(this.r){this.r=null;this.db.delete('frei')}return this.db.deleteAlarm()}
}
// Sucht einen freien Code. reserviere(code) fragt den Raum, 409 heißt belegt.
export async function freierCode(reserviere){
  for(let n=0;n<5;n++){
    const code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000),r=await reserviere(code);
    if(r.ok)return {code,bis:(await r.json()).bis};
    await r.text();if(r.status!==409)break;
  }
  return null;
}
