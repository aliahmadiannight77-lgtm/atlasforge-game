import {graphics} from './rendering.js';
// Lightweight, purely visual weather and time simulation for Operation Prism.
// All weather effects are procedural. Rain is one camera-local batch, no textures
// or external resources. No game combat or vehicle systems are coupled to it.
export const DAY_LENGTH_SECONDS = 36 * 60;
export function createWeather(T, scene) {
 const group = new T.Group();
 group.name = 'WeatherFX';
 group.visible = false;
 if (scene) scene.add(group);
 const profiles = {
  clear:  {cloud:.07,rain:0,fog:0},
  cloudy: {cloud:.86,rain:0,fog:.12},
  rain:   {cloud:.96,rain:.92,fog:.30},
  fog:    {cloud:.54,rain:0,fog:.86}
 };
 const automatic = [
  {name:'clear',seconds:32},{name:'cloudy',seconds:28},
  {name:'rain',seconds:36},{name:'cloudy',seconds:22},
  {name:'fog',seconds:27},{name:'clear',seconds:40}
 ];
 const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
 const smooth = (a,b,v) => { const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k); };
 let mode='auto', weather='clear', autoIndex=0, autoElapsed=0;
 let dayMode='auto', hour=10.1, clockSeconds=0, indoors=false;
 let cloud=profiles.clear.cloud, rain=0, fog=0;
 const state={
  mode,weather,dayMode,hour,timeLabel:'10:06',night:0,sun:1,
  cloud,rain,fog,indoors,sunIntensity:2.5,ambientIntensity:1.85,
  fogColor:0xabc8d7,sunColor:0xffe1b5,sunDirection:[-.55,.71,.42],
  rainParticles:0,time:0,dayLengthSeconds:DAY_LENGTH_SECONDS
 };
 const dayFog=new T.Color(0xaecbd9), nightFog=new T.Color(0x20334a);
 const moistFog=new T.Color(0x9baab4), nightMoistFog=new T.Color(0x344456);
 const daylightColor=new T.Color(0xffe5be), twilightColor=new T.Color(0xf4ad7b), moonColor=new T.Color(0xa9c7ff);
 const colorA=new T.Color(), colorB=new T.Color();
 function formatTime(value) {
  const mins=Math.floor(value*60+.00001)%1440;
  return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
 }
 function refreshStatus() {
  const angle=(hour-6)/24*Math.PI*2, altitude=Math.sin(angle);
  const daylight=smooth(-.13,.22,altitude), night=1-daylight;
  const cloudFx=indoors?0:cloud, rainFx=indoors?0:rain, fogFx=indoors?0:fog;
  state.mode=mode;state.weather=weather;state.dayMode=dayMode;state.hour=hour;state.timeLabel=formatTime(hour);
  state.sun=daylight;state.night=night;state.cloud=cloudFx;state.rain=rainFx;state.fog=fogFx;state.indoors=indoors;state.time=clockSeconds;
  state.sunIntensity=(.30+2.35*daylight)*(1-cloudFx*.53)*(1-fogFx*.40);
  state.ambientIntensity=(.48+1.46*daylight)*(1-cloudFx*.13);
  colorA.copy(dayFog).lerp(nightFog,night);colorB.copy(moistFog).lerp(nightMoistFog,night);
  state.fogColor=colorA.lerp(colorB,clamp(.57*cloudFx+.72*fogFx,0,1)).getHex();
  const twilight=(1-smooth(.06,.48,Math.abs(altitude)))*daylight;
  state.sunColor=colorA.copy(daylightColor).lerp(twilightColor,twilight*.80).lerp(moonColor,night).getHex();
  // Normalized artistic sun direction, usable directly in sky shaders.
  const vx=-Math.cos(angle)*.86,vy=Math.max(.08,altitude*.86),vz=.34;
  const vlen=Math.hypot(vx,vy,vz);
  state.sunDirection[0]=vx/vlen;state.sunDirection[1]=vy/vlen;state.sunDirection[2]=vz/vlen;
  return state;
 }
 function selectWeather(name, snap) {
  weather=name;
  if(snap){cloud=profiles[name].cloud;rain=profiles[name].rain;fog=profiles[name].fog}
  return refreshStatus();
 }
 function setMode(next) {
  if(next!=='auto'&&!Object.prototype.hasOwnProperty.call(profiles,next))return state;
  mode=next;autoElapsed=0;
  if(next==='auto'){
   const i=automatic.findIndex(p=>p.name===weather);
   autoIndex=i<0?0:i;
   selectWeather(automatic[autoIndex].name,false);
  }else selectWeather(next,true);
  return refreshStatus();
 }
 function setDayMode(next) {
  if(!['auto','day','night','paused'].includes(next))return state;
  dayMode=next;
  if(next==='day')hour=13;
  if(next==='night')hour=0.5;
  return refreshStatus();
 }
 function setTime(next) {
  const h=Number(next);if(!Number.isFinite(h))return state;
  hour=((h%24)+24)%24;dayMode='paused';
  return refreshStatus();
 }
 // Camera-relative rainfall with bounded position updates. Two vertices per
 // streak, all particles use one draw call. The volume follows camera motion
 // but subtracts the camera displacement to prevent a "stuck to screen" look.
 const MAX=580, radius=42, bottom=-11, top=26;
 const px=new Float32Array(MAX),py=new Float32Array(MAX),pz=new Float32Array(MAX);
 const falls=new Float32Array(MAX),lengths=new Float32Array(MAX);
 const positions=new Float32Array(MAX*6),colors=new Float32Array(MAX*6);
 let randState=0x87b1149, lastX=0,lastY=0,lastZ=0, initialized=false;
 function random(){randState=(Math.imul(randState,1664525)+1013904223)>>>0;return randState/4294967296}
 function seedDrop(i, full=true) {
  px[i]=(random()*2-1)*radius;
  pz[i]=(random()*2-1)*radius;
  py[i]=full?bottom+random()*(top-bottom):top+random()*4;
  falls[i]=14+random()*13;lengths[i]=.62+random()*1.35;
 }
 for(let i=0;i<MAX;i++)seedDrop(i);
 const rainGeometry=new T.BufferGeometry();
 const positionAttr=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
 const colorAttr=new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage);
 rainGeometry.setAttribute('position',positionAttr);
 rainGeometry.setAttribute('color',colorAttr);
 rainGeometry.setDrawRange(0,0);
 const rainMat=new T.LineBasicMaterial({
  color:0xb9d7e8,vertexColors:true,transparent:true,opacity:0,
  depthWrite:false,depthTest:true,fog:false,blending:T.NormalBlending
 });
 const rainBatch=new T.LineSegments(rainGeometry,rainMat);
 rainBatch.name='Rain streaks (one visual batch)';
 rainBatch.frustumCulled=false;
 rainBatch.renderOrder=6;
 group.add(rainBatch);
 function updateRain(dt,camera){
  if(indoors||rain<.025||!camera?.position){
   group.visible=false;initialized=false;state.rainParticles=0;return;
  }
  const cp=camera.position, deltaX=initialized?cp.x-lastX:0,deltaY=initialized?cp.y-lastY:0,deltaZ=initialized?cp.z-lastZ:0;
  const jump=!initialized||Math.abs(deltaX)+Math.abs(deltaY)+Math.abs(deltaZ)>25;
  const n=Math.round(MAX*clamp(rain,0,1)*graphics.particles/20), driftX=1.9+Math.sin(clockSeconds*.42)*.9+rain*Math.sin(clockSeconds*.9)*1.4, driftZ=.6+Math.cos(clockSeconds*.31)*.5;
  if(jump)for(let i=0;i<MAX;i++)seedDrop(i);
  for(let i=0;i<n;i++){
   if(!jump){
    px[i]+=driftX*dt-deltaX;
    py[i]-=falls[i]*dt+deltaY;
    pz[i]+=driftZ*dt-deltaZ;
   }
   if(py[i]<bottom||py[i]>top+5||Math.abs(px[i])>radius||Math.abs(pz[i])>radius)seedDrop(i,py[i]>top+5);
   const k=i*6, tail=lengths[i], sx=px[i],sy=py[i],sz=pz[i];
   positions[k]=sx;positions[k+1]=sy;positions[k+2]=sz;
   positions[k+3]=sx-driftX*.058*tail;positions[k+4]=sy+tail;positions[k+5]=sz-driftZ*.058*tail;
   // Fade the trailing endpoint and distance of a streak. Subtle gray-white
   // colours avoid turning heavy rain into a bright opaque screen overlay.
   const d=Math.hypot(sx,sy*.55,sz);
   const brightness=(1-smooth(14,radius*1.40,d))*(.48+lengths[i]*.16);
   colors[k]=brightness*.88;colors[k+1]=brightness*.97;colors[k+2]=brightness;
   colors[k+3]=brightness*.22;colors[k+4]=brightness*.27;colors[k+5]=brightness*.34;
  }
  group.position.copy(cp);
  lastX=cp.x;lastY=cp.y;lastZ=cp.z;initialized=true;
  rainMat.opacity=clamp(rain*(.56+state.night*.15),0,.72);
  rainGeometry.setDrawRange(0,n*2);positionAttr.needsUpdate=true;colorAttr.needsUpdate=true;
  group.visible=n>0;state.rainParticles=n;
 }
 function update(delta,camera,inside=false){
  const dt=clamp(Number(delta)||0,0,.25);
  indoors=!!inside;
  clockSeconds+=dt;
  // A full 24-hour visual cycle takes 36 active minutes. Manual modes
  // retain their selected hour; resuming auto continues the saved hour.
  if(dayMode==='auto')hour=(hour+dt*24/DAY_LENGTH_SECONDS)%24;
  if(mode==='auto'){
   autoElapsed+=dt;
   if(autoElapsed>=automatic[autoIndex].seconds){
    autoElapsed-=automatic[autoIndex].seconds;
    autoIndex=(autoIndex+1)%automatic.length;
    selectWeather(automatic[autoIndex].name,false);
   }
  }
  const p=profiles[weather],blend=1-Math.exp(-dt*.70);
  cloud+=(p.cloud-cloud)*blend;rain+=(p.rain-rain)*blend;fog+=(p.fog-fog)*blend;
  refreshStatus();updateRain(dt,camera);
  return state;
 }
 function status(){return state}
 function dispose(){group.removeFromParent();rainGeometry.dispose();rainMat.dispose()}
 refreshStatus();
 return {group,setMode,setDayMode,setTime,update,status,dispose};
}
