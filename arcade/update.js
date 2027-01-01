const REPO = 'aliahmadiannight77-lgtm/atlasforge-game';
export const MANIFEST_URL = 'https://raw.githubusercontent.com/' + REPO + '/main/arcade/release.json';
const RELEASE_PREFIX = 'https://github.com/' + REPO + '/releases/download/';
const CHECK_INTERVAL = 15 * 60 * 1000;
const TIMEOUT = 8000;
export const PRISM_VERSION = '1.0.2';
const parseVersion = value => typeof value === 'string' && /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(value) ? value.split('.').map(Number) : null;
export function compareVersions(a,b) {
  const x=parseVersion(a),y=parseVersion(b);
  if(!x||!y) return NaN;
  for(let i=0;i<3;i++) if(x[i]!==y[i]) return Math.sign(x[i]-y[i]);
  return 0;
}
function asset(value, version, suffix) {
  if(!value || typeof value!=='object' || typeof value.url!=='string' || !/^[a-f\d]{64}$/i.test(value.sha256||'') || /^0+$/.test(value.sha256)) return null;
  const filename = value.url.startsWith(RELEASE_PREFIX+'v'+version+'/') ? value.url.slice((RELEASE_PREFIX+'v'+version+'/').length) : '';
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,130}$/.test(filename) || !filename.toLowerCase().endsWith(suffix)) return null;
  return {url:value.url,sha256:value.sha256.toLowerCase()};
}
export function validateManifest(data) {
  if(!data||!parseVersion(data.version)) return null;
  let web=null;
  try {
    const url=new URL(data.web?.url);
    if(url.protocol==='https:' && !url.username && !url.password && !url.hash) web={url:url.href};
  } catch {}
  const windows=asset(data.windows,data.version,'.exe');
  const apk=asset(data.android,data.version,'.apk'), code=data.android?.versionCode;
  const android=apk && Number.isSafeInteger(code) && code>0 && code<=2147483647 ? {...apk,versionCode:code} : null;
  return {version:data.version,web,windows,android};
}
async function fetchJSON(url,options={}) {
  const controller = new AbortController(), timeout=setTimeout(()=>controller.abort(),TIMEOUT);
  try {
    const response=await fetch(url,{...options,cache:'no-store',signal:controller.signal});
    if(!response.ok) throw new Error('HTTP '+response.status);
    return await response.json();
  }finally{clearTimeout(timeout)}
}
async function readManifest(platform){
  const urls=platform==='web'?[new URL('release.json',location.href).href,MANIFEST_URL]:[MANIFEST_URL];
  for(const url of urls) try {
    const data=validateManifest(await fetchJSON(url,{credentials:'omit'}));
    if(data) return data;
  } catch {}
  throw new Error('manifest unavailable');
}
function loopback(){return location.protocol==='http:' && location.hostname==='127.0.0.1'}
function label(version){return 'v'+version}
function nativeBridge(){
  try {
    const bridge=window.PrismAndroid;
    const version=String(bridge?.getVersion?.()||'');
    if(parseVersion(version) && typeof bridge.checkForUpdate==='function') return {bridge,version,code:Number(bridge.getVersionCode?.()||0)};
  } catch {}
  return null;
}

