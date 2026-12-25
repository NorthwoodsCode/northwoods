import {ramps} from '../site/lib/ramps.js';
import {sledTrail} from '../site/lib/frontier.js';
import {conover} from '../site/lib/lakeland.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {action,startExplore,advanceExplore,streamValley,progress,resumeExplore,
  fireExplore,prompt,distance,travelToTown,den} from '../site/lib/roam.js';
import {mountSled,nearbySled,surface,vehicles} from '../site/lib/free-ride.js';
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
test('all parked machines are reachable, clear of scenery and usable',()=>{
  const s=startExplore();
  assert.equal(s.sleds.filter(p=>p.type==='sled').length,14);
  assert.equal(s.sleds.length,56);
  assert.equal(new Set(s.sleds.map(p=>p.home)).size,56);
  for(const p of s.sleds){
    const side=Math.max(1.9,vehicles[p.type].radius+.7);
    s.x=p.x+side*Math.cos(p.heading);s.z=p.z+side*Math.sin(p.heading);streamValley(s);
    assert.ok(clearStep(s,s.x,s.z),p.home);
    assert.equal(nearbySled(s),p,p.home);
    assert.ok(!clearStep(s,p.x,p.z),p.home);
    action(s,'interact');
    assert.equal(s.sled,p,p.home);
    assert.ok(clearStep(s,p.x,p.z),p.home);
    const start={x:p.x,z:p.z};
    if(p.type==='ufo'){advanceExplore(s,{},.4);action(s,'boost');}
    advanceExplore(s,{forward:1},1.22);
    assert.ok(distance(s,start)>1,p.home);
    if(p.type==='ufo'){action(s,'boost');advanceExplore(s,{},2.5);}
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

function driveFromBay(home,pose){
  const s=startExplore(),p=s.sleds.find(v=>v.home===home);
  if(pose)Object.assign(p,pose);
  mountSled(s,p);p.mount=1;s.cx=null;streamValley(s);
  return s;
}
test('the downtown sedan brushes past the Stewart sign and stops at the building',()=>{
  const s=driveFromBay('Downtown'),{radius,offsets}=vehicles.sedan;
  const sign=s.solids.find(o=>o.text==='STEWART AVE');
  for(let i=0;i<90;i++){
    advanceExplore(s,{forward:1},1/60);
    for(const d of offsets)assert.ok(distance({x:s.x+d,z:s.z},sign)>=radius+.14+sign.r);
  }
  assert.ok(s.x>sign.x+3&&s.pace>6);
  assert.equal(s.sled.damage,0);
  advanceExplore(s,{forward:1},4);
  assert.ok(s.x>6&&s.x<7);
  assert.equal(s.pace,0);
  assert.ok(s.sled.damage>0);
  advanceExplore(s,{forward:-1},1);
  assert.ok(s.x<5);
});

test('a reversing sedan can slide out past the tree at Grove road',()=>{
  const s=driveFromBay('Grove road');
  advanceExplore(s,{forward:-1,right:-.9},2.4);
  assert.ok(s.z<32&&s.sled.speed< -2);
});

test('a sustained attempt to drive out of a two-sided jam frees the vehicle without repairing it',()=>{
  for(const forward of [1,-1]){
    const s=mounted(),p=s.sled;
    p.heading=s.heading=0;p.damage=1;
    for(const d of [-2.37,1.97])s.structures.push({x:p.x,z:p.z+d,w:4,d:.05,h:2,y:0});
    s.cx=null;streamValley(s);
    const start={x:p.x,z:p.z};
    advanceExplore(s,{forward},.9);
    advanceExplore(s,{forward,brake:true},2);
    advanceExplore(s,{},2);
    advanceExplore(s,{forward},.9);
    assert.ok(distance(s,start)<.1);
    advanceExplore(s,{forward},1.3);
    assert.ok(distance(s,start)>1);
    assert.ok(Math.abs(s.z-start.z)<.1);
    assert.equal(Math.sign(p.speed),forward);
    assert.equal(p.damage,1);
    assert.equal(distance(s,p),0);
  }
});

test('recovery checks the path across the raised edge of the East Wausau ramp',()=>{
  const s=driveFromBay('East Wausau');
  advanceExplore(s,{forward:1,right:-.06},4);
  const ramp=ramps.find(p=>p.id==='road'),edge=ramp.x+ramp.length;
  assert.ok(s.x>=edge&&s.x<edge+1);
  action(s,'recover');
  const start={x:s.x,z:s.z};
  advanceExplore(s,{forward:1},1);
  assert.ok(distance(s,start)>2);
  assert.ok(!s.sled.flight);
});

test('recovery leaves room to reverse past a bumper when boarding at Last Call',()=>{
  const pose={x:244.102,z:-108.478,heading:-2.346};
  const s=driveFromBay('Last Call turnout',pose);
  advanceExplore(s,{forward:-1},1);
  assert.ok(distance(s,pose)<.1);
  advanceExplore(s,{forward:-1},1.7);
  assert.ok(distance(s,pose)>1&&s.sled.speed< -1);
});

test('recovering an overlapping save finds space for the whole car and a way out',()=>{
  const pose={x:-34.46,z:34.5,heading:0};
  const s=resumeExplore(save(driveFromBay('Grove road',pose))),p=s.sled;
  assert.ok(!clearStep(s,p.x,p.z,vehicles.sedan.radius+.14));
  action(s,'recover');
  assert.ok(distance(s,pose)>0&&distance(s,pose)<=12);
  const start={x:s.x,z:s.z};
  advanceExplore(s,{forward:1},1.2);
  assert.ok(distance(s,start)>2);
  action(s,'interact');
  assert.equal(s.sled,null);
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
  assert.equal(legacy.sleds.length,56);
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

test('park and switch nearby vehicles without moving a parked machine or losing a route',()=>{
  let s=startExplore();
  const atv=s.sleds.find(p=>p.type==='atv'),truck=s.sleds.find(p=>p.type==='pickup');
  Object.assign(s,{x:4.65,z:20.5,waypoint:atv});streamValley(s);
  assert.equal(prompt(s),'Ride ATV');
  action(s,'interact');advanceExplore(s,{},.4);
  assert.equal(s.sled,atv);assert.equal(s.waypoint,null);
  assert.equal(nearbySled(s,true),truck);
  s.waypoint=den;
  action(s,'swap');advanceExplore(s,{},.4);
  assert.equal(s.sled,truck);assert.equal(s.waypoint,den);
  assert.equal(prompt(s),'Exit pickup');
  assert.ok(!clearStep(s,atv.x,atv.z)&&clearStep(s,truck.x,truck.z));
  const parked={x:atv.x,z:atv.z};
  advanceExplore(s,{forward:1},.83);assert.ok(s.pace>1);
  action(s,'swap');assert.equal(s.sled,truck);
  action(s,'view');advanceExplore(s,{rear:true,forward:1},.2);
  assert.ok(s.sled.firstPerson&&s.sled.rear);
  assert.ok(Math.abs(s.yaw-s.heading-Math.PI)<1e-5);
  advanceExplore(s,{forward:1},.1);assert.equal(s.yaw,s.heading);
  s=resumeExplore(save(s));
  assert.equal(s.sled.type,'pickup');assert.equal(s.pace,0);assert.equal(s.waypoint,den);
  assert.equal(distance(s.sleds.find(p=>p.home===atv.home),parked),0);
  action(s,'interact');assert.ok(clearStep(s,s.x,s.z));
});

test('a wall prevents seat switching and free look holds until the chase camera recenters',()=>{
  const s=startExplore();
  Object.assign(s,{x:4.65,z:20.5});streamValley(s);
  action(s,'interact');advanceExplore(s,{},.4);
  s.structures.push({x:8.6,z:20,w:.1,d:3,h:4,y:0});s.cx=null;streamValley(s);
  assert.equal(nearbySled(s,true),null);
  action(s,'swap');assert.equal(s.sled.type,'atv');
  s.yaw=1;s.sled.lookUntil=s.time+1;
  advanceExplore(s,{forward:1},.6);assert.equal(s.yaw,1);
  advanceExplore(s,{forward:1},1);assert.ok(Math.abs(s.yaw)<.1);
});

test('a pickup runs faster on packed trails and the ATV turns tighter, with a controllable drift',()=>{
  function drive(type,drift){
    const s=startExplore(),v=s.sleds.find(o=>o.type===type);
    Object.assign(v,{x:170,z:-395,heading:Math.PI/2});
    Object.assign(s,{x:170,z:-393,waypoint:v});streamValley(s);
    action(s,'interact');advanceExplore(s,{forward:1},3.8);
    assert.equal(s.sled,v);
    const speed=s.pace;
    advanceExplore(s,{forward:1,right:1,drift},.32);
    return {speed,yaw:v.heading-Math.PI/2,slip:Math.abs(v.slip),drifting:v.drifting};
  }
  const truck=drive('pickup'),quad=drive('atv'),slide=drive('atv',true);
  assert.ok(truck.speed>quad.speed);
  assert.ok(quad.yaw>truck.yaw);
  assert.ok(slide.drifting&&slide.slip>quad.slip&&slide.yaw>quad.yaw);
});

test('new bays yield to a player or a ridden snowmobile in an older save',()=>{
  const s=startExplore(),truck=s.sleds.find(p=>p.type==='pickup');
  const old=save(s);
  old.x=truck.x;old.z=truck.z;
  for(const mounted of [false,true]){
    old.sleds=mounted?[{home:'Pack den',x:old.x,z:old.z,heading:0,riding:true}]:[];
    const restored=resumeExplore(old);
    assert.equal(distance(restored,old),0);
    assert.ok(clearStep(restored,old.x,old.z));
    assert.equal(!!restored.sled,mounted);
    const moved=restored.sleds.find(p=>p.home===truck.home);
    assert.ok(distance(moved,truck)>2);
    const again=resumeExplore(save(restored));
    assert.equal(distance(moved,again.sleds.find(p=>p.home===truck.home)),0);
  }
});

test('cinematic, cockpit and momentary rear cameras leave vehicle steering unchanged',()=>{
  const s=mounted(),p=s.sled;
  const heading=s.heading;
  action(s,'cinema');advanceExplore(s,{reduce:true},.1);
  assert.ok(p.cinematic&&!p.firstPerson);
  assert.ok(Math.abs(s.yaw-heading-.69)<.001);
  advanceExplore(s,{rear:true},.1);assert.equal(s.yaw,heading+Math.PI);
  advanceExplore(s,{reduce:true},.1);assert.ok(Math.abs(s.yaw-heading-.69)<.001);
  action(s,'view');assert.ok(p.firstPerson&&!p.cinematic);
  assert.equal(s.yaw,heading);assert.equal(p.heading,heading);
  action(s,'interact');assert.ok(!p.rear&&!p.cinematic&&!p.firstPerson);
});
