import {parks} from './energy.js';
// Operation Prism: a decorative orientation map and local-only exploration preferences.
// This UI shows the fictional world, not real geographic or operational information.
const SAVE_KEY='prism.explore.v1', SETTINGS_KEY='prism.explore.settings.v1';
const WORLD={minX:-1050,maxX:1800,minZ:-1150,maxZ:1150};
const zones={
 ...Object.fromEntries(parks.map(([id,label,name,z,icon])=>[id,{label:label+' · '+name,x:1540,z:z+119,lx:1510,lz:z-45,mark:name,icon}])),
 depot:{label:'پارکینگ و پرواز',x:1146,z:550,mark:'DEPOT',lx:1146,lz:640},
 aurora:{label:'نیروگاه اتمی',x:1130,z:795,mark:'AURORA',lx:1130,lz:885},
 helio:{label:'مزرعه خورشیدی',x:1400,z:795,mark:'HELIO',lx:1400,lz:885},
 delta:{label:'نیروگاه سیکل ترکیبی',x:1670,z:795,mark:'DELTA',lx:1670,lz:885},

 city:{label:'شهر Prism',x:0,z:84,mark:'شهر',lx:-70,lz:-105},
 marina:{label:'بندر شهر',x:145,z:100,mark:'بندر',lx:160,lz:215},
 bridge:{label:'پل معلق',x:560,z:380,mark:'پل',lx:570,lz:472},
 coast:{label:'بندر شرقی',x:1108,z:315,mark:'ساحل',lx:1070,lz:140},
 forest:{label:'جنگل Echo',x:-155,z:283,mark:'جنگل',lx:-435,lz:92},
 airfield:{label:'بازدید Northwind',x:-163,z:-209,mark:'شمال‌غرب',lx:-460,lz:-520},
 tunnel:{label:'تونل جاده‌ای',x:-151,z:355,mark:'تونل',lx:-110,lz:485},
 dhow:{label:'عرشه بازدید عمومی',x:205.6,z:104.7,mark:'عرشه',lx:250,lz:80},
 museum:{label:'اسکله موزه',x:1005,z:52,mark:'اسکله',lx:960,lz:-20},
 carrier:{label:'بازدید نمایشی ناو',x:982,z:-255,mark:'نمایش',lx:1010,lz:-340},
 gallery:{label:'گالری زیرزمینی',x:-430,z:416,mark:'گالری',lx:-505,lz:575}
};
const ZONE_COUNT=Object.keys(zones).length;
const DEFAULTS=Object.freeze({quality:'balanced',volume:.65,mute:false,weather:'auto',time:'auto',mapVisible:true});
const DEFAULT_WEATHER=[['auto','پویا'],['clear','آفتابی'],['cloudy','ابری'],['rain','بارانی'],['fog','مه‌آلود']];
const DEFAULT_TIME=[['auto','چرخه خودکار'],['day','روز'],['night','شب'],['paused','توقف چرخه']];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const normalizeYaw=n=>Math.atan2(Math.sin(n),Math.cos(n));
const normalizeHour=n=>n>=0&&n<24?n:((n%24)+24)%24;
const cleanVisited=v=>Array.isArray(v)?[...new Set(v.filter(k=>Object.hasOwn(zones,k)))]:[];
function options(raw,fallback){
 if(!Array.isArray(raw))return fallback;
 const clean=raw.map(v=>Array.isArray(v)?v:[v?.value,v?.label]).filter(v=>typeof v[0]==='string'&&v[0].length<=32&&typeof v[1]==='string');
 return clean.length?clean:fallback;
}
function safeStorage(explicit){
 try{return explicit??globalThis.localStorage??null}catch{return null}
}
function parseJSON(raw){
 try{return typeof raw==='string'?JSON.parse(raw):null}catch{return null}
}
function read(storage,key){try{return parseJSON(storage?.getItem(key))}catch{return null}}
function write(storage,key,data){try{if(!storage)return false;storage.setItem(key,JSON.stringify(data));return true}catch{return false}}
function erase(storage,key){try{if(!storage)return false;storage.removeItem(key);return true}catch{return false}}
function normalizeSettings(value,weatherOptions,timeOptions,defaults=DEFAULTS){
 const v=isObject(value)?value:{},def={...DEFAULTS,...defaults},allowed=(k,list)=>list.some(([key])=>key===v[k]);
 const fallback=(k,list)=>list.some(([key])=>key===def[k])?def[k]:list[0][0];
 return {
  quality:['low','balanced','high'].includes(v.quality)?v.quality:(['low','balanced','high'].includes(def.quality)?def.quality:DEFAULTS.quality),
  volume:finite(v.volume)?clamp(v.volume,0,1):(finite(def.volume)?clamp(def.volume,0,1):DEFAULTS.volume),
  mute:typeof v.mute==='boolean'?v.mute:!!def.mute,
  weather:allowed('weather',weatherOptions)?v.weather:fallback('weather',weatherOptions),
  time:allowed('time',timeOptions)?v.time:fallback('time',timeOptions),
  mapVisible:typeof v.mapVisible==='boolean'?v.mapVisible:def.mapVisible!==false
 };
}
function cleanPosition(value){
 if(!isObject(value))return null;const s=isObject(value.explorer)?value.explorer:value;
 if(!Object.hasOwn(zones,s.zone)||!Array.isArray(s.position)||s.position.length!==3||
    !s.position.every(finite)||!finite(s.yaw)||!finite(s.pitch))return null;
 const [x,y,z]=s.position;
 if(x<WORLD.minX||x>WORLD.maxX||z<WORLD.minZ||z>WORLD.maxZ||y< -200||y>600)return null;
 return {zone:s.zone,position:[x,y,z],yaw:normalizeYaw(s.yaw),pitch:clamp(s.pitch,-1.25,1.25)};
}
function validateSave(value,weatherOptions,timeOptions,initial){
 if(!isObject(value)||value.version!==1)return null;
 const p=cleanPosition(value);if(!p)return null;
 return {version:1,...p,settings:normalizeSettings(value.settings,weatherOptions,timeOptions,initial),visited:cleanVisited(value.visited),hour:finite(value.hour)?normalizeHour(value.hour):null,weatherAtSave:typeof value.weatherAtSave==='string'?value.weatherAtSave.slice(0,32):null,updatedAt:finite(value.updatedAt)&&value.updatedAt>0?value.updatedAt:0};
}
function copy(v){return v?JSON.parse(JSON.stringify(v)):null}
const styleText=`
#prismExploreUI{position:fixed;top:74px;left:22px;z-index:9;width:min(282px,calc(100vw - 32px));direction:rtl;pointer-events:auto;color:#ebf5f6;font-family:Tahoma,Arial,sans-serif;font-size:12px;--xui-ink:#eaf6f8;--xui-accent:#9ee4d2;--xui-border:#6eacbd55;--xui-pane:#0c2535e9}
#prismExploreUI[hidden],#prismExploreUI [hidden],#prismExploreSettings [hidden]{display:none!important}
#prismExploreUI .xui-map-card{background:var(--xui-pane);border:1px solid var(--xui-border);border-radius:12px;box-shadow:0 8px 26px #0005;overflow:hidden}
#prismExploreUI .xui-map-head{padding:9px 11px;display:flex;align-items:center;justify-content:space-between;gap:7px;border-bottom:1px solid #7aaeba35}
#prismExploreUI .xui-map-head b{font:700 12px Tahoma,sans-serif;white-space:nowrap;}
#prismExploreUI .xui-map-head small{font-size:10px;color:#a9cdd4;white-space:nowrap}
#prismExploreUI .xui-badge{font-size:9px;background:#0c1927;color:#b8dfd7;line-height:1.5;padding:2px 6px;border:1px solid #4f7b82;border-radius:3px;white-space:nowrap}
#prismExploreUI .xui-mini-canvas{width:100%;height:auto;display:block;aspect-ratio:1.54;direction:ltr;outline:none}
#prismExploreUI .xui-map-foot{display:flex;justify-content:space-between;padding:7px 10px;gap:5px;align-items:center;background:#0d2634;border-top:1px solid #7ca9b13b;font-size:10px}
#prismExploreUI .xui-map-foot span{white-space:nowrap;color:#c4dbe0}
#prismExploreUI .xui-tools{display:flex;flex-wrap:wrap;flex-direction:row;gap:6px;margin-top:6px;justify-content:flex-start;align-items:center}
#prismExploreUI .xui-btn,#prismExploreSettings .xui-btn{border:1px solid #66909e70;background:#143544;color:#eaf6f8;padding:7px 12px;border-radius:7px;font:600 12px Tahoma,sans-serif;cursor:pointer;white-space:nowrap}
#prismExploreUI .xui-btn:hover,#prismExploreSettings .xui-btn:hover{background:#216075;border-color:#90cbdc}
#prismExploreUI .xui-btn:focus-visible,#prismExploreSettings button:focus-visible,#prismExploreSettings input:focus-visible,#prismExploreSettings select:focus-visible{outline:2px solid #94f5de;outline-offset:3px}
#prismExploreUI .xui-btn:disabled,#prismExploreSettings .xui-btn:disabled{opacity:.38;cursor:default}
#prismExploreUI .xui-saved{flex:1;text-align:left;color:#b9d5d9;text-shadow:0 2px 4px #000;font-size:10px;max-width:120px}
#prismExploreSettings{z-index:100;background:#0d2130;color:#edf6f7;border:1px solid #75adbe66;border-radius:16px;box-shadow:0 20px 75px #000a;width:min(440px,calc(100vw - 24px));padding:0;max-height:calc(100vh - 28px);font-family:Tahoma,Arial,sans-serif;direction:rtl;overflow:auto}
#prismExploreSettings::backdrop{background:#061018bd;backdrop-filter:blur(4px)}
#prismExploreSettings .xui-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:20px;border-bottom:1px solid #75adbe45;}
#prismExploreSettings .xui-dialog-head h2{margin:0;font-size:17px;font-weight:700}
#prismExploreSettings .xui-dialog-head p{margin:5px 0 0;color:#8fb7c4;font-size:11px;line-height:1.5}
#prismExploreSettings .xui-dialog-body{padding:16px 20px 8px;display:flex;flex-direction:column;gap:13px}
#prismExploreSettings .xui-row{display:flex;flex-direction:row;justify-content:space-between;align-items:center;gap:12px;min-height:34px;font-size:13px;color:#d7e8ec;}
#prismExploreSettings .xui-row small{font-size:10px;color:#9ab9c1;display:block;line-height:1.5;padding-top:4px}
#prismExploreSettings select{direction:rtl;background:#16384b;border:1px solid #77aabb66;color:#e7f4f6;border-radius:7px;padding:8px;min-width:135px;font:inherit}
#prismExploreSettings input[type=range]{direction:ltr;accent-color:#8fe1ce;width:128px}
#prismExploreSettings input[type=checkbox]{accent-color:#8fe1ce;width:19px;height:19px}
#prismExploreSettings output{min-width:35px;font-size:11px;color:#9ee4d2;text-align:left}
#prismExploreSettings .xui-volume{display:flex;align-items:center;gap:5px;direction:ltr}
#prismExploreSettings .xui-sep{height:1px;border:0;background:#75adbe35;margin:4px 0}
#prismExploreSettings .xui-info{font-size:11px;color:#a7c8d1;line-height:1.65;padding:3px 0;}
#prismExploreSettings .xui-dialog-actions{padding:11px 20px 20px;display:flex;gap:7px;flex-wrap:wrap}
#prismExploreSettings .xui-primary{background:#285e59;border-color:#76bcaa;color:#e4ffef}
#prismExploreSettings .xui-danger{background:#412a30;border-color:#a87276;color:#ffd8da}
#prismExploreSettings .xui-confirm-box{margin:0 20px 20px;border:1px solid #bd7974;border-radius:9px;background:#40292e;padding:12px;font-size:12px;line-height:1.7;color:#ffe0e0}
#prismExploreSettings .xui-confirm-box div{display:flex;gap:8px;margin-top:9px}
#prismExploreUI .xui-look{min-height:34px;flex:0 0 auto}
#prismExploreUI .xui-look[aria-pressed=true]{background:#326c62;border-color:#9ee4d2;color:#effffb}
#prismExploreUI .xui-hint{display:block;padding:7px 9px;margin-top:6px;background:#0c2535ce;border:1px solid #6eacbd45;border-radius:8px;line-height:1.5;color:#c4dbe0;font-size:10px}
#prismExploreUI .xui-action{min-height:38px;margin-top:6px;width:100%;background:#275e5b;border-color:#99dbc9;color:#fff}
#prismExploreUI .xui-ride{margin-top:6px;display:grid;gap:5px;padding:8px;background:#0c2535e8;border:1px solid #6eacbd88;border-radius:8px;color:#e4f8f4;font-size:11px;line-height:1.6}
#prismExploreUI .xui-ride[hidden]{display:none}#prismExploreUI[data-riding=true] .xui-look{display:none}#prismExploreUI .xui-ride .xui-view-tools{display:grid;grid-template-columns:1fr 1fr;gap:4px}#prismExploreUI .xui-ride .xui-view-tools .xui-btn{font-size:10px;padding:6px 3px}#prismExploreUI .xui-ride .xui-btn{width:100%;background:#28605a;border-color:#99dbc9;color:#fff}#prismExploreUI .xui-ride .xui-btn[aria-pressed=true]{background:#674d24;border-color:#ffd26e;color:#fff3d9}
/* Scenic controls own the upper-right corner; pedestrian keys stay lower-left. */
#prismExploreUI[data-riding=true]{left:auto;right:18px;top:72px;width:min(232px,calc(100vw - 24px))}
#prismExploreUI[data-riding=true] .xui-hint{font-size:10px;line-height:1.45}
#prismExploreUI[data-riding=true] .xui-tools{gap:4px}#prismExploreUI[data-riding=true] .xui-tools .xui-btn{padding:6px 8px;font-size:11px}
#prismExploreUI[data-riding=true] .xui-ride .xui-btn{min-height:35px}#prismExploreUI[data-riding=true] .xui-action{min-height:35px}
body:has(#prismExploreUI[data-riding=true]:not([hidden])) #exploreHud{display:none!important}
body:has(#prismExploreUI[data-riding=true]:not([hidden])) #walkControls small{display:none!important}
@media(max-height:650px){#prismExploreUI[data-riding=true] .xui-map-card,#prismExploreUI[data-riding=true] #prismExploreMapBtn{display:none}#prismExploreUI[data-riding=true] .xui-saved{display:none}#prismExploreUI[data-riding=true] .xui-hint{display:none}}
@media(max-height:420px){#prismExploreUI[data-riding=true]{left:auto;right:10px;top:48px;width:205px}#prismExploreUI[data-riding=true] .xui-ride{margin-top:4px;padding:6px;gap:4px;line-height:1.35;font-size:11px}#prismExploreUI[data-riding=true] .xui-tools{margin-top:0}#prismExploreUI[data-riding=true] .xui-action{margin-top:4px;min-height:34px}#prismExploreUI[data-riding=true] .xui-ride .xui-btn{min-height:33px}}
@media(max-height:360px){#prismExploreUI[data-riding=true] .xui-ride small:first-of-type{display:none}#prismExploreUI[data-riding=true] .xui-ride{padding:4px;gap:2px}#prismExploreUI[data-riding=true]{max-height:calc(100dvh - 50px);overflow:auto}}
@media(pointer:coarse){#prismExploreUI .xui-look{display:none}#prismExploreUI .xui-hint{display:none}}
@media(max-width:700px){#prismExploreUI{top:72px;left:10px;width:min(198px,calc(100vw - 20px))}#prismExploreUI .xui-map-head{padding:6px 7px}#prismExploreUI .xui-map-head b,#prismExploreUI .xui-map-head small{font-size:10px}#prismExploreUI .xui-map-foot{padding:5px 7px;font-size:9px}#prismExploreUI .xui-badge{font-size:8px}#prismExploreUI .xui-btn{font-size:10px;padding:6px 8px}#prismExploreUI .xui-saved{font-size:8px}}
@media(max-height:500px) and (orientation:landscape){#prismExploreUI[data-riding=true] .xui-map-card{display:none}#prismExploreUI[data-riding=true] .xui-hint{display:none}#prismExploreUI{top:48px;width:164px;left:10px}#prismExploreUI .xui-map-foot{padding:4px 6px}#prismExploreUI .xui-map-head{padding:4px 6px}.xui-map-head small{display:none}#prismExploreUI[data-riding=true]{left:auto;right:10px;top:48px;width:205px}}
`;

