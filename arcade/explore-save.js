import {destinations} from './festival.js';
import {parks} from './energy.js';
// Operation Prism: a decorative orientation map and local-only exploration preferences.
// This UI shows the fictional world, not real geographic or operational information.
const SAVE_KEY='prism.explore.v1', SETTINGS_KEY='prism.explore.settings.v1';
const WORLD={minX:-1050,maxX:2000,minZ:-1150,maxZ:1750};
const zones={
 uptown:{label:'شمال شهر پریزم',x:0,z:-138,lx:-10,lz:-430,mark:'شمال شهر',icon:'◆'},
 freight:{label:'اسکلهٔ تجاری بندر شهر',x:259,z:-32,lx:351,lz:-101,mark:'اسکلهٔ تجاری',icon:'⚓'},
 hydro:{label:'نیروگاه تلمبه‌ذخیره‌ای اکو',x:-360,z:36,lx:-360,lz:90,mark:'تلمبه‌ذخیره‌ای',icon:'≈'},
 crossing:{label:'پل فرودگاه شهری',x:-920,z:590,lx:-600,lz:890,mark:'پل فرودگاه'},
 ...Object.fromEntries(Object.entries(destinations).map(([id,d])=>[id,{...d,lx:d.x,lz:1460}])),
 ...Object.fromEntries(parks.map(([id,label,name,z,icon])=>[id,{label:label+' · '+name,x:1540,z:z+119,lx:1510,lz:z-45,mark:name,icon}])),
 park:{label:'پارک ساحلی',x:1052,z:546,mark:'پارک',lx:945,lz:525},
 yard:{label:'محوطه نورث‌ویند',x:-470,z:-338,mark:'سواری',lx:-470,lz:-315},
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
const DEFAULTS=Object.freeze({quality:'balanced',volume:.65,mute:false,weather:'auto',time:'auto',mapVisible:true,reducedMotion:false});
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
  reducedMotion:typeof v.reducedMotion==='boolean'?v.reducedMotion:!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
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
export {SAVE_KEY, WORLD, zones, ZONE_COUNT, DEFAULTS, DEFAULT_WEATHER, DEFAULT_TIME, clamp, isObject, finite, normalizeYaw, normalizeHour, cleanVisited, options, safeStorage, parseJSON, read, write, erase, normalizeSettings, cleanPosition, validateSave, copy, SETTINGS_KEY};
