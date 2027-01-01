import {graphics} from './rendering.js';
// One soft billboard batch per group, local emitter positions, time in seconds.
export function createVapor(T,parent){
 const emitters=[];
 let batch,positions,attributes,time=0;
 function add(x,y,z,size,smoke=false){emitters.push({x,y,z,size,smoke})}
 function update(dt,weather){
  if(!parent.visible||!emitters.length)return;
  if(!batch){
   const geo=new T.BufferGeometry(),capacity=emitters.length*20;
   positions=new T.BufferAttribute(new Float32Array(capacity*3),3);
   attributes=new T.BufferAttribute(new Float32Array(capacity*3),3);
   geo.setAttribute('position',positions);geo.setAttribute('puff',attributes);
   batch=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{night:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 puff; varying vec2 density;
     void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(puff.x*620./max(1.,-p.z),1.,350.);
      density=puff.yz; density.x*=smoothstep(2.,22.,-p.z)*(1.-smoothstep(500.,1060.,-p.z));
     }`,
    fragmentShader:`varying vec2 density;uniform float night;
     void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float a=max(0.,1.-dot(p,p));
      float w=.9+.08*sin(8.*p.x+3.*p.y)*cos(9.*p.y);
      gl_FragColor=vec4(mix(vec3(.95,.97,1.),vec3(.48,.56,.61),density.y)*(1.-.77*night),a*a*density.x*w);
      #include <colorspace_fragment>
     }`
   }));batch.frustumCulled=false;parent.add(batch)
  }
  time+=dt;
  const count=graphics.particles,wind=.8+.22*Math.sin(time*.23)+(weather?.rain||0)*.8;
  let j=0;
  for(const {x,y,z,size,smoke} of emitters){
   for(let i=0;i<count;i++){
    const u=(time*(smoke?.076:.052)+i/count+x*.017+50)%1;
    const phase=i*2.4+time*.53+x;
    positions.setXYZ(j,x+size*(wind*u*u*2+.19*Math.sin(phase)*u),y+size*(.04+u*2.45),z+size*(.21*Math.cos(phase)+.26*u*Math.sin(time*.21)));
    attributes.setXYZ(j++,size*(.71+1.8*u),Math.min(.69,6/count)*(1-u)*(.86+.14*Math.cos(phase)),smoke?1:0)
   }
  }
  positions.needsUpdate=attributes.needsUpdate=true;batch.geometry.setDrawRange(0,j);batch.material.uniforms.night.value=weather?.night||0
 }
 return {add,update}
}
