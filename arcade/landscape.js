import {createUptown} from './uptown.js';
import {foothills} from './foothills.js';
import {buildCrossing,station} from './causeway.js';
import {woodland} from './woodland.js';
import {createEast} from "./east.js";
import {createLift} from './bay.js';
// Fictional landscape art for Operation Prism. Civil bridges, forests and a
// scenic road tunnel; underground fantasy city is an astronomy art exhibit.
// All dimensions are arbitrary game units, not engineering plans.
export function createLandscape(T,models,modelObject){
 const outdoors=new T.Group(),cavern=new T.Group();outdoors.visible=cavern.visible=false;
 const mats=new Map(),rng=(()=>{let s=2181;return()=>((s=(1664525*s+1013904223)>>>0)/4294967296)})();
 const mat=(c,r=.83,m=.03)=>{let k=[c,r,m].join('/');if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}));return mats.get(k)};
 const glow=(c)=>new T.MeshBasicMaterial({color:c});
 function box(p,x,y,z,w,h,d,c){const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;p.add(m);return m}
 function slab(p,x,z,w,d,c,y=.06){const m=new T.Mesh(new T.PlaneGeometry(w,d),typeof c==='number'?mat(c):c);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;p.add(m);return m}
 function beam(p,a,b,width,color,radial=7){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);const o=new T.Mesh(new T.CylinderGeometry(width,width,v.length(),radial),typeof color==='number'?mat(color):color);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.position.copy(A).lerp(B,.5);p.add(o);return o}
 function curve(p,points,r,c,segments=72){const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),segments,r,7,false),typeof c==='number'?mat(c):c);p.add(o);return o}
 function panel(p,text,x,y,z,w,rot=0){const cv=document.createElement('canvas');cv.width=768;cv.height=192;const c=cv.getContext('2d');c.fillStyle='#233d4b';c.fillRect(0,0,768,192);c.strokeStyle='#9ec9cb';c.lineWidth=7;c.strokeRect(9,9,750,174);c.fillStyle='#e4f7f7';c.font='bold 58px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,384,96);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rot;p.add(m)}
 // Fine, non-repeating-looking stone speckle on the road and grass.
 const asphaltCanvas=document.createElement('canvas');asphaltCanvas.width=asphaltCanvas.height=256;
 const ac=asphaltCanvas.getContext('2d');ac.fillStyle='#46515a';ac.fillRect(0,0,256,256);
 for(let i=0;i<12000;i++){const n=35+rng()*90;ac.fillStyle='rgba('+n+','+(n+3)+','+(n+7)+','+(.1+rng()*.18)+')';ac.fillRect(rng()*256,rng()*256,.6+rng()*1.7,.6+rng()*1.7)}
 const asphaltMap=new T.CanvasTexture(asphaltCanvas);asphaltMap.colorSpace=T.SRGBColorSpace;asphaltMap.wrapS=asphaltMap.wrapT=T.RepeatWrapping;asphaltMap.repeat.set(8,2);
 const road=new T.MeshStandardMaterial({color:0xffffff,map:asphaltMap,roughness:.96}),steel=mat(0x657e87,.53,.5),iron=mat(0x45565e,.66,.32);
 const streetLampMaterial=new T.MeshStandardMaterial({color:0x9fa9ad,roughness:.38,metalness:.2,emissive:0xffdb9d,emissiveIntensity:0});
 const nightLights=new T.Group();nightLights.visible=false;outdoors.add(nightLights);
 const lightCanvas=document.createElement('canvas');lightCanvas.width=lightCanvas.height=96;const lc=lightCanvas.getContext('2d'),gradient=lc.createRadialGradient(48,48,2,48,48,47);gradient.addColorStop(0,'rgba(255,219,140,.32)');gradient.addColorStop(.4,'rgba(255,209,108,.18)');gradient.addColorStop(1,'rgba(255,209,108,0)');lc.fillStyle=gradient;lc.fillRect(0,0,96,96);
 const poolMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(lightCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1});
 const temporary=new T.Object3D(),batches=new Map();
 function batchBox(p,x,y,z,w,h,d,m,rx=0,ry=0,rz=0){
  let key=[p.uuid,m.uuid].join(':');if(!batches.has(key))batches.set(key,{p,m,coords:[]});
  temporary.position.set(x,y,z);temporary.rotation.set(rx,ry,rz);temporary.scale.set(w,h,d);temporary.updateMatrix();batches.get(key).coords.push(temporary.matrix.clone())
 }
 function flushBatches(){for(const {p,m,coords} of batches.values()){const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),m,coords.length);coords.forEach((x,i)=>mesh.setMatrixAt(i,x));mesh.receiveShadow=true;mesh.computeBoundingSphere();p.add(mesh)}batches.clear()}
 function roadLamp(p,x,y,z,side=1){
   const metal=mat(0x68777d,.6,.3);
   batchBox(p,x,y+3.3,z,.22,6.6,.22,metal);batchBox(p,x,y+.25,z,.68,.5,.68,metal);
   batchBox(p,x,y+6.6,z+side*.75,.18,.2,1.7,metal);batchBox(p,x,y+6.51,z+side*1.5,.64,.26,.78,metal);
   batchBox(p,x,y+6.38,z+side*1.5,.46,.12,.64,streetLampMaterial);
   const pool=new T.Mesh(new T.PlaneGeometry(14,13),poolMaterial);pool.rotation.x=-Math.PI/2;pool.position.set(x,y+.145,z+side*3.0);if(p.name==="Lift deck")p.add(pool);else nightLights.add(pool)
 }
 function setNight(value){nightLights.visible=poolMaterial.visible=!!value;streetLampMaterial.emissiveIntensity=value?2.6:0;streetLampMaterial.color.set(value?0xffe4b1:0xa7aaab)}
 // Suspended bridge artistic landmark: two distinctive teal towers, sweeping
 // catenary-like decorative cables, divided deck and pedestrian light strips.
 const bridge=new T.Group();bridge.name='Prism suspension bridge';outdoors.add(bridge);
 const zBridge=380,left=174,right=1012,deckY=20,tw=20;
 const lift=createLift(),gates=[],signal=glow(0x60ffab);
 // Local hinge frames keep the entire approach and tower assemblies fixed.
 function leafAt(x){
  const hinge=new T.Group(),deck=new T.Group();
  hinge.position.set(x,20,380);deck.position.set(-x,-20,-380);
  deck.name='Lift deck';hinge.add(deck);bridge.add(hinge);return deck
 }
 const west=leafAt(473),eastLeaf=leafAt(713);
 poolMaterial.visible=false;
 for(const x of [465,721]){
  for(const q of [-1,1]){
   for(let j=0;j<7;j++){
    const z=380+13*q,y=8+17*j;
    beam(bridge,[x-3,y,z],[x+3,y+16,z],.35,0xb6c5c3);
    beam(bridge,[x+3,y,z],[x-3,y+16,z],.35,0xb6c5c3)
   }
   for(let i=0;i<5;i++)batchBox(bridge,x+(x<593?-6:6),20.055,380+q*(.8+i*1.35),3,.035,.64,mat(0xfff2cd))
  }
 }
 for(const side of [-1,1])for(let x=479;x<712;x+=12){
  const z=380+side*9.95,span=x<593?west:eastLeaf;
  batchBox(span,x,18.12,z,10.5,.28,.24,mat(0xf6ae4b));
  batchBox(span,x,21.6,z,1.8,.13,.33,streetLampMaterial)
 }
 for(const [left,right,part] of [[174,473,bridge],[473,593,west],[593,713,eastLeaf],[713,1012,bridge]]){
 box(part,(left+right)/2,deckY-1.3,zBridge,right-left,2.6,tw,road);
 // Decorative paneling, textured sidewalks and contrasting pedestrian edge bands.
 for(const q of [-1,1]){
  box(part,(left+right)/2,deckY+.07,zBridge+q*8.65,right-left,.14,2.5,0xaeb5b2);
  for(const offset of [7.25,9.88])box(part,(left+right)/2,deckY+.13,zBridge+q*offset,right-left,.035,.13,0xf4e4bc);
  box(part,(left+right)/2,deckY-1.3,zBridge+q*9.99,right-left,.18,.14,0x93abb0);
  box(part,(left+right)/2,deckY+.64,zBridge+q*9.88,right-left,.09,.11,steel)
 }
 for(let x=left+6;x<right-6;x+=15){batchBox(part,x,deckY+.75,zBridge-9.88,.14,1.45,.14,iron);batchBox(part,x,deckY+.75,zBridge+9.88,.14,1.45,.14,iron)}
 for(let x=left+25;x<right-12;x+=32){roadLamp(part,x,deckY,zBridge-8.9,1);roadLamp(part,x+8,deckY,zBridge+8.9,-1)}
 // Alternating lane arrows and fine deck division purely as scene markings.
 for(let x=left+20;x<right-10;x+=35)for(const q of [-1,1]){
  batchBox(part,x,deckY+.018,zBridge+q*3.35,8,.035,.15,mat(0xcad1cc));
 }
 for(let x=left+29;x<right-20;x+=42)for(const q of [-1,1])batchBox(part,x,deckY-2.05,zBridge+q*8.8,.45,.55,1.9,steel);
 for(const lane of [-10,10]){box(part,(left+right)/2,deckY+.15,zBridge+lane,right-left,.35,.56,0xacb9b3);box(part,(left+right)/2,deckY+1.5,zBridge+lane,right-left,.16,.22,steel)}
 for(let i=left+10;i<right-5;i+=19){box(part,i,deckY+.06,zBridge,10,.05,.28,0xe3d8b2);for(const q of [-1,1]){box(part,i,deckY+.75,zBridge+q*9.9,.22,1.5,.22,iron);box(part,i,deckY+1.51,zBridge+q*9.9,1.0,.12,.35,streetLampMaterial)}}
 }
 for(const x of [465,721]){
  const gate=new T.Group();gate.position.set(x,21,370);bridge.add(gate);gates.push(gate);
  for(let j=0;j<20;j++)box(gate,0,0,j+.5,.35,.48,1,j%2?0xe43c28:0xffeed7);
  for(const z of [367,393]){
   box(bridge,x,68,z,6,140,5,steel);
   box(bridge,x,131,z,6.2,4,5.2,0xffae43);
   box(bridge,x,26,z,6.3,3,5.3,signal)
  }
  box(bridge,x,138,380,7,5,32,steel);
  for(const q of [-1,1])beam(bridge,[x,132,380+q*13],[x<593?375:811,73,380+q*12],.8,0xadc7ce)
 }
 function animateLift(boat,dt){
  const {angle,gate}=lift.tick(boat,dt);
  const moving=west.parent.rotation.z!==angle||gates[0].rotation.x!==(gate-1)*Math.PI/2;
  west.parent.rotation.z=angle;eastLeaf.parent.rotation.z=-angle;
  for(const g of gates)g.rotation.x=(gate-1)*Math.PI/2;
  signal.color.set(gate?0xff3626:0x60ffab);return moving;
 }
 animateLift(null,0);
 const towers=[375,811];
 for(const x of towers){for(const q of [-1,1]){box(bridge,x,35,zBridge+q*12,8,73,7,steel);box(bridge,x,5,zBridge+q*12,11,10,11,0x829b9b);box(bridge,x,72,zBridge+q*12,9,3,8,0xb4c5c0);box(bridge,x,74,zBridge+q*12,2,.4,2,streetLampMaterial)}
  for(const y of [36,59,70]){box(bridge,x,y,zBridge,7,3,26,steel);box(bridge,x+.1,y+.95,zBridge,7.2,.32,26.3,0xa7b4b4)}
  for(const q of [-1,1]) {box(bridge,x+4.02,34,zBridge+q*12,.05,66,1.55,0x9aa9a8);box(bridge,x-4.02,34,zBridge+q*12,.05,66,1.55,0x9aa9a8);box(bridge,x,74.1,zBridge+q*12,2.6,.26,2.3,streetLampMaterial)}
  for(const q of [-1,1])beam(bridge,[x,36,zBridge+q*11],[x,58,zBridge-q*11],.65,0x7fa2aa);
 }
 for(const q of [-1,1]){const z=zBridge+q*11;const pts=[];for(let i=0;i<=100;i++){const x=left+(right-left)*i/100;let y;if(x<towers[0]){let t=(x-left)/(towers[0]-left);y=23+50*t*t}else if(x>towers[1]){let t=(right-x)/(right-towers[1]);y=23+50*t*t}else {const t=(x-towers[0])/(towers[1]-towers[0]);y=31+42*(2*t-1)**2}pts.push([x,y,z])}
  for(const side of [-1,1])curve(bridge,pts.filter(p=>(p[0]-593)*side>=125),.56,0x9dbac0,65);
  for(let x=left+18;x<right-10;x+=18){if(Math.abs(x-593)<128)continue;let y;if(x<towers[0])y=23+50*((x-left)/(towers[0]-left))**2;else if(x>towers[1])y=23+50*((right-x)/(right-towers[1]))**2;else y=31+42*(2*(x-towers[0])/(towers[1]-towers[0])-1)**2;beam(bridge,[x,deckY,zBridge+q*9.7],[x,y,z],.11,0x8ba9ae,5)}
 }
 const rampStart=73,rampEnd=1100;
 const ease=t=>t*t*(3-2*t);
 function bridgeHeight(x){if(x>=left&&x<=right)return deckY;if(x>=rampStart&&x<left)return .08+(deckY-.08)*ease((x-rampStart)/(left-rampStart));if(x>right&&x<=rampEnd)return .08+(deckY-.08)*ease((rampEnd-x)/(rampEnd-right));return null}
 function ramp(x0,x1){
  // A continuous curved deck, with a matching concrete retaining underside and verge.
  const n=36;
  function strip(z0,z1,offset,material){
   const v=[],uv=[],ind=[];
   for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=bridgeHeight(x)+offset;v.push(x,y,zBridge+z0,x,y,zBridge+z1);uv.push(i/4,0,i/4,1);if(i<n){const k=i*2;ind.push(k,k+1,k+2,k+1,k+3,k+2)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();const o=new T.Mesh(g,material);o.material.side=T.DoubleSide;o.receiveShadow=true;bridge.add(o)
  }
  strip(-10,10,0,road);
  strip(-10,-7.4,.10,mat(0xaeb5b2));strip(7.4,10,.10,mat(0xaeb5b2));
  for(const q of [-1,1]){
   strip(q*7.4-.07,q*7.4+.07,.13,mat(0xeee4c8));
   const v=[],ind=[];
   for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=bridgeHeight(x);v.push(x,Math.min(-.12,y-1.7),zBridge+q*10,x,y,zBridge+q*10);if(i<n){const k=i*2;ind.push(k,k+1,k+2,k+1,k+3,k+2)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ind);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x828f8e,roughness:.93,side:T.DoubleSide}));bridge.add(m);
   for(let x=x0+8;x<x1;x+=19){const y=bridgeHeight(x);batchBox(bridge,x,y+.65,zBridge+q*9.93,.19,1.2,.19,iron)}
  }
  for(let x=x0+8;x<x1-2;x+=12){const y=bridgeHeight(x);batchBox(bridge,x,y+.025,zBridge,6,.025,.19,mat(0xdfe2cc));}
 }
 ramp(rampStart,left);ramp(right,rampEnd);
 // Small directional road placards instead of suspended billboard.
 function roadsideSign(x,z,text,rotation=0){box(outdoors,x,1.2,z,.13,2.4,.13,steel);panel(outdoors,text,x,2.47,z,2.8,rotation)}
 roadsideSign(62,366,'PRISM BRIDGE',Math.PI/2);roadsideSign(1112,366,'EAST COAST',Math.PI/2);
 // Broad meadow landscape, with a gently varied surface rather than flat beige.
 const meadow=document.createElement('canvas');meadow.width=meadow.height=512;const mc=meadow.getContext('2d');mc.fillStyle='#859378';mc.fillRect(0,0,512,512);
 for(let i=0;i<1900;i++){const x=rng()*512,z=rng()*512,rad=3+rng()*32,g=mc.createRadialGradient(x,z,0,x,z,rad);g.addColorStop(0,i%2?'rgba(72,96,64,.14)':'rgba(160,157,114,.14)');g.addColorStop(1,'rgba(95,110,75,0)');mc.fillStyle=g;mc.fillRect(x-rad,z-rad,2*rad,2*rad)}
 const meadowMap=new T.CanvasTexture(meadow);meadowMap.colorSpace=T.SRGBColorSpace;meadowMap.wrapS=meadowMap.wrapT=T.RepeatWrapping;meadowMap.repeat.set(7,8);
 slab(outdoors,-446,-125,1240,1510,new T.MeshStandardMaterial({map:meadowMap,roughness:1}),-.045);
 // Scenic connecting roads, generous curving verges and painted dividing lines.
 const roadPaths=[
  [[0,98],[7,145],[28,228],[45,302],[48,360],[48,380],[73,380]],
  [[48,380],[-5,374],[-77,357],[-130,355],[-203,355]],
  [[-652,355],[-720,355],[-883,355],[-948,373],[-966,446],[-966,536],[-920,590]],
  [[-110,-47],[-124,-59],[-140,-111],[-130,-150],[-190,-223]],
  [[1100,380],[1130,380],[1145,345],[1145,300]],
  [[-157,355],[-157,339],[-155,323]]
 ];
 const roadSegments=[];
 function scenicRoad(points,width){
  const c=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,.08,z)),false,'centripetal');
  const segments=Math.max(12,Math.ceil(c.getLength()/8));
  function ribbon(half,y,m,offset=0){
   const pos=[],uv=[],inds=[];
   for(let i=0;i<=segments;i++){let t=i/segments,x=c.getPoint(t),d=c.getTangent(t),n=new T.Vector3(-d.z,0,d.x).normalize();for(const q of [-1,1]){const a=x.clone().addScaledVector(n,offset+q*half);pos.push(a.x,y,a.z);uv.push(t*c.getLength()/24,(q+1)/2)}if(i<segments){const k=i*2;inds.push(k,k+2,k+1,k+1,k+2,k+3)}}
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(inds);geom.computeVertexNormals();const m2=new T.Mesh(geom,m);m2.material.side=T.DoubleSide;m2.receiveShadow=true;outdoors.add(m2)
  }
  ribbon(width/2+1.3,.064,mat(0x9b9b8b));ribbon(width/2,.078,road);
  for(const q of [-1,1])ribbon(.20,.115,mat(0xb3b4ac),q*(width/2+1.06));
  for(const q of [-1,1])ribbon(.12,.095,mat(0xe2e1cb),q*(width/2-.65));
  const len=c.getLength();for(let i=6;i<len-4;i+=13){const t=i/len,p=c.getPointAt(t),d=c.getTangentAt(t);batchBox(outdoors,p.x,.103,p.z,6,.018,.24,mat(0xd9d9c3),0,-Math.atan2(d.z,d.x),0)}
  for(let i=20;i<len-12;i+=48){const t=i/len,p=c.getPointAt(t),d=c.getTangentAt(t),n=new T.Vector3(-d.z,0,d.x).normalize(),xx=p.x+n.x*(width/2+1.25),zz=p.z+n.z*(width/2+1.25);
   // Scenic roadside reflector poles; no infrastructure or operating specifications.
   batchBox(outdoors,xx,.69,zz,.18,1.38,.2,mat(0xc1c8bd));batchBox(outdoors,xx,1.15,zz,.22,.18,.22,streetLampMaterial);
  }
  const sampled=c.getPoints(segments);for(let i=1;i<sampled.length;i++)roadSegments.push([sampled[i-1].x,sampled[i-1].z,sampled[i].x,sampled[i].z,width/2+6])
 }
 [20,14,16,14,20,7].forEach((w,i)=>scenicRoad(roadPaths[i],w));
 scenicRoad([[-130,-150],[-164,-85],[-222,10],[-270,36]],9);
 flushBatches();
 // The road routes and height metadata are provided to the art-only pedestrian explorer.
 const mountainSurfaces=[];
 // A heightfield sculpted from overlapping asymmetric ridges, only visual terrain.
 function mountain(cx,cz,w,d,peak,seed){
  const N=118,geom=new T.PlaneGeometry(w,d,N,N);geom.rotateX(-Math.PI/2);const p=geom.attributes.position;const colors=[];
  const hash=(x,z)=>{const h=Math.sin(x*127.1+z*311.7+seed*19.17)*43758.5453;return h-Math.floor(h)};
  const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
  const fbm=(x,z)=>{let n=0,amp=.53,f=1;for(let i=0;i<5;i++){n+=amp*(noise(x*f,z*f)*2-1);f*=2.07;amp*=.48}return n};
  const snow=new T.Color(0xc0c8c7),rock=new T.Color(0x606c6d),grass=new T.Color(0x617854),soil=new T.Color(0x92947b);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),u=x/(w*.5),v=z/(d*.5),wander=fbm(u*3+seed,v*3)*.17;
   const edge=Math.max(0,1-Math.pow(Math.abs(u),1.8)-Math.pow(Math.abs(v),1.8)+wander);
   const ridge=1-Math.abs(Math.sin(u*5.5+v*2.7+fbm(u*4,v*4)*1.1));
   const peaks=.55+.28*ridge+.22*Math.cos(u*3.8-v*4.1)+.27*fbm(u*5,v*5);
   const crag=fbm(x*.045,z*.045)*.10+fbm(x*.15,z*.15)*.038;
   let h=Math.max(0,Math.pow(edge,.82)*peak*(peaks+crag));
   // Carve the visual road entrance at the low foothills, leaving the mountain roof intact.
   const wx=x+cx,wz=z+cz;if(Math.abs(wz-355)<45 && (wx<-655||wx>-203))h*=Math.min(1,Math.max(0,(Math.abs(wz-355)-17)/28));
   p.setY(i,Math.max(.02,h));
   const r=Math.min(1,h/peak),strata=fbm(x*.10,z*.10)*.15,blend=(e0,e1,t)=>Math.max(0,Math.min(1,(t-e0)/(e1-e0)));
   const c=soil.clone().lerp(grass,blend(.015,.17,r)).lerp(rock,blend(.27,.58,r+strata)).lerp(snow,blend(.70,.93,r+strata*.8));if(h>peak*.035)c.multiplyScalar(.86+noise(x*.13,z*.13)*.17+.12*ridge);colors.push(c.r,c.g,c.b)
  }
  const clean=[];for(let i=0;i<geom.index.count;i+=3){const a=geom.index.getX(i),b=geom.index.getX(i+1),c=geom.index.getX(i+2);const x=(p.getX(a)+p.getX(b)+p.getX(c))/3+cx,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3+cz,h=(p.getY(a)+p.getY(b)+p.getY(c))/3;if(Math.max(p.getY(a),p.getY(b),p.getY(c))<.28)continue;/* keep the upper terrain while the low road cavity is open */if(Math.abs(z-355)<11.2&&x>-661&&x<-197&&h<16.5)continue;clean.push(a,b,c)}
  geom.setIndex(clean);geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  const cv=document.createElement('canvas');cv.width=cv.height=256;const ctx=cv.getContext('2d');ctx.fillStyle='#b7b8b0';ctx.fillRect(0,0,256,256);for(let i=0;i<16000;i++){const q=110+rng()*100;ctx.fillStyle='rgba('+q+','+q+','+(q-6)+','+(rng()*.28)+')';ctx.fillRect(rng()*256,rng()*256,1+rng()*3,1+rng()*2)}const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(18,18);
  const m=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.99,side:T.DoubleSide}));m.position.set(cx,-.24,cz);m.userData.walkTerrain=true;outdoors.add(m);mountainSurfaces.push({cx,cz,w,d,N,p});return m
 }
 mountain(-447,355,480,340,198,6);mountain(-733,430,310,280,145,12);mountain(-380,585,380,220,155,3);mountain(-830,-76,300,330,133,11);
 // Mixed woodland: jagged branch-tip silhouettes, asymmetrical crowns and
 // low shrubs, all instanced. No regular cones; placement follows gentle terrain.
 const treeTarget=4200,walkColliders=[],galleryColliders=[];
 const trunk=new T.InstancedMesh(new T.CylinderGeometry(.18,.42,4.7,7),mat(0x76634c),treeTarget);
 function pineGeometry(seed){const pos=[],indices=[],rings=[[.02,0.08],[.92,.15],[.66,.45],[.99,.38],[.52,.72],[.74,.65],[.38,.94],[.02,1.6]],N=12;
  for(let j=0;j<rings.length;j++){const [r,y]=rings[j];for(let i=0;i<N;i++){const a=i*2*Math.PI/N,v=.83+.23*Math.sin(i*2.7+j+seed)+.09*Math.cos(i*6+j*1.7),rr=r*v;pos.push(Math.cos(a)*rr*2.65,y*3.1-1.6+.18*Math.sin(i*3.3+j*2+seed),Math.sin(a)*rr*2.65)}}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;indices.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();return g
 }
 function joinedLobes(lobes){const pos=[];for(const [x,y,z,sx,sy,sz] of lobes){const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=1+.13*Math.sin(p.getX(i)*13+p.getY(i)*19+p.getZ(i)*17);pos.push(x+p.getX(i)*sx*v,y+p.getY(i)*sy*v,z+p.getZ(i)*sz*v)}g.dispose()}const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.computeVertexNormals();return m}
 const pineMat=new T.MeshStandardMaterial({color:0x9cae89,roughness:.95,side:T.DoubleSide});
 const crown=new T.InstancedMesh(pineGeometry(1),pineMat,treeTarget);
 const crown2=new T.InstancedMesh(pineGeometry(6),pineMat,treeTarget);
 const leaf=new T.InstancedMesh(joinedLobes([[-1.2,-.5,.4,2.7,2.2,2.2],[1.4,.4,-.2,2.55,2.4,2.55],[0,1.6,.5,2.4,2.6,2.3],[.2,.1,1.5,2.35,2.0,2.35]]),mat(0xa1ae7d),treeTarget);
 const dummy=new T.Object3D(),cc1=new T.Color(),cc2=new T.Color();let count=0,pineCount=0,leafCount=0,attempt=0;
 function isTunnel(x,z){return x>=-666&&x<=-194&&Math.abs(z-355)<=7.4}
 function groundHeight(x,z){
  if(Math.abs(z-zBridge)<=tw*.5+1){const y=bridgeHeight(x);if(y!==null)return y}
  if(isTunnel(x,z))return .08;
  let h=0;
  for(const m of mountainSurfaces){const u=(x-m.cx)/m.w+.5,v=(z-m.cz)/m.d+.5;if(u<0||u>1||v<0||v>1)continue;
   const ux=u*m.N,vz=v*m.N,i=Math.min(m.N-1,Math.floor(ux)),j=Math.min(m.N-1,Math.floor(vz)),a=ux-i,b=vz-j,k=j*(m.N+1)+i;
   const s00=m.p.getY(k),s10=m.p.getY(k+1),s01=m.p.getY(k+m.N+1),s11=m.p.getY(k+m.N+2);
   const interpolated=a+b<=1?s00+(s10-s00)*a+(s01-s00)*b:s11+(s01-s11)*(1-a)+(s10-s11)*(1-b);
   h=Math.max(h,interpolated-.24)
  }
  return h
 }
 function roadClear(x,z){for(const [ax,az,bx,bz,w] of roadSegments){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-ax-t*dx,z-az-t*dz)<w)return false}return true}
 const occupancy=new Map(),gridSize=8;
 function freeTree(x,z,minDist){const a=Math.floor(x/gridSize),b=Math.floor(z/gridSize);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of occupancy.get((a+i)+':'+(b+j))||[])if(Math.hypot(x-q[0],z-q[1])<minDist)return false;return true}
 function markTree(x,z){const k=Math.floor(x/gridSize)+':'+Math.floor(z/gridSize),arr=occupancy.get(k)||[];arr.push([x,z]);occupancy.set(k,arr)}
 function sampleForest(){
  // Reserve the entire new street grid before planting.
  let x=-1040+rng()*1060,z=-725+rng()*1370;
  if(x>-116&&z<-117&&z>-716)return null;
  if(x>-148&&z>-154&&z<153)return null;
  if(x>-760&&x<-128&&z>-700&&z<-160)return null;
  if(x>-690&&x<-176&&Math.abs(z-355)<26)return null;
  if(Math.abs(x+155)<16&&Math.abs(z-323)<20)return null;
  const [u,v]=station(x,z);if(u>=0&&u<140&&Math.abs(v)<16)return null;
  if(x>-460&&x<-260&&z>15&&z<194)return null;
  if(!roadClear(x,z))return null;
  const woodland=.65+.22*Math.sin(x*.017+Math.sin(z*.014)*2)+.10*Math.cos(z*.024-x*.008);
  if(rng()>woodland)return null;
  const h=groundHeight(x,z),slope=Math.max(Math.abs(groundHeight(x-4,z)-h),Math.abs(groundHeight(x+4,z)-h),Math.abs(groundHeight(x,z-4)-h),Math.abs(groundHeight(x,z+4)-h));
  // Keep vegetation off steep/craggy rocks and portal roofs; permit only gentle foothills.
  if(h>17||slope>1.8||h>7&&rng()>.40)return null;
  return [x,z,h]
 }
 while(count<treeTarget&&attempt++<65000){const point=sampleForest();if(!point)continue;let [x,z,h]=point;
  const scale=.6+rng()*1.25,lean=(rng()-.5)*.045,rot=rng()*Math.PI*2,broad=rng()<.32;
  if(!freeTree(x,z,3.9+scale))continue;markTree(x,z);
  dummy.rotation.set(lean,rot,lean);dummy.scale.setScalar(scale);
  dummy.position.set(x,h+2.3*scale,z);dummy.updateMatrix();trunk.setMatrixAt(count,dummy.matrix);
  cc1.setHSL(broad?.20+rng()*.13:.27+rng()*.075,.29+rng()*.27,.30+rng()*.21);
  if(broad){dummy.position.y=h+5.3*scale;dummy.scale.setScalar(scale*.93);dummy.updateMatrix();leaf.setMatrixAt(leafCount,dummy.matrix);leaf.setColorAt(leafCount++,cc1)}
  else{dummy.position.y=h+4.2*scale;dummy.scale.setScalar(scale);dummy.updateMatrix();crown.setMatrixAt(pineCount,dummy.matrix);crown.setColorAt(pineCount,cc1);dummy.position.y=h+7*scale;dummy.scale.setScalar(scale*.68);dummy.rotation.y+=.19;dummy.updateMatrix();crown2.setMatrixAt(pineCount,dummy.matrix);cc2.copy(cc1).multiplyScalar(1.14);crown2.setColorAt(pineCount++,cc2)}
  walkColliders.push({x,z,radius:.44*scale});count++;
 }
 trunk.count=count;crown.count=pineCount;crown2.count=pineCount;leaf.count=leafCount;
 // Split instance lists into spatial cells so the renderer can reject foliage
 // behind the camera or outside the view frustum. Keep exact geometry, matrices,
 // colors and colliders; no camera-dependent placement or visual popping.
 const woodlandTiles=new T.Group();woodlandTiles.name='Echo woodland spatial cells';outdoors.add(woodlandTiles);
 const woodlandTileSize=128,woodlandTileGroups=new Map(),woodlandMatrix=new T.Matrix4(),woodlandColor=new T.Color();
 let woodlandBatchCount=0;
 function tileInstances(source,name){
  const byCell=new Map();
  for(let i=0;i<source.count;i++){
   source.getMatrixAt(i,woodlandMatrix);const e=woodlandMatrix.elements,key=Math.floor(e[12]/woodlandTileSize)+':'+Math.floor(e[14]/woodlandTileSize);
   if(!byCell.has(key))byCell.set(key,[]);byCell.get(key).push(i)
  }
  for(const [key,indices] of byCell){
   if(!woodlandTileGroups.has(key)){const group=new T.Group();group.name='Woodland cell '+key;woodlandTiles.add(group);woodlandTileGroups.set(key,group)}
   const tile=new T.InstancedMesh(source.geometry,source.material,indices.length);tile.name=name;tile.frustumCulled=true;
   tile.castShadow=source.castShadow;tile.receiveShadow=source.receiveShadow;
   for(let j=0;j<indices.length;j++){
    const i=indices[j];source.getMatrixAt(i,woodlandMatrix);tile.setMatrixAt(j,woodlandMatrix);
    if(source.instanceColor){source.getColorAt(i,woodlandColor);tile.setColorAt(j,woodlandColor)}
   }
   tile.computeBoundingSphere();tile.computeBoundingBox();woodlandTileGroups.get(key).add(tile);woodlandBatchCount++
  }
  // Source batches are CPU-only temporary containers; cells share their geometry and material.
  source.dispose();
 }
 tileInstances(trunk,'Tree trunks');tileInstances(crown,'Pine lower crowns');tileInstances(crown2,'Pine upper crowns');tileInstances(leaf,'Broadleaf crowns');
 const scrub=new T.InstancedMesh(joinedLobes([[-.65,0,.25,1,.65,1],[.72,-.05,-.25,1,.65,1],[0,.4,.1,1,.75,.95]]),mat(0x9bab7b),1600);let shrubCount=0;
 for(let i=0;i<14000&&shrubCount<1600;i++){const point=sampleForest();if(!point)continue;const [x,z,h]=point;if(!freeTree(x,z,2.5))continue;
  const sc=.78+rng()*1.0;dummy.position.set(x,h+.52*sc,z);dummy.scale.set(sc,.6+rng()*.45,sc);dummy.rotation.set(0,rng()*6.28,0);dummy.updateMatrix();scrub.setMatrixAt(shrubCount,dummy.matrix);cc1.setHSL(.24+rng()*.1,.36,.30+rng()*.16);scrub.setColorAt(shrubCount++,cc1);walkColliders.push({x,z,radius:.55*sc})
 }
 scrub.count=shrubCount;tileInstances(scrub,'Shrub clusters');
 // Scenic roadway portal and lit arcade tunnel under the mountain, visual only.
 function tunnelRing(x,r=9){
  const points=[];for(let i=0;i<=24;i++){const a=Math.PI*i/24;points.push([x,4+r*Math.sin(a),355+r*Math.cos(a)])}curve(outdoors,points,.58,0x8b9b97,30);for(const q of [-1,1])box(outdoors,x,2.1,355+q*r,.7,4.2,1.15,0x8b9b97);
 }
 const archGeometry=(x0,x1,radius)=>{const pos=[],idx=[],arc=32;for(const x of [x0,x1]){pos.push(x,0,355+radius);for(let j=0;j<=arc;j++){const a=Math.PI*j/arc;pos.push(x,4+radius*Math.sin(a),355+radius*Math.cos(a))}pos.push(x,0,355-radius)}const n=arc+3;for(let j=0;j<n-1;j++)idx.push(j,j+1,j+n,j+1,j+n+1,j+n);const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(idx);geom.computeVertexNormals();return geom};
 const tube=new T.Mesh(archGeometry(-655,-203,9),new T.MeshStandardMaterial({color:0x53636a,roughness:.91,side:T.DoubleSide}));outdoors.add(tube);
 slab(outdoors,-429,355,453,16,road,.067);for(const q of [-1,1]){box(outdoors,-429,.18,355+q*7.7,452,.26,.65,0x87938d);for(let x=-635;x<-217;x+=28){box(outdoors,x,2.4,355+q*8.52,3.2,1.45,.2,0x859b9f);box(outdoors,x,2.7,355+q*8.37,2.7,.35,.05,glow(0xc1e4d8))}}for(let x=-650;x<-205;x+=14){tunnelRing(x,9);box(outdoors,x,12.7,355,3.2,.12,.32,glow(0xf5dfab));box(outdoors,x,.09,355,8,.03,.22,0xd9ccab)}
 for(const x of [-653,-203]){tunnelRing(x,10.8);for(const z of [343,367])box(outdoors,x,4.5,z,3.4,9,4,0x828d85);box(outdoors,x,15.1,355,4,1.4,22,0x89958f);roadsideSign(x+(x<-400?-6:6),342,'ECHO ROAD',Math.PI/2)}
 // Small public art museum visitor entrance at the roadside. The interior is
 // a separate art-tour scene, linked through the labeled threshold.
 const galleryPortal={outside:{x:-155,z:323,y:.08,radius:3.2},inside:{x:-430,z:435,y:-120,radius:4},enterSpawn:{x:-430,z:429,y:-120,yaw:Math.PI},exitSpawn:{x:-155,z:330,y:.08,yaw:0}};
 const kiosk=new T.Group();kiosk.position.set(-155,0,319);outdoors.add(kiosk);
 box(kiosk,0,.10,0,13,.20,10,0x718686);
 for(const q of [-1,1]){box(kiosk,q*5.8,2.5,0,.65,5,10,0x608089);box(kiosk,q*4.4,2.6,4.5,2.5,5.2,.8,0x8a9f9e)}
 box(kiosk,0,5.3,0,13,.65,11,0x7d968f);box(kiosk,0,2.5,-4.5,12,5,.6,0x4d666e);
 box(kiosk,0,4.35,4.8,6,.23,.23,streetLampMaterial);panel(kiosk,'ECHO ART',0,5.36,5.7,5.8);
 roadsideSign(-162,335,'ART GALLERY',0);
 for(const q of [-1,1])walkColliders.push({minX:-155+q*5.8-.4,maxX:-155+q*5.8+.4,minZ:314,maxZ:324});walkColliders.push({minX:-161,maxX:-149,minZ:314,maxZ:314.8});
 // Independent underground fantasy exhibit (not a military facility).
 cavern.position.set(-430,-120,355);
 const stone=mat(0x424d4d,.93),floor=mat(0x58646a,.66,.11),cyan=glow(0x55dce1),blue=glow(0x71aafe),amber=glow(0xf5ce8a);
 slab(cavern,0,0,220,190,floor,.025);box(cavern,0,-.9,0,225,1.5,194,stone);
 // Decorative rock outside the gallery shell.
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),stone,76);
 for(let i=0;i<76;i++){const a=i/76*Math.PI*2;dummy.position.set(Math.cos(a)*136,12+rng()*12,Math.sin(a)*121);dummy.scale.set(8+rng()*17,20+rng()*15,9+rng()*15);dummy.rotation.set(rng()*.3,rng()*6.28,rng()*.2);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}cavern.add(rocks);
 const vaultShape=new T.Shape();vaultShape.moveTo(-103,1);vaultShape.lineTo(-103,15);vaultShape.absellipse(0,15,103,43,Math.PI,0,true);vaultShape.lineTo(103,1);vaultShape.lineTo(100,1);vaultShape.lineTo(100,15);vaultShape.absellipse(0,15,100,40,0,Math.PI,false);vaultShape.lineTo(-100,1);vaultShape.closePath();
 const vault=new T.Mesh(new T.ExtrudeGeometry(vaultShape,{depth:184,bevelEnabled:false,curveSegments:42}),new T.MeshStandardMaterial({color:0x78837f,roughness:.92,side:T.DoubleSide}));vault.position.z=-92;cavern.add(vault);
 const warmLamp=glow(0xffe3b4),ribMat=mat(0x9aa29a,.9);
 for(let z=-84;z<=84;z+=14){const pts=[];for(let j=0;j<=42;j++){const a=Math.PI*j/42;pts.push([99*Math.cos(a),15+39.7*Math.sin(a),z])}curve(cavern,pts,.65,ribMat,50);for(const q of [-1,1]){box(cavern,q*99,7.5,z,1.6,15,1.2,ribMat);box(cavern,q*93,16,z,2.8,.35,1.1,warmLamp);box(cavern,q*64,44.7,z,3.5,.33,1.0,warmLamp)}box(cavern,0,54.1,z,4.5,.38,1.15,warmLamp)}
 const ends=new T.Shape();ends.moveTo(-100,-1);ends.lineTo(-100,15);ends.absellipse(0,15,100,40,Math.PI,0,true);ends.lineTo(100,-1);ends.closePath();for(const z of [-91,92]){let shape=ends;if(z>0){shape=ends.clone();const hole=new T.Path();hole.moveTo(-6.4,-.55);hole.lineTo(6.4,-.55);hole.lineTo(6.4,7);hole.lineTo(-6.4,7);hole.closePath();shape.holes.push(hole)}const end=new T.Mesh(new T.ShapeGeometry(shape,35),new T.MeshStandardMaterial({color:0x697571,roughness:1,side:T.DoubleSide}));end.position.z=z;cavern.add(end)}
 // Bright visitor doorway and floor path remain open; no hidden/operational rooms.
 for(const q of [-1,1])box(cavern,q*6.8,3.6,90,.55,7.2,.55,0xa2bfba);
 box(cavern,0,7.3,90,14,.48,.55,cyan);
 slab(cavern,0,84,12.8,15,mat(0x8b9d99),.07);
 panel(cavern,'EXIT / ECHO ROAD',0,8.55,90,10,Math.PI);
 box(cavern,0,3.7,96,13,7.6,.5,glow(0x58828e));

 for(const z of [-68,-34,0,34,68]){slab(cavern,0,z,203,.28,cyan,.055);for(const x of [-83,83])box(cavern,x,3,z,.45,6,.45,blue)}
 for(const x of [-55,55]){slab(cavern,x,0,.24,169,cyan,.06)}
 // Glowing pedestrian atrium and civic building art.
 function visual(role,x,z,size,rotation=0){const m=models.get(role);if(!m)return false;const root=new T.Group(),o=m.clone(true),bounds=new T.Box3().setFromObject(o),c=bounds.getCenter(new T.Vector3()),d=bounds.getSize(new T.Vector3()),s=size/Math.max(d.x,d.y,d.z);o.scale.setScalar(s);o.position.set(-c.x*s,-bounds.min.y*s,-c.z*s);root.add(o);root.position.set(x,0,z);root.rotation.y=rotation;cavern.add(root);return true}
 let buildings=0;for(const [role,x,z,s,r] of [['civic',-66,-51,29,0],['library',66,-51,27,0],['residence',-66,5,32,0],['residence',66,5,32,Math.PI/2],['hotel',-65,51,33,0],['museum',65,51,30,Math.PI/2],['terminal',0,-64,32,0]])if(visual(role,x,z,s,r))buildings++;
 // The center remains an open visitor aisle; no abstract centerpiece or crystal props.
 for(const x of [-30,30])for(const z of [-53,51]){
  const planter=box(cavern,x,.42,z,9,.8,3.5,0x7b8786);box(cavern,x,.84,z,8.7,.07,3.2,0x566c54);for(let j=-3;j<=3;j++)box(cavern,x+j*1.2,1.02,z,.25,.35,.3,0x80936b)
 }
 panel(cavern,'ECHO CITY / ART GALLERY',0,29,-82,34);for(const x of [-39,39])for(const z of [-27,27]){box(cavern,x,.4,z,4.8,.8,1.8,0x89918c);box(cavern,x,.96,z,4.7,.16,1.65,0x9b8e77)}
 // Individual non-operational art exhibits, not weapon storage or launch installations.
 const exhibitSlots=[{id:1007,x:-31,z:8,size:23,name:'ATLASFORGE / ART 1007'},{id:1073,x:31,z:8,size:19,name:'ATLASFORGE / ART 1073'},{id:1006,x:0,z:-41,size:16,name:'STATIC VEHICLE EXHIBIT'}];
 let exhibitsReady=0,exhibitsFailed=0,exhibitsPromise=null;
 const mounts=[];
 for(const e of exhibitSlots){const p=new T.Group();p.position.set(e.x,0,e.z);cavern.add(p);box(p,0,.65,0,27,1.3,13,0x546c72);box(p,0,1.35,0,26,.2,12,0x9ca7a6);for(const q of [-1,1]){box(p,0,1.5,q*6.1,26,.12,.18,cyan);for(const xx of [-12,12])box(p,xx,2.1,q*6, .22,1.3,.22,0x6f8589)}const art=new T.Group();art.position.y=1.6;p.add(art);mounts.push({...e,art});panel(cavern,e.name,e.x,2.5,e.z+7.4,21)}
 async function loadExhibits(){if(exhibitsPromise)return exhibitsPromise;exhibitsPromise=(async()=>{const records=await fetch('exhibit-assets.json').then(r=>r.json());const existing=await fetch('base-assets.json').then(r=>r.json());const manifest=[...records,existing.find(m=>m.numericId===1006)];await Promise.all(mounts.map(e=>new Promise(resolve=>{const m=manifest.find(m=>m?.numericId===e.id);if(!m){exhibitsFailed++;resolve();return}new T.GLTFLoader().load(m.local,g=>{const o=g.scene,b=new T.Box3().setFromObject(o),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),scale=e.size/Math.max(size.x,size.y,size.z);o.scale.setScalar(scale);o.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);const holder=new T.Group();holder.rotation.y=size.z>size.x?Math.PI/2:0;holder.add(o);e.art.add(holder);exhibitsReady++;resolve()},undefined,()=>{exhibitsFailed++;resolve()})})));return status()})();return exhibitsPromise}
 const localLight=new T.HemisphereLight(0xffe5b8,0x6b7775,2.1);cavern.add(localLight);const light=new T.PointLight(0xffdcab,1200,140,1.4);light.position.set(0,40,10);cavern.add(light);
 const views=[
 {label:'نمای پل و دو ساحل',pos:[730,174,720],look:[760,15,380]},
 {label:'نمای کوهستان و جنگل',pos:[-106,180,646],look:[-410,45,355]},
 {label:'نمای ورودی تونل',pos:[-150,7,355],look:[-213,6,355]},
 {label:'داخل تونل جاده‌ای',pos:[-226,5,355],look:[-420,4,355]},
 {label:'گالری هنری زیرزمینی',inside:true,pos:[5,37,76],look:[0,8,0]}
 ];
 function aim(camera,i){const v=views[i];camera.position.set(...v.pos);if(v.inside){camera.position.add(cavern.position);camera.lookAt(cavern.position.clone().add(new T.Vector3(...v.look)))}else camera.lookAt(...v.look)}
 let walk=null;
 function beginWalk(camera,i){
   if(i!==3&&i!==4)return false;
   const inside=i===4;
   walk={inside,yaw:inside?Math.PI:-Math.PI/2,pitch:0};
   if(inside){camera.position.copy(cavern.position).add(new T.Vector3(0,3.2,61))}
   else camera.position.set(-219,3.3,355);
   walkAim(camera);return true
 }
 function walkAim(camera){if(!walk)return;const direction=new T.Vector3(Math.sin(walk.yaw)*Math.cos(walk.pitch),Math.sin(walk.pitch),Math.cos(walk.yaw)*Math.cos(walk.pitch));camera.lookAt(camera.position.clone().add(direction))}
 function turn(camera,dx,dy){if(!walk)return;walk.yaw-=dx*.005;walk.pitch=Math.max(-.7,Math.min(.7,walk.pitch-dy*.004));walkAim(camera)}
 function walkStep(camera,keys,dt){
  if(!walk)return false;const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);const side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);if(!forward&&!side)return false;const speed=keys.has('shift')?20:9;const dx=(Math.sin(walk.yaw)*forward-Math.cos(walk.yaw)*side)*speed*dt,dz=(Math.cos(walk.yaw)*forward+Math.sin(walk.yaw)*side)*speed*dt;
  const old=camera.position.clone();camera.position.x+=dx;camera.position.z+=dz;
  if(walk.inside){const v=camera.position.clone().sub(cavern.position);v.x=Math.max(-94,Math.min(94,v.x));v.z=Math.max(-72,Math.min(90,v.z));const blocked=[[-66,-51,13],[66,-51,13],[-66,5,15],[66,5,15],[-65,51,14],[65,51,14],[0,-64,14],[-31,8,14],[31,8,14],[0,-41,14]];if(blocked.some(([x,z,r])=>Math.hypot(v.x-x,v.z-z)<r))camera.position.copy(old);else camera.position.copy(cavern.position).add(v)}
  else {camera.position.x=Math.max(-695,Math.min(-149,camera.position.x));camera.position.z=Math.max(348,Math.min(362,camera.position.z))}
  walkAim(camera);return true
 }
 function stopWalk(){walk=null}
 const galleryRect=(x,z,w,d)=>galleryColliders.push({minX:x-430-w/2,maxX:x-430+w/2,minZ:z+355-d/2,maxZ:z+355+d/2});
 for(const [x,z] of [[-31,8],[31,8],[0,-41]])galleryRect(x,z,27,13);
 for(const [x,z,w,d] of [[-66,-51,29,29],[66,-51,27,27],[-66,5,32,32],[66,5,32,32],[-65,51,33,33],[65,51,30,30],[0,-64,32,32]])galleryRect(x,z,w,d);
 for(const x of [-30,30])for(const z of [-53,51])galleryRect(x,z,9,3.5);for(const x of [-39,39])for(const z of [-27,27])galleryRect(x,z,4.8,1.8);
 function walkable(x,z,zone){if(zone==='gallery')return x>=-523&&x<=-337&&z>=284&&z<=447;const y=bridgeHeight(x);if(y!==null&&Math.abs(z-zBridge)<9.25)return true;if(isTunnel(x,z))return true;if(x>-665&&x<-194&&Math.abs(z-355)<11)return false;return null}
 flushBatches();

 function status(){return {trees:count,mountains:4,bridge:true,tunnel:true,buildings,sculptures:0,shrubs:shrubCount,woodlandTiles:woodlandTileGroups.size,woodlandBatches:woodlandBatchCount,exhibitsReady,exhibitsFailed,views:views.length,walking:!!walk}}
 const forestUpdate=woodland(T,woodlandTileGroups);
 const uptown=createUptown({T,outdoors,mat,batchBox,walkColliders,roadLamp,panel,streetLampMaterial});
 function updateNature(pos,time,map){forestUpdate(pos,time,map);uptown.visible=map||Math.hypot(pos.x,pos.z+414)<1220}
 foothills({T,outdoors,mat,slab,beam,panel,batchBox,walkColliders,streetLampMaterial});
 buildCrossing({T,outdoors,mat,road,batchBox,streetLampMaterial});
 const east=createEast(T,{outdoors,box,slab,batchBox,mat,glow,panel,roadLamp,walkColliders,meadowMap,road,modelObject});flushBatches();
 return {updateNature,east,lift,animateLift,outdoors,cavern,views,aim,status,beginWalk,turn,walkStep,stopWalk,load:loadExhibits,setNight,groundHeight,surfaceHeight:groundHeight,roadPaths,isTunnel,bridgeHeight,walkColliders,galleryColliders,walkable,galleryPortal,galleryEntrance:galleryPortal};
}
