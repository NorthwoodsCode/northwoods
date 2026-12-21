import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,action,progress,resumeExplore,prompt,advanceExplore} from '../site/lib/roam.js';
import {mapPin,gpsPath} from '../site/lib/gps.js';
import {current,nearestVehicle} from '../site/lib/free-ride.js';
import {clearStep} from '../site/lib/navigation.js';
import {distance} from '../site/lib/region.js';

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
