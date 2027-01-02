export function buildArena({root,group,box,ball,cyl,bar,block,path,sign,tree,lamp,rnd,animate}){
 const white=0xfff9e9,steel=0x20344b,red=0xe73d40,blue=0x166cc6;
 path(0,0,214,244,0x89969d);
 path(0,0,13,440,0xdac6af,.039);
 for(let i=0;i<16;i++)path(0,-56.25+i*7.5,84,7.5,i%2?0x328344:0x419442,.044);
 const line=(x,z,w,d)=>path(x,z,w,d,white,.049);
 line(0,0,68,.19);
 const point=a=>[9.15*Math.sin(a),.08,9.15*Math.cos(a)];
 for(let i=0;i<64;i++)bar(point(i*Math.PI/32),point((i+1)*Math.PI/32),.095,white);
 for(const s of [-1,1]){
  line(34*s,0,.2,105);line(0,s*52.5,68,.2);
  for(const [w,d] of [[40.32,16.5],[18.32,5.5]]){
   line(0,s*(52.5-d),w,.2);
   for(const a of [-1,1])line(a*w/2,s*(52.5-d/2),.2,d)
  }
  cyl(0,.08,s*41.5,.2,.04,white);
  for(const x of [-3.66,3.66]){
   cyl(x,1.26,s*52.5,.09,2.52,white);block(x,s*52.5,.1);
   bar([x,2.52,s*52.5],[x,0,s*54.5],.06,white)
  }
  box(0,2.52,s*52.5,7.5,.16,.16,white);
  for(let i=-12;i<=12;i++)bar([i*.305,2.52,s*52.5],[i*.305,0,s*54.5],.018,white);
  for(let i=0;i<9;i++)box(0,i*.28,s*(54.5-i*2/9),7.32,.03,.03,white);
  block(0,s*54.5,7.32,.1);
  // Side and split end stands leave a walk-through entrance at each end.
  for(const end of [false,true]){
   const edge=end?64:44;
   const slab=(u,y,v,w,h,d,c,lit=false)=>end?box(u,y,v*s,w,h,d,c,root,0,lit):box(v*s,y,u,d,h,w,c,root,0,lit);
   for(const a of [-1,1]){
    if(end)block(a*25,s*84,38,40);else block(s*64,a*32,40,64);
    for(let i=0;i<20;i++){
     const v=edge+i*2+1,h=2+i*1.12;
     slab(a*(end?25:32),h/2,v,end?38:64,h,2,i%8===0?white:steel);
     for(let j=end?6:0;j<(end?44:64);j+=2){
      const u=a*(j+1),color=j%16===0?0xafb6bf:(i+j/2)%12<2?white:s>0?blue:red;
      slab(u,h+.34,v,1.95,.68,1.9,color);
      if(rnd()<.7)slab(u,h+1,v,.7,.9,.65,[red,blue,white,steel,0xffbb39][Math.floor(rnd()*5)])
     }
    }
   }
   for(let j=-6;j<=6;j++){
    const u=j*(end?6.8:10);
    slab(u,30,edge+23,end?6.77:9.97,1,44,j%3?white:0xb3cfda);
    if(!end||j!==0)slab(u,15,edge+41,1.2,30,1.4,steel);
    slab(u,29,edge+1,end?6.7:9.9,.55,.65,s>0?blue:red,true)
   }
  }
  sign(0,15,s*101,29,'PRISM   •   ARENA');
  for(const a of [-1,1]){
   const x=a*51,z=s*76;
   cyl(x,23,z,.78,46,steel);block(x,z,.8);
   box(x,46,z,16,7,1,steel);
   for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++)box(x+i*1.7,46+j*2,z-s*.6,1.42,1.63,.32,white,root,0,true);
   for(let i=0;i<10;i++){tree(a*(16+i*13),s*144,8+rnd()*7);tree(a*136,s*(i*13+1),8+rnd()*7)}
   for(let i=0;i<5;i++)lamp(a*9,s*(125+20*i))
  }
  for(let i=0;i<11;i++){
   const x=i===10?0:(i%4-1.5)*13,z=s*(i===10?49:8+Math.floor(i/4)*13);
   const p=group(x,0,z);
   for(const a of [-1,1])box(a*.15,.47,0,.19,.84,.23,steel,p);
   box(0,1.18,0,.67,.76,.42,i===10?0xffbe24:s>0?red:blue,p);
   ball(0,1.78,0,.23,.26,.23,0xb67550,p);
   animate(t=>{p.position.x=x+3*Math.sin(t*.8+i);p.position.z=z+2*Math.cos(t+i)})
  }
 }
 const football=group();ball(0,.24,0,.17,.17,.17,white,football);
 animate(t=>football.position.set(6*Math.cos(t*.8),0,8*Math.sin(t)))
}
