export const PLAYER_EYE_HEIGHT=1.63, PLAYER_RADIUS=.26;
const finite=Number.isFinite,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// A spatial hash avoids scanning thousands of instanced foliage colliders per step.
export function createCollisionIndex(entries=[],cellSize=12){
 const cells=new Map(), key=(x,z)=>x+','+z, at=v=>Math.floor(v/cellSize);
 for(const item of entries||[]){
  if(!item)continue;
  const radius=item.radius??item.r, circle=finite(item.x)&&finite(item.z)&&finite(radius)&&radius>=0;
  const b=circle?{...item,radius,minX:item.x-radius,maxX:item.x+radius,minZ:item.z-radius,maxZ:item.z+radius,circle:true}:{...item,circle:false};
  if(![b.minX,b.minZ,b.maxX,b.maxZ].every(finite)||b.minX>b.maxX||b.minZ>b.maxZ)continue;
  for(let x=at(b.minX-PLAYER_RADIUS);x<=at(b.maxX+PLAYER_RADIUS);x++)for(let z=at(b.minZ-PLAYER_RADIUS);z<=at(b.maxZ+PLAYER_RADIUS);z++){
   const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b)
  }
 }
 return (x,z,y=0)=> (cells.get(key(at(x),at(z)))||[]).some(b=>{
  if(finite(b.minY)&&b.minY>y+PLAYER_EYE_HEIGHT+.15)return false;
  if(finite(b.maxY)&&b.maxY<y+.18)return false;
  if(b.circle)return Math.hypot(x-b.x,z-b.z)<b.radius+PLAYER_RADIUS;
  const nx=clamp(x,b.minX,b.maxX),nz=clamp(z,b.minZ,b.maxZ);
  return (x-nx)**2+(z-nz)**2<PLAYER_RADIUS**2
 });
}
