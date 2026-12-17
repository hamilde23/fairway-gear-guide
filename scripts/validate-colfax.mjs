import assert from 'node:assert/strict';
import {TEE,PIN,shot,recommend,surface,dist,aimAt,bunker,river,cut,perfectShotPreview} from '../games/colfax-golf/sim-course.js';
assert.equal(dist(TEE,PIN),366);
assert.equal(surface(TEE),'Tee');assert.equal(surface(PIN),'Green');assert.equal(surface(bunker),'Sand');assert.equal(surface(river[9]),'Water');
assert.ok(cut[2].x<-40);assert.equal(surface({x:cut[3].x,z:cut[3].z}),'Fairway');
const startAim=Math.atan2(-42,245);
const d=shot(TEE,{aim:startAim});
assert.equal(d.lie,'Fairway');assert.ok(d.carry>230);assert.ok(d.total>d.carry);
const punch=shot(TEE,{aim:startAim,type:'Punch'});
assert.ok(punch.carry<d.carry);assert.ok(Math.max(...punch.frames.map(p=>p.y))<Math.max(...d.frames.map(p=>p.y))*.5);
const bad=shot(TEE,{aim:startAim,strike:1});assert.ok(dist(bad.end,d.end)>10);
assert.equal(shot(TEE,{aim:-Math.PI/2}).result,'OB');
const fast=shot({x:0,z:365},{club:7,power:100});assert.notEqual(fast.result,'Holed');
const close=shot({x:0,z:365},{club:7,power:21});assert.equal(close.result,'Holed');
let p=d.end,n=1;
for(let i=0;i<8;i++){
 const o=recommend(p),a=shot(p,{...o,power:Math.round(o.power),aim:aimAt(p)});
 assert.ok(a.frames.every((f,j)=>!j||f.t>=a.frames[j-1].t));
 p=a.end;n++;
 if(a.result==='Holed')break
}
assert.equal(dist(p,PIN),0);
console.log('PASS: layout and surfaces, carry and rollout, punch, mistiming, OB, cup speed, and tee-to-cup in '+n+' strokes.');

for (const options of [
 {aim:startAim, club:0, power:100},
 {aim:0, club:3, power:84, type:'Punch'},
 {aim:-.36, club:6, power:38, type:'Chip'},
 {aim:-Math.PI/2, club:0, power:100},
 {aim:0, club:7, power:28},
]){
 const start=options.club===7?{x:0,z:363}:TEE;
 const sim=shot(start,{...options,strike:0}), preview=perfectShotPreview(start,{...options,strike:1});
 assert.deepEqual(preview.point,sim.landing??sim.end);
 assert.equal(preview.distance,sim.landing?sim.carry:sim.total);
 assert.equal(preview.lie,surface(preview.point));
}
const drives=(opts)=>perfectShotPreview(TEE,{aim:startAim,club:0,power:100,...opts});
assert.ok(drives({power:50}).distance<drives({}).distance);
assert.notDeepEqual(drives({aim:0}).point,drives({}).point);
assert.notDeepEqual(drives({club:3}).point,drives({}).point);
console.log('PASS: perfect-shot marker matches centered carry or putt finish and responds to shot settings.');
