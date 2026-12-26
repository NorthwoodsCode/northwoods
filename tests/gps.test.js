import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,action,progress,resumeExplore,prompt,advanceExplore} from '../site/lib/roam.js';
import {mapPin,gpsPath,gpsGuide,pinAccess} from '../site/lib/gps.js';
import {current,nearestVehicle,mountSled} from '../site/lib/free-ride.js';
import {clearStep,reachedStop} from '../site/lib/navigation.js';
import {bridgeAt} from '../site/lib/route-network.js';
import {guidance,maneuvers,routeMetres} from '../site/lib/directions.js';
import {distance} from '../site/lib/region.js';
import {onThinIce} from '../site/lib/travel.js';
import {westonStreet} from '../site/lib/weston.js';
import {ridingTrail} from '../site/lib/sled-trails.js';
import {autoRange,zoomRange,minRange,maxRange,updateRange} from '../site/lib/minimap.js';

function drive(x,z,type='sled'){
  const s=startExplore();
  mountSled(s,Object.assign(s.sleds.find(p=>p.type===type),{x,z,heading:Math.PI/2}));
  s.cx=null;streamValley(s);
  return s;
}
function moveTo(s,{x,z}){
  s.x=s.sled.x=x;s.z=s.sled.z=z;
  s.time+=.19;streamValley(s);
}

test('the whole route estimate predicts driven metres across trails, streets and bridges in each season',()=>{
  for(const season of [0,1,2,3])for(const [x,z,X,Z,type,trail] of [
    [0,27,10,151,'sled',true],[0,27,194,201,'sled',true],
    [1428,1185,1500,1452,'pickup'],[49,-336,69,-336,'suv']
  ]){
    const s=drive(x,z,type),goal={x:X,z:Z,pin:true};
    s.season=season;
    const initial=gpsGuide(s,goal),estimate=initial.remaining;
    assert.ok(initial.estimated&&estimate>distance(s,goal));
    let length=0,previous=estimate;
    const names=new Set();
    for(let i=0;i<140&&distance(s,goal)>1.5;i++){
      const guide=gpsGuide(s,goal);
      assert.ok(guide.remaining<previous+4);
      assert.ok(guide.points.length&&!guide.partial);
      previous=guide.remaining;
      for(const p of guide.points.slice(0,5)){
        if(trail){assert.ok(ridingTrail(p));names.add(ridingTrail(p));}
        assert.ok(!current(p.x,p.z)&&clearStep(s,p.x,p.z,guide.mode.padding));
        length+=distance(s,p);moveTo(s,p);
      }
    }
    assert.ok(distance(s,goal)<=1.5);
    assert.ok(Math.abs(estimate-length)/length<.05,estimate+' vs '+length);
    assert.equal(gpsGuide(s,goal).estimated,false);
    if(X===194)for(const name of ['Spruce Loop','Red Pine Loop','Junction Spur'])assert.ok(names.has(name));
  }
});

test('turn cues look beyond crossing streets, anticipate speed and suppress grid wobble',()=>{
  const s=drive(1428,1185,'pickup'),goal={x:1500,z:1452};
  const path=gpsGuide(s,goal);
  assert.match(guidance(s,path,goal),/Turn right in \d+ m · Von Kanel St/);
  assert.equal(path.cues[1].name,'Annabelle Ct');
  assert.equal(path.cues[1].kind,'Turn left');
  assert.match(routeMetres(path),/^≈ 33\d m/);
  const far={...path,turnDistance:70};
  assert.equal(guidance(s,far,goal),'');
  s.pace=22;assert.match(guidance(s,far,goal),/70 m/);
  s.heading=-Math.PI/2;assert.match(guidance(s,path,goal),/Turn around/);
  const straight=Array.from({length:40},(_,i)=>({x:i+1,z:100+(i%2)}));
  assert.deepEqual(maneuvers({x:0,z:100},straight,'pickup'),[]);
});

