import test from 'node:test';
import assert from 'node:assert/strict';
import {pumps,gates,clues,pawTrail} from '../site/lib/lakeland.js';
import {shoreDistance,ground} from '../site/lib/region.js';
import {finished} from '../site/lib/expeditions.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';
import {roamCamera} from '../site/lib/valley.js';
import {framedAnimal} from '../site/lib/woodland.js';
import {startExplore,advanceExplore,streamValley,action,fireExplore,aimAt,prompt,progress,resumeExplore,
  destination,objective,travelToTown,den,distance} from '../site/lib/roam.js';
import {finale} from '../site/lib/frontier.js';
import {scentTrail} from '../site/lib/navigation.js';
import {winterTime} from '../site/lib/winter.js';
import {startPatrol,command,selectField,eat,upgrade,roomDoors} from '../site/lib/patrol.js';
import {badges,logPhoto} from '../site/lib/journal.js';

const load=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function stand(s,p,back=0){
  Object.assign(s,{x:p.x,z:p.z+back,vx:0,vz:0,yaw:0});streamValley(s);
}
function use(s,label){
  assert.equal(prompt(s),label);action(s,'interact');
}
function shoot(s,target,weapon){
  s.weapon=weapon;s.yaw=Math.atan2(target.x-s.x,s.z-target.z);
  assert.equal(aimAt(s).lock,target);
  fireExplore(s);advanceExplore(s,{},1.45);
}
function hike(s,stop=2.6){
  const p=destination(s);
  for(let j=0;j<1800&&distance(s,p)>stop;j++){
    const next=scentTrail(s,p).find(v=>distance(s,v)>2.4)??p;
    s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
    advanceExplore(s,{forward:1,sprint:distance(s,p)>9},.1);
  }
  advanceExplore(s,{},.6);
  assert.ok(distance(s,p)<stop+.85,'Stuck at '+s.x+' / '+s.z+' heading to '+objective(s));
}
function northernTowns(s){
  for(const [i,p] of clues.entries()){
    assert.equal(destination(s),p);
    hike(s);
    if(i===0)use(s,'Read claw marks');
    if(i===1)use(s,'Examine gear');
    if(i===2)action(s,'howl');
    s=load(s);
    assert.equal(s.trips.hodag,i+1);
  }

  for(const [i,p] of gates.entries()){
    assert.equal(destination(s),p);
    assert.ok(shoreDistance(p.x,p.z)<0);
    hike(s,.9);s=load(s);
    assert.equal(s.trips.iceRun,i+1);
  }

  for(const p of pawTrail){
    assert.equal(destination(s),p);hike(s,2.2);use(s,'Read tracks');
  }
  s=load(s);
  const bear=destination(s);
  assert.ok(bear.reserve);
  hike(s,10);
  // A prior bear portrait from the valley must not block this challenge.
  logPhoto(s,s.animals.find(p=>p.species==='Bear'&&!p.reserve));
  assert.ok(!finished(s,'tracker'));
  s.lens=true;
  s.yaw=Math.atan2(bear.x-s.x,s.z-bear.z);
  s.pitch=Math.atan2(ground(s.x,s.z)+.47-ground(bear.x,bear.z),distance(s,bear));
  const cam=new PerspectiveCamera();cam.aspect=16/9;roamCamera(cam,s,true);
  const subject=framedAnimal(s,cam.position,(x,y,z)=>new Vector3(x,y,z).project(cam));
  assert.equal(subject,bear);
  logPhoto(s,subject);s=load(s);
  assert.ok(finished(s,'tracker'));

  for(const i of [0,2]){
    hike(s,2.4);use(s,'Pull switch '+(i+1));
    s=load(s);
  }
  return s;
}

function headwaters(s){
  for(const p of pumps){
    const target=destination(s);
    assert.equal(target.x,p.x);
    hike(s,3.6);
    shoot(s,target,target.weapon);
    s=load(s);
  }
  hike(s);use(s,'Start beacon');s=load(s);
  return s;
}

for(const returning of [false,true])test('Walk the North Line and defeat both guardians · '+(returning?'existing expeditions':'fresh save'),()=>{
  let s=startExplore();selectField(s,'line');
  hike(s);use(s,'Read gauge');s=load(s);
  hike(s,1.3);use(s,'Enter mill');assert.ok(s.room.mill);
  assert.equal(travelToTown(s,den),false);fireExplore(s);assert.equal(s.shots.length,0);
  advanceExplore(s,{forward:1},4.6);use(s,'Start governor');
  assert.equal(load(s).pack.chapter,2);assert.equal(load(s).room.z,s.room.z);
  advanceExplore(s,{forward:-1},4.6);use(s,'Go outside');
  for(const label of ['Open boom','Check raft','Take ledger']){
    hike(s);use(s,label);s=load(s);
  }
  assert.match(objective(s),/claw/);
  if(returning){
    Object.assign(s.trips,{hodag:3,iceRun:4,tracker:4,rail:7,lights:1});
    for(const t of s.field)if(t.job==='lights')t.broken=true;
    s=load(s);
  }else s=northernTowns(s);
  assert.equal(s.pack.chapter,9);
  // Clear the rail switch before aiming from either approach.
  hike(s,4);assert.equal(s.boss.type,'warden');
  shoot(s,s.boss,1);shoot(s,s.boss,0);assert.ok(s.pack.warden);
  hike(s);use(s,'Send freight');
  if(!returning)s=headwaters(s);
  hike(s);use(s,'Tune receiver');
  assert.equal(s.pack.chapter,finale);
  s=load(s);
  hike(s,9);
  const boss=s.boss;
  assert.equal(boss.hp,3);
  shoot(s,boss,1);assert.equal(boss.hp,3);
  for(const weapon of [2,1,0])shoot(s,boss,weapon);
  assert.equal(boss.hp,0);action(s,'howl');
  assert.ok(s.celebrate);
  assert.ok(badges(load(s)).includes('Guardian'));
  assert.ok(!load(s).celebrate);
  assert.equal(s.book.track,null);
});
test('Escorting the wolf suspends field guidance across saves until the reunion',()=>{
  for(const track of ['line','patrol']){
    let s=startExplore();
    advanceExplore(s,{forward:1},6);fireExplore(s);
    advanceExplore(s,{forward:1},2.3);
    if(track==='patrol')assert.ok(startPatrol(s,'cache'));
    else{s.pack.chapter=1;selectField(s,track);}
    const target=destination(s),left=s.mission?.left;
    use(s,'Befriend wolf');assert.equal(destination(s),den);
    s=load(s);assert.equal(destination(s),den);assert.match(objective(s),/den/);
    advanceExplore(s,{forward:-1},9.8);advanceExplore(s,{},1);
    assert.equal(s.mission?.left,left);
    use(s,'Reunite pack');
    assert.equal(s.book.track,track);assert.equal(distance(destination(s),target),0);
  }
});

