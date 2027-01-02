import assert from 'node:assert/strict';
import '../arcade/three.bundle.js';
import {createExplorer} from '../arcade/explorer.js';
import {createFleet} from '../arcade/fleet.js';
import {validateSave,DEFAULT_WEATHER,DEFAULT_TIME} from '../arcade/explore-save.js';
const T=globalThis.THREE,explorer=createExplorer(T,new T.PerspectiveCamera());
const sea={near:()=>null},fleet=createFleet(T,new T.Group(),new Map(),sea,()=>false);
explorer.setCoast(null,null,fleet);
const forward=new Set(['w']),idle=new Set();
function tick(n,keys=idle){
 for(let i=0;i<n;i++)explorer.step(keys,.05);
 return explorer.status()
}
explorer.enable('uptown');
assert(validateSave({version:1,...explorer.status()},DEFAULT_WEATHER,DEFAULT_TIME));
assert.equal(fleet.water(177,-580),true);
assert.equal(fleet.water(174,-580),false);
assert(!fleet.water(540,390)); // solid railing, not a water entry
assert.equal(fleet.water(1150,875),true);
for(const [x,z] of [[1130,875],[540,380],[-540,880],[0,1262]])assert(!fleet.water(x,z));
explorer.restore({zone:'uptown',position:[172,0,-580],yaw:Math.PI/2,pitch:0});
let s=tick(28,forward);
assert(s.sinking&&s.position[1]<-.5);
assert(!fleet.water(s.savePosition[0],s.savePosition[2]));
assert.equal(explorer.interact(),false);
s=tick(40);
assert(!s.sinking&&s.zone==='uptown'&&s.position[0]===0);
explorer.goto('depot');
assert(explorer.interact());
assert.equal(explorer.status().riding,'taxi');
fleet.toggle('taxi');
for(let i=0;i<350&&!explorer.status().sinking;i++)tick(1,forward);
s=tick(15);
assert(s.sinking&&s.ride.vehicle&&s.position[1]<-.5&&!s.ride.canExit);
assert.equal(explorer.interact(),false);
s=tick(40);
assert(!s.riding&&!s.sinking&&s.nearbyAction.id==='taxi');
assert(!fleet.water(s.position[0],s.position[2]));
console.log('PASS tidal channel, protected crossings, pedestrian and car immersion, save and recovery');
