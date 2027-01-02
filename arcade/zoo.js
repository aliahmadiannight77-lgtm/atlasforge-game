export function buildZoo({root,group,ball,box,cyl,bar,put,path,sign,block,tree,lamp,animate,rnd}){
 const names=['GIRAFFE','ELEPHANT','ZEBRA','LION','PANDA','RHINO','FLAMINGO','PENGUIN','CAMEL','BEAR','TORTOISE','OSTRICH'];
 const tau=Math.PI*2,black=0x20232b,ivory=0xfff3d9,orange=0xe99532,gray=0x849397;
 const palettes=[0xd59e46,gray,ivory,0xd18c35,ivory,0x899397,0xf56772,black,0xba7c46,0x69412f,0x718044,black];
 for(const x of [-240,-120,0,120,240])path(x,0,17,448,0xdbc69e);
 for(const z of [-209,-70,70,209])path(0,z,498,17,0xe6d4ab,.041);
 for(const s of [-1,1]){
  for(let i=0;i<32;i++)tree(s*255,-213+i*13,7+rnd()*8);
  const z=s<0?-220:221;
   for(const x of [-13,13]){box(x,6,z,3,12,4,0x935633);block(x,z,3,4)}
   sign(0,11,z,29,'CANOPY   •   ZOO');
   for(let j=0;j<12;j++)ball(j*2.6-14,15+rnd(),z,2.4,1.8,2,0x467c40)
  for(const x of [-236,-116,5,116,236])for(let i=-5;i<6;i++)lamp(x,i*36+s*10)
 }
 function animal(id,x,z,scale,phase){
  const g=group(x,.09,z),fur=palettes[id];
  ball(0,.01,0,1.35,.028,.76,0x626337,g);
  const oval=(X,Y,Z,w,h,d,c=fur)=>ball(X,Y,Z,w,h,d,c,g);
  const rod=(a,b,r,c=fur)=>bar(a,b,r,c,g);
  function eyes(x,y,w){for(const s of [-1,1])oval(x,y,s*w,.073,.085,.055,black)}
  if(id===6||id===11){
   const pink=id===6;
   for(const s of [-1,1])rod([0,0,.24*s],[0,1.65,.24*s],.065,0xc97948);
   oval(0,1.7,0,.96,.53,.58);oval(-.2,1.76,.42,.71,.37,.22,pink?0xf9a193:ivory);
   rod([.58,1.9,0],[.3,2.62,0],.115);rod([.3,2.62,0],[.85,3.54,0],.115);
   oval(.91,3.53,0,.29,.26,.23);eyes(1.02,3.61,.21);
   rod([1.13,3.5,0],[1.45,3.4,0],.12,orange);rod([1.45,3.4,0],[1.5,3.25,0],.1,black)
  }else if(id===7){
   oval(0,1,0,.67,1,.65);oval(.32,.98,0,.46,.88,.57,ivory);oval(.04,1.91,0,.59,.56,.58);
   eyes(.4,2.02,.405);rod([.48,1.93,0],[.92,1.84,0],.13,orange);
   for(const s of [-1,1]){oval(.25,.095,.34*s,.44,.1,.24,orange);rod([.05,1.55,.6*s],[-.18,.56,.89*s],.14)}
  }else if(id===10){
   oval(0,.58,0,1.33,.68,1,0x635530);oval(1.3,.52,0,.43,.33,.32);eyes(1.46,.63,.29);
   for(const i of [-1,0,1])oval(i*.62,1.09-.13*i*i,0,.36,.19,.53,fur);
   for(const s of [-1,1])for(const a of [-1,1])oval(a*.77,.23,s*.62,.3,.28,.33)
  }else{
   const long=id===0||id===8,heavy=id===1||id===5;
   const h=id===0?2.75:long?2.05:heavy?1.95:1.41;
   const r=heavy?1.1:.76,head=long?(id===0?5.64:3.64):h+.49;
   oval(0,h,0,1.64,r,r*.79);
   for(const s of [-1,1])for(const a of [-1,1]){
    const c=id===4?black:fur,X=s*1.03,Z=a*r*.48;
    rod([X,h,Z],[X+s*.08,.14,Z],heavy?.34:long?.14:.21,c);
    oval(X+s*.08,.135,Z,heavy?.36:.235,.15,heavy?.35:.19,id===2||long?black:c)
   }
   rod([.91,h,0],[1.64,head,0],long?.35:.58,id===4?black:fur);
   if(id===3)oval(1.46,head,0,.87,.95,.94,0x874125);
   oval(1.81,head,0,.72,heavy?.79:.61,heavy?.78:.61);
   oval(2.31,head-.17,0,.47,.29,.43,id===2?black:id===1?gray:0xe6bc8b);
   for(const s of [-1,1]){
    oval(1.57,head+.42,s*.47,.21,.3,.17,id===4?black:fur);
    if(id===1)oval(1.45,head,s*.84,.51,.89,.26,0x6a8086);
    if(id===4)oval(2.14,head+.06,s*.46,.21,.25,.14,black);
    if(id===0)rod([1.76,head+.4,s*.21],[1.7,head+.95,s*.21],.081,0x76472b);
    if(id===0||id===2)for(let k=0;k<8;k++){
     const a=(k-3.5)*.33;
     oval(a,h+.07*Math.sin(k),s*.55*Math.sqrt(1-a*a/2.7),id===2?.083:.17,id===2?.54:.27,.09,id===2?black:0x934519);
     if(id===0)oval(1.15+k*.073,3.4+k*.26,.31*s,.13,.115,.06,0x934519)
    }
   }
   eyes(2.18,head+.1,heavy?.65:.49);
   if(id===1){
    rod([2.38,head,0],[2.65,.61,0],.23);rod([2.65,.61,0],[3,.82,0],.19);
    for(const s of [-1,1])rod([2.24,head-.3,s*.43],[2.99,head-.64,s*.44],.088,ivory)
   }
   if(id===5)put('cone',2.52,head+.47,0,.22,.87,.22,ivory,g);
   if(id===8)for(const a of [-.65,.48])oval(a,h+.53,0,.6,.61,.53);
   rod([-1.45,h,0],[-1.85,h-.87,0],.064);oval(-1.85,h-.9,0,.12,.19,.12,black)
  }
  g.scale.setScalar(scale);
  animate(t=>{
   const a=t*.107+phase;g.position.x=x+4*Math.sin(a);g.position.z=z+2*Math.cos(a);
   g.rotation.y=Math.atan2(2*Math.sin(a),4*Math.cos(a));g.rotation.z=.017*Math.sin(3*t+phase)
  })
 }
 names.forEach((name,id)=>{
  const x=-180+120*(id%4),z=-140+Math.floor(id/4)*140;
  const water=id===6||id===7;
  path(x,z,96,112,[0xbfc26a,0xc99557,0xabbe6b,0xc4a664,0x659448,0xb49266,0x99ac73,0xbed8d1,0xe8c385,0x799253,0x92ad61,0xc9ae61][id],.051);
  block(x,z,97,113);
  for(const s of [-1,1]){
   for(let i=-48;i<=48;i+=8)cyl(x+i,1.13,z+s*56,.28,2.26,0x67452e);
   for(let i=-48;i<=48;i+=8)cyl(x+s*48,1.13,z+i,.28,2.26,0x67452e);
   for(const y of [.65,1.91]){
    box(x,y,z+s*56,96,.18,.18,0x6c4a2d);box(x+s*48,y,z,.18,.18,112,0x6c4a2d)
   }
   for(let i=0;i<6;i++)tree(x+s*(36+rnd()*7),z-43+i*16,6+rnd()*7,false);
   sign(x,3,z+s*56,15,name);
   for(const a of [-1,1])cyl(x+a*6,1.5,z+s*56,.22,3,0x70462c)
  }
  const shade=id===7?0xe9f9ff:0x766858;
  for(let i=0;i<21;i++)put('rock',x-34+rnd()*68,.48,z-32-rnd()*18,3+rnd()*6,3+rnd()*6,4+rnd()*5,shade);
  for(let i=0;i<8;i++)tree(x-32+i*9,z-45+rnd()*10,8+rnd()*9,false);
  ball(x-12,.045,z-11,water?31:20,.24,water?26:14,0x36989d);
  for(let i=0;i<90;i++)put('rock',x-44+rnd()*88,.2,z-51+rnd()*101,.63,.25+rnd()*.6,.66,0x7d913a);
  for(let i=0;i<(water?16:7);i++){
   const X=x+(i%4-1.5)*15,Z=z+(i<4?39:i<8?19:i<12?4:-18);
   animal(id,X,Z,(i%3===0?1.03:1.48)*(id===6?.75:1),i*1.8+id)
  }
 })
}
