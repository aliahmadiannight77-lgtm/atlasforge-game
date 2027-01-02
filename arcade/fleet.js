import {advance} from './movement.js';
// The same ride interface drives the touch HUD and the keyboard.
export function createFleet(T,parent,scenes,sea,blocked,displays=[],rides){
 const vehicles=new Map();
 let active=null;
 function add(id,label,x,size,asset,z=550){
  const group=new T.Group(),wheels=[],treads=[],air=asset===1028||asset===1032;
  parent.add(group);group.position.set(x,.1,z);
  function part(x,y,z,w,h,d,color){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
   m.position.set(x,y,z);group.add(m);return m
  }
  if(asset&&scenes.has(asset)){
   const art=scenes.get(asset).clone(),bounds=new T.Box3().setFromObject(art);
   const center=bounds.getCenter(new T.Vector3()),dim=bounds.getSize(new T.Vector3()),k=size/Math.max(dim.x,dim.z);
   art.scale.multiplyScalar(k);art.position.set(-center.x*k,-bounds.min.y*k,-center.z*k);
   const pivot=new T.Group();pivot.add(art);pivot.rotation.y=(dim.x>dim.z?Math.PI/2:0)+(asset===1006?Math.PI:asset===1028?Math.PI/2:0);group.add(pivot);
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
   const body=new T.MeshStandardMaterial({color:0xe66123,roughness:.27,metalness:.48});
   const glass=new T.MeshStandardMaterial({color:0x234459,metalness:.35,roughness:.16});
   function shell(points,width,material){
    const shape=new T.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:width,bevelThickness:.06,bevelSize:.06,bevelSegments:3});
    geo.translate(0,0,-width/2);geo.rotateY(Math.PI/2);
    const o=new T.Mesh(geo,material);o.castShadow=true;group.add(o)
   }
   shell([[-2.1,.45],[-2.15,.93],[-1.8,1.09],[1.3,1.03],[2.08,.84],[2.1,.45]],1.87,body);
   shell([[-1.68,1.05],[-1.19,1.59],[.28,1.59],[1.13,1.03]],1.65,glass);
   shell([[-1.32,1.57],[-1.12,1.65],[.25,1.65],[.4,1.58]],1.69,body);
   part(0,.56,2.15,1.56,.25,.1,0x192930);part(0,.51,-2.18,1.86,.17,.1,0x24343e);
   part(0,1.16,-1.95,1.89,.07,.29,0x263748);
   for(const s of [-1,1]){
    part(s*.89,1.34,-.45,.08,.54,.1,0x182939);
    part(s*1.02,1.2,.66,.28,.17,.24,0xe65e21);
    part(s*.99,.47,0,.12,.16,1.93,0x242a31);
    part(s*.7,.91,-2.16,.45,.13,.1,0xff3021)
   }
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
  const lamps=part(0,.83,-size*.48,1.5,.1,.09,0x662222);
  const eye=new T.Box3().setFromObject(group).max.y+.24;
  const glow=new T.Mesh(new T.ConeGeometry(air?.44:.15,1,10),new T.MeshBasicMaterial({color:air?0x55e5ff:0xffbe67,transparent:true,opacity:.68,depthWrite:false}));
  glow.rotation.x=-Math.PI/2;glow.visible=false;group.add(glow);
  vehicles.set(id,{eye,glow,speed:0,warning:'',homeZ:z,id,label,group,wheels,treads,air,lamps,x,z,y:.1,yaw:0,r:size*.55,motion:false,home:x})
 }
 add('taxi','خودروی شهری',1150,4.6);
 add('crawler','خودروی شنی نمایشی',1162,5,1006);
 add('glider','پرواز تفریحی',1180,12,1028);
 for(const {id,holder,s,pad} of displays){
  if(!scenes.has(id))continue;
  const pos=holder.getWorldPosition(new T.Vector3());holder.visible=false;if(pad)pad.visible=false;
  add('north-'+id,id===1006?'شنی نورث‌ویند':'پرواز نورث‌ویند',pos.x,s,id,pos.z)
 }
 const occupied=(x,z)=>[...vehicles.values()].some(v=>v!==active&&Math.hypot(x-v.x,z-v.z)<v.r+.25);
 function pose(v){
  const {x,z,y,yaw,id,label,motion,air,r}=v;
  return {sinking:v.fall?.time||0,eye:v.eye,speed:Math.round(Math.abs(v.speed)),warning:v.warning,id,label,x,z,y,yaw,motion,air,vehicle:true,parked:!air||y<.2,canExit:!v.fall&&!motion&&!v.speed&&(!air||y<.2),
   camera:[x-Math.sin(yaw)*r*3.7,y+r*1.7,z-Math.cos(yaw)*r*3.7],target:[x,y+1.4,z]}
 }
 function sync(v){
  v.glow.visible=v.motion;
  v.glow.scale.y=.42+Math.abs(v.speed)*.05;
  v.glow.position.set(0,.88,-v.r*.91-v.glow.scale.y/2);
  v.group.position.set(v.x,v.y,v.z);v.group.rotation.set(v.pitch||0,v.yaw,v.bank||0,'YXZ');
  v.lamps.material.emissive.set(v.motion?0xff8028:0x990000);return pose(v)
 }
 return {lift:sea.lift,occupied,blocked,
  near(x,z){if(rides?.near(x,z))return 'skywheel';for(const v of vehicles.values())if(Math.hypot(x-v.x,z-v.z)<v.r+2.8)return v.id;return sea.near(x,z)},
  board(id){if(id==='skywheel')return rides.board();active=vehicles.get(id);return active?pose(active):sea.board(id)},
  toggle(id){if(id==='skywheel')return rides.toggle();if(!active)return sea.toggle(id);active.warning="";active.motion=!active.motion;return sync(active)},
  step(id,f,s,dt){
   if(id==='skywheel')return rides.step();
   if(!active)return sea.step(id,f,s,dt);
   const v=active;
   if(v.fall){
    const t=v.fall.time+=dt;
    const drift=v.fall.speed*(1-Math.exp(-3*t))/3;
    v.x=v.fall.x+Math.sin(v.yaw)*drift;v.z=v.fall.z+Math.cos(v.yaw)*drift;
    v.y=Math.max(-6,v.fall.y-4*t*t);
    v.pitch=Math.sign(v.fall.speed)*Math.min(.86,t*.85);
    v.bank=.24*Math.sin(t*2);
    v.warning='خودرو در حال غرق شدن است';
    return {...sync(v),recovered:t>=2.2}
   }
   const d=advance(v,this,f,s,dt);
   for(const w of v.wheels)w.rotation.x+=d/.42;
   for(const t of v.treads)t.position.z=(t.position.z-d+6.3)%4.2-2.1;
   return sync(v)
  },
  exit(id,force){
   if(id==='skywheel')return rides.exit();
   if(!active)return sea.exit(id,force);
   const v=active;
   if(force){Object.assign(v,{fall:null,x:v.home,z:v.homeZ,speed:0,bank:0,pitch:0,warning:"",y:.1,yaw:0,motion:false});sync(v);active=null;return null}
   if(!pose(v).canExit)return null;
   for(let i=0;i<12;i++){
    const x=v.x+(v.r+1)*Math.cos(i*Math.PI/6),z=v.z+(v.r+1)*Math.sin(i*Math.PI/6);
    if(this.free(x,z)&&Math.abs(this.surface(x,z)-v.y)<.5){active=null;return {x,z,y:this.surface(x,z),yaw:v.yaw}}
   }
   return null
  }
 }
}
