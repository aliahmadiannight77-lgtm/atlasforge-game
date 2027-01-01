// First-person scenic exploration; no weapon or vehicle control.
export function createExplorer(T,camera,onZone){
 const arms=new T.Group();arms.visible=false;camera.add(arms);
 const material=(color,r=.8)=>new T.MeshStandardMaterial({color,roughness:r});
 const jacket=material(0x344654),cuff=material(0x697b7c),glove=material(0x28333a),trim=material(0x8fa6a5);
 function makeArm(sign){
  const arm=new T.Group();arm.position.set(sign*.43,-.40,-.56);arm.rotation.z=-sign*.16;
  const sleeve=new T.Mesh(new T.CapsuleGeometry(.105,.30,4,9),jacket);sleeve.rotation.x=Math.PI*.43;sleeve.position.set(0,-.04,.14);arm.add(sleeve);
  const band=new T.Mesh(new T.CylinderGeometry(.103,.105,.065,10),cuff);band.rotation.x=Math.PI*.43;band.position.set(0,-.025,-.075);arm.add(band);
  const hand=new T.Mesh(new T.CapsuleGeometry(.082,.11,4,8),glove);hand.rotation.x=Math.PI*.43;hand.position.set(0,-.02,-.19);arm.add(hand);
  const stitch=new T.Mesh(new T.BoxGeometry(.035,.012,.10),trim);stitch.position.set(0,.06,-.20);arm.add(stitch);arms.add(arm);return arm
 }
 const left=makeArm(-1),right=makeArm(1);
 const places={
  city:{label:'شهر Prism',p:[0,0,84],yaw:Math.PI},
  airfield:{label:'پایگاه Northwind (بازدید)',p:[-163,0,-209],yaw:-Math.PI*.63},
  marina:{label:'بندر شهر',p:[145,0,100],yaw:Math.PI*.35},
  bridge:{label:'پل معلق',p:[560,20,380],yaw:Math.PI/2},
  coast:{label:'بندر شرقی',p:[1108,0,315],yaw:-Math.PI/2},
  forest:{label:'جنگل Echo',p:[-155,0,283],yaw:-Math.PI/2},
  tunnel:{label:'ورودی تونل جاده‌ای',p:[-151,0,355],yaw:-Math.PI/2},
  gallery:{label:'گالری زیرزمینی',p:[-430,-120,416],yaw:Math.PI}
 };
 let x=0,z=84,ground=0,yaw=Math.PI,pitch=0,phase=0,enabled=false,zone='city',blockers=[],terrain=null;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const fwd=new T.Vector3(),eye=new T.Vector3();
 function setTerrain(fn){terrain=fn||null}
 function setBlockers(b){blockers=b||[]}
 function bridgeY(X,Z){if(Math.abs(Z-380)>9.3||X<73||X>1100)return null;if(X<174)return 1+(X-73)/101*19;if(X>1012)return 20-(X-1012)/88*19;return 20}
 function surface(X,Z){
   if(zone==='gallery')return -120;
   const by=bridgeY(X,Z);if(by!==null)return by;
   const h=terrain?.(X,Z);return Number.isFinite(h)?Math.max(0,h):0
 }
 function allowed(X,Z){
  if(zone==='gallery'){if(X<-523||X>-337||Z<284||Z>428)return false;return ![[-31,8,14],[0,7,8],[31,8,14],[0,-41,14],[-66,-51,14],[66,-51,14],[-66,5,16],[66,5,16],[-65,51,15],[65,51,15]].some(([a,b,r])=>Math.hypot(X+430-a,Z-355-b)<r+.65)}
  if(bridgeY(X,Z)!==null)return true;
  if(X<-1050||X>1190||Z<-735||Z>715)return false;
  if(X>176&&X<997)return false;
  if(X>=997&&Math.abs(Z)>490)return false;
  if(blockers.some(b=>X>b.minX-.6&&X<b.maxX+.6&&Z>b.minZ-.6&&Z<b.maxZ+.6))return false;
  const h=surface(X,Z);return Math.abs(h-ground)<2.2;
 }
 function updateCamera(move=false){
  const bob=move?Math.sin(phase*2)*.045:0;
  eye.set(x,ground+3.05+bob,z);camera.position.copy(eye);
  fwd.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));camera.lookAt(eye.clone().add(fwd));
  left.position.y=-.40+(move?Math.sin(phase)*.028:0);right.position.y=-.40+(move?Math.sin(phase+Math.PI)*.028:0)
 }
 function goto(name){if(!places[name])return false;zone=name;const a=places[name];[x,ground,z]=a.p;yaw=a.yaw;pitch=0;phase=0;ground=surface(x,z);updateCamera();onZone?.(name,a.label);return true}
 function restore(saved){
  if(!saved||!places[saved.zone]||!Array.isArray(saved.position)||saved.position.length!==3||!saved.position.every(Number.isFinite))return false;
  goto(saved.zone);const [X,,Z]=saved.position,priorGround=ground;ground=surface(X,Z);
  if(allowed(X,Z)){x=X;z=Z}else ground=priorGround;
  if(Number.isFinite(saved.yaw))yaw=saved.yaw;if(Number.isFinite(saved.pitch))pitch=clamp(saved.pitch,-1.2,1.2);updateCamera();return true
 }
 function enable(name='city'){enabled=true;arms.visible=true;goto(name)}
 function disable(){enabled=false;arms.visible=false}
 function turn(dx,dy){if(!enabled)return false;yaw-=dx*.0045;pitch=clamp(pitch-dy*.0038,-1.2,1.2);updateCamera();return true}
 function step(keys,dt){if(!enabled)return false;const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);if(!forward&&!side)return false;
  const speed=(keys.has('shift')?20:9)/Math.hypot(forward,side),dx=(Math.sin(yaw)*forward-Math.cos(yaw)*side)*speed*dt,dz=(Math.cos(yaw)*forward+Math.sin(yaw)*side)*speed*dt;
  if(allowed(x+dx,z))x+=dx;if(allowed(x,z+dz))z+=dz;ground=surface(x,z);phase+=dt*(keys.has('shift')?10:7);updateCamera(true);return true
 }
 const status=()=>({enabled,zone,position:[x,ground,z],yaw,pitch});
 return {places,setTerrain,setBlockers,enable,disable,goto,restore,step,turn,status};
}