function createButton(label,extra=''){const b=document.createElement('button');b.type='button';b.className='xui-btn '+extra;b.textContent=label;return b}
function createSelect(values,id){const el=document.createElement('select');el.id=id;for(const [value,label] of values){const opt=document.createElement('option');opt.value=value;opt.textContent=label;el.append(opt)}return el}
function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el}
function addRow(parent,label,control,hint){const row=node('label',undefined,'xui-row'),lhs=node('span',label);if(hint)lhs.append(node('small',hint));row.append(lhs,control);if(control.id)row.htmlFor=control.id;parent.append(row);return row}
function weatherFromContext(ctx){
 if(typeof ctx==='string')return {weather:ctx};
 if(!isObject(ctx))return {};
 const weather=typeof ctx.weather==='string'?ctx.weather:typeof ctx.type==='string'?ctx.type:undefined;
 const timeLabel=typeof ctx.timeLabel==='string'?ctx.timeLabel:typeof ctx.time==='string'&&ctx.time.includes(':')?ctx.time:undefined;
 const hour=finite(ctx.hour)?normalizeHour(ctx.hour):undefined;
 const night=typeof ctx.night==='boolean'?ctx.night:undefined;
 // Context is the effective current environment, never a preference. In
 // particular, auto weather should stay auto as clear/rain/fog transition.
 return {...(weather?{weather}:{}),...(timeLabel?{timeLabel}:{}),...(finite(hour)?{hour}:{}),...(night!==undefined?{night}:{})};
}
function screenPoint(x,z,w,h,p=11){return [p+((x-WORLD.minX)/(WORLD.maxX-WORLD.minX))*(w-2*p),p+((z-WORLD.minZ)/(WORLD.maxZ-WORLD.minZ))*(h-2*p)]}
function bearing(yaw){let n=Math.round(((Math.PI-yaw)*180/Math.PI%360+360)%360)%360;return n}
function directionLabel(n){return ['شمال','شمال‌شرق','شرق','جنوب‌شرق','جنوب','جنوب‌غرب','غرب','شمال‌غرب'][Math.round(n/45)%8]}
function equalPosition(a,b){return a&&b&&a.zone===b.zone&&Math.abs(a.position[0]-b.position[0])<.1&&Math.abs(a.position[1]-b.position[1])<.1&&Math.abs(a.position[2]-b.position[2])<.1&&Math.abs(a.yaw-b.yaw)<.006&&Math.abs(a.pitch-b.pitch)<.006}

