const {createHost,ORIGIN,newer,validAsset,safeToken}=require('./host.cjs');
const fs=require('node:fs/promises'), assert=require('node:assert/strict'), path=require('node:path'),os=require('node:os');
(async()=>{
const host=createHost({root:path.join(__dirname,'arcade'),version:'1.0.1',platform:'linux'});
await host.start();
try{
let r=await fetch(ORIGIN+'/');assert.equal(r.status,200);assert.equal(await r.text(),await fs.readFile(path.join(__dirname,'arcade/index.html'),'utf8'));
r=await fetch(ORIGIN+'/__prism/info');const info=await r.json();assert.equal(info.version,'1.0.1');assert.equal(info.token.length,64);
const post=(token,version,origin=ORIGIN)=>fetch(ORIGIN+'/__prism/update',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token,version})});
assert.equal((await post('wrong','1.0.2')).status,403);
assert.equal((await post(info.token,'1.0.2','https://evil.invalid')).status,403);
assert.equal((await post(info.token,'1.0.1')).status,409);
assert.equal((await post(info.token,'1.0.2')).status,501);
assert.equal((await fetch(ORIGIN+'/game.js')).status,200);
assert.equal((await fetch(ORIGIN+'/.git/config')).status,404);
assert.equal(newer('1.0.2','1.0.1'),true);assert.equal(newer('1.0.1','1.0.1'),false);
const base=await fs.mkdtemp(path.join(os.tmpdir(),'prism-legacy-test-')),src=path.join(base,'BrowserProfile','Default','Local Storage','leveldb'),dst=path.join(base,'DesktopProfile');
await fs.mkdir(src,{recursive:true});await fs.writeFile(path.join(src,'CURRENT'),'MANIFEST-000001');await fs.writeFile(path.join(src,'MANIFEST-000001'),'fixture');await fs.writeFile(path.join(src,'000001.log'),'fixture save');await fs.writeFile(path.join(src,'LOCK'),'ignored');
const {migrateProfile}=require('./profile.cjs');assert.equal(await migrateProfile(base,dst),'legacy save copied');
assert.equal(await fs.readFile(path.join(dst,'Local Storage','leveldb','000001.log'),'utf8'),'fixture save');
assert.equal(await fs.readFile(path.join(src,'000001.log'),'utf8'),'fixture save');
assert.equal(await migrateProfile(base,dst),'already migrated');assert.rejects(fs.stat(path.join(dst,'Local Storage','leveldb','LOCK')));
await fs.rm(base,{recursive:true,force:true});
console.log('PASS: static assets, native info, token/origin checks, version guards, profile migration snapshot');
}finally{host.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
