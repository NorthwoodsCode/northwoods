import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../site/vendor/three.module.min.js';
import {visibleDisplays} from '../site/lib/store-windows.js';
import {drivingMist} from '../site/lib/auto-finish.js';
import {cast} from '../site/lib/people.js';
import {drawWildlife} from '../site/lib/fauna.js';
import {street} from '../site/lib/district.js';
import {junction} from '../site/lib/junction.js';
import {startExplore} from '../site/lib/roam.js';
import {vehicles} from '../site/lib/fleet.js';

test('shop displays follow the power supply and the destructible glass',()=>{
  const s=startExplore();
  function windows(){
    const panes=[];
    visibleDisplays(s,street,(...args)=>panes.push(args));
    return panes;
  }
  Object.assign(s,{x:151,z:-341});s.relay.city=false;
  const downtown=windows();
  assert.equal(downtown.length,street.length*2);
  assert.equal(new Set(downtown.map(p=>p[6])).size,street.length);
  assert.equal(downtown.filter(p=>!p[7]).length,2);
  s.relay.city=true;
  assert.ok(windows().every(p=>p[7]));
  s.x=junction.x;s.z=junction.z;s.junction.outage=0;
  const panes=windows();
  assert.ok(panes.length>8&&panes.every(p=>p[7]));
  const target=s.scenery.find(p=>p.smash==='glass'&&p.x===s.x+3);
  target.broken=true;s.junction.outage=30;
  const dark=windows();
  assert.equal(dark.length,panes.length-1);
  assert.ok(dark.every(p=>!p[7]&&p[0]!==target.x+.13));
});

test('cold exhaust, snow and water spray use one bounded batch and honor motion settings',()=>{
  const group=new Group(),draw=drivingMist(group,false),[batch]=group.children;
  const p={x:151,z:-341,type:'viper',heading:0,pace:0,speed:0,slip:0};
  const s={sled:p,sky:{},season:0,time:3.5};
  draw(s,false);
  const exhaust=batch.count;
  assert.ok(exhaust>0);
  const frame=batch.instanceMatrix.array.slice();
  draw(s,false);
  assert.deepEqual(batch.instanceMatrix.array,frame);
  for(const type of ['hummer','cycle','ufo']){
    p.type=type;draw(s,false);assert.equal(batch.visible,false);
  }
  p.type='viper';s.season=2;draw(s,false);assert.equal(batch.visible,false);
  p.pace=p.speed=18;draw(s,false);assert.equal(batch.visible,false);
  p.type='jetski';draw(s,false);assert.ok(batch.visible);
  s.season=0;
  for(const type of Object.keys(vehicles)){
    p.type=type;draw(s,false);
    assert.ok(batch.count<=batch.instanceMatrix.count);
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite),type);
  }
  p.type='viper';draw(s,false);assert.ok(batch.count>exhaust);
  draw(s,true);assert.equal(batch.visible,false);
  p.flight={y:2};draw(s,false);assert.equal(batch.visible,false);
});

test('close-up clothes and expressions stay on the Explore rig',()=>{
  const crowd=cast(),p={key:'Amanda',coat:0x197556,role:'neighbor',detail:true,t:1.2,wave:1};
  crowd.begin();
  const base=crowd.actor(p),near=crowd.actor({...p,explore:true});
  assert.equal(near.a.skin,base.a.skin);
  assert.equal(near.mesh.skeleton.bones.length,base.mesh.skeleton.bones.length);
  assert.ok(near.mesh.geometry.attributes.position.count>base.mesh.geometry.attributes.position.count);
  assert.notEqual(near.head.rotation.x,base.head.rotation.x);
  for(const attr of Object.values(near.mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
  crowd.begin();
  assert.equal(crowd.actor(p),base);
  crowd.dispose();
});

test('stationary wildlife breathes and listens, with a stable pose for reduced motion',()=>{
  const s=startExplore(),group=new Group(),draw=drawWildlife(group,()=>0,true);
  Object.assign(s,{x:151,z:-341,deer:[],animals:[],
    crossing:[{x:149,z:-345,id:1,mode:'alert',heading:0,buck:true,phase:0,lift:0,pace:0}]});
  const pose=(t,reduce)=>{
    s.time=t;draw(s,reduce);
    return group.children.flatMap(o=>{
      assert.ok(o.count<=o.instanceMatrix.count);
      return [...o.instanceMatrix.array.subarray(0,o.count*16)];
    });
  };
  const still=pose(1,true);
  assert.ok(still.length>0&&still.every(Number.isFinite));
  assert.deepEqual(pose(2,true),still);
  assert.notDeepEqual(pose(1,false),pose(2,false));
});
