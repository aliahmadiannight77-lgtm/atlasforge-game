// Camera easing is driven by simulation time, never by mouse event frequency.
export function createRideCamera(T,camera){
 const goal=new T.Vector3(),look=new T.Vector3(),previous=new T.Vector3(),rotation=camera.quaternion.clone();
 let remaining=0;
 return {
  transition(){remaining=globalThis.document?.documentElement?.dataset?.prismMotion==='reduced'?0:.42},
  get moving(){return remaining>0},
  update(p,orbit,tilt,zoom,top,first,dt){
   const [x,y,z]=p.target,[cx,cy,cz]=p.camera;
   const h=Math.hypot(cx-x,cz-z),v=cy-y,r=Math.hypot(h,v)*zoom;
   const a=top?1.52:Math.max(.07,Math.min(1.52,Math.atan2(v,h)+tilt)),yaw=p.yaw+orbit;
   if(p.vehicle&&first&&!top){
    goal.set(x,p.y+p.eye,z);
    look.set(x+Math.sin(yaw),goal.y+Math.tan(Math.max(-1.3,Math.min(1.3,tilt))),z+Math.cos(yaw))
   }else{
    goal.set(x-Math.sin(yaw)*Math.cos(a)*r,y+Math.sin(a)*r,z-Math.cos(yaw)*Math.cos(a)*r);
    const aft=top?0:(p.frameBack??0)*Math.max(0,Math.cos(orbit))**2;
    look.set(x-Math.sin(p.yaw)*aft,y,z-Math.cos(p.yaw)*aft)
   }
   previous.copy(camera.position);rotation.copy(camera.quaternion);
   camera.position.copy(goal);camera.lookAt(look);
   if(remaining>0){
    const weight=Math.min(1,dt/remaining);
    remaining=Math.max(0,remaining-dt);
    camera.position.lerp(previous,1-weight);camera.quaternion.slerp(rotation,1-weight)
   }
  }
 }
}
