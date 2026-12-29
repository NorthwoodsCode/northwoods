import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,fireExplore,aimAt,objective,destination,
  progress,resumeExplore,prompt,streamValley} from '../site/lib/roam.js';
import {city,mountain,lake,tower,distance,blocks,den,shoreDistance} from '../site/lib/region.js';
import {lakeHuts,lakesideProps,sledMarks} from '../site/lib/waystations.js';
import {nearestHerd} from '../site/lib/deer.js';
import {scentTrail,route,clearStep} from '../site/lib/navigation.js';
import {paired,restoredCount} from '../site/lib/relay.js';
import {weakIce,onThinIce,thinZones,thinRadius,travel} from '../site/lib/travel.js';

const restore=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function rescued(){
  const s=startExplore();
  advanceExplore(s,{forward:1},6);fireExplore(s);
  advanceExplore(s,{forward:1},2.3);action(s,'interact');
  advanceExplore(s,{forward:-1},9.8);advanceExplore(s,{},1);action(s,'interact');
  assert.equal(s.stage,3);
  return s;
}

// Navigate under actual steering, acceleration, fatigue and collision rules.
// Neither wolf is repositioned between the den, lake, town and summit.
function hike(s,goal,reach){
  for(let j=0;j<1000&&distance(s,goal)>reach;j++){
    const point=scentTrail(s,goal).find(p=>distance(s,p)>2.4)??goal;
    s.yaw=Math.atan2(point.x-s.x,s.z-point.z);
    advanceExplore(s,{forward:1,sprint:distance(s,goal)>6},.1);
    assert.ok(distance(s,s.companion)<15,'companion lost contact');
  }
  advanceExplore(s,{},.8);
  assert.ok(distance(s,goal)<reach+1,goal.name??goal.kind);
}
function shoot(s,goal){
  s.yaw=Math.atan2(goal.x-s.x,s.z-goal.z);s.weapon=goal.weapon;
  assert.equal(aimAt(s).lock,goal);
  fireExplore(s);advanceExplore(s,{},1.55);
  assert.ok(goal.broken);
}

test('the reunited pack can follow the fishing village through a squall and return from the core',()=>{
  const s=rescued();
  s.book.track='story';
  s.minutes=570;
  assert.equal(lakeHuts.length,3);
  for(const p of lakeHuts){
    assert.ok(shoreDistance(p.x,p.z)<-3);
    assert.ok(weakIce.every(q=>distance(p,q)>19));
  }
  assert.ok(sledMarks.every(p=>shoreDistance(p.x,p.z)<0));
  for(const [x,z] of [[-19,-78],[-25,-95],[-14,-109],[-9,-94]]){
    hike(s,{x,z},2.2);
    assert.ok(clearStep(s,x,z,1.1));
    assert.ok(distance(s,s.companion)<4);
  }
  assert.ok(s.sky.storm>.35);
  hike(s,lake,4);
  hike(s,den,3);
  assert.equal(destination(s),tower);
});

test('old saves inside new scenery retain progress and exit by the nearest face',()=>{
  const old=progress(rescued());
  old.journal.stamps=2;
  for(const {x,z,d} of lakesideProps){
    const data={...old,x,z:z+.1,companion:{...old.companion,x,z:z-.1},trail:[{x,z,lift:0}]};
    const s=resumeExplore(data);
    assert.equal(s.stage,3);assert.equal(s.book.stamps,2);
    assert.equal(s.x,x);assert.equal(s.companion.x,x);
    assert.ok(Math.abs(s.z-z-d-.63)<.01);
    assert.ok(Math.abs(s.companion.z-z+d+.63)<.01);
    for(const p of [s,s.companion,...s.trail])assert.ok(clearStep(s,p.x,p.z));
    assert.deepEqual(data.trail,[{x,z,lift:0}]);
    assert.equal(restore(s).z,s.z);
  }
});

for(const first of ['lake','city']){
  test('restore Wausau from a legacy rescue save, starting at the '+first,()=>{
    const old=progress(rescued());
    delete old.relay;delete old.sightings;
    let s=resumeExplore(old);
    assert.equal(destination(s),null);
    s.book.track='story';
    assert.equal(destination(s),tower);
    hike(s,tower,9);shoot(s,s.targets[1]);
    assert.equal(restoredCount(s),1);
    for(const task of first==='lake'?['lake','city']:['city','lake']){
      if(task==='lake'){
        hike(s,lake,9);shoot(s,s.locks[0]);
        s=restore(s);
        assert.equal(s.relay.lake,false);
        assert.equal(s.locks[0].broken,true);
        hike(s,lake,3);assert.equal(prompt(s),'Recover core');
        action(s,'interact');assert.equal(s.relay.lake,true);
        assert.equal(onThinIce(s),false);
      }else{
        hike(s,s.locks[1],8);shoot(s,s.locks[1]);
        action(s,'interact');assert.equal(s.relay.city,false);
        hike(s,city,1.2);advanceExplore(s,{},2);
        assert.ok(paired(s));assert.equal(prompt(s),'Start generator');
        action(s,'interact');assert.equal(s.relay.city,true);
      }
    }
    assert.equal(destination(s),mountain);
    action(s,'howl');assert.equal(s.relay.lit,false);
    advanceExplore(s,{},5.1);
    s=restore(s);
    hike(s,mountain,4);advanceExplore(s,{},1.5);
    assert.match(objective(s),/Howl/);
    action(s,'howl');assert.equal(s.companion.howl,s.time);
    s=restore(s);
    assert.equal(restoredCount(s),4);
    assert.equal(destination(s),null);
    assert.equal(s.relay.lit,true);
  });
}

