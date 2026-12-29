import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,advanceExplore,progress,resumeExplore,destination} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {distance,ground} from '../site/lib/region.js';
import {obstacle} from '../site/lib/navigation.js';
import {gpsGuide} from '../site/lib/gps.js';
import {guidance} from '../site/lib/directions.js';
import {roadTowns,northRoads,roadSample} from '../site/lib/north-roads.js';
import {boards,routeMarks} from '../site/lib/road-guide.js';
import {metroPin} from '../site/lib/metro-map.js';
import {roadMapPin} from '../site/lib/atlas.js';

const town=name=>roadTowns.find(p=>p.name===name);
function pickup(x=150,z=-323,heading=0){
  const s=startExplore();
  mountSled(s,Object.assign(s.sleds.find(p=>p.type==='pickup'),{x,z,heading}));
  s.cx=null;streamValley(s);
  return s;
}

test('the northern roads leave vehicle clearance, including the WIS 29 junction and bridge approaches',()=>{
  const s=startExplore();
  for(const {name,points} of northRoads){
    let prev;
    for(const p of points){
      s.x=p.x;s.z=p.z;streamValley(s);
      const label=name+' at '+p.x+', '+p.z;
      assert.ok(!obstacle(s,s.x,s.z,2.4),label);
      assert.ok(roadSample(p.x,p.z).gap<.01,label);
      if(prev)assert.ok(Math.abs(ground(p.x,p.z)-ground(prev.x,prev.z))<.42*distance(prev,p),label);
      prev=p;
    }
  }
  for(const p of boards)assert.ok((roadSample(p.x,p.z)?.gap??10)>4,p.second);
});

test('each town has its own reachable driving stop and map target, independent of expeditions',()=>{
  const s=pickup();
  for(const goal of roadTowns){
    if(goal.metro){
      assert.equal(metroPin((goal.x+550)/2500,(goal.z+540)/2500),goal);
      assert.equal(roadMapPin((273+320)/900,(-160+1030)/900),goal);
      assert.equal(roadMapPin((232+320)/900,(-228+1030)/900),undefined);
    }else assert.equal(roadMapPin((goal.x+320)/900,(goal.z+1030)/900),goal);
    const plan=gpsGuide(s,goal);
    assert.ok(!plan.partial,goal.name);
    assert.ok(distance(plan.preview.at(-1)??plan.points.at(-1),goal)<2,goal.name);
  }
  const goal=s.waypoint=town('Land O’ Lakes');
  const path=gpsGuide(s,goal);
  assert.equal(guidance(s,path,goal),'Head north on Third St');
  assert.ok(path.cues.some(p=>p.kind==='Keep right'&&p.name==='US 51'));
  assert.ok(!path.cues.some(p=>p.name==='Minocqua Road'));
  const quads=[];
  routeMarks(s,q=>quads.push(q));
  assert.ok(quads.length>=4);
  assert.ok(quads.every(q=>q[0].z<q[1].z));
  const loaded=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
  assert.equal(destination(loaded),goal);
  assert.equal(loaded.book.track,null);
  s.waypoint=null;
  routeMarks(s,()=>assert.fail('cleared route still painted'));
  const west=gpsGuide(s,town('Minocqua'));
  assert.ok(west.cues.some(p=>p.kind==='Keep left'&&p.name==='Minocqua Road'));
});

test('routes from the den and from each town reach the rest of the driving map',()=>{
  const walk=startExplore(),ride=startExplore();
  mountSled(ride,ride.sleds.find(p=>p.home==='Den turnout'));
  ride.cx=null;streamValley(ride);
  const starts=[walk,ride,...roadTowns.map(p=>pickup(p.x,p.z))];
  for(const s of starts){
    for(const t of roadTowns){
      if(distance(s,t)<5)continue;
      assert.ok(!gpsGuide(s,t).partial,s.x+', '+s.z+' to '+t.name);
    }
  }
});

// Follow a short lookahead on the actual GPS leg with normal pickup inputs.
// Keep traffic, the collision hull, grades and world streaming active.
function drive(s,goal){
  s.waypoint=goal;
  for(let i=0;i<950&&s.waypoint;i++){
    const path=gpsGuide(s,goal),p=path.points[6]??path.points.at(-1)??goal;
    const delta=Math.atan2(p.x-s.x,s.z-p.z)-s.heading;
    const right=Math.max(-1,Math.min(1,2*Math.atan2(Math.sin(delta),Math.cos(delta))));
    advanceExplore(s,{forward:.48,right},.1);
  }
  assert.ok(distance(s,goal)<5,goal.name+' stopped at '+s.x+', '+s.z);
  assert.equal(s.waypoint,null);
  assert.equal(s.sled.damage,0);
}
test('a pickup can follow GPS from Wausau to Land O’ Lakes and back and take the Minocqua fork',()=>{
  drive(pickup(),town('Land O’ Lakes'));
  drive(pickup(259,-935,Math.PI),town('Wausau'));
  drive(pickup(),town('Minocqua'));
});
