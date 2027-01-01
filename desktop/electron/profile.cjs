'use strict';
const fs=require('node:fs/promises'), path=require('node:path');
// Copy only the old game's dedicated local-storage database. Never change, move
// or delete the old browser profile. Snapshot is accepted only if source metadata
// is unchanged during copy; an unstable copy is discarded and retried next launch.
async function migrateProfile(base, destination) {
  const marker=path.join(destination,'.legacy-imported');
  const target=path.join(destination,'Local Storage','leveldb');
  const source=path.join(base,'BrowserProfile','Default','Local Storage','leveldb');
  await fs.mkdir(destination,{recursive:true});
  if(await fs.stat(marker).catch(()=>null))return 'already migrated';
  if(await fs.stat(target).catch(()=>null))return 'new profile already initialized';
  const entries=await fs.readdir(source).catch(()=>[]);
  const files=entries.filter(n=>/^(CURRENT|MANIFEST-\d+|\d+\.(log|ldb|sst))$/.test(n)).sort();
  if(!files.includes('CURRENT')||!files.some(n=>n.startsWith('MANIFEST-')))return 'no old saved profile';
  const snapshot=async()=>Promise.all(files.map(async n=>{const s=await fs.stat(path.join(source,n));return [n,s.size,s.mtimeMs]}));
  const parent=path.dirname(target);
  await fs.mkdir(parent,{recursive:true});
  const temp=await fs.mkdtemp(path.join(parent,'legacy-copy-'));
  try {
    const before=JSON.stringify(await snapshot());
    for(const n of files)await fs.copyFile(path.join(source,n),path.join(temp,n));
    const after=JSON.stringify(await snapshot());
    const finalNames=(await fs.readdir(source)).filter(n=>/^(CURRENT|MANIFEST-\d+|\d+\.(log|ldb|sst))$/.test(n)).sort();
    if(before!==after||JSON.stringify(finalNames)!==JSON.stringify(files))return 'legacy data changed during copy';
    if(await fs.stat(target).catch(()=>null))return 'new profile already exists';
    await fs.rename(temp,target);
    await fs.writeFile(marker,'Copied old local-storage snapshot; original untouched.\n');
    return 'legacy save copied';
  }catch(e){return 'legacy import deferred: '+e.code}
  finally{await fs.rm(temp,{recursive:true,force:true}).catch(()=>{})}
}
module.exports={migrateProfile};
