import {buildAirport} from './airport.js';
import {buildFair} from './funfair.js';
import {buildZoo} from './zoo.js';
import {buildArena} from './arena.js';

export const destinations={
 airport:{label:'فرودگاه مسافربری شهر',x:0,z:1262,yaw:0,mark:'فرودگاه شهری',icon:'✈'},
 fair:{label:'شهربازی شفق',x:775,z:1559,mark:'شهربازی',icon:'★'},
 zoo:{label:'باغ وحش دشت سبز',x:1340,z:1652,mark:'باغ‌وحش',icon:'◆'},
 arena:{label:'استادیوم فوتبال پریزم',x:1800,z:1554,mark:'استادیوم',icon:'⚽'}
};
export function festivalLand(x,z,r=0){
 return x>=-600-r&&x<=1990+r&&z>=1120-r&&z<=1740+r
}
export function createFestival(T,outdoors,colliders,panel,meadowMap){
 const sections=[],lighting=new T.MeshBasicMaterial({color:0xffffff});
 const paint=new T.MeshStandardMaterial({roughness:.72,metalness:.08});
 const shapes={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,10,7),rock:new T.IcosahedronGeometry(1,0),tube:new T.CylinderGeometry(1,1,1,16),cone:new T.CylinderGeometry(.1,1,1,16)};
 const lawn=new T.MeshStandardMaterial({map:meadowMap,polygonOffset:true,polygonOffsetUnits:3,roughness:1,color:0xbed39a});
 const layers=[paint,...[1,2,3].map(n=>Object.assign(paint.clone(),{polygonOffset:true,polygonOffsetUnits:-2*n}))];
 const clock=[],batches=new Map(),tmp=new T.Object3D();
 let seed=91023;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function section(cx,cz,range){
  const root=new T.Group();root.position.set(cx,0,cz);outdoors.add(root);sections.push({root,cx,cz,range});
  function group(x=0,y=0,z=0,parent=root){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
  function put(shape,x,y,z,w,h,d,c,parent=root,rot=0,lit=false){
   const layer=shape==='box'&&h===.06?(y<.04?1:y<.049?2:3):0;
   const key=layer+"-"+parent.id+'-'+shape+'-'+lit;
   if(!batches.has(key))batches.set(key,{shape,parent,lit,layer,items:[]});
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
   if(typeof rot==='number')tmp.rotation.set(0,rot,0);else tmp.quaternion.copy(rot);
   tmp.updateMatrix();batches.get(key).items.push([tmp.matrix.clone(),c])
  }
  const box=(...v)=>put('box',...v),ball=(...v)=>put('ball',...v);
  function cyl(x,y,z,r,h,c,p,cone=false){put(cone?'cone':'tube',x,y,z,r,h,r,c,p)}
  function bar(a,b,r,c,p,lit=false){
   const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),length=d.length();
   v.addScaledVector(d,.5);
   put('tube',v.x,v.y,v.z,r,length,r,c,p,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),lit)
  }
  function block(x,z,w,d){
   if(!d)colliders.push({x:cx+x,z:cz+z,radius:w});
   else colliders.push({minX:cx+x-w/2,maxX:cx+x+w/2,minZ:cz+z-d/2,maxZ:cz+z+d/2})
  }
  function tree(x,z,h=6,solid=true,parent=root){
   cyl(x,h*.35,z,.05*h,h*.72,0x714833,parent);
   for(let i=0;i<3;i++)put('rock',x+Math.sin(i*2.1)*h*.18,h*(.78+i*.06),z+Math.cos(i*2.1)*h*.17,h*.32,h*(.31+rnd()*.23),h*.33,[0x277455,0x55954c,0x85ac4b][i],parent,rnd()*6);
   if(solid)block(x,z,.05*h)
  }
  function sign(x,y,z,w,text){
   box(x,y,z,w+.35,w/4+.35,.36,0x183744);
   panel(root,text,x,y,z+.21,w);panel(root,text,x,y,z-.21,w,Math.PI)
  }
  function lamp(x,z){
   cyl(x,3,z,.11,6,0x233d50);ball(x,6,z,.43,.63,.43,0xffdb86,root,0,true);block(x,z,.15)
  }
  const path=(x,z,w,d,color=0xe0c49b,y=.038)=>box(x,y,z,w,.06,d,color);
  return {T,root,group,box,ball,cyl,put,bar,block,tree,sign,lamp,path,rnd,animate:fn=>clock.push({fn,root})}
 }
 const road=section(0,0,3000);
 const base=new T.Mesh(new T.BoxGeometry(2590,.52,620),lawn);base.position.set(695,-.26,1430);base.receiveShadow=true;outdoors.add(base);
 road.path(860,1170,2200,18,0x46525b);
 road.path(1400,1117,16,106,0x46525b,.043);
 road.path(1400,1063,16,6,0x46525b,.043);
 for(let x=-228;x<1960;x+=12)road.path(x,1170,6,.22,0xffdb80,.08);
 for(const x of [775,1340,1800]){
  road.path(x,1209,17,63,0x46525b);
  for(let i=-6;i<=6;i+=2)road.path(x+i,1178,1,5,0xf5edd7,.09);
  for(const s of [-1,1]){
   road.path(x+s*38,1220,56,30,0x596068);
   for(let i=0;i<13;i++)road.path(x+s*(13+i*4),1211,.13,10,0xffffff,.08)
  }
 }
 for(let x=508;x<1988;x+=21){
  if(Math.abs(x-1400)>14)road.tree(x,1141,7+rnd()*8);
  road.tree(x,1726,6+rnd()*10);road.lamp(x,1158)
 }
 const rides=buildFair(section(775,1460,820));
 buildZoo(section(1340,1460,730));
 buildArena(section(1800,1460,700));
 buildAirport(section(0,1300,1100));
 for(const {shape,parent,lit,layer,items} of batches.values()){
  const m=new T.InstancedMesh(shapes[shape],lit?lighting:layers[layer],items.length);
  items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(color))});
  m.castShadow=m.receiveShadow=!lit;parent.add(m)
 }
 batches.clear();
 let time=0;
 function update(dt,x,z,ws,overview){
  time+=dt;lighting.color.setScalar(1.2+2*(ws?.night||0));
  for(const {root,cx,cz,range} of sections)root.visible=overview||Math.hypot(x-cx,z-cz)<range;
  for(const {fn,root} of clock)if(root.visible)fn(time,dt)
 }
 update(0,0,0);
 return {update,rides}
}
