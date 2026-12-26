import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,resumeExplore,progress,advanceExplore,destination,action,prompt,objective} from '../site/lib/roam.js';
import {distance,ground} from '../site/lib/region.js';
import {clearStep,scentTrail} from '../site/lib/navigation.js';
import {highways,roadProps,junction,marker,warning,roadBridge} from '../site/lib/roads.js';
import {chooseRoad,directory} from '../site/lib/highway.js';
import {northRoute,deckY,highwayRails} from '../site/lib/waystations.js';
import {upgrade} from '../site/lib/patrol.js';
import {badges} from '../site/lib/journal.js';

function previous({x,z}=junction){
  const data=progress(startExplore());
  delete data.highway;
  Object.assign(data,{x,z,stage:3,trail:[{x,z,lift:0}],companion:{x:x+1,z:z+2,heading:0}});
  data.journal.stamps=4;data.journal.theme='north';data.field.kit=5;
  return data;
}
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function follow(s,end){
  const seen=new Set();
  for(let i=0;i<1400&&distance(s,end)>3.25;i++){
    const p=destination(s);
    assert.ok(p?.branch,'Lost route near '+s.x+', '+s.z);
    seen.add(p.name);
    const next=scentTrail(s,p).find(q=>distance(s,q)>2.4)??p;
    s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
    advanceExplore(s,{forward:1,sprint:distance(s,p)>8},.1);
    assert.equal(s.wet,0,'Pack left the bridge');
  }
  advanceExplore(s,{},.7);
  assert.ok(distance(s,end)<3.3,'Stuck approaching '+end.name+' at '+s.x+', '+s.z);
  if(s.stage===3)assert.ok(distance(s.companion,s)<6);
  return seen;
}

test('WIS 29 west and back by scent, with a Northbound save and a permanent, independent medallion',()=>{
  let s=resumeExplore(previous());
  assert.equal(northRoute.length,4);
  assert.equal(s.targets.length,8);
  assert.equal(action(s,'interact'),directory);
  assert.ok(chooseRoad(s,'west'));
  for(const p of [roadBridge,...highwayRails])assert.equal(ground(p.x,p.z),deckY);
  const seen=follow(s,marker);
  assert.deepEqual([...seen],highways.west.slice(1).map(p=>p.name));
  assert.equal(prompt(s),'Uncover brass');
  action(s,'interact');
  s=reload(s);
  assert.equal(prompt(s),'Fit medallion');
  assert.match(objective(s),/45×90/);
  action(s,'interact');
  assert.equal(action(s,'interact'),directory);
  s=reload(s);
  assert.equal(s.medallion,2);
  assert.equal(s.pack.kit,5);
  assert.equal(s.book.stamps,4);
  assert.equal(s.book.theme,'north');
  assert.ok(badges(s).includes('Northbound'));
  assert.ok(chooseRoad(s,'return'));
  s=reload(s);
  assert.match(objective(s),/Return/);
  follow(s,junction);
  assert.equal(s.waypoint,null);
  assert.equal(action(s,'interact'),directory);
});

test('East past the Weston exit and Hatley, reload mid-route, then return to the same stamp',()=>{
  let s=resumeExplore(previous());
  s.book.stamps=0;
  assert.equal(prompt(s),'Stamp journal');
  action(s,'interact');
  assert.equal(s.book.stamps,1);
  assert.equal(action(s,'interact'),directory);
  chooseRoad(s,'east');
  const seen=follow(s,warning);
  assert.ok(seen.has('Weston exit'));
  assert.equal(s.crossing.length,6);
  s=reload(s);
  const end=highways.east.at(-1);
  assert.ok(follow(s,end).has('Mountain-Bay Trail'));
  assert.equal(action(s,'interact'),directory);
  chooseRoad(s,'return');
  follow(s,junction);
  assert.equal(s.medallion,0);
  assert.equal(s.book.stamps,1);
});

test('an existing eastbound save rejoins at the new turn and keeps its journal progress',()=>{
  const data=previous({x:260,z:-395});
  data.highway={medallion:2,branch:'east',index:3,back:false};
  const s=resumeExplore(data);
  assert.equal(s.book.stamps,4);
  assert.equal(s.medallion,2);
  assert.equal(destination(s).name,'Southbound turn');
  const seen=follow(s,highways.east.at(-1));
  assert.ok(seen.has('Weston exit')&&seen.has('Watch for Deer'));
});

test('Six deer cross an open lane and disperse before the next pass, outside the survey',()=>{
  const s=resumeExplore(previous(warning));
  advanceExplore(s,{},.1);
  assert.equal(s.crossing.length,6);
  const deer=s.crossing.slice();
  assert.ok(deer.every(p=>p.z<warning.z&&p.x>warning.x));
  for(let i=0;i<90;i++){
    advanceExplore(s,{},.1);
    for(const p of s.crossing)assert.ok(clearStep(s,p.x,p.z,.65));
  }
  assert.ok(deer.every(p=>p.z>warning.z));
  assert.equal(s.crossing.length,0);
  assert.equal(s.deer.length,24);
  assert.equal(s.sightings.size,0);
  s.time+=43;advanceExplore(s,{},.1);
  assert.equal(s.crossing.length,6);
});

test('Optional road data, service restrictions and migrating both wolves out of rural fixtures',()=>{
  for(const p of [...roadProps,...highwayRails]){
    const data=previous(p);
    data.highway={medallion:'2',branch:'west',index:-1,back:true};
    data.companion={x:p.x,z:p.z,heading:0};
    const s=resumeExplore(data);
    assert.equal(s.medallion,0);assert.equal(s.waypoint,null);
    assert.equal(s.stage,3);
    for(const q of [s,s.companion,...s.trail])assert.ok(clearStep(s,q.x,q.z,.62),p.road);
  }
  const s=resumeExplore(previous(marker));
  s.stage=2;
  assert.equal(prompt(s),'');assert.equal(chooseRoad(s,'west'),false);
  s.stage=3;s.pack.kit=0;s.pack.gears=2;
  action(s,'interact');action(s,'interact');
  assert.equal(s.pack.kit,0);
  assert.ok(upgrade(s,0));
  assert.equal(reload(s).medallion,2);
});

test('A fresh trail can join from the den, pause on the bridge and pick up the next bank',()=>{
  const s=startExplore();
  assert.ok(chooseRoad(s,'west'));
  assert.equal(destination(s).name,junction.name);
  follow(s,roadBridge);
  assert.equal(s.book.stamps,0);
  assert.equal(s.medallion,0);
  s.waypoint=null;
  const restored=reload(s);
  chooseRoad(restored,'return');
  assert.equal(destination(restored).name,'River bridge');
  chooseRoad(restored,'west');
  assert.equal(destination(restored).name,'West bank');
  assert.equal(restored.stage,0);
});
