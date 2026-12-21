import {sledTrail} from '../site/lib/frontier.js';
import {conover} from '../site/lib/lakeland.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {action,startExplore,advanceExplore,streamValley,progress,resumeExplore,
  fireExplore,prompt,distance,travelToTown,den} from '../site/lib/roam.js';
import {nearbySled,surface} from '../site/lib/free-ride.js';
import {clearStep} from '../site/lib/navigation.js';
import {canBoost} from '../site/lib/snowmobile.js';

const save=s=>JSON.parse(JSON.stringify(progress(s)));
function mounted(){
  const s=startExplore();
  assert.equal(prompt(s),'Ride snowmobile');
  action(s,'interact');
  advanceExplore(s,{},.4);
  assert.ok(s.sled);
  return s;
}
test('all twelve parked machines are reachable, clear of scenery and usable',()=>{
  const s=startExplore();
  assert.equal(s.sleds.length,12);
  assert.equal(new Set(s.sleds.map(p=>p.home)).size,12);
  for(const p of s.sleds){
    s.x=p.x+1.9;s.z=p.z;streamValley(s);
    assert.ok(clearStep(s,s.x,s.z),p.home);
    assert.equal(nearbySled(s),p,p.home);
    assert.ok(!clearStep(s,p.x,p.z),p.home);
    action(s,'interact');
    assert.equal(s.sled,p,p.home);
    assert.ok(clearStep(s,p.x,p.z),p.home);
    const start={x:p.x,z:p.z};
    advanceExplore(s,{forward:1},1.22);
    assert.ok(distance(s,start)>1,p.home);
    action(s,'interact');
    assert.equal(s.sled,null,p.home);
    assert.ok(clearStep(s,s.x,s.z),p.home);
    assert.ok(!clearStep(s,p.x,p.z),p.home);
  }
});

test('riding crosses tiles, keeps the map, parks beside Timber and restores at rest',()=>{
  let s=mounted();
  const first=s.sled,other={...s.sleds[1]},tile=s.cz;
  s.waypoint=den;
  action(s,'boost');advanceExplore(s,{},1.4);
  assert.equal(Math.round(2.23694*s.pace),60);
  assert.ok(s.sled.boost);
  action(s,'view');assert.ok(s.sled.firstPerson);
  assert.equal(s.sled,first);
  assert.equal(s.waypoint,den);
  assert.ok(s.snowTracks.length>15);
  assert.notEqual(s.cz,tile);
  assert.equal(travelToTown(s,den),false);
  fireExplore(s);action(s,'jump');action(s,'weapon');
  assert.equal(s.shots.length,0);assert.equal(s.vertical,0);assert.equal(s.weapon,2);
  const mid=resumeExplore(save(s));
  assert.equal(mid.sled.home,first.home);
  assert.equal(mid.pace,0);assert.equal(mid.sled.boost,0);
  assert.ok(!canBoost(mid.sled));
  advanceExplore(s,{},2.3);
  assert.ok(distance(s,den)>70);
  const parked={x:s.x,z:s.z};
  action(s,'interact');
  assert.ok(!s.sled&&distance(s,parked)<3.5);
  assert.equal(distance(first,parked),0);
  assert.deepEqual(s.sleds[1],other);
  s=resumeExplore(save(s));
  assert.equal(distance(s.sleds[0],parked),0);
  assert.equal(prompt(s),'Ride snowmobile');
  action(s,'interact');assert.equal(s.sled,s.sleds[0]);
  assert.equal(distance(s,parked),0);
});

test('steer off the trail in either direction, drift, brake and reverse',()=>{
  for(const direction of [-1,1]){
    const s=mounted(),heading=s.heading;
    action(s,'boost');advanceExplore(s,{},.86);
    advanceExplore(s,{forward:1,right:direction},.55);
    assert.ok((s.heading-heading)*direction>.33);
    assert.ok(Math.abs(s.sled.slip)>.16);
    assert.ok(Math.abs(s.x+2.6)>1);
    action(s,'brake');
    assert.ok(!s.sled.boost&&!s.pace&&s.sled.braking);
    const p={x:s.x,z:s.z};
    advanceExplore(s,{forward:-1},1);
    assert.ok(s.sled.speed<0&&distance(s,p)>1);
    action(s,'recover');
    assert.equal(s.pace,0);
    assert.ok(clearStep(s,s.x,s.z));
    assert.equal(prompt(s),'Hop off');
  }
});

