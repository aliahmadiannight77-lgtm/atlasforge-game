import {configure,followSun,graphics,surfaceGrain} from './rendering.js';
import {createFleet} from './fleet.js';
import {createPopulation} from "./population.js";
import {createCityRoads} from "./city-roads.js";
import {createWeather} from "./weather.js";
import {createExploreUI} from "./explore-ui.js";
import {createWorldAudio} from "./world-audio.js";
import {createExplorer} from "./explorer.js";
import {createLandscape} from "./landscape.js";
import {createCoast} from "./coast.js";
import {createAirfield} from "./airfield.js";
import {openGallery,closeGallery} from "./gallery.js";
import {SECTORS, clamp, newRun,tick,collect,pulse,objectiveReady,extract,progress} from './core.js';
const $=id=>document.getElementById(id), T=globalThis.THREE;
const dom={world:$('world'),menu:$('menu'),hud:$('hud'),touch:$('touch'),dialog:$('dialog'),notice:$('notice'),toast:$('toast'),error:$('error')};
const fa=n=>Math.round(n).toLocaleString('fa-IR');
let renderer;
try{if(!T?.WebGLRenderer||!T?.GLTFLoader)throw Error('3D engine missing');renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});dom.world.append(renderer.domElement)}
catch(e){dom.error.hidden=false;dom.error.textContent='موتور سه‌بعدی در این مرورگر قابل اجرا نیست. مرورگر را به‌روز کنید و WebGL را فعال کنید.';throw e}
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.2,420);
scene.fog=new T.Fog(0x849fb2,170,360);
const ambient=new T.HemisphereLight(0xcce5ff,0x7d7967,2.0);scene.add(ambient);
const sun=new T.DirectionalLight(0xffdbc0,2.5);sun.position.set(-45,70,28);scene.add(sun);
const rim=new T.DirectionalLight(0x8bbcff,.8);rim.position.set(55,35,-40);scene.add(rim);
const sky=new T.Mesh(new T.SphereGeometry(245,48,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x447db8)},bottom:{value:new T.Color(0xc1dbe3)},night:{value:0},time:{value:0},cloudCover:{value:.38},rainAmount:{value:0},sunDir:{value:new T.Vector3(-.55,.7,.28).normalize()}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`
varying vec3 v;uniform vec3 top,bottom;uniform float night,time,cloudCover,rainAmount;uniform vec3 sunDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.53;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.04;a*=.49;}return v;}
void main(){
 vec3 d=normalize(v);float elev=max(0.,d.y);float h=pow(clamp(d.y+.07,0.,1.),.53);
 vec3 col=mix(bottom,top,h);vec3 sd=normalize(sunDir);
 float disc=pow(max(dot(d,sd),0.),900.);float halo=pow(max(dot(d,sd),0.),18.);
 col+=vec3(.15,.115,.073)*halo+vec3(1.4,1.1,.81)*disc;
 vec2 p=d.xz/(max(.12,elev)+.25)*2.8+vec2(time*.002,.31);
 float clouds=fbm(p+fbm(p*.72)*1.2);float cloud=smoothstep(.70-cloudCover*.43,.83-cloudCover*.35,clouds)*smoothstep(.015,.2,elev);
 col=mix(col,mix(vec3(.55,.63,.69),vec3(1.,.97,.91),smoothstep(.55,.72,clouds)),cloud*.90);col=mix(col,vec3(.34,.42,.48),rainAmount*.57);
 vec3 ncol=mix(vec3(.036,.065,.11),vec3(.008,.018,.047),h);
 vec3 moon=normalize(vec3(.46,.71,-.25));
 float md=smoothstep(.99948,.99978,dot(d,moon));ncol+=vec3(.34,.44,.58)*pow(max(0.,dot(d,moon)),100.)+vec3(.64,.75,.90)*md;
 vec2 sp=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)))*210.;
 float star=step(.994,hash(floor(sp)))*(1.-smoothstep(.01,.18,length(fract(sp)-.5)))*smoothstep(.03,.20,elev);
 ncol+=vec3(.65,.77,1.)*star*1.2;ncol=mix(ncol,vec3(.065,.085,.13),cloud*.42);
 gl_FragColor=vec4(mix(col,ncol,night),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` }));sky.material.depthWrite=false;sky.renderOrder=-100;scene.add(sky);scene.add(camera);
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;const shadowCtx=shadowCanvas.getContext('2d'),shadowGrad=shadowCtx.createRadialGradient(64,64,10,64,64,64);shadowGrad.addColorStop(0,'rgba(24,28,31,0.42)');shadowGrad.addColorStop(.6,'rgba(24,28,31,0.19)');shadowGrad.addColorStop(1,'rgba(24,28,31,0)');shadowCtx.fillStyle=shadowGrad;shadowCtx.fillRect(0,0,128,128);const shadowTexture=new T.CanvasTexture(shadowCanvas),contactMat=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});
let cityStreet=false,airfield=null,airfieldView=0,baseDirty=true,coast=null,coastView=0,coastDirty=true,coastHidden=[],mapGround=null,mapCamera=null,mapDirty=true,mapGroundWasVisible=true,landscape=null,landView=0,landDirty=true,landWalking=false,landDrag=null,nightMode=false,explorer=null,explorerDirty=true,explorerDrag=null,explorerReady=false,population=null,weather=null,worldUI=null,worldAudio=null,lastRender=0,lastAtmosphere=0,lastHUD=0,lastExploreMoving=false,rideRunning=false,weatherState=null,syncedNight=null,photoMode=false;

