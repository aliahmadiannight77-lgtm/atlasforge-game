// Fictional airfield scenery. Purely visual props; no aircraft or weapons operation,
// real-world base planning, placement rules, or operational dimensions.
import {addMuseumSheds} from "./museum-sheds.js";
export function createAirfield(T,sharedModels) {
 const group=new T.Group();group.name='Northwind airfield exhibit';group.position.set(-475,0,-395);group.visible=false;
 const mats=new Map(),rand=(()=>{let s=741;return ()=>((s=(1664525*s+1013904223)>>>0)/4294967296)})();
 const mat=(color,rough=.85,metal=.03)=>{const k=[color,rough,metal].join(',');if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:rough,metalness:metal}));return mats.get(k)};
 const flat=(x,z,w,d,c,y=.03,parent=group)=>{const g=new T.Mesh(new T.PlaneGeometry(w,d),typeof c==='number'?mat(c):c);g.rotation.x=-Math.PI/2;g.position.set(x,y,z);g.receiveShadow=true;parent.add(g);return g};
 const box=(x,y,z,w,h,d,c,parent=group)=>{const g=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c);g.position.set(x,y,z);g.castShadow=true;g.receiveShadow=true;parent.add(g);return g};
 const cylinder=(x,y,z,r,h,c,parent=group)=>{const g=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mat(c));g.position.set(x,y,z);parent.add(g);return g};
 const texture=(base,grit)=>{const ca=document.createElement('canvas');ca.width=ca.height=256;const ctx=ca.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);for(let n=0;n<10000;n++){const q=Math.floor(60+rand()*120);ctx.fillStyle='rgba('+q+','+q+','+q+', '+(rand()*grit)+')';ctx.fillRect(rand()*256,rand()*256,1+rand()*2,1+rand()*2)}const tx=new T.CanvasTexture(ca);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(18,18);tx.colorSpace=T.SRGBColorSpace;return tx};
 const gravel=new T.MeshStandardMaterial({color:0xffffff,map:texture('#989e86',.32),roughness:.99});
 const paved=new T.MeshStandardMaterial({color:0xffffff,map:texture('#8b9596',.35),roughness:.91});
 const asphalt=new T.MeshStandardMaterial({color:0xffffff,map:texture('#41484b',.35),roughness:.94});
 const paths=new T.MeshStandardMaterial({color:0xffffff,map:texture('#b4b5ae',.23),roughness:.92});
 const warmLight=new T.MeshStandardMaterial({color:0xddd7c1,emissive:0xffd69b,emissiveIntensity:.11,roughness:.7});
 const windowMat=new T.MeshStandardMaterial({color:0x568795,metalness:.16,roughness:.19,emissive:0x344d58,emissiveIntensity:.1});
 function setNight(on){warmLight.emissiveIntensity=on?2.7:.11;windowMat.emissiveIntensity=on?.85:.10}
 function ribbon(points,w,m,y=.047){const arr=[],uv=[],idx=[];let total=0;for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/d,nz=(b[0]-a[0])/d;if(i)total+=Math.hypot(points[i][0]-a[0],points[i][1]-a[1]);for(const q of [-1,1]){arr.push(points[i][0]+q*nx*w/2,y,points[i][1]+q*nz*w/2);uv.push(q===-1?0:1,total/20)}if(i){let k=(i-1)*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const mesh=new T.Mesh(g,typeof m==='number'?mat(m):m);mesh.material.side=T.DoubleSide;mesh.receiveShadow=true;group.add(mesh);return mesh}

 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const c=shadowCanvas.getContext('2d'),g=c.createRadialGradient(64,64,5,64,64,62);g.addColorStop(0,'rgba(24,28,30,.43)');g.addColorStop(.55,'rgba(24,28,30,.20)');g.addColorStop(1,'rgba(24,28,30,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const slots=[],scenes=new Map(),library=new Map(),white=0xe0e1dc,ochre=0xc6aa4c;
 let loaded=0,failed=0,manifest=[],promise=null;
 function slot(id,x,z,s,rot=0,parent=group){const holder=new T.Group();holder.position.set(x,.025,z);holder.rotation.y=rot;parent.add(holder);const pad=flat(x,z,s*1.17,s*.83,shadow,.055,parent);slots.push({id,s,holder,pad});return holder}
 function place(entry,obj){const mesh=obj.clone(true),bounds=new T.Box3().setFromObject(mesh),dim=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),s=entry.s/(Math.max(dim.x,dim.y,dim.z)||1);mesh.scale.setScalar(s);mesh.position.set(-center.x*s,-bounds.min.y*s,-center.z*s);mesh.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});entry.holder.add(mesh);loaded++}
 // Human-scale museum nameplates and visitor wayfinding, not billboards.
 function sign(text,w,h,parent,x,y,z,rot=0,standing=false){
  const stand=new T.Group();stand.name='Museum visitor sign';stand.position.set(x,0,z);stand.rotation.y=rot;parent.add(stand);if(standing){stand.userData.walkBlock=true;stand.userData.walkRadius=.18;}
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=Math.round(512*h/w);const ctx=canvas.getContext('2d');const H=canvas.height;
  ctx.fillStyle='#354952';ctx.fillRect(0,0,512,H);ctx.strokeStyle='#aab8b8';ctx.lineWidth=6;ctx.strokeRect(7,7,498,H-14);ctx.fillStyle='#f3f2e8';ctx.textAlign='center';ctx.textBaseline='middle';let font=Math.round(H*.47);ctx.font=`bold ${font}px Arial`;while(ctx.measureText(text).width>466&&font>18){ctx.font=`bold ${--font}px Arial`}ctx.fillText(text,256,H/2);
  const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  box(0,y,0,w+.06,h+.06,.07,0x50636a,stand);const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}));p.position.set(0,y,.039);stand.add(p);
  if(standing){const top=y-h/2+.05;box(0,top/2,0,.09,top,.09,0x62737b,stand);cylinder(0,.06,0,.145,.10,0x89928c,stand)}
 }
 function hangar(x,z,label,id){const h=new T.Group();h.position.set(x,0,z);group.add(h);flat(0,0,36,32,paved,.05,h);
 // An open-front film-set hangar with corrugated curved roof and decorative ribs.
 const span=15,rise=9,depth=25,wall=4;const shell=new T.Shape();shell.moveTo(-span,wall);shell.absellipse(0,wall,span,rise,Math.PI,0,true);shell.lineTo(span-.45,wall);shell.absellipse(0,wall,span-.45,rise-.48,0,Math.PI,false);shell.closePath();
 const roof=new T.Mesh(new T.ExtrudeGeometry(shell,{depth,bevelEnabled:false,curveSegments:26}),mat(0x687d80,.6,.35));roof.position.z=-depth/2;roof.castShadow=true;roof.receiveShadow=true;h.add(roof);
 box(-span+.25,2,0,.5,4,depth,0x829091,h);box(span-.25,2,0,.5,4,depth,0x829091,h);
 const back=new T.Shape();back.moveTo(-span,0);back.lineTo(-span,wall);back.absellipse(0,wall,span,rise,Math.PI,0,true);back.lineTo(span,0);back.closePath();const end=new T.Mesh(new T.ShapeGeometry(back,28),new T.MeshStandardMaterial({color:0x5b6868,side:T.DoubleSide}));end.position.z=-12.52;h.add(end);
 for(let k=0;k<8;k++){const curve=new T.EllipseCurve(0,wall,span-.32,rise-.3,0,Math.PI,false);const pts=curve.getPoints(32).map(p=>new T.Vector3(p.x,p.y,-12+k*3.4));const rib=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.14,5,false),mat(0x405257,.65,.4));h.add(rib);for(const q of [-1,1])box(q*14.5,2,-12+k*3.4,.4,4,.32,0x42545b,h)}
 for(let j=0;j<10;j++){let a=Math.PI*j/10;const rail=new T.Mesh(new T.BoxGeometry(.11,.11,25),mat(0x9ca9a8,.55,.18));rail.position.set(Math.cos(a)*15.04,wall+Math.sin(a)*9.04,0);h.add(rail)}
 // Exterior trim and reflective skylight bands enrich the museum set.
 const frontCurve=new T.EllipseCurve(0,wall,span,.98*rise,0,Math.PI,false),rimPts=frontCurve.getPoints(40).map(v=>new T.Vector3(v.x,v.y,12.72));
 h.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimPts),42,.27,6,false),mat(0xaebcb9,.55,.26)));
 for(const q of [-1,1]){box(q*span,1.95,12.8,.45,3.9,.65,0xaebcb9,h);box(q*12.8,3.05,12.74,1.35,.40,.22,windowMat,h);box(q*12.8,1.05,12.75,1.35,.3,.24,0x94a19c,h)}
 sign(label.replace('NORTHWIND','EXHIBIT'),1.7,.42,h,12.7,3.30,13.16);
 for(const side of [-1,1]){box(side*13.9,3.8,12.8,.65,7.6,.65,0x405052,h);for(let y of [2.4,5.6])box(side*12.7,y,12.65,1.05,.26,.45,0xf1d6a4,h)}
 for(let j=-1;j<=1;j++){box(j*7,8.2,0,3.2,.12,.32,warmLight,h);box(j*7,8.2,-7,3.2,.12,.32,warmLight,h)}
 flat(0,6,16,.22,ochre,.074,h);flat(0,-5,16,.22,ochre,.074,h);for(let i=-1;i<=1;i++)flat(i*7,0,.13,20,0x89969a,.066,h);
 // Visitor guide board and subtle accent lighting, separate from the
 // static artwork. No new operational aircraft systems.
 flat(0,14.4,21,2,paths,.070,h);
 sign('STATIC DISPLAY',1.75,.54,h,-11.2,1.47,14.1,0,true);
 slot(id,0,2,18,Math.PI,h);return h}
 function lamp(x,z){cylinder(x,4.2,z,.17,8.4,0x40525c);box(x,8.4,z,2,.22,.35,0x40525c);box(x-.8,8.25,z,.55,.15,.4,warmLight);box(x+.8,8.25,z,.55,.15,.4,warmLight)}
 function crates(x,z){for(let i=0;i<5;i++){const a=x+(i%3)*3.1,b=z+Math.floor(i/3)*3.3;box(a,.75,b,2.7,1.5,2.8,[0x826c4c,0x798273,0x9c937b][i%3]);for(const q of [-1,1])box(a+q*.85,.83,b, .12,1.65,2.88,0x4d5752);box(a,1.57,b,2.7,.12,2.8,0xb0a38b)}}
 flat(120,80,1500,1250,gravel,-.28);flat(46.5,-28,539,490,gravel,-.03);flat(36,0,215,230,paved,.015);
 // Scenic runway texture and apron, not an engineering specification.
 flat(-83,0,48,253,0x858d8c,.026);
 flat(-83,0,40,246,asphalt,.045);
 for(let i=-101;i<=97;i+=15)flat(-83,i,.75,8,white,.056);
 for(const x of [-101.5,-64.5])flat(x,0,.37,242,white,.057);
 for(const z of [-115,115])for(let x=-97;x<=-69;x+=4) flat(x,z,1.7,9,white,.058);
 for(const z of [-103,103])for(const x of [-91,-75])flat(x,z,4,8,white,.058);
 flat(-45,0,24,229,asphalt,.036);for(let z=-102;z<=102;z+=11)flat(-45,z,.24,7,ochre,.057);
 for(const z of [-88,-11,69]){flat(-64,z,42,17,asphalt,.043);flat(-59,z,31,.27,ochre,.059)}
 for(const x of [-34,5,44,83,122])for(const z of [-104,-49,7,62,107]){flat(x,z,.075,54,0x8c9898,.039);flat(x,z,38,.075,0x8c9898,.039)}
 hangar(-12,-63,'NORTHWIND 01',1001);hangar(28,-63,'NORTHWIND 02',1028);hangar(68,-63,'NORTHWIND 03',1032);
 slot(1008,116,-65,38,Math.PI/2);
 slot(1117,111,12,38,0);slot(1118,110,75,38,0);slot(1115,58,77,32,0);
 slot('warehouse',10,81,32,0);slot('medic',-13,111,21,0);slot('residence',58,114,27,0);
 slot(1015,6,12,29,Math.PI/2);slot(1001,36,13,15,Math.PI/2);slot(1032,59,13,15,Math.PI/2);
 // A museum-style exhibit yard, clearly separate from the hangar scenery.
 flat(18,48,46,22,0x8f9b9a,.06);sign('OUTDOOR EXHIBIT',1.9,.66,group,18,1.57,59,0,true);
 slot(1006,5,48,13,Math.PI/2);slot('rover',21,48,6,0);slot('engineer',34,48,8,-.4);
 for(const [x,z] of [[91,40],[119,40],[82,86],[37,96]])crates(x,z);
 for(const [x,z] of [[-25,-35],[15,-35],[55,-35],[95,-35],[-20,37],[17,37],[59,37],[95,37],[115,98]])lamp(x,z);
 // An organically sculpted backdrop rather than a ring of boulders. All art
 // is low-relief and outside the display grounds and public access path.
 const dummy=new T.Object3D();
 function hillPatch(cx,cz,w,d,h,seed){
  const n=32,geo=new T.PlaneGeometry(w,d,n,n);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,cols=[],c=new T.Color();
  const noise=(x,z)=>.56*Math.sin(x*.047+seed)*Math.cos(z*.058+seed*.4)+.25*Math.cos((x+z)*.091-seed)+.12*Math.sin(x*.18-z*.11+seed);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),u=x/(w*.5),v=z/(d*.5),r=Math.sqrt(u*u+v*v),edge=Math.max(0,1-r),rid=.50+.22*Math.sin(7*u+2*v+seed)+.18*Math.cos(4*u-5*v+seed*.3),detail=noise(x,z),elev=Math.max(0,Math.pow(edge,.72)*h*(rid+detail*.25));p.setY(i,elev);c.set(elev>h*.50?0x878d7d:elev>h*.19?0x7d8a72:0x929c83).multiplyScalar(.93+detail*.10);cols.push(c.r,c.g,c.b)}
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));const clean=[];for(let i=0;i<geo.index.count;i+=3){const a=geo.index.getX(i),b=geo.index.getX(i+1),c=geo.index.getX(i+2);if(Math.max(p.getY(a),p.getY(b),p.getY(c))>.16)clean.push(a,b,c)}
  geo.setIndex(clean);geo.computeVertexNormals();const hill=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.99}));hill.position.set(cx,-.25,cz);hill.receiveShadow=true;group.add(hill)
 }
 hillPatch(-312,-88,171,345,28,7);hillPatch(-294,123,156,193,24,13);
 hillPatch(-158,-333,251,136,33,4);hillPatch(35,-342,289,146,31,19);
 hillPatch(250,-334,174,102,25,23);
 // scattered shrubs, grasses and pines, naturally clustered at the margin;
 // the welcome forecourt and southeast public road stay clear.
 const scrub=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),mat(0x647761),230);
 for(let i=0;i<230;i++){let west=i<140,x=west?-246-rand()*29:-183+rand()*472,z=west?-230+rand()*431:-280-rand()*23;dummy.position.set(x,.55,z);dummy.scale.set(.7+rand()*2.2,.5+rand()*1.0,.6+rand()*1.8);dummy.rotation.y=rand()*6.28;dummy.updateMatrix();scrub.setMatrixAt(i,dummy.matrix)}group.add(scrub);
 // Broad curving entrance drive: a public scenic walk, not aviation engineering.
 const entry=[[275,172],[292,177],[309,188],[323,207],[335,226],[345,245]];
 ribbon(entry,16,paths,.047);ribbon(entry,12,asphalt,.053);
 for(let i=0;i<entry.length-1;i++){const a=entry[i],b=entry[i+1],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),t=.5,mark=flat(a[0]+dx*t,a[1]+dz*t,.27,d*.53,ochre,.071);mark.rotation.z=-Math.atan2(dx,dz)}
 async function load(){if(promise)return promise;promise=(async()=>{manifest=await fetch('base-assets.json').then(r=>{if(!r.ok)throw Error('catalog unavailable');return r.json()});const sources=[...manifest,{numericId:1001,name:'Kestrel 07',local:'scenery/1001.glb'}];await Promise.all(sources.map(m=>new Promise(resolve=>new T.GLTFLoader().load(m.local,a=>{scenes.set(m.numericId,a.scene);library.set(m.numericId,m);resolve()},undefined,()=>{failed++;resolve()}))));for(const entry of slots){const obj=typeof entry.id==='number'?scenes.get(entry.id):sharedModels.get(entry.id);if(obj)place(entry,obj);else failed++}return status()})();return promise}
 // Service vehicles and storage exhibits in a film-set yard.
 flat(98,39,48,31,0x697779,.064);for(const x of [80,87,94,101,108,115])flat(x,39,.2,18,white,.083);for(const [x,z] of [[85,34],[97,34],[109,34]]){box(x,.8,z,4.7,1.6,2.4,0x6a726d);box(x,1.9,z-2.8,2.9,1.7,2.2,0x657377);for(const w of [-2,2])for(const q of [-1.4,1.4]){const tire=new T.Mesh(new T.CylinderGeometry(.56,.56,.45,10),mat(0x303d40));tire.rotation.z=Math.PI/2;tire.position.set(x+w,.56,z+q);group.add(tire)}}

 // Expansion: separate architectural galleries and support campus, all static scenery.
 flat(44,-158,177,83,paved,.016);flat(220,-40,147,288,paved,.016);
 flat(208,141,177,63,paved,.016);flat(165,-159,15,236,asphalt,.041);
 flat(205,112,175,15,asphalt,.043);flat(146,-14,22,12,asphalt,.045);
 flat(16,-116,94,12,asphalt,.041);
 for(const x of [156,174,205,252,282])for(const z of [-165,-109,-53,3,59,115,171]){flat(x,z,.07,54,0x899394,.043);flat(x,z,24,.07,0x899394,.043)}
 hangar(-12,-173,'NORTHWIND 04',1032);hangar(28,-173,'NORTHWIND 05',1001);
 hangar(68,-173,'NORTHWIND 06',1028);hangar(108,-173,'NORTHWIND 07',1015);
 for(const [x,z,id,size,rot] of [
  [192,-150,1117,42,Math.PI/2],[249,-150,1118,46,0],
  [192,-91,'industry',43,0],[249,-91,'warehouse',43,Math.PI/2],
  [193,-28,'civic',40,0],[249,-28,1115,36,Math.PI/2],
  [193,37,'residence',35,0],[249,37,'residence',38,Math.PI/2],
  [195,82,'hospital',33,0],[254,82,'parking',32,0],
  [194,142,'medic',26,0],[248,143,'library',34,Math.PI/2],
  [130,142,'hotel',30,0],[79,143,'residence',28,0],
  [26,-136,1015,24,Math.PI/2],[92,-133,'engineer',8,Math.PI/2],
  [194,-116,'rover',7,Math.PI/2],[247,-116,'engineer',8,0]
 ])slot(id,x,z,size,rot);
 // Visible pedestrian squares, planted buffers, covered loading bays and wayfinding.
 const treeTrunk=mat(0x726249),leaf=mat(0x506f57);
 for(const [x,z] of [[169,-214],[282,-191],[170,-65],[274,9],[169,65],[280,130],[145,160],[76,171]]){
   flat(x,z,14,9,0x6b8165,.069);
   for(let j=-1;j<=1;j++){cylinder(x+j*4,1.05,z,.2,2.1,0x726249);const canopy=new T.Mesh(new T.IcosahedronGeometry(1.7,1),leaf);canopy.position.set(x+j*4,2.8,z);group.add(canopy)}
 }
 for(const [x,z] of [[177,-119],[224,-119],[266,-119],[178,-64],[230,-61],[269,-62]])crates(x,z);
 for(const [x,z] of [[-25,-145],[15,-145],[55,-145],[95,-145],[140,-145],[166,-92],[166,13],[166,84],[228,-118],[285,-53],[285,52],[228,110],[133,162]])lamp(x,z);
 sign('VISITOR SERVICES',1.95,.64,group,222,1.60,109,0,true);
 sign('GALLERY',1.3,.52,group,47,1.53,-126,0,true);
 // Small shelters set over passenger waiting areas, not functional installations.
 for(const x of [184,220,256]){box(x,3.8,161,10,.35,5,0x536d78);for(const q of [-1,1])box(x+q*4.5,1.9,161,.28,3.8,.28,0x485962);box(x,.5,161,7,.55,.9,0x889693)}
 // Expanded aviation museum visitor quarter. These glazed buildings, park
 // paths and plaza props create a larger civilian visual setting.
 const grass=0x77906d;
 flat(-168,-7,91,208,paths,.052);
 for(const z of [-93,-45,15,75]){flat(-163,z,70,35,0xabad9f,.061);for(const x of [-200,-137]){flat(x,z,5.5,28,grass,.067);for(const p of [-8,7]){cylinder(x,1.2,z+p,.26,2.5,0x6c614a);const t=new T.Mesh(new T.IcosahedronGeometry(1.5,1),mat(0x567b5a));t.scale.set(1.25,1.45,1.15);t.position.set(x,3,z+p);group.add(t)}}}
 // The "Northwind Visitors" concourse features a light glazed facade,
 // a sculpted canopy and evergreen landscaping. It is deliberately a set,
 // not an operational terminal or airport design specification.
 const concourse=new T.Group();concourse.position.set(-168,0,-54);group.add(concourse);
 box(0,2.8,-2,44,5.6,20,0xc3c5ba,concourse);
 box(0,3.2,8.2,40,4.4,.35,windowMat,concourse);
 for(let i=-19;i<=19;i+=3.8){box(i,3.1,8.48,.14,4.5,.16,0xd0d2c7,concourse)}
 box(0,5.6,0,47,.5,24,0xa5b4b4,concourse);box(0,5.96,1,38,.28,17,windowMat,concourse);
 for(const z of [-5,0,5])box(0,6.16,z,38,.18,.1,0xf0f0e5,concourse);
 box(0,4.25,10.5,30,.45,6.5,0x788b8d,concourse);for(const x of [-14,-7,0,7,14]){box(x,2.06,13,.25,4.12,.25,0x5a6d6f,concourse);box(x,4.00,10.5,.65,.15,5.9,warmLight,concourse)}
 sign('NORTHWIND VISITORS',3.65,.56,concourse,0,4.96,8.72);
 const kiosk=new T.Group();kiosk.position.set(-168,0,30);group.add(kiosk);
 box(0,2.05,0,26,4.1,14,0xd6c8ae,kiosk);box(0,4.3,0,28,.4,16,0x788c83,kiosk);for(const x of [-9,0,9])box(x,2.4,7.12,6.5,2.2,.25,windowMat,kiosk);box(0,3.8,8.5,22,.35,4,0xb6a88c,kiosk);
 sign('CAFÉ',1.65,.48,kiosk,0,4.12,7.9);
 // Benches, planter rows and handrails provide detail in the first-person plaza.
 for(const [x,z] of [[-190,-16],[-146,-16],[-190,57],[-146,57],[-185,101],[-151,101]]){
  box(x,.24,z,4,.48,2,0x888e83);flat(x,z,3.7,1.7,grass,.5);for(const q of [-1,1]){box(x+q*1.5,.5,z+2,.34,1,.42,0x5a6b61);box(x,1.02,z+2,3.4,.17,.66,0xb5a28b)}
 }
 for(const [x,z] of [[-201,-86],[-135,-86],[-201,6],[-135,6],[-201,94],[-135,94],[-105,145],[265,172],[303,183]])lamp(x,z);
 // Wide, decorative pedestrian concourse around the south of the airfield,
 // with painted street-style crossings and a continuous walkway.
 ribbon([[-210,126],[-170,140],[-115,158],[-41,167],[45,172],[129,172],[184,178],[246,172],[275,172]],14,paths,.067);
 ribbon([[-210,126],[-170,140],[-115,158],[-41,167],[45,172],[129,172],[184,178],[246,172],[275,172]],9,asphalt,.074);
 for(let x=-90;x<=128;x+=15)flat(x,172,7,.22,0xe1dfd2,.083);
 for(const x of [-122,52,133,184,247])for(let q=-2;q<=2;q++)flat(x,172+q*1.2,.75,5.8,white,.084);
 // A wider open-air plaza, landscaped lawns and walkable exhibition forecourt.
 flat(25,205,137,36,paths,.051);flat(25,215,125,11,grass,.062);
 for(const x of [-30,-12,6,24,42,60,78]){cylinder(x,1.45,215,.25,2.9,0x71664f);const t=new T.Mesh(new T.IcosahedronGeometry(2.0,1),mat(0x536d55));t.position.set(x,3.7,215);t.scale.set(1.3,1.25,1.1);group.add(t)}
 for(const x of [-40,-4,30,65,98])lamp(x,196);
 sign('WELCOME · MUSEUM',2.25,.73,group,25,1.64,189,0,true);
 const museumSheds=addMuseumSheds(T,group,{mat,flat,box,sign,slot,paved,paths,warmLight,windowMat});
 const views=[
  {label:'نمای محوطهٔ نمایشگاهی',position:[344,328,405],look:[46,0,-28]},
  {label:'محوطهٔ جدید آشیانه‌ها',position:[-11,23,-7],look:[34,5,-63]},
  {label:'ساختمان‌های خدماتی',position:[146,55,-86],look:[43,4,-163]},
  {label:'نمای محوطه و انبار',position:[305,75,136],look:[219,3,-33]},
  {label:'نمای هوایی',position:[142,35,111],look:[47,5,24]},
  {label:'میدان بازدیدکنندگان',position:[-86,22,109],look:[-170,3,-26]},
  {label:'گالری آثار ثابت',position:[158,16,299],look:[158,3,219]}
 ];
 function aim(camera,index){const v=views[index];camera.position.copy(group.position).add(new T.Vector3(...v.position));camera.lookAt(group.position.clone().add(new T.Vector3(...v.look)))}
 function status(){return {loaded,failed,slots:slots.length,unique:new Set(slots.map(s=>s.id)).size,footprint:539*490,museumSheds:museumSheds.pavilions.length,museumStaticArt:museumSheds.holders.length,museumStaticArtReady:museumSheds.holders.filter(h=>h.children.length>0).length,walkBounds:{minX:-698,maxX:-159,minZ:-668,maxZ:-178,visitorEntry:[-167,-215]},manifest}}
 const displays=slots.filter(o=>o.holder.parent===group&&(o.id===1006&&o.holder.position.x===5||o.id===1032&&o.holder.position.x===59));
 for(const entry of displays)entry.holder.userData.walkThrough=true;
 return {displays,scenes,group,load,aim,status,views,setNight,walkColliders:museumSheds.colliders,walkBounds:{minX:-698,maxX:-159,minZ:-668,maxZ:-178,visitorEntry:[-167,-215]}};
}
