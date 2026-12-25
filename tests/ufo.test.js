import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,streamValley,prompt,progress,resumeExplore,ground,distance} from '../site/lib/roam.js';
import {mountSled,nearbySled,rideStep,vehicles} from '../site/lib/free-ride.js';
import {clearStep} from '../site/lib/navigation.js';
import {gpsPath} from '../site/lib/gps.js';
import {pilotSaucer} from '../site/lib/ufo-art.js';
import {hijackSeconds,ufoStep} from '../site/lib/ufo.js';
import {badges} from '../site/lib/journal.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
const ship=s=>s.sleds.find(p=>p.type==='ufo');
const altitude=p=>p.flight.y-ground(p.x,p.z);
function boarded(){
  const s=startExplore(),p=ship(s);
  Object.assign(s,{x:p.x,z:p.z+4,waypoint:p});streamValley(s);
  assert.equal(prompt(s),'Board UFO');
  action(s,'interact');advanceExplore(s,{},.45);
  assert.equal(s.sled,p);assert.equal(s.waypoint,null);
  return s;
}
function flying(){
  const s=boarded();
  action(s,'boost');advanceExplore(s,{},2);
  assert.equal(altitude(s.sled),30);
  return s;
}
test('vertical takeoff, altitude hold, yaw, reverse, braking and direct guidance',()=>{
  const s=boarded(),p=s.sled,{x,z}=p;
  advanceExplore(s,{forward:1},.5);
  assert.deepEqual([p.x,p.z,p.speed],[x,z,0]);
  action(s,'boost');advanceExplore(s,{forward:1},.2);
  assert.deepEqual([p.x,p.z],[x,z]);
  assert.equal(prompt(s),'');
  action(s,'interact');assert.equal(s.sled,p);
  for(let i=0;i<10;i++)action(s,'shiftUp');
  advanceExplore(s,{},3.6);
  assert.equal(altitude(p),60);
  const goal={x:40,z:-190};
  assert.deepEqual(gpsPath(s,goal),[goal]);
  for(let i=0;i<15;i++)action(s,'shiftDown');
  advanceExplore(s,{},3.8);
  assert.equal(altitude(p),10);
  advanceExplore(s,{right:1},.7);
  assert.ok(p.heading>1&&p.flight.bank<0);
  advanceExplore(s,{forward:-1,reduce:true},.6);
  assert.ok(p.x<x&&p.speed<0);
  assert.equal(p.flight.bank,0);
  action(s,'brake');advanceExplore(s,{},.4);
  assert.equal(p.speed,0);
  const hover={x:p.x,z:p.z};
  advanceExplore(s,{},.4);
  assert.equal(distance(p,hover),0);
  assert.equal(s.snowTracks.length,0);
});

test('flight crosses tiles at 120 mph, saves safely at takeoff and recovers there',()=>{
  const s=flying(),p=s.sled,{x,z}=p,cz=s.cz;
  advanceExplore(s,{forward:1},3);
  assert.equal(Math.round(s.pace*2.23694),120);
  assert.notEqual(s.cz,cz);
  assert.equal(p.z,s.z);
  const back=reload(s);
  assert.equal(back.sled,ship(back));
  assert.deepEqual([back.x,back.z,back.sled.speed],[x,z,0]);
  assert.ok(!back.sled.flight);
  action(s,'recover');
  assert.deepEqual([s.x,s.z,p.speed,p.flight],[x,z,0,null]);
  assert.equal(prompt(s),'Exit UFO');
});

