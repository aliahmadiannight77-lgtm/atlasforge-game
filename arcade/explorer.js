import {deck,rail} from './causeway.js';
import {destinations} from './festival.js';
import {parks} from './energy.js';
import {eastSurface} from './east.js';
// First-person scenic pedestrian exploration. No weapon or vehicle controls.
import {createRideCamera} from './ride-camera.js';
import {PLAYER_EYE_HEIGHT,PLAYER_RADIUS,createCollisionIndex} from './collision.js';
export {PLAYER_EYE_HEIGHT,PLAYER_RADIUS,createCollisionIndex};
const WALK_SPEED=4.0,RUN_SPEED=8.0,MAX_STEP=.36,MAX_SLOPE=1.15;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), lerp=(a,b,t)=>a+(b-a)*t;
const finite=Number.isFinite;
const unitYaw=n=>Math.atan2(Math.sin(n),Math.cos(n));
export function createExplorer(T,camera,onZone){
 const arms=new T.Group();arms.name='Player sleeves';arms.visible=false;camera.add(arms);
 const material=(color,r=.82)=>new T.MeshStandardMaterial({color,roughness:r});
 const jacket=material(0x344654),cuff=material(0x697b7c),skin=material(0xb38a70);
 function makeArm(sign){
  const arm=new T.Group();arm.position.set(sign*.23,-.39,-.43);arm.rotation.set(.12,sign*-.09,sign*.14);
  const sleeve=new T.Mesh(new T.CapsuleGeometry(.055,.24,4,8),jacket);
  sleeve.rotation.x=Math.PI*.43;sleeve.position.set(0,-.03,.06);arm.add(sleeve);
  const band=new T.Mesh(new T.CylinderGeometry(.055,.052,.046,9),cuff);
  band.rotation.x=Math.PI*.43;band.position.set(0,-.005,-.09);arm.add(band);
  const wrist=new T.Mesh(new T.CapsuleGeometry(.033,.025,4,7),skin);
  wrist.rotation.x=Math.PI*.43;wrist.position.set(0,.004,-.13);arm.add(wrist);
  const hand=new T.Mesh(new T.CapsuleGeometry(.042,.069,4,8),skin);
  hand.rotation.x=Math.PI*.43;hand.position.set(0,.014,-.182);hand.scale.set(1,.95,.8);arm.add(hand);
  const thumb=new T.Mesh(new T.CapsuleGeometry(.016,.037,3,6),skin);
  thumb.rotation.set(.7,0,sign*.55);thumb.position.set(sign*-.035,.014,-.176);arm.add(thumb);
  for(let i=0;i<4;i++){const finger=new T.Mesh(new T.CapsuleGeometry(.012,.030-i*.003,3,5),skin);
   finger.rotation.x=Math.PI*.65;finger.position.set((i-1.5)*.018,.008,-.225+i*.003);arm.add(finger)}
  arms.add(arm);return arm
 }
 const left=makeArm(-1),right=makeArm(1);
 const places={
  uptown:{label:'شمال شهر پریزم',p:[0,.08,-138],yaw:Math.PI},
  freight:{label:'اسکلهٔ تجاری بندر شهر',p:[259,.48,-32],yaw:Math.PI/2},
  hydro:{label:'نیروگاه تلمبه‌ذخیره‌ای اکو',p:[-360,.08,36],yaw:0},
  crossing:{label:'پل فرودگاه شهری',p:[-920,.08,590],yaw:Math.atan2(760,580)},
  ...Object.fromEntries(Object.entries(destinations).map(([id,d])=>[id,{label:d.label,p:[d.x,.08,d.z],yaw:d.yaw??Math.PI}])),
  ...Object.fromEntries(parks.map(([id,label,name,z])=>[id,{label:label+' · '+name,p:[1540,.1,z+119],yaw:Math.PI}])),
  park:{label:'پارک ساحلی',p:[1052,.08,546],yaw:Math.PI/2},
  yard:{label:'محوطه خودروهای نورث‌ویند',p:[-470,0,-338],yaw:Math.PI},
  depot:{label:'پارکینگ و پرواز',p:[1146,.08,550],yaw:Math.PI},
  aurora:{label:'نیروگاه اتمی',p:[1130,.08,795],yaw:Math.PI},
  helio:{label:'مزرعه خورشیدی',p:[1400,.08,795],yaw:Math.PI},
  delta:{label:'نیروگاه سیکل ترکیبی',p:[1670,.08,795],yaw:Math.PI},

  city:{label:'شهر Prism',p:[0,0,84],yaw:Math.PI},
  airfield:{label:'بازدید Northwind',p:[-163,0,-209],yaw:-Math.PI*.63},
  marina:{label:'بندر شهر',p:[145,0,100],yaw:Math.PI*.35},
  bridge:{label:'پل معلق',p:[560,20,380],yaw:Math.PI/2},
  coast:{label:'بندر شرقی',p:[1108,0,315],yaw:-Math.PI/2},
  forest:{label:'جنگل Echo',p:[-155,0,283],yaw:-Math.PI/2},
  tunnel:{label:'ورودی تونل جاده‌ای',p:[-151,0,355],yaw:-Math.PI/2},
  dhow:{label:'عرشه بازدید عمومی',p:[205.6,.48,104.7],yaw:0},
  museum:{label:'اسکله موزه',p:[1005,.035,52],yaw:-Math.PI/2},
  carrier:{label:'بازدید نمایشی ناو',p:[982,.48,-255],yaw:-Math.PI/2},
  gallery:{label:'گالری زیرزمینی',p:[-430,-120,416],yaw:Math.PI}
 };
 let x=0,z=84,ground=0,eyeGround=0,yaw=Math.PI,pitch=0,targetYaw=yaw,targetPitch=0,phase=0,walkBlend=0,enabled=false,zone='city',terrain=null,landscape={},coastSurface=null,coastBlocked=null;
 let rideApi=null,riding=null,rideReturn=null,rideHeading=null,ridePose=null;
 let rideOrbitYaw=0,rideOrbitElevation=0,rideZoom=1,rideTopDown=false;
 let vx=0,vz=0,cityCollide=createCollisionIndex(),landCollide=createCollisionIndex(),galleryCollide=null,unbindControls=null;
 const eye=new T.Vector3(),look=new T.Vector3(),fwd=new T.Vector3();
 const publicLand=(X,Z)=>X>=-1066&&X<=174&&Z>=-880&&Z<=630;
 function setTerrain(fn){terrain=typeof fn==='function'?fn:null}
 function setBlockers(b){cityCollide=createCollisionIndex(b||[]);if(enabled&&!isFree(x,z)){relocate();updateCamera()}}
 function setLandscape(api={}){
  landscape=api||{};landCollide=createCollisionIndex(landscape.walkColliders||[]);galleryCollide=Array.isArray(landscape.galleryColliders)?createCollisionIndex(landscape.galleryColliders):null;
  if(enabled&&!isFree(x,z)){relocate();updateCamera()}
 }
 function setCoast(waterfront,blocked,scenicRide=null){rideApi=scenicRide;if(rideApi){rideApi.free=isFree;rideApi.surface=surface;rideApi.water=water;}coastSurface=typeof waterfront==='function'?waterfront:null;coastBlocked=typeof blocked==='function'?blocked:null;if(enabled&&!isFree(x,z)){relocate();updateCamera()}}
 function bridge(X,Z){
  if(Math.abs(Z-380)>9.3||X<73||X>1100)return null;
  const h=terrain?.(X,Z);
  if(finite(h))return h;
  if(X<174)return .08+(X-73)/101*19.92;
  if(X>1012)return 20-(X-1012)/88*19.92;
  return 20
 }
 function isTunnel(X,Z){return landscape.isTunnel?.(X,Z)??(Math.abs(Z-355)<=7.6&&X>=-655&&X<=-203)}
 function surface(X,Z){
  if(zone==='gallery')return -120+.025;
  const seaDeck=deck(X,Z);if(seaDeck!==null)return seaDeck;
  const east=eastSurface(X,Z);if(east!==null)return east;
  const bridgeY=bridge(X,Z);if(bridgeY!==null)return bridgeY;
  const c=coastSurface?.(X,Z);if(finite(c))return publicLand(X,Z)?Math.max(c,terrain?.(X,Z)??0):c;
  if(isTunnel(X,Z))return .08;
  if(!publicLand(X,Z))return null;
  const h=terrain?.(X,Z);return finite(h)?h:0
 }
 // Exact exhibit pedestal footprints rather than broad legacy exclusion circles.
 const galleryFallback=createCollisionIndex([
  ...[[-31,8],[31,8],[0,-41]].map(([a,b])=>({minX:-430+a-13.5,maxX:-430+a+13.5,minZ:355+b-6.5,maxZ:355+b+6.5})),
  ...[[-66,-51],[66,-51],[-66,5],[66,5],[-65,51],[65,51],[0,-64]].map(([a,b])=>({minX:-430+a-13,maxX:-430+a+13,minZ:355+b-13,maxZ:355+b+13})),
  ...[-30,30].flatMap(a=>[-53,51].map(b=>({minX:-430+a-4.5,maxX:-430+a+4.5,minZ:355+b-1.75,maxZ:355+b+1.75}))),
  ...[-39,39].flatMap(a=>[-27,27].map(b=>({minX:-430+a-2.4,maxX:-430+a+2.4,minZ:355+b-.9,maxZ:355+b+.9})))
 ]);
 function isFree(X,Z){
  const h=surface(X,Z);if(!finite(h))return false;
  if(zone==='gallery'){
   if(X<-529+PLAYER_RADIUS||X>-331-PLAYER_RADIUS||Z<264+PLAYER_RADIUS||Z>447-PLAYER_RADIUS)return false;
   return !(galleryCollide||galleryFallback)(X,Z,h)
  }
  if(rail(X,Z))return false;
  if(rideApi?.occupied?.(X,Z)||rideApi?.blocked?.(X,Z))return false;
  const onBridge=bridge(X,Z)!==null, onCoast=finite(coastSurface?.(X,Z));
  if(landscape.walkable?.(X,Z,zone)===false&&!onCoast)return false;
  if(onCoast&&!onBridge)return !coastBlocked?.(X,Z,PLAYER_RADIUS)&&(!publicLand(X,Z)||(!cityCollide(X,Z,h)&&!landCollide(X,Z,h)));
  if(onBridge)return !rideApi?.lift?.blocked(X,Z)&&!([375,811].some(p=>Math.abs(p-X)<4.3)&&Math.abs(Z-380)>8.2);
  if(isTunnel(X,Z))return true;
  return !cityCollide(X,Z,h)&&!landCollide(X,Z,h)
 }
 // Null denotes open water only outside the gallery. Never confuse solid
 // scenery, a raised gate, a ship deck or a bridge rail with a shoreline.
 function water(X,Z){
  if(X>=174&&X<=1012&&Math.abs(Z-380)<=10.5)return false; // suspension bridge guardrails
  return zone!=='gallery'&&surface(X,Z)===null&&!rail(X,Z)
 }
 function canStep(X,Z){
  const h=surface(X,Z);if(!isFree(X,Z)||!finite(h))return false;
  const distance=Math.hypot(X-x,Z-z);
  // Gradual slopes and small real curbs are traversable; walls and cliffs are not.
  return Math.abs(h-ground)<=Math.max(MAX_STEP,MAX_SLOPE*distance)
 }
 const rig=createRideCamera(T,camera);
 let first=false;
 function switchCamera(){
  if(!ridePose?.vehicle)return false;
  first=!first;rideTopDown=false;rideOrbitYaw=rideOrbitElevation=0;rig.transition();updateCamera();return true
 }
 function updateCamera(dt=0){
  if(riding&&ridePose?.camera){
   rig.update(ridePose,rideOrbitYaw,rideOrbitElevation,rideZoom,rideTopDown,first,dt);return
  }
  const amount=globalThis.document?.documentElement?.dataset?.prismMotion==='reduced'?0:walkBlend;
  const bob=Math.sin(phase*2)*.021*amount,sway=Math.sin(phase)*.014*amount;
  eye.set(x+Math.cos(yaw)*sway,eyeGround+PLAYER_EYE_HEIGHT+bob+jumpHeight,z-Math.sin(yaw)*sway);
  camera.position.copy(eye);
  fwd.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  camera.lookAt(look.copy(eye).add(fwd));
  const lower=Math.tan((camera.fov||60)*Math.PI/360)*.48;
  left.position.y=-lower+Math.sin(phase)*.018*walkBlend;right.position.y=-lower-Math.sin(phase)*.018*walkBlend;
  left.rotation.x=.12+Math.sin(phase)*.06*walkBlend;right.rotation.x=.12-Math.sin(phase)*.06*walkBlend
 }
 function relocate(){
  if(isFree(x,z)){ground=eyeGround=surface(x,z);return true}
  const ox=x,oz=z;
  for(let r=.5;r<=18;r+=.5){for(let i=0;i<16;i++){const a=i*Math.PI/8,X=ox+Math.cos(a)*r,Z=oz+Math.sin(a)*r;
   if(isFree(X,Z)){x=X;z=Z;ground=eyeGround=surface(X,Z);return true}
  }}return false
 }
 let jumpHeight=0,jumpSpeed=0,spaceHeld=false;
 let fall=null;
 function stop(){fall=null;jumpHeight=jumpSpeed=0;vx=vz=0;walkBlend=0;phase=0}
 function goto(name){
  if(!places[name])return false;if(riding)leaveRide(true);zone=name;const a=places[name];[x,ground,z]=a.p;
  stop();yaw=targetYaw=a.yaw;pitch=targetPitch=0;
  const h=surface(x,z);ground=eyeGround=finite(h)?h:ground;
  relocate();updateCamera();onZone?.(name,a.label);return true
 }
 function restore(saved){
  if(!saved||!places[saved.zone]||!Array.isArray(saved.position)||saved.position.length!==3||!saved.position.every(finite))return false;
  goto(saved.zone);const [X,Y,Z]=saved.position,h=surface(X,Z);
  if(finite(h)&&Math.abs(h-Y)<4){const prior=[x,ground,z];x=X;z=Z;ground=eyeGround=h;if(!relocate()){[x,ground,z]=prior;eyeGround=ground}}
  if(finite(saved.yaw))yaw=targetYaw=unitYaw(saved.yaw);
  if(finite(saved.pitch))pitch=targetPitch=clamp(saved.pitch,-1.25,1.25);
  stop();updateCamera();return true
 }
 function enable(name='city'){enabled=true;arms.visible=true;goto(name)}
 function disable(){if(riding)leaveRide(true);enabled=false;arms.visible=false;stop();if(globalThis.document?.pointerLockElement)globalThis.document.exitPointerLock?.()}
 function turn(dx,dy){
  if(!enabled||!finite(dx)||!finite(dy))return false;
  if(riding){rideOrbitYaw=unitYaw(rideOrbitYaw-clamp(dx,-180,180)*.005);rideOrbitElevation=clamp(rideOrbitElevation-clamp(dy,-180,180)*.004,-1.2,1.5);rideTopDown=false;updateCamera();return true}
  targetYaw=unitYaw(targetYaw-clamp(dx,-180,180)*.0028);
  targetPitch=clamp(targetPitch-clamp(dy,-180,180)*.0026,-1.25,1.25);
  return true
 }
 function step(keys,dt){
  if(!enabled||!finite(dt)||dt<=0)return false;
  // Frame stalls must not cause a large teleport. Small swept increments dodge tunnelling.
  dt=Math.min(dt,.09);
  if(fall){
   const t=fall.time+=dt;
   if(t>=fall.duration){goto(zone);return true}
   const drift=(1-Math.exp(-3*t))/3;
   x=fall.x+fall.dx*drift;z=fall.z+fall.dz*drift;
   ground=eyeGround=Math.max(-4.4,fall.y+fall.up*t-8*t*t);
   updateCamera();return true
  }
  const lookDelta=unitYaw(targetYaw-yaw),tilt=targetPitch-pitch,lookMoving=Math.abs(lookDelta)+Math.abs(tilt)>.0001;
  const response=1-Math.exp(-23*dt);yaw=unitYaw(yaw+lookDelta*response);pitch+=tilt*response;
  const press=keys.has("space");
  if(press&&!spaceHeld&&!riding&&jumpHeight===0)jumpSpeed=6.4;
  spaceHeld=press;
  const forward=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
  const side=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
  if(riding){
   const pose=rideApi?.step?.(riding,forward,side,dt);if(!pose)return false;
   if(pose.recovered){leaveRide(true);return true}
   const changed=rig.moving||!ridePose||pose.speed!==ridePose.speed||pose.y!==ridePose.y||Math.abs(pose.x-x)+Math.abs(pose.z-z)+Math.abs(unitYaw(pose.yaw-yaw))>.0001||pose.motion!==ridePose.motion||pose.canExit!==ridePose.canExit||pose.wakeParticles>0||((ridePose.wakeParticles??0)!==(pose.wakeParticles??0));
   ridePose=pose;x=pose.x;z=pose.z;ground=eyeGround=pose.y;yaw=targetYaw=unitYaw(pose.yaw);pitch=targetPitch=pose.pitch??-.55;
   if(changed)updateCamera(dt);return changed
  }
  const moving=!!(forward||side),speed=keys.has('shift')?RUN_SPEED:WALK_SPEED,n=Math.hypot(forward,side)||1;
  const tx=(Math.sin(yaw)*forward-Math.cos(yaw)*side)*speed/n,tz=(Math.cos(yaw)*forward+Math.sin(yaw)*side)*speed/n;
  const accel=1-Math.exp(-(moving?13:24)*dt);
  vx=lerp(vx,tx,accel);vz=lerp(vz,tz,accel);
  if(Math.hypot(vx,vz)<.012&&!moving){vx=vz=0}
  const dx=vx*dt,dz=vz*dt,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.11)),ox=x,oz=z;
  for(let i=0;i<steps;i++){
   const nx=x+dx/steps,nz=z+dz/steps;
   if(water(nx,nz)&&bridge(x,z)===null&&!rail(x,z)){
    fall={time:0,x:nx,z:nz,y:ground+jumpHeight,up:jumpSpeed,dx:vx,dz:vz,duration:1.75+Math.sqrt(Math.max(0,ground)/8)};
    jumpHeight=jumpSpeed=0;
    return true
   }
   if(canStep(nx,nz)){x=nx;z=nz;ground=surface(x,z);continue}
   // Slide along wall instead of sticking when moving diagonally.
   if(canStep(nx,z)){x=nx;ground=surface(x,z)}
   if(canStep(x,nz)){z=nz;ground=surface(x,z)}
  }
  const oldJump=jumpHeight;
  if(jumpSpeed||jumpHeight){
   jumpHeight=Math.max(0,jumpHeight+jumpSpeed*dt-9*dt*dt);
   jumpSpeed=jumpHeight?jumpSpeed-18*dt:0;
  }
  const distance=Math.hypot(x-ox,z-oz),blendBefore=walkBlend,eyeBefore=eyeGround;
  if(distance)phase+=distance*2.55;
  walkBlend=lerp(walkBlend,Math.min(1,distance/dt/WALK_SPEED),1-Math.exp(-10*dt));
  if(walkBlend<.002)walkBlend=0;
  eyeGround=lerp(eyeGround,ground,1-Math.exp(-19*dt));
  if(Math.abs(eyeGround-ground)<.001)eyeGround=ground;
  const changed=oldJump!==jumpHeight||lookMoving||distance>0||Math.abs(blendBefore-walkBlend)>.001||Math.abs(eyeBefore-eyeGround)>.0005;
  if(changed)updateCamera();
  return changed
 }
 function galleryAction(){
  const e=landscape.galleryEntrance??landscape.galleryPortal;
  if(!enabled||!e||riding)return null;
  const area=zone==='gallery'? e.inside : e.outside;
  if(!area)return null;
  const X=area.x??area[0],Z=area.z??area[2]??area[1],r=area.radius??3;
  if(!finite(X)||!finite(Z)||Math.hypot(x-X,z-Z)>r)return null;
  return zone==='gallery'?{type:'gallery',label:'خروج از گالری'}:{type:'gallery',label:'ورود به گالری'}
 }
 function nearbyAction(){
  if(!enabled||fall||ridePose?.sinking)return null;
  if(riding)return {type:'ride-exit',label:ridePose?.canExit?'پیاده شدن از بازدید':ridePose?.vehicle?'برای خروج توقف کنید':ridePose?.parked?'حرکت را متوقف کنید':'به نشان بازگشت برگردید',disabled:!ridePose?.canExit};
  const gallery=galleryAction();if(gallery)return gallery;
  if(zone!=='gallery'){
   const id=rideApi?.near?.(x,z);if(id!=null)return {type:'ride-board',id,label:id==='skywheel'?'سوار شدن چرخ‌وفلک':'سوار شدن برای بازدید'}
  }
  return null
 }
 function applyPose(pose){
  if(!pose||![pose.x,pose.y,pose.z].every(finite))return false;
  x=pose.x;z=pose.z;ground=eyeGround=pose.y;stop();
  if(finite(pose.yaw))yaw=targetYaw=unitYaw(pose.yaw);
  pitch=targetPitch=finite(pose.pitch)?clamp(pose.pitch,-1.25,1.25):0;updateCamera();return true
 }
 function resetRideView(){first=false;if(riding)rig.transition();rideOrbitYaw=0;rideOrbitElevation=0;rideZoom=1;rideTopDown=false;if(riding)updateCamera();return !!riding}
 function toggleRideTop(){if(!riding)return false;rig.transition();first=false;rideTopDown=!rideTopDown;updateCamera();return true}
 function zoomRide(delta){if(!riding||!finite(delta))return false;rideZoom=clamp(rideZoom*Math.exp(clamp(delta,-400,400)*.0017),.55,1.85);updateCamera();return true}
 function leaveRide(force=false){
  const id=riding,r=rideReturn;if(id==null)return false;
  const pose=rideApi?.exit?.(id,force);if(!pose&&!force)return false;
  riding=null;rideReturn=null;rideHeading=null;ridePose=null;resetRideView();
  if(!applyPose(pose)&&r)applyPose(r);
  arms.visible=enabled;relocate();updateCamera();return true
 }
 function interact(){
  const action=nearbyAction();if(!action)return false;
  if(action.type==='ride-exit')return leaveRide();
  if(action.type==='ride-board'){
   if(jumpHeight)return false;
   const pose=rideApi?.board?.(action.id);if(!pose||![pose.x,pose.z,pose.y].every(finite))return false;
   rideReturn={x,z,y:ground,yaw,pitch};riding=action.id;rideHeading=pose.yaw;ridePose=pose;resetRideView();applyPose(pose);arms.visible=false;return true
  }
  const exit=zone==='gallery',e=landscape.galleryEntrance??landscape.galleryPortal,to=exit?(e.exitSpawn??e.outside):(e.enterSpawn??e.inside);
  if(!goto(exit?'tunnel':'gallery'))return false;
  if(to){const X=to.x??to[0],Z=to.z??to[2]??to[1];if(finite(X)&&finite(Z)&&isFree(X,Z)){x=X;z=Z;ground=eyeGround=surface(x,z)}
   if(finite(to.yaw))yaw=targetYaw=unitYaw(to.yaw);updateCamera()}
  return true
 }
 // Canvas receives desktop drag and touch, and an optional explicit cursor lock.
 function toggleRide(){if(!riding||ridePose?.sinking)return false;const pose=rideApi?.toggle?.(riding);if(!pose)return false;ridePose=pose;updateCamera();return true}
 function bindControls(canvas,{isActive=()=>enabled,onChange=()=>{},onLockChange=()=>{}}={}){
  unbindControls?.();let drag=null,wasLocked=false,lastUnlock=0;const doc=canvas.ownerDocument,win=doc.defaultView||globalThis;
  const locked=()=>doc.pointerLockElement===canvas,active=()=>enabled&&isActive();
  function signal(){const now=locked();if(wasLocked&&!now)lastUnlock=performance.now();if(now)drag=null;wasLocked=now;onLockChange(now);doc.dispatchEvent(new win.CustomEvent('prism:look-state',{detail:{locked:locked(),supported:!!canvas.requestPointerLock}}))}
  function release(){drag=null;if(locked())doc.exitPointerLock?.()}
  function toggle(){if(!active())return;if(locked()){release();return}if(canvas.requestPointerLock){try{const p=canvas.requestPointerLock();p?.catch?.(()=>signal())}catch{signal()}}}
  function down(e){if(!active()||locked()||(e.pointerType==='mouse'&&e.button!==0))return;if(e.pointerType==='mouse'&&canvas.requestPointerLock&&!e.altKey)toggle();drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId)}catch{}}
  function move(e){if(!active()){drag=null;return}if(locked()){if(turn(e.movementX||0,e.movementY||0))onChange();return}if(!drag||drag.id!==e.pointerId)return;
   if(turn(e.clientX-drag.x,e.clientY-drag.y))onChange();drag.x=e.clientX;drag.y=e.clientY}
  function up(e){if(drag?.id===e.pointerId)drag=null}
  function keyDown(e){if(!enabled)return;if(e.key==='Escape'&&(locked()||performance.now()-lastUnlock<280)){e.stopImmediatePropagation();e.preventDefault();release();return}
   if(!active()||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.target?.tagName))return;
   if(e.key.toLowerCase()==='v'&&!e.repeat&&switchCamera()){e.preventDefault();release();onChange();return}
   if(e.key.toLowerCase()==='r'&&!e.repeat&&resetRideView()){e.preventDefault();e.stopImmediatePropagation();onChange();return}
   if(e.key.toLowerCase()==='t'&&!e.repeat&&toggleRideTop()){e.preventDefault();e.stopImmediatePropagation();onChange();return}
   if(e.key.toLowerCase()==='m'&&!e.repeat&&toggleRide()){e.preventDefault();e.stopImmediatePropagation();release();onChange();return}
   if(e.key.toLowerCase()==='e'&&!e.repeat&&interact()){e.preventDefault();e.stopImmediatePropagation();release();onChange()}
   if(e.key.toLowerCase()==='l'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();toggle()}
  }
  function action(){if(active()&&interact()){release();onChange()}}
  function rideToggle(){if(active()&&toggleRide()){release();onChange()}}
  function rideReset(){if(active()&&resetRideView()){release();onChange()}}
  function rideView(){if(active()&&switchCamera()){release();onChange()}}
  function rideTop(){if(active()&&toggleRideTop()){release();onChange()}}
  function touchZoom(e){if(active()&&zoomRide(e.detail))onChange()}
  function wheel(e){if(active()&&riding&&zoomRide(e.deltaY)){e.preventDefault();onChange()}}
  canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  doc.addEventListener('pointerlockchange',signal);doc.addEventListener('pointerlockerror',signal);doc.addEventListener('keydown',keyDown,true);
  doc.addEventListener('prism:look-toggle',toggle);doc.addEventListener('prism:look-release',release);doc.addEventListener('prism:explore-interact',action);doc.addEventListener('prism:ride-toggle',rideToggle);doc.addEventListener('prism:ride-reset-view',rideReset);doc.addEventListener('prism:ride-view',rideView);doc.addEventListener('prism:ride-zoom',touchZoom);doc.addEventListener('prism:ride-top-view',rideTop);win.addEventListener('blur',release);signal();
  unbindControls=()=>{release();canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);doc.removeEventListener('pointerlockchange',signal);doc.removeEventListener('pointerlockerror',signal);doc.removeEventListener('keydown',keyDown,true);doc.removeEventListener('prism:look-toggle',toggle);doc.removeEventListener('prism:look-release',release);doc.removeEventListener('prism:explore-interact',action);doc.removeEventListener('prism:ride-toggle',rideToggle);doc.removeEventListener('prism:ride-reset-view',rideReset);doc.removeEventListener('prism:ride-view',rideView);doc.removeEventListener('prism:ride-zoom',touchZoom);doc.removeEventListener('prism:ride-top-view',rideTop);win.removeEventListener('blur',release)};
  return unbindControls
 }
 const status=()=>({enabled,zone,sinking:fall?.time||ridePose?.sinking||0,jumpHeight,position:[x,ground+jumpHeight,z],yaw,pitch,nearbyAction:nearbyAction(),riding,ride:riding?{...ridePose,first,viewCamera:camera.position.toArray(),orbitYaw:rideOrbitYaw,orbitElevation:rideOrbitElevation,zoom:rideZoom,topDown:rideTopDown}:null,savePosition:riding&&rideReturn?[rideReturn.x,rideReturn.y,rideReturn.z]:fall?[...places[zone].p]:jumpHeight?[x,ground,z]:null,saveYaw:riding&&rideReturn?rideReturn.yaw:null,savePitch:riding&&rideReturn?rideReturn.pitch:null});
 return {places,setTerrain,setBlockers,setLandscape,setCoast,enable,disable,goto,restore,step,turn,interact,bindControls,status,resetRideView,toggleRideTop,zoomRide};
}
