'use strict';
const {app,BrowserWindow,dialog,session}=require('electron'),path=require('node:path'),fs=require('node:fs/promises'),{spawn}=require('node:child_process');
const {createHost,ORIGIN}=require('./host.cjs'),{migrateProfile}=require('./profile.cjs');
const base=process.platform==='win32'?path.join(process.env.LOCALAPPDATA||app.getPath('appData'),'AtlasForge','Prism'):path.join(app.getPath('appData'),'AtlasForge','Prism');
const preview=process.argv.includes('--prism-preview');
const profile=path.join(base,preview?'PreviewProfile':'DesktopProfile');
app.setPath('userData',profile);
app.setAppUserModelId('com.atlasforge.prism.desktop');
let window,host,startedInstaller=false;
if(!app.requestSingleInstanceLock()){app.quit()}else{
app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.focus()}});
app.whenReady().then(async()=>{
  const version=app.getVersion();
  // Preserve legacy Local Storage when the old browser is no longer running.
  if(!preview)await migrateProfile(base,profile).catch(()=>{});
  const root=app.isPackaged?path.join(process.resourcesPath,'arcade'):path.join(__dirname,'arcade');
  host=createHost({root,version,platform:preview?'preview':process.platform,onInstaller:async installer=>{
    if(startedInstaller)throw new Error('installer already running');
    await new Promise((resolve,reject)=>{
      const child=spawn(installer,[],{detached:true,stdio:'ignore',windowsHide:false,shell:false});
      child.once('spawn',()=>{child.unref();startedInstaller=true;resolve();setTimeout(()=>app.quit(),900)});
      child.once('error',reject);
    });
  }});
  await host.start();
  const ses=session.defaultSession;
  ses.setPermissionRequestHandler((_wc,permission,callback)=>callback(['pointerLock','fullscreen'].includes(permission)));
  ses.setPermissionCheckHandler((_wc,p)=>['pointerLock','fullscreen'].includes(p));
  ses.on('will-download',e=>e.preventDefault());
  window=new BrowserWindow({width:1280,height:800,minWidth:740,minHeight:460,show:false,backgroundColor:'#061221',title:'AtlasForge Prism',icon:path.join(__dirname,'prism.png'),autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,devTools:!app.isPackaged}});
  window.setMenu(null);
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',(event,url)=>{try{if(new URL(url).origin!==ORIGIN)event.preventDefault()}catch{event.preventDefault()}});
  window.webContents.on('will-attach-webview',e=>e.preventDefault());
  window.once('ready-to-show',()=>window.show());
  window.on('closed',()=>{window=null});
  await window.loadURL(ORIGIN+'/');
  if(process.env.PRISM_DESKTOP_SMOKE==='1'&&(!app.isPackaged||preview)){
    await new Promise(r=>setTimeout(r,6000));
    const screenshot=await window.webContents.capturePage();
    await fs.writeFile(path.join(process.cwd(),'desktop-smoke.png'),screenshot.toPNG());
    console.log('DESKTOP SMOKE',await window.webContents.executeJavaScript("JSON.stringify({title:document.title,canvas:!!document.querySelector('canvas'),url:location.href,native:typeof require==='undefined'})"));
    app.quit();
  }
}).catch(err=>{dialog.showErrorBox('AtlasForge Prism','The game could not start. Close any earlier copy and try again.\n'+err.message);app.quit()});
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>host?.close());
}