test('a low hover and a landing both clear the outer rim, with no descent over water',()=>{
  const s=flying(),p=s.sled;
  assert.equal(p.flight.clear,true);
  const pole={x:p.x+3,z:p.z,r:.25,h:16,y:ground(p.x,p.z)};
  s.solids.push(pole);
  assert.ok(clearStep(s,p.x,p.z,1.24));
  assert.ok(!clearStep(s,p.x,p.z,vehicles.ufo.radius));
  for(let i=0;i<4;i++)action(s,'shiftDown');
  advanceExplore(s,{},2);
  assert.equal(p.flight.clear,false);
  assert.ok(altitude(p)>pole.h);
  action(s,'boost');advanceExplore(s,{},.1);
  assert.ok(!p.flight.landing&&altitude(p)>pole.h);
  assert.match(s.message,/Landing blocked/);
  s.solids.pop();
  advanceExplore(s,{},.6);assert.equal(altitude(p),10);
  Object.assign(p,{x:0,z:-125});s.x=p.x;s.z=p.z;
  streamValley(s);p.flight.y=ground(p.x,p.z)+10;
  action(s,'boost');advanceExplore(s,{},.2);
  assert.ok(!p.flight.landing);assert.equal(altitude(p),10);
  assert.equal(s.stress,0);
});

test('a truck nose under the rim interrupts an otherwise clear descent',()=>{
  const s=flying(),p=s.sled;
  action(s,'boost');advanceExplore(s,{},.45);
  const height=altitude(p);
  assert.ok(p.flight.landing&&p.flight.clear);
  s.motorists.push({type:'semi',x:p.x,z:p.z+6.1,heading:0});
  rideStep(s,{},1/90);
  assert.ok(!p.flight.landing&&!p.flight.clear);
  assert.ok(altitude(p)>height);
});

test('cancel descent, land in place, exit, save a new parking spot and reboard',()=>{
  const s=flying(),p=s.sled;
  advanceExplore(s,{forward:1},.75);
  const {x,z}=p;
  assert.ok(z<212);
  action(s,'boost');advanceExplore(s,{forward:1},.5);
  assert.ok(p.flight.landing&&altitude(p)<30);
  assert.deepEqual([p.x,p.z,p.speed],[x,z,0]);
  action(s,'boost');advanceExplore(s,{},.6);
  assert.equal(altitude(p),30);
  action(s,'boost');advanceExplore(s,{},2.5);
  assert.equal(p.flight,null);
  assert.deepEqual([p.anchor.x,p.anchor.z],[x,z]);
  action(s,'interact');
  assert.ok(!s.sled&&clearStep(s,s.x,s.z));
  s.waypoint=p;
  const back=reload(s),parked=ship(back);
  assert.equal(back.waypoint,parked);
  assert.deepEqual([parked.x,parked.z],[x,z]);
  assert.equal(nearbySled(back),parked);
  action(back,'interact');assert.equal(back.sled,parked);
});

test('a pre-UFO save can occupy the bay, and sightings stay separate from the player ship',()=>{
  const old=startExplore(),home=ship(old);
  Object.assign(old,{x:home.x,z:home.z});
  const restored=reload(old);
  assert.deepEqual([restored.x,restored.z],[home.x,home.z]);
  assert.ok(clearStep(restored,restored.x,restored.z));
  assert.ok(distance(restored,ship(restored))>vehicles.ufo.radius);
  const s=boarded(),p=s.sled;
  s.until=0;s.events.ufoWait=0;ufoStep(s,.1,true,()=>.2);
  assert.ok(s.ufo&&s.ufo!==p);
  action(s,'boost');advanceExplore(s,{reduce:true},.5);
  assert.equal(s.ufo,null);assert.equal(s.sled,p);
  assert.ok(!badges(s).includes('Close encounter'));
  const pose=pilotSaucer(p,s.time,true);
  assert.equal(pose.spin,0);assert.ok(pose.y>p.flight.y);
});

function sighting(s,scan=true,reduce=true){
  s.events.ufoWait=s.until=0;
  ufoStep(s,.1,reduce,()=>scan?.2:.9);
  assert.equal(s.ufo?.scan,scan);
  return s.ufo;
}

