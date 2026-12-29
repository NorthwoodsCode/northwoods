import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,streamValley,resumeExplore,action,progress,aimAt,cameraArm,
  fireExplore,objective,prompt,destination,travelToTown,distance,den} from '../site/lib/roam.js';
import {mountain} from '../site/lib/region.js';
import {clearStep,scentTrail} from '../site/lib/navigation.js';
import {worksites,powered,gauges} from '../site/lib/steam.js';
import {lineStops,finale,freight} from '../site/lib/frontier.js';
import {command,selectField,startPatrol} from '../site/lib/patrol.js';
import {warning} from '../site/lib/combat.js';
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function stand(s,p,d=0){
  Object.assign(s,{x:p.x,z:p.z+d,yaw:0,vx:0,vz:0});streamValley(s);
}
function use(s,re){
  assert.match(prompt(s),re);action(s,'interact');
}

test('All eight works can be found, calibrated on foot, saved, and used for travel',()=>{
  let s=startExplore();
  for(const p of worksites){
    assert.ok(!travelToTown(s,p));
    s.waypoint=p;s=reload(s);assert.equal(destination(s),p);
    for(let j=0;j<1800&&distance(s,p)>1.3;j++){
      const next=scentTrail(s,p).find(v=>distance(s,v)>2.4)??p;
      s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
      advanceExplore(s,{forward:1,sprint:distance(s,p)>9},.1);
    }
    advanceExplore(s,{},.6);
    assert.ok(distance(s,p)<1.95,p.name+' is reachable on foot');
    assert.ok(clearStep(s,p.x,p.z),p.name);
    assert.ok(clearStep(s,p.x,p.z+2),p.name+' companion arrival');
    use(s,/Enter works/);
    assert.equal(s.room.shop,p);
    advanceExplore(s,{forward:1},1.4);
    advanceExplore(s,{right:-1},.65);
    for(let i=0;i<3;i++){
      for(let j=0;j<p.goal[i];j++)use(s,/Turn .* valve/);
      assert.equal(gauges(s,p)[i],p.goal[i]);
      s=reload(s);
      if(i<2)advanceExplore(s,{right:1},.65);
    }
    assert.ok(powered(s,p));
    const amount=s.pack.gears;use(s,/Warm up/);assert.equal(s.pack.gears,amount);
    assert.ok(!travelToTown(s,p));
    advanceExplore(s,{forward:-1},1.46);use(s,/Go outside/);
    assert.ok(travelToTown(s,den));assert.ok(travelToTown(s,p));assert.equal(distance(s,p),0);
  }
  assert.equal(s.pack.gears,16);
  const bad=progress(s);bad.field.pressure={scope:-1,radio:6.8,rail:77};bad.field.room={door:'Border station',x:NaN,z:0,heading:0};
  const next=resumeExplore(bad);
  assert.ok(!next.room);assert.ok(worksites.every(p=>!powered(next,p)));
});

test('Rib Mountain tells a waiting wolf how to rejoin, then allows the paired howl',()=>{
  const s=startExplore();s.stage=3;s.targets[1].broken=true;s.relay.city=s.relay.lake=true;
  stand(s,mountain);s.trail=[{x:s.x,z:s.z,lift:0}];s.companion.x=s.x+20;s.companion.z=s.z;
  s.book.track='story';
  command(s,'Stay');advanceExplore(s,{},1);assert.match(objective(s),/Follow/);
  command(s,'Follow');advanceExplore(s,{},6);action(s,'howl');assert.ok(s.relay.lit);
});

test('Indexed camera and ballistics rays match the complete list',()=>{
  const s=startExplore();
  for(const p of [den,mountain,freight,...worksites]){
    stand(s,p,2);
    const all={...s,collisionIndex:null};
    for(let i=0;i<80;i++){
      s.yaw=all.yaw=i*.07854;
      assert.deepEqual(cameraArm(s,10.5),cameraArm(all,10.5));
      assert.deepEqual(aimAt(s),aimAt(all));
    }
  }
});

function boss(rail){
  const s=startExplore();s.pack.chapter=rail?9:finale;selectField(s,'line');
  stand(s,rail?freight:lineStops[finale][0],10);
  advanceExplore(s,{},.1);return s;
}
test('Guardian checkpoints restore seals without loading into a pending attack',()=>{
  for(const rail of [false,true]){
    let s=boss(rail);
    for(const weapon of rail?[1,0]:[2,1,0]){
      s.weapon=weapon;fireExplore(s);advanceExplore(s,{},1.2);
      s=reload(s);
      if(!rail||weapon!==0){
        assert.equal(s.boss.hp,weapon);assert.ok(!s.boss.attack);
      }
    }
    if(rail)assert.ok(s.pack.warden);
    else{action(s,'howl');assert.ok(s.pack.guardian);}
  }
});

test('Warden telegraphs a fixed line, sidestep clears it and counter restores heat and stamina',()=>{
  const s=boss(true);s.boss.hp=1;s.boss.weapon=0;
  advanceExplore(s,{},1.8);
  assert.match(warning(s),/Steam jet/);
  const {x}=s;action(s,'dodge');const reserve=s.stamina;action(s,'dodge');assert.equal(s.stamina,reserve);
  advanceExplore(s,{},1.1);assert.ok(s.x>x+2);assert.equal(s.hurt,undefined);
  assert.match(warning(s),/Exposed/);
  s.weapon=0;s.yaw=Math.atan2(s.boss.x-s.x,s.z-s.boss.z);fireExplore(s);advanceExplore(s,{},.05);
  assert.equal(s.heat,0);assert.ok(s.pack.warden);
});

test('Hodag changes attacks by phase and contact drains stamina',()=>{
  for(const [hp,label] of [[3,'Jump'],[2,'Furnace'],[1,'Charge']]){
    const s=boss(false);s.boss.hp=hp;advanceExplore(s,{},2.6);
    assert.match(warning(s),new RegExp(label));
    advanceExplore(s,{},1.32);assert.ok(s.stamina<.8,label);
  }
});
test('Patrol species have distinct windups',()=>{
  for(const [type,label] of [['sentry','Steam jet'],['elk','Charge'],['lynx','Pounce']]){
    const s=startExplore();assert.ok(startPatrol(s,type));
    Object.assign(s.mission,{x:s.x,z:s.z-5,cool:0});
    advanceExplore(s,{},.1);assert.match(warning(s),new RegExp(label));
  }
});

test('A roaming elk cannot divert a shot aimed at the downtown relay',()=>{
  const s=startExplore();
  s.stage=3;s.targets[1].broken=true;s.weapon=1;
  const fuse=s.locks[1];stand(s,fuse,7);
  assert.ok(startPatrol(s,'elk',false));
  Object.assign(s.mission,{x:fuse.x,z:fuse.z+3});
  assert.equal(aimAt(s).lock,fuse);
  selectField(s,'patrol');assert.equal(aimAt(s).lock,s.mission);
});

test('Steam stacks intercept a jet once and stay broken after a checkpoint',()=>{
  const s=boss(true),b=s.boss;
  b.hp=1;b.weapon=0;b.cool=0;
  stand(s,{x:b.x+8,z:b.z+6.4});advanceExplore(s,{},.06);
  assert.equal(b.attack.cover,b.stacks[1]);
  advanceExplore(s,{},1.2);assert.equal(s.hurt,undefined);
  assert.equal(reload(s).boss.stacks[1].broken,true);
  b.cool=0;advanceExplore(s,{},1.21);assert.ok(s.hurt);
});
