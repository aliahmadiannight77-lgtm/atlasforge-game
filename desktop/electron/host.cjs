'use strict';
const http=require('node:http'), https=require('node:https'), fs=require('node:fs'), fsp=require('node:fs/promises'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const ORIGIN='http://127.0.0.1:39873', HOST='127.0.0.1:39873', PORT=39873;
const REPO='aliahmadiannight77-lgtm/atlasforge-game';
const MANIFEST='https://raw.githubusercontent.com/'+REPO+'/main/arcade/release.json', ASSET='AtlasForge-Prism-Windows-x64.exe';
const MAX=700*1024*1024;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.woff2':'font/woff2'};
const parseVersion=s=>typeof s==='string'&&/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(s)?s.split('.').map(Number):null;
function newer(a,b){let x=parseVersion(a),y=parseVersion(b);if(!x||!y)return false;for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false}
function validAsset(asset,version){return !!asset&&asset.url==='https://github.com/'+REPO+'/releases/download/v'+version+'/'+ASSET&&/^[a-f0-9]{64}$/i.test(asset.sha256||'')&&!/^0+$/.test(asset.sha256)}
function safeToken(a,b){return typeof a==='string'&&a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b))}
function json(res,code,data){res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(data))}
function allowedRequest(req){return req.headers.host===HOST&&(!req.headers['sec-fetch-site']||['same-origin','none'].includes(req.headers['sec-fetch-site']))&&(!req.headers.origin||req.headers.origin===ORIGIN)}
const redirects=new Set(['release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com']);
function getHTTPS(url,allowRedirect=false,depth=0){return new Promise((resolve,reject)=>{
  const u=new URL(url);
  if(u.protocol!=='https:'||u.username||u.password||u.port||depth>5)return reject(new Error('invalid URL'));
  const req=https.get(u,{headers:{'user-agent':'AtlasForge-Prism-Desktop','accept':'*/*'},timeout:30000},res=>{
    if([301,302,303,307,308].includes(res.statusCode)&&allowRedirect){res.resume();let dest;try{dest=new URL(res.headers.location,u)}catch{return reject(new Error('invalid redirect'))}if(!redirects.has(dest.hostname))return reject(new Error('untrusted redirect'));return getHTTPS(dest.href,true,depth+1).then(resolve,reject)}
    if(res.statusCode!==200){res.resume();return reject(new Error('HTTP '+res.statusCode))}
    resolve(res);
  });req.on('timeout',()=>req.destroy(new Error('timed out')));req.on('error',reject);
})}
async function body(stream,max){const parts=[];let size=0;for await(const data of stream){size+=data.length;if(size>max)throw new Error('response too large');parts.push(data)}return Buffer.concat(parts)}
async function stage(version,current){
  const data=JSON.parse((await body(await getHTTPS(MANIFEST),65536)).toString());
  if(data.version!==version||!newer(version,current)||!validAsset(data.windows,version))throw new Error('invalid release manifest');
  const dir=await fsp.mkdtemp(path.join(os.tmpdir(),'AtlasForge-Prism-update-')), target=path.join(dir,ASSET);
  try {
    const response=await getHTTPS(data.windows.url,true), hash=crypto.createHash('sha256');
    if(Number(response.headers['content-length'])>MAX){response.destroy();throw new Error('installer too large')}
    let size=0;
    const {Transform}=require('node:stream');
    const verify=new Transform({transform(buf,enc,cb){size+=buf.length;if(size>MAX)return cb(new Error('installer too large'));hash.update(buf);cb(null,buf)}});
    await pipeline(response,verify,fs.createWriteStream(target,{flags:'wx'}));
    if(hash.digest('hex')!==data.windows.sha256.toLowerCase())throw new Error('SHA256 mismatch');
    const file=await fsp.open(target,'r');try{
      const header=Buffer.alloc(64);await file.read(header,0,64,0);
      if(header.toString('ascii',0,2)!=='MZ')throw new Error('invalid Windows executable');
      const offset=header.readUInt32LE(60);if(offset+6>size)throw new Error('invalid PE');
      const pe=Buffer.alloc(6);await file.read(pe,0,6,offset);
      // NSIS installers are often 32-bit PE launchers wrapping a Windows x64 payload.
      if(pe.readUInt32LE(0)!==0x4550||![0x8664,0x14c].includes(pe.readUInt16LE(4)))throw new Error('invalid Windows executable architecture');
    }finally{await file.close()}
    return target;
  }catch(e){await fsp.rm(dir,{recursive:true,force:true}).catch(()=>{});throw e}
}
function createHost({root,version,platform=process.platform,onInstaller,log=console}){
  const token=crypto.randomBytes(32).toString('hex');
  let updating=false;
  const server=http.createServer(async(req,res)=>{
    try{
      if(!allowedRequest(req))return json(res,403,{ok:false});
      const url=new URL(req.url,ORIGIN);
      if(url.pathname==='/__prism/info'){
        if(req.method!=='GET')return json(res,405,{ok:false});
        return json(res,200,{version,platform:platform==='win32'?'windows':platform,channel:'github',manifestUrl:MANIFEST,token,updateSupported:platform==='win32'});
      }
      if(url.pathname==='/__prism/update'){
        if(req.method!=='POST')return json(res,405,{ok:false});
        if(req.headers.origin!==ORIGIN||!String(req.headers['content-type']).startsWith('application/json'))return json(res,403,{ok:false});
        const data=JSON.parse((await body(req,1024)).toString());
        if(!safeToken(data.token,token))return json(res,403,{ok:false});
        if(!newer(data.version,version)||updating)return json(res,409,{ok:false});
        if(platform!=='win32')return json(res,501,{ok:false});
        updating=true;
        try{const installer=await stage(data.version,version);
          await onInstaller(installer);
          json(res,202,{ok:true,status:'staged',version:data.version,message:'Verified installer started.'});
        }catch(e){updating=false;log.error('Update failed:',e.message);json(res,502,{ok:false})}
        return;
      }
      if(!['GET','HEAD'].includes(req.method))return json(res,405,{ok:false});
      const pathname=decodeURIComponent(url.pathname), rel=pathname==='/'?'index.html':pathname.slice(1);
      if(rel.split('/').some(s=>!s||s==='..'||s.startsWith('.'))||rel.includes('\\'))return json(res,404,{ok:false});
      const abs=path.resolve(root,rel);
      if(!abs.startsWith(path.resolve(root)+path.sep))return json(res,404,{ok:false});
      const stat=await fsp.stat(abs).catch(()=>null);if(!stat?.isFile())return json(res,404,{ok:false});
      res.writeHead(200,{'content-type':types[path.extname(abs)]||'application/octet-stream','content-length':stat.size,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','cross-origin-resource-policy':'same-origin','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://raw.githubusercontent.com https://atlasforge-3d.codebox-lab.workers.dev; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'"});
      if(req.method==='HEAD')return res.end();
      fs.createReadStream(abs).on('error',()=>res.destroy()).pipe(res);
    }catch(e){if(!res.headersSent)json(res,400,{ok:false});else res.destroy()}
  });
  return {server,start:()=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(PORT,'127.0.0.1',resolve)}),close:()=>server.close()};
}
module.exports={createHost,newer,validAsset,safeToken,allowedRequest,ORIGIN,MANIFEST};
