import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,action,progress,resumeExplore,prompt,advanceExplore} from '../site/lib/roam.js';
import {mapPin,gpsPath} from '../site/lib/gps.js';
import {current,nearestVehicle} from '../site/lib/free-ride.js';
import {clearStep} from '../site/lib/navigation.js';
import {distance} from '../site/lib/region.js';
import {onThinIce} from '../site/lib/travel.js';
import {westonStreet} from '../site/lib/weston.js';
import {ridingTrail} from '../site/lib/sled-trails.js';
import {autoRange,zoomRange,minRange,maxRange} from '../site/lib/minimap.js';

test('both atlas projections drop pins that survive a reload and clear on arrival',()=>{
  const s=startExplore();
  assert.deepEqual(mapPin(.75,.25,false),{x:250,z:-250,pin:true,name:'GPS pin'});
  assert.equal(mapPin(.5,0,true).z,-1000);
  s.waypoint=mapPin(.75,.5,true);
  assert.equal(s.waypoint.x,180);assert.equal(s.waypoint.z,-660);
  const saved=JSON.parse(JSON.stringify(progress(s)));
  assert.deepEqual(resumeExplore(saved).waypoint,s.waypoint);
  saved.pin.x=NaN;assert.equal(resumeExplore(saved).waypoint,null);
  s.waypoint=mapPin(.5,.521,false);
  advanceExplore(s,{},.05);
  assert.equal(s.waypoint,null);
});

test('GPS routes from the den approach parked vehicles and leave the scent trail untouched',()=>{
  for(const type of ['sled','pickup','atv']){
    const s=startExplore(),p=nearestVehicle(s,type);
    s.waypoint=p;
    const path=gpsPath(s,p);
    assert.ok(path.every(q=>clearStep(s,q.x,q.z)));
    assert.equal(gpsPath(s,p),path);
    assert.ok(!s.path);
    const end=path.at(-1)??s;
    assert.ok(distance(end,p)<3.5);
    s.x=end.x;s.z=end.z;
    assert.match(prompt(s),/Ride|Drive/);
    action(s,'interact');assert.equal(s.sled,p);
    assert.equal(s.waypoint,null);
    assert.notEqual(nearestVehicle(s,type),p);
  }
});

test('vehicle GPS avoids the river current and replans after taking the bridge',()=>{
  const s=startExplore();action(s,'interact');
  function move(x,z){
    Object.assign(s,{x,z});Object.assign(s.sled,{x,z});streamValley(s);
  }
  const goal={x:86,z:-395};
  move(-16,-382);
  const approach=gpsPath(s,goal);
  assert.ok(approach.length&&Math.abs(approach.at(-1).z+395)<2);
  move(5,-395);
  const over=gpsPath(s,goal);
  assert.notEqual(approach,over);
  assert.ok(over.some(p=>p.x>40));
  assert.ok(over.every(p=>!current(p.x,p.z)&&clearStep(s,p.x,p.z,1.1)));
  assert.deepEqual(gpsPath(s,null),[]);
});

test('minimap widens at speed, tightens near parked vehicles and limits manual zoom',()=>{
  const s=startExplore(),pickup=nearestVehicle(s,'pickup');
  assert.ok(autoRange(s,pickup)<autoRange(s,null));
  action(s,'interact');
  const stopped=autoRange(s,null);
  s.pace=25;
  assert.ok(autoRange(s,null)>stopped);
  assert.ok(zoomRange(stopped,1)<stopped);
  assert.ok(zoomRange(stopped,-1)>stopped);
  assert.equal(zoomRange(minRange,1),minRange);
  assert.equal(zoomRange(maxRange,-1),maxRange);
});

test('live directions follow Spruce Loop, Weston streets and detour around thin ice',()=>{
  const s=startExplore();action(s,'interact');
  function move(p){
    Object.assign(s,p);Object.assign(s.sled,p);streamValley(s);
  }
  for(const [from,goal,check] of [
    [{x:0,z:27},{x:10,z:151},p=>ridingTrail(p)],
    [{x:10,z:151},{x:0,z:27},p=>ridingTrail(p)],
    [{x:242,z:-267},{x:300,z:-237},p=>westonStreet(p.x,p.z)],
    [{x:-63,z:-82},{x:-63,z:-116},p=>!onThinIce({...p,relay:s.relay})]
  ]){
    move(from);
    for(let i=0;i<50&&distance(s,goal)>4;i++){
      const leg=gpsPath(s,goal).slice(0,7);
      assert.ok(leg.length&&leg.every(check),JSON.stringify(leg));
      move(leg.at(-1));
    }
    assert.ok(distance(s,goal)<=4);
  }
});