test('a scan over the lake can be hijacked on foot, flown and recovered without moving the fleet UFO',()=>{
  const s=startExplore(),home=ship(s),origin={x:s.x,z:s.z};
  const pin=s.waypoint={x:31,z:80,name:'GPS pin',pin:true};
  const p=sighting(s),wait=s.events.ufoWait;
  assert.ok(hijackSeconds(s)>0);
  assert.equal(prompt(s),'Ride snowmobile');
  action(s,'take');
  const craft=s.sled;
  assert.equal(s.ufo,null);assert.equal(hijackSeconds(s),0);
  assert.equal(craft.type,'ufo');assert.notEqual(craft,home);
  assert.equal(distance(p,craft),0);
  assert.ok(Math.abs(pilotSaucer(craft,s.time,true).y-p.y)<1e-6);
  assert.deepEqual([home.x,home.z,home.ridden],[185,218,undefined]);
  assert.equal(s.waypoint,pin);
  assert.ok(!badges(s).includes('Close encounter'));
  advanceExplore(s,{},2);
  assert.equal(altitude(craft),30);
  action(s,'boost');advanceExplore(s,{},.2);
  assert.match(s.message,/Landing blocked/);
  advanceExplore(s,{forward:1,right:.25},1);
  assert.ok(distance(p,craft)>5&&craft.heading>0);
  assert.equal(s.events.ufoWait,wait);
  const back=reload(s);
  assert.equal(distance(back,origin),0);assert.ok(!back.sled);
  assert.deepEqual(back.waypoint,pin);
  action(s,'recover');
  assert.equal(distance(s,origin),0);assert.ok(!s.sled);
  assert.deepEqual(s.sleds.filter(v=>v.type==='ufo'),[home]);
});

test('a flyby transfers control from a moving rider and leaves the old vehicle safely parked',()=>{
  const s=startExplore(),ride=s.sleds[0];
  mountSled(s,ride);s.cx=null;streamValley(s);
  const p=sighting(s,false,false);
  assert.equal(hijackSeconds(s),0);
  advanceExplore(s,{},2);advanceExplore(s,{forward:1},.6);
  assert.ok(ride.speed>1&&hijackSeconds(s)>0);
  const parking={x:ride.x,z:ride.z};
  action(s,'swap');
  assert.equal(s.sled.type,'ufo');assert.equal(distance(s,p),0);
  assert.equal(ride.speed,0);assert.ok(s.footprints.has(ride));
  action(s,'shiftUp');advanceExplore(s,{forward:1},3.5);
  assert.equal(altitude(s.sled),35);
  assert.equal(distance(ride,parking),0);
  const back=reload(s);
  assert.equal(back.sled.home,ride.home);assert.equal(distance(back,parking),0);
  action(s,'recover');
  assert.equal(s.sled,ride);assert.equal(distance(s,parking),0);
  assert.ok(!s.footprints.has(ride));
});

test('a safe landing keeps the latest hijacked UFO across saves without duplicating the parked one',()=>{
  let s=startExplore();
  for(const x of [185,174]){
    Object.assign(s,{x,z:230,yaw:0});s.cx=null;streamValley(s);
    const p=sighting(s);
    action(s,'take');advanceExplore(s,{},2);
    assert.equal(s.sled.flight.clear,true);
    action(s,'boost');advanceExplore(s,{},2.5);
    assert.equal(s.sled.flight,null);
    assert.equal(s.sleds.filter(v=>v.type==='ufo').length,2);
    const captured=s.sled;
    action(s,'interact');s.waypoint=captured;
    s=reload(s);
    assert.equal(s.sleds.filter(v=>v.type==='ufo').length,2);
    assert.equal(distance(s.waypoint,p),0);
    assert.equal(nearbySled(s),s.waypoint);
    assert.equal(prompt(s),'Board UFO');
    action(s,'interact');assert.equal(s.sled.home,captured.home);
    action(s,'interact');
  }
});

test('a missed or interrupted sighting leaves ordinary actions alone',()=>{
  const s=startExplore(),p=sighting(s);
  for(const blocked of [{room:{}},{boss:{}},{stage:2},{lift:1},{events:{run:{}}}]){
    assert.equal(hijackSeconds({...s,...blocked}),0);
  }
  ufoStep(s,p.duration,true);
  assert.equal(hijackSeconds(s),0);
  assert.equal(prompt(s),'Ride snowmobile');
  action(s,'take');assert.equal(s.sled,s.sleds[0]);
});
