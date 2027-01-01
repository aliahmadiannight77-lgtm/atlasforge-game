import {graphics} from './rendering.js';
// Per-tile detail changes do not mutate the pedestrian collision index.
export function woodland(T,tiles){
 const breeze={value:0},cells=[];
 const blade=new T.ConeGeometry(.17,.55,4),grass=new T.MeshStandardMaterial({color:0x809451});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#142213b0');fade.addColorStop(1,'#14221300');ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});
 const disk=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),matrix=new T.Matrix4();
 function sway(m){
  m.onBeforeCompile=shader=>{
   shader.uniforms.windTime=breeze;
   shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     float phase=dot(instanceMatrix[3].xz,vec2(.21,.09))+windTime;
     transformed.x+=sin(phase+position.y*.3)*.046*max(0.,position.y+.5);
    #endif
   `)
  }
 }
 sway(grass);
 for(const [key,group] of tiles){
  const [i,j]=key.split(':').map(Number),trunks=group.getObjectByName('Tree trunks');
  const near=[];
  for(const o of group.children){
   if(o!==trunks)sway(o.material);
   if(o.name==='Shrub clusters'||o.name==='Pine upper crowns')near.push(o)
  }
  if(trunks){
   const ao=new T.InstancedMesh(disk,shadow,trunks.count),tufts=new T.InstancedMesh(blade,grass,trunks.count*5);
   for(let k=0;k<trunks.count;k++){
    trunks.getMatrixAt(k,matrix);
    const e=matrix.elements,x=e[12],y=e[13]-2.3*e[5],z=e[14];
    ao.setMatrixAt(k,matrix.makeScale(7,1,7).setPosition(x,y>.01?y+.26:-.355,z));
    for(let n=0;n<5;n++){
     const a=k+n*2.4;
     tufts.setMatrixAt(k*5+n,matrix.makeRotationZ(.28*Math.sin(a)).setPosition(x+Math.cos(a),y+.03,z+Math.sin(a)))
    }
   }
   group.add(ao,tufts);near.push(ao,tufts)
  }
  cells.push({group,near,x:(i+.5)*128,z:(j+.5)*128})
 }
 return (camera,time,map)=>{
  breeze.value=time*1.36;
  for(const cell of cells){
   const d=Math.hypot(cell.x-camera.x,cell.z-camera.z);
   cell.group.visible=map||d<graphics.trees+95;
   for(const o of cell.near)o.visible=!map&&d<graphics.trees*.6
  }
 }
}