const world=new T.Group();scene.add(world);
const fx=new T.Group();scene.add(fx);
const actor=new T.Group();scene.add(actor);
const models=new Map(),key=new Set();let manifest=[],ready=0,failed=0,state=null,view='menu',paused=false,vehicle='rover',activeMission=0,pendingPulse=false,angle=0,noticeTime=0;
let scenicManifest=null,scenicRequested=new Set(),touring=false;
let hazards=[],cores=[],beacon=null,exit=null,ring=null,obstacles=[],trail=[],last=performance.now(),gameTime=0,frame=0;
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const colors={dawn:{sky:0x91aec3,fog:0x91aec3,hemi:0xd8e8ff,ground:0xb2a391,sun:0xffd3ac,level:2.7},sunset:{sky:0xd89976,fog:0xd89976,hemi:0xeac4af,ground:0x99866a,sun:0xffb16a,level:2.9},night:{sky:0x0d2440,fog:0x1a3550,hemi:0x809ccf,ground:0x596e89,sun:0x9ebcee,level:1.5},vault:{sky:0x0b1830,fog:0x162841,hemi:0x80b9de,ground:0x31385b,sun:0x77accb,level:1.4}};
function quality(mode){configure(T,renderer,sun,mode);localStorage.setItem('prism.quality',mode);resize()}
function resize(){baseDirty=true;coastDirty=true;mapDirty=true;landDirty=true;explorerDirty=true;if(mapCamera){const h=Math.max(3160,3260*innerHeight/innerWidth),w=h*innerWidth/Math.max(1,innerHeight);mapCamera.left=-w/2;mapCamera.right=w/2;mapCamera.top=h/2;mapCamera.bottom=-h/2;mapCamera.updateProjectionMatrix();mapLabels()}renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()}
addEventListener('resize',resize);$('quality').value=localStorage.getItem('prism.quality')||'balanced';quality($('quality').value);$('quality').onchange=()=>quality($('quality').value);
function material(c,rough=.82,metal=.02){return new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal})}
const asphalt=material(0x59646a),concrete=material(0x9da8a6),sand=material(0x8f9078),paint=material(0xa7aeb0),glass=material(0x254a5c,.26,.12);
const grain=surfaceGrain(T,renderer);
for(const surface of [asphalt,concrete,sand]){surface.map=grain;surface.bumpMap=grain;surface.bumpScale=.018}
function quad(w,d,color){const a=new T.Mesh(new T.PlaneGeometry(w,d),typeof color==='number'?material(color):color);a.rotation.x=-Math.PI/2;return a}
function box(w,h,d,c){return new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?material(c):c)}
function cubeAt(group,w,h,d,x,y,z,c){const mesh=box(w,h,d,c);mesh.position.set(x,y,z);group.add(mesh);return mesh}
function seeded(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
const rng=seeded(1984);
function groundTexture(){const ca=document.createElement('canvas');ca.width=256;ca.height=256;const ctx=ca.getContext('2d');ctx.fillStyle='#a0a08a';ctx.fillRect(0,0,256,256);for(let i=0;i<7000;i++){const s=90+rng()*60;ctx.fillStyle='rgba('+s+','+s+','+(s-8)+','+(rng()*.16)+')';ctx.fillRect(rng()*256,rng()*256,1+rng()*3,1+rng()*2)}const tex=new T.CanvasTexture(ca);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(30,30);tex.colorSpace=T.SRGBColorSpace;return tex}
const soil=new T.MeshStandardMaterial({color:0xffffff,map:groundTexture(),roughness:.98});
function asphaltTexture(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#747a7c';g.fillRect(0,0,256,256);const r=seeded(822);for(let i=0;i<22000;i++){const k=70+r()*91;g.fillStyle='rgba('+k+','+k+','+(k+2)+','+(.07+r()*.22)+')';g.fillRect(r()*256,r()*256,.5+r()*2,.5+r()*2)}for(let i=0;i<25;i++){g.strokeStyle='rgba(42,50,55,.10)';g.beginPath();const x=r()*256,y=r()*256;g.moveTo(x,y);g.lineTo(x+r()*36,y+r()*6);g.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(8,8);t.colorSpace=T.SRGBColorSpace;return t}
asphalt.color.set(0xa4aaa9);asphalt.map=asphaltTexture();
const urbanLampMat=new T.MeshBasicMaterial({color:0xd3d9d6});

function setTone(n){const c=colors[SECTORS[n].tone],dark=nightMode||SECTORS[n].tone==='night';sky.material.uniforms.top.value.set(dark?0x213e62:0x417dbd);sky.material.uniforms.bottom.value.set(dark?0x243b54:0xc7e0e5);sky.material.uniforms.night.value=dark?1:0;scene.background=new T.Color(dark?0x16263c:c.sky);scene.fog.color.set(dark?0x28384d:c.fog);ambient.color.set(dark?0x8da1cd:c.hemi);ambient.groundColor.set(dark?0x465261:c.ground);ambient.intensity=dark?.62:2.0;sun.color.set(dark?0xb2cfff:c.sun);sun.intensity=dark?.38:c.level;rim.intensity=dark?.2:.8;urbanLampMat.color.set(dark?0xffd29b:0xd3d9d6);coast?.setNight?.(dark);airfield?.setNight?.(dark);landscape?.setNight?.(dark);}
function setNight(){nightMode=!nightMode;if(weather){weather.setDayMode(nightMode?'night':'day');worldUI?.updateSettings({time:nightMode?'night':'day'},{notify:false})} $('nightBtn').textContent=nightMode?'☀ روز':'☾ شب';setTone(view==='playing'?activeMission:0);if(view==='land-tour'&&landscape?.views[landView]?.inside||view==='explore'&&explorer?.status().zone==='gallery'){scene.fog.color.set(0x41494a);sun.intensity=.65;ambient.intensity=1.4}baseDirty=coastDirty=mapDirty=landDirty=explorerDirty=true}

$('nightBtn').onclick=setNight;

function modelObject(role,size,fallbackColor=0x6c8992){const g=new T.Group(),model=models.get(role);if(model){const mesh=model.clone(true);const b=new T.Box3().setFromObject(mesh);const dim=b.getSize(v3());const center=b.getCenter(v3());const largest=Math.max(dim.x,dim.y,dim.z)||1;const scale=size/largest;mesh.scale.setScalar(scale);mesh.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);g.add(mesh);return g}
 const f=box(size,size*.5,size*.7,fallbackColor);f.position.y=size*.25;g.add(f);return g}
function building(role,x,z,size,rotation=0){const g=modelObject(role,size);g.position.set(x,0,z);g.rotation.y=rotation;g.userData.walkBlock=true;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});world.add(g);const sh=quad(size*1.15,size*.86,contactMat);sh.position.set(x,.042,z);sh.rotation.z=-rotation;world.add(sh);obstacles.push({x,z,r:size*.28});return g}
function makeBackdrop(){const g=quad(240,240,soil);g.position.y=-.06;g.receiveShadow=true;world.add(g);createCityRoads(T,world,asphalt);
 const solid=(mesh,radius)=>{mesh.userData.walkBlock=true;if(radius)mesh.userData.walkRadius=radius;return mesh};
 const grass=material(0x71846c),curb=material(0xa9aaa0),treeTrunk=material(0x6a5847),treeTop=material(0x386b55),bench=material(0x624c3b);
 for(const z of [-75,-30,30,75]) for(const x of [-16,16]){
  const p=quad(5,23,grass);p.position.set(x,.035,z);world.add(p);
  for(let j=-1;j<=1;j++){const tree=solid(new T.Group(),.28);let trunk=new T.Mesh(new T.CylinderGeometry(.19,.25,2.1,7),treeTrunk);trunk.position.y=1.05;tree.add(trunk);let crown=new T.Mesh(new T.IcosahedronGeometry(1.5,1),treeTop);crown.position.y=2.85;tree.add(crown);tree.position.set(x,0,z+j*7);world.add(tree)}
  const rest=solid(new T.Group());rest.position.set(x,0,z+3.5);world.add(rest);cubeAt(rest,1.9,.16,.55,0,.48,0,bench);cubeAt(rest,.18,.48,.48,-.7,.24,0,curb);cubeAt(rest,.18,.48,.48,.7,.24,0,curb);cubeAt(rest,1.9,.43,.10,0,.79,-.23,bench)
 }
 const paving=material(0x9aa5a2);

 const rockGeo=new T.IcosahedronGeometry(1,2),rp=rockGeo.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),f=1+.16*Math.sin(x*13+z*9)+.12*Math.cos(y*17-x*6);rp.setXYZ(i,x*f,y*f,z*f)}rockGeo.computeVertexNormals();
 const terrain=new T.InstancedMesh(rockGeo,material(0xa0a58b,.95),27),dummy=new T.Object3D(),col=new T.Color();
 for(let i=0;i<27;i++){const a=i/27*Math.PI*2,d=132+rng()*13,xx=Math.cos(a)*d,zz=Math.sin(a)*d;if(xx>80||(xx<-100&&zz>-115&&zz<-28)||Math.abs(xx)<34&&zz<0||Math.abs(xx-30)<42&&zz>0){dummy.position.set(0,-100,0);dummy.scale.setScalar(.001)}else{dummy.position.set(xx,-2.1,zz);dummy.scale.set(13+rng()*15,3+rng()*5,9+rng()*13)}dummy.rotation.y=rng()*6;dummy.updateMatrix();terrain.setMatrixAt(i,dummy.matrix);col.setHSL(.22+rng()*.05,.11+rng()*.12,.44+rng()*.14);terrain.setColorAt(i,col)}world.add(terrain);

 for(const [x,z,role,size,r] of [
 [-27,-26,'vertex',29,0],[27,-27,'hotel',29,Math.PI/2],
 [-27,27,'library',24,0],[27,27,'hospital',24,Math.PI/2],
 [-75,-26,'museum',27,Math.PI/2],[76,-26,'spire',51,0],
 [-75,27,'parking',25,0],[76,27,'residence',25,Math.PI/2],
 [-75,-75,'industry',28,0],[-26,-75,'arena',28,0],[27,-75,'terminal',26,0],[76,-75,'vertex',41,Math.PI/2],
 [-75,75,'medic',24,0],[-26,75,'warehouse',26,0],[27,75,'civic',26,Math.PI/2],[76,75,'hotel',36,0]
 ]){const p=quad(34,34,concrete);p.position.set(x,.023,z);world.add(p);building(role,x,z,size,r);}
 for(const [x,z] of [[-35,-13],[35,-13],[-35,13],[35,13],[-62,-13],[62,-13],[-62,13],[62,13]]){const p=quad(10,3,paving);p.position.set(x,.051,z);world.add(p);solid(cubeAt(world,1.5,.7,1.5,x,.35,z+Math.sign(z)*1.35,grass))}
 const parkMat=material(0x5c8269);const gardenMat=material(0x435a48);
 for(const [x,z] of [[-14,-65],[14,-65],[-14,65],[14,65]]){
 const garden=quad(9,15,parkMat);garden.position.set(x,.051,z);world.add(garden);
 const curb=quad(3,15,paving);curb.position.set(x,.055,z);world.add(curb);
 for(const offset of [-5,0,5]){const c=solid(new T.Mesh(new T.DodecahedronGeometry(1.1,0),gardenMat),.9);c.position.set(x+Math.sign(x)*2.9,.85,z+offset);world.add(c)}
 }
 const poleMat=material(0x344b57),lampMat=urbanLampMat;for(let i=-98;i<=98;i+=14){for(const x of [-12.0,12.0]){if(Math.abs(i)<14||Math.abs(Math.abs(i)-47)<9)continue;solid(cubeAt(world,.15,3.3,.15,x,1.75,i,poleMat),.13);cubeAt(world,.56,.17,.38,x-Math.sign(x)*.19,3.33,i,lampMat)}}
 const rimMat=material(0x526570);for(let i=-105;i<105;i+=12){if(Math.abs(i)<15||Math.abs(Math.abs(i)-48)<10)continue;solid(cubeAt(world,10,.35,.45,i,.16,111,rimMat));solid(cubeAt(world,10,.35,.45,i,.16,-111,rimMat))}
}
function clearGroup(g){while(g.children.length)g.remove(g.children[g.children.length-1]);}
function scenicModel(id,position,size,rot=0){
 const slot=new T.Group();slot.position.copy(position);slot.rotation.y=rot;world.add(slot);
 const fallback=box(size,.6,size*.23,0x4e687b);fallback.position.y=.3;slot.add(fallback);
 slot.userData={id,size,loaded:false,requested:false};
 return slot;
}
function harbor(){
 const ca=document.createElement('canvas');ca.width=256;ca.height=256;const ctx=ca.getContext('2d');ctx.fillStyle='#387999';ctx.fillRect(0,0,256,256);for(let i=0;i<1500;i++){ctx.strokeStyle='rgba(185,230,239,'+(Math.random()*.12)+')';const x=Math.random()*256,y=Math.random()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3+Math.random()*14,y+Math.random());ctx.stroke()}const wave=new T.CanvasTexture(ca);wave.wrapS=wave.wrapT=T.RepeatWrapping;wave.repeat.set(10,14);wave.colorSpace=T.SRGBColorSpace;const ocean=quad(195,250,new T.MeshStandardMaterial({color:0x7ab5cf,map:wave,roughness:.46,metalness:.08}));ocean.position.set(212,-.34,0);world.add(ocean);
 const quay=quad(13,220,concrete);quay.position.set(113,.045,0);world.add(quay);
 for(let z=-95;z<=95;z+=15)cubeAt(world,1.2,.7,.9,116,.35,z,paint);
 // Public, visual-only art exhibited at separate scenic berths; not a tactical arrangement.
 for(const [id,x,z,w,rot] of [[1002,174,-55,60,0],[1223,151,25,26,0],[1224,204,28,26,0],[1229,162,81,25,0],[1232,213,-9,24,0]])scenicModel(id,v3(x,-.15,z),w,rot);
 for(let i=0;i<3;i++)scenicModel(1001,v3(-91+i*13,0,-96),9,Math.PI/2);
 const tarmac=quad(58,20,asphalt);tarmac.position.set(-65,.025,-96);world.add(tarmac);for(let i=0;i<3;i++){const pad=quad(11,13,concrete);pad.position.set(-91+i*13,.05,-96);world.add(pad)}
}
async function loadScenery(cameraPosition,force=false){
 if(!scenicManifest){scenicManifest=fetch('scenery.json').then(r=>r.json()).catch(()=>null)}
 const cat=await scenicManifest;if(!cat)return;
 for(const slot of world.children.filter(o=>o.userData.id&&!o.userData.requested)){
  if(!force&&slot.position.distanceTo(cameraPosition)>130)continue;
  const rec=cat.find(m=>m.numericId===slot.userData.id);if(!rec)continue;slot.userData.requested=true;
  new T.GLTFLoader().load(rec.local,g=>{
   if(!slot.parent)return;const obj=g.scene,b=new T.Box3().setFromObject(obj),d=b.getSize(v3()),c=b.getCenter(v3()),s=slot.userData.size/(Math.max(d.x,d.y,d.z)||1);obj.scale.setScalar(s);obj.position.set(-c.x*s,-b.min.y*s,-c.z*s);
   slot.clear();slot.add(obj);slot.userData.loaded=true
  },undefined,()=>{});
 }
}
function vault(){const cave=quad(235,235,0x262d42);cave.position.y=-.02;world.add(cave);const mat=material(0x3a435c);for(let i=-100;i<=100;i+=20){cubeAt(world,13,7,8,i,3.5,-111,mat);cubeAt(world,13,7,8,i,3.5,111,mat);cubeAt(world,8,7,13,-111,3.5,i,mat);cubeAt(world,8,7,13,111,3.5,i,mat)}for(const x of [-35,35])for(const z of [-62,-23,23,62]){const p=new T.Mesh(new T.OctahedronGeometry(3,0),new T.MeshStandardMaterial({color:0x54d9d8,emissive:0x2387a9,emissiveIntensity:1.0}));p.position.set(x,3,z);world.add(p)}}
function setupMap(level){clearGroup(world);clearGroup(fx);obstacles=[];setTone(level);makeBackdrop();if(level===3)vault();else harbor();
const custom=[];
 for(const [x,z,r,s] of custom)building(r,x,z,s);
 // Gameplay already provides separate holographic objective rings; paved
 // junctions must remain unobstructed rather than being covered by slabs.
}
function holo(color){const group=new T.Group();const mesh=new T.Mesh(new T.IcosahedronGeometry(.95,0),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.55,roughness:.27,metalness:.2}));const wire=new T.LineSegments(new T.EdgesGeometry(mesh.geometry),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.6}));group.add(mesh,wire);return group}
function markPad(x,z,color,radius){const g=new T.Group();g.position.set(x,.09,z);const ring=new T.Mesh(new T.RingGeometry(radius-.18,radius,72),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.8}));ring.rotation.x=-Math.PI/2;g.add(ring);const inside=new T.Mesh(new T.CircleGeometry(radius,64),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.12}));inside.rotation.x=-Math.PI/2;inside.position.y=-.015;g.add(inside);fx.add(g);return g}
function points(level){return [[-48,-47],[48,-47],[0,-75],[74,0],[-74,0],[48,47]].slice(0,SECTORS[level].cores)}
function assembleActors(level){clearGroup(actor);vehicle=$('vehicle').value;const model=modelObject(vehicle,6.3,0x87a9bb);model.rotation.y=Math.PI/2;actor.add(model);actor.position.set(0,.05,36);actor.rotation.y=Math.PI;
 cores=points(level).map(([x,z])=>{const m=holo(0x49e7d9);m.position.set(x,1.9,z);fx.add(m);const pad=markPad(x,z,0x53e5db,3.3);return {x,z,m,pad,done:false}});
 beacon={x:48,z:47,g:markPad(48,47,0xfac677,6)};
 beacon.g.visible=SECTORS[level].kind==='hold';exit={x:0,z:-97,g:markPad(0,-97,0x4ef5a7,7)};exit.g.visible=false;
 hazards=[];const spots=[[-58,-4],[60,3],[-4,-45],[49,63],[-49,60],[-60,-58],[62,-62],[0,87],[89,0]];
 for(let i=0;i<SECTORS[level].hazards;i++){const [x,z]=spots[i];const g=holo(0xf3a566);g.position.set(x,1.65,z);g.scale.setScalar(1.05);fx.add(g);hazards.push({x,z,homeX:x,homeZ:z,g,wait:0})}
 ring=new T.Mesh(new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({color:0x52fcdd,transparent:true,opacity:0,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.visible=false;fx.add(ring);trail=[];
}
function notice(message){dom.notice.textContent=message;dom.notice.hidden=false;noticeTime=3.2}
function modal(title,text,actions){dom.dialog.hidden=false;$('modalTitle').textContent=title;$('modalText').textContent=text;const a=$('modalActions');a.replaceChildren();actions.forEach(([label,fn])=>{const b=document.createElement('button');b.textContent=label;b.className=a.children.length?'secondary':'primary';b.onclick=fn;a.append(b)})}
function closeModal(){dom.dialog.hidden=true}
function applySettings(settings,keyName){
 document.documentElement.dataset.prismMotion=settings?.reducedMotion?'reduced':'normal';
 if(!settings)return;
 if((!keyName||keyName==='quality')&&settings.quality){$('quality').value=settings.quality;quality(settings.quality)}
 if(!keyName||keyName==='weather')weather?.setMode(settings.weather||'auto');
 if(!keyName||keyName==='time'){weather?.setDayMode(settings.time||'auto');if(settings.time==='day'||settings.time==='night'){nightMode=settings.time==='night';setTone(0)}}
 worldAudio?.setSettings(settings);baseDirty=coastDirty=mapDirty=landDirty=explorerDirty=true;
}
function ensureWorldFeatures(){
 if(!population){population=createPopulation(T,models);scene.add(population.group);population.setVisible(false)}
 if(!weather)weather=createWeather(T,scene);
 if(!worldAudio)worldAudio=createWorldAudio();
 if(!worldUI){worldUI=createExploreUI({onSetting:applySettings,onResume:saved=>{if(view==='explore'&&explorer){if(Number.isFinite(saved?.hour)){weather.setTime(saved.hour);weather.setDayMode(worldUI.getSettings().time||'auto')}explorer.restore(saved);explorerDirty=true}else explore(saved)},onReset:()=>{if(view==='explore'&&explorer){explorer.goto('city');explorerDirty=true}},onZone:zone=>{if(view==='explore'&&explorer){explorer.goto(zone);explorerDirty=true}},weatherOptions:[['auto','پویا'],['clear','آفتابی'],['cloudy','ابری'],['rain','بارانی'],['fog','مه‌آلود']],timeOptions:[['auto','چرخه خودکار (۳۶ دقیقه)'],['day','روز'],['night','شب'],['paused','توقف چرخه']]});worldUI.setVisible(false);$('quality').addEventListener('change',()=>worldUI.updateSettings({quality:$('quality').value},{notify:false}));applySettings(worldUI.getSettings())}
}
function applyAtmosphere(ws,indoors){
 if(!ws)return;const dark=ws.night>.52;
 if(!indoors){
  sky.material.uniforms.night.value=ws.night;sky.material.uniforms.cloudCover.value=ws.cloud;sky.material.uniforms.rainAmount.value=ws.rain;
  sky.material.uniforms.top.value.set(0x417dbd).lerp(new T.Color(0x6a8094),ws.cloud*.54);
  sky.material.uniforms.bottom.value.set(0xc7e0e5).lerp(new T.Color(0x9aa9ad),ws.cloud*.5);
  if(Array.isArray(ws.sunDirection)){sky.material.uniforms.sunDir.value.set(...ws.sunDirection);followSun(sun,camera,ws,view==='explore')}sun.color.set(ws.sunColor);sun.intensity=ws.sunIntensity;ambient.intensity=ws.ambientIntensity;scene.fog.color.set(ws.fogColor);
  const near=view==='map-tour'?1750:view==='base-tour'?560:view==='sea-tour'?740:550,far=view==='map-tour'?3200:view==='base-tour'?1250:view==='sea-tour'?2000:2000;
  scene.fog.near=near*(1-ws.fog)+36*ws.fog;scene.fog.far=far*(1-ws.fog)+285*ws.fog;
  if(view==='explore'){
   const coastWeight=Math.max(0,Math.min(1,(camera.position.z-1080)/120),Math.min(1,(camera.position.x-1280)/100,(595-camera.position.z)/100));
   camera.near=.08+Math.min(3,Math.max(0,(camera.position.y-5)*.045))*Math.min(1,Math.max(0,(camera.position.z-1080)/120));
   const limit=graphics.range;
   camera.far=2200+(limit-2200)*coastWeight;camera.updateProjectionMatrix();
   scene.fog.far=Math.min(scene.fog.far,camera.far-12);scene.fog.near=Math.min(scene.fog.near,scene.fog.far*.48)
  }
 }
 if(syncedNight!==dark){syncedNight=dark;nightMode=dark;$('nightBtn').textContent=dark?'☀ روز':'☾ شب';urbanLampMat.color.set(dark?0xffd29b:0xd3d9d6);coast?.setNight?.(dark);airfield?.setNight?.(dark);landscape?.setNight?.(dark)}
}
function worldLife(dt,now){
 if(photoMode)return;
 const scenic=['explore','city-tour','base-tour','sea-tour','land-tour','map-tour'].includes(view);
 const es=explorer?.status(),inside=view==='explore'&&es?.zone==='gallery'||view==='land-tour'&&!!landscape?.views[landView]?.inside;
 const pos=es?.position;const peopleVisible=view==='city-tour'||(view==='explore'&&!inside&&!!pos&&((Math.abs(pos[0])<185&&Math.abs(pos[2])<185)||(pos[0]>880&&pos[2]>385&&pos[2]<960)));
 if(population){population.setVisible(peopleVisible);if(peopleVisible&&population.update(dt,pos,nightMode))explorerDirty=baseDirty=true}
 if(weather){weatherState=weather.update(dt,view==='map-tour'?mapCamera:camera,!scenic||inside||view==='map-tour');if(scenic&&now-lastAtmosphere>150){lastAtmosphere=now;applyAtmosphere(weatherState,inside);if(weatherState.mode==='auto'||weatherState.weather==='rain'||weatherState.dayMode==='auto')baseDirty=coastDirty=landDirty=mapDirty=explorerDirty=true}}
 if(view==='explore'&&explorerReady){
  if(now-lastHUD>250){lastHUD=now;worldUI?.update(es,{...weatherState,weather:weatherState?.weather||'clear',time:weatherState?.timeLabel,night:nightMode})}
  if(rideRunning!==!!es?.ride?.motion){rideRunning=!!es?.ride?.motion;worldAudio?.cue()}
  worldAudio?.update(dt,{zone:es?.zone,ride:es?.ride,moving:lastExploreMoving&&!es?.riding,running:key.has('shift')&&!es?.riding,weather:weatherState?.weather||'clear',rainAmount:weatherState?.rain||0,night:nightMode})
 }
}
function hideExplorer(){document.body.classList.remove("submerged");photoMode=false;$('photoBtn').hidden=true;$('photoBtn').textContent='◉ عکس';if(view==='explore'&&explorerReady)worldUI?.save(explorer?.status(),{weather:weatherState?.weather,time:weatherState?.timeLabel,hour:weatherState?.hour,night:nightMode});worldUI?.setVisible(false);worldAudio?.setActive(false);population?.setVisible(false);explorer?.disable();explorerReady=false;explorerDrag=null;$('exploreHud').hidden=true;$('exploreZone').hidden=true;$('walkControls').hidden=true;world.visible=true;actor.visible=true;fx.visible=true;}
function hideLandscape(){landWalking=false;landDrag=null;$('walkCamera').hidden=true;$('walkControls').hidden=true;landscape?.stopWalk();if(landscape){landscape.outdoors.visible=false;landscape.cavern.visible=false}world.visible=true;$('landCamera').hidden=true;setTone(0)}
function hideMap(){if(mapGround)mapGround.visible=false;if(landscape)landscape.outdoors.visible=false;if(airfield?.group.children[0])airfield.group.children[0].visible=mapGroundWasVisible;$('mapLabels').hidden=true;}
function hideCoast(){if(coast)coast.group.visible=false;for(const [o,visible] of coastHidden)o.visible=visible;coastHidden=[];$('seaCamera').hidden=true}
function menu(){hideExplorer();hideLandscape();hideMap();hideCoast();if(airfield)airfield.group.visible=false;camera.near=.2;camera.far=420;camera.updateProjectionMatrix();scene.fog.near=170;scene.fog.far=360;$('baseCamera').hidden=true;touring=false;cityStreet=false;$('cityCamera').hidden=true;paused=false;view='menu';dom.menu.hidden=false;dom.hud.hidden=true;dom.touch.hidden=true;closeModal();key.clear();setTone(0)}
function start(level=0,savedScore=0){hideExplorer();hideLandscape();hideMap();hideCoast();if(airfield)airfield.group.visible=false;$('baseCamera').hidden=true;camera.near=.2;camera.far=420;camera.updateProjectionMatrix();scene.fog.near=170;scene.fog.far=360;touring=false;pendingPulse=false;closeModal();view='playing';paused=false;activeMission=level;state=newRun(level,savedScore);setupMap(level);assembleActors(level);dom.menu.hidden=true;dom.hud.hidden=false;dom.touch.hidden=!matchMedia('(pointer:coarse)').matches;key.clear();$('missionNo').textContent=(level+1).toString().padStart(2,'0')+' / 04';$('missionName').textContent=SECTORS[level].name;notice('عملیات شروع شد');updateHud()}
function pause(){if(view!=='playing'||state.status!=='playing')return;paused=true;key.clear();modal('توقف عملیات','عملیات متوقف شده است. آماده ادامه هستی؟',[['ادامه',()=>{paused=false;closeModal()}],['شروع مجدد',()=>start(activeMission,0)],['منوی اصلی',menu]])}
function result(){view='results';key.clear();const success=state.status==='complete';if(success){localStorage.setItem('prism.best',String(Math.max(state.score,Number(localStorage.getItem('prism.best')||0))));const next=state.level+1;modal(next<SECTORS.length?'ماموریت موفق':'عملیات کامل شد','امتیاز: '+fa(state.score)+'\nمأموریت در جهان تخیلی تکمیل شد.',[[next<SECTORS.length?'عملیات بعدی':'بازی دوباره',()=>start(next<SECTORS.length?next:0,next<SECTORS.length?state.score:0)],['منوی اصلی',menu]])}
 else modal('عملیات متوقف شد','انرژی حفاظتی یا زمان به پایان رسید. دوباره تلاش کن.',[['تلاش دوباره',()=>start(activeMission,0)],['منوی اصلی',menu]])}
function distance(x,z,a,b){return Math.hypot(x-a,z-b)}
function walkable(x,z){return Math.abs(x)<106&&Math.abs(z)<106&&!obstacles.some(o=>distance(x,z,o.x,o.z)<o.r+1.1)}
function move(dt){let dx=(key.has('d')||key.has('arrowright')?1:0)-(key.has('a')||key.has('arrowleft')?1:0),dz=(key.has('s')||key.has('arrowdown')?1:0)-(key.has('w')||key.has('arrowup')?1:0);const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;const boost=key.has('shift')&&state.energy>2&&Boolean(dx||dz);const speed=(vehicle==='engineer'?10:13)*(boost?1.65:1);let [x,z]=state.position;const nx=x+dx*speed*dt,nz=z+dz*speed*dt;if(walkable(nx,z))x=nx;if(walkable(x,nz))z=nz;state.position=[x,z];if(dx||dz){const target=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(target-angle),Math.cos(target-angle));angle+=diff*Math.min(dt*8,1)}actor.position.set(x,.05,z);actor.rotation.y=angle;
 if(pendingPulse){pendingPulse=false;if(pulse(state)){ring.position.set(x,.13,z);ring.scale.setScalar(1);ring.material.opacity=.9;ring.visible=true;for(const h of hazards)if(h.wait<=0&&distance(x,z,h.x,h.z)<12){h.wait=5;h.g.visible=false;state.score+=25}notice('پالس انرژی فعال شد')}}if(ring.visible){ring.scale.multiplyScalar(1+dt*5.2);ring.material.opacity-=dt*1.8;if(ring.material.opacity<=0)ring.visible=false}
 let near=0;for(const h of hazards){if(h.wait>0){h.wait-=dt;if(h.wait<=0){h.x=h.homeX;h.z=h.homeZ;h.g.visible=true}continue}
 const d=distance(x,z,h.x,h.z);if(d<25&&d>2.3){const rate=2.1+activeMission*.45;const vx=(x-h.x)/d*rate*dt,vz=(z-h.z)/d*rate*dt;if(walkable(h.x+vx,h.z))h.x+=vx;if(walkable(h.x,h.z+vz))h.z+=vz}if(d<4.6)near++;h.g.position.set(h.x,1.7+Math.sin(gameTime*3+h.homeX)*.24,h.z);h.g.rotation.y+=dt*.6}
 for(const c of cores)if(!c.done){c.m.rotation.y+=dt*1.3;c.m.position.y=2+Math.sin(gameTime*3+c.x)*.3;if(distance(x,z,c.x,c.z)<3.4&&collect(state)){c.done=true;c.m.visible=false;c.pad.visible=false;notice('هسته انرژی بازیابی شد +۱۰۰')}}
 const inZone=distance(x,z,beacon.x,beacon.z)<6;tick(state,dt,{nearHazards:near,boost,inZone});
 exit.g.visible=objectiveReady(state);if(exit.g.visible&&distance(x,z,exit.x,exit.z)<7)extract(state);
 if(state.status!=='playing')result();
}
function updateHud(){if(!state)return;const s=state,m=SECTORS[s.level];$('score').textContent=fa(s.score);$('clock').textContent=String(Math.floor(s.seconds/60)).padStart(2,'0')+':'+String(Math.floor(s.seconds%60)).padStart(2,'0');$('shieldVal').textContent=fa(s.shield)+'٪';$('shieldProg').style.width=s.shield+'%';$('pulseProg').style.width=s.cooldown>0?(1-s.cooldown/2.8)*100+'%':s.energy+'%';$('pulseVal').textContent=s.cooldown>0?'CHARGING':'READY';$('missionProg').style.width=progress(s)*100+'%';let hint='هسته‌ها '+fa(s.cores)+' از '+fa(m.cores)+' را بازیابی کن.';if(m.kind==='hold'&&s.cores>=m.cores&&!objectiveReady(s))hint='در دایره طلایی بمان: '+fa(s.hold)+' از '+fa(m.hold)+' ثانیه';if(objectiveReady(s))hint='به دایره سبزِ خروج برو.';$('objective').textContent=hint;drawMini()}
function drawMini(){const ca=$('mini'),c=ca.getContext('2d'),size=ca.width,sc=size/230,to=(x,z)=>[(x+115)*sc,(z+115)*sc];c.fillStyle='#0d2637';c.fillRect(0,0,size,size);c.fillStyle='#243c49';c.fillRect(size/2-7,0,14,size);c.fillRect(0,size/2-7,size,14);for(const o of obstacles){const [x,y]=to(o.x,o.z);c.fillStyle='#526674';c.fillRect(x-o.r*sc,y-o.r*sc,o.r*sc*2,o.r*sc*2)}function dot(x,z,r,color){const [a,b]=to(x,z);c.fillStyle=color;c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill()}for(const o of cores)if(!o.done)dot(o.x,o.z,3,'#50dfd1');for(const h of hazards)if(h.wait<=0)dot(h.x,h.z,2.4,'#ffc37a');if(beacon.g.visible)dot(beacon.x,beacon.z,4,'#ffc37a');if(exit.g.visible)dot(exit.x,exit.z,5,'#50ff9c');dot(...state.position,4,'#fff')}
function loop(now){requestAnimationFrame(loop);const exploreDt=Math.min(Math.max((now-last)/1000,0),.09),dt=Math.min(exploreDt,.05);last=now;gameTime+=dt;frame++;if(view==='playing'&&state&&!paused){move(dt);if(frame%4===0)updateHud();const [x,z]=state.position;const target=v3(x,20,z+29);camera.position.lerp(target,Math.min(dt*4.5,1));camera.lookAt(x,0,z-5)}
 else if(view==='explore'){const boat=coast.scenicRide.boat();if(landscape.animateLift(boat,exploreDt))explorerDirty=true;const before=explorer.status().position;if(before[2]>500||before[0]>90||boat)explorerDirty=true;landscape.east.update(exploreDt,before[0],before[2],weatherState);if(explorerReady&&!photoMode&&!$('prismExploreSettings')?.open&&explorer?.step(key,exploreDt))explorerDirty=true;const current=explorer.status(),after=current.position;
  const wet=current.sinking;
  document.body.classList.toggle('submerged',wet>.22);
  if(wet)document.body.style.setProperty('--immersion',Math.min(1,(wet-.22)*1.25));lastExploreMoving=!!before&&!!after&&(Math.abs(after[0]-before[0])+Math.abs(after[2]-before[2])>.0001)}
 else if(view==='land-tour'){if(landWalking){if(landscape?.walkStep(camera,key,dt))landDirty=true}else landscape?.aim(camera,landView)}
 else if(view==='map-tour'){}
 else if(view==='sea-tour'){coast?.aim(camera,coastView)}
 else if(view==='base-tour'){airfield?.aim(camera,airfieldView)}
 else if(view==='city-tour'){if(cityStreet){const a=gameTime*.035;camera.position.set(Math.sin(a)*6,7,32);camera.lookAt(0,10,-36)}else{camera.position.set(169,152,145);camera.lookAt(-8,14,-192)}}
 else if(view==='menu'){const a=gameTime*.05;if(touring){camera.position.set(105+Math.sin(a)*6,92,-115+Math.cos(a)*12);camera.lookAt(178,0,-2)}else{camera.position.set(53+Math.sin(a)*8,38,-20+Math.cos(a)*10);camera.lookAt(5,0,-13)}}
 worldLife(dt,now);
 if(landscape?.outdoors.visible)landscape.updateNature(camera.position,gameTime,view==='map-tour');
 if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)dom.notice.hidden=true}if(frame%90===0&&(touring||view==='playing'))loadScenery(camera.position,touring);const shownCamera=view==='map-tour'?mapCamera:camera;sky.position.copy(shownCamera.position);const maxFPS=graphics.fps;if(now-lastRender>=1000/maxFPS&&$('gallery').hidden&&(view!=='base-tour'||baseDirty)&&(view!=='sea-tour'||coastDirty)&&(view!=='map-tour'||mapDirty)&&(view!=='land-tour'||landDirty)&&(view!=='explore'||explorerDirty)){sky.material.uniforms.time.value=gameTime;coast?.setTime?.(gameTime,weatherState,shownCamera);lastRender=now;renderer.render(scene,shownCamera);baseDirty=false;coastDirty=false;mapDirty=false;landDirty=false;explorerDirty=false}}
