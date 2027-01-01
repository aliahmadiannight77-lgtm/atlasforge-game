import assert from 'node:assert/strict';
import {createLift,navigable} from '../arcade/bay.js';
const lift=createLift(),shore=()=>false;
const crosses=size=>navigable(575,380,0,size,lift.open(),shore);
assert(!lift.blocked(560,380));
assert(!crosses(28));
for(const size of [28,72,228]){
 const boat={x:575,z:190,size};
 assert.equal(lift.tick(boat,.75).angle,0);
 assert(lift.blocked(560,380));
 assert(!crosses(size));
 let h=0;
 for(let i=0;i<66;i++){
  const next=lift.tick(boat,.05).angle;
  assert(next>=h-1e-9);h=next;
 }
 assert.equal(h,Math.PI*.46);
 assert(navigable(-4000,380,0,size,true,shore));
 assert(crosses(size));
 assert(!navigable(375,380,0,size,true,shore));
 assert(navigable(575,720,0,size,false,shore));
 assert(navigable(575,9000,0,size,false,shore));
 assert(!navigable(575,720,0,size,true,()=>true));
 assert.equal(lift.tick(null,2).angle<Math.PI*.46,true);
 assert(!crosses(size));
 assert.equal(lift.tick(boat,2).angle,Math.PI*.46);
 assert.equal(lift.tick(null,4).angle,0);
 assert(!lift.blocked(560,380))
}
console.log('PASS: bay, lift cycle, reversal, gates and clearance');
