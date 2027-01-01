// Visual-only street furniture for Prism City's fictional civilian grid.
// Coordinates are game-space units, not an engineering traffic simulation.
const vertical=[{at:-48,width:10},{at:0,width:18},{at:48,width:10}];
const horizontal=[{at:-47,width:10},{at:0,width:18},{at:47,width:10}];
const sidewalkWidth=road=>road.width===18?3.5:2.2;
const extent=road=>road.width===18?117.5:110;

export function streetGaps(road,crossing,clearance=0){
 const segments=[];let start=-extent(road);
 for(const cross of crossing){const edge=cross.width/2+clearance;const end=cross.at-edge;if(end>start)segments.push([start,end]);start=cross.at+edge;}
 if(start<extent(road))segments.push([start,extent(road)]);return segments;
}

export function createCityRoads(T,world,asphalt){
 const root=new T.Group();root.name='City streets / sidewalks and signs';world.add(root);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.90,metalness:.02});
 const sidewalk=mat(0xa8aba5),curb=mat(0xb9b9ae),tactile=mat(0xb79a59),edge=mat(0xc2c5bb),white=mat(0xe5e4d9),center=mat(0xd7b86c),joints=mat(0x92958d);
 const gray=mat(0x657780),lightPole=mat(0x879398);
 const scaleMap=(mesh,x,z,w,d)=>{const uv=mesh.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(x+(uv.getX(i)-.5)*w)/128,(-z+(uv.getY(i)-.5)*d)/128);uv.needsUpdate=true};
 function road(x,z,w,d){const g=new T.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);const mesh=new T.Mesh(g,asphalt);scaleMap(mesh,x,z,w,d);mesh.position.set(x,.025,z);mesh.receiveShadow=true;root.add(mesh)}
 // Keep intersections a continuous asphalt surface, without overlapping
 // coplanar planes. Horizontal strips terminate against the vertical ones.
 for(const v of vertical)road(v.at,0,v.width,extent(v)*2);
 for(const h of horizontal)for(const [a,b] of streetGaps(h,vertical))road((a+b)/2,h.at,b-a,h.width);
 const batches=new Map();
 function rect(material,x,z,w,d,y=.043,depth=0){if(w<.02||d<.02)return;const key=material.uuid+'|'+(depth>0?'box':'plane');if(!batches.has(key))batches.set(key,{material,depth,items:[]});batches.get(key).items.push({x,z,w,d,y,depth})}
 const place=(axis,material,across,along,w,d,y,depth)=>axis==='z'?rect(material,across,along,w,d,y,depth):rect(material,along,across,d,w,y,depth);
 function curbs(axis,road,crossings){const half=road.width/2,walk=sidewalkWidth(road);
  for(const side of [-1,1]){
   const edgeAt=road.at+side*half,walkAt=road.at+side*(half+walk/2);
   // The horizontal walkway omits the vertical walkway's corner squares.
   const gaps=axis==='z'?streetGaps(road,crossings):(()=>{const out=[];let s=-extent(road);for(const c of crossings){const margin=c.width/2+sidewalkWidth(c);if(c.at-margin>s)out.push([s,c.at-margin]);s=c.at+margin}if(s<extent(road))out.push([s,extent(road)]);return out})();
   for(const [a,b] of gaps){place(axis,sidewalk,walkAt,(a+b)/2,walk,b-a,.048,.107);for(let p=Math.ceil(a/3.2)*3.2;p<b-.18;p+=3.2)if(p>a+.18)place(axis,joints,walkAt,p,walk-.08,.034,.104);}
   // Curbs are interrupted at the zebra crossings; tactile paving marks ramps.
   for(const [a,b] of streetGaps(road,crossings)){
    let start=a;const cut=[];for(const c of crossings)for(const dir of [-1,1]){const p=c.at+dir*(c.width/2+1.65);if(p>a-1.2&&p<b+1.2)cut.push([Math.max(a,p-1.18),Math.min(b,p+1.18),p])}
    cut.sort((l,r)=>l[0]-r[0]);for(const [l,r,p] of cut){if(l>start)place(axis,curb,edgeAt+side*.1,(start+l)/2,.20,l-start,.075,.135);start=Math.max(start,r);if(p>a&&p<b)place(axis,tactile,edgeAt+side*.48,p,.55,1.65,.109);}
    if(start<b)place(axis,curb,edgeAt+side*.1,(start+b)/2,.20,b-start,.075,.135);
   }
  }
 }
 function paint(axis,road,crossings){const half=road.width/2;
  // Lane paint stops well short of every crossing. No double marks inside junctions.
  for(const [a,b] of streetGaps(road,crossings,4.35)){
   for(let p=Math.ceil((a+1.15)/5.8)*5.8;p<=b-1.15;p+=5.8)place(axis,center,road.at,p,.15,2.3,.045);
   for(const s of [-1,1])place(axis,edge,road.at+s*(half-.35),(a+b)/2,.12,b-a,.044);
  }
  for(const cross of crossings)for(const s of [-1,1]){
   const at=cross.at+s*(cross.width/2+1.65),usable=road.width-.75,n=Math.floor(usable/.95);
   for(let i=0;i<n;i++)place(axis,white,road.at+(i-(n-1)/2)*.95,at,.53,2.10,.049);
   const inbound=axis==='z'?s:-s;
   place(axis,white,road.at+inbound*half/2,cross.at+s*(cross.width/2+3.27),half-.70,.20,.05);
  }
 }
 for(const r of vertical){curbs('z',r,horizontal);paint('z',r,horizontal)}
 for(const r of horizontal){curbs('x',r,vertical);paint('x',r,vertical)}
 const dummy=new T.Object3D();
 for(const {material,depth,items} of batches.values()){
  const geo=depth?new T.BoxGeometry(1,1,1):new T.PlaneGeometry(1,1);if(!depth)geo.rotateX(-Math.PI/2);
  const mesh=new T.InstancedMesh(geo,material,items.length);mesh.name=depth?'Curbs and pavement':'Street markings';mesh.receiveShadow=true;
  items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,depth?p.depth:1,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;root.add(mesh);
 }
 function drawSign(type,text=''){
  const canvas=document.createElement('canvas');canvas.width=type==='direction'?512:256;canvas.height=256;const c=canvas.getContext('2d'),w=canvas.width;
  if(type==='stop'){
   c.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,x=128+121*Math.cos(a),y=128+121*Math.sin(a);i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.fillStyle='#b72726';c.fill();c.strokeStyle='#f5eee2';c.lineWidth=11;c.stroke();c.font='bold 66px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText('STOP',128,130);
  }else if(type==='crossing'){
   c.fillStyle='#286ab0';c.fillRect(6,6,244,244);c.strokeStyle='#f6f5ea';c.lineWidth=9;c.strokeRect(11,11,234,234);c.fillStyle='#f6f5ea';c.beginPath();c.moveTo(128,35);c.lineTo(220,206);c.lineTo(36,206);c.closePath();c.fill();c.strokeStyle='#27323a';c.lineCap='round';c.lineJoin='round';c.lineWidth=14;c.beginPath();c.moveTo(129,103);c.lineTo(120,145);c.lineTo(96,177);c.moveTo(120,145);c.lineTo(151,179);c.moveTo(129,112);c.lineTo(101,128);c.moveTo(129,112);c.lineTo(156,126);c.stroke();c.fillStyle='#27323a';c.beginPath();c.arc(136,83,12,0,Math.PI*2);c.fill();for(let i=0;i<4;i++)c.fillRect(77+i*29,191,16,8);
  }else{
   c.fillStyle='#32685c';c.fillRect(6,6,w-12,244);c.strokeStyle='#e9edf0';c.lineWidth=8;c.strokeRect(12,12,w-24,232);c.fillStyle='#f7f6eb';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial';c.fillText(text,w/2,127);
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
 }
 const maps=new Map();
 function sign(type,label,x,z,yaw){
  const key=type+label;if(!maps.has(key))maps.set(key,drawSign(type,label));const width=type==='direction'?1.62:type==='stop'?.76:.68,height=type==='direction'?.73:width;
  const g=new T.Group();g.name=type==='direction'?'Street direction sign':type==='stop'?'Stop sign':'Pedestrian crossing sign';g.position.set(x,0,z);g.rotation.y=yaw;g.userData.walkBlock=true;g.userData.walkRadius=.15;
  const pole=new T.Mesh(new T.CylinderGeometry(.046,.055,2.22,8),lightPole);pole.position.y=1.16;g.add(pole);
  const base=new T.Mesh(new T.CylinderGeometry(.105,.13,.07,10),gray);base.position.y=.105;g.add(base);
  const face=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:maps.get(key),transparent:true,alphaTest:.38,side:T.DoubleSide}));face.position.set(0,2.17,.055);g.add(face);root.add(g);
 }
 // Little traffic signs on the quieter unsignalized intersections, and
 // crossing/wayfinding signs on main promenades. All are pedestrian-scaled.
 for(const v of vertical)for(const h of horizontal){
  const unsignalized=v.at!==0&&h.at!==0;
  for(const s of [-1,1]){
   if(unsignalized)sign('stop','',v.at+s*(v.width/2+.61),h.at+s*(h.width/2+3.15),s>0?0:Math.PI);
   else if(v.at===0&&h.at!==0)sign('crossing','',v.at+s*(v.width/2+.72),h.at+s*(h.width/2+1.75),s>0?0:Math.PI);
  }
 }
 sign('direction','CENTRE ↑',-11.55,68,Math.PI);sign('direction','PARK →',11.55,-25,0);sign('direction','LIBRARY ←',-11.55,25,Math.PI);
 return root;
}
