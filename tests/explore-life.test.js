import assert from 'node:assert/strict';
import test from 'node:test';
import {Group} from '../site/vendor/three.module.min.js';
import {dailyStop,sidewalkLife} from '../site/lib/daily-life.js';
import {forestFloor,understory} from '../site/lib/forest-floor.js';
import {createTile,landingPosts} from '../site/lib/region.js';
import {startExplore,revealCrystals,advanceExplore,progress} from '../site/lib/roam.js';
import {pawContacts,looseSnow} from '../site/lib/powder.js';

test('local breaks respect job, weather, hour and interruptions',()=>{
  const s={x:1,z:1,minutes:420,season:0};
  const worker={name:'Jess',job:'Mechanic',index:2};
  assert.equal(dailyStop(s,worker),'shovel');
  s.season=2;
  assert.equal(dailyStop(s,worker),'coffee');
  s.minutes=800;
  const baker={name:'Jo',job:'Baker',index:3};
  assert.equal(dailyStop(s,baker),'bag');
  assert.equal(baker.carry,'bag');
  const a={name:'Jess',x:4,z:5,wait:3,breakTime:4},b={...a,name:'Jo',x:6};
  s.residents=[a,b];
  b.reaction={flee:true};sidewalkLife(s);assert.ok(!a.visitor);
  b.reaction=null;sidewalkLife(s);
  assert.equal(a.visitor,b.name);assert.equal(b.visitor,a.name);
  assert.equal(b.facing-a.facing,Math.PI);
});

test('seasonal ground cover is stable and separate from solid objects',()=>{
  const tile=createTile(-1,-1),before=structuredClone(tile.props);
  const plants=forestFloor(tile,false);
  assert.deepEqual(plants,forestFloor(createTile(-1,-1),false));
  assert.deepEqual(tile.props,before);
  for(const kind of ['spruce','branch','bracken','stone','rush','root'])assert.ok(plants.some(p=>p.kind===kind));
  const woods=createTile(0,1);
  assert.ok(forestFloor(woods,false).some(p=>p.long));
  const mesh=understory({},false)(new Group(),woods);
  const {position,leaf}=mesh.geometry.attributes;
  assert.equal(position.count,leaf.count);
  assert.ok(position.array.every(Number.isFinite));
  assert.ok(mesh.geometry.index.array.every(i=>i<position.count));
});

test('opening is quiet and the optional story and aim reveal the same targets',()=>{
  const s=startExplore();
  assert.ok(!revealCrystals(s));
  for(const post of landingPosts)assert.ok(s.solids.some(p=>p.lantern&&p.x===post.x&&p.z===post.z));
  const targets=progress(s).targets;
  s.aim=true;assert.ok(revealCrystals(s));s.aim=false;
  s.book.track='story';assert.ok(revealCrystals(s));
  assert.deepEqual(progress(s).targets,targets);
});

test('Timber watches a nearby alert deer without changing the camera or save',()=>{
  const s=startExplore(),p=s.deer[0],yaw=s.yaw;
  Object.assign(p,{x:2,z:13,placed:true});
  advanceExplore(s,{},1);
  assert.equal(s.attention.target,p);
  assert.ok(p.watch>.9&&s.attention.yaw>.1);
  assert.equal(s.yaw,yaw);
  assert.ok(!('attention' in progress(s)));
  advanceExplore(s,{reduce:true},.1);assert.equal(s.attention,null);
});

test('only fresh weight-bearing paws throw snow, once per footfall',()=>{
  const contacts=pawContacts(),group=new Group(),spray=looseSnow(group);
  const legs=[{front:false,s:1,planted:true,contact:3},{front:true,s:-1,planted:false,contact:4}];
  const paws=[{x:2,y:28,z:1},{x:3,y:27,z:0}];
  const s={time:3,pace:8,vx:0,vz:-8,heading:0,skid:0};
  const prints=contacts(s,legs,paws);
  assert.deepEqual(prints,[{x:2,z:28,front:false,side:1}]);
  spray(s,false,prints);
  const [flakes]=group.children;
  assert.ok(flakes.count>0);
  assert.ok(flakes.instanceMatrix.array.every(Number.isFinite));
  assert.equal(contacts(s,legs,paws).length,0);
  legs[0].contact++;
  assert.equal(contacts(s,legs,paws).length,1);
  s.sled={};assert.equal(contacts(s,legs,paws).length,0);
  spray(s,true);assert.equal(flakes.count,0);
});
