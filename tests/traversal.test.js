import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,advanceExplore,action,progress,resumeExplore,ground} from '../site/lib/roam.js';
import {rideProfile,suspension,touchdown,hubLift} from '../site/lib/suspension.js';
import {picnic,woodshed} from '../site/lib/county-sites.js';
import {mountSled} from '../site/lib/free-ride.js';
import {landingPlane} from '../site/lib/airborne.js';
import {clearStep} from '../site/lib/navigation.js';

function place(x=0,z=5,yaw=0){
  const s=startExplore();
  Object.assign(s,{x,z,yaw,heading:yaw});
  streamValley(s);
  return s;
}
function ride(type,x,z,heading){
  const s=place(x,z,heading),p=s.sleds.find(v=>v.type===type);
  mountSled(s,Object.assign(p,{x,z,heading}));p.mount=1;
  s.cx=null;streamValley(s);
  return s;
}
function until(s,input,done,seconds=4){
  for(let n=0;n<seconds*90&&!done();n++)advanceExplore(s,input,1/90);
  assert.ok(done(),JSON.stringify([s.x,s.z,s.lift,s.time,s.message]));
}
test('tap, hold, release and sprint carry velocity with limited air steering',()=>{
  const tap=place(),long=place();
  for(const s of [tap,long]){
    s.vz=-10;
    action(s,'jump');
    advanceExplore(s,{jumpHeld:s===long},.34);
    assert.ok(Math.abs(s.z-1.6)<.01);
    const v=s.vertical;
    action(s,'jump');assert.equal(s.vertical,v);
  }
  assert.ok(tap.lift>1&&long.lift>tap.lift+.54);
  advanceExplore(tap,{jumpHeld:true},.36);
  assert.equal(tap.lift,0);
  advanceExplore(long,{right:1},.36);
  assert.ok(long.lift>.9&&long.vx>0&&long.vz< -5);
  assert.ok(Math.hypot(long.vx,long.vz)<=10.00001);
  until(long,{},()=>!long.lift);
  assert.ok(long.z<tap.z-1.2);
});
test('one buffered press jumps on landing, holding alone never repeats',()=>{
  const s=place();
  action(s,'jump');advanceExplore(s,{},.61);action(s,'jump');
  advanceExplore(s,{jumpHeld:true},.18);
  assert.ok(s.vertical>0&&s.lift>.4);
  advanceExplore(s,{jumpHeld:true},1.4);
  assert.equal(s.vertical,0);assert.equal(s.lift,0);
});
test('a picnic table supports the paws, a second leap reaches the shed and the edge grants one late jump',()=>{
  const s=place(picnic.x,picnic.z+2.8);
  action(s,'jump');advanceExplore(s,{forward:1},.59);advanceExplore(s,{},.42);
  assert.ok(s.perch?.table);
  assert.ok(Math.abs(ground(s.x,s.z)+s.lift-ground(picnic.x,picnic.z)-picnic.h)<.001);
  action(s,'jump');advanceExplore(s,{forward:1,jumpHeld:true},.85);advanceExplore(s,{},.32);
  assert.ok(s.perch?.shed);
  assert.ok(Math.abs(ground(s.x,s.z)+s.lift-ground(woodshed.x,woodshed.z)-woodshed.h)<.001);
  until(s,{forward:1},()=>!s.perch);
  advanceExplore(s,{},.055);assert.ok(s.vertical<0);
  action(s,'jump');assert.ok(s.vertical>0);
  advanceExplore(s,{},.1);
  const v=s.vertical;action(s,'jump');assert.equal(s.vertical,v);
  until(s,{},()=>!s.lift);
  assert.ok(clearStep(s,s.x,s.z));
});
test('jump from the pickup to the picnic table and keep the truck parked',()=>{
  const s=place(10.9,21.5),truck=s.sleds.find(p=>p.home==='Den turnout');
  action(s,'jump');advanceExplore(s,{forward:1,jumpHeld:true},.83);advanceExplore(s,{},.28);
  assert.equal(s.perch?.sled,truck);
  assert.ok(!truck.ridden);
  action(s,'jump');advanceExplore(s,{right:1},1.24);
  assert.ok(s.perch?.table);assert.ok(s.x>truck.x+2);
  assert.equal(truck.x,10.9);assert.equal(truck.z,17.5);
});
test('a fast low obstacle crossing, a ledge scramble, and a wall give different results',()=>{
  for(const h of [.23,.7,1.36,4]){
    const s=place(0,3);
    s.solids=[{x:0,z:0,w:2,d:.44,h,y:0}];
    s.vz=-8;
    if(h>.3)action(s,'jump');
    advanceExplore(s,{forward:1},.48);
    if(h<.3)assert.ok(s.perch);
    else if(h===.7)assert.ok(s.lift>h&&!s.perch);
    else if(h<2)assert.ok(s.scrambled&&s.perch);
    else assert.ok(s.z>1);
    advanceExplore(s,{forward:1},.95);
    assert.equal(s.lift,0);
    assert.ok(h===4?s.z>1:s.z< -2);
  }
});
test('a sprint can break a wooden fence or clear it intact with a held jump',()=>{
  for(const leap of [true,false]){
    const s=place(0,4),fence={x:0,z:0,r:.86,h:1.3,y:0,smash:'fence'};
    s.solids=[fence];s.pace=10;s.vz=-10;
    if(leap)action(s,'jump');
    advanceExplore(s,{forward:1,sprint:true,jumpHeld:leap},.83);
    assert.equal(!!fence.broken,!leap);assert.ok(s.z< -2);
  }
});
test('Rib Mountain allows a sprint off a natural crest with no button press',()=>{
  const s=place(-226,-211,Math.PI-.56),input={sprint:true,forward:1};
  until(s,input,()=>s.lift>2);
  until(s,input,()=>!s.lift);
  assert.ok(s.landed>0&&s.stumble>s.time);
});
test('an unmarked hill carries a sled through the air, never spending or awarding stunt stamps',()=>{
  for(const reduce of [false,true]){
    const s=ride('sled',-220,-209,Math.PI-.75),p=s.sled,input={forward:1,reduce};
    action(s,'boost');until(s,input,()=>p.flight);
    const marks=s.snowTracks.length;
    assert.equal(p.flight.ramp,null);
    const loaded=resumeExplore(progress(s));
    assert.equal(loaded.sled.x,p.anchor.x);assert.ok(!loaded.sled.flight);
    advanceExplore(s,input,.23);
    assert.ok(p.flight.y-ground(p.x,p.z)>.22);
    assert.equal(s.snowTracks.length,marks);
    until(s,input,()=>!p.flight);
    assert.equal(p.damage,0);assert.ok(p.pace>18);
    assert.deepEqual(s.stunts,{earned:[],cleared:[],streak:0});
    assert.match(s.message,/m · Landed/);
  }
});
test('slow vehicles stay grounded on the same approach and pitch changes in flight',()=>{
  const slow=ride('sled',-220,-209,Math.PI-.75);
  for(let i=0;i<60;i++){
    advanceExplore(slow,{forward:.35},.06);
    assert.ok(!slow.sled.flight);
  }
  const angles=[-1,1].map(forward=>{
    const s=ride('sled',-220,-209,Math.PI-.75);
    action(s,'boost');until(s,{forward:1},()=>s.sled.flight);
    advanceExplore(s,{forward},.26);
    return s.sled.flight.pitch;
  });
  assert.ok(angles[0]-angles[1]>.3);
});
test('landing slope, shocks and individual wheel contacts affect the suspension',()=>{
  const p={x:-220,z:-165,type:'pickup',heading:Math.PI,speed:18,pace:18,compression:0};
  const slope=landingPlane(p,0,18,-10,1.5);
  assert.ok(slope.angle<0&&slope.impact<10);
  const travel=[];
  for(const shocks of [false,true]){
    const v={...p,kit:{shocks}};
    touchdown(v,13,.1,.07);
    const frames=[];
    for(let i=0;i<80;i++){suspension(v,18,0,1/90,false);frames.push(v.compression);}
    assert.ok(Math.max(...frames)<=rideProfile(v).travel);
    assert.ok(Math.abs(v.compression)<.001);
    if(!shocks)assert.ok(Math.min(...frames)<-.01);
    travel.push(Math.max(...frames));
    assert.ok(Math.abs(hubLift(v,1,1)-hubLift(v,-1,1))>.001);
  }
  assert.ok(travel[0]>travel[1]);
});

