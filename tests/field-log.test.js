import {test} from 'node:test';
import assert from 'node:assert/strict';
import {winterWolf} from '../site/lib/pelt.js';
import {createWolf} from '../site/lib/wolf.js';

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
