// Civilian airport. Local origin is the centre of the public concourse.
export function buildAirport({root,box,ball,bar,cyl,block,path,sign,lamp,tree}){
 const white=0xf5f4ed,navy=0x143457,glass=0x35839d,gold=0xffad33,road=0x485360;
 const light=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,root,0,true);
 path(0,-95,18,70,road);
 path(0,-54,340,16,road);
 path(0,-36,306,20,0xd3c7b5);
 for(let i=-5;i<=5;i++)path(i*1.6,-54,.85,12,white,.06);
 for(const s of [-1,1]){
  path(s*160,-92,16,76,road);
  path(s*85,-92,122,60,0x69767b);
  for(let i=0;i<24;i++)for(const z of [-112,-73])path(s*(27+5*i),z,.17,11,white,.06);
  for(let i=0;i<10;i++){lamp(s*(12+i*15),-44);tree(s*(190+i*16),-40,9+i%4)}
 }
 // Open central hall and two glazed departure wings.
 path(0,0,290,54,0xc0cfd2);
 for(const s of [-1,1]){
  box(s*87,8,0,114,16,50,glass);block(s*87,0,114,50);
  for(const z of [-25.2,25.2]){
   for(let j=0;j<=19;j++)box(s*(30+j*6),8,z,.45,16,.6,white);
   for(const y of [1,6,11,15])box(s*87,y,z,114,.45,.7,navy);
   light(s*87,14.4,z,114,.24,.8,gold)
  }
  for(const z of [-24,0,24])for(const x of [12,25]){
   cyl(s*x,10,z,.7,20,white);block(s*x,z,.7)
  }
  for(const z of [-12,12]){
   box(s*18,1,z,15,2,3,navy);block(s*18,z,15,3);sign(s*18,3.8,z,10,'CHECK IN')
  }
 }
 for(let i=-24;i<=24;i++){
  const y=17+5*Math.exp(-i*i/30);
  box(i*6,y,0,6,1.8,61,white);
  light(i*6,y-.5,-30.6,6,.45,.25,0x67eaff)
 }
 sign(0,17,-31,47,'PRISM CITY AIRPORT');
 sign(0,12,24,17,'GATES  1 - 4');
 for(const x of [-108,-36,36,108]){
  box(x,5,39,6,5,28,glass);box(x,7.6,39,6.6,.5,28,white);
  for(const z of [32,48]){cyl(x,1.35,z,.8,2.7,navy);block(x,z,.8)}
 }
 // Apron, taxiway and illuminated runway.
 path(0,91,460,126,0x89949b);
 path(0,180,996,36,road);
 path(0,280,1060,60,0x333e49);
 for(const x of [-474,-180,180,474]){
  path(x,210,28,96,road,.041);path(x,210,.45,96,gold,.06)
 }
 path(0,180,982,.45,gold,.06);
 for(let x=-480;x<=480;x+=24)path(x,280,12,1,white,.06);
 for(const s of [-1,1]){
  path(0,280+s*27,1050,.6,white,.06);
  for(let x=-525;x<=525;x+=15)light(x,.26,280+s*29,.85,.48,.85,0xffeca7);
  for(let j=-5;j<=5;j++)path(s*507,280+j*4,22,2,white,.06);
  for(const x of [277,376]){
   box(s*x,12,72,86,24,74,0x7890a0);block(s*x,72,86,74);
   box(s*x,24,72,90,2,78,white);box(s*x,10,109,74,20,1,navy);
   for(let i=-3;i<=3;i++)box(s*x+i*10,10,110,.4,20,.4,white)
  }
 }
 // Tower and passenger jets, independent of the base vehicle registry.
 cyl(198,25,0,6,50,white);block(198,0,6);
 for(const y of [47,57])cyl(198,y,0,14,2,navy);
 cyl(198,52,0,12,8,glass);cyl(198,62,0,.4,10,white);
 light(198,67,0,1.5,1.5,1.5,0xff4141);
 for(const [i,x] of [-98,-26,46,118].entries()){
  const c=[0x1477c6,0xe04436,0x11a38d,0x1477c6][i];
  const z=76;
  ball(x,6,z,3.6,3.8,31,white);
  ball(x,6.8,z-26,1.92,1.15,3.2,navy);
  box(x,10,z+24,1,12,7,c);
  for(const s of [-1,1]){
   for(let j=0;j<18;j++){
    const v=j*2-17;
    ball(x+s*3.55*Math.sqrt(1-(v/31)**2),6.5,z+v,.2,.39,.45,navy)
   }
   for(let j=0;j<13;j++){
    box(x+s*(2+j*2),5+j*.11,z+j*.95,2.1,.65,12-j*.69,j===12?c:white)
   }
   box(x+s*6,7,z+25,12,.55,4,c,root,-s*.25);
   bar([x+s*10,3.6,z-4],[x+s*10,3.6,z+3],1.85,c);
   bar([x+s*10,3.6,z-4.1],[x+s*10,3.6,z-4.3],1.42,navy);
   cyl(x+s*4,1.8,z+4,.22,3.6,navy);
   ball(x+s*4,.8,z+4,.6,.8,.85,navy);block(x+s*4,z+4,.7);
   block(x+s*10,z,3.7,8)
  }
  cyl(x,2.3,z-19,.22,4.6,navy);ball(x,.8,z-19,.6,.8,.85,navy);block(x,z-19,.7)
 }
}
