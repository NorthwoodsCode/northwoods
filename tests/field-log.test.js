import {test} from 'node:test';
import assert from 'node:assert/strict';
import {winterWolf} from '../site/lib/pelt.js';
import {createWolf} from '../site/lib/wolf.js';
import {advanceRun,startRun,crossings,gateAt,lanes,maneuver} from '../site/lib/mechanics.js';
import {transmissions} from '../site/lib/field-log.js';

test('the field log keeps the four milestones and unlocks a fifth for a midair hit',()=>{
  const base=startRun();
  assert.equal(transmissions(base).length,0);
  advanceRun(base,48);
  assert.equal(transmissions(base).length,4);
  for(const [i,lane] of lanes.entries()){
    const run=startRun();
    run.position=run.lane=lane;
    advanceRun(run,gateAt(i)-.36);
    maneuver(run,'jump');
    advanceRun(run,.37);
    assert.equal(run.airGate,gateAt(i));
    assert.ok(transmissions(run).at(-1).bonus);
    advanceRun(run,48);
    const log=transmissions(run);
    assert.equal(log.length,5);
    for(const entry of log){
      const end=entry.at+entry.life;
      assert.ok(end<=46.6);
      for(const c of crossings)assert.ok(end<=c.time-1.4||entry.at>=c.time);
      for(const other of log)if(entry!==other)assert.ok(end<=other.at||entry.at>=other.at+other.life);
    }
  }
  const miss=startRun();
  miss.lane=miss.position=1;
  advanceRun(miss,2.7);maneuver(miss,'jump');advanceRun(miss,1);
  assert.ok(!transmissions(miss).some(e=>e.bonus));
});

test('a winter coat follows the joints and clips the metal during a surface transition',()=>{
  const rig=createWolf(false,true);
  const metal=rig.head.children.find(o=>o.isMesh);
  const {skin,hairs,show}=winterWolf(rig,{},true);
  assert.equal(rig.finish.clipScan.value,true);
  assert.ok(hairs>5000);
  for(const node of [rig.body,rig.neck,rig.head,...rig.tail,...rig.limbs.map(l=>l.foot)]){
    assert.ok(skin.some(o=>o.parent===node));
  }
  for(const {geometry:g} of skin){
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  }
  assert.ok(!metal.visible&&skin.every(o=>o.visible));
  rig.root.position.set(6,0,-11);
  show(1,1);
  assert.deepEqual(rig.finish.scan.value.toArray(),[0,0,1]);
  const count=()=>skin.reduce((n,m)=>n+m.geometry.drawRange.count,0);
  const portrait=count();
  show(1.2,1,0,true);
  assert.ok(count()>0&&count()<portrait*.5);
  for(const {geometry:g} of skin){
    const {start,count}=g.drawRange;
    assert.equal(count%3,0);
    assert.ok(start+count<=g.index.count);
  }
  show(2,1,.5);
  assert.equal(count(),portrait);
  assert.equal(rig.finish.scan.value.z,6);
  assert.ok(metal.visible&&skin.every(o=>o.visible));
  show(3,0,1);
  assert.ok(metal.visible&&skin.every(o=>!o.visible));
  show(0,0);
  assert.ok(!metal.visible&&skin.every(o=>o.visible));
});
