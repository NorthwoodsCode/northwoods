import test from 'node:test';
import assert from 'node:assert/strict';
import {lake,mountain,city,blocks,tower,inBounds,southEdge,eastEdge} from '../site/lib/region.js';
import {graphics} from '../site/lib/quality.js';
import {woodsLight} from '../site/lib/moonlight.js';
import {roamPose,roamCamera} from '../site/lib/valley.js';
import {northEdge} from '../site/lib/lakeland.js';
import {lakeHuts} from '../site/lib/waystations.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';
import {createWolf} from '../site/lib/wolf.js';
import {startExplore,action,advanceExplore,fireExplore,aimAt,ground,distance,den,prison,
  prompt,destination,cameraArm,radius,progress,resumeExplore,streamValley} from '../site/lib/roam.js';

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

test('paws stay planted on drifts, ice and mountain slopes during landing and at rest',()=>{
  const s=startExplore(),rig=createWolf(false,true);
  for(const [x,z] of [[0,22],[0,21],[0,0],[0,29],[-205,-223],[-202,-282]])for(const impact of [0,1]){
    s.x=x;s.z=z;s.impact=impact;roamPose(rig,s,0);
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

test('follow camera swings behind Timber without bending a held direction',()=>{
  for(const [right,forward] of [[1,0],[-1,1],[0,-1]]){
    const free=startExplore(),follow=startExplore();
    for(const s of [free,follow]){
      s.x=s.z=0;s.pitch=.61;s.zoom=1.2;streamValley(s);
    }
    const move={right,forward},auto={...move,followCamera:true};
    advanceExplore(follow,auto,.25);
    assert.ok(Math.abs(follow.yaw)>.01&&Math.abs(follow.yaw)<.5);
    for(let i=0;i<15;i++)advanceExplore(follow,auto,.1);
    advanceExplore(free,move,1.75);
    assert.ok(distance(free,follow)<.02);
    assert.equal(free.yaw,0);assert.equal(free.pitch,.61);
    assert.ok(Math.cos(follow.yaw-follow.heading)>.9999);
    assert.ok(Math.abs(follow.pitch-.096)<.005);assert.equal(follow.zoom,1.2);
    const before={...follow};
    advanceExplore(follow,{followCamera:true,forward:1},.35);
    // Switching to forward continues in the new direction of view.
    assert.ok((follow.x-before.x)*Math.sin(before.yaw)-(follow.z-before.z)*Math.cos(before.yaw)>1);
  }
});

test('follow waits for manual look, aim, shooting and idle time, then takes the short way around',()=>{
  const s=startExplore();
  s.x=s.z=0;s.yaw=s.heading=Math.PI-.05;s.pitch=.5;streamValley(s);
  const input={right:1,followCamera:true},initial=s.yaw;
  advanceExplore(s,{followCamera:true},1);
  assert.equal(s.pitch,.5);
  advanceExplore(s,{...input,looking:true},.55);
  advanceExplore(s,input,.8);
  assert.equal(s.yaw,initial);assert.equal(s.pitch,.5);
  advanceExplore(s,input,.35);
  assert.ok(s.yaw>initial&&s.yaw<initial+.8);
  const {yaw,pitch}=s;
  s.aim=true;advanceExplore(s,input,.6);
  s.aim=false;advanceExplore(s,{...input,fire:true},.6);
  advanceExplore(s,{followCamera:true},2);
  assert.equal(s.yaw,yaw);assert.equal(s.pitch,pitch);
  advanceExplore(s,{...input,followCamera:false},.5);
  assert.equal(s.yaw,yaw);assert.equal(s.pitch,pitch);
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
  s.z=0;streamValley(s);s.solids=[{x:0,z:-3,r:.75,h:3,y:0}];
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

test('the den frames all three huts left of the ice hollow on desktop and portrait',()=>{
  for(const aspect of [1280/720,390/844]){
    const s=startExplore(),camera=new PerspectiveCamera(48,aspect,.023,1640);
    roamCamera(camera,s,false);
    const left=new Vector3(prison.x-1.85,1.6,prison.z).project(camera).x;
    for(const p of lakeHuts)for(const side of [-1,1]){
      const v=new Vector3(p.x+side*p.w,1.6,p.z+p.d).project(camera);
      assert.ok(v.x> -1&&v.x<left&&Math.abs(v.y)<1&&v.z<1);
    }
  }
});

test('each shanty stops a projectile, the chase camera and a sprinting wolf',()=>{
  for(const {x,z,d} of lakeHuts){
    const s=startExplore();
    s.x=x;s.z=z+5;streamValley(s);
    fireExplore(s);
    assert.ok(Math.abs(s.shots[0].end.z-z-d)<.01);
    s.yaw=Math.PI;
    assert.ok(cameraArm(s,5.9).length<5-d);
    s.yaw=0;advanceExplore(s,{forward:1,sprint:true},1.5);
    assert.ok(Math.abs(s.z-z-d-.63)<.01);
  }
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
  assert.equal(destination(s),null);
  s.book.track='story';
  assert.equal(destination(resumeExplore(progress(s))),prison);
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
  assert.equal(destination(s),tower);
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

test('the expanded valley streams a bounded, repeatable set of forest tiles',()=>{
  const s=startExplore(),first=s.tiles;
  assert.equal(radius*2,1000);
  assert.equal(radius-northEdge,1500);
  assert.equal(first.size,25);
  const saved=JSON.stringify([...first.values()]);
  s.x=21;streamValley(s);
  assert.equal([...first].filter(([id,tile])=>s.tiles.get(id)===tile).length,20);
  for(const side of [-1,1]){
    s.z=side<0?northEdge+2:southEdge-2;s.x=side<0?-radius+2:eastEdge-2;streamValley(s);
    assert.equal(s.tiles.size,25);
    assert.ok(s.props.every(p=>distance(p,s)<140&&s.solids.includes(p)));
    const back=resumeExplore(progress(s));
    assert.deepEqual(back.props,s.props);
    advanceExplore(s,{right:side,forward:-side},2);
    assert.ok(inBounds(s.x,s.z));
  }
  s.x=0;s.z=22;streamValley(s);
  assert.equal(JSON.stringify([...s.tiles.values()]),saved);
  assert.notEqual(first.get('0,0'),s.tiles.get('0,0'));
});

test('all three Wausau destinations can be reached from the den with the rescue still open',()=>{
  for(const point of [lake,mountain,city]){
    const s=startExplore();
    s.waypoint=point;
    for(let j=0;j<900&&destination(s)===point;j++){
      s.yaw=Math.atan2(point.x-s.x,s.z-point.z);
      advanceExplore(s,{forward:1,sprint:true},.1);
    }
    assert.ok(distance(s,point)<5,point.name);
    assert.ok(s.found.has(point.name));
    assert.equal(destination(s),null);
    const restored=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
    assert.ok(restored.found.has(point.name));
    assert.equal(destination(restored),null);
    assert.deepEqual(restored.props,s.props);
  }
});

test('the square and summit use different elevations, with solid walls and an unobstructed arrival',()=>{
  assert.equal(ground(lake.x,lake.z),0);
  assert.ok(ground(mountain.x,mountain.z)>ground(city.x,city.z)+60);
  const s=startExplore(),b=blocks.find(b=>b.high);
  s.x=b.x;s.z=b.z+b.d+3;streamValley(s);
  const hit=aimAt(s);
  assert.ok(Math.abs(hit.z-b.z-b.d)<.01);
  advanceExplore(s,{forward:1},1);
  assert.ok(s.z>=b.z+b.d+.62);
  s.yaw=Math.PI;
  assert.ok(cameraArm(s,6).length<s.z-b.z-b.d);
});

test('waypoints survive save and load, including legacy saves with no waypoint',()=>{
  const s=startExplore();
  s.waypoint=mountain;
  const data=JSON.parse(JSON.stringify(progress(s)));
  assert.equal(destination(resumeExplore(data)),mountain);
  data.waypoint='Unknown';
  assert.equal(destination(resumeExplore(data)),null);
  delete data.waypoint;
  assert.equal(destination(resumeExplore(data)),null);
});
