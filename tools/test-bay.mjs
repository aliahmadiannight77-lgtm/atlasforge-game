import assert from 'node:assert/strict';
import {createLift,navigable} from '../arcade/bay.js';
const lift=createLift(),shore=()=>false;
const crosses=size=>navigable(575,380,0,size,lift.open(),shore);
assert(!lift.blocked(560,380));
assert(!crosses(28));
for(const size of [28,72,228]){
 const boat={x:575,z:190,size};
 assert.equal(lift.tick(boat,.75).height,0);
 assert(lift.blocked(560,380));
 assert(!crosses(size));
 let h=0;
 for(let i=0;i<66;i++){
  const next=lift.tick(boat,.05).height;
  assert(next>=h-1e-9);h=next;
 }
 assert.equal(h,110);
 assert(crosses(size));
 assert(!navigable(375,380,0,size,true,shore));
 assert(navigable(575,720,0,size,false,shore));
 assert(!navigable(575,1149,0,size,false,shore));
 assert(!navigable(575,720,0,size,true,()=>true));
 assert.equal(lift.tick(null,2).height<110,true);
 assert(!crosses(size));
 assert.equal(lift.tick(boat,2).height,110);
 assert.equal(lift.tick(null,4).height,0);
 assert(!lift.blocked(560,380))
}
console.log('PASS: bay, lift cycle, reversal, gates and clearance');
