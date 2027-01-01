/** Typed deterministic arcade rules. All quantities are fictional game points. */
export type Sector={name:string;kind:'collect'|'hold';cores:number;hold?:number;limit:number;hazards:number;tone:string};
export type Run={level:number;score:number;status:'playing'|'failed'|'complete';shield:number;energy:number;seconds:number;cores:number;hold:number;position:[number,number];cooldown:number};
export const SECTORS:ReadonlyArray<Sector>=Object.freeze([
 {name:"سپیده‌دم در شهر",kind:"collect",cores:3,limit:150,hazards:5,tone:"dawn"},
 {name:"غروب صنعتی",kind:"hold",cores:2,hold:20,limit:165,hazards:7,tone:"sunset"},
 {name:"شب در ترمینال",kind:"collect",cores:4,limit:180,hazards:9,tone:"night"},
 {name:"غار کریستالی",kind:"hold",cores:3,hold:25,limit:190,hazards:8,tone:"vault"}
]);
export const clamp=(v:number,min:number,max:number):number=>Math.min(max,Math.max(min,v));
export function newRun(level=0,score=0):Run{const m=SECTORS[level];return {level,score,status:"playing",shield:100,energy:100,seconds:m.limit,cores:0,hold:0,position:[0,36],cooldown:0};}
export function tick(state:Run,dt:number,{nearHazards=0,boost=false,inZone=false}={}):Run{
 if(state.status!=="playing")return state;
 state.seconds=Math.max(0,state.seconds-dt);state.cooldown=Math.max(0,state.cooldown-dt);
 state.energy=clamp(state.energy+(boost?-23:15)*dt,0,100);
 state.shield=clamp(state.shield+(nearHazards?-nearHazards*6:3.2)*dt,0,100);
 const m=SECTORS[state.level];
 if(m.kind==="hold"&&state.cores>=m.cores&&inZone)state.hold=Math.min(m.hold!,state.hold+dt);
 if(state.shield<=0||state.seconds<=0)state.status="failed";
 return state;
}
export function collect(state:Run):boolean{if(state.status!=="playing"||state.cores>=SECTORS[state.level].cores)return false;state.cores++;state.score+=100;return true;}
export function pulse(state:Run):boolean{if(state.status!=="playing"||state.energy<25||state.cooldown>0)return false;state.energy-=25;state.cooldown=2.8;return true;}
export function objectiveReady(state:Run):boolean{const m=SECTORS[state.level];return state.cores>=m.cores&&(m.kind!=="hold"||state.hold>=m.hold!);}
export function extract(state:Run):boolean{if(state.status!=="playing"||!objectiveReady(state))return false;state.status="complete";state.score+=Math.round(state.seconds*2+state.shield);return true;}
export function progress(state:Run):number{const m=SECTORS[state.level];return m.kind==="hold"?(state.cores/m.cores*.5+state.hold/m.hold!*.5):state.cores/m.cores;}
