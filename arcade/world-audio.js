// Original procedural environmental soundscape; no music, recordings or network
// dependencies. AudioContext unlock occurs only after a user gesture.
export function createWorldAudio(){
 let context=null,master=null,motor=null,wind=null,surf=null,rain=null,city=null,room=null,active=false,volume=.65,mute=false,footClock=0,birdClock=3,steps=0,zone='city',weather='clear',lastUnlocked=false;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function noiseBuffer(seconds=2){
  const length=Math.floor(context.sampleRate*seconds),buffer=context.createBuffer(1,length,context.sampleRate),d=buffer.getChannelData(0);let last=0,seed=5721331;
  for(let i=0;i<length;i++){seed=(1664525*seed+1013904223)>>>0;const white=seed/4294967296*2-1;last=(last+.035*white)/1.035;d[i]=white*.58+last*1.8}
  return buffer
 }
 function loopNoise(type,freq,q,buffer){
  const src=context.createBufferSource();src.buffer=buffer;src.loop=true;const filter=context.createBiquadFilter();filter.type=type;filter.frequency.value=freq;filter.Q.value=q;
  const gain=context.createGain();gain.gain.value=0;src.connect(filter).connect(gain).connect(master);src.start();return {src,filter,gain}
 }
 function ensure(){
  if(context)return;
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)throw new Error('Web Audio not supported');
  context=new AC();master=context.createGain();master.gain.value=0;master.connect(context.destination);const buffer=noiseBuffer(4);
  motor=loopNoise('bandpass',90,.78,buffer);wind=loopNoise('lowpass',620,.55,buffer);surf=loopNoise('lowpass',250,.75,buffer);rain=loopNoise('highpass',1600,.5,buffer);city=loopNoise('lowpass',135,.6,buffer);room=loopNoise('lowpass',410,.4,buffer);
 }
 function gain(layer,target,tc=.35){if(layer&&context)layer.gain.gain.setTargetAtTime(target,context.currentTime,tc)}
 function mixMaster(){if(master&&context)master.gain.setTargetAtTime(active&&!mute?volume:0,context.currentTime,.12)}
 async function unlock(){try{ensure();if(context.state==='suspended')await context.resume();lastUnlocked=context.state==='running';mixMaster();return lastUnlocked}catch{return false}}
 function setSettings(settings={}){if(Number.isFinite(settings.volume))volume=clamp(settings.volume,0,1);if(typeof settings.mute==='boolean')mute=settings.mute;mixMaster()}
 function setActive(on){active=!!on;if(!active){for(const a of [wind,surf,rain,city,room,motor])gain(a,0,.13);footClock=0}mixMaster()}
 function footstep(surface='paved',run=false,side=0){
  if(!context||!active||mute)return;const now=context.currentTime,s=surface==='forest'?.21:surface==='bridge'?.13:.095,length= Math.floor(context.sampleRate*s);
  const buffer=context.createBuffer(1,length,context.sampleRate),d=buffer.getChannelData(0);let seed=steps+1253,last=0;
  for(let i=0;i<length;i++){seed=(1664525*seed+1013904223)>>>0;const w=seed/4294967296*2-1,env=Math.exp(-i/length*5);last=(last*.77+w*.23);d[i]=(w*.5+last*.55)*env}
  const src=context.createBufferSource();src.buffer=buffer;const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=surface==='forest'?1800:surface==='bridge'?1000:1300;const g=context.createGain();g.gain.setValueAtTime(run?.29:.20,now);g.gain.exponentialRampToValueAtTime(.001,now+s+.02);
  src.connect(filter).connect(g);if(context.createStereoPanner){const p=context.createStereoPanner();p.pan.value=side*.2;g.connect(p).connect(master)}else g.connect(master);src.start(now);src.stop(now+s+.035);
  // A short soft impact impulse underneath each shoe noise.
  const thud=context.createOscillator(),tg=context.createGain();thud.type='sine';thud.frequency.setValueAtTime(surface==='bridge'?90:113,now);thud.frequency.exponentialRampToValueAtTime(46,now+.075);tg.gain.setValueAtTime(.045,now);tg.gain.exponentialRampToValueAtTime(.001,now+.085);thud.connect(tg).connect(master);thud.start(now);thud.stop(now+.09);steps++;
 }
 function bird(){
  if(!context||!active||mute)return;const now=context.currentTime;
  for(let i=0;i<3;i++){const o=context.createOscillator(),g=context.createGain(),t=now+i*.125;o.type='sine';o.frequency.setValueAtTime(1850+i*100,t);o.frequency.exponentialRampToValueAtTime(3000+i*200,t+.065);o.frequency.exponentialRampToValueAtTime(1700,t+.11);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.018,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.115);o.connect(g).connect(master);o.start(t);o.stop(t+.12)}
 }
 function cue(){if(!context||!active||mute)return;const now=context.currentTime,o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(320,now);o.frequency.exponentialRampToValueAtTime(465,now+.09);g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(.035,now+.018);g.gain.exponentialRampToValueAtTime(.001,now+.15);o.connect(g).connect(master);o.start(now);o.stop(now+.16)}
 let elapsed=0,lastMix=-1;
 function update(dt,{zone:newZone='city',ride=null,moving=false,running=false,weather:wx='clear',rainAmount=0,night=false}={}){
  if(!context||!active)return;dt=clamp(dt,0,.1);elapsed+=dt;
  if(newZone!==zone){zone=newZone;cue()}weather=wx;
  const indoor=zone==='gallery'||zone==='tunnel-inside',seaside=['marina','coast','bridge','dhow','carrier','museum'].includes(zone),forest=zone==='forest',urban=['city','airfield','yard','mist','sunvale','ember','depot','aurora','helio','delta'].includes(zone);
  let r=Number.isFinite(rainAmount)?rainAmount:weather==='rain'?1:0;if(weather==='rain')r=Math.max(r,.35);
  if(elapsed-lastMix>.12){lastMix=elapsed;
   const rpm=Math.min(1,(ride?.speed||0)/(ride?.air?55:20));
   motor.filter.frequency.setTargetAtTime((ride?.air?180:68)+125*rpm,context.currentTime,.13);
   gain(motor,ride?.motion?.09+.1*rpm:0,.15);
   gain(wind,indoor?.006:forest?.043:.025+(r*.018));gain(surf,seaside?.055+Math.sin(elapsed*.67)*.018:0);gain(rain,indoor?r*.014:r*.09);gain(city,urban?.032:0);gain(room,indoor?.026:0);}
  if(moving){footClock-=dt;if(footClock<=0){footstep(forest?'forest':zone==='bridge'?'bridge':indoor?'interior':'paved',running,steps%2?1:-1);footClock=running?.285:.49}}else footClock=0;
  birdClock-=dt;if(birdClock<=0){if(!indoor&&!night&&r<.15&&(forest||urban||seaside))bird();birdClock=4.2+(steps%5)*.53}
 }
 const status=()=>({supported:!!(globalThis.AudioContext||globalThis.webkitAudioContext),unlocked:lastUnlocked,state:context?.state||'not-started',active,volume,mute,zone,weather,footsteps:steps});
 return {unlock,setSettings,setActive,update,cue,status};
}
