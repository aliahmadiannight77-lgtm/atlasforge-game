import assert from 'node:assert/strict';
import {parks,parkSurface} from '../arcade/energy.js';
import {eastSurface} from '../arcade/east.js';
assert.equal(parks.length,3);
for(const [id,,,z] of parks){
 for(let x=1540;x<=1670;x+=.25){
  assert(Number.isFinite(eastSurface(x,z+112)),id+' visitor road');
 }
 for(let dz=-85;dz<=120;dz+=.5)assert(Number.isFinite(parkSurface(1540,z+dz)),id+' promenade');
 assert.equal(parkSurface(1540,z-201),null);
 console.log('PASS',id,'visitor road, promenade and shoreline')
}
for(let z=-690;z<=510;z+=.25){
 assert(Math.abs(eastSurface(1670,z)-.09)<.02);
}
for(const [,,,center] of parks){
 for(let z=-165;z<=165;z+=5){
  for(let x=-100;x<=100;x+=5){
   const h=parkSurface(1540+x,center+z);
   assert(Number.isFinite(h));
   assert(Math.abs(h-parkSurface(1540+x+.1,center+z))<.36);
   assert(Math.abs(h-parkSurface(1540+x,center+z+.1))<.36)
  }
 }
}