export function createUpdateUI(){
  const checkBtn=document.getElementById('prismUpdateBtn'), badge=document.getElementById('prismVersionBadge'),
    menuBtn=document.getElementById('prismUpdateMenuBtn'), dialog=document.getElementById('prismUpdateDialog');
  if(!checkBtn||!badge||!menuBtn||!dialog)return null;
  const title=document.getElementById('prismUpdateTitle'), message=document.getElementById('prismUpdateMessage'),
    local=document.getElementById('prismUpdateCurrent'), remote=document.getElementById('prismUpdateLatest'),
    action=document.getElementById('prismUpdateApply'), retry=document.getElementById('prismUpdateRetry');
  const native=nativeBridge();
  let platform=native?'android':'web', version=native?.version||PRISM_VERSION, desktop=null,
    registration=null, latest=null, busy=false, applying=false, pending=null, checked=0, disposed=false, nativeTimeout=null, announcedVersion=null;
  function setVersion(v){version=v;badge.textContent=label(v); local.textContent=label(v);}
  setVersion(version);
  function open(){if(!dialog.open)dialog.showModal();}
  function setStatus(state){
    dialog.dataset.state=state;
    checkBtn.dataset.state=state;
    menuBtn.dataset.state=state;
    if(platform==='windows'){menuBtn.textContent=state==='available'?'نسخه جدید آماده نصب · به‌روزرسانی':'بررسی به‌روزرسانی';checkBtn.title=state==='available'?'نسخه جدید آماده نصب است':'بررسی به‌روزرسانی';}
  }
  function render(mode,text,release=null){
    setStatus(mode);
    title.textContent=({checking:'در حال بررسی نسخه',current:'آخرین نسخه نصب است',available:'نسخه جدید آماده است',unavailable:'نسخه جدید اعلام شده',error:'بررسی ناموفق بود',applying:'در حال آماده‌سازی',staged:'به‌روزرسانی آماده است'})[mode]||'به‌روزرسانی';
    message.textContent=text;
    remote.textContent=release?label(release.version):'—';
    action.hidden=mode!=='available'||platform==='android';
    action.disabled=applying;
    action.textContent=platform==='windows'?'نصب نسخه جدید':'بارگذاری نسخه جدید';
    retry.hidden=mode==='applying'||mode==='staged';
  }
  function statusFor(data){
    latest=data;
    if(compareVersions(data.version,version)===1 || (platform==='android'&&data.android&&data.android.versionCode>native.code)){
      if(platform==='windows'&&!desktop?.updateSupported){
        render('unavailable','به‌روزرسانی خودکار روی این سیستم در دسترس نیست.',data);
      }else if(platform==='windows'&&!data.windows){
        render('unavailable','بسته معتبر ویندوز هنوز منتشر نشده است.',data);
      }else if(platform==='android'&&!data.android){
        render('unavailable','بسته معتبر اندروید هنوز منتشر نشده است.',data);
      }else{
        render('available', platform==='windows'?'نسخه جدید پس از تأیید شما دریافت و صحت فایل بررسی می‌شود.':platform==='android'?'برای بررسی نصب امن، دکمهٔ بررسی را بزنید.':'با بارگذاری مجدد، نسخه منتشرشده دریافت می‌شود. پیشرفت ذخیره‌شده حفظ می‌شود.',data);
        // Show an automatic notice once per newer desktop release, without interrupting gameplay.
        if(platform==='windows'&&announcedVersion!==data.version&&menuBtn.getClientRects().length){announcedVersion=data.version;open();}
      }
    }else{
      render('current','نسخه فعلی به‌روز است.',data);
    }
  }
  async function connect(){
    if(native)return;
    if(loopback())try {
      const info=await fetchJSON('/__prism/info',{credentials:'same-origin'});
      if(info.platform==='windows' && parseVersion(info.version) && typeof info.token==='string' && info.token.length>=16 && info.manifestUrl===MANIFEST_URL){
        platform='windows';desktop=info;setVersion(info.version);return;
      }
    } catch {}
    if(platform==='web' && !loopback() && 'serviceWorker' in navigator && location.protocol==='https:')try{
      registration=await navigator.serviceWorker.register(new URL('sw.js',location.href),{updateViaCache:'none'});
    }catch{}
  }
  const connected=connect();
  async function check({interactive=false,nativeDialog=interactive}={}){
    if(disposed)return;
    if(interactive)open();
    if(applying)return;
    await connected;
    if(platform==='android' && nativeDialog){
      if(pending)await pending;
      if(busy)return;
      busy=true;render('checking','در حال بررسی نسخه از طریق نصب‌کننده امن اندروید.');
      try{
        native.bridge.checkForUpdate();
        clearTimeout(nativeTimeout);nativeTimeout=setTimeout(()=>{busy=false;render('error','اگر پنجره بررسی اندروید ظاهر نشد، دوباره امتحان کنید.');},60000);
      }catch{busy=false;render('error','ارتباط با نصب‌کننده برقرار نشد.');}
      return;
    }
    if(pending)return pending;
    if(busy)return;
    busy=true;
    if(interactive||!latest)render('checking','در حال دریافت اطلاعات انتشار.');
    pending=(async()=>{
      try{
        const data=await readManifest(platform);
        statusFor(data);checked=Date.now();
        if(registration)registration.update().catch(()=>{});
      }catch{
        if(!disposed){render('error','اینترنت یا سرور انتشار در دسترس نیست. دوباره امتحان کنید.');}
        checked=Date.now();
      }finally{busy=false;pending=null}
    })();
    return pending;
  }
  function beforeApply(){
    window.dispatchEvent(new CustomEvent('prism-before-update',{detail:{version:latest?.version,platform}}));
  }
  async function reloadFresh(){
    if(registration){
      try{await Promise.race([registration.update(),new Promise(r=>setTimeout(r,1800))])}catch{}
      if(registration.waiting){
        await new Promise(resolve=>{
          let timer;const finished=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',finished);resolve()};
          navigator.serviceWorker.addEventListener('controllerchange',finished);
          timer=setTimeout(finished,2500);
          registration.waiting.postMessage({type:'PRISM_ACTIVATE'});
        });
      }
    }
    const url=new URL(location.href);
    url.searchParams.set('prismVersion',latest.version);
    location.replace(url.href);
  }
  async function apply(){
    if(applying||!latest||compareVersions(latest.version,version)!==1||dialog.dataset.state!=='available')return;
    applying=true;beforeApply();render('applying',platform==='windows'?'بسته رسمی در حال دریافت و بررسی است.':'در حال دریافت فایل‌های نسخه جدید.',latest);
    if(platform==='web'){await reloadFresh();return;}
    if(platform!=='windows'||!desktop?.updateSupported||!latest.windows){applying=false;render('error','نصب خودکار در دسترس نیست.');return;}
    try{
      // Native download and verification may take a long time. Do not duplicate the request.
      const response=await fetch('/__prism/update',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({token:desktop.token,version:latest.version})});
      if(!response.ok)throw new Error('HTTP '+response.status);
      const result=await response.json();
      if(response.status!==202||!result.ok||result.status!=='staged'||result.version!==latest.version)throw new Error('invalid result');
      render('staged','نسخه جدید آماده نصب است. برنامه برای تکمیل به‌روزرسانی دوباره اجرا خواهد شد.',latest);
    }catch{
      applying=false;render('error','به‌روزرسانی کامل نشد. نسخه فعلی تغییری نکرده است؛ دوباره بررسی کنید.');
    }
  }
  function androidEvent(event){
    if(platform!=='android')return;
    const {status,version:v}=event.detail||{};
    if(status==='checking')return;
    clearTimeout(nativeTimeout);busy=false;
    const known=parseVersion(v)?{version:v}:latest;
    const messages={current:'نسخه فعلی به‌روز است.',available:'نسخه جدید یافت شد؛ نصب تنها با تأیید شما انجام می‌شود.',downloading:'نصب‌کننده اندروید بسته را دریافت می‌کند.',installer:'برای نصب، مراحل اندروید را دنبال کنید.',error:'بررسی یا دریافت بسته انجام نشد. دوباره امتحان کنید.'};
    if(messages[status])render(status==='installer'?'staged':status==='downloading'?'applying':status,messages[status],known);
  }
  function visibleRefresh(){if(!document.hidden && Date.now()-checked>=CHECK_INTERVAL)check({interactive:false});}
  const timer=setInterval(visibleRefresh,CHECK_INTERVAL);
  // Prevent keyboard controls of the game from responding to dialog navigation.
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{if(applying){e.preventDefault();}});
  document.getElementById('prismUpdateClose').addEventListener('click',()=>dialog.close());
  checkBtn.addEventListener('click',()=>check({interactive:true}));
  menuBtn.addEventListener('click',()=>check({interactive:true}));
  retry.addEventListener('click',()=>check({interactive:true}));
  action.addEventListener('click',apply);
  document.addEventListener('visibilitychange',visibleRefresh);
  window.addEventListener('prism-android-update',androidEvent);
  connected.then(()=>visibleRefresh());
  return {check, getStatus:()=>({platform,version,latest,applying,state:dialog.dataset.state}),destroy(){disposed=true;clearInterval(timer);clearTimeout(nativeTimeout);document.removeEventListener('visibilitychange',visibleRefresh);window.removeEventListener('prism-android-update',androidEvent)}};
}
if(typeof document!=='undefined')createUpdateUI();
