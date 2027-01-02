import {bridgeObstacle} from './causeway.js';
import {shipping} from './shipping.js';
import {festivalLand} from './festival.js';
import {navigable} from './bay.js';
// Northwind Bay: original fictional maritime scenery, static art displays only.
// No naval combat, positioning logic, real berthing engineering or weapons operation.
import {createScenicWake} from './scenic-wake.js';
export function createCoast(T,sharedModels) {
 const group=new T.Group();group.position.set(105,0,0);group.visible=false;
 let count=0,failed=0,loading=null;
 const mats=new Map(),rand=(()=>{let s=538;return ()=>((s=(1664525*s+1013904223)>>>0)/4294967296)})();
 const mat=(color,r=.85,m=.03)=>{let k=[color,r,m].join('|');if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:r,metalness:m}));return mats.get(k)};
 const flat=(x,z,w,d,c,y=.06,parent=group)=>{const a=new T.Mesh(new T.PlaneGeometry(w,d),typeof c==='number'?mat(c):c);a.rotation.x=-Math.PI/2;a.position.set(x,y,z);parent.add(a);a.receiveShadow=true;return a};
 const box=(x,y,z,w,h,d,c,parent=group)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c);a.position.set(x,y,z);parent.add(a);a.castShadow=true;return a};
 const cyl=(x,y,z,r,h,c,parent=group)=>{const a=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mat(c));a.position.set(x,y,z);parent.add(a);return a};
 const line=(a,b,r,c,parent=group)=>{const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);const o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),6),mat(c));o.position.copy(av).lerp(bv,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());parent.add(o);return o};
 function tex(base,lines=false){const ca=document.createElement('canvas');ca.width=ca.height=256;let c=ca.getContext('2d');c.fillStyle=base;c.fillRect(0,0,256,256);for(let n=0;n<10000;n++){let v=Math.floor(60+rand()*120);c.fillStyle='rgba('+v+','+v+','+v+','+(rand()*.28)+')';c.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2)}if(lines){c.strokeStyle='#7d8582';c.lineWidth=1;for(let i=0;i<256;i+=64){c.strokeRect(i,0,64,256);c.strokeRect(0,i,256,64)}}const t=new T.CanvasTexture(ca);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(16,16);t.colorSpace=T.SRGBColorSpace;return t}
 const sand=new T.MeshStandardMaterial({map:tex('#aaa994'),roughness:1}),concrete=new T.MeshStandardMaterial({map:tex('#a8aba7',true),roughness:.93}),dark=mat(0x465b62),wood=mat(0x967454,.79),white=0xe6e1d3;
 // Layered, non-periodic surf: coarse swells, fine ripples, Fresnel sky
 // and gently broken foam. Arbitrary aesthetic values only.
 const waterUniforms={sunRay:{value:new T.Vector3(-.57,.72,.38)},horizon:{value:2200},hazeColor:{value:new T.Color()},deep:{value:new T.Color(0x083b58)},shallow:{value:new T.Color(0x319c99)},skyTint:{value:new T.Color(0x9dbfd6)},sunTint:{value:new T.Color(0xffedce)},night:{value:0},time:{value:0}};
 const water=new T.Mesh(new T.PlaneGeometry(6200,6200,224,224),new T.ShaderMaterial({
  uniforms:waterUniforms,
  vertexShader:`
   varying vec3 wp;
   uniform float time;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    vec2 p=wp.xz;
    float a=sin(dot(p,vec2(.041,.022))+time*.87);
    float b=sin(dot(p,vec2(-.018,.058))-time*1.1+a*.6);
    float c=sin(dot(p,vec2(.023,-.014))+time*.61);
    float sheltered=smoothstep(0.,75.,max(abs(p.x-1540.)-168.,abs(p.y+110.)-620.));
    wp.y+=(.105*a+.092*b+.071*c)*mix(.12,1.,sheltered);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
  fragmentShader:`
   varying vec3 wp;
   uniform vec3 deep,shallow,skyTint,sunTint,hazeColor;
   uniform float horizon;uniform vec3 sunRay;
   uniform float night,time;
   float hash(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
   float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
   float coastDistance(vec2 p,vec2 center,vec2 radius){
    vec2 q=abs(p-center)-radius;
    return length(max(q,0.))+min(max(q.x,q.y),0.);
   }
   float swell(vec2 p){
    float n=noise(p*.019)*5.8+noise(p*.006+9.)*2.3;
    return .56*sin(dot(p,vec2(.062,.031))+n+time*.32)+.27*sin(dot(p,vec2(-.037,.092))-n*.73+time*.45)+.17*sin(dot(p,vec2(.105,-.022))+n*.6-time*.25);
   }
   void main(){
    vec2 p=wp.xz;
    if(p.x> -1066. && p.x<174. && p.y> -880. && p.y<630.)discard;
    if(p.x> -600. && p.x<1990. && p.y>1120. && p.y<1740.)discard;
    float dist=length(cameraPosition-wp);
    float n=noise(p*.053+vec2(time*.028,-time*.017));
    float broad=noise(p*.011+vec2(n*1.4,-n*1.1));
    float rip=sin(dot(p,vec2(.36,.53))+n*7.4+time*.9);
    float crossed=sin(dot(p,vec2(-.21,.63))+noise(p*.085)*6.4-time*.85);
    float fine=sin(dot(p,vec2(.94,-.65))+n*9.3+crossed*1.5+time*1.2);
    float micro=noise(p*.68+vec2(time*.11,-time*.08));
    // Fade subpixel detail with derivatives to avoid moire at aerial heights.
    float width=max(length(dFdx(p)),length(dFdy(p)));
    float aliasFade=1.-smoothstep(.38,4.8,width);
    float longFade=1.-smoothstep(15.,55.,width);
    float h=swell(p);
    float dx=(swell(p+vec2(1.4,0.))-h)/1.4;
    float dz=(swell(p+vec2(0.,1.4))-h)/1.4;
    // Fine roughness breaks the mirror reflection into coherent irregular wave facets.
    vec3 normal=normalize(vec3(-dx*2.15+aliasFade*(rip*.12+fine*.041),1.,-dz*2.15+aliasFade*(crossed*.11-rip*.047)));
    vec3 view=normalize(cameraPosition-wp);
    float facing=clamp(dot(normal,view),0.,1.);
    float fresnel=.025+.83*pow(1.-facing,4.9);
    float shore=min(coastDistance(p,vec2(-446.,-125.),vec2(620.,755.)),
                    coastDistance(p,vec2(695.,1430.),vec2(1295.,310.)));
    shore=min(shore,coastDistance(p,vec2(1130.,0.),vec2(130.,500.)));
    shore=min(shore,coastDistance(p,vec2(1400.,678.),vec2(400.,182.)));
    shore=min(shore,coastDistance(p,vec2(1400.,1005.),vec2(400.,115.)));
    if(p.y<510.&&p.y> -800.){
     float bank=coastDistance(vec2(p.x,mod(p.y-95.,420.)-210.),vec2(1540.,0.),vec2(150.,174.));
     shore=min(shore,bank);
    }
    shore=max(0.,shore);
    float nearPort=1.;
    float sandbar=12.*(broad-.5)+6.*(n-.5);
    float shallowness=(1.-smoothstep(2.,106.,shore+sandbar))*nearPort;
    vec3 col=mix(deep,shallow,shallowness*.81);
    float lightWave=.75+.20*broad+.16*h*longFade+.055*(rip+crossed)*aliasFade;
    col*=max(.53,lightWave);col+=vec3(.006,.019,.023)*(micro-.5)*aliasFade;
    vec3 reflected=reflect(-view,normal);
    float skyCloud=noise(reflected.xz*4.+time*.009);
    vec3 reflectedSky=mix(skyTint*1.18,skyTint*vec3(.39,.66,.85),smoothstep(0.,.78,reflected.y));
    reflectedSky+=skyTint*.34*smoothstep(.43,.75,skyCloud);
    col=mix(col,reflectedSky,fresnel);
    col+=vec3(.03,.10,.10)*smoothstep(.53,.93,broad)*shallowness*(1.-night);
    vec3 lightDir=normalize(mix(sunRay,vec3(.37,.58,-.65),night));
    float specAngle=max(0.,dot(normal,normalize(view+lightDir)));
    float spec=pow(specAngle,mix(34.,58.,night));
    float glint=pow(specAngle,110.)*(.30+aliasFade*1.2);
    float glitter=smoothstep(.58,.86,micro)*aliasFade*pow(specAngle,43.);
    col+=sunTint*(spec*.15+glint*.23+glitter*.12)*(1.-night*.64);
    float shoreline=(1.-smoothstep(.5,3.8,abs(shore-1.5*h)))*nearPort;
    float lace=smoothstep(.39,.72,noise(p*.28+vec2(time*.19,-time*.06))+.1*rip);
    float foam=shoreline*(.25+.58*lace)*(.82+.18*sin(shore*3.-time*1.65+4.*n));
    float breaker=sin(shore*1.29-time*1.85+3.*broad+h);
    foam+=smoothstep(.61,.97,breaker)*(1.-smoothstep(2.,16.,shore))*lace*.42;
    float whitecaps=smoothstep(.75,.96,h+.10*crossed)*smoothstep(.53,.78,n)*.23*max(.21,aliasFade)*longFade;
    vec3 foamColor=mix(vec3(.79,.88,.88),vec3(.30,.42,.53),night);
    col=mix(col,foamColor,clamp(foam+whitecaps,0.,.72));
    float haze=smoothstep(550.,2100.,dist);
    col=mix(col,skyTint,haze*.55);
    if(horizon<1300.)col=mix(col,hazeColor,smoothstep(horizon*.52,horizon*.98,length(cameraPosition-wp)));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));water.rotation.x=-Math.PI/2;water.position.set(480,-.5,0);group.add(water);
 water.onBeforeRender=(_,scene,camera)=>{
  waterUniforms.horizon.value=camera.position.x>1280&&camera.position.z<595?camera.far:2200;
  if(scene.fog)waterUniforms.hazeColor.value.copy(scene.fog.color)
 };
 // A city-side working marina and a separate fictional naval-history exhibition pier.
 flat(-40,0,240,900,sand,-.17);flat(22,0,115,600,concrete,.035);
 flat(1025,0,260,1000,sand,-.17);flat(955,-25,125,770,concrete,.035);
 // Quay retaining walls sit beneath the pavement, never across pedestrian access.
 box(78,-.34,0,6,.72,610,0x697d80);box(892,-.34,-25,6,.72,775,0x697d80);
 // Explicit walkable public spaces in local coordinates. No blanket group AABBs.
 const walkRects=[],walkSlopes=[],walkDecks=[],walkObstacles=[];
 const addRect=(x,z,w,d,y)=>walkRects.push({x,z,w,d,y});
 const obstacle=(x,z,w,d)=>walkObstacles.push({x,z,w,d});
 function walkSurface(X,Z){const x=X-group.position.x,z=Z-group.position.z;let result=null;
  const consider=y=>{if(Number.isFinite(y))result=result===null?y:Math.max(result,y)};
  for(const r of walkRects)if(Math.abs(x-r.x)<r.w/2+.025&&Math.abs(z-r.z)<r.d/2+.025)consider(r.y);
  for(const r of walkSlopes){const px=x-r.ax,pz=z-r.az,along=px*r.ux+pz*r.uz,side=px*r.uz-pz*r.ux;if(along>=-.10&&along<=r.len+.10&&Math.abs(side)<r.w*.5)consider(r.ay+(r.by-r.ay)*Math.max(0,Math.min(1,along/r.len)))}
  for(const d of walkDecks)consider(d(x,z));return result;
 }
 function walkBlocked(X,Z){const x=X-group.position.x,z=Z-group.position.z;return walkObstacles.some(r=>Math.abs(x-r.x)<r.w*.5+.28&&Math.abs(z-r.z)<r.d*.5+.28)}
 addRect(-40,0,240,900,-.17);addRect(22,0,115,600,.035);
 addRect(1025,0,260,1000,-.17);addRect(955,-25,125,770,.035);
 // Walkable decks and their visually continuous access bridges. Rail gaps at each end.
 function walkRamp(ax,az,ay,bx,bz,by,w=4){const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  walkSlopes.push({ax,az,ay,bx,bz,by,w,len,ux,uz});
  const v=[],tri=[];for(const [x,z,y] of [[ax,az,ay],[bx,bz,by]])for(const side of [-1,1])v.push(x+side*uz*w/2,y,z-side*ux*w/2);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();group.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0xb1b3ae,roughness:.91,side:T.DoubleSide})));
  for(const q of [-1,1]){const offX=q*uz*w/2,offZ=-q*ux*w/2;line([ax+offX,ay+1,az+offZ],[bx+offX,by+1,bz+offZ],.065,0x687b7e);for(let i=0;i<=len;i+=2){let t=i/len;line([ax+dx*t+offX,ay+(by-ay)*t,az+dz*t+offZ],[ax+dx*t+offX,ay+(by-ay)*t+1,az+dz*t+offZ],.055,0x687b7e)}}
 }
 // Fictional sightseeing ride: generic scenery motion in a broad display bay.
 // No ship systems, driving physics, navigational data, combat or weapons.
 const rides=new Map();let activeRide=null;const scenicWake=createScenicWake(T,group);
 // Single high-contrast graphic return marker; it is an arcade checkpoint, not a real docking aid.
 const returnMarker=new T.Group();returnMarker.visible=false;group.add(returnMarker);
 const markerMat=new T.MeshBasicMaterial({color:0x9affc4,transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide});
 const markerRing=new T.Mesh(new T.RingGeometry(.955,1,64),markerMat);markerRing.rotation.x=-Math.PI/2;returnMarker.add(markerRing);
 const markerCore=new T.Mesh(new T.RingGeometry(.18,.22,32),markerMat);markerCore.rotation.x=-Math.PI/2;markerCore.position.y=.03;returnMarker.add(markerCore);
 const markerArrow=new T.Group();returnMarker.add(markerArrow);
 for(let i=0;i<4;i++){const k=i*Math.PI/2,arrow=new T.Mesh(new T.BoxGeometry(.025,.018,.14),markerMat);arrow.position.set(Math.sin(k)*.88,.04,Math.cos(k)*.88);arrow.rotation.y=k;markerArrow.add(arrow)}
 function addRide(id,label,holder,size,entry,exit){rides.set(id,{id,label,holder,size,entry,exit,home:null,heading:0,x:480,z:0,top:null,motion:false,returnX:470,returnZ:0})}
 function poseStatus(r){const distance=Math.hypot(r.x-r.returnX,r.z-r.returnZ),parked=distance<=Math.max(7,Math.min(20,r.size*.105));return {motion:r.motion,parked,canExit:parked&&!r.motion,returnDistance:distance,returnX:r.returnX+group.position.x,returnZ:r.returnZ}}
 function ridePose(r){const ux=Math.sin(r.heading),uz=Math.cos(r.heading),back=Math.max(21,r.size*.85),height=Math.max(12,r.size*.35,(r.top??10)+7),X=r.x+group.position.x,Z=r.z;
  return {id:r.id,label:r.label,x:X,z:Z,y:0,yaw:r.heading,pitch:-.55,camera:[X-ux*back,height,Z-uz*back],target:[X,Math.max(0,(r.top??10)*.23),Z],frameBack:r.size*.16,wakeParticles:scenicWake.status(),...poseStatus(r)}
 }
 function rideNear(X,Z){if(activeRide)return null;let best=null,d=9;
  for(const r of rides.values()){if(!r.holder.children.length)continue;const dist=Math.hypot(X-r.entry.x,Z-r.entry.z);if(dist<(r.entry.radius||4)&&dist<d){d=dist;best=r.id}}
  return best;
 }
 function rideBoard(id){const r=rides.get(id);if(!r||activeRide||!r.holder.children.length)return null;
  r.home={position:r.holder.position.clone(),rotation:r.holder.rotation.clone()};r.holder.updateWorldMatrix(true,true);
  // Exterior art orientation: the carrier's pointed end was facing the chase
  // camera in the previous preview, and the handmade dhow has its bow at -Z.
  // Keep the original static exhibit transform; rotate only the scenic art pose.
  r.artYaw=r.id==='carrier'?r.home.rotation.y+Math.PI:r.id==='dhow'?Math.PI:r.home.rotation.y;
  const bounds=new T.Box3().setFromObject(r.holder);r.top=Math.max(4,bounds.max.y);
  // Wide fictional display bay; the checker is a visual game-space rule only.
  r.heading=0;r.returnX=470;r.returnZ=Math.max(-155,Math.min(155,r.home.position.z*.45));r.x=r.returnX;r.z=r.returnZ;r.motion=false;
  scenicWake.clear();returnMarker.position.set(r.returnX,-.28,r.returnZ);returnMarker.scale.set(Math.max(12,r.size*.57),1,Math.max(12,r.size*.57));returnMarker.visible=true;
  markerMat.color.set(0x9affc4);r.holder.position.set(r.x,r.home.position.y,r.z);r.holder.rotation.y=r.artYaw;activeRide=r.id;return ridePose(r);
 }
 function rideToggle(id){const r=rides.get(id);if(!r||activeRide!==id)return null;r.motion=!r.motion;return ridePose(r)}
 function rideStep(id,forward,side,dt){const r=rides.get(id);if(!r||activeRide!==id)return null;
  dt=Math.max(0,Math.min(.09,Number(dt)||0));forward=Math.max(-1,Math.min(1,Number(forward)||0));side=Math.max(-1,Math.min(1,Number(side)||0));
  const oldX=r.x,oldZ=r.z;
  if(r.motion){
   const free=(x,z,h)=>navigable(x+105,z,h,r.size,scenicRide.lift?.open(),shore);
   const heading=r.heading-side*dt*1.05;
   if(free(r.x,r.z,heading))r.heading=heading;
   const x=r.x+Math.sin(r.heading)*forward*32*dt,z=r.z+Math.cos(r.heading)*forward*32*dt;
   if(free(x,z,r.heading)){r.x=x;r.z=z}
   else if(free(x,r.z,r.heading))r.x=x;
   else if(free(r.x,z,r.heading))r.z=z;
   r.holder.position.set(r.x,r.home.position.y,r.z);r.holder.rotation.y=r.artYaw+r.heading;
  }
  water.position.set(r.x,-.5,r.z);scenicWake.update(dt,r,oldX,oldZ);markerMat.color.set(poseStatus(r).parked?0x9affc4:0xffd26e);return ridePose(r);
 }
 function rideExit(id,force=false){const r=rides.get(id);if(!r||activeRide!==id||!r.home||(!force&&!poseStatus(r).canExit))return null;
  r.holder.position.copy(r.home.position);r.holder.rotation.copy(r.home.rotation);r.home=null;r.motion=false;activeRide=null;water.position.set(480,-.5,0);returnMarker.visible=false;scenicWake.clear();
  const {x,z,yaw}=r.exit;return {id:r.id,label:r.label,x,z,y:walkSurface(x,z)??0,yaw};
 }
 function shore(X,Z,r){
  if(bridgeObstacle(X,Z,r)||festivalLand(X,Z,r))return true;
  const x=X-105;
  // Only real shoreline footprints, docks and moored art stop a ride.
  if(X>=-1066-r&&X<=174+r&&Z>=-880-r&&Z<=630+r)return true;
  if(X>=1000-r&&X<=1800+r&&Z>=495-r&&Z<=1120+r&&Math.abs(Z-875)>15-r)return true;
  if(X>=1390-r&&X<=1690+r&&[305,-115,-535].some(c=>Math.abs(Z-c)<174+r))return true;
  if(Math.abs(X-1670)<9+r&&Z>=-690-r&&Z<=495+r)return true;
  return walkRects.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(Z-d.z)<d.d/2+r)||
   exhibits.some(e=>Math.abs(x-e.x)<e.size*.16+r&&Math.abs(Z-e.z)<e.size/2+r)||
   moored.some(b=>b.g!==rides.get(activeRide)?.holder&&Math.abs(x-b.x)<b.w+r&&Math.abs(Z-b.z)<b.d+r)
 }
 const moored=[];
 const scenicRide={boat(){const r=rides.get(activeRide);return r&&{x:r.x+105,z:r.z,size:r.size}},near:rideNear,board:rideBoard,step:rideStep,toggle:rideToggle,exit:rideExit,status:id=>id===activeRide?ridePose(rides.get(id)):null,label:id=>rides.get(id)?.label??'',active:()=>activeRide};
 const slots=[];
 function staticArt(id,x,z,size,parallelToZ=true,y=0,rot=null){const holder=new T.Group();holder.position.set(x,y,z);group.add(holder);slots.push({id,holder,size,parallelToZ,rot});return holder}
 function fit(obj,slot){const a=obj.clone(true),bounds=new T.Box3().setFromObject(a),s=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3()),scale=slot.size/Math.max(s.x,s.y,s.z);a.scale.setScalar(scale);a.position.set(-c.x*scale,-bounds.min.y*scale-(typeof slot.id==='number'?Math.min(7,s.y*scale*.23):0),-c.z*scale);slot.holder.rotation.y=slot.rot??((s.x>s.z)===slot.parallelToZ?Math.PI/2:0);slot.holder.add(a);count++;if(typeof slot.id==='string'){slot.holder.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(slot.holder);obstacle((b.min.x+b.max.x)/2-group.position.x,(b.min.z+b.max.z)/2-group.position.z,b.max.x-b.min.x,b.max.z-b.min.z)}}
 function sign(text,x,y,z,w=1.6,rot=0){const ca=document.createElement('canvas');ca.width=512;ca.height=160;const c=ca.getContext('2d');c.fillStyle='#244850';c.fillRect(0,0,512,160);c.strokeStyle='#e2ece8';c.lineWidth=5;c.strokeRect(6,6,500,148);c.fillStyle='#fff7e2';c.font='bold 48px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,80);const tx=new T.CanvasTexture(ca);tx.colorSpace=T.SRGBColorSpace;const mat=new T.MeshBasicMaterial({map:tx,side:T.FrontSide});for(const side of [-1,1]){const p=new T.Mesh(new T.PlaneGeometry(w,w*.31),mat);p.position.set(x+Math.sin(rot)*side*.018,y,z+Math.cos(rot)*side*.018);p.rotation.y=rot+(side<0?Math.PI:0);group.add(p)}cyl(x,y*.5,z,.07,y,0x45535b);obstacle(x,z,.15,.15)}
 function pier(x,z,w,d){box(x,.10,z,w,.76,d,concrete);addRect(x,z,w,d,.48);
  const horizontal=w>d;
  // Rails on only the long edges; continuous access at land-facing and branching openings.
  for(const q of [-1,1]){if(horizontal){for(let i=-w/2+2;i<w/2-1;i+=5){if(z===100&&q===1&&Math.abs(x+i-100.6)<3.5)continue;cyl(x+i,.93,z+q*(d/2-.22),.10,.9,0x52686e);}}else{for(let i=-d/2+3;i<d/2;i+=7){if(q===-1&&Math.abs(i)<8)continue;cyl(x+q*(w/2-.25),.93,z+i,.11,.9,0x52686e)}}}
 }
  const harborLamp=new T.MeshStandardMaterial({color:0xe6dcc0,emissive:0xffcf83,emissiveIntensity:.04,roughness:.45});
 function post(x,z){obstacle(x,z,.36,.36);cyl(x,2.4,z,.15,4.8,0x45535b);box(x,4.8,z,1.5,.18,.45,0x354953);box(x,4.68,z,.8,.14,.38,harborLamp)}
 function container(x,z,color,parent=group){if(parent===group)obstacle(x,z,7,15);box(x,1.8,z,7,3.6,15,color,parent);for(let i=-6;i<=6;i+=2){box(x-3.52,1.8,z+i,.13,3.6,.13,0x647475,parent);box(x+3.52,1.8,z+i,.13,3.6,.13,0x647475,parent)}}
 function crane(x,z){obstacle(x-4,z,3,4);obstacle(x+4,z,3,4);const g=new T.Group();g.position.set(x,0,z);group.add(g);let c=0xc39c43;for(const dx of [-4,4]){box(dx,6,0,.8,12,.8,c,g);box(dx,.7,0,3,1.4,4,0x4b6067,g);line([dx,1,0],[-dx,12,0],.22,c,g)}box(0,12,0,9,.9,.95,c,g);box(4,13.4,0,22,.55,.65,c,g);line([-5,12,0],[4,21,0],.24,c,g);line([4,21,0],[15,13.5,0],.24,c,g);line([15,13.5,0],[15,4.3,0],.07,0x34434a,g);box(15,4.3,0,1.5,.2,.7,0x5d6e74,g);box(1,11,0,3.1,2.2,2.4,0x456473,g)}
 // Handmade wooden boat art (not a navigable vehicle simulation).
 // Hand-sculpted decorative fishing boat artwork: rounded timber hull,
 // painted band, paneled cabin, rigging and fishing equipment.
 function dhow(x,z,len,rot,col){
  const boardable=z===115;
  const g=new T.Group();g.position.set(x,-.62,z);g.rotation.y=rot;group.add(g);
  const L=len,W=len*.16,H=2.65;
  const beam=t=>Math.pow(Math.max(.001,Math.sin(Math.PI*t)),.65)*(.93+.15*t);
  const sheer=t=>H+.84*Math.pow(1-t,4)+.22*Math.pow(t,4);
  const hullPoint=(t,a)=>{const f=beam(t),rad=Math.PI*a;return new T.Vector3(W*f*Math.cos(rad),sheer(t)-(sheer(t)+.55)*Math.pow(Math.sin(rad),.82),L*(t-.5))};
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#bc9873';ctx.fillRect(0,0,512,128);
  for(let i=0;i<1200;i++){let y=rand()*128,x=rand()*512;ctx.fillStyle=rand()<.5?'rgba(52,35,20,.12)':'rgba(251,222,173,.16)';ctx.fillRect(x,y,5+rand()*90,.35+rand()*1.8)}
  for(let y=0;y<128;y+=18){ctx.fillStyle='#76573f';ctx.fillRect(0,y,512,1)}
  const grain=new T.CanvasTexture(canvas);grain.colorSpace=T.SRGBColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,1);
  const vs=[],uv=[],idx=[],rows=30,arcs=16;
  for(let i=0;i<=rows;i++)for(let j=0;j<=arcs;j++){const v=hullPoint(i/rows,j/arcs);vs.push(v.x,v.y,v.z);uv.push(i/rows,j/arcs)}
  for(let i=0;i<rows;i++)for(let j=0;j<arcs;j++){let a=i*(arcs+1)+j,b=a+arcs+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vs,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(idx);geometry.computeVertexNormals();
  g.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color:col,map:grain,roughness:.67,side:T.DoubleSide})));
  const deckvs=[],deckUV=[],decks=[];
  for(let i=0;i<=rows;i++){let t=i/rows;for(let side of [-1,1]){deckvs.push(side*W*beam(t),sheer(t)-.15,L*(t-.5));deckUV.push((side+1)*.5,t)}}
  for(let i=0;i<rows;i++){let k=i*2;decks.push(k,k+1,k+2,k+1,k+3,k+2)}
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(deckvs,3));dg.setAttribute('uv',new T.Float32BufferAttribute(deckUV,2));dg.setIndex(decks);dg.computeVertexNormals();g.add(new T.Mesh(dg,new T.MeshStandardMaterial({color:0xb79770,map:grain,roughness:.89,side:T.DoubleSide})));
  function curve(points,r,color){const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),36,r,5,false),mat(color,.75));g.add(o);return o}
  for(const q of [0,1]){
   for(const [angle,r,c] of [[q,.13,0xeee0bd],[q===0?.095:.905,.19,0x58828a],[q===0?.24:.76,.09,0x4c4032]]){
    let points=[];for(let i=0;i<=rows;i++)points.push(hullPoint(i/rows,angle));curve(points,r,c)
   }
   const side=q===0?1:-1;let points=[];
   for(let i=2;i<=28;i+=2){let t=i/rows,p=hullPoint(t,q);if(boardable&&q===0&&Math.abs(L*(t-.5)+10.4)<2.4)continue;const height=.72;line([p.x,p.y,p.z],[p.x,p.y+height,p.z],.06,0x615946,g);points.push(p.clone().add(new T.Vector3(0,height,0)))}
   if(boardable&&q===0){const gap=points.findIndex(p=>p.z>-10.4);if(gap>1)curve(points.slice(0,gap),.045,0xcbba8e);if(points.length-gap>1)curve(points.slice(gap),.045,0xcbba8e)}else curve(points,.045,0xcbba8e);
  }
  // Cabin with individual dark glass windows, frames, roof trim and antenna.
  const cw=W*1.10,cz=L*.13,cd=L*.26;
  box(0,4.0,cz,cw,2.55,cd,0xe6d8ba,g);box(0,5.35,cz,cw+0.46,.28,cd+.48,0x3c6470,g);
  box(0,5.52,cz,cw*.89,.12,cd*.88,0x64878d,g);
  for(const q of [-1,1])for(let j=-1;j<=1;j++){let zz=cz+j*cd*.29;box(q*(cw/2+.015),4.38,zz,.08,1.08,cd*.25,0x57727b,g);box(q*(cw/2+.075),4.38,zz,.09,.81,cd*.20,0x1e4554,g);box(q*(cw/2+.128),4.72,zz,.04,.10,cd*.19,0x85b3bf,g)}
  for(const side of [-1,1])for(let j=-1;j<=1;j++){let xx=j*cw*.29;box(xx,4.38,cz+side*(cd/2+.035),cw*.25,1.0,.1,0x526f77,g);box(xx,4.38,cz+side*(cd/2+.10),cw*.205,.82,.04,0x1e4050,g)}
  box(0,3.46,cz+cd/2+.13,cw*.24,1.25,.15,0x7a674d,g);
  cyl(0,6.55,cz+.35,.095,2.1,0x5b6e70,g);line([-.7,6.5,cz+.35],[.7,6.5,cz+.35],.055,0x657b80,g);
  const mastZ=-L*.19;cyl(0,6.1,mastZ,.15,7.4,0x7d5e3e,g);line([-W*.67,7.9,mastZ],[W*.67,7.9,mastZ],.1,0x9c7752,g);
  for(const q of [-1,1])line([0,9.5,mastZ],[q*W*.82,3.20,-L*.34],.045,0xc6b58c,g);
  // Floatation rings, coiled rope, painted drums and fish crates.
  for(const q of [-1,1]){
    const ring=new T.Mesh(new T.TorusGeometry(.47,.115,9,16),mat(0xda753a,.61));ring.rotation.y=Math.PI/2;ring.position.set(q*(cw/2+.19),3.75,cz+cd*.32);g.add(ring);
    for(let a=0;a<4;a++){const k=a*Math.PI/2;box(q*(cw/2+.21),3.75+Math.sin(k)*.43,cz+cd*.32+Math.cos(k)*.43,.16,.12,.12,0xf6ecd8,g)}
    for(let i=0;i<3;i++){let z0=-L*.29+i*L*.065;box(q*W*.40,3.0,z0,W*.32,.56,L*.052,0xb18b5d,g);for(const b of [-1,1])box(q*W*.40+b*W*.10,3.30,z0,.07,.06,L*.052,0x71563a,g)}
    cyl(q*W*.63,3.37,L*.34,.37,1.1,0x477e86,g);
    const fender=new T.Mesh(new T.TorusGeometry(.34,.105,7,13),mat(0x34494b));fender.rotation.y=Math.PI/2;fender.position.set(q*W*.96,2.6,L*.04);g.add(fender);
  }
  const coil=new T.Mesh(new T.TorusGeometry(.65,.1,8,24),mat(0xb1a27b));coil.rotation.x=Math.PI/2;coil.position.set(W*.5,2.91,-L*.36);g.add(coil);
  box(0,3.02,-L*.34,W*.35,.6,1.25,0x8b7652,g);cyl(0,3.6,-L*.34,.36,.6,0x516d70,g);
  if(boardable){
   // Visitor-accessible wooden deck. Only the visible cabin/mast/crates obstruct movement.
   walkDecks.push((xx,zz)=>{const lx=-(zz-z),lz=xx-x,t=lz/L+.5;if(t<.06||t>.94||Math.abs(lx)>W*beam(t)-.32)return null;return sheer(t)-.15-.62});
   const cabinX=x+cz;obstacle(cabinX,z,cd,cw);obstacle(x+mastZ,z,.35,.35);
   for(const q of [-1,1])for(let i=0;i<3;i++){let zz=-L*.29+i*L*.065;obstacle(x+zz,z-q*W*.4,L*.052,W*.32)}
   for(let q of [-1,1])obstacle(x+L*.34,z-q*W*.63,.75,.75);
   obstacle(x-L*.34,z,1.25,W*.35);
   // Offset ramp follows the timber sheer at the access opening.
   const entryX=x-10.4,entryT=.5-10.4/L,entryZ=z-W*beam(entryT)+.48,entryY=sheer(entryT)-.15-.62;
   walkRamp(entryX,104.7,.48,entryX,entryZ,entryY,2.6);
   addRide('dhow','گردش دریایی با لنج',g,L,{x:entryX+105,z:104.3,radius:4.3},{x:entryX+105,z:101.7,yaw:0});
  }
  moored.push({g,x,z,w:L*.5,d:L*.24});return g
 }
 // City waterfront stalls, lighthouses and fishing craft.
 for(const z of [-225,-160,-96,100,170,235]){pier(z===100?110:112.75,z,z===100?65:70.5,10);for(const x of [88,115,138])post(x,z)}
 for(const [x,z,len,r,c] of [[109,-211,24,Math.PI/2,0x76513f],[128,-145,27,Math.PI/2,0x8b6148],[105,-80,21,Math.PI/2,0x435f68],[111,115,28,Math.PI/2,0x9c6c42],[128,185,22,Math.PI/2,0x58694b],[108,250,25,Math.PI/2,0x845447],[106,4,20,Math.PI/2,0x526f75]])dhow(x,z,len,r,c);
 staticArt('terminal',29,-228,44,false,0,0);staticArt('warehouse',30,-120,42,false,0,0);staticArt('industry',21,120,54,false,0,Math.PI/2);staticArt('hotel',-23,237,42,false,0,0);staticArt('civic',-24,28,36,false,0,0);
 for(const z of [-118,-70,35,90,153])crane(57,z);
 for(let j=0;j<4;j++)for(let i=0;i<5;i++)container(3+j*9,-59+i*18,[0x587a80,0x9c644c,0x966d47,0x627369][(i+j)%4]);
 sign('MARINA →',55,1.65,5,1.6,Math.PI/2);
 function lighthouse(x,z){obstacle(x,z,7.2,7.2);cyl(x,8,z,3.6,16,0xe0d4b8);for(let y of [5,12])cyl(x,y,z,3.68,2.4,0xa35b50);cyl(x,17,z,4.5,2.1,0x314d5e);cyl(x,19,z,3.1,3.2,0xe7d5a5);const roof=new T.Mesh(new T.ConeGeometry(4.5,3.2,12),mat(0x314d5e));roof.position.set(x,22,z);group.add(roof)}
 lighthouse(65,-323);lighthouse(924,365);
 // These are display models in independent museum-style scenic berths.
 // All sizes are arbitrary scene art units, not real vessel dimensions.
 // Two public quays flank the open channel at the dhow landing.
 for(const [z,d] of [[-95,320],[205,146]]){
  pier(155,z,14,d);
  for(let k=z-d/2+9;k<z+d/2;k+=25){
   post(159,k);box(162,.1,k,1.3,1.6,3,0x293641);
   box(161.4,.51,k,.34,.06,8,0xf5c24d)
  }
 }
 const merchant=shipping.map(([id,X,z,size])=>{
  const holder=staticArt(id,X-105,z,size,true,-.28);
  return {id,holder,z,size,x:X-105}
 });
 const exhibits=[
  {id:1002,z:-255,x:835,size:228,name:'ABRAHAM LINCOLN'},
  {id:1223,z:-66,x:858,size:72,name:'ARLEIGH BURKE'},
  {id:1224,z:52,x:858,size:73,name:'ZUMWALT'},
  {id:1229,z:169,x:858,size:69,name:'NANCHANG'},
  {id:1232,z:275,x:859,size:57,name:'JAMARAN'}
 ];
 for(const [ei,e] of exhibits.entries()){pier(880,e.z,20,e.size+19);const exhibitHolder=staticArt(e.id,e.x,e.z,e.size,true,-.32);for(let z=e.z-e.size/2;z<e.z+e.size/2;z+=24)post(889,z);
  // Connector from the dry quay over the former water gap.
  walkRamp(897,e.z,.035,884,e.z,.48,5.2);
  // Public museum promenade mounted independently alongside the art. It does not expose the model's systems.
  const deckX=e.size>150?864:867,deckW=6,deckD=Math.min(34,e.size*.72),deckY=2.1;box(deckX,deckY-.26,e.z,deckW,.52,deckD,wood);addRect(deckX,e.z,deckW,deckD,deckY);
  walkRamp(877,e.z,.48,deckX+deckW/2-.3,e.z,deckY,3.5);
  addRide(ei===0?'carrier':'museum-'+ei,'گردش نمایشی '+e.name,exhibitHolder,e.size,{x:982,z:e.z,radius:5},{x:987,z:e.z,yaw:-Math.PI/2});
  for(const q of [-1,1]){const rz=e.z+q*deckD/2;line([deckX-deckW/2,deckY+1,rz],[deckX+deckW/2,deckY+1,rz],.06,0x5d6e70)}
  for(let z=e.z-deckD/2;z<=e.z+deckD/2;z+=3){line([deckX-deckW/2,deckY,z],[deckX-deckW/2,deckY+1,z],.065,0x5d6e70);cyl(deckX,deckY/2-0.5,z,.28,deckY+1.0,0x697879)}
  line([deckX-deckW/2,deckY+1,e.z-deckD/2],[deckX-deckW/2,deckY+1,e.z+deckD/2],.065,0x5d6e70);
 }
 for(const [id,x,z,s] of [['warehouse',970,-165,62],['industry',964,-44,58],['civic',947,86,46],['terminal',966,217,60],['medic',968,317,36]])if(typeof id==='string')staticArt(id,x,z,s,false,0,Math.PI/2);
 staticArt('residence',1031,91,36,false,0,0);staticArt('hotel',1043,-181,44,false,0,0);
 for(let z=-330;z<=330;z+=44)post(914,z);for(let i=0;i<4;i++){container(939+i*9,-92,0x6e8d92);container(939+i*9,-72,0xaa7652)}
 sign('MUSEUM ←',914,1.65,-8,1.6,-Math.PI/2);
 sign('WATERFRONT',1035,1.65,308,1.6,0);
 for(const [x,z] of [[-20,350],[1035,358],[1055,-378]]){flat(x,z,24,15,0x738472,.08);for(let j=-1;j<2;j++){cyl(x+j*7,1.5,z,.28,3,0x605a48);const crown=new T.Mesh(new T.IcosahedronGeometry(2.4,1),mat(0x477061));crown.position.set(x+j*7,4,z);group.add(crown)}}
 // Organic shore silhouettes, with irregular ridgelines, rock strata and grass.
 // Keep scenic features behind the port and entirely away from the city/bridge.
 const shoreRockMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97});
 const rockHash=(x,z,seed)=>{let n=Math.sin(x*127.1+z*311.7+seed*18.6)*43758.5453;return n-Math.floor(n)};
 function terrainNoise(x,z,seed){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
  return (rockHash(i,j,seed)*(1-u)+rockHash(i+1,j,seed)*u)*(1-v)+(rockHash(i,j+1,seed)*(1-u)+rockHash(i+1,j+1,seed)*u)*v;
 }
 function terrainFbm(x,z,seed){let sum=0,amp=.58,f=1;for(let i=0;i<5;i++){sum+=amp*(2*terrainNoise(x*f,z*f,seed+i*1.63)-1);amp*=.47;f*=2.09}return sum}
 function scenicRidge(cx,cz,w,d,peak,seed){
  const geom=new T.PlaneGeometry(w,d,48,38);geom.rotateX(-Math.PI/2);
  const pos=geom.attributes.position,colors=[],sandC=new T.Color(0xa4a69a),grassC=new T.Color(0x60745c),rockC=new T.Color(0x686d70),lightC=new T.Color(0x999990);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),u=x/(w*.5),v=z/(d*.5);
   const j=terrainFbm(u*4+12,v*4,seed);const border=1-Math.pow(Math.abs(u),1.64)-Math.pow(Math.abs(v),2.1)+j*.19;
   const taper=Math.pow(Math.max(0,border),.94);
   const crest=.55+.25*Math.cos(u*4.8+v*5.5+j*1.7)+.22*Math.sin(v*7.4-u*4.5)+.19*terrainFbm(x*.08,z*.08,seed+4);
   const h=Math.max(0,peak*taper*crest);pos.setY(i,h);
   const r=h/peak,patch=terrainFbm(x*.057,z*.057,seed+7),strata=.09*Math.sin(h*.53+z*.11+patch*3.);
   const col=sandC.clone().lerp(grassC,T.MathUtils.smoothstep(r,0,.24)).lerp(rockC,T.MathUtils.smoothstep(r+patch*.15,.24,.61)).lerp(lightC,T.MathUtils.smoothstep(r+strata,.6,.93)*.7);
   col.multiplyScalar(.94+patch*.22+strata);colors.push(col.r,col.g,col.b);
  }
  const index=[];for(let i=0;i<geom.index.count;i+=3){const a=geom.index.getX(i),b=geom.index.getX(i+1),c=geom.index.getX(i+2);if(Math.max(pos.getY(a),pos.getY(b),pos.getY(c))>.45)index.push(a,b,c)}
  geom.setIndex(index);geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  const o=new T.Mesh(geom,shoreRockMat);o.position.set(cx,-.36,cz);group.add(o);return o;
 }
 scenicRidge(-178,-797,165,131,34,16);
 scenicRidge(-186,588,165,165,28,27);
 scenicRidge(1175,-300,115,245,33,36);
 scenicRidge(1171,-96,116,200,32,45);
 scenicRidge(1175,117,120,220,39,54);
 scenicRidge(1178,317,116,200,35,63);
 // Weathered outcrops: asymmetric displaced low-poly stones with varied colors.
 const rockGeom=new T.IcosahedronGeometry(1,2),rockP=rockGeom.attributes.position;
 for(let i=0;i<rockP.count;i++){const x=rockP.getX(i),y=rockP.getY(i),z=rockP.getZ(i);const f=.83+.23*Math.sin(x*4.6+y*5.1-z*3.9)+.09*Math.sin(x*8.1-z*9.7);rockP.setXYZ(i,x*f,y*f,z*f)}
 rockGeom.computeVertexNormals();const boulders=new T.InstancedMesh(rockGeom,mat(0x818680,.96),36),dummy=new T.Object3D();
 for(let i=0;i<36;i++){const west=i<12;const z=west?(i<6?-850+rand()*100:542+rand()*92):-425+rand()*820;dummy.position.set(west?-162-rand()*14:1134+rand()*18,-.22,z);dummy.scale.set(2+rand()*8,1.8+rand()*5.2,2+rand()*7.7);dummy.rotation.set(rand()*.49,rand()*6.28,rand()*.46);dummy.updateMatrix();boulders.setMatrixAt(i,dummy.matrix);const shade=.79+rand()*.26;boulders.setColorAt(i,new T.Color(shade,shade,shade));}group.add(boulders);
 const views=[
  {label:'نمای بندر شهر',pos:[420,610,720],look:[475,0,0]},
  {label:'نمای ناو هواپیمابر',pos:[186,73,230],look:[28,0,20]},
  {label:'نمای چهار ناو',pos:[666,97,-61],look:[853,7,-256]},
  {label:'نمای نزدیک لنج',pos:[652,165,352],look:[866,8,70]},
  {label:'اسکلهٔ نفتکش و کشتی‌های باری',pos:[486,216,108],look:[120,3,5]},
  {label:'کشتی مسافربری',pos:[417,47,780],look:[305,10,700]},
  {label:'نمای کل دریا',pos:[142,14,144],look:[111,3,115]}
 ];
 async function load(){
  if(loading)return loading;
  loading=(async()=>{
   const manifest=await fetch('scenery.json').then(r=>r.json());
   const loader=new T.GLTFLoader();
   const queue=slots.slice();
   async function loadNext(){
    while(queue.length){
     const slot=queue.shift(),id=slot.id;
     try{
      const model=typeof id==='number'
       ?(await loader.loadAsync(manifest.find(m=>m.numericId===id).local)).scene
       :sharedModels.get(id);
      if(!model){failed++;continue}
      fit(model,slot);
      if(merchant.some(m=>m.id===id)){
       const b=new T.Box3().setFromObject(slot.holder).getSize(new T.Vector3());
       moored.push({g:slot.holder,x:slot.holder.position.x,z:slot.holder.position.z,w:b.x/2,d:b.z/2})
      }
     }catch(error){failed++;console.warn('Harbor model unavailable',id,error)}
    }
   }
   await Promise.all([loadNext(),loadNext(),loadNext()]);
   return status()
  })();
  return loading
 }
 function aim(camera,index){const a=views[index];camera.position.copy(group.position).add(new T.Vector3(...a.pos));camera.lookAt(group.position.clone().add(new T.Vector3(...a.look)))}
 function setNight(enabled){
  const n=enabled?1:0;waterUniforms.night.value=n;scenicWake.setNight(enabled);
  waterUniforms.deep.value.set(enabled?0x081b34:0x083b58);
  waterUniforms.shallow.value.set(enabled?0x214d55:0x319c99);
  waterUniforms.skyTint.value.set(enabled?0x354969:0x9dbfd6);
  waterUniforms.sunTint.value.set(enabled?0xb4c8ff:0xffedce);
  harborLamp.emissiveIntensity=enabled?1.8:.04;
 }
 function setTime(seconds,ws,camera){
  for(const {holder,id,size} of merchant){
   if(camera)holder.visible=camera.isOrthographicCamera||Math.hypot(camera.position.x-holder.position.x-105,camera.position.z-holder.position.z)<Math.min(camera.far,1250)+size;
   if(!holder.visible||id<=1251)continue;
   holder.position.y=-.28+.12*Math.sin(seconds*.79+id);
   holder.rotation.z=.008*Math.sin(seconds*.54+id)
  }
  if(ws?.sunDirection)waterUniforms.sunRay.value.set(...ws.sunDirection);waterUniforms.time.value=Number.isFinite(seconds)?seconds:0}
 function status(){return {loaded:count,failed,slots:slots.length,ships:5+merchant.filter(e=>e.holder.children.length).length,fishingBoats:7,carrierArtScale:228,views:views.length,scenicRides:rides.size,activeRide}}
 return {group,views,load,aim,status,setNight,setTime,walkSurface,walkBlocked,scenicRide};
}