test('perch saves restore the last walkable point, including the old den clearing',()=>{
  const s=place(10.9,21.5);
  action(s,'jump');advanceExplore(s,{forward:1,jumpHeld:true},.86);
  assert.ok(s.perch?.sled);
  const data=progress(s),back=resumeExplore(data);
  assert.equal(back.z,21.5);assert.ok(clearStep(back,back.x,back.z));
  const prior=resumeExplore({...data,x:woodshed.x,z:woodshed.z});
  assert.ok(clearStep(prior,prior.x,prior.z));
});
test('off-road suspension and long-travel shocks protect against a hard flat landing',()=>{
  for(const [type,shocks,damage] of [['sedan',false,1],['sedan',true,0],['utv',false,0],['semi',false,1]]){
    const s=ride(type,22,-144,0),p=s.sled;
    if(shocks)p.kit={shocks:true};
    p.pace=p.speed=18;
    p.flight={x:22,z:-124,y:.08,age:1.2,vx:0,vz:-18,vy:-16.5,pitch:0,bank:0,rate:0,spin:0,roll:0};
    advanceExplore(s,{},1/90);
    assert.ok(!p.flight);
    assert.equal(p.damage,damage,type);
    assert.equal(p.pace<12,!!damage);
    assert.ok(p.compression>0&&p.springSpeed>0);
  }
});
test('an unfinished natural flip tumbles and recovers without changing the ramp streak',()=>{
  const s=ride('sled',-220,-209,Math.PI-.75),p=s.sled;
  s.stunts.streak=2;
  action(s,'boost');until(s,{},()=>p.flight);
  action(s,'brake');until(s,{},()=>p.flight?.crash);
  assert.equal(s.stunts.streak,2);
  assert.ok(p.damage>0);
  until(s,{},()=>!p.flight);
  assert.ok(Math.hypot(p.x-p.anchor.x,p.z-p.anchor.z)<.01);
  action(s,'recover');assert.equal(p.damage,0);
});
