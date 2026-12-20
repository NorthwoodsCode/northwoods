import test from 'node:test';
import assert from 'node:assert/strict';
import {outing,advanceWalk,arrive,downhill,stops,walkLength,runout,readBook,passport,lightTrail,lanternRows} from '../site/lib/winter-lights.js';
import {tourCamera} from '../site/lib/winter-scenes.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';

test('Conover comes first and a single action lights the whole trail without steering',()=>{
  assert.equal(stops[0],'conover');
  const s=outing(stops[0]);
  assert.equal(s.rows,0);
  lightTrail(s,false);
  const lit=new Set();
  for(let i=0;i<90;i++){
    advanceWalk(s,.1,{right:1,forward:-1},false);
    lit.add(s.rows);
  }
  assert.equal(lit.size,lanternRows);
  assert.equal(s.stage,'look');assert.equal(s.helped,true);assert.equal(s.light,1);
  const still=outing('conover');lightTrail(still,true);
  for(const k of ['rows','helped','stage','z','light'])assert.equal(still[k],s[k]);
  const skip=outing('conover');arrive(skip);assert.equal(skip.helped,false);
  const other=outing('eagle-river');lightTrail(other,true);
  assert.equal(other.stage,'walk');assert.equal(other.helped,false);
  const {book,update}=passport();
  update('help','conover');update('help','conover');
  assert.deepEqual(readBook(book),{stamps:[],trip:[],hillHelper:true});
});
test('Both walks reach the same endpoint manually and by skipping, in either order',()=>{
  for(const id of stops){
    const s=outing(id);
    advanceWalk(s,.15,{forward:-1,right:0});
    assert.equal(s.z,walkLength);
    for(let i=0;i<200;i++)advanceWalk(s,.08,{forward:1,right:1});
    const skipped=outing(id);arrive(skipped);
    for(const key of ['stage','x','z','pace','heading'])assert.equal(s[key],skipped[key]);
    assert.equal(s.stage,'look');assert.equal(Math.abs(s.floor(0,0)),0);
    assert.equal(s.trips,undefined);
    const camera=new PerspectiveCamera();
    for(const aspect of [16/9,390/844]){
      camera.aspect=aspect;tourCamera(camera,s);
      const view=new Vector3(0,1,0).project(camera);
      assert.ok(Math.abs(view.x)<1&&Math.abs(view.y)<1);
      if(!s.hill){
        const top=new Vector3(6.45,11.4,-14).project(camera);
        assert.ok(Math.abs(top.x)<1&&Math.abs(top.y)<1);
      }
    }
  }
});
test('The ride descends continuously to the same place as the still route',()=>{
  const s=outing('conover');arrive(s);downhill(s);
  let prev=0;
  for(let i=0;i<100;i++){
    advanceWalk(s,.05,{});
    assert.ok(s.floor(0,s.z)<=prev);prev=s.floor(0,s.z);
  }
  assert.equal(s.z,-runout);assert.equal(s.stage,'view');
  assert.equal(s.riding,false);
  const still=outing('conover');arrive(still);downhill(still,true);
  assert.equal(still.z,s.z);
});
test('Corrupted, duplicate and unknown stamps cannot create visits or affect trip order',()=>{
  assert.deepEqual(readBook(null),{stamps:[],trip:[],hillHelper:false});
  assert.deepEqual(readBook({stamps:['rail','conover','conover'],trip:stops}),{stamps:['conover'],trip:['conover'],hillHelper:false});
  const {book,update}=passport();
  for(const id of stops){
    update('save',id);assert.ok(!book.trip.includes(id));
    update('discover',id);update('discover',id);
    update('save',id);update('save',id);
  }
  assert.deepEqual(book.stamps,stops);
  update('first','eagle-river');assert.deepEqual(book.trip,[...stops].reverse());
  update('remove','conover');assert.deepEqual(book.trip,['eagle-river']);
  assert.deepEqual(book.stamps,stops);
})
