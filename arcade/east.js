import {createFestival,festivalLand} from './festival.js';
import {createVapor} from './vapor.js';
import {createParks,parkSurface} from './energy.js';
// Eastbank public promenade. One footprint per solid or row, shared by rides and walkers.
export function eastSurface(x,z){
 if(festivalLand(x,z))return .08;
 if(z<495)return parkSurface(x,z);
 if(x<1000||x>1800||z>1120)return null;
 if(Math.abs(z-875)<15&&[1130,1400,1670].every(a=>Math.abs(x-a)>8))return null;
 return .08
}
export function createEast(T,{outdoors,box,slab,batchBox,mat,glow,panel,roadLamp,walkColliders,meadowMap,road,modelObject}){
 const festival=createFestival(T,outdoors,walkColliders,panel,meadowMap);
 const parks=createParks(T,{outdoors,walkColliders,batchBox,panel});
 const g=new T.Group(),buildings=[],steam=createVapor(T,g),light=glow(0xffdb8a);
 outdoors.add(g);
 const block=(x,z,w,d)=>walkColliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
 const tile=(x,y,z,w,h,d,c,a=0)=>batchBox(g,x,y,z,w,h,d,typeof c==='number'?mat(c):c,a);
 const lawn=new T.MeshStandardMaterial({map:meadowMap});
 for(const [z,d] of [[678,364],[1005,230]])slab(g,1400,z,800,d,lawn,-.12);
 for(const x of [1130,1400,1670]){
  slab(g,x,x===1130?721:823,16,x===1130?682:478,road,.055);
  for(let z=x===1130?390:590;z<1060;z+=11)tile(x,.084,z,.23,.02,5,0xf9dfa0);
  for(const s of [-1,1]){
   tile(x+s*7.8,.13,875,.44,.32,30,0xdad9ce);
   for(let z=622;z<1050;z+=66){roadLamp(g,x+s*8,.06,z,-s);block(x+s*8,z,.65,.65)}
  }
 }
 for(const z of [590,818,1030]){
  slab(g,1400,z,730,16,road,.072);
  for(let x=1040;x<1760;x+=12)tile(x,.095,z,5,.02,.22,0xffeabb);
  for(const x of [1130,1400,1670])for(let i=-6;i<=6;i+=2)tile(x+i,.1,z+11,1,.02,4,0xf2efe3)
 }
 function building(role,x,z,size,title){
  const o=modelObject(role,size);o.position.set(x,0,z);g.add(o);buildings.push(o);
  const b=new T.Box3().setFromObject(o),d=b.getSize(new T.Vector3());
  block(x,z,d.x,d.z);
  panel(o,title,0,4,d.z/2+.25,Math.min(19,size*.7))
 }
 function plume(x,z,y){steam.add(x,y,z,y===72?16:28,y===72)}
 function tower(x,z,h,r){
  const points=[1,.87,.71,.63,.61,.65,.72].map((v,i)=>new T.Vector2(v*r,h*i/6));
  const shell=new T.Mesh(new T.LatheGeometry(points,32),new T.MeshStandardMaterial({color:0xc7c6bb,side:T.DoubleSide}));
  shell.position.set(x,0,z);g.add(shell);block(x,z,2*r,2*r);
  const rim=new T.Mesh(new T.TorusGeometry(.72*r,.6,6,32),light);
  rim.rotation.x=Math.PI/2;rim.position.set(x,h,z);g.add(rim);plume(x,z,h)
 }
 for(const x of [1050,1205])tower(x,676,84,33);
 building('industry',1058,757,65,'01   AURORA   /   NUCLEAR');
 building('warehouse',1210,758,54,'LOGISTICS');
 for(const x of [1280,1390,1410,1520])slab(g,x,710,5,190,0xb9ae95,.018);
 for(const x of [1335,1465])for(let j=0;j<14;j++){
  const z=625+j*12;
  tile(x,1.9,z,92,.24,7,0x163e6a,-.37);
  for(let i=-45;i<=45;i+=5){
   tile(x+i,2.04,z,.13,.08,7,0xb5d2de,-.37);
   tile(x+i,.93,z,.15,2,.15,0x8c9caa)
  }
  block(x,z,92,6.7)
 }
 panel(g,'02   HELIO   /   SOLAR',1360,3,800,22);
 for(const x of [1580,1610,1640]){
  for(let i=0;i<8;i++){
   const ring=new T.Mesh(new T.CylinderGeometry(4-i*.24,4.24-i*.24,9,16),mat(i%2?0xd4583c:0xe9dbcc));
   ring.position.set(x,4.5+i*9,660);g.add(ring)
  }
  block(x,660,9,9);plume(x,660,72)
 }
 tower(1730,680,53,24);
 building('industry',1600,750,75,'03   DELTA   /   COMBINED CYCLE');
 building('civic',1730,755,43,'VISITORS');
 for(const [i,role] of ['terminal','hospital','civic','parking','residence','residence','hotel','warehouse'].entries()){
  building(role,[1050,1200,1290,1350,1460,1530,1600,1730][i],964,52,['AIRPORT SHUTTLE','HOSPITAL','FIRE & RESCUE','TRAM','GARDENS','VILLAS','MARKET','RAIL STATION'][i])
 }
 for(let i=0;i<18;i++)tile(1560,.3,1052+i*3,144,.8,1.9,i%2?0x819645:0xba9e50);
 for(let i=0;i<240;i++){
  const x=1010+(i*197%777),z=[840,907,1090][i%3]+Math.sin(i*29)*7;
  if([1130,1400,1670].some(v=>Math.abs(v-x)<14))continue;
  tile(x,1.7,z,.55,3.6,.55,0x604432);walkColliders.push({x,z,radius:.35});
  tile(x,4.5,z,3,3+i%4,3,[0x407653,0x588252,0x829952][i%3],Math.sin(i)*.32)
 }
 for(const z of [1007,1009])tile(1400,.12,z,680,.13,.15,0x53565d);
 // Sheltered platforms along the rail corridor.
 for(const x of [1350,1730]){
  tile(x,.2,1000,42,.6,8,0x9aa3a2);
  tile(x,5,1000,43,.4,9,0x286775);
  for(const dx of [-18,-6,6,18]){
   tile(x+dx,2.5,998,.4,5,.4,0x435160);block(x+dx,998,.4,.4)
  }
  tile(x,.53,1003,41,.05,.45,0xfdb641)
 }
 // Harbor park. The perimeter path matches the population loop.
 for(const x of [1013,1090])tile(x,.02,546,6,.08,64,0xc8bfa8);
 for(const z of [517,575])tile(1051.5,.02,z,77,.08,6,0xc8bfa8);
 tile(1110,.02,546,34,.08,6,0xc8bfa8);
 for(const z of [530,563]){
  for(let i=0;i<6;i++){
   const x=1022+i*11;
   tile(x,2,z,.5,4,.5,0x634a36);block(x,z,.55,.55);
   tile(x,5,z,4,4.8,4,i%2?0x57824c:0x456d52,.25);
   tile(x,7,z,2.8,2.8,2.8,0x6a9150,-.34)
  }
  for(const x of [1038,1064]){
   tile(x,.5,z,4,.85,1,0x905f39);block(x,z,4,1);
   tile(x,1,z+.45,4,.8,.12,0x76502f)
  }
 }
 for(let z=505;z<584;z+=6){
  tile(1004,.68,z,.17,1.36,.17,0x476477);
  tile(1004,1.27,z+3,.16,.12,6,0xa2bbc0)
 }
 block(1004,547,.17,84);
 for(const x of [1120,1140,1390,1410,1660,1680]){
  tile(x,2,581,.19,4,.19,0x445660);block(x,581,.22,.22);
  tile(x,3.5,581,1.5,1.4,.15,0x296798);
  tile(x,3.5,581,1,.18,.17,0xffffff)
 }
 const tram=new T.Group();g.add(tram);
 box(tram,0,1.65,0,19,3,3,0x1b9995);
 box(tram,0,2,0,19.1,1.3,3.1,0x17354b);
 for(let i=-8;i<=8;i+=3)box(tram,i,2,0,.19,1.4,3.16,0xeae4cd);
 tram.position.set(1400,0,1008);
 // Low rolling headlands beyond the public promenade.
 for(let i=0;i<14;i++){
  const m=new T.Mesh(new T.IcosahedronGeometry(1,1),mat(i%2?0x597668:0x677f70));
  m.position.set(1920+25*Math.sin(i),-9,445+i*43);
  m.scale.set(114,55+37*Math.sin(i*1.7),95);g.add(m)
 }
 let time=0;
 return {festival,blocked:(x,z)=>Math.abs(z-1008)<1.9&&Math.abs(x-tram.position.x)<9.9,
 update(dt,x,z,ws,overview=false){
  festival.update(dt,x,z,ws,overview);
  parks.update(dt,x,z,ws,overview);
  g.visible=x>200||z>250;
  for(const o of buildings)o.visible=overview||z>=495||x<1280||Math.hypot(o.position.x-x,o.position.z-z)<510;
  if(!g.visible)return;
  time+=dt;
  const next=1400+320*Math.sin(time*.07);
  if(Math.abs(z-1008)>3||Math.abs(next-x)>11)tram.position.set(next,0,1008);
  else time-=dt;
  steam.update(dt,ws)
 }}
}