export function createExploreUI(config={}){
 const weatherOptions=options(config.weatherOptions,DEFAULT_WEATHER),timeOptions=options(config.timeOptions,DEFAULT_TIME),storage=safeStorage(config.storage);
 const initial=normalizeSettings(config.defaults,weatherOptions,timeOptions);
 let saved=validateSave(read(storage,SAVE_KEY),weatherOptions,timeOptions,initial);
 const savedConfig=read(storage,SETTINGS_KEY);
 let settings=normalizeSettings(savedConfig?.version===1?savedConfig.settings:saved?.settings,weatherOptions,timeOptions,initial);
 let visited=new Set(saved?.visited||[]),lastStatus=null,lastSafeStatus=null,lastDrawn=null,lastSaveTime=0,lastPaintTime=0,visible=false,destroyed=false,resetAnchor=null,storageWarning=false,dirty=true,lastEnvironment={hour:saved?.hour,weather:saved?.weatherAtSave};
 const style=node('style',styleText);style.dataset.prismExploreUi='1';document.head.append(style);

 const hud=node('aside');hud.id='prismExploreUI';hud.dir='rtl';hud.hidden=true;
 hud.setAttribute('aria-label','نقشه و تنظیمات گشت‌وگذار');
 const card=node('div',undefined,'xui-map-card');
 const mapHeader=node('div',undefined,'xui-map-head'),mapTitle=node('b','نقشه جهان'),mapProgress=node('small','۰ از '+ZONE_COUNT+' منطقه'),live=node('span','LIVE','xui-badge');
 mapHeader.append(mapTitle,mapProgress,live);
 const canvas=node('canvas',undefined,'xui-mini-canvas');canvas.width=616;canvas.height=400;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','نقشه خیالی گشت‌وگذار');
 const foot=node('div',undefined,'xui-map-foot'),location=node('span','شهر Prism'),compass=node('span','N · ۰°'),conditions=node('span','روز');foot.append(location,compass,conditions);
 card.append(mapHeader,canvas,foot);
 const toolbar=node('div',undefined,'xui-tools'),settingsBtn=createButton('تنظیمات'),mapBtn=createButton('نقشه'),lookBtn=createButton('نگاه آزاد','xui-look'),savedLabel=node('span','ذخیره نشده','xui-saved');
 settingsBtn.setAttribute('aria-haspopup','dialog');settingsBtn.id='prismExploreSettingsBtn';
 mapBtn.id='prismExploreMapBtn';mapBtn.setAttribute('aria-pressed','true');mapBtn.setAttribute('aria-label','نمایش یا پنهان کردن نقشه');
 savedLabel.setAttribute('aria-live','polite');
 const moveHint=node('small','WASD / فلش‌ها · کلیک روی صحنه، نگاه آزاد · Esc خروج','xui-hint');
 const actionBtn=createButton('ورود','xui-action');actionBtn.hidden=true;actionBtn.setAttribute('aria-label','تعامل با ورودی بازدید عمومی');
 const ridePanel=node('div',undefined,'xui-ride'),rideTitle=node('b','گردش نمایشی'),rideStatus=node('small','حرکت خاموش'),rideTip=node('small','برای بازگشت، مدل را داخل حلقه رنگی قرار دهید.'),rideToggle=createButton('فعال کردن حرکت · M');ridePanel.hidden=true;rideToggle.id='prismRideToggle';rideToggle.setAttribute('aria-pressed','false');const rideViews=node('div',undefined,'xui-view-tools'),rideReset=createButton('پشت مدل · R'),rideTop=createButton('نمای بالا · T');rideTop.setAttribute('aria-pressed','false');rideViews.append(rideReset,rideTop);for(const delta of [-210,210]){const zoom=createButton(delta<0?'زوم +':'زوم −');zoom.onclick=()=>document.dispatchEvent(new CustomEvent('prism:ride-zoom',{detail:delta}));rideViews.append(zoom)}ridePanel.append(rideTitle,rideStatus,rideTip,rideToggle,rideViews);
 lookBtn.setAttribute('aria-pressed','false');lookBtn.setAttribute('aria-label','فعال کردن نگاه آزاد با ماوس؛ Escape برای خروج');lookBtn.hidden=!document.documentElement.requestPointerLock;
 toolbar.append(settingsBtn,mapBtn,lookBtn,savedLabel);hud.append(card,toolbar,moveHint,ridePanel,actionBtn);(config.mount||document.body).append(hud);

 const dialog=node('dialog');dialog.id='prismExploreSettings';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','prismExploreSettingsTitle');
 const header=node('div',undefined,'xui-dialog-head'),headerText=node('div'),heading=node('h2','تنظیمات گشت‌وگذار');heading.id='prismExploreSettingsTitle';
 headerText.append(heading,node('p','تنظیم ظاهر، صدا و ذخیره محلی روی این دستگاه'));const closeBtn=createButton('بستن');closeBtn.setAttribute('aria-label','بستن تنظیمات');header.append(headerText,closeBtn);
 const body=node('div',undefined,'xui-dialog-body');
 const quality=createSelect([['low','سبک'],['balanced','متعادل'],['high','بالا']],'xuiQuality');
 const volume=node('input');volume.type='range';volume.id='xuiVolume';volume.min='0';volume.max='100';volume.step='1';volume.setAttribute('aria-label','ولوم اصلی');
 const volumeOut=node('output','۶۵٪');volumeOut.htmlFor='xuiVolume';const volumeBox=node('div',undefined,'xui-volume');volumeBox.append(volume,volumeOut);
 const mute=node('input');mute.type='checkbox';mute.id='xuiMute';
 const wx=createSelect(weatherOptions,'xuiWeather'),time=createSelect(timeOptions,'xuiTime');
 const mapVisible=node('input');mapVisible.type='checkbox';mapVisible.id='xuiMapVisible';
 addRow(body,'کیفیت گرافیک',quality,'کیفیت بالاتر ممکن است کندتر باشد.');addRow(body,'صدای اصلی',volumeBox);addRow(body,'بی‌صدا',mute);addRow(body,'آب‌وهوا',wx);addRow(body,'زمان روز',time);addRow(body,'نمایش نقشه کوچک',mapVisible);
 body.append(node('hr',undefined,'xui-sep'));
 const progress=node('div','مناطق بازدید شده: ۰ از '+ZONE_COUNT,'xui-info'),info=node('div','پیشرفت در همین مرورگر ذخیره می‌شود.','xui-info');
 progress.setAttribute('aria-live','polite');body.append(progress,info);
 const actions=node('div',undefined,'xui-dialog-actions'),saveBtn=createButton('ذخیره اکنون','xui-primary'),resumeBtn=createButton('ادامه از ذخیره'),resetBtn=createButton('پاک کردن ذخیره','xui-danger');actions.append(saveBtn,resumeBtn,resetBtn);
 const confirmBox=node('div','ذخیره موقعیت و پیشرفت بازدید پاک شود؟ تنظیمات گرافیک و صدا حفظ می‌شوند.','xui-confirm-box');confirmBox.hidden=true;confirmBox.setAttribute('role','alert');
 const confirmActions=node('div'),cancelReset=createButton('لغو'),doReset=createButton('بله، پاک کن','xui-danger');confirmActions.append(cancelReset,doReset);confirmBox.append(confirmActions);
 dialog.append(header,body,actions,confirmBox);document.body.append(dialog);

 function syncControls(){
  quality.value=settings.quality;volume.value=Math.round(settings.volume*100);volumeOut.textContent=numberFa(Math.round(settings.volume*100))+'٪';mute.checked=settings.mute;wx.value=settings.weather;time.value=settings.time;mapVisible.checked=settings.mapVisible;
  card.hidden=!settings.mapVisible;mapBtn.setAttribute('aria-pressed',String(settings.mapVisible));mapBtn.textContent=settings.mapVisible?'نقشه روشن':'نقشه خاموش';
  displayConditions();
  resumeBtn.disabled=!saved;resetBtn.disabled=!saved&&!visited.size;saveBtn.disabled=!lastStatus;
  updateProgress();dirty=true;
 }
 function displayConditions(){
  const wxCode=lastEnvironment.weather||settings.weather,timeLabel=lastEnvironment.timeLabel||(finite(lastEnvironment.hour)?String(Math.floor(lastEnvironment.hour)).padStart(2,'0')+':'+String(Math.floor(lastEnvironment.hour%1*60)).padStart(2,'0'):(timeOptions.find(o=>o[0]===settings.time)?.[1]||settings.time));
  const label=timeLabel+' · '+(weatherOptions.find(o=>o[0]===wxCode)?.[1]||wxCode);if(conditions.textContent!==label)conditions.textContent=label
 }
 function numberFa(n){try{return new Intl.NumberFormat('fa-IR').format(n)}catch{return String(n)}}
 function updateProgress(){
  const count=numberFa(visited.size);mapProgress.textContent=count+' از '+numberFa(ZONE_COUNT)+' منطقه';progress.textContent='مناطق بازدید شده: '+count+' از '+numberFa(ZONE_COUNT);
 }
 function displaySaveState(){
  if(storageWarning){savedLabel.textContent='ذخیره محلی ناموفق';info.textContent='مرورگر اجازه ذخیره محلی نداد. تغییرات این جلسه فقط موقت‌اند.'}
  else if(saved){savedLabel.textContent='✓ ذخیره شده';let stamp='این جلسه';try{if(saved.updatedAt)stamp=new Date(saved.updatedAt).toLocaleString('fa-IR',{dateStyle:'short',timeStyle:'short'})}catch{}info.textContent='آخرین ذخیره: '+stamp+' · '+zones[saved.zone].label}
  else {savedLabel.textContent='ذخیره نشده';info.textContent='پیشرفت در همین مرورگر ذخیره می‌شود.'}
  resumeBtn.disabled=!saved;resetBtn.disabled=!saved&&!visited.size;saveBtn.disabled=!lastStatus;
 }
 function persistSettings(){
  const ok=write(storage,SETTINGS_KEY,{version:1,settings});
  if(!ok)storageWarning=true;
  return ok;
 }
 function updateSettings(patch,{notify=false,changedKey}={}){
  if(!isObject(patch))return {...settings};
  const before=settings,after=normalizeSettings({...settings,...patch},weatherOptions,timeOptions,initial);
  const keys=Object.keys(DEFAULTS).filter(k=>before[k]!==after[k]);
  if(!keys.length)return {...settings};
  settings=after;persistSettings();syncControls();
  // If a player already has a saved location, propagate preferences without
  // overwriting the position or requiring the player to re-enter the world.
  if(saved){saved={...saved,settings:{...settings}};if(!write(storage,SAVE_KEY,saved))storageWarning=true}
  displaySaveState();if(notify){try{config.onSetting?.({...settings},changedKey||keys[0]);}catch(error){console.error('Exploration settings callback:',error)}}
  return {...settings}
 }
 function recordVisited(zone){
  if(Object.hasOwn(zones,zone)&&!visited.has(zone)){visited.add(zone);updateProgress();dirty=true;return true}
  return false
 }
 function save(status=lastSafeStatus??lastStatus,context={}){
  if(status?.riding&&Array.isArray(status.savePosition))status={...status,position:status.savePosition,yaw:finite(status.saveYaw)?status.saveYaw:status.yaw,pitch:finite(status.savePitch)?status.savePitch:status.pitch};
  else if(status===lastStatus&&lastSafeStatus)status=lastSafeStatus;
  const p=cleanPosition(status);if(!p)return null;
  if(resetAnchor&&equalPosition(resetAnchor,p))return null;
  resetAnchor=null;recordVisited(p.zone);lastEnvironment={...lastEnvironment,...weatherFromContext(context)};
  const next={version:1,...p,settings:{...settings},visited:[...visited],hour:finite(lastEnvironment.hour)?lastEnvironment.hour:null,weatherAtSave:lastEnvironment.weather||null,updatedAt:Date.now()};
  lastSaveTime=Date.now();
  if(!write(storage,SAVE_KEY,next)){storageWarning=true;displaySaveState();return null}
  storageWarning=false;saved=next;displaySaveState();return copy(saved)
 }
 function getSaved(){return copy(saved)}
 function getSettings(){return {...settings}}
 function showSettings(open=true){
  if(open){document.dispatchEvent(new CustomEvent('prism:look-release'));syncControls();displaySaveState();confirmBox.hidden=true;if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')}closeBtn.focus()}
  else if(dialog.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');if(visible)settingsBtn.focus()}
 }
 function activateReset(){
  if(!erase(storage,SAVE_KEY)){storageWarning=true;displaySaveState();confirmBox.hidden=true;return false}
  saved=null;visited.clear();dirty=true;resetAnchor=lastStatus?{...lastStatus,position:[...lastStatus.position]}:null;lastSaveTime=Date.now();storageWarning=false;confirmBox.hidden=true;syncControls();displaySaveState();config.onReset?.();return true
 }
 function updateLookState(event){const locked=!!event.detail?.locked;lookBtn.hidden=event.detail?.supported===false;lookBtn.setAttribute('aria-pressed',String(locked));lookBtn.textContent=locked?'خروج نگاه':'نگاه آزاد';moveHint.textContent=locked?'WASD / فلش‌ها · ماوس · Esc برای آزاد کردن نشانگر':'WASD / فلش‌ها · کلیک روی صحنه، نگاه آزاد · Esc خروج'}
 document.addEventListener('prism:look-state',updateLookState);
 lookBtn.onclick=()=>document.dispatchEvent(new CustomEvent('prism:look-toggle'));
 actionBtn.onclick=()=>{actionBtn.blur();document.dispatchEvent(new CustomEvent('prism:explore-interact'))};
 rideToggle.onclick=()=>{rideToggle.blur();document.dispatchEvent(new CustomEvent('prism:ride-toggle'))};
 rideReset.onclick=()=>{rideReset.blur();document.dispatchEvent(new CustomEvent('prism:ride-reset-view'))};rideTop.onclick=()=>{rideTop.blur();document.dispatchEvent(new CustomEvent('prism:ride-top-view'))};
 settingsBtn.onclick=()=>showSettings(true);closeBtn.onclick=()=>showSettings(false);
 mapBtn.onclick=()=>updateSettings({mapVisible:!settings.mapVisible},{notify:true,changedKey:'mapVisible'});
 quality.onchange=()=>updateSettings({quality:quality.value},{notify:true,changedKey:'quality'});
 volume.oninput=()=>{const v=Number(volume.value)/100;volumeOut.textContent=numberFa(Number(volume.value))+'٪';updateSettings({volume:v},{notify:true,changedKey:'volume'})};
 mute.onchange=()=>updateSettings({mute:mute.checked},{notify:true,changedKey:'mute'});
 wx.onchange=()=>updateSettings({weather:wx.value},{notify:true,changedKey:'weather'});
 time.onchange=()=>updateSettings({time:time.value},{notify:true,changedKey:'time'});
 mapVisible.onchange=()=>updateSettings({mapVisible:mapVisible.checked},{notify:true,changedKey:'mapVisible'});
 saveBtn.onclick=()=>{if(resetAnchor)resetAnchor=null;if(lastStatus)save(lastStatus);displaySaveState()};
 resumeBtn.onclick=()=>{const current=getSaved();if(current){resetAnchor=null;showSettings(false);config.onResume?.(current)}};
 resetBtn.onclick=()=>{confirmBox.hidden=false;cancelReset.focus()};cancelReset.onclick=()=>{confirmBox.hidden=true;resetBtn.focus()};doReset.onclick=activateReset;
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();showSettings(false)}});
 dialog.addEventListener('cancel',e=>{e.preventDefault();showSettings(false)});
 // UI buttons and select interaction must not feed the world movement handler.
 hud.addEventListener('keydown',e=>{if([' ','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.key))e.stopPropagation()});
 dialog.addEventListener('click',e=>{if(e.target===dialog)showSettings(false)});

 const W=308,H=200,staticCanvas=document.createElement('canvas');staticCanvas.width=W*2;staticCanvas.height=H*2;
 const sc=staticCanvas.getContext('2d'),ctx=canvas.getContext('2d');
 function drawBase(){
  if(!sc)return;sc.setTransform(2,0,0,2,0,0);sc.clearRect(0,0,W,H);const p=(x,z)=>screenPoint(x,z,W,H);
  const path=(pts,fill,stroke,width=1)=>{sc.beginPath();pts.forEach(([x,z],i)=>{const [a,b]=p(x,z);i?sc.lineTo(a,b):sc.moveTo(a,b)});if(fill){sc.closePath();sc.fillStyle=fill;sc.fill()}if(stroke){sc.strokeStyle=stroke;sc.lineWidth=width;sc.stroke()}};
  const sea=sc.createLinearGradient(0,0,W,H);sea.addColorStop(0,'#25596d');sea.addColorStop(1,'#163d55');sc.fillStyle=sea;sc.fillRect(0,0,W,H);
  // Sketch-land, shoreline and generalized natural features (not building plans).
  path([[-1050,-735],[175,-735],[175,-170],[198,-90],[177,170],[174,395],[176,715],[-1050,715]],'#617f64','#b3bea480');
  path([[1010,-510],[1190,-490],[1190,495],[1800,495],[1800,1120],[1000,1120],[997,440],[1002,-235],[997,-400]],'#84917b','#b5c6b070');
  path([[-1050,-735],[-760,-735],[-720,-570],[-855,-380],[-1048,-420]],'#536f55');
  path([[-1048,-240],[-840,-280],[-690,-65],[-765,52],[-1010,0]],'#4d7a58');
  path([[-890,10],[-470,-30],[-210,185],[-255,540],[-735,678],[-1050,525]],'#53785880');
  // Road ribbon layer: only generalized visitor connections.
  for(const [,,,z] of parks)path([[1375,z-190],[1705,z-190],[1705,z+190],[1375,z+190]],'#759161','#b6c79e');
  const route=(pts)=>{sc.lineCap='round';sc.lineJoin='round';path(pts,null,'#dae0c499',2.7);path(pts,null,'#39484d',1.6)};
  route([[1670,590],[1670,-690]]);
  for(const [,,,z] of parks)route([[1670,z+112],[1440,z+112]]);
  route([[1100,380],[1130,380],[1130,1030],[1670,1030],[1670,590],[1130,590]]);route([[1400,590],[1400,1030]]);route([[1040,818],[1760,818]]);
  route([[-30,84],[30,200],[48,380],[73,380],[174,380],[1012,380],[1100,380]]);
  route([[-109,-47],[-140,-112],[-130,-150],[-190,-223]]);
  route([[48,380],[-62,361],[-151,355],[-208,355],[-650,355],[-790,355],[-790,510]]);
  // Broad squares represent city and waterfront; no real sites or tactical detail.
  path([[-115,-122],[108,-122],[108,120],[-115,120]],'#b3b3a6','#e2dcbb80',.65);
  for(const q of [-70,0,70]){path([[q,-115],[q,115]],null,'#67767b',.7);path([[-106,q],[102,q]],null,'#67767b',.7)}
  path([[95,32],[180,32],[180,258],[86,258]],'#c4b185','#e8d6aa80',.6);
  path([[1020,-400],[1160,-400],[1160,472],[1020,472]],'#c2b79b','#e5dcc780',.7);
  path([[-650,-625],[-230,-625],[-230,-245],[-650,-245]],'#a5a99970','#d3d7c6aa',.8);
  // Scenic mountain ridges, foliage symbols and wave lines are illustrative.
  for(const [x,z,size] of [[-470,365,12],[-750,440,10],[-390,585,9],[-835,-73,9]]){
   const [a,b]=p(x,z);sc.beginPath();sc.moveTo(a-size,b+size*.52);sc.lineTo(a-size*.28,b-size*.65);sc.lineTo(a+size*.12,b+size*.10);sc.lineTo(a+size*.57,b-size*.48);sc.lineTo(a+size,b+size*.52);sc.closePath();sc.fillStyle='#86957f';sc.fill();sc.strokeStyle='#c5d0ab66';sc.lineWidth=.6;sc.stroke();
  }
  for(let i=0;i<65;i++){const x=-1000+((i*173+57)%830),z=-160+((i*223+18)%850);if(x>-220&&Math.abs(z)<155)continue;const [a,b]=p(x,z);sc.beginPath();sc.moveTo(a,b-2.1);sc.lineTo(a+1.5,b+1.2);sc.lineTo(a-1.5,b+1.2);sc.closePath();sc.fillStyle='#355d43a0';sc.fill()}
  for(let z=-600;z<650;z+=220){const [a,b]=p(620,z);sc.strokeStyle='#8faeb54b';sc.lineWidth=.6;for(let i=-2;i<=2;i++){sc.beginPath();sc.moveTo(a+i*19-4,b+((i*i)%3)*3);sc.quadraticCurveTo(a+i*19,b-1+((i*i)%3)*3,a+i*19+4,b+((i*i)%3)*3);sc.stroke()}}
  sc.font='9px Tahoma, Arial, sans-serif';sc.textAlign='center';sc.fillStyle='#d1e8f1ab';sc.fillText('آب‌های خیالی',...p(628,-250));
  sc.font='bold 8px Tahoma, Arial, sans-serif';sc.textBaseline='middle';
  for(const [id,zone] of Object.entries(zones)){
   const active=visited.has(id),[a,b]=p(zone.lx,zone.lz);sc.beginPath();sc.arc(a,b,active?2.6:1.9,0,Math.PI*2);sc.fillStyle=active?'#c6f5d6':'#b9c5c08c';sc.fill();sc.strokeStyle='#203743';sc.lineWidth=.9;sc.stroke();
   if(zone.icon){sc.save();sc.font='bold 12px Arial';sc.fillStyle='#ffdd8c';sc.fillText(zone.icon,a,b-2);sc.restore()}
   const text=zone.mark,tw=sc.measureText(text).width;sc.fillStyle=active?'#143b3eb8':'#263b3d9c';sc.fillRect(a-tw/2-2,b+4,tw+4,11);sc.fillStyle=active?'#ebfff0':'#d0d9d6';sc.fillText(text,a,b+9.4);
  }
  sc.textAlign='center';sc.font='bold 12px Arial,sans-serif';sc.fillStyle='#edf4ef';sc.fillText('N',14,14);sc.beginPath();sc.moveTo(14,18);sc.lineTo(11,25);sc.lineTo(17,25);sc.closePath();sc.fillStyle='#afdfcc';sc.fill();
  sc.strokeStyle='#e4f4e850';sc.lineWidth=.7;sc.strokeRect(.4,.4,W-.8,H-.8);
 }
 function drawMap(status){
  if(!ctx||!settings.mapVisible||!status)return;
  if(dirty){drawBase();dirty=false}
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(staticCanvas,0,0,canvas.width,canvas.height);ctx.setTransform(2,0,0,2,0,0);
  const [x,z]=screenPoint(status.position[0],status.position[2],W,H),a=Math.PI-status.yaw;
  if(status.zone==='gallery'){
    ctx.save();ctx.fillStyle='#0b1b2880';ctx.fillRect(0,0,W,H);ctx.font='bold 10px Tahoma, sans-serif';ctx.textAlign='right';ctx.fillStyle='#c0ead7';ctx.fillText('● زیر زمین · گالری',W-10,16);ctx.restore();
  }
  ctx.beginPath();ctx.arc(x,z,11,0,Math.PI*2);ctx.fillStyle='#85f6d927';ctx.fill();ctx.strokeStyle='#a9f5dc87';ctx.lineWidth=1;ctx.stroke();
  ctx.save();ctx.translate(x,z);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();ctx.fillStyle='#aafee0';ctx.fill();ctx.strokeStyle='#12343f';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  const n=bearing(status.yaw);
  location.textContent=zones[status.zone].label;compass.textContent=directionLabel(n)+' '+numberFa(n)+'°';
  canvas.setAttribute('aria-label',zones[status.zone].label+'؛ جهت '+directionLabel(n)+'؛ '+visited.size+' منطقه بازدید شده');
  lastDrawn=status;
 }
 function update(status,context={}){
  if(destroyed)return;
  const p=cleanPosition(status);
  if(!p)return;
  const actual=isObject(status.explorer)?status.explorer:status;
  if(actual.enabled===false)return;
  const newVisit=recordVisited(p.zone),changed=!equalPosition(lastStatus,p);
  lastStatus=p;lastSafeStatus=actual.riding&&Array.isArray(actual.savePosition)?{...p,position:actual.savePosition,yaw:finite(actual.saveYaw)?actual.saveYaw:p.yaw,pitch:finite(actual.savePitch)?actual.savePitch:p.pitch}:p;saveBtn.disabled=false;
  actionBtn.hidden=!actual.nearbyAction;actionBtn.disabled=actual.nearbyAction?.disabled===true;if(actual.nearbyAction?.label)actionBtn.textContent=actual.nearbyAction.label+' · E';
  const ride=actual.ride;hud.dataset.riding=String(!!ride);ridePanel.hidden=!ride;if(ride){rideTitle.textContent=ride.label;rideStatus.textContent=ride.canExit?'✓ آماده پیاده شدن':ride.motion?'● حرکت فعال':'○ حرکت متوقف';rideTip.textContent=ride.vehicle?(ride.air?'M پرواز یا فرود روی زمین باز · زوم کامل نمای اول شخص':'زوم کامل نمای اول شخص · R بازنشانی'):ride.parked?'داخل نشان بازگشت هستید.':('حلقه زرد را پیدا کنید و به داخل آن برگردید.');rideToggle.textContent=ride.motion?'توقف حرکت · M':'فعال کردن حرکت · M';rideToggle.setAttribute('aria-pressed',String(!!ride.motion));rideTop.setAttribute('aria-pressed',String(!!ride.topDown));moveHint.textContent='W/S حرکت · A/D چرخش · M توقف · ماوس چرخش دوربین · اسکرول زوم';}else moveHint.textContent='WASD / فلش‌ها · کلیک روی صحنه، نگاه آزاد · Esc خروج';
  lastEnvironment={...lastEnvironment,...weatherFromContext(context)};displayConditions();
  const now=Date.now(),ambientChange=finite(lastEnvironment.hour)&&(!finite(saved?.hour)||Math.abs(lastEnvironment.hour-saved.hour)>.02)||lastEnvironment.weather!==saved?.weatherAtSave;
  if((changed||newVisit||!saved||ambientChange)&&now-lastSaveTime>=4000&&!dialog.open)save(lastSafeStatus);
  if(visible&&settings.mapVisible&&(dirty||!equalPosition(lastDrawn,p))&&now-lastPaintTime>=65){drawMap(p);lastPaintTime=now}
 }
 function setVisible(value){
  const next=!!value;if(visible&&!next&&lastStatus)save(lastStatus);
  visible=next;hud.hidden=!next;if(!next){document.dispatchEvent(new CustomEvent('prism:look-release'));actionBtn.hidden=true;ridePanel.hidden=true;hud.dataset.riding='false';showSettings(false);}else{syncControls();displaySaveState();drawMap(lastStatus||saved||{zone:'city',position:[0,0,84],yaw:Math.PI,pitch:0})}
 }
 function flush(){if(lastStatus&&!destroyed)save(lastStatus)}
 function onVisibility(){if(document.visibilityState==='hidden')flush()}
 window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',onVisibility);
 function destroy(){if(destroyed)return;flush();destroyed=true;window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',onVisibility);document.removeEventListener('prism:look-state',updateLookState);hud.remove();dialog.remove();style.remove()}
 syncControls();displaySaveState();
 return {setVisible,update,save,getSaved,getSettings,updateSettings,recordVisited,showSettings,destroy,getVisited:()=>[...visited]};
}

export {WORLD as EXPLORE_WORLD_BOUNDS};
