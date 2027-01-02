import assert from 'node:assert/strict';
import {createFestival,destinations,festivalLand} from '../arcade/festival.js';
import {eastSurface} from '../arcade/east.js';
import {validateSave,zones,DEFAULT_WEATHER,DEFAULT_TIME} from '../arcade/explore-save.js';
for(const [zone,{x,z}] of Object.entries(destinations)){
 assert.equal(zones[zone].x,x);
 assert.equal(zones[zone].z,z);
 for(let i=1170;i<=z;i++)assert.equal(eastSurface(x,i),.08);
 const saved={version:1,zone,position:[x,.08,z],pitch:0,yaw:Math.PI};
 assert.equal(validateSave(saved,DEFAULT_WEATHER,DEFAULT_TIME).zone,zone);
}
for(let z=1030;z<=1170;z++)assert.equal(eastSurface(1400,z),.08);
for(let x=0;x<=1800;x++)assert.equal(eastSurface(x,1170),.08);
assert.equal(festivalLand(-602,1400),false);
assert.equal(festivalLand(-602,1400,3),true);
assert.equal(eastSurface(1340,1741),null);
console.log('PASS festival roads, waterfront and saved destinations');

import '../arcade/three.bundle.js';
import {createCollisionIndex} from '../arcade/collision.js';
const T=globalThis.THREE,objects=[];
const {update,rides}=createFestival(T,new T.Group(),objects,()=>{},null);
const blocked=createCollisionIndex(objects);
for(const {x,z} of Object.values(destinations))assert(!blocked(x,z));
for(const [x,from,to] of [[0,1170,1450],[775,1170,1450],[775,1475,1559],[1340,1170,1690],[1800,1170,1400],[1800,1520,1554]]){
 for(let z=from;z<=to;z+=.25)assert(!blocked(x,z),'entry at '+x+','+z);
}
assert(blocked(87,1300)&&blocked(198,1300)&&blocked(-277,1372));
for(let x=0;x<=775;x++)assert(!blocked(x,1170));
assert(blocked(1160,1320)&&blocked(1850,1460)&&blocked(775,1460));
assert.equal(rides.near(775,1475),'skywheel');
const start=rides.board();
for(let i=0;i<200;i++)update(.05,775,1475,{});
assert(rides.step().y>start.y+40);
const paused=rides.toggle();
update(.1,775,1475,{});
assert.equal(rides.step().y,paused.y);
const exit=rides.exit();
assert(!blocked(exit.x,exit.z));
console.log('PASS four entrances, solid scenery, wheel motion, pause and exit');
