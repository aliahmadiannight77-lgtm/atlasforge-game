import assert from 'node:assert/strict';
import {advance,clearFootprint,arcade} from '../arcade/movement.js';
import {createCollisionIndex} from '../arcade/collision.js';
import {validateSave,DEFAULT_WEATHER,DEFAULT_TIME,DEFAULTS} from '../arcade/explore-save.js';
const obstacle=createCollisionIndex([{x:0,z:8,radius:.45},{minX:-14,maxX:-11,minZ:0,maxZ:2}]);
assert(obstacle(-12,1));assert(!obstacle(1,9));
const api={surface:(x,z)=>z>40?null:0,free:(x,z)=>!obstacle(x,z)};
const v={motion:true,x:0,y:.1,z:0,yaw:0,speed:0,r:2};
for(let i=0;i<30;i++)advance(v,api,1,0,.09);
assert(v.z>3&&v.z<6);assert.equal(v.speed,0);
advance(v,api,-1,1,.05);assert(v.speed<0&&v.yaw<0);
Object.assign(v,{air:true,z:0,x:15,speed:0,yaw:0});
for(let i=0;i<100;i++)advance(v,api,1,0,.06);
assert.equal(v.y,arcade.ceiling);assert(!clearFootprint(api,v,v.x,v.z,true));
v.motion=false;advance(v,api,0,0,.05);assert(v.motion&&v.warning);
v.z=10;v.motion=false;
for(let i=0;i<100;i++)advance(v,api,0,0,.06);
assert.equal(v.y,.1);
for(const zone of ['city','bridge','gallery','yard','mist','sunvale','ember']){
 const s={version:1,zone,position:[0,0,84],yaw:0,pitch:0,visited:[zone]};
 assert.equal(validateSave(s,DEFAULT_WEATHER,DEFAULT_TIME,DEFAULTS).zone,zone);
 assert.equal(validateSave({...s,position:[NaN,0,0]},DEFAULT_WEATHER,DEFAULT_TIME,DEFAULTS),null)
}
console.log('PASS: spatial collision, acceleration, braking, safe descent, v1 saves');
// Traverse both ramps, using their eased deck profile and the same integration step.
const ease=t=>t*t*(3-2*t);
const deck=(x,z)=>Math.abs(z-380)>9.3?null:x<73||x>1100?.08:x<174?.08+19.92*ease((x-73)/101):x>1012?.08+19.92*ease((1100-x)/88):20;
for(const direction of [1,-1]){
 const car={x:direction>0?62:1110,z:380,y:.08,yaw:direction*Math.PI/2,speed:0,motion:true,r:2.53};
 const road={surface:deck,free:(x,z)=>Number.isFinite(deck(x,z))};
 for(let i=0;i<1090;i++){
  advance(car,road,1,0,.05);
  assert(Math.abs(car.y-deck(car.x,car.z)-.09)<.01)
 }
 assert(direction>0?car.x>1100:car.x<73);
}
console.log('PASS: vehicle ramp contact and deck traversal in both directions');