test('collision substeps stop a boosted sled before a narrow obstacle and recovery frees it',()=>{
  for(const shape of [{w:16,d:.05},{r:.23,tree:true}]){
    const s=mounted();
    s.sled.heading=0;s.structures.push({x:s.x,z:10,h:4,y:0,...shape});
    s.cx=null;streamValley(s);
    action(s,'boost');advanceExplore(s,{},1.5);
    assert.ok(s.z>12&&s.z<14);
    assert.equal(s.sled.boost,0);assert.equal(s.pace,0);
    action(s,'recover');const p={x:s.x,z:s.z};
    advanceExplore(s,{forward:1},.6);
    assert.ok(distance(p,s)>.4);
    assert.ok(s.z>12);
  }
});

test('packed trails, deep powder, lake and weak ice have distinct speed and grip',()=>{
  const at=(x,z)=>surface({x,z,relay:{lake:false}});
  const packed=at(30,-461),powder=at(-49,66),lake=at(0,-10),thin=at(249,-738);
  assert.equal(packed.name,'Packed trail');assert.ok(powder.powder);
  assert.ok(packed.limit>powder.limit&&packed.traction>powder.traction);
  assert.ok(lake.grip<packed.grip&&thin.limit<lake.limit);
  const s=mounted();
  s.x=s.sled.x=249;s.z=s.sled.z=-738;streamValley(s);
  action(s,'boost');advanceExplore(s,{forward:1},1.2);
  assert.ok(s.pace<=5&&!s.sled.boost);
});

test('on-foot and old saves stay playable and malformed parking coordinates are ignored',()=>{
  const s=startExplore(),data=save(s);
  delete data.sleds;
  const legacy=resumeExplore(data);
  assert.equal(legacy.sleds.length,12);
  data.sleds=[{home:'Pack den',x:9999,z:0,heading:0,riding:true}];
  assert.deepEqual(resumeExplore(data).sleds,s.sleds);
  action(s,'jump');
  assert.equal(nearbySled(s),null);
  advanceExplore(s,{},1);
  action(s,'interact');advanceExplore(s,{reduce:true},.02);
  assert.equal(s.sled.mount,1);
  action(s,'interact');action(s,'jump');assert.ok(s.vertical>0);
});

test('ride the marked trail from Eagle River into Conover without switching scenes',()=>{
  const s=startExplore(),p=s.sleds.find(v=>v.home==='Eagle River trail');
  s.x=p.x+2;s.z=p.z;streamValley(s);
  action(s,'interact');advanceExplore(s,{},.4);
  // Follow the visible markers using steering and throttle only.
  for(const [x,z] of [...sledTrail.slice(2),[205,-823]]){
    for(let i=0;i<280&&distance(s,{x,z})>4;i++){
      const delta=Math.atan2(x-s.x,s.z-z)-s.heading;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      advanceExplore(s,{forward:Math.abs(turn)>.4?.3:.56,right:turn*2},.05);
    }
    assert.ok(distance(s,{x,z})<=4,'Blocked before '+x+', '+z);
    assert.equal(s.sled,p);
  }
  assert.ok(distance(s,conover)<11);
  assert.deepEqual(s.trips.visited,['iceRun','rail']);
  action(s,'interact');
  assert.equal(nearbySled(s),p);
});

test('Find sled keeps a parked machine accessible beside another interaction',()=>{
  const s=startExplore(),p=s.sleds[0];
  Object.assign(p,{x:2,z:den.z,ridden:true});
  s.z=den.z;s.cx=null;streamValley(s);
  assert.equal(prompt(s),'Rest');
  s.waypoint=p;
  const t=resumeExplore(save(s));
  advanceExplore(t,{},.1);
  assert.equal(prompt(t),'Ride snowmobile');
  action(t,'interact');
  assert.equal(t.sled,t.sleds[0]);assert.equal(t.waypoint,null);
});
