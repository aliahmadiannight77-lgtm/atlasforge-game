import assert from 'node:assert/strict';
import '../arcade/three.bundle.js';
import {createExplorer} from '../arcade/explorer.js';
import {start,end,deck,rail,bridgeObstacle} from '../arcade/causeway.js';
import {advance} from '../arcade/movement.js';
import {shipping} from '../arcade/shipping.js';
const T=globalThis.THREE,camera=new T.PerspectiveCamera(),e=createExplorer(T,camera);
const api={};
e.setCoast(null,null,api);
e.enable('crossing');
const forward=new Set(['w','shift']);
for(const dt of [.016,.05,.083]){
 e.goto('crossing');
 const y=camera.position.y;let peak=0;
 for(let t=0;t<1.6;t+=dt){
  e.step(new Set(['space']),dt);
  peak=Math.max(peak,camera.position.y-y);
  if(t>1)assert.equal(e.status().jumpHeight,0)
 }
 assert(peak>1.10&&peak<1.15);
 e.step(new Set(),dt)
}
for(let i=0;i<2400;i++)e.step(forward,.05);
assert(Math.hypot(e.status().position[0]-end[0],e.status().position[2]-end[1])<6);
for(const s of [-1,1]){
 const [x,z]=s===1?start:end;
 const car={x,z,y:.17,yaw:Math.atan2(760*s,580*s),r:2,speed:0,motion:true,air:false};
 for(let i=0;i<965;i++)advance(car,api,1,0,.05);
 const [X,Z]=s===1?end:start;
 assert(Math.hypot(car.x-X,car.z-Z)<8)
}
assert(rail(-540-9.8*580/Math.hypot(760,580),880+9.8*760/Math.hypot(760,580)));
assert(bridgeObstacle(-540,880,2));
assert(!bridgeObstacle(-502,909,2));
assert.equal(deck(-540,880),34.08);
assert.equal(shipping.length,9);
assert.equal(new Set(shipping.map(s=>s[0])).size,9);
console.log('PASS jump at three frame rates, full walking crossing, two-way drive, rails, piers and ship roster');
const alongside=shipping.filter(([id])=>id<=1251);
assert.equal(alongside.length,3);
for(const [id,x,z,length] of alongside){
 assert(Math.abs(x-279)<=1);
 assert(Math.abs(z-115)>length/2+20,'keep dhow channel clear');
 for(const [,,Z,L] of alongside.filter(([n])=>n>id)){
  assert(Math.abs(z-Z)>(L+length)/2,'separate berths')
 }
}
console.log('PASS three city berths and open dhow channel');