function keyName(e){return e.code==='Space'?'space':e.key.toLowerCase()}
addEventListener('keydown',e=>{if(['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;const k=keyName(e);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','space','shift','escape'].includes(k))e.preventDefault();if(k==='escape'){if($('prismExploreSettings')?.open){worldUI?.showSettings(false);key.clear();return}if(view==='city-tour'||view==='base-tour'||view==='sea-tour'||view==='map-tour'||view==='land-tour'||view==='explore'){menu();return}if(paused){paused=false;closeModal()}else pause();return}if(k==='space'&&view==='playing'&&!e.repeat)pendingPulse=true;key.add(k)})
addEventListener('keyup',e=>key.delete(keyName(e)));addEventListener('blur',()=>key.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='playing'&&!paused)pause();if(view==='explore'){worldAudio?.setActive(!document.hidden);if(document.hidden&&explorerReady)worldUI?.save(explorer.status(),{weather:weatherState?.weather,time:weatherState?.timeLabel,hour:weatherState?.hour,night:nightMode})}})
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key.add(k);if(k==='space'&&view==='playing')pendingPulse=true};const clear=()=>key.delete(k);b.onpointerup=clear;b.onpointercancel=clear;b.onlostpointercapture=clear});
$('pauseBtn').onclick=()=>view==='playing'?pause():menu();$('cityBtn').onclick=()=>{ensureWorldFeatures();
 if(!landscape){landscape=createLandscape(T,models,modelObject);scene.add(landscape.outdoors,landscape.cavern)}
 landscape.outdoors.visible=true;landscape.cavern.visible=false;
 if(!coast){coast=createCoast(T,models);scene.add(coast.group)}
 coastHidden=world.children.filter(o=>o.position.x>=113||o.userData.id).map(o=>[o,o.visible]);
 for(const [o] of coastHidden)o.visible=false;
 coast.group.visible=true;coast.load().catch(()=>notice('بارگذاری بندر کامل نشد'));
 camera.far=1050;camera.updateProjectionMatrix();view='city-tour';cityStreet=false;dom.menu.hidden=true;dom.hud.hidden=true;dom.touch.hidden=true;$('cityCamera').hidden=false;$('cityCamera').textContent='نمای خیابان';notice('نمای شهر · برای بازگشت دکمه توقف را بزن')};$('cityCamera').onclick=()=>{cityStreet=!cityStreet;$('cityCamera').textContent=cityStreet?'نمای هوایی':'نمای خیابان'};$('fullBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
$('baseBtn').onclick=async()=>{ensureWorldFeatures();
 if(!airfield){airfield=createAirfield(T,models);scene.add(airfield.group)}
 airfieldView=0;baseDirty=true;view='base-tour';touring=false;airfield.group.visible=true;dom.menu.hidden=true;dom.hud.hidden=true;dom.touch.hidden=true;
 camera.near=9;camera.far=1300;camera.updateProjectionMatrix();scene.fog.near=560;scene.fog.far=1250;$('baseCamera').hidden=false;$('baseCamera').textContent=airfield.views[0].label;
 notice('پایگاه خیالی Northwind · در حال خواندن مدل‌های کتابخانه');
 try{const a=await airfield.load();baseDirty=true;if(view==='base-tour')notice('پایگاه Northwind · '+fa(a.loaded)+' مدل نمایشی آماده')}catch(e){if(view==='base-tour')notice('بارگذاری بعضی مدل‌ها ناموفق بود')}
};
$('baseCamera').onclick=()=>{airfieldView=(airfieldView+1)%airfield.views.length;baseDirty=true;$('baseCamera').textContent=airfield.views[airfieldView].label};
function mapLabels(){
 const labels=$('mapLabels');if(!mapCamera||labels.hidden)return;mapCamera.updateMatrixWorld(true);
 for(const tag of labels.querySelectorAll('[data-pos]')){const [x,z]=tag.dataset.pos.split(',').map(Number);const v=new T.Vector3(x,12,z).project(mapCamera);tag.style.left=((v.x+1)*50)+'%';tag.style.top=((1-v.y)*50)+'%'}
}
$('mapBtn').onclick=async()=>{ensureWorldFeatures();
 if(!airfield){airfield=createAirfield(T,models);scene.add(airfield.group)}
 if(!coast){coast=createCoast(T,models);scene.add(coast.group)}
 if(!landscape){landscape=createLandscape(T,models,modelObject);scene.add(landscape.outdoors,landscape.cavern)}landscape.outdoors.visible=true;landscape.cavern.visible=false;setupMap(0);view='map-tour';touring=false;airfield.group.visible=coast.group.visible=true;dom.menu.hidden=true;dom.hud.hidden=true;dom.touch.hidden=true;
 coastHidden=world.children.filter(o=>o.position.x>=113||o.userData.id).map(o=>[o,o.visible]);for(const [o] of coastHidden)o.visible=false;
 mapGroundWasVisible=airfield.group.children[0].visible;airfield.group.children[0].visible=false;
 if(!mapGround){mapGround=quad(1300,1550,soil);mapGround.position.set(-476,-.39,-125);scene.add(mapGround)}
 landscape.east.update(0,1400,590,weatherState,true);mapGround.visible=true;
 if(!mapCamera){mapCamera=new T.OrthographicCamera(-1200,1200,720,-720,2,3500);mapCamera.up.set(0,0,-1);mapCamera.position.set(470,1350,300);mapCamera.lookAt(470,0,300)}
 scene.fog.near=1750;scene.fog.far=3200;
 $('mapLabels').hidden=false;resize();mapDirty=true;mapLabels();notice('نمای کلی جهان بازی · بارگذاری مدل‌ها');
 try{await Promise.all([airfield.load(),coast.load(),landscape.load()]);mapDirty=true;if(view==='map-tour')notice('نمای کلی شهر، پایگاه و دو بندر')}catch(e){if(view==='map-tour')notice('برخی مدل‌ها بارگذاری نشدند')}
};
function updateLandView(){
 landWalking=false;landDrag=null;key.clear();landscape.stopWalk();$('walkControls').hidden=true;$('walkCamera').hidden=landView!==3&&landView!==4;$('walkCamera').textContent='ورود و حرکت';
 const inside=!!landscape.views[landView].inside;landscape.cavern.visible=inside;landscape.outdoors.visible=!inside;world.visible=!inside;airfield.group.visible=coast.group.visible=!inside;
 setTone(0);if(inside){scene.fog.color.set(0x41494a);scene.fog.near=110;scene.fog.far=360;sun.intensity=.65;camera.near=.6;camera.far=450}else{scene.fog.near=550;scene.fog.far=1900;camera.near=landView===3?.25:2;camera.far=2200}
 camera.updateProjectionMatrix();landscape.aim(camera,landView);landDirty=true;$('landCamera').textContent=landscape.views[landView].label;
}
$('landBtn').onclick=async()=>{ensureWorldFeatures();
 if(!airfield){airfield=createAirfield(T,models);scene.add(airfield.group)}
 if(!coast){coast=createCoast(T,models);scene.add(coast.group)}
 if(!landscape){landscape=createLandscape(T,models,modelObject);scene.add(landscape.outdoors,landscape.cavern)}
 setupMap(0);view='land-tour';landView=0;touring=false;dom.menu.hidden=true;dom.hud.hidden=true;dom.touch.hidden=true;
 coastHidden=world.children.filter(o=>o.position.x>=113||o.userData.id).map(o=>[o,o.visible]);for(const [o] of coastHidden)o.visible=false;
 mapGroundWasVisible=airfield.group.children[0].visible;airfield.group.children[0].visible=false;
 $('landCamera').hidden=false;updateLandView();notice('پل، کوهستان و شهر زیرزمینی داستانی');
 try{await Promise.all([airfield.load(),coast.load(),landscape.load()]);landDirty=true}catch(e){if(view==='land-tour')notice('برخی مدل‌های کتابخانه بارگذاری نشدند')}
};
$('landCamera').onclick=()=>{landView=(landView+1)%landscape.views.length;updateLandView()};
$('walkCamera').onclick=()=>{
 if(view!=='land-tour')return;
 if(landWalking){updateLandView();return}
 if(!landscape.beginWalk(camera,landView))return;
 landWalking=true;landDirty=true;key.clear();$('walkCamera').textContent='خروج از حالت حرکت';$('walkControls').hidden=false;notice('WASD / فلش‌ها حرکت · برای گردش دوربین بکش');
};
renderer.domElement.addEventListener('pointerdown',e=>{if(landWalking&&view==='land-tour'){landDrag=[e.clientX,e.clientY];renderer.domElement.setPointerCapture(e.pointerId)}});
renderer.domElement.addEventListener('pointermove',e=>{if(landWalking&&landDrag){landscape.turn(camera,e.clientX-landDrag[0],e.clientY-landDrag[1]);landDrag=[e.clientX,e.clientY];landDirty=true}});
renderer.domElement.addEventListener('pointerup',()=>{landDrag=null;explorerDrag=null});
renderer.domElement.addEventListener('pointercancel',()=>{landDrag=null;explorerDrag=null});

function explorerZone(zone,label){
 const inside=zone==='gallery';camera.near=.08;world.visible=!inside;airfield.group.visible=coast.group.visible=landscape.outdoors.visible=!inside;landscape.cavern.visible=inside;setTone(0);worldUI?.recordVisited(zone);
 if(inside){scene.fog.color.set(0x41494a);scene.fog.near=110;scene.fog.far=360;sun.intensity=.65;ambient.intensity=1.4;camera.far=500}else{scene.fog.near=550;scene.fog.far=2000;camera.far=2200}
 camera.updateProjectionMatrix();$('exploreLocation').textContent=label;$('exploreZone').value=zone;if(explorer?.status().enabled)worldUI?.update(explorer.status(),weatherState||{});explorerDirty=true;
}
function collectWalkBlockers(){
 const list=[];
 const include=(o,explicit=false)=>{
  if(!o.visible)return;
  if(Number.isFinite(o.userData.walkRadius)&&o.userData.walkRadius>0){const pos=o.getWorldPosition(v3());list.push({x:pos.x,z:pos.z,r:o.userData.walkRadius});return}
  const b=new T.Box3().setFromObject(o),size=b.getSize(v3());
  if(b.isEmpty()||size.y<.25||(!explicit&&(size.y<1.5||size.x>95||size.z>95)))return;
  list.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z})
 };
 world.updateMatrixWorld(true);
 const collectTagged=o=>{if(o.userData.walkBlock===true){include(o,true);return}for(const child of o.children)if(child.visible)collectTagged(child)};
 for(const o of world.children)if(o.visible)collectTagged(o);
 if(population){population.group.updateMatrixWorld(true);for(const o of population.group.children)if(o.userData.walkBlock===true)include(o,true)}
 // The coast owns its terrain and precise pier/deck footprints. Bounding whole
 // coastal groups would incorrectly block walkways and gangways.
 airfield.group.updateMatrixWorld(true);
 for(const o of airfield.group.children){if(o.isGroup&&o.visible&&!o.userData.walkThrough)include(o)}
 list.push(...(airfield.walkColliders||[]));
 return list;
}
async function explore(savedOverride=null){
 ensureWorldFeatures();worldAudio.unlock();worldAudio.setActive(true);const saved=(savedOverride?.version===1?savedOverride:worldUI.getSaved());if(saved){if(Number.isFinite(saved.hour)){weather.setTime(saved.hour);weather.setDayMode(worldUI.getSettings().time||'auto')}if(worldUI.getSettings().weather==='auto'&&['clear','cloudy','rain','fog'].includes(saved.weatherAtSave)){weather.setMode(saved.weatherAtSave);weather.setMode('auto')}}

 if(!airfield){airfield=createAirfield(T,models);scene.add(airfield.group)}
 if(!coast){coast=createCoast(T,models);scene.add(coast.group)}
 if(!landscape){landscape=createLandscape(T,models,modelObject);scene.add(landscape.outdoors,landscape.cavern)}
 setupMap(0);clearGroup(actor);clearGroup(fx);actor.visible=fx.visible=false;
 view='explore';touring=false;explorerReady=false;dom.menu.hidden=true;dom.hud.hidden=true;dom.touch.hidden=true;
 coastHidden=world.children.filter(o=>o.position.x>=113||o.userData.id).map(o=>[o,o.visible]);for(const [o] of coastHidden)o.visible=false;
 mapGroundWasVisible=airfield.group.children[0].visible;airfield.group.children[0].visible=false;
 if(!explorer){explorer=createExplorer(T,camera,explorerZone);explorer.bindControls?.(renderer.domElement,{isActive:()=>view==='explore'&&explorerReady&&!photoMode&&!$('prismExploreSettings')?.open,onChange:()=>{explorerDirty=true}});for(const [id,place] of Object.entries(explorer.places))$('exploreZone').append(new Option(place.label,id))}
 explorer.setTerrain((x,z)=>landscape?.surfaceHeight?.(x,z)??0);
 explorer.setLandscape?.({walkable:landscape.walkable,walkColliders:landscape.walkColliders,galleryColliders:landscape.galleryColliders,isTunnel:landscape.isTunnel,galleryEntrance:landscape.galleryPortal??landscape.galleryEntrance});
 coast.scenicRide.lift=landscape.lift; explorer.setCoast?.(coast.walkSurface,coast.walkBlocked,coast.scenicRide);camera.near=.08;camera.far=2200;camera.updateProjectionMatrix();
 $('exploreHud').hidden=false;$('exploreZone').hidden=false;$('photoBtn').hidden=false;$('walkControls').hidden=false;explorer.enable('city');worldUI.setVisible(true);worldUI.recordVisited('city');key.clear();explorerDirty=true;notice(matchMedia('(pointer:coarse)').matches?'ورود به جهان سه‌بعدی · دکمه‌های لمسی برای حرکت، کشیدن برای نگاه':'ورود به جهان سه‌بعدی · WASD حرکت · کلیک برای نگاه با موس · E تعامل');
 try{await Promise.all([airfield.load(),coast.load(),landscape.load()]);if(view==='explore'){explorer.setBlockers(collectWalkBlockers());explorer.setLandscape?.({walkable:landscape.walkable,walkColliders:landscape.walkColliders,galleryColliders:landscape.galleryColliders,isTunnel:landscape.isTunnel,galleryEntrance:landscape.galleryPortal??landscape.galleryEntrance});landscape.fleet??=createFleet(T,landscape.outdoors,airfield.scenes,coast.scenicRide,(x,z)=>population?.blocked(x,z)||landscape.east.blocked(x,z),airfield.displays,landscape.east.festival.rides);
 explorer.setCoast?.(coast.walkSurface,coast.walkBlocked,landscape.fleet);if(saved)explorer.restore(saved);explorerReady=true;explorerDirty=true;explorerZone(explorer.status().zone,explorer.places[explorer.status().zone].label)}}catch(e){if(view==='explore'){explorerReady=true;explorerDirty=true;notice('برخی مدل‌ها بارگذاری نشدند')}}
}
$('exploreZone').onchange=()=>{if(view==='explore'){explorer.goto($('exploreZone').value);$('exploreZone').blur();key.clear()}};
$('photoBtn').onclick=()=>{if(view!=='explore')return;photoMode=!photoMode;if(photoMode){document.dispatchEvent(new CustomEvent('prism:look-release'));if(document.pointerLockElement)document.exitPointerLock();}key.clear();worldAudio?.setActive(!photoMode);$('photoBtn').textContent=photoMode?'▶ ادامه':'◉ عکس';explorerDirty=true};
$('startBtn').onclick=()=>explore();$('missionBtn').onclick=()=>start(0);
$('galleryBtn').onclick=()=>openGallery().catch(()=>notice('گالری در دسترس نیست'));$('galleryClose').onclick=()=>closeGallery();$('tourBtn').onclick=async()=>{ensureWorldFeatures();
 if(!coast){coast=createCoast(T,models);scene.add(coast.group)}
 view='sea-tour';coastView=0;coastDirty=true;touring=false;coast.group.visible=true;dom.menu.hidden=true;dom.hud.hidden=true;dom.touch.hidden=true;
 coastHidden=world.children.filter(o=>o.position.x>=113||o.userData.id).map(o=>[o,o.visible]);for(const [o] of coastHidden)o.visible=false;
 camera.near=7;camera.far=2400;camera.updateProjectionMatrix();scene.fog.near=740;scene.fog.far=2000;
 $('seaCamera').hidden=false;$('seaCamera').textContent=coast.views[0].label;
 notice('Northwind Bay · در حال خواندن مدل‌های دریایی');
 try{const a=await coast.load();coastDirty=true;if(view==='sea-tour')notice('دریای Northwind · '+fa(a.ships)+' کشتی و '+fa(a.fishingBoats)+' لنج')}catch(e){if(view==='sea-tour')notice('بارگذاری بعضی مدل‌ها ناموفق بود')}
};
$('seaCamera').onclick=()=>{coastView=(coastView+1)%coast.views.length;coastDirty=true;$('seaCamera').textContent=coast.views[coastView].label};
$('creditsBtn').onclick=()=>modal('مدل‌ها و سازندگان','مدل‌های AtlasForge 3D — CC BY 4.0\n'+manifest.map(m=>'#'+m.numericId+' · '+m.name+' — '+m.license).join('\n')+'\nجزئیات مجوز در assets.json. بازی و محیط تخیلی؛ مدل‌ها فقط هنر بصری هستند.',[['بازگشت',closeModal]]);
async function loadAssets(){const response=await fetch('assets.json');manifest=await response.json();const loader=new T.GLTFLoader();await Promise.all(manifest.map(m=>new Promise(resolve=>{loader.load(m.local,g=>{models.set(m.role,g.scene);ready++;$('assetCount').innerHTML='<i></i> '+fa(ready)+' / '+fa(manifest.length)+' مدل';resolve()},undefined,()=>{failed++;resolve()})})));$('assetCount').innerHTML='<i></i> '+fa(ready)+' مدل آماده'+(failed?' · '+fa(failed)+' جایگزین':'');if(view==='menu')setupMap(0)}
setupMap(0);camera.position.set(53,40,0);resize();requestAnimationFrame(loop);$('startBtn').disabled=true;$('missionBtn').disabled=true;$('baseBtn').disabled=true;$('tourBtn').disabled=true;$('mapBtn').disabled=true;$('landBtn').disabled=true;loadAssets().catch(()=>{$('assetCount').textContent='حالت سبک: مدل‌های جایگزین'}).finally(()=>{$('startBtn').disabled=false;$('missionBtn').disabled=false;$('baseBtn').disabled=false;$('tourBtn').disabled=false;$('mapBtn').disabled=false;$('landBtn').disabled=false});
function saveBeforeUpdate(){if(view==='explore'&&explorerReady)worldUI?.save(explorer.status(),{weather:weatherState?.weather,time:weatherState?.timeLabel,hour:weatherState?.hour,night:nightMode})}
addEventListener('pagehide',saveBeforeUpdate);addEventListener('prism-before-update',saveBeforeUpdate);
// Public QA state is intentionally game-only and does not expose any operational data.
globalThis.prismStatus=()=>({view,ready,failed,airfield:airfield?.status(),airfieldView,coast:coast?.status(),coastView,landscape:landscape?.status(),landView,landWalking,nightMode,photoMode,explorer:explorer?.status(),explorerReady,population:population?.status(),weather:weather?.status(),audio:worldAudio?.status(),saved:worldUI?.getSaved(),settings:worldUI?.getSettings(),walkPosition:landWalking?camera.position.toArray():null,decorReady:world.children.filter(o=>o.userData.loaded).length,level:state?.level,score:state?.score,status:state?.status,cores:state?.cores});
