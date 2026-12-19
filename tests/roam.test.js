import test from 'node:test';
import assert from 'node:assert/strict';
import {graphics} from '../site/lib/quality.js';
import {woodsLight} from '../site/lib/moonlight.js';
import {roamPose} from '../site/lib/valley.js';
import {createWolf} from '../site/lib/wolf.js';
import {startExplore,action,advanceExplore,fireExplore,aimAt,ground,distance,den,prison,
  prompt,destination,cameraArm,radius,progress,resumeExplore} from '../site/lib/roam.js';

test('Auto protects stationary detail and holds a stable 30 FPS tier',()=>{
  for(const software of [false,true]){
    const q=graphics('Auto',software),initial=q.tier;
    q.sample(10,true);q.sample(960,true);
    assert.equal(q.tier,initial);
    q.sample(1000,false);
    for(let i=1;i<=72;i++)q.sample(i*100/3,true);
    assert.equal(q.tier,initial);
    for(let i=1;i<=70;i++)q.sample(2400+i*90,true);
    assert.equal(q.tier,0);
    assert.ok(q.budget(true,true)>=307200);
    assert.ok(q.budget(false,true)>q.budget(true,true));
    assert.ok(q.budget(false,true)>=(software?720000:921600));
  }
  for(const name of ['Low','High','Cinematic']){
    const q=graphics(name,false);
    assert.equal(q.budget(true,true),q.budget(false,true));
    assert.equal(q.budget(true,true),q.budget(true,false));
  }
});

test('exploration and arcade keep separate tree shadow maps',()=>{
  const light=woodsLight(),u=light.uniforms,original=u.canopy.value;
  light.landscape(startExplore().props);
  const valley=u.canopy.value;
  assert.notEqual(valley,original);
  assert.ok(valley.image.data.some(value=>value<80));
  assert.equal(valley.image.width,valley.image.height);
  light.landscape(null);
  assert.equal(u.canopy.value,original);
  light.landscape(startExplore().props);
  assert.equal(u.canopy.value,valley);
  light.dispose();
});

test('standing paws stay planted on the drift by the den and flat ice',()=>{
  const s=startExplore(),rig=createWolf(false,true);
  for(const z of [22,21,0,29]){
    s.z=z;roamPose(rig,s,0);
    for(const leg of rig.limbs){
      const p=leg.foot.getWorldPosition(rig.root.position.clone());
      assert.ok(Math.abs(p.y-ground(p.x,p.z)-.075)<.016);
    }
  }
});

test('no automatic travel or finish, diagonal speed is bounded, and movement follows the camera',()=>{
  const s=startExplore(),initial={...s};
  advanceExplore(s,{},65);
  assert.equal(distance(s,initial),0);assert.equal(s.stage,0);
  s.x=s.z=0;
  advanceExplore(s,{right:1,forward:1},1);
  assert.ok(s.x>2.7&&Math.abs(s.x+s.z)<1e-5);
  assert.ok(Math.hypot(s.vx,s.vz)<=5.5);
  s.yaw=Math.PI/2;
  advanceExplore(s,{forward:1},1);
  assert.ok(s.vx>5&&Math.abs(s.vz)<.2);
  advanceExplore(s,{},2);
  assert.ok(s.pace<.02);
});

test('ice carries more momentum than snow and stamina recovers when resting',()=>{
  const ice=startExplore(),snow=startExplore();
  ice.z=0;
  for(const p of [ice,snow]){
    p.vx=6;p.stamina=.03;
    advanceExplore(p,{},.33);
    assert.ok(p.stamina>.05);
  }
  assert.ok(ice.x>snow.x*2);
  advanceExplore(snow,{sprint:true,forward:1},.65);
  assert.ok(snow.tired);
  advanceExplore(snow,{},3);
  assert.ok(!snow.tired);
});

