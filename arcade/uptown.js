// North Prism. Keep the boulevard on the city centreline and the eastern
// service lane clear of the cargo pier. Dimensions are world units.
export const avenues=[-104,-52,0,52,104];
export const streets=Array.from({length:7},(_,i)=>-128-i*96);
export function createUptown({T,outdoors,mat,batchBox,walkColliders,roadLamp,panel,streetLampMaterial}){
 const city=new T.Group();city.name='North Prism';outdoors.add(city);
 const asphalt=mat(0x414953),paving=mat(0xbab9af),cream=mat(0xeee4cc),steel=mat(0x263e50),copper=mat(0xb26442);
 const stone=[cream,mat(0xa6b8bf),mat(0xd0a780),mat(0xc8cdc9),mat(0xb88a77)];
 const glass=[mat(0x345869,.28,.31),mat(0x274555,.31,.23),mat(0x54818c,.24,.25)];
 const gold=mat(0xe4b35a),green=mat(0x548153);
 const box=(...a)=>batchBox(city,...a);
 const block=(x,z,w,d)=>walkColliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
 let seed=927;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const foliage=[];
 function tree(x,z){
  const h=4+rand()*3;
  box(x,h*.38,z,.36,h*.76,.36,mat(0x644738));block(x,z,.36,.36);
  for(let i=0;i<4;i++)foliage.push([x+Math.sin(2*i),h+.51*i,z+Math.cos(2*i),1.25+rand()*.65,rand()*3,i])
 }
 // Instanced floors and recessed shop fronts, with a second tier on towers.
 function building(x,z,w,d,floors,i){
  const wall=stone[i%stone.length],windows=glass[i%glass.length],accent=i%3?steel:copper;
  block(x,z,w,d);
  box(x,2.35,z,w,4.7,d,windows);
  for(const s of [-1,1]){
   for(const a of [-1,0,1])box(x+a*(w/2-.4),2.4,z+s*d/2,.72,4.8,.56,wall);
   box(x,3.9,z+s*(d/2+.5),w,.32,1.8,accent);
   box(x,3.64,z+s*(d/2+.9),w*.8,.16,.3,streetLampMaterial)
  }
  let y=4.7;
  for(let k=0;k<floors;k++){
   const inset=floors>12&&k>=floors-4?4:0;
   const a=w-inset,b=d-inset;
   box(x,y+.35,z,a+.6,.7,b+.6,wall);
   box(x,y+2,z,a,2.6,b,windows);
   for(const s of [-1,1]){
    if(i%2===0)box(x,y+1,z+s*(b/2+.4),a*.86,.34,1.3,cream);
    if(rand()<.24)box(x+s*a*.24,y+2,z+b/2+.04,3,1.6,.1,streetLampMaterial)
   }
   y+=3.3
  }
  const cap=floors>12?4:0;
  box(x,y+.32,z,w-cap+.6,.64,d-cap+.6,wall);
  box(x,y+1.9,z,w*.47,2.6,d*.38,accent);
  for(const s of [-1,1]){
   for(const u of [-.42,-.22,0,.22,.42]){
    const h=floors>12?y-13.2:y;
    box(x+u*w,h/2+2.35,z+s*(d/2+.15),.42,h-4.7,.45,i%2?wall:accent);
    box(x+s*(w/2+.15),h/2+2.35,z+u*d,.45,h-4.7,.42,wall)
   }
  }
  if(floors>16){
   box(x,y+6,z,.36,10,.36,steel);box(x,y+11,z,.55,.55,.55,streetLampMaterial)
  }
 }
 for(const x of avenues){
  box(x,.02,-414,x===0?18:12,.09,594,asphalt);
  for(let z=-692;z<-121;z+=10)if(streets.every(k=>Math.abs(k-z)>10))box(x,.086,z,.23,.02,5,gold)
 }
 for(const z of streets){
  box(0,.026,z,221,.09,14,asphalt);
  for(let x=-95;x<105;x+=10)if(avenues.every(k=>Math.abs(k-x)>9))box(x,.09,z,5,.02,.22,cream);
  for(const x of avenues)for(let k=-4;k<=4;k++)box(x+k*1.1,.09,z+9,.55,.02,3,cream)
 }
 for(let row=0;row<6;row++)for(let col=0;col<4;col++){
  const x=-78+52*col,z=-176-96*row,i=4*row+col;
  box(x,.065,z,34,.14,82,paving);
  for(const s of [-1,1]){
   roadLamp(city,x,.12,z+s*39,-s);block(x,z+s*39,.6,.6);
   for(const j of [-30,-10,10,30])tree(x+s*15,z+j)
  }
  if([2,8,15,21].includes(i)){
   for(const s of [-1,1]){
    box(x,.15,z+s*19,24,.08,29,green);
    for(const a of [-1,1])tree(x+a*6,z+19*s);
    box(x,.54,z+s*4,7,.8,1,copper);block(x,z+s*4,7,1)
   }
   continue
  }
  for(const s of [-1,1]){
   const floors=3+Math.floor(rand()*(row===2||row===3?21:8));
   building(x,z+s*18,19+rand()*5,22+rand()*8,floors,i+(s>0?1:0))
  }
 }
 // Planted promenade and a pale beach along the open northern shoreline.
 box(133,.02,-515,44,.12,410,green);
 box(162,-.11,-580,24,.29,260,mat(0xc9b58e));
 box(144,.08,-515,7,.065,410,paving);
 for(const z of streets.slice(2)){
  box(128,.086,z,36,.06,5,paving);
  if(z<-410)box(150,.09,z,17,.06,5,paving)
 }
 for(let z=-692;z<-330;z+=12){
  if(streets.some(v=>Math.abs(v-z)<6))continue;
  tree(118+rand()*12,z);tree(136,z);
  if(z%24===-20){
   box(140,.55,z,1,.95,4,copper);block(140,z,1,4)
  }
 }
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat(0xffffff),foliage.length);
 const temp=new T.Object3D();
 foliage.forEach(([x,y,z,r,a,i],n)=>{
  temp.position.set(x,y,z);temp.rotation.set(.2,a,.33);temp.scale.set(r,r*1.35,r*.97);temp.updateMatrix();
  crowns.setMatrixAt(n,temp.matrix);
  crowns.setColorAt(n,new T.Color([0x245841,0x3e754b,0x53813d,0x76a04c][i]))
 });
 crowns.castShadow=crowns.receiveShadow=true;city.add(crowns);
 for(const x of [-32,-20]){box(x,3,-144,.18,6,.18,steel);block(x,-144,.18,.18)}
 panel(city,'NORTH  •  PRISM',-26,6,-144,14);
 return city
}
