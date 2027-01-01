// World-space channel. Time includes a one-second gate lead.
export function createLift(){
 let time=0;
 return {
  tick(boat,dt){
   const near=boat&&Math.abs(boat.z-380)<185+boat.size/2&&Math.abs(boat.x-593)<170+boat.size/2;
   time=Math.max(0,Math.min(4,time+(near?dt:-dt)));
   const t=Math.max(0,(time-1)/3);
   return {gate:Math.min(1,time),height:110*t*t*(3-2*t)}
  },
  open:()=>time===4,
  blocked:(x,z)=>time>0&&Math.abs(x-593)<128&&Math.abs(z-380)<11
 }
}
export function navigable(x,z,yaw,size,open,shore){
 const radius=size*.16;
 for(let i=-4;i<=4;i++){
  const u=i*size*.118,X=x+Math.sin(yaw)*u,Z=z+Math.cos(yaw)*u;
  if(X<174+radius||X>1000-radius||Math.abs(Z)>1150-radius||shore(X,Z,radius))return false;
  if(Math.abs(Z-380)<11+radius){
   if([375,811].some(p=>Math.abs(X-p)<6+radius))return false;
   const offset=Math.abs(X-593);
   if(offset<128+radius&&(!open||offset>114-radius))return false;
   if(size>34&&offset>114-radius)return false;
  }
 }
 return true
}
