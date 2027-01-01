// Decorative animated foam sprites for fictional scenery movement. This is a
// 2D game-art particle effect, not simulated fluids or vessel performance.
export function createScenicWake(T,parent){
 const MAX=240,verts=MAX*6,positions=new Float32Array(verts*3),uv=new Float32Array(verts*2),alpha=new Float32Array(verts),kinds=new Float32Array(verts);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('uv',new T.BufferAttribute(uv,2));geometry.setAttribute('opacity',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage));geometry.setAttribute('ripple',new T.BufferAttribute(kinds,1).setUsage(T.DynamicDrawUsage));
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{night:{value:0}},vertexShader:`attribute float opacity,ripple;varying vec2 vuv;varying float va,vr;void main(){vuv=uv;va=opacity;vr=ripple;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vuv;varying float va,vr;uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.73,289.17)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec2 q=vuv*2.-1.;float r=length(q);float grain=noise(vuv*vec2(18.,12.));float lace=smoothstep(.30,.72,grain+.24*noise(vuv*37.));float edge=1.-smoothstep(.60,1.0,r+grain*.19);float shape=edge*mix(.14,.90,lace);float arc=exp(-pow((r-.67+grain*.06)*14.,2.))*edge;shape=mix(shape,arc*(.12+.88*lace),vr);vec3 color=mix(vec3(.93,.99,1.),vec3(.38,.54,.68),night);gl_FragColor=vec4(color,shape*va);#include <colorspace_fragment>}`.replace(';#include',';\n#include')});
 const mesh=new T.Mesh(geometry,material);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=2;parent.add(mesh);
 const corners=[[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]];for(let i=0;i<MAX;i++)for(let j=0;j<6;j++){uv[(i*6+j)*2]=(corners[j][0]+1)*.5;uv[(i*6+j)*2+1]=(corners[j][1]+1)*.5}
 const particles=[];let seed=7261,carry=0;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 function spawn(x,z,angle,w,d,kind,driftX,driftZ){if(particles.length>=MAX)particles.shift();particles.push({x,z,angle,w,d,kind,driftX,driftZ,age:0,life:kind?2.0+rand()*1.8:3.2+rand()*1.65,opacity:kind?.22+rand()*.16:.45+rand()*.31})}
 function clear(){particles.length=0;carry=0;mesh.visible=false;geometry.setDrawRange(0,0)}
 function update(dt,art,oldX,oldZ){
  dt=Math.min(.09,Math.max(0,Number(dt)||0));for(const p of particles)p.age+=dt;for(let i=particles.length-1;i>=0;i--)if(particles[i].age>=particles[i].life)particles.splice(i,1);
  const dx=art.x-oldX,dz=art.z-oldZ,travel=Math.hypot(dx,dz);
  if(travel>.02){
   // The decorative emitter follows the visual artwork's back edge. Only
   // sprite placement and aging are involved; no vessel/water calculations.
   const heading=art.heading,ux=Math.sin(heading),uz=Math.cos(heading),sx=uz,sz=-ux,size=art.size;
   const tail=Math.max(5,size*.49),width=Math.max(2.2,Math.min(16,size*.08));
   carry+=travel;const interval=Math.max(.85,Math.min(2.5,size*.018));while(carry>=interval){carry-=interval;
    const px=art.x-ux*(tail+carry),pz=art.z-uz*(tail+carry);
    // Break the trail into off-centre, overlapping irregular foam patches.
    for(let j=0;j<3;j++){const offset=(rand()-.5)*width*(j===0?.75:1.8),back=rand()*width*.75,spread=(offset/width)*(.8+rand()*2.7);
     spawn(px+sx*offset-ux*back,pz+sz*offset-uz*back,heading+(rand()-.5)*1.1,width*(.23+rand()*.38),width*(.22+rand()*.44),0,sx*spread-ux*.45,sz*spread-uz*.45)}
    // Sparse, irregular broken ripples are scattered behind the trail, never
    // a pair of continuous artificial straight lines along the model sides.
    if(rand()<.68){const side=rand()<.5?-1:1,offset=side*width*(.75+rand()*.75),back=width*(.45+rand()*1.1),drift=side*(1.5+rand()*2.4);
     spawn(px+sx*offset-ux*back,pz+sz*offset-uz*back,heading+(rand()-.5)*1.35,width*(.24+rand()*.45),width*(.3+rand()*.45),1,sx*drift,sz*drift)}
   }
  }else carry=0;
  for(let i=0;i<particles.length;i++){const p=particles[i],f=p.age/p.life,expand=1+f*.85,fade=Math.min(1,p.age/.12)*(1-f)**1.65,ux=Math.sin(p.angle),uz=Math.cos(p.angle),sx=uz,sz=-ux;
   for(let j=0;j<6;j++){const q=corners[j],k=i*6+j;positions[k*3]=p.x+p.driftX*p.age+sx*q[0]*p.w*expand+ux*q[1]*p.d*expand;positions[k*3+1]=-.22+p.kind*.012;positions[k*3+2]=p.z+p.driftZ*p.age+sz*q[0]*p.w*expand+uz*q[1]*p.d*expand;alpha[k]=p.opacity*fade;kinds[k]=p.kind}
  }
  for(const key of ['position','opacity','ripple'])geometry.attributes[key].needsUpdate=true;geometry.setDrawRange(0,particles.length*6);mesh.visible=particles.length>0;return particles.length;
 }
 return {update,clear,setNight:enabled=>material.uniforms.night.value=enabled?1:0,status:()=>particles.length};
}