test('a shot cannot bypass the rescue, and invalid progress cannot grant the reward',()=>{
  const s=startExplore();
  s.x=lake.x;s.z=lake.z+4;streamValley(s);
  assert.equal(prompt(s),'Inspect relay');
  action(s,'interact');assert.match(s.message,/Reunite the pack/);
  assert.equal(aimAt(s).lock,null);
  fireExplore(s);advanceExplore(s,{},1);
  assert.equal(s.stage,0);assert.equal(s.locks[0].broken,false);
  const data=progress(s);
  data.relay={lit:true,city:true,thawed:true,lake:true,unjammed:true};
  data.sightings=[1,-1,1,95,'2'];
  const next=resumeExplore(data);
  assert.deepEqual([...next.sightings],[1]);
  assert.equal(next.relay.lit,false);
  const pack=rescued();
  pack.x=city.x;pack.z=city.z;streamValley(pack);
  assert.equal(prompt(pack),'Inspect relay');
  action(pack,'interact');assert.match(pack.message,/signal station/);
  assert.equal(restoredCount(pack),0);
});

test('scent trail detours around walls, and an idle companion scouts on request',()=>{
  const s=rescued();
  // Start outside the north wall of the building across Scott.
  const direct=blocks.find(b=>b.z<city.z-26&&b.x===166);
  s.x=direct.x;s.z=direct.z-direct.d-3;streamValley(s);
  const path=route(s,s,city);
  assert.ok(path.some(p=>Math.abs(p.x-direct.x)>direct.w+1));
  assert.ok(path.every(p=>clearStep(s,p.x,p.z)));
  assert.ok(distance(path.at(-1),city)<1);
  const fresh=rescued();fresh.waypoint=lake;
  advanceExplore(fresh,{forward:1},2);advanceExplore(fresh,{},1);
  action(fresh,'howl');advanceExplore(fresh,{},2);
  assert.ok(distance(fresh.companion,lake)<distance(fresh,lake)-2);
  assert.ok(!paired(fresh));
});

test('quiet approach logs a herd once, sudden movement and shots scatter it',()=>{
  const s=startExplore();
  s.waypoint=nearestHerd(s);
  assert.equal(restore(s).waypoint.id,s.waypoint.id);
  const buck=s.waypoint;
  s.yaw=Math.atan2(buck.x-s.x,s.z-buck.z);
  advanceExplore(s,{forward:1,walk:true},3.3);
  assert.equal(buck.mode,'alert');assert.equal(prompt(s),'Observe deer');
  s.stamina=.2;action(s,'interact');
  assert.equal(s.stamina,1);assert.equal(s.sightings.size,1);assert.equal(s.waypoint,null);
  assert.equal(prompt(s),'');
  assert.deepEqual(restore(s).sightings,s.sightings);
  const origin={...buck};
  fireExplore(s);advanceExplore(s,{},.8);
  assert.equal(buck.mode,'flee');assert.equal(s.deer[1].mode,'flee');
  assert.ok(distance(origin,buck)>1);
  const fast=startExplore();fast.yaw=s.yaw;
  advanceExplore(fast,{forward:1,sprint:true},.4);
  assert.equal(fast.deer[0].mode,'flee');
});

test('the Lake Wausau pin and former ice hazards stay safe and the two small patches respect the relay',()=>{
  const s=startExplore();
  for(const p of [lake,{x:77,z:-225},{x:226,z:-699}])assert.ok(!onThinIce({...p,relay:s.relay}));
  assert.equal(thinZones.length,2);
  assert.equal(thinRadius,8);
  for(const p of thinZones){
    assert.ok(onThinIce({...p,relay:s.relay}));
    assert.ok(!onThinIce({...p,x:p.x+thinRadius,relay:s.relay}));
    assert.equal(onThinIce({...p,relay:{lake:true}}),p.z< -500);
  }
});

test('ice stress responds to load, a jump lands, and tree impacts dislodge snow',()=>{
  const ice=startExplore();
  ice.x=weakIce[0].x;ice.z=weakIce[0].z+thinRadius-1;
  advanceExplore(ice,{forward:1,sprint:true},1.4);
  assert.ok(ice.fracture);assert.ok(ice.stamina<.7);
  const normal=startExplore();
  normal.x=weakIce[0].x;normal.z=weakIce[0].z+thinRadius-1;
  advanceExplore(normal,{forward:1},2);
  assert.equal(normal.stress,0);
  action(normal,'jump');advanceExplore(normal,{},.72);
  assert.equal(normal.lift,0);assert.ok(normal.impact>.4);
  const forest=startExplore();forest.z=0;streamValley(forest);
  forest.solids=[{tree:true,x:0,z:-4,r:.4,h:9,y:0}];
  advanceExplore(forest,{sprint:true,forward:1},1);
  assert.equal(forest.shake.z,-4);assert.ok(forest.z> -3.1);
});

test('uphill travel costs more stamina and the summit reward lowers drain',()=>{
  const up=startExplore(),down=startExplore(),lit=startExplore();
  lit.relay.lit=true;
  for(const s of [up,down,lit]){
    s.x=mountain.x;s.z=mountain.z+84;
    s.yaw=s===down?Math.PI:0;
    for(let i=0;i<35;i++)travel(s,{forward:1,sprint:true},1/90);
  }
  assert.ok(up.stamina<down.stamina);
  assert.ok(Math.abs(up.vz)<Math.abs(down.vz));
  assert.ok(lit.stamina>up.stamina);
});
