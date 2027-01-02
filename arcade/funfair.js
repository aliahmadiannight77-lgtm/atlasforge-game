export function buildFair({T,root,group,box,ball,cyl,bar,block,tree,sign,lamp,path,rnd,animate}){
 const tau=2*Math.PI,ivory=0xffeed0,ink=0x203549,coral=0xf04338,gold=0xffb521,blue=0x10729a;
 const colors=[coral,gold,0x28bfae,blue,0xea4683,0x9752ce];
 path(0,0,37,455);path(0,70,494,27);path(0,-54,490,22);
 for(const s of [-1,1]){
  path(s*233,0,16,445);path(s*125,191,236,16);
  path(s*125,-205,235,17);
  for(let i=-9;i<=9;i++){
   tree(s*253,i*22,7+rnd()*10);lamp(s*220,i*22)
  }
  for(let z=29;z<187;z+=21)if(Math.abs(z-70)>15)lamp(s*14,z)
 }
 for(const z of [-203,174]){
  for(const s of [-1,1]){
   box(16*s,7,z,3,14,4,0xba334e);block(16*s,z,3,4);
   cyl(16*s,16,z,3.8,7,gold,root,true);ball(16*s,20,z,1,1,1,gold,root,0,true)
  }
  sign(0,12,z,31,'AURORA   •   PARK');
  for(let i=-13;i<=13;i++)ball(i,16.3,z,.23,.23,.23,gold,root,0,true)
 }
 // Wheel in the vertical XY plane. Cabin pivots stay level.
 const wheel=group(0,61,0),cabins=[];
 const R=53;
 for(const z of [-6,6])for(const x of [-24,24])bar([x,0,z],[0,61,z],1.45,blue);
 block(0,0,54,15);
 bar([0,61,-8],[0,61,8],3,gold);
 for(let i=0;i<32;i++){
  const a=i*tau/32,b=(i+1)*tau/32;
  const point=(t,r,z)=>[Math.cos(t)*r,Math.sin(t)*r,z];
  for(const s of [-1,1]){
   for(const r of [R,R-5])bar(point(a,r,s*2),point(b,r,s*2),.42,ivory,wheel);
   bar(point(a,R,s*2),point(b,R-5,s*2),.26,coral,wheel);
   bar([0,0,s*2],point(a,R,s*2),.15,ivory,wheel);
   ball(...point(a,R-4,s*2),.68,.68,.68,gold,wheel,0,true)
  }
  if(i%2)continue;
  const cabin=group(...point(a,R,0),wheel);cabins.push(cabin);
  cyl(0,-2.5,0,2.7,3.7,ink,cabin);
  for(const y of [-.6,-4.2])cyl(0,y,0,3.1,1.1,colors[i/2%6],cabin);
  for(let k=0;k<8;k++)cyl(2.7*Math.cos(k*tau/8),-2.5,2.7*Math.sin(k*tau/8),.12,3,ivory,cabin)
 }
 cyl(0,.057,0,16,.045,blue);
 sign(0,4,12,12,'SKY WHEEL');
 for(const s of [-1,1]){cyl(5*s,2,12,.21,4,ink);block(5*s,12,.25)}
 // Two independent powered coaster loops with articulated trains.
 for(const side of [-1,1]){
  const cx=side*119,cz=-128;
  const knots=Array.from({length:24},(_,i)=>{
   const a=tau*i/24;
   return new T.Vector3(cx+91*Math.cos(a),8+43*(.5+.5*Math.cos(a*3+side))**2,cz+47*Math.sin(a))
  });
  const track=new T.CatmullRomCurve3(knots,true);
  const rail=t=>track.getPointAt((t+1)%1);
  function edge(t,s){
   const p=rail(t),v=track.getTangentAt((t+1)%1);
   return p.addScaledVector(new T.Vector3(v.z,0,-v.x).normalize(),s*1.35).toArray()
  }
  for(let i=0;i<168;i++){
   const a=i/168,b=(i+1)/168;
   for(const s of [-1,1])bar(edge(a,s),edge(b,s),.43,side<0?coral:blue);
   bar(edge(a,1),edge(a,-1),.23,gold);
   if(i%6===0){
    const p=rail(a);bar([p.x,0,p.z],p.toArray(),.65,ink);block(p.x,p.z,.75);
    const q=rail(a+6/168);bar([p.x,1,p.z],q.toArray(),.27,blue)
   }
  }
  for(let i=0;i<6;i++){
   const car=group();box(0,1,0,3.4,1.7,4.2,gold,car);box(0,2,-1,3.3,1.5,.4,coral,car);
   animate(t=>{const u=(t*.045+1-i*.0076)%1;car.position.copy(rail(u));car.lookAt(rail(u+.001))})
  }
 }
 // Striped carousel roofs, rotating swing chairs and bouncing drop towers.
 for(const s of [-1,1]){
  for(const [x,z,r] of [[s*102,2,32],[s*165,131,28]]){
   const spin=group(x,0,z);
   cyl(x,1,z,r,2,blue);block(x,z,r);
   cyl(x,12,z,2,24,ivory);
   for(let i=0;i<24;i++){
    const a=i*tau/24;
    const roof=new T.Mesh(new T.CylinderGeometry(.8,r,12,3,1,true,a,tau/24),new T.MeshStandardMaterial({color:i%2?ivory:s===1?coral:blue,side:T.DoubleSide}));
    roof.position.y=22;spin.add(roof);
    const X=Math.cos(a)*r*.8,Z=Math.sin(a)*r*.8;
    bar([X,16,Z],[X,5,Z],.13,gold,spin);
    box(X,5,Z,3,1.8,3,colors[i%6],spin,-a);ball(X,16,Z,.72,.72,.72,gold,spin,0,true)
   }
   ball(0,29,0,2,2,2,gold,spin);animate(t=>spin.rotation.y=t*.36*s)
  }
  for(let j=0;j<3;j++){
   const x=s*(162+j*16),h=72+j*14,z=-5;
   box(x,h/2,z,4,h,4,colors[j]);block(x,z,7);
   const lift=group(x,0,z);cyl(0,0,0,6,4,gold,lift);cyl(0,2,0,6.3,.5,coral,lift);
   animate(t=>lift.position.y=5+(h-12)*(.5+.5*Math.sin(t*.92+j))**.45);
   ball(x,h,z,2.7,2.7,2.7,coral,root,0,true)
  }
  for(let j=0;j<5;j++){
   const x=s*(37+19*j),z=107;
   box(x,3,z,14,6,12,colors[j]);block(x,z,14,12);
   box(x,3,z+6,10,3,.2,ink);
   for(let i=0;i<8;i++)box(x-7+i*2,6,z+3,2,.75,19,i%2?ivory:coral);
   sign(x,8,z+3,12,['TICKETS','POPCORN','ARCADE','GELATO','SODA'][j])
  }
  for(let i=0;i<20;i++)tree(s*(32+i*10),212,5+rnd()*7)
 }
 let cabin=null,paused=false;
 animate((t,dt)=>{
  if(!paused)wheel.rotation.z+=dt*.145;
  for(const o of cabins)o.rotation.z=-wheel.rotation.z
 });
 const pose=()=>{
  const a=wheel.rotation.z+cabins.indexOf(cabin)*tau/16;
  const x=775+R*Math.cos(a),y=58+R*Math.sin(a);
  return {id:'skywheel',label:'چرخ‌وفلک شفق',x,y,z:1460,yaw:0,target:[x,y,1460],camera:[x,y+6,1441],motion:!paused,canExit:true,parked:true,attraction:true}
 };
 return {
  near:(x,z)=>Math.hypot(x-775,z-1475)<7?'skywheel':null,
  board(){cabin=cabins.reduce((a,b)=>Math.sin(wheel.rotation.z+cabins.indexOf(a)*tau/16)<Math.sin(wheel.rotation.z+cabins.indexOf(b)*tau/16)?a:b);paused=false;return pose()},
  step:pose,toggle(){paused=!paused;return pose()},
  exit(){paused=false;cabin=null;return {x:775,y:.08,z:1476,yaw:Math.PI}}
 }
}
