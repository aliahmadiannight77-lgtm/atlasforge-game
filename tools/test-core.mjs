import assert from 'node:assert/strict';
import {SECTORS, newRun,tick,collect,pulse,objectiveReady,extract,progress} from '../arcade/core.js';
for(let l=0;l<SECTORS.length;l++){const m=SECTORS[l],s=newRun(l);assert.equal(extract(s),false);for(let i=0;i<m.cores;i++)assert(collect(s));assert(!collect(s));assert.equal(s.cores,m.cores);if(m.kind==='hold'){assert(!objectiveReady(s));tick(s,m.hold,{inZone:true});}assert(objectiveReady(s));assert.equal(progress(s),1);assert(extract(s));assert.equal(s.status,'complete');assert(!extract(s));}
const s=newRun();assert(pulse(s));assert(!pulse(s));tick(s,3);assert(pulse(s));const f=newRun();tick(f,1000);assert.equal(f.status,'failed');console.log('PASS: all missions, timer, progress, shield, cooldown and completion');
