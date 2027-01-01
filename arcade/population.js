// Decorative civilian city life: compact original low-poly pedestrians and
// cars. Paths are stylized game scenery, not a real-world traffic model.
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mod=(a,b)=>((a%b)+b)%b;
function seeded(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
export function cityLoop(points,radius=3){
 // Small quadratic turns avoid instantaneous right-angle changes in heading.
 const nodes=[];for(let i=0;i<points.length;i++){
  const a=points[(i+points.length-1)%points.length],b=points[i],c=points[(i+1)%points.length];
  const ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(radius,ab*.22,bc*.22);
  const p=[b[0]+(a[0]-b[0])*r/ab,b[1]+(a[1]-b[1])*r/ab],q=[b[0]+(c[0]-b[0])*r/bc,b[1]+(c[1]-b[1])*r/bc];
  for(let j=0;j<=5;j++){const t=j/5,u=1-t;nodes.push([u*u*p[0]+2*u*t*b[0]+t*t*q[0],u*u*p[1]+2*u*t*b[1]+t*t*q[1]])}
 }
 const cumulative=[0];for(let i=0;i<nodes.length;i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];cumulative.push(cumulative[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 return {nodes,cumulative,length:cumulative[cumulative.length-1]};
}
export function sampleCityLoop(route,distance,out={}){
 const s=mod(distance,route.length),len=route.nodes.length;let lo=0,hi=len-1;
 while(lo<hi){const m=(lo+hi)>>1;if(route.cumulative[m+1]<=s)lo=m+1;else hi=m}
 const k=lo,a=route.nodes[k],b=route.nodes[(k+1)%len],f=(s-route.cumulative[k])/(route.cumulative[k+1]-route.cumulative[k]||1);
 out.x=a[0]+(b[0]-a[0])*f;out.z=a[1]+(b[1]-a[1])*f;out.yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);return out;
}
export function createPopulation(T,sharedModels){
 const group=new T.Group();group.name='Prism City / civilian population';
 const rand=seeded(0xc17a),random=(a,b)=>a+rand()*(b-a);
 // A separate scene group, so resetting the mission geometry does not destroy
 // the civilian population. Tiny lightweight parts are GPU-instanced.
 const std=(c,rough=.78,metal=.04)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
 const unitBox=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,10,7),shortCylinder=new T.CylinderGeometry(1,1,1,8);
 const bodyGeo=new T.CapsuleGeometry(.5,.28,4,8);
 // Rounded corner coachwork, with a separate trapezoidal glasshouse.
 const outline=new T.Shape(),rr=.105;
 outline.moveTo(-.5+rr,-.5);outline.lineTo(.5-rr,-.5);outline.quadraticCurveTo(.5,-.5,.5,-.5+rr);outline.lineTo(.5,.5-rr);outline.quadraticCurveTo(.5,.5,.5-rr,.5);outline.lineTo(-.5+rr,.5);outline.quadraticCurveTo(-.5,.5,-.5,.5-rr);outline.lineTo(-.5,-.5+rr);outline.quadraticCurveTo(-.5,-.5,-.5+rr,-.5);
 const carBodyGeo=new T.ExtrudeGeometry(outline,{depth:.72,bevelEnabled:true,bevelThickness:.14,bevelSize:.045,bevelSegments:2,curveSegments:4});carBodyGeo.translate(0,0,-.36);carBodyGeo.rotateX(-Math.PI/2);carBodyGeo.scale(.91,1,.92);carBodyGeo.computeVertexNormals();
 const cabinVerts=[-.5,-.5,-.5,.5,-.5,-.5,.5,-.5,.5,-.5,-.5,.5,-.44,.5,-.36,.44,.5,-.36,.44,.5,.28,-.44,.5,.28];
 const cabinFaces=[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,6,4,6,7,0,3,2,0,2,1];const cabinGeo=new T.BufferGeometry();cabinGeo.setAttribute('position',new T.Float32BufferAttribute(cabinVerts,3));for(let i=0;i<cabinFaces.length;i+=3){const tmp=cabinFaces[i+1];cabinFaces[i+1]=cabinFaces[i+2];cabinFaces[i+2]=tmp}cabinGeo.setIndex(cabinFaces);cabinGeo.computeVertexNormals();
 const clothMat=std(0xffffff,.91),skinMat=std(0xffffff,.86),bodyMat=std(0xffffff,.47,.15),glassMat=std(0x254a60,.23,.18),rubberMat=std(0x242a2e,.98),shoeMat=std(0x36404b,.92),metalMat=std(0xabb9bc,.4,.42),hairMat=std(0xffffff,.94);
 const headlightMat=new T.MeshStandardMaterial({color:0xffecc1,emissive:0xffe4b0,emissiveIntensity:.10,roughness:.35});
 const tailMat=new T.MeshStandardMaterial({color:0xa83c37,emissive:0xff4637,emissiveIntensity:.12,roughness:.5});
 const stopMat=new T.MeshStandardMaterial({color:0xe44536,emissive:0xff4537,emissiveIntensity:.65,roughness:.4});
 const lampRed=new T.MeshBasicMaterial({color:0x4a2226}),lampGreen=new T.MeshBasicMaterial({color:0x1f4330}),lampAmber=new T.MeshBasicMaterial({color:0x44362a});
 const lampRedOn=new T.MeshBasicMaterial({color:0xff473f}),lampGreenOn=new T.MeshBasicMaterial({color:0x6ef293}),lampAmberOn=new T.MeshBasicMaterial({color:0xffc75e});
 const carRoutes=[
 cityLoop([[-45.6,-44.7],[-3.4,-44.7],[-3.4,-3.6],[-45.6,-3.6]],3.1),
 cityLoop([[3.4,-44.7],[45.6,-44.7],[45.6,-3.6],[3.4,-3.6]],3.1),
 cityLoop([[-45.6,3.6],[-3.4,3.6],[-3.4,44.7],[-45.6,44.7]],3.1),
 cityLoop([[3.4,3.6],[45.6,3.6],[45.6,44.7],[3.4,44.7]],3.1),
 cityLoop([[-50.4,-49.3],[-50.4,49.3],[50.4,49.3],[50.4,-49.3]],3.1)
 ];
 carRoutes.push(cityLoop([[1133,593],[1667,593],[1667,815],[1133,815]],8));
 const walkRoutes=[cityLoop([[1013,517],[1090,517],[1090,575],[1013,575]],3)];
 for(const sx of [-1,1])for(const sz of [-1,1])walkRoutes.push(cityLoop([[sx*10.25,sz*10.25],[sx*41.9,sz*10.25],[sx*41.9,sz*40.9],[sx*10.25,sz*40.9]],1.1));
 // These promenade loops extend into the outer city and leave the existing
 // central roadway clear. Small curb pads are additional decorative paths.
 for(const sx of [-1,1]){walkRoutes.push(cityLoop([[sx*10.25,-91],[sx*10.25,-55],[sx*11.75,-55],[sx*11.75,-91]],.65));walkRoutes.push(cityLoop([[sx*10.25,55],[sx*10.25,91],[sx*11.75,91],[sx*11.75,55]],.65))}
 const crossingRoutes=[cityLoop([[-10.25,53],[10.25,53],[10.25,54.4],[-10.25,54.4]],.45),cityLoop([[-10.25,-53],[10.25,-53],[10.25,-54.4],[-10.25,-54.4]],.45)];
 const people=[],cars=[];
 for(let r=0;r<walkRoutes.length;r++){const route=walkRoutes[r],count=r<4?5:3;for(let i=0;i<count;i++)people.push({route,s:route.length*(i+.12)/count,initial:route.length*(i+.12)/count,rate:random(.94,1.48),height:random(.93,1.08),phase:rand()*TAU,shirt:[0x5e8296,0x9c715d,0x648577,0x887993,0xc0a67c,0x505e72,0x90a39f,0x8f6250][Math.floor(rand()*8)],pants:[0x334552,0x47534d,0x565665,0x51514b][Math.floor(rand()*4)],skin:[0xdab298,0xb58268,0xe5c8a8,0x9b7059,0xc89b7b][Math.floor(rand()*5)],hair:[0x4e3f35,0x2c2a27,0x726048,0x967c5a][Math.floor(rand()*4)],crossing:false,p:{},waiting:false})}
 for(let r=0;r<crossingRoutes.length;r++){const route=crossingRoutes[r];for(let i=0;i<2;i++)people.push({route,s:i*route.length/2+2,initial:i*route.length/2+2,rate:random(1.03,1.22),height:random(.96,1.04),phase:i*Math.PI,shirt:i?0x9b6857:0x728fa3,pants:0x424d58,skin:i?0xb68e79:0xd9b69a,hair:0x4a352f,crossing:true,p:{},waiting:false})}
 for(let r=0;r<carRoutes.length;r++){const route=carRoutes[r],count=r<4?3:5;for(let i=0;i<count;i++){const p=route.length*(i+.19+r*.047)/count;cars.push({route,s:p,initial:p,rate:random(5.0,8.3),speed:0,color:[0xbdced2,0x386675,0x919e9a,0x8d6751,0xd5d9d7,0x40566c,0x73928b,0x9b6463][(r*3+i)%8],van:(r*3+i)%6===2,pose:{},candidate:{},wait:false})}}
 for(const person of people)person.initialPhase=person.phase;
 const n=people.length,m=cars.length;
 const dummy=new T.Object3D(),tmpA=new T.Vector3(),tmpB=new T.Vector3(),axis=new T.Vector3(0,1,0),qRot=new T.Quaternion();
 const colorTmp=new T.Color();
 function batch(geo,mat,count,name){const mesh=new T.InstancedMesh(geo,mat,count);mesh.name=name;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),150);mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);return mesh}
 function color(mesh,i,value){mesh.setColorAt(i,colorTmp.set(value))}
 const human={torso:batch(bodyGeo,clothMat,n,'Clothing'),waist:batch(unitBox,clothMat,n,'Waist'),head:batch(sphere,skinMat,n,'Faces'),hair:batch(sphere,hairMat,n,'Hair'),neck:batch(shortCylinder,skinMat,n,'Necks'),arms:batch(shortCylinder,clothMat,n*4,'Moving sleeves'),hands:batch(sphere,skinMat,n*2,'Hands'),legs:batch(shortCylinder,clothMat,n*4,'Walking legs'),feet:batch(unitBox,shoeMat,n*2,'Shoes')};
 const vehicle={body:batch(carBodyGeo,bodyMat,m,'Civilian cars'),hood:batch(carBodyGeo,bodyMat,m,'Bonnet and boot'),cabin:batch(cabinGeo,glassMat,m,'Windows'),roof:batch(unitBox,bodyMat,m,'Roof'),wheel:batch(shortCylinder,rubberMat,m*4,'Rolling tires'),hub:batch(shortCylinder,metalMat,m*4,'Wheel hubs'),headlight:batch(unitBox,headlightMat,m*2,'Headlights'),tail:batch(unitBox,tailMat,m*2,'Tail lights'),brake:batch(unitBox,stopMat,m*2,'Brake lights'),bumper:batch(unitBox,metalMat,m*2,'Bumpers'),mirror:batch(unitBox,bodyMat,m*2,'Door mirrors'),pillar:batch(unitBox,bodyMat,m*2,'Window frames')};
 for(let i=0;i<n;i++){const p=people[i];color(human.torso,i,p.shirt);color(human.waist,i,p.pants);color(human.head,i,p.skin);color(human.hair,i,p.hair);color(human.neck,i,p.skin);for(let j=0;j<4;j++){color(human.arms,i*4+j,p.shirt);color(human.legs,i*4+j,p.pants)}for(let j=0;j<2;j++)color(human.hands,i*2+j,p.skin)}
 for(let i=0;i<m;i++){for(const mesh of [vehicle.body,vehicle.hood,vehicle.roof])color(mesh,i,cars[i].color);for(const mesh of [vehicle.mirror,vehicle.pillar])for(let j=0;j<2;j++)color(mesh,i*2+j,cars[i].color)}
 for(const o of [...Object.values(human),...Object.values(vehicle)])if(o.instanceColor)o.instanceColor.needsUpdate=true;
 // Flat contact shadows soften the low-poly figures without dozens of
 // dynamic shadow-casting lights. Only a single batch per kind.
 const shadowGeo=new T.CircleGeometry(1,14);shadowGeo.rotateX(-Math.PI/2);
 const shade=new T.MeshBasicMaterial({color:0x172c35,transparent:true,opacity:.19,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const peopleShadows=batch(shadowGeo,shade,n,'Pedestrian contact shadows'),carShadows=batch(shadowGeo,shade,m,'Vehicle contact shadows');
 const signals=[],signalSites=[[0,0],[-48,0],[48,0],[0,-47],[0,47]];
 function staticBox(x,y,z,w,h,d,material){const o=new T.Mesh(unitBox,material);o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o);return o}
 const signalPole=std(0x40515b,.8),signalDark=std(0x273941,.7);
 for(const [x,z] of signalSites){
  for(const [sx,sz,vertical] of [[-1,-1,true],[1,1,false]]){
   const xx=x+sx*(x===0?9.65:5.65),zz=z+sz*(z===0?9.65:5.65);
   const pole=staticBox(xx,1.47,zz,.16,2.84,.16,signalPole);pole.userData.walkBlock=true;pole.userData.walkRadius=.13;
   const signal=new T.Group();signal.position.set(xx,2.67,zz);signal.rotation.y=vertical?0:Math.PI/2;group.add(signal);
   const shell=new T.Mesh(unitBox,signalDark);shell.scale.set(.43,.90,.27);signal.add(shell);
   const lamps=[];for(let j=0;j<3;j++){const o=new T.Mesh(sphere,[lampRed,lampAmber,lampGreen][j]);o.position.set(0,.27-j*.26,.16);o.scale.set(.125,.125,.07);signal.add(o);lamps.push(o)}
   signals.push({x,z,vertical,lamps});
  }
 }
 let time=0,visible=true,movingCars=0,waitingCars=0,movingPeople=0,lastNight=false,lastSignals=-1;
 function transform(mesh,i,x,y,z,sx,sy,sz,yaw=0){dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}
 function local(mesh,i,p,x,y,z,sx,sy,sz,extra=0){const a=p.yaw,co=Math.cos(a),si=Math.sin(a);transform(mesh,i,p.x+x*co+z*si,y,p.z-x*si+z*co,sx,sy,sz,a+extra)}
 function point(p,x,y,z,out){const co=Math.cos(p.yaw),si=Math.sin(p.yaw);out.set(p.x+x*co+z*si,y,p.z-x*si+z*co)}
 function segment(mesh,i,p,a,b,r){point(p,a[0],a[1],a[2],tmpA);point(p,b[0],b[1],b[2],tmpB);dummy.position.copy(tmpA).lerp(tmpB,.5);tmpB.sub(tmpA);const l=tmpB.length();dummy.quaternion.setFromUnitVectors(axis,tmpB.normalize());dummy.scale.set(r,l,r);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}
 function wheel(mesh,i,p,x,y,z,r,width,spin){point(p,x,y,z,dummy.position);dummy.rotation.set(0,p.yaw,Math.PI/2,'YXZ');qRot.setFromAxisAngle(axis,spin);dummy.quaternion.multiply(qRot);dummy.scale.set(r,width,r);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}
 function drawPeople(){for(let i=0;i<n;i++){
  const person=people[i],p=person.p,k=person.height,y=person.crossing&&Math.abs(p.x)<9?.027:.105,bob=person.waiting?0:.027*Math.sin(person.phase*2),hip=.82*k+bob,shoulder=1.32*k+bob;
  local(human.torso,i,p,0,y+1.13*k+bob,0,.36*k,.40*k,.22*k);local(human.waist,i,p,0,y+.86*k+bob,0,.30*k,.18*k,.19*k);
  local(human.neck,i,p,0,y+1.42*k+bob,0,.064*k,.13*k,.064*k);local(human.head,i,p,0,y+1.59*k+bob,.014,.142*k,.174*k,.145*k);local(human.hair,i,p,0,y+1.68*k+bob,-.018,.145*k,.095*k,.148*k);
  for(let j=0;j<2;j++){const side=j?1:-1,phase=person.phase+j*Math.PI,step=person.waiting?0:.22*Math.sin(phase),lift=person.waiting?0:Math.max(0,Math.cos(phase))*.13;
   const x=side*.126*k,hy=y+hip,az=step*k,ay=y+(.10+lift)*k,dy=ay-hy,dz=az,D=Math.hypot(dy,dz)||1,L=.39*k,h=Math.sqrt(Math.max(0,L*L-Math.min(D*D*.25,L*L))),ky=(ay+hy)/2+dz/D*h,kz=az*.5-dy/D*h;
   segment(human.legs,i*4+j*2,p,[x,hy,0],[x,ky,kz],.072*k);segment(human.legs,i*4+j*2+1,p,[x,ky,kz],[x,ay,az],.059*k);
   local(human.feet,i*2+j,p,x,Math.max(y+.06*k,ay-.055*k),az+.075*k,.14*k,.10*k,.26*k);
   const sx=side*.232*k,sy=y+shoulder,swing=person.waiting?0:-step*1.14;
   const elbow=[sx+side*.018*k,sy-.235*k,swing*.51*k],hand=[sx+side*.035*k,sy-.438*k,swing*.88*k+.032*k];
   segment(human.arms,i*4+j*2,p,[sx,sy,0],elbow,.059*k);segment(human.arms,i*4+j*2+1,p,elbow,hand,.049*k);
   local(human.hands,i*2+j,p,hand[0],hand[1]-.035*k,hand[2],.056*k,.079*k,.049*k);
  }
  local(peopleShadows,i,p,0,y+.008,0,.30*k,1,.37*k);
 }}
 function drawCars(){for(let i=0;i<m;i++){const c=cars[i],p=c.pose,van=c.van,w=van?1.84:1.72,len=van?4.35:4.06,cy=van?1.18:1.02;
  local(vehicle.body,i,p,0,.62,0,w,.77,len);
  local(vehicle.hood,i,p,0,.94,0,w*.97,.25,len*.95);
  local(vehicle.cabin,i,p,0,cy+.31,-.21,w*.86,van?.69:.58,van?2.51:1.96);
  local(vehicle.roof,i,p,0,cy+(van?.70:.62),-.27,w*.77,.12,van?2.07:1.48);
  for(let j=0;j<4;j++){const x=(j%2?1:-1)*w*.5,z=(j<2?1:-1)*len*.31;wheel(vehicle.wheel,i*4+j,p,x,.39,z,.36,.20,c.s/0.36);wheel(vehicle.hub,i*4+j,p,x+(j%2?1:-1)*.105,.39,z,.205,.022,c.s/.36)}
  for(let j=0;j<2;j++){const x=(j?1:-1)*w*.34;local(vehicle.headlight,i*2+j,p,x,.82,len*.506,.34,.18,.055);local(vehicle.tail,i*2+j,p,x,.84,-len*.506,.31,.18,.058);
   local(vehicle.brake,i*2+j,p,x,c.wait?.84:-8,-len*.517,.31,.18,.055);local(vehicle.bumper,i*2+j,p,0,.50,(j?1:-1)*len*.51,w*.93,.15,.19);const side=j?1:-1;local(vehicle.mirror,i*2+j,p,side*w*.515,1.20,.43,.22,.13,.27);local(vehicle.pillar,i*2+j,p,side*w*.407,cy+.31,-.30,.055,van?.68:.52,.095)}
  local(carShadows,i,p,0,.055,0,w*.64,1,len*.54);
 }}
 function signalsAtTime(){const phase=Math.floor(time/6)%2,b=Math.floor(time*2)%12;if(lastSignals===phase*12+b)return;lastSignals=phase*12+b;const amber=b>=10;
  for(const s of signals){const active=s.vertical===(phase===0);s.lamps[0].material=active?lampRed:lampRedOn;s.lamps[1].material=active&&amber?lampAmberOn:lampAmber;s.lamps[2].material=active&&!amber?lampGreenOn:lampGreen}
 }
 function xyz(player){if(!player)return null;if(Array.isArray(player))return {x:player[0],z:player.length>2?player[2]:player[1]};return Number.isFinite(player.x)&&Number.isFinite(player.z)?player:null}
 function update(dt,playerPosition=null,night=false){
  if(!visible)return false;
  dt=clamp(Number(dt)||0,0,.08);time+=dt;const player=xyz(playerPosition);
  if(lastNight!==Boolean(night)){lastNight=Boolean(night);headlightMat.emissiveIntensity=lastNight?2.5:.10;tailMat.emissiveIntensity=lastNight?1.15:.12}
  // Predict the next position of all walkers and use playful crossing-yield
  // behavior. The paths do not seek the player, nor do they cause damage.
  movingPeople=0;for(const p of people){p.waiting=false;const next=sampleCityLoop(p.route,p.s+p.rate*dt,{});if(p.crossing&&Math.abs(next.x)<9){
    if(cars.some(c=>Math.hypot(next.x-c.pose.x,next.z-c.pose.z)<4.1))p.waiting=true;
   }
   if(player&&Math.hypot(next.x-player.x,next.z-player.z)<.95)p.waiting=true;
   if(!p.waiting){p.s=mod(p.s+p.rate*dt,p.route.length);p.phase+=dt*p.rate*7.4;movingPeople++}
   sampleCityLoop(p.route,p.s,p.p);
  }
  // Cars stay separated on the decorative loop network and softly slow
  // before a crowded bend/nearby pedestrian. The ordered update avoids
  // sudden flips and keeps the repeatable animation deterministic.
  movingCars=0;waitingCars=0;
  for(const c of cars){
   const forward=mod(c.s+c.rate*dt,c.route.length);sampleCityLoop(c.route,forward,c.candidate);
   let allowed=c.rate;
   for(const o of cars){if(o===c)continue;
    if(o.route===c.route){const gap=mod(o.s-c.s,c.route.length);if(gap<11)allowed=Math.min(allowed,Math.max(0,(gap-5.6)*1.15))}
    else{const dist=Math.hypot(c.candidate.x-o.pose.x,c.candidate.z-o.pose.z);if(dist<4.5)allowed=Math.min(allowed,Math.max(0,(dist-3.0)*1.8))}
   }
   for(const p of people){const dist=Math.hypot(c.candidate.x-p.p.x,c.candidate.z-p.p.z);if(dist<4.0)allowed=Math.min(allowed,Math.max(0,(dist-2.4)*2.0))}
   if(player){const dist=Math.hypot(c.candidate.x-player.x,c.candidate.z-player.z);if(dist<4.8)allowed=Math.min(allowed,Math.max(0,(dist-2.8)*1.8))}
   // Tiny optional timed pauses at the marked public intersections.
   const phase=Math.floor(time/6)%2,vertical=Math.abs(Math.cos(c.pose.yaw))>.70;
   if(vertical!==(phase===0))for(const [x,z] of signalSites){const d=Math.hypot(c.pose.x-x,c.pose.z-z),ahead=(x-c.pose.x)*Math.sin(c.pose.yaw)+(z-c.pose.z)*Math.cos(c.pose.yaw);if(d>6.0&&d<10.5&&ahead>2.0)allowed=Math.min(allowed,Math.max(0,(d-7.1)*1.7))}
   c.speed+=(allowed-c.speed)*Math.min(1,dt*(allowed<c.speed?5.5:3.1));
   if(allowed<.06&&c.speed<.1)c.speed=0;c.wait=allowed<c.rate*.58;waitingCars+=c.wait?1:0;movingCars+=c.speed>.12?1:0;
   c.s=mod(c.s+c.speed*dt,c.route.length);sampleCityLoop(c.route,c.s,c.pose);
  }
  drawPeople();drawCars();signalsAtTime();
  for(const mesh of [...Object.values(human),...Object.values(vehicle),peopleShadows,carShadows])mesh.instanceMatrix.needsUpdate=true;return true;
 }
 function setVisible(on){visible=Boolean(on);group.visible=visible;return visible}
 function reset(){time=0;lastSignals=-1;for(const p of people){p.s=p.initial;p.phase=p.initialPhase;p.waiting=false;sampleCityLoop(p.route,p.s,p.p)}for(const c of cars){c.s=c.initial;c.speed=0;c.wait=false;sampleCityLoop(c.route,c.s,c.pose)}const was=visible;visible=true;update(0,null,lastNight);visible=was}
 function status(){return {pedestrians:n,vehicles:m,movingCars,waitingCars,movingPeople,time,visible,signals:signals.length,routeLoops:carRoutes.length+walkRoutes.length+crossingRoutes.length}}
 reset();setVisible(false);
 function blocked(x,z){
  if(!visible)return false;
  return people.some(({p})=>Math.hypot(x-p.x,z-p.z)<.59)||cars.some(({pose:p,van})=>{
   const dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
   return Math.abs(dx*c-dz*s)<(van?1.18:1.12)&&Math.abs(dx*s+dz*c)<(van?2.44:2.3)
  })
 }
 return {blocked,group,update,setVisible,status,reset}
}
