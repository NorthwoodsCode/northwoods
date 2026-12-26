import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,action,advanceExplore,prompt,progress,resumeExplore,streamValley,distance} from '../site/lib/roam.js';
import {mountSled,nearbyMotorist,nearbySled,takePrompt} from '../site/lib/free-ride.js';
import {trafficClear,trafficPose} from '../site/lib/traffic.js';
import {townStep} from '../site/lib/town-life.js';
import {release} from '../site/lib/roadside.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function move(s,x,z){
  s.x=x;s.z=z;s.cx=null;streamValley(s);
}
function beside(s,v){
  for(const side of [2.2,-2.2,3,-3]){
    move(s,v.x+side*Math.cos(v.heading),v.z+side*Math.sin(v.heading));
    if(nearbyMotorist(s)===v)return;
  }
  assert.fail('Unreachable '+v.owner);
}
test('all fourteen traffic vehicles, five commuters and six emergency units transfer control across a reload',()=>{
  const roster=startExplore().motorists;
  assert.equal(new Set(roster.map(p=>p.owner)).size,25);
  for(const [i,original] of roster.entries()){
    const s=startExplore(),v=s.motorists[i];
    const unit=s.life.units.find(u=>u.vehicle===v);
    if(unit){
      unit.call.active=true;unit.call.left=75;
      townStep(s,.15,release);
      assert.equal(unit.phase,'en route');
    }
    beside(s,v);
    action(s,prompt(s)===takePrompt(v)?'interact':'take');
    assert.equal(s.sled?.source,v,v.owner);
    assert.ok(v.hidden&&v.borrowed);
    assert.ok(trafficClear(s,s.x,s.z,1),v.owner);
    assert.equal(s.sled.type,v.role==='plow'?'plow':v.type);
    assert.equal(s.sled.role,v.role==='rider'?undefined:v.role);
    const t=reload(s),p=t.sled,source=t.motorists[i];
    assert.equal(p?.home,original.owner);
    assert.equal(p.source,source);
    assert.ok(source.hidden&&source.borrowed);
    assert.equal(t.sleds.filter(o=>o.source===source).length,1);
    const pos={x:p.x,z:p.z},travel=source.travel;
    advanceExplore(t,{forward:1},1.4);
    assert.ok(distance(t,pos)>1,v.owner);
    assert.equal(source.travel,travel);
    assert.equal(t.outfit.xp,0);
    action(t,'interact');
    assert.ok(!t.sled,v.owner);
    assert.equal(nearbySled(t),p);
  }
});
test('a parked loan stays available nearby and while pinned, then the original driver resumes once',()=>{
  const s=startExplore(),v=s.traffic[0];
  beside(s,v);action(s,'take');
  advanceExplore(s,{forward:1},1.1);action(s,'interact');
  const p=s.sleds.find(o=>o.source===v);
  assert.equal(nearbySled(s),p);s.waypoint=p;
  const t=reload(s),driver=t.traffic[0],travel=driver.travel;
  assert.equal(t.waypoint?.source,driver);
  move(t,350,200);advanceExplore(t,{},.2);
  assert.ok(driver.borrowed);assert.equal(driver.travel,travel);
  t.waypoint=null;advanceExplore(t,{},1);
  assert.ok(!driver.hidden&&!driver.borrowed&&driver.travel!==travel);
  assert.equal(t.sleds.length,startExplore().sleds.length);
  assert.equal(reload(t).sleds.length,t.sleds.length);
});
test('a stopped driver can switch to a moving plow and keep a working blade',()=>{
  const s=startExplore(),v=s.traffic.find(p=>p.role==='plow'),p=s.sleds.find(o=>o.type==='pickup');
  Object.assign(p,{x:v.x+5.9,z:v.z,heading:v.heading});
  mountSled(s,p);p.mount=1;move(s,p.x,p.z);
  p.pace=5;action(s,'swap');assert.equal(s.sled,p);
  p.pace=0;action(s,'swap');assert.equal(s.sled.source,v);
  action(s,'blade');assert.equal(s.sled.blade,true);
  assert.equal(reload(s).sled.blade,true);
});
test('takeover cannot reach through walls or interrupt escort, combat, flight or hidden units',()=>{
  const s=startExplore(),v=s.traffic[0];
  beside(s,v);
  s.structures.push({x:(s.x+v.x)/2,z:(s.z+v.z)/2,r:.4,h:3});
  move(s,s.x,s.z);action(s,'take');assert.ok(!s.sled);
  s.structures.pop();beside(s,v);
  for(const [key,value] of [['stage',2],['boss',{}],['lift',1],['vertical',2],['room',{}]]){
    const old=s[key];s[key]=value;action(s,'take');assert.ok(!s.sled);s[key]=old;
  }
  const hidden=s.life.units[0].vehicle;
  move(s,hidden.x,hidden.z);assert.notEqual(nearbyMotorist(s),hidden);
});
test('crew on scene can finish while Timber drives the response truck',()=>{
  const s=startExplore(),u=s.life.units[0],v=u.vehicle,c=u.call;
  const driver=s.traffic.find(p=>p.call===c);
  driver.travel=driver.stop;trafficPose(driver,driver.stop);c.active=true;c.left=75;
  for(let i=0;i<170;i++)townStep(s,.1,release);
  assert.equal(u.phase,'on scene');
  beside(s,v);action(s,'take');assert.equal(s.sled?.source,v);
  assert.ok(c.active);
  const t=reload(s),team=t.life.units[0];
  assert.ok(team.vehicle.hidden&&team.vehicle.borrowed&&team.call.active);
  assert.equal(team.phase,'on scene');
  for(let i=0;i<470;i++)townStep(t,.1,release);
  assert.ok(!team.call.active&&team.crew.every(p=>p.hidden));
  assert.equal(t.sled.source,team.vehicle);
  assert.equal(t.outfit.xp,0);
});
test('invalid and duplicate loans cannot clone an NPC or supply arbitrary equipment',()=>{
  const s=startExplore(),v=s.traffic[0],data=progress(s);
  const r={home:v.owner,type:'boat',role:'police',x:41,z:-136,heading:1};
  data.sleds=[r,r,{...r,home:'Unknown'},{...r,home:s.traffic[1].owner,x:9999}];
  const next=resumeExplore(data);
  assert.equal(next.sleds.length,s.sleds.length+1);
  assert.equal(next.sleds.at(-1).type,'sled');
  assert.ok(!next.sleds.at(-1).role);
});
