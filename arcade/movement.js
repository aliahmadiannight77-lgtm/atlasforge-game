// Game-space units only. No real aircraft performance or procedures.
export const arcade = Object.freeze({drive:20,fly:55,ceiling:225,climb:58,step:.32});
export function clearFootprint(api,v,x,z,landing=false,coasting=false){
 const base=api.surface(x,z);
 if(!Number.isFinite(base)||landing&&Math.abs(base)>.28)return false;
 for(let i=0;i<=16;i++){
  const a=i*Math.PI/8,r=i===16?0:v.r;
  const X=x+r*Math.cos(a),Z=z+r*Math.sin(a),h=api.surface(X,Z);
  if(coasting&&h===null&&api.water?.(X,Z))continue;
  if(!Number.isFinite(h)||Math.abs(h-base)>(landing?.28:1.4)||!api.free(X,Z))return false
 }
 return true
}
export function advance(v,api,forward,turn,dt){
 dt=Math.max(0,Math.min(.09,dt));
 v.yaw-=v.motion?turn*dt*(v.air?1.15:1.75):0;
 if(v.air){
  if(!v.motion&&v.y>.11&&!clearFootprint(api,v,v.x,v.z,true)){
   v.motion=true;v.warning='برای فرود زمین باز پیدا کنید'
  }
  v.y=Math.min(arcade.ceiling,Math.max(.1,v.y+(v.motion?1:-1)*dt*arcade.climb))
 }
 const altitude=v.y/arcade.ceiling;
 const target=v.motion?forward*(v.air?arcade.fly*(.34+.66*altitude):arcade.drive):0;
 const ease=1-Math.exp(-dt*5);
 v.bank=(v.bank||0)+((v.motion&&v.air?turn*.34:0)-(v.bank||0))*ease;
 v.pitch=(v.pitch||0)+((v.air&&v.y>.11&&v.y<arcade.ceiling?(v.motion?-.17:.1):0)-(v.pitch||0))*ease;
 v.speed+=(target-v.speed)*(1-Math.exp(-dt*(target?4:9)));
 if(Math.abs(v.speed)<.04||!v.motion&&v.air)v.speed=0;
 const distance=v.speed*dt,n=Math.max(1,Math.ceil(Math.abs(distance)/arcade.step));
 let moved=0;
 for(let i=0;i<n&&distance;i++){
  const x=v.x+Math.sin(v.yaw)*distance/n,z=v.z+Math.cos(v.yaw)*distance/n;
  if(!v.air&&api.water?.(x,z)){
   v.fall={time:0,x,z,y:v.y,speed:v.speed};
   v.motion=false;v.speed=0;
   break
  }
  const airborne=v.air&&v.y>145;
  const valid=airborne?(api.surface(x,z)??0)+25<v.y:
   clearFootprint(api,v,x,z,v.air,!v.air)&&Math.abs(api.surface(x,z)-api.surface(v.x,v.z))<.5;
  if(!valid){v.speed=0;if(airborne)v.warning='در حال اوج‌گیری';break}
  if(airborne&&clearFootprint(api,v,x,z,true))v.warning='';
  v.x=x;v.z=z;moved+=distance/n;
  if(!v.air){
   const slope=(dx,dz)=>Math.atan2((api.surface(x+dx,z+dz)??v.y)-(api.surface(x-dx,z-dz)??v.y),2);
   v.pitch=-slope(Math.sin(v.yaw),Math.cos(v.yaw));v.bank=slope(Math.cos(v.yaw),-Math.sin(v.yaw));
   v.y=api.surface(x,z)+.09
  }
 }
 return moved
}
