// The same ride interface drives the touch HUD and the keyboard.
export function createFleet(T,parent,scenes,sea,blocked){
 const vehicles=new Map();
 let active=null;
 function add(id,label,x,size,asset){
  const group=new T.Group(),wheels=[],treads=[],air=id==='glider';
  parent.add(group);group.position.set(x,.1,550);
  function part(x,y,z,w,h,d,color){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
   m.position.set(x,y,z);group.add(m);return m
  }
  if(asset&&scenes.has(asset)){
   const art=scenes.get(asset).clone(),bounds=new T.Box3().setFromObject(art);
   const center=bounds.getCenter(new T.Vector3()),dim=bounds.getSize(new T.Vector3()),k=size/Math.max(dim.x,dim.z);
   art.scale.multiplyScalar(k);art.position.set(-center.x*k,-bounds.min.y*k,-center.z*k);
   const pivot=new T.Group();pivot.add(art);pivot.rotation.y=dim.x>dim.z?Math.PI/2:0;group.add(pivot);
   if(!air){
    const half=Math.min(dim.x,dim.z)*k/2;
    for(const side of [-1,1])for(let j=0;j<14;j++){
     treads.push(part(side*half,.24,j*.3-2.1,.1,.29,.2,0x343c3c))
    }
   }
  }else if(air){
   part(0,1,0,2,2,10,0xddddee);part(0,1,0,11,.22,2,0x238b98)
  }else{
   const track=id==='crawler';
   part(0,.86,0,2,.8,4.3,track?0x678e79:0xe58332);
   part(0,1.53,-.15,1.78,.72,2.55,0x214052);
   part(0,1.94,-.15,1.87,.12,2.69,0xf0e4ca);
   for(const s of [-1,1]){
    part(.72*s,.93,2.16,.42,.21,.08,0xffebac);
    if(track)part(s,.5,0,.49,.9,4.5,0x233035);
    for(const z of track?[-1.5,-.75,0,.75,1.5]:[-1.38,1.38]){
     const tire=new T.Mesh(new T.CylinderGeometry(.41,.41,.44,14),new T.MeshStandardMaterial({color:0x242a32}));
     tire.rotation.z=Math.PI/2;tire.position.set(s,.42,z);group.add(tire);
     const spoke=part(s*1.26,.42,z,.09,.56,.13,0xb5c4c4);wheels.push(spoke)
    }
   }
  }
  const lamps=part(0,.88,-size*.5,1.5,.13,.09,0x662222);
  vehicles.set(id,{id,label,group,wheels,treads,air,lamps,x,z:550,y:.1,yaw:0,r:size*.55,motion:false,home:x})
 }
 add('taxi','خودروی شهری',1150,4.6);
 add('crawler','خودروی شنی نمایشی',1162,5,1006);
 add('glider','پرواز تفریحی',1180,12,1028);
 const occupied=(x,z)=>[...vehicles.values()].some(v=>v!==active&&Math.hypot(x-v.x,z-v.z)<v.r+.25);
 function pose(v){
  const {x,z,y,yaw,id,label,motion,air,r}=v;
  return {id,label,x,z,y,yaw,motion,air,vehicle:true,parked:!air||y<.2,canExit:!motion&&(!air||y<.2),
   camera:[x-Math.sin(yaw)*r*3.7,y+r*1.7,z-Math.cos(yaw)*r*3.7],target:[x,y+1.4,z]}
 }
 function sync(v){
  v.group.position.set(v.x,v.y,v.z);v.group.rotation.y=v.yaw;
  v.lamps.material.emissive.set(v.motion?0xff8028:0x990000);return pose(v)
 }
 return {lift:sea.lift,occupied,blocked,
  near(x,z){for(const v of vehicles.values())if(Math.hypot(x-v.x,z-v.z)<v.r+2.8)return v.id;return sea.near(x,z)},
  board(id){active=vehicles.get(id);return active?pose(active):sea.board(id)},
  toggle(id){if(!active)return sea.toggle(id);active.motion=!active.motion;return sync(active)},
  step(id,f,s,dt){
   if(!active)return sea.step(id,f,s,dt);
   const v=active;
   if(v.motion)v.yaw-=s*dt*1.55;
   const speed=v.air?48:16;
   const d=v.motion?f*dt*speed:0,x=v.x+d*Math.sin(v.yaw),z=v.z+d*Math.cos(v.yaw);
   if(v.air){
    if(v.motion)v.y=Math.min(165,v.y+dt*35);
    else if(this.surface(v.x,v.z)<.15&&this.clear(v,v.x,v.z))v.y=Math.max(.1,v.y-dt*35);
    if(v.y>=165&&Math.abs(x)<1750&&x>-1040&&Math.abs(z)<1100){v.x=x;v.z=z}
   }else if(d&&this.clear(v,x,z)){
    v.x=x;v.z=z;v.y=this.surface(x,z)+.05;for(const w of v.wheels)w.rotation.x+=d/.42;
    for(const t of v.treads)t.position.z=(t.position.z-d+6.3)%4.2-2.1
   }
   return sync(v)
  },
  clear(v,x,z){
   for(let i=0;i<=12;i++){
    const a=i*Math.PI/6,r=i===12?0:v.r;
    if(Math.abs(this.surface(x+r*Math.cos(a),z+r*Math.sin(a))-this.surface(x,z))>1.4||!this.free(x+r*Math.cos(a),z+r*Math.sin(a)))return false
   }
   return true
  },
  exit(id,force){
   if(!active)return sea.exit(id,force);
   const v=active;
   if(force){Object.assign(v,{x:v.home,z:550,y:.1,yaw:0,motion:false});sync(v);active=null;return null}
   if(!pose(v).canExit)return null;
   for(let i=0;i<12;i++){
    const x=v.x+(v.r+1)*Math.cos(i*Math.PI/6),z=v.z+(v.r+1)*Math.sin(i*Math.PI/6);
    if(this.free(x,z)){active=null;return {x,z,y:.1,yaw:v.yaw}}
   }
   return null
  }
 }
}
