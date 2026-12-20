import test from 'node:test';
import assert from 'node:assert/strict';
import {streetCamera} from '../site/lib/conover.js';
import {conoverStops,outing,advanceWalk,arrive,downhill,stops,walkLength,runout,readBook,passport,lightTrail,lanternRows} from '../site/lib/winter-lights.js';
import {winterGrove,torchX} from '../site/lib/winter-landscape.js';
import {roundedBlock} from '../site/lib/winter-rescue.js';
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

test('The opening fits the engine, volunteer and wolf in portrait and landscape',()=>{
  for(const aspect of [360/900,390/844,1,4/3,16/9]){
    const s=outing('conover'),camera=new PerspectiveCamera();
    camera.aspect=aspect;tourCamera(camera,s);
    for(const [x,y,z] of [[-6.36,.56,22.5],[-6.36,-2.5,22.5],[-1.48,-.58,22.7],[.78,-2.7,24.8]]){
      const v=new Vector3(x,y,z).project(camera);
      assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1);
    }
    s.z=17;tourCamera(camera,s);
    assert.equal(camera.position.x,0);
  }
});

test('Both towns leave the walking lane and the volunteer clear of trees and lamps',()=>{
  for(const hill of [true,false]){
    for(const {x,h,z} of winterGrove(hill)){
      if(z>=(hill?-runout:0)&&z<=walkLength)assert.ok(Math.abs(x)-h*.34>1.65);
    }
    for(let i=0;i<lanternRows;i++)for(const side of [-1,1]){
      const z=walkLength*(1-i/(lanternRows-1));
      assert.ok(Math.abs(torchX(hill,side,z))>2.8);
    }
  }
  assert.ok(torchX(true,-1,walkLength)<-6.3);
});

test('Bevels stay inside the unit box and have outward unit normals',()=>{
  const geo=roundedBlock(),{position,normal}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const p=new Vector3().fromBufferAttribute(position,i);
    const n=new Vector3().fromBufferAttribute(normal,i);
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=.5);
    assert.ok(Math.abs(n.length()-1)<.00001&&n.dot(p)>0);
  }
  geo.dispose();
});

test('Conover views follow the highway north and turn east to the hall, with room for each facade',()=>{
  assert.deepEqual(conoverStops.map(s=>s.id),['mart','hardware','hall']);
  for(const stop of conoverStops)for(const aspect of [390/844,4/3,16/9,21/9]){
    const camera=new PerspectiveCamera();
    camera.aspect=aspect;streetCamera(camera,{stop,angle:stop.angle,zoom:1});
    for(const x of [-stop.width/2,stop.width/2])for(const y of [0,stop.height]){
      const p=new Vector3(x,y,0).project(camera);
      assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1);
    }
  }
});
