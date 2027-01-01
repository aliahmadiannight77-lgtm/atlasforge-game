// Fictional landscape art for Operation Prism. Civil bridges, forests and a
// scenic road tunnel; underground fantasy city is an astronomy art exhibit.
// All dimensions are arbitrary game units, not engineering plans.
export function createLandscape(T,models){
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
   const pool=new T.Mesh(new T.PlaneGeometry(14,13),poolMaterial);pool.rotation.x=-Math.PI/2;pool.position.set(x,y+.145,z+side*3.0);nightLights.add(pool)
 }
 function setNight(value){nightLights.visible=!!value;streetLampMaterial.emissiveIntensity=value?2.6:0;streetLampMaterial.color.set(value?0xffe4b1:0xa7aaab)}
 // Suspended bridge artistic landmark: two distinctive teal towers, sweeping
 // catenary-like decorative cables, divided deck and pedestrian light strips.
 const bridge=new T.Group();bridge.name='Prism suspension bridge';outdoors.add(bridge);
 const zBridge=380,left=174,right=1012,deckY=20,tw=20;
 box(bridge,(left+right)/2,deckY-1.3,zBridge,right-left,2.6,tw,road);
 // Decorative paneling, textured sidewalks and contrasting pedestrian edge bands.
 for(const q of [-1,1]){
  box(bridge,(left+right)/2,deckY+.07,zBridge+q*8.65,right-left,.14,2.5,0xaeb5b2);
  for(const offset of [7.25,9.88])box(bridge,(left+right)/2,deckY+.13,zBridge+q*offset,right-left,.035,.13,0xf4e4bc);
  box(bridge,(left+right)/2,deckY-1.3,zBridge+q*9.99,right-left,.18,.14,0x93abb0);
  box(bridge,(left+right)/2,deckY+.64,zBridge+q*9.88,right-left,.09,.11,steel)
 }
 for(let x=left+6;x<right-6;x+=15){batchBox(bridge,x,deckY+.75,zBridge-9.88,.14,1.45,.14,iron);batchBox(bridge,x,deckY+.75,zBridge+9.88,.14,1.45,.14,iron)}
 for(let x=left+25;x<right-12;x+=32){roadLamp(bridge,x,deckY,zBridge-8.9,1);roadLamp(bridge,x+8,deckY,zBridge+8.9,-1)}
 // Alternating lane arrows and fine deck division purely as scene markings.
 for(let x=left+20;x<right-10;x+=35)for(const q of [-1,1]){
  batchBox(bridge,x,deckY+.018,zBridge+q*3.35,8,.035,.15,mat(0xcad1cc));
 }
 for(let x=left+29;x<right-20;x+=42)for(const q of [-1,1])batchBox(bridge,x,deckY-2.05,zBridge+q*8.8,.45,.55,1.9,steel);
 for(const lane of [-10,10]){box(bridge,(left+right)/2,deckY+.15,zBridge+lane,right-left,.35,.56,0xacb9b3);box(bridge,(left+right)/2,deckY+1.5,zBridge+lane,right-left,.16,.22,steel)}
 for(let i=left+10;i<right;i+=19){box(bridge,i,deckY+.06,zBridge,10,.05,.28,0xe3d8b2);for(const q of [-1,1]){box(bridge,i,deckY+.75,zBridge+q*9.9,.22,1.5,.22,iron);box(bridge,i,deckY+1.51,zBridge+q*9.9,1.0,.12,.35,streetLampMaterial)}}
 const towers=[375,811];
 for(const x of towers){for(const q of [-1,1]){box(bridge,x,35,zBridge+q*12,8,73,7,steel);box(bridge,x,5,zBridge+q*12,11,10,11,0x829b9b);box(bridge,x,72,zBridge+q*12,9,3,8,0xb4c5c0);box(bridge,x,74,zBridge+q*12,2,.4,2,streetLampMaterial)}
  for(const y of [36,59,70]){box(bridge,x,y,zBridge,7,3,26,steel);box(bridge,x+.1,y+.95,zBridge,7.2,.32,26.3,0xa7b4b4)}
  for(const q of [-1,1]) {box(bridge,x+4.02,34,zBridge+q*12,.05,66,1.55,0x9aa9a8);box(bridge,x-4.02,34,zBridge+q*12,.05,66,1.55,0x9aa9a8);box(bridge,x,74.1,zBridge+q*12,2.6,.26,2.3,streetLampMaterial)}
  for(const q of [-1,1])beam(bridge,[x,36,zBridge+q*11],[x,58,zBridge-q*11],.65,0x7fa2aa);
 }
 for(const q of [-1,1]){const z=zBridge+q*11;const pts=[];for(let i=0;i<=100;i++){const x=left+(right-left)*i/100;let y;if(x<towers[0]){let t=(x-left)/(towers[0]-left);y=23+50*t*t}else if(x>towers[1]){let t=(right-x)/(right-towers[1]);y=23+50*t*t}else {const t=(x-towers[0])/(towers[1]-towers[0]);y=31+42*(2*t-1)**2}pts.push([x,y,z])}
  curve(bridge,pts,.56,0x9dbac0,130);
  for(let x=left+18;x<right-10;x+=18){let y;if(x<towers[0])y=23+50*((x-left)/(towers[0]-left))**2;else if(x>towers[1])y=23+50*((right-x)/(right-towers[1]))**2;else y=31+42*(2*(x-towers[0])/(towers[1]-towers[0])-1)**2;beam(bridge,[x,deckY,zBridge+q*9.7],[x,y,z],.11,0x8ba9ae,5)}
 }
 function ramp(x0,x1,y0,y1){const dx=x1-x0,dy=y1-y0,s=Math.hypot(dx,dy);const o=box(bridge,(x0+x1)/2,(y0+y1)/2-1,zBridge,s,2,tw,road);o.rotation.z=Math.atan2(dy,dx);for(const q of [-1,1]){const rail=box(bridge,(x0+x1)/2,(y0+y1)/2+.23,zBridge+q*9.9,s,.18,.38,steel);rail.rotation.z=o.rotation.z}}
 ramp(73,left,1,deckY);ramp(right,1100,deckY,1);panel(bridge,'PRISM SUSPENSION',left+14,deckY+8,zBridge-9,34,Math.PI/2);
 // Broad meadow landscape, with a gently varied surface rather than flat beige.
 const meadow=document.createElement('canvas');meadow.width=meadow.height=512;const mc=meadow.getContext('2d');mc.fillStyle='#859378';mc.fillRect(0,0,512,512);
 for(let i=0;i<1900;i++){const x=rng()*512,z=rng()*512,rad=3+rng()*32,g=mc.createRadialGradient(x,z,0,x,z,rad);g.addColorStop(0,i%2?'rgba(72,96,64,.14)':'rgba(160,157,114,.14)');g.addColorStop(1,'rgba(95,110,75,0)');mc.fillStyle=g;mc.fillRect(x-rad,z-rad,2*rad,2*rad)}
 const meadowMap=new T.CanvasTexture(meadow);meadowMap.colorSpace=T.SRGBColorSpace;meadowMap.wrapS=meadowMap.wrapT=T.RepeatWrapping;meadowMap.repeat.set(7,8);
 slab(outdoors,-446,-125,1240,1510,new T.MeshStandardMaterial({map:meadowMap,roughness:1}),-.37);
 // Scenic connecting roads, generous curving verges and painted dividing lines.
 const roadPaths=[
  [[0,98],[7,145],[28,228],[45,302],[48,380],[73,380]],
  [[48,380],[-5,374],[-77,357],[-130,355],[-208,355]],
  [[-652,355],[-720,355],[-790,355],[-807,400],[-790,510]],
  [[-110,-47],[-124,-59],[-140,-111],[-130,-150],[-190,-223]]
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
  ribbon(width/2+1.3,.064,mat(0x8c9389));ribbon(width/2,.078,road);
  for(const q of [-1,1])ribbon(.12,.095,mat(0xe2e1cb),q*(width/2-.65));
  const len=c.getLength();for(let i=6;i<len-4;i+=13){const t=i/len,p=c.getPointAt(t),d=c.getTangentAt(t);batchBox(outdoors,p.x,.103,p.z,6,.018,.24,mat(0xd9d9c3),0,-Math.atan2(d.z,d.x),0)}
  for(let i=20;i<len-12;i+=48){const t=i/len,p=c.getPointAt(t),d=c.getTangentAt(t),n=new T.Vector3(-d.z,0,d.x).normalize(),xx=p.x+n.x*(width/2+1.25),zz=p.z+n.z*(width/2+1.25);
   // Scenic roadside reflector poles; no infrastructure or operating specifications.
   batchBox(outdoors,xx,.69,zz,.18,1.38,.2,mat(0xc1c8bd));batchBox(outdoors,xx,1.15,zz,.22,.18,.22,streetLampMaterial);
  }
  const sampled=c.getPoints(segments);for(let i=1;i<sampled.length;i++)roadSegments.push([sampled[i-1].x,sampled[i-1].z,sampled[i].x,sampled[i].z,width/2+6])
 }
 [14,15,13,14].forEach((w,i)=>scenicRoad(roadPaths[i],w));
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
   const h=Math.max(0,Math.pow(edge,.82)*peak*(peaks+crag));p.setY(i,Math.max(.02,h));
   const r=Math.min(1,h/peak),strata=fbm(x*.10,z*.10)*.15,blend=(e0,e1,t)=>Math.max(0,Math.min(1,(t-e0)/(e1-e0)));
   const c=soil.clone().lerp(grass,blend(.015,.17,r)).lerp(rock,blend(.27,.58,r+strata)).lerp(snow,blend(.70,.93,r+strata*.8));if(h>peak*.035)c.multiplyScalar(.91+noise(x*.13,z*.13)*.15);colors.push(c.r,c.g,c.b)
  }
  const clean=[];for(let i=0;i<geom.index.count;i+=3){const a=geom.index.getX(i),b=geom.index.getX(i+1),c=geom.index.getX(i+2);const x=(p.getX(a)+p.getX(b)+p.getX(c))/3+cx,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3+cz,h=(p.getY(a)+p.getY(b)+p.getY(c))/3;if(Math.max(p.getY(a),p.getY(b),p.getY(c))<.28)continue;if(Math.abs(z-355)<12&&h<15&&((x>-245&&x<-190)||(x>-675&&x<-610)))continue;clean.push(a,b,c)}
  geom.setIndex(clean);geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  const cv=document.createElement('canvas');cv.width=cv.height=256;const ctx=cv.getContext('2d');ctx.fillStyle='#b7b8b0';ctx.fillRect(0,0,256,256);for(let i=0;i<16000;i++){const q=110+rng()*100;ctx.fillStyle='rgba('+q+','+q+','+(q-6)+','+(rng()*.28)+')';ctx.fillRect(rng()*256,rng()*256,1+rng()*3,1+rng()*2)}const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(18,18);
  const m=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.99}));m.position.set(cx,-.24,cz);m.userData.walkTerrain=true;outdoors.add(m);mountainSurfaces.push({cx,cz,w,d,N,p});return m
 }
 mountain(-447,355,480,340,198,6);mountain(-733,430,310,280,145,12);mountain(-380,585,380,220,155,3);mountain(-830,-76,300,330,133,11);
 // Instanced pine woodland, expanded into the surrounding meadow and foothills.
 // Three detailed foliage layers and a single trunk batch keep draw calls low.
 const treeTarget=4200;
 const trunk=new T.InstancedMesh(new T.CylinderGeometry(.22,.39,3.8,6),mat(0x655341),treeTarget);
 const crown=new T.InstancedMesh(new T.ConeGeometry(2.7,5.7,8),mat(0x6d8c64),treeTarget);
 const crown2=new T.InstancedMesh(new T.ConeGeometry(2.15,5.2,8),mat(0x75976f),treeTarget);
 const crown3=new T.InstancedMesh(new T.ConeGeometry(1.6,4.4,8),mat(0x799b72),treeTarget);
 const dummy=new T.Object3D(),cc1=new T.Color(),cc2=new T.Color();let count=0,attempt=0;
 function groundHeight(x,z){
  if(Math.abs(z-zBridge)<=tw*.5+1){
   if(x>=left&&x<=right)return deckY;
   if(x>=73&&x<left)return 1+19*(x-73)/(left-73);
   if(x>right&&x<=1100)return 20-19*(x-right)/(1100-right)
  }
  let h=0;
  for(const m of mountainSurfaces){const u=(x-m.cx)/m.w+.5,v=(z-m.cz)/m.d+.5;if(u<0||u>1||v<0||v>1)continue;
   const ux=u*m.N,vz=v*m.N,i=Math.min(m.N-1,Math.floor(ux)),j=Math.min(m.N-1,Math.floor(vz)),a=ux-i,b=vz-j,k=j*(m.N+1)+i;
   const s00=m.p.getY(k),s10=m.p.getY(k+1),s01=m.p.getY(k+m.N+1),s11=m.p.getY(k+m.N+2);
   h=Math.max(h,(s00*(1-a)+s10*a)*(1-b)+(s01*(1-a)+s11*a)*b-.24)
  }
  return h
 }
 function roadClear(x,z){
  for(const [ax,az,bx,bz,w] of roadSegments){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-ax-t*dx,z-az-t*dz)<w)return false}return true
 }
 function sampleForest(){
  // Independent foliage clusters, separated from the roads, museum buildings and bridge.
  let x=-1040+rng()*1060,z=-875+rng()*1480;
  if(x>-148&&z>-154&&z<153)return null;
  if(x>-760&&x<-128&&z>-700&&z<-160)return null;
  if(x>-206&&Math.abs(z-355)<32)return null;
  if(x>-670&&x<-176&&Math.abs(z-355)<19)return null;
  if(!roadClear(x,z))return null;
  // Keep patches of meadow and natural clearings.
  const woodland=.64+.20*Math.sin(x*.017+Math.sin(z*.014)*2)+.12*Math.cos(z*.024-x*.008);
  if(rng()>woodland)return null;
  const h=groundHeight(x,z);
  if(h>61||h>20&&rng()>.47)return null;return [x,z,h]
 }
 while(count<treeTarget&&attempt++<35000){const point=sampleForest();if(!point)continue;let [x,z,h]=point;
  const scale=.58+rng()*1.35,lean=(rng()-.5)*.045;
  dummy.rotation.set(lean,rng()*Math.PI*2,lean);dummy.scale.setScalar(scale);
  dummy.position.set(x,h+1.85*scale,z);dummy.updateMatrix();trunk.setMatrixAt(count,dummy.matrix);
  dummy.position.y=h+4.4*scale;dummy.updateMatrix();crown.setMatrixAt(count,dummy.matrix);
  dummy.position.y=h+6.7*scale;dummy.updateMatrix();crown2.setMatrixAt(count,dummy.matrix);
  dummy.position.y=h+8.65*scale;dummy.updateMatrix();crown3.setMatrixAt(count,dummy.matrix);
  cc1.setHSL(.27+rng()*.075,.29+rng()*.21,.29+rng()*.17);cc2.copy(cc1).multiplyScalar(1.16);crown.setColorAt(count,cc1);crown2.setColorAt(count,cc2);cc2.multiplyScalar(1.12);crown3.setColorAt(count,cc2);count++
 }
 for(const inst of [trunk,crown,crown2,crown3]){inst.count=count;inst.computeBoundingSphere();outdoors.add(inst)}
 // Shrubs in the forest understory. Their geometry is shared by every copy.
 const scrub=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat(0x6c875a),1600);let shrubCount=0;
 for(let i=0;i<7000&&shrubCount<1600;i++){const point=sampleForest();if(!point)continue;const [x,z,h]=point;
  dummy.position.set(x,h+.8,z);dummy.scale.set(.9+rng()*1.8,.4+rng()*.7,.9+rng()*1.8);dummy.rotation.set(0,rng()*6.28,0);dummy.updateMatrix();scrub.setMatrixAt(shrubCount++,dummy.matrix)
 }
 scrub.count=shrubCount;scrub.computeBoundingSphere();outdoors.add(scrub);
 // Scenic roadway portal and lit arcade tunnel under the mountain, visual only.
 function tunnelRing(x,r=9){
  const points=[];for(let i=0;i<=24;i++){const a=Math.PI*i/24;points.push([x,4+r*Math.sin(a),355+r*Math.cos(a)])}curve(outdoors,points,.58,0x8b9b97,30);for(const q of [-1,1])box(outdoors,x,2.1,355+q*r,.7,4.2,1.15,0x8b9b97);
 }
 const shell=new T.Shape();shell.moveTo(-10,0);shell.lineTo(-10,4);shell.absellipse(0,4,10,10,Math.PI,0,true);shell.lineTo(10,0);shell.lineTo(9,0);shell.lineTo(9,4);shell.absellipse(0,4,9,9,0,Math.PI,false);shell.lineTo(-9,0);shell.closePath();
 const tube=new T.Mesh(new T.ExtrudeGeometry(shell,{depth:454,bevelEnabled:false,curveSegments:28}),new T.MeshStandardMaterial({color:0x46535b,roughness:.91,side:T.DoubleSide}));tube.rotation.y=Math.PI/2;tube.position.set(-655,0,355);outdoors.add(tube);
 slab(outdoors,-429,355,453,16,road,.067);for(const q of [-1,1]){box(outdoors,-429,.18,355+q*7.7,452,.26,.65,0x87938d);for(let x=-635;x<-217;x+=28){box(outdoors,x,2.4,355+q*8.52,3.2,1.45,.2,0x859b9f);box(outdoors,x,2.7,355+q*8.37,2.7,.35,.05,glow(0xc1e4d8))}}for(let x=-650;x<-205;x+=14){tunnelRing(x,9);box(outdoors,x,12.7,355,3.2,.12,.32,glow(0xf5dfab));box(outdoors,x,.09,355,8,.03,.22,0xd9ccab)}
 for(const x of [-653,-203]){tunnelRing(x,10.8);for(const z of [343,367])box(outdoors,x,4.5,z,3.4,9,4,0x828d85);box(outdoors,x,15.1,355,4,1.4,22,0x89958f);panel(outdoors,'ECHO ROAD',x+2.2,16.4,355,20,Math.PI/2)}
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
 const ends=new T.Shape();ends.moveTo(-100,-1);ends.lineTo(-100,15);ends.absellipse(0,15,100,40,Math.PI,0,true);ends.lineTo(100,-1);ends.closePath();for(const z of [-91,92]){const end=new T.Mesh(new T.ShapeGeometry(ends,35),new T.MeshStandardMaterial({color:0x697571,roughness:1,side:T.DoubleSide}));end.position.z=z;cavern.add(end)}
 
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
 {label:'نمای کوهستان و جنگل',pos:[572,168,720],look:[590,42,380]},
 {label:'نمای ورودی تونل',pos:[-106,180,646],look:[-410,45,355]},
 {label:'نمای داخل تونل',pos:[-150,10,366],look:[-213,8,355]},
 {label:'شهر زیرزمینی تخیلی',pos:[-226,5,355],look:[-420,4,355]},
 {label:'بازگشت به پل',inside:true,pos:[5,37,76],look:[0,8,0]}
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
  if(walk.inside){const v=camera.position.clone().sub(cavern.position);v.x=Math.max(-94,Math.min(94,v.x));v.z=Math.max(-72,Math.min(72,v.z));const blocked=[[-66,-51,13],[66,-51,13],[-66,5,15],[66,5,15],[-65,51,14],[65,51,14],[0,-64,14],[-31,8,14],[31,8,14],[0,-41,14]];if(blocked.some(([x,z,r])=>Math.hypot(v.x-x,v.z-z)<r))camera.position.copy(old);else camera.position.copy(cavern.position).add(v)}
  else {camera.position.x=Math.max(-644,Math.min(-211,camera.position.x));camera.position.z=Math.max(348,Math.min(362,camera.position.z))}
  walkAim(camera);return true
 }
 function stopWalk(){walk=null}
 function status(){return {trees:count,mountains:4,bridge:true,tunnel:true,buildings,sculptures:0,shrubs:shrubCount,exhibitsReady,exhibitsFailed,views:views.length,walking:!!walk}}
 return {outdoors,cavern,views,aim,status,beginWalk,turn,walkStep,stopWalk,load:loadExhibits,setNight,groundHeight,surfaceHeight:groundHeight,roadPaths};
}
