// Persisted "balanced" is the medium preset in all three hosts.
export const presets={
 low:{ratio:.82,fps:24,range:510,trees:330,particles:8},
 balanced:{ratio:1.12,fps:30,range:685,trees:590,particles:14},
 high:{ratio:1.5,fps:48,range:1080,trees:970,particles:20}
};
export const graphics={...presets.balanced};
export function configure(T,renderer,sun,mode){
 Object.assign(graphics,presets[mode]||presets.balanced);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,graphics.ratio));
 renderer.shadowMap.enabled=sun.castShadow=mode==='high';
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-88,right:88,top:88,bottom:-88});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00035;sun.shadow.normalBias=.045
}
// Compact neutral microtexture in BC1 blocks. One shared mip chain, with a
// grayscale canvas fallback on WebGL implementations without S3TC.
export function surfaceGrain(T,renderer){
 const n=128;
 let tex;
 if(renderer.extensions.has('WEBGL_compressed_texture_s3tc')){
  const levels=[];
  for(let w=n;w>=1;w/=2){
   const data=new Uint8Array(8*Math.ceil(w/4)**2);
   for(let i=0;i<data.length;i+=8){
    data.set([255,255,0x9c,0xe7],i);
    let s=(i+1)*127;
    for(let j=4;j<8;j++){s=Math.imul(s,1664525)+1013904223;data[i+j]=w>16?s>>>24:170}
   }
   levels.push({width:w,height:w,data})
  }
  tex=new T.CompressedTexture(levels,n,n,T.RGBA_S3TC_DXT1_Format)
 }else{
  const c=document.createElement('canvas');c.width=c.height=n;
  const ctx=c.getContext('2d');
  for(let i=0;i<n*n;i++){const v=231+((i*727)%24);ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(i%n,i>>7,1,1)}
  tex=new T.CanvasTexture(c)
 }
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(7,7);tex.needsUpdate=true;return tex
}
export function followSun(sun,camera,ws,explore){
 sun.target.position.set(0,0,0);
 if(explore&&sun.castShadow)sun.target.position.set(Math.round(camera.position.x),0,Math.round(camera.position.z));
 sun.target.updateMatrixWorld();
 sun.position.set(...ws.sunDirection).multiplyScalar(125).add(sun.target)
}