test('Field patrols handle shots, cooldown, rewards, tracking and old saves',()=>{
  let s=startExplore();
  for(const type of ['lynx','sentry','elk','hare']){
    assert.ok(startPatrol(s,type));
    stand(s,{x:0,z:22});
    Object.assign(s.mission,{x:0,z:13});
    s=load(s);
    const target=destination(s);
    assert.equal(target.type,type);
    shoot(s,target,(target.weapon+1)%3);assert.equal(s.mission,target);
    for(let i=0;i<3&&s.mission;i++)shoot(s,target,target.weapon);
    assert.ok(!s.mission);assert.equal(s.book.track,null);
  }
  assert.equal(s.pack.runs,4);assert.equal(s.pack.gears,7);
  assert.ok(upgrade(s,1));assert.ok(!upgrade(s,1));
  const other=progress(s);delete other.field;
  assert.equal(resumeExplore(other).pack.kit,0);
  assert.equal(load(s).pack.kit,2);
  assert.ok(startPatrol(s,'cache'));stand(s,s.mission);use(s,'Open cargo');
  assert.ok(startPatrol(s,'stag'));stand(s,s.mission,6);use(s,'Observe stag');
  assert.equal(s.pack.runs,6);
  assert.equal(resumeExplore({...other,field:{track:'patrol',mission:{type:'lynx',x:NaN},kit:77,chapter:331}}).book.track,null);
});
test('Opt-in hunger, stalking, shelter, equipment and storm emergencies',()=>{
  let s=startExplore();const data=load(s);
  assert.equal(startPatrol(s,'hunt'),false);
  s.pack.survival=true;s.pack.food=.07;advanceExplore(s,{},.5);assert.ok(s.tired);
  assert.ok(eat(s));assert.equal(s.pack.rations,1);
  assert.ok(startPatrol(s,'hunt'));
  stand(s,s.mission,2);use(s,'Catch hare');assert.equal(s.pack.rations,3);
  s.pack.warmth=.3;
  stand(s,roomDoors[0]);use(s,'Enter cabin');advanceExplore(s,{forward:1},1.5);
  use(s,'Rest at stove');assert.equal(s.pack.warmth,1);
  advanceExplore(s,{forward:-1},2);use(s,'Go outside');
  winterTime(s,570);stand(s,{x:0,z:-8});
  assert.ok(startPatrol(s));assert.equal(s.mission.type,'shelter');
  advanceExplore(s,{},1);assert.ok(s.pack.warmth<1);
  stand(s,den);advanceExplore(s,{},.1);assert.ok(!s.mission);
  assert.equal(data.pack.food,1);
});
test('The white wolf holds, scouts, tracks, guards and returns',()=>{
  const s=startExplore();
  assert.equal(command(s,'Scout'),false);
  s.stage=3;s.trail.push({x:0,z:22,lift:0});
  Object.assign(s.companion,{x:2,z:22});
  assert.ok(command(s,'Stay'));advanceExplore(s,{forward:1},.65);
  assert.equal(s.companion.z,22);
  assert.ok(command(s,'Scout'));advanceExplore(s,{},1.45);
  assert.ok(s.companion.z<19);
  assert.ok(command(s,'Track'));assert.ok(startPatrol(s,'lynx'));
  Object.assign(s.mission,{x:0,z:12});
  advanceExplore(s,{},.2);
  assert.ok(command(s,'Assist'));advanceExplore(s,{},9);
  assert.equal(s.pack.runs,1);
  assert.ok(command(s,'Follow'));advanceExplore(s,{},2);assert.ok(distance(s,s.companion)<4);
  assert.equal(load(s).pack.command,'Follow');
});

test('Spatial queries match the full collision list on city, ice, dock and woodland edges',async()=>{
  const {clearStep}=await import('../site/lib/navigation.js');
  const {dockY}=await import('../site/lib/frontier.js');
  const s=startExplore();
  for(const [x,z] of [[0,14],[146,-335],[218,-828],[-165,-770],[54,-475]]){
    stand(s,{x,z});
    for(let i=-28;i<=28;i+=2)for(let j=-28;j<=28;j+=2){
      const all={solids:s.solids};
      assert.equal(clearStep(s,x+i,z+j,1.6),clearStep(all,x+i,z+j,1.6));
    }
  }
  for(let i=0;i<39;i++)assert.equal(ground(41.298+i*.596,-469.116-i*.232),dockY);
});
