// One centreline for the road mesh, travelling vehicles and water clearance.
export const start=[-920,590],end=[-160,1170];
const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz);
const ux=dx/length,uz=dz/length;
export function station(x,z){
 const a=x-start[0],b=z-start[1];
 return [a*ux+b*uz,b*ux-a*uz]
}
export function elevation(u){
 const t=Math.max(0,Math.min(1,u/270,(length-u)/270));
 return .08+34*t*t*(3-2*t)
}
export function deck(x,z){
 const [u,v]=station(x,z);
 return u>=0&&u<=length&&Math.abs(v)<10?elevation(u):null
}
export function rail(x,z){
 const [u,v]=station(x,z);
 return u>3&&u<length-3&&Math.abs(Math.abs(v)-9.8)<.58
}
export function bridgeObstacle(x,z,r){
 const [u,v]=station(x,z);
 if(u<0||u>length)return false;
 return Math.abs(v)<11+r&&elevation(u)<5+r*1.6||
  Math.abs(v)<8+r&&Math.abs(u-Math.round(u/(length/12))*length/12)<2+r
}
export function buildCrossing({T,outdoors,mat,road,batchBox,streetLampMaterial}){
 const g=new T.Group();g.name='Echo Sound • airport crossing';outdoors.add(g);
 g.position.set(start[0],0,start[1]);g.rotation.y=-Math.atan2(dz,dx);
 const concrete=mat(0x9ca7a9),steel=mat(0x2c5361),white=mat(0xfff5dc),gold=mat(0xffb539);
 const box=(...a)=>batchBox(g,...a);
 const step=length/240;
 for(let i=0;i<240;i++){
  const u=(i+.5)*step,h=(elevation(i*step)+elevation((i+1)*step))/2;
  const angle=Math.atan2(elevation((i+1)*step)-elevation(i*step),step);
  const strip=(y,v,w,d,m)=>box(u,h+y,v,step/Math.cos(angle)+.016,d,w,m,0,0,angle);
  strip(-.77,0,20,1.5,concrete);strip(-.025,0,19.5,.05,road);
  if(i%3!==0)strip(.015,0,.24,.025,gold);
  for(const s of [-1,1]){
   strip(.022,s*7.5,.17,.025,white);
   strip(.18,s*9.8,.46,.39,steel);
   strip(1.3,s*9.8,.2,.16,white);
   box(u,h+.8,s*9.8,.16,1.1,.16,steel);
   if(i%9===0){
    box(u,h+4.4,s*9.8,.22,8.8,.22,steel);
    box(u,h+8.8,s*8.9,.26,.23,2,steel);
    box(u,h+8.62,s*8.3,.55,.18,1,streetLampMaterial)
   }
  }
 }
 for(let i=1;i<12;i++){
  const u=i*length/12,h=elevation(u);
  box(u,h/2-2,0,4,h+1,16,concrete);
  box(u,h-2,0,6,2,20,steel)
 }
}
