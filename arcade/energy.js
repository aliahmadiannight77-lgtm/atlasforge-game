// Fictional coastal parks. Local coordinates share one visitor avenue at x=0.
export const parks=[
 ['mist','مهتاب','LUNA',305,'⚛'],
 ['sunvale','آفتاب','SOLIS',-115,'☀'],
 ['ember','اخگر','EMBER',-535,'ϟ']
];
const origin=1540,pi=Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
function ground(x,z){
 if(Math.abs(x-130)<=10)return Math.abs(z)>175?-.8:.02;
 if(Math.abs(z-112)<10&&x>100&&x<130)return .02;
 const edge=clamp(Math.max((Math.abs(x)-112)/53,(Math.abs(z)-126)/64));
 const hills=clamp((-z-105)/36)*(.5+.5*Math.sin(.071*x+.9*Math.sin(z*.15)));
 const shore=clamp((edge-.7)/.3);
 return .02+edge*(1-shore)*(hills*15+1.2*Math.sin(x*.1+z*.09)+2)-shore*(1.5+.8*Math.sin(z*.14+x*.19))
}
// Sample exactly the same triangles as the five-unit ground grid.
export function parkSurface(X,Z){
 const x=X-origin;
 if(Math.abs(x-130)<=9&&Z>=-690&&Z<=495)return .09;
 if(Math.abs(x)>=165)return null;
 for(const [,,,center] of parks){
  const z=Z-center;if(Math.abs(z)>=190)continue;
  const a=Math.floor(x/5)*5,b=Math.floor(z/5)*5,u=(x-a)/5,v=(z-b)/5;
  const h=ground(a,b),r=ground(a+5,b),s=ground(a,b+5),t=ground(a+5,b+5);
  const y=u+v<=1?h+(r-h)*u+(s-h)*v:t+(s-t)*(1-u)+(r-t)*(1-v);
  return y<-.45?null:y
 }
 return null
}
export function createParks(T,{outdoors,walkColliders,batchBox,panel}){
 let seed=7081;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function texture(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.fillStyle={stone:'#cccbc4',metal:'#a0afb6',grass:'#869560',solar:'#173e69'}[kind];c.fillRect(0,0,256,256);
  for(let i=0;i<16000;i++){
   c.fillStyle=rng()<.5?'#ffffff18':'#15191620';
   c.fillRect(rng()*256,rng()*256,kind==='metal'?1:2,kind==='metal'?13:2)
  }
  if(kind==='solar'){
   const grad=c.createLinearGradient(0,0,190,256);grad.addColorStop(0,'#10345a');grad.addColorStop(.55,'#4677a3');grad.addColorStop(1,'#0f2651');c.fillStyle=grad;c.fillRect(0,0,256,256)
  }
  if(kind!=='grass')for(let i=0;i<256;i+=kind==='solar'?16:64){
   c.fillStyle=kind==='solar'?'#bde3f299':'#33333345';c.fillRect(0,i,256,1);c.fillRect(i,0,1,256);
   if(kind==='solar'&&i%64===0){c.fillStyle='#e0edfc';c.fillRect(i,0,2,256)}
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const n={grass:16,metal:3,stone:4,solar:2}[kind];map.repeat.set(n,kind==='solar'?1:n);
  return map
 }
 const material=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
 const concrete=material(0xffffff,{map:texture('stone'),side:T.DoubleSide}),
 steel=material(0xffffff,{map:texture('metal'),metalness:.43,roughness:.43}),
 lawn=material(0xffffff,{map:texture('grass'),vertexColors:true}),
 glass=material(0x244665,{metalness:.32,roughness:.18,emissive:0xffbe73}),
 pv=material(0xffffff,{map:texture('solar'),metalness:.27,roughness:.2}),
 lamp=material(0xffecb0,{emissive:0xffaa48}),dark=material(0x33434c),
 white=material(0xe9e7d8),red=material(0xbf4a31),teal=material(0x168785),
 path=material(0xb9b5a7),shade=material(0x506044),paint=material(0xffcf66);
 const cube=new T.BoxGeometry(1,1,1),trees=new T.IcosahedronGeometry(1,1);
 const groups=[],clouds=[],panels=[];
 const mist=document.createElement('canvas');mist.width=mist.height=64;
 const ctx=mist.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
 gradient.addColorStop(0,'#ffffffcd');gradient.addColorStop(1,'#ffffff00');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const puff=new T.CanvasTexture(mist);
 const lightPool=new T.MeshBasicMaterial({color:0xffbc61,map:puff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const halo=new T.SpriteMaterial({map:puff,color:0xffca74,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const occlusion=new T.MeshBasicMaterial({color:0x131f29,transparent:true,opacity:.34,depthWrite:false});
 const paving=material(0xb7b9bb,{map:texture('stone')});
 const bush=material(0x487041);
 // A shared sky reflection on the glass above each cell. The sun adds a moving glint.
 pv.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 reflected=reflect(-normalize(vViewPosition),normal);
   vec3 worldRay=inverseTransformDirection(reflected,viewMatrix);
   float fresnel=pow(1.0-max(dot(normalize(vViewPosition),normal),0.0),3.0);
   outgoingLight+=vec3(.24,.48,.78)*(.06+.48*fresnel)*smoothstep(-.1,.35,worldRay.y)*ambientLightColor.r;
   #include <opaque_fragment>`)
 };
 for(const [id,,name,cz] of parks){
  const g=new T.Group(),detail=new T.Group();g.name=name;g.position.set(origin,0,cz);outdoors.add(g);g.add(detail);
  groups.push({g,detail,cz});
  const box=(x,y,z,w,h,d,m,parent=g)=>batchBox(parent,x,y,z,w,h,d,m);
  function solid(x,z,w,d){walkColliders.push({minX:origin+x-w/2,maxX:origin+x+w/2,minZ:cz+z-d/2,maxZ:cz+z+d/2})}
  const shadows=[],pools=[];
  function pad(x,z,w,d){
   box(x,.028,z,w,.04,d,paving);
   shadows.push([x+1.8,z-1.6,w+3,d+3])
  }
  function round(x,z,radius){walkColliders.push({x:origin+x,z:cz+z,radius})}
  function mesh(geo,m,x,y,z){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o
  }
  const cyl=(x,y,z,r,h,m,top=r)=>mesh(new T.CylinderGeometry(top,r,h,32),m,x,y,z);
  const terrain=new T.PlaneGeometry(330,380,66,76);terrain.rotateX(-pi/2);
  const pos=terrain.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=ground(x,z);pos.setY(i,y);
   const k=.82+.1*Math.sin(x*.14+z*.05)+rng()*.14;colors.push(k,k,y<0?1.3:k)
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();mesh(terrain,lawn,0,0,0);
  // Asphalt, continuous sidewalks, bridge fascias and lane markings.
  const start=id==='ember'?-155:-210,end=id==='mist'?190:210,mid=(start+end)/2;
  box(130,-.47,mid,18,1.1,end-start,dark);
  if(id==='ember'){
   cyl(130,.04,-147,10,.08,dark);
   for(let i=-2;i<=2;i++)box(130+i*3,.5,-155,1,1,1,paint);
   for(let i=-2;i<=2;i++)solid(130+i*3,-155,1,1)
  }
  for(const s of [-1,1]){
   box(130+s*7.6,.07,mid,2.8,.13,end-start,path);
   for(const z of [-190,190]){
    if(z<start||z>end)continue;
    box(130+s*9,.56,z,.26,1.3,40,steel);solid(130+s*9,z,.26,40)
   }
  }
  for(let z=start+6;z<end;z+=10)box(130,.095,z,.19,.02,5,white);
  box(10,.055,112,222,.06,14,dark);
  box(122,.055,112,16,.06,14,dark);
  for(let x=-95;x<120;x+=9)box(x,.1,112,4,.02,.2,paint);
  box(0,.065,10,10,.08,189,path);box(0,.065,95,205,.08,5,path);
  for(let i=-4;i<=4;i+=2)box(i,.1,112,1,.02,13,white);
  for(const s of [-1,1])for(let z=-75;z<102;z+=24){
   box(s*6,2.35,z,.2,4.7,.2,dark);box(s*6,4.7,z,.55,.85,.55,lamp);round(s*6,z,.2)
  }
  for(const s of [-1,1]){
   box(5*s,.12,5,.22,.18,179,white);
   for(let z=-75;z<102;z+=24){
    pools.push([5*s,z,16,17]);
    const glow=new T.Sprite(halo);glow.scale.setScalar(5);glow.position.set(6*s,4.8,z);detail.add(glow);
    box(8*s,.3,z,2.4,.6,10,concrete);solid(8*s,z,2.4,10);
    for(let q=-4;q<=4;q+=2)box(8*s,.83,z+q,2.1,.55+rng()*.38,2,bush,detail)
   }
  }
  for(let z=-140;z<165;z+=30){
   box(120,4,z,.25,8,.25,dark);round(120,z,.27);
   box(121,8,z,2.5,.18,.3,steel);box(122,7.86,z,1.25,.25,.65,lamp);
   pools.push([125,z,16,23])
  }
  // Visitor loop with pedestrian crossings to the road and parking bays.
  for(const x of [-108,110]){
   box(x,.056,0,5,.06,224,path);
   for(let j=-3;j<4;j++)box(x+j*.63,.1,112,.35,.015,13,white)
  }
  box(0,.06,-117,224,.06,5,path);
  box(0,.06,-101,10,.06,35,path);
  const accent=id==='mist'?teal:id==='ember'?red:paint;
  box(-19,2.6,101,24,5.2,.8,dark);box(-31.5,2.6,101,1,5.2,.8,accent);solid(-19.5,101,25,.8);
  panel(g,name+'   /   '+({mist:'ATOMIC',sunvale:'SOLAR',ember:'COMBINED CYCLE'})[id],-19,2.65,101.45,20);
  function hall(x,z,w,h,d,m){
   pad(x,z,w+6,d+6);
   const front=z+d/2;
   box(x/2,.061,front+5,Math.abs(x),.053,4,path);
   solid(x,z,w,d);box(x,h/2,z,w,h,d,m);
   box(x,h,z,w+.6,.8,d+.6,dark);box(x,h-1.6,z,w+.2,1.5,d+.2,accent);
   for(let y=3;y<h-3;y+=4)box(x,y,z,w+.15,1.85,d+.16,glass);
   for(let a=-w/2+1;a<w/2;a+=4)box(x+a,h/2,z+d/2,.32,h,.48,steel,detail);
   box(x,2,z+d/2+.15,5,4,.32,dark);box(x,4.4,z+d/2+1,8,.35,2.6,accent);
   for(let a=-w/3;a<=w/3;a+=9)box(x+a,h+1,z,5,1.6,4,steel,detail)
  }
  function vapor(x,y,z,scale){
   for(let i=0;i<12;i++){
    const o=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false}));
    g.add(o);clouds.push({o,x,y,z,scale,i})
   }
  }
  function cooling(x,z,h,r){
   pad(x,z,r*2+3,r*2+3);
   const profile=Array.from({length:21},(_,i)=>new T.Vector2(r*(.56+.87*(i/20-.71)**2),h*i/20));
   mesh(new T.LatheGeometry(profile,48),concrete,x,0,z);round(x,z,r+1);
   cyl(x,3,z,r+1,6,dark);cyl(x,h,z,r*.65,1.6,accent);
   cyl(x,h+.83,z,r*.61,.1,dark);
   for(let j=0;j<32;j++)box(x+r*Math.sin(j*pi/16),3,z+r*Math.cos(j*pi/16),1.5,6.5,1.5,concrete,detail);
   vapor(x,h,z,r*1.45)
  }
  if(id==='mist'){
   cooling(-70,-60,102,35);cooling(51,-87,84,29);
   for(const [x,z,r] of [[-52,20,24],[52,-10,29]]){
    pad(x,z,2*r+4,2*r+4);round(x,z,r+.4);cyl(x,10,z,r,20,white);
    mesh(new T.SphereGeometry(r,36,16,0,2*pi,0,pi/2),steel,x,20,z);
    for(const y of [4,17,20])cyl(x,y,z,r+.4,1,teal)
   }
   hall(54,54,62,16,27,concrete);
   box(-86,.05,97,9,.05,29,dark);
   box(-56,.05,70,82,.05,31,dark);
   for(let j=0;j<21;j++){
    const x=-94+j*3.8;box(x,.09,64,.13,.02,8,white);
    if(j%3===0){box(x+1.8,.64,64,2,1.16,4.7,j%2?red:steel);box(x+1.8,1.45,64,1.9,.71,2.9,glass);solid(x+1.8,64,2,4.7)}
   }
  }else if(id==='ember'){
   for(const [x,z,h] of [[-86,-77,101],[-57,-77,87],[-28,-77,73]]){
    pad(x,z,21,21);round(x,z,7);
    for(let i=0;i<10;i++)cyl(x,(i+.5)*h/10,z,7-i*.35,h/10,i<6?steel:i%2?red:white,6.65-i*.35);
    for(const y of [.48,.81,.97])cyl(x,h*y,z,8-y*3.5,1,dark);
    vapor(x,h,z,16)
   }
   hall(-57,-6,88,29,53,steel);hall(55,-43,76,37,66,concrete);
   hall(-57,59,63,13,23,white);
   for(const x of [28,58,88]){
    pad(x,32,25,25);round(x,32,11.3);cyl(x,10,32,11,20,steel);cyl(x,21,32,11,2,white,7);
    for(const y of [3,16,19])cyl(x,y,32,11.3,.9,red)
   }
   for(let j=0;j<6;j++)box(58,5+j*1.6,54,86,.9,.9,j%2?steel:red);
   for(const x of [16,44,72,100]){box(x,7,54,1,14,1,dark);solid(x,54,1,1)}
   cooling(84,-112,55,18)
  }else{
   hall(64,75,42,9,18,white);
   box(-56,.058,85,98,.045,7,path);
   for(const x of [-30,-54,-78]){
    box(x,1.6,75,11,3.2,5,white);box(x,3.4,75,12,.4,6,paint);
    box(x,1.6,77.54,7,2,.09,dark);solid(x,75,11,5)
   }
   const rows=[];
   for(const sign of [-1,1])for(let j=0;j<18;j++){
    const z=-111+j*11;
    if(z>56)continue;
    for(let i=0;i<8;i++){
     const x=sign*(17+i*12);
     rows.push([x,z]);box(x,1.56,z,.36,3.1,.44,steel);solid(x,z,11.7,5.9);
     box(x,.049,z-1,11.7,.018,5.6,shade);box(x,2.8,z,6,.2,.25,steel,detail)
    }
   }
   for(const [geo,m,dy] of [[new T.BoxGeometry(11.75,.22,6),steel,0],[new T.BoxGeometry(11.5,.06,5.78),pv,.14]]){
    const o=new T.InstancedMesh(geo,m,rows.length);o.castShadow=true;g.add(o);panels.push({o,rows,dy})
   }
  }
  for(const [list,m] of [[pools,lightPool],[shadows,occlusion]]){
   if(!list.length)continue;
   const o=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),m,list.length);
   list.forEach(([x,z,w,d],i)=>o.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,m===lightPool?.16:.052,z)));
   g.add(o)
  }
  // Windbreaks share two draw calls per island.
  const grove=[];
  for(let j=0;j<255;j++){
   const x=j%2?-120-rng()*24:-106+rng()*210,z=j%2?-140+rng()*270:127+rng()*20;
   if(Math.abs(x)<7)continue;
   const y=parkSurface(x+origin,z+cz)??0;grove.push([x,y,z,3+rng()*4]);round(x,z,.37)
  }
  for(const crown of [true,false]){
   const o=new T.InstancedMesh(crown?trees:cube,material(crown?0x558653:0x725846),grove.length);
   grove.forEach(([x,y,z,h],i)=>{
    o.setMatrixAt(i,new T.Matrix4().makeScale(crown?h*.5:.55,h,crown?h*.49:.55).setPosition(x,y+h*(crown?.95:.44),z));
    if(crown)o.setColorAt(i,new T.Color().setScalar(.55+rng()*.7))
   });g.add(o)
  }
 }
 let elapsed=0,lastTilt=Infinity;
 function update(dt,x,z,ws={},overview=false){
  elapsed+=dt;
  for(const {g,detail,cz} of groups){
   const d=Math.hypot(x-origin,z-cz);g.visible=overview||d<1160;detail.visible=d<360&&!overview
  }
  const night=ws?.night??0,day=ws?.sun??1;
  lightPool.opacity=night*.66;halo.opacity=night*.8;occlusion.opacity=.12+.22*day;
  lamp.emissiveIntensity=.18+night*2;glass.emissiveIntensity=.015+night*.85;
  const angle=ws?.sunDirection?.[0]??0,tilt=.24+.27*Math.abs(angle)*day+.25*night;
  pv.color.setRGB(.72+.28*Math.abs(angle),.88,1);
  if(Math.abs(lastTilt-tilt)>.001){
   for(const {o,rows,dy} of panels){
    const matrix=new T.Matrix4().makeRotationX(tilt);
    rows.forEach(([x,z],i)=>o.setMatrixAt(i,matrix.setPosition(x,3.1+dy,z)));
    o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()
   }
   lastTilt=tilt
  }
  for(const {o,x,y,z,scale,i} of clouds){
   if(!o.parent.visible)continue;
   const u=(elapsed*.052+i/12)%1;
   o.position.set(x+scale*u*u*1.9,y+scale*u*1.8,z+Math.cos(i)*scale*.13);
   o.scale.setScalar(scale*(.78+u*1.4));o.material.opacity=.44*(1-u)
  }
 }
 update(0,0,0);
 return {update}
}
