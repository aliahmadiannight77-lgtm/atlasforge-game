// Decorative pumped-storage landscape and public shoreline promenade.
export function foothills({T,outdoors,mat,slab,beam,panel,batchBox,walkColliders,streetLampMaterial}){
 const g=new T.Group();g.position.set(-360,0,100);outdoors.add(g);
 const gray=mat(0x9ca4a3),blue=mat(0x226580,.34,.25),iron=mat(0x2d4556),ivory=mat(0xe4ddca);
 const block=(x,z,w,d)=>walkColliders.push({minX:x-360-w/2,maxX:x-360+w/2,minZ:z+100-d/2,maxZ:z+100+d/2});
 const box=(...a)=>batchBox(g,...a);
 slab(g,0,0,185,158,mat(0x718353),.012);
 slab(g,0,-64,182,11,mat(0xb9ae95),.065);
 slab(g,85,0,10,140,mat(0xb9ae95),.065);
 const water=mat(0x248da2,.16,.28);
 for(const [z,y,w,d] of [[-30,.4,142,40],[58,27,156,38]]){
  box(0,y/2-.2,z,w,y+.4,d,gray);
  box(0,y+.04,z,w-1,.08,d-1,water);
  block(0,z,w,d);
  for(const s of [-1,1]){
   box(0,y+.4,z+s*(d/2-.4),w,1,.8,ivory);
   box(s*(w/2-.4),y+.4,z,.8,1,d,ivory)
  }
  for(let i=0;i<45;i++)box(68*Math.sin(i*84),y+.09,z+16*Math.sin(i*23),1+i%6,.02,.14,mat(0x65b8bf))
 }
 box(0,7,5,106,14,25,ivory);block(0,5,106,25);
 box(0,14.4,5,110,1,29,iron);
 for(let i=-8;i<=8;i++){
  box(i*6,7,-7.7,5,10,.5,blue);
  box(i*6,12.4,-8,4,.28,.4,streetLampMaterial)
 }
 panel(g,'ECHO  •  HYDRO',0,10,-8.6,22,Math.PI);
 for(const x of [-42,-21,0,21,42]){
  beam(g,[x,8,15],[x,25,40],3.2,blue,16);
  for(const j of [0,.33,.66,.97])beam(g,[x,8+17*j,15+25*j],[x,8.48+17*j,15.7+25*j],3.55,ivory,16)
 }
 for(const x of [-72,-59,59,72]){
  box(x,13,35,3,26,8,gray);block(x,35,3,8)
 }
 for(const x of [-62,-31,0,31,62]){
  box(x,4,-56,.24,8,.24,iron);box(x,8,-56,1,.5,1,streetLampMaterial);block(x,-56,.24,.24)
 }
 // Street poles and slack wire spans, batched by material.
 const wire=mat(0x253139),pole=mat(0x7d7367);
 function line(x,points){
  for(const [i,z] of points.entries()){
   const put=(...v)=>batchBox(outdoors,...v);
   put(x,5,z,.33,10,.33,pole);put(x,9.5,z,3.2,.19,.23,iron);
   walkColliders.push({x,z,radius:.2});
   for(const a of [-1.25,0,1.25]){
    put(x+a,9.8,z,.18,.52,.18,blue);
    if(!i)continue;
    const start=points[i-1],step=(z-start)/10;
    const height=k=>10-1.08*Math.sin(k*Math.PI/10);
    for(let k=0;k<10;k++){
     const y=height(k),h=height(k+1);
     put(x+a,(y+h)/2,start+(k+.5)*step,.055,.055,Math.hypot(step,h-y),wire,Math.atan2(y-h,step))
    }
   }
  }
 }
 for(const x of [-10.4,10.4])line(x,[-91,-64,-34,-16,16,34,65,95]);
 for(const x of [1120,1390,1660])line(x,[610,645,680,715,750,785,835,853,898,934,970,1008,1048])
}