test('leaving the route or blocking a deck triggers a new path without switching bridges on progress',()=>{
  const s=drive(-16,-382,'pickup'),goal={x:86,z:-395};
  const bridge=p=>[...p.points,...p.preview].map(bridgeAt).find(Boolean)?.name;
  const p=gpsGuide(s,goal);
  assert.equal(bridge(p),'WIS 29 bridge');
  moveTo(s,p.points[2]);assert.equal(gpsGuide(s,goal),p);
  s.solids.push({x:28,z:-395,d:3,w:2,h:3});
  s.time+=.5;
  const next=gpsGuide(s,goal);
  assert.equal(bridge(next),'Scott Street bridge');
  assert.match(guidance(s,next,goal),/Route updated/);
  moveTo(s,{x:1428,z:1185});
  assert.notEqual(gpsGuide(s,goal),next);
  assert.equal(s.gps.origin.x,1428);
});

test('pins resolve to entrances and cannot auto-clear through a wall or across the current',()=>{
  const s=startExplore(),pin={x:1492,z:1445,pin:true,name:'GPS pin'};
  const entrance=pinAccess(pin);
  assert.equal(entrance.name,'Driveway');
  assert.equal(pinAccess({x:276,z:186,pin:true}).name,'No Vacancy');
  s.waypoint=pin;
  const r=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
  assert.deepEqual(r.waypoint,pin);
  Object.assign(r,{x:entrance.x,z:entrance.z+1});streamValley(r);
  advanceExplore(r,{},.04);assert.equal(r.waypoint,null);
  s.solids=[{x:0,z:20.5,w:1,d:.1,h:3}];
  s.waypoint={x:0,z:19,pin:true};
  advanceExplore(s,{},.05);assert.ok(s.waypoint);
  s.solids=[];
  assert.equal(reachedStop(s,s.waypoint,3.5),true);
  Object.assign(s,{x:52,z:-336});
  assert.equal(reachedStop(s,{x:65,z:-336},15),false);
});

test('blocked destinations show a reachable stop instead of a line through the wall',()=>{
  const s=drive(1428,1185,'pickup'),goal={x:1438,z:1185,pin:true};
  s.solids=[{...goal,w:3,d:3,h:4}];
  const plan=gpsGuide(s,goal);
  assert.ok(plan.partial&&plan.points.length);
  assert.equal(plan.preview.length,0);
  assert.ok(plan.points.every(p=>clearStep(s,p.x,p.z,plan.mode.padding)));
  assert.match(routeMetres(plan),/access point/);
  assert.match(guidance(s,plan,goal),/Park and continue/);
});

test('automatic zoom follows turns and arrival, manual zoom remains fixed',()=>{
  const s=drive(1428,1185,'pickup'),goal={x:1500,z:1452};
  const path=gpsGuide(s,goal),view={manual:114};
  s.pace=19;
  const open=autoRange(s,goal);
  assert.ok(autoRange(s,goal,path)<open);
  assert.ok(autoRange(s,goal,{remaining:8,turnDistance:Infinity})<open);
  updateRange(s,goal,path,view);s.time+=.5;s.pace=2;
  updateRange(s,goal,path,view);assert.equal(view.range,114);
  view.manual=null;s.time+=.5;updateRange(s,goal,path,view);
  assert.ok(view.range<114);
});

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
    [{x:1428,z:1185},{x:1500,z:1452},p=>westonStreet(p.x,p.z)],
    [{x:-63,z:-82},{x:-63,z:-116},p=>!onThinIce({...p,relay:s.relay})]
  ]){
    move(from);
    for(let i=0;i<80&&distance(s,goal)>4;i++){
      const leg=gpsPath(s,goal).slice(0,7);
      assert.ok(leg.length&&leg.every(check),JSON.stringify(leg));
      move(leg.at(-1));
    }
    assert.ok(distance(s,goal)<=4);
  }
});