test('substeps stop Timber, camera and projectiles at solid objects and allow jumping low rocks',()=>{
  const s=startExplore();
  s.z=0;s.solids=[{x:0,z:-3,r:.75,h:3,y:0}];
  advanceExplore(s,{forward:1,sprint:true},1);
  assert.ok(s.z>-1.64);
  assert.ok(aimAt(s).z>=-2.26);
  s.z=0;s.yaw=Math.PI;
  assert.ok(cameraArm(s,7).length<7);
  s.yaw=0;s.vz=-7;s.solids[0].h=.49;
  action(s,'jump');advanceExplore(s,{forward:1},.4);
  assert.ok(s.lift>1);
  action(s,'jump');advanceExplore(s,{forward:1},.55);
  assert.equal(s.lift,0);assert.ok(s.z< -4);
  s.solids=[];advanceExplore(s,{forward:1},18);
  assert.ok(Math.hypot(s.x,s.z)<=radius+.001);
  assert.ok(Number.isFinite(ground(s.x,s.z)));
});

test('weapon locks respect cover, projectile travel and weapon type',()=>{
  const s=startExplore();
  s.z=-9;
  assert.equal(aimAt(s).lock,s.targets[0]);
  s.solids.push({x:0,z:-13,y:0,h:5,r:1});
  assert.equal(aimAt(s).lock,null);
  s.solids.pop();
  action(s,'weapon');fireExplore(s);advanceExplore(s,{},.6);
  assert.equal(s.stage,0);assert.ok(!s.targets[0].broken);
  s.weapon=2;fireExplore(s);advanceExplore(s,{},.12);
  assert.equal(s.stage,0);
  s.yaw=Math.PI;
  advanceExplore(s,{},.42);
  assert.equal(s.stage,1);
  action(s,'interact');assert.equal(s.stage,1);
});

test('rescue is optional, requires proximity and can be completed with a following wolf',()=>{
  const s=startExplore();
  assert.equal(destination(s),prison);
  advanceExplore(s,{forward:1},6);fireExplore(s);
  advanceExplore(s,{forward:1},2.3);
  assert.equal(prompt(s),'Befriend wolf');
  assert.ok(distance(s.companion,prison)>1.9);
  action(s,'interact');assert.equal(destination(s),den);
  advanceExplore(s,{forward:-1},9.8);
  advanceExplore(s,{},1);
  assert.ok(distance(s.companion,den)<5);
  assert.equal(prompt(s),'Reunite pack');
  action(s,'interact');assert.equal(s.stage,3);
  assert.equal(destination(s),null);
  advanceExplore(s,{},1.8);
  assert.ok(Math.abs(s.companion.x-s.x)>1.9);
  assert.ok(distance(s.companion,s)<3);
  const x=s.x;advanceExplore(s,{right:1},.5);
  assert.ok(s.x>x+1);
});

test('a save restores the route and companion but clears movement and unsent inputs',()=>{
  const s=startExplore();
  advanceExplore(s,{forward:1},6);fireExplore(s);
  advanceExplore(s,{forward:1},2.3);action(s,'interact');
  advanceExplore(s,{forward:-1},2.5);action(s,'weapon');fireExplore(s);
  const resumed=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
  assert.equal(resumed.stage,2);assert.equal(resumed.weapon,s.weapon);
  assert.equal(resumed.targets[0].broken,true);
  assert.deepEqual(resumed.found,s.found);assert.deepEqual(resumed.trail,s.trail);
  assert.equal(resumed.shots.length,0);
  advanceExplore(resumed,{},.5);assert.equal(distance(s,resumed),0);
  assert.equal(resumeExplore({x:Infinity,z:null}).stage,0);
});

test('a laser restores the station and tracers remove a crystal',()=>{
  for(const index of [1,2]){
    const s=startExplore(),target=s.targets[index];
    s.x=target.x;s.z=target.z+4;s.weapon=target.weapon;
    assert.equal(aimAt(s).lock,target);
    fireExplore(s);advanceExplore(s,{},.25);
    assert.ok(target.broken);
    advanceExplore(s,{forward:1},1);
    if(index===1)assert.ok(s.z>target.z+1);
    else assert.ok(s.z<target.z);
  }
});
