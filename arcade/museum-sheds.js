// Public museum scenery only: open-air pavilions housing the original licensed AtlasForge static artwork.
// The visitor architecture and platform shapes are fictional decorative props.
export function addMuseumSheds(T,parent,{mat,flat,box,sign,slot,paved,paths,warmLight,windowMat}){
 const colliders=[],pavilions=[],holders=[];
 const artworks=[{id:1004,name:"Dune 08"},{id:1018,name:"Arden 10"},{id:1019,name:"Boreal 11"}];
 const palette={roof:0x7c9998,rim:0xb3c3bd,post:0x546969,plinth:0x9aaba7,trim:0x486b68,path:0xced2c8};
 const centerZ=219, centers=[117,158,199];
 function footprint(x,z,w,d){colliders.push({minX:parent.position.x+x-w/2,maxX:parent.position.x+x+w/2,minZ:parent.position.z+z-d/2,maxZ:parent.position.z+z+d/2})}
 function frameBox(x,y,z,w,h,d,c,g){return box(x,y,z,w,h,d,c,g)}
 // The new avenue stays distinct from the existing public road; its apron is
 // continuous with the museum welcome plaza. The front remains fully open.
 flat(128,208,199,17,paths,.064,parent);
 flat(158,219,124,34,paved,.052,parent);
 flat(158,207,122,.20,0xf1e5c7,.077,parent);
 for(let i=0;i<centers.length;i++){
   const cx=centers[i],cz=centerZ,id=i+1,g=new T.Group();g.name='Static Art Pavilion '+id;
   g.position.set(cx,0,cz);g.userData.walkThrough=true;parent.add(g);pavilions.push(g);
   flat(0,0,34,28,paths,.078,g);
   frameBox(0,.025,0,34,.05,28,palette.plinth,g);
   // Low, accessible display floor: an entry apron keeps the main visitor aisle clear.
   flat(0,12.9,30,2.3,paths,.076,g);
   const w=15.8,depth=12.3,postH=7.4,ridge=10.2;
   // Simple gabled glass-and-metal museum canopy, decorative geometry only.
   for(const side of [-1,1]){
    const slope=Math.hypot(w,ridge-postH),roof=frameBox(side*w*.5,(ridge+postH)*.5,0,slope,.24,depth*2+.8,palette.roof,g);
    roof.rotation.z=side*-Math.atan2(ridge-postH,w);
    for(let z=-10;z<=10;z+=5){const glass=frameBox(side*w*.50,(ridge+postH)*.5+.15,z,slope*.73,.04,1.6,windowMat,g);glass.rotation.z=roof.rotation.z}
    for(const z of [-depth,0,depth]){
      frameBox(side*w,postH/2,z,.55,postH,.55,palette.post,g);footprint(cx+side*w,cz+z,.55,.55);
      frameBox(side*w,.20,z,.91,.4,.91,palette.rim,g);footprint(cx+side*w,cz+z,.91,.91);
    }
    frameBox(side*w,postH,0,.45,.35,depth*2+.8,palette.rim,g);
    for(const z of [-6,6])frameBox(side*8,postH+.9,z,3.8,.18,.38,warmLight,g);
   }
   frameBox(0,ridge+.03,0,.43,.30,depth*2+1.0,palette.rim,g);
   for(const z of [-depth,depth]){
     const rib1=frameBox(-w/2,(ridge+postH)*.5,z,Math.hypot(w,ridge-postH),.32,.26,palette.rim,g);rib1.rotation.z=Math.atan2(ridge-postH,w);
     const rib2=frameBox(w/2,(ridge+postH)*.5,z,Math.hypot(w,ridge-postH),.32,.26,palette.rim,g);rib2.rotation.z=-Math.atan2(ridge-postH,w);
   }
   // A freestanding art plinth, separate from walking space. All static model
   // instances are unaltered library artwork on public visitor plinths.
   frameBox(0,.42,-1,19,.44,14,palette.plinth,g);frameBox(0,.66,-1,18.6,.12,13.6,palette.trim,g);
   footprint(cx,cz-1,19,14);
   const artwork=artworks[i];
   // The existing loader clones the original licensed GLB for static display.
   // No animation or operation is enabled, and no model geometry is modified.
   const holder=slot(artwork.id,0,-1,12,(id-2)*.24,g);
   holder.position.y=.74;holder.name=artwork.name+' / static museum artwork';holders.push(holder);

   // Museum exhibit nameplates remain at human reading height.
   sign(artwork.name.toUpperCase()+' / #'+artwork.id,2.15,.55,g,0,2.25,13.1);
   sign('STATIC DISPLAY',1.9,.59,g,-10.2,1.52,9.9,0,true);footprint(cx-10.2,cz+9.9,.38,.38);
   sign('ATLASFORGE 3D',1.55,.43,g,10.2,1.38,9.9,0,true);footprint(cx+10.2,cz+9.9,.38,.38);
   flat(0,8.5,16,.13,0xe4d4a1,.092,g);
   // Two low benches well outside the central walking corridor.
   for(const x of [-12.3,12.3]){
     frameBox(x,.66,-7.7,2.9,.17,1.3,0xadad9d,g);
     frameBox(x,.31,-7.7,.48,.60,1.12,palette.post,g);
     footprint(cx+x,cz-7.7,2.9,1.3);
   }
 }
 sign('MUSEUM · STATIC ART COURT',3.5,.75,parent,97,1.63,198,0,true);footprint(97,198,.4,.4);
 return {pavilions,colliders,holders}
}
