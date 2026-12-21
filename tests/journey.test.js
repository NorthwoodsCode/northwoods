import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {towns,places,first,local,journey,stepJourney,walkTo,tripBook,journal,onPath,journeySlot} from '../site/lib/journey.js';

test('all nine towns and sixteen discoveries have distinct routes, illustrations and references',()=>{
  assert.equal(towns.length,9);assert.equal(local.length,8);
  assert.equal(new Set(places.map(p=>p.id)).size,16);
  for(const t of towns)assert.equal(first(t).town,t);
  for(const p of places){
    assert.ok(statSync('site/assets/journey-'+p.id+'.webp').size>5000);
    assert.match(p.source,/^https:/);
    assert.equal(journey(p.id).place,p);
    if(p.town===towns[0])assert.ok(onPath(p.x,p.z));
  }
  assert.equal(journey('missing').place,local[0]);
});
test('all guided walks stay connected on verges and the hill path, in both directions',()=>{
  for(const start of local)for(const end of local){
    const s=journey(start.id);walkTo(s,end);
    for(let n=0;n<800&&s.target;n++){
      const {x,z}=s;
      stepJourney(s,.073,0,0,false);
      assert.ok(onPath(s.x,s.z));
      assert.ok(Math.hypot(s.x-x,s.z-z)<.59);
      assert.ok(Number.isFinite(s.heading+s.phase+s.yaw+s.floor(s.x,s.z)));
    }
    assert.equal(s.place,end);assert.equal(s.target,null);
    assert.equal(s.x,end.x);assert.equal(s.z,end.z);
  }
});
test('manual turns interrupt the guide and reduced motion jumps directly to the selected view',()=>{
  const s=journey('mart');walkTo(s,local[5]);stepJourney(s,.12,0,1,false);
  assert.equal(s.target,null);
  for(let i=0;i<50;i++)stepJourney(s,.1,1,0,false);
  assert.ok(onPath(s.x,s.z));
  walkTo(s,local[5],true);assert.equal(s.z,local[5].z);assert.ok(s.floor(s.x,s.z)>3);
  walkTo(s,first(towns[3]));assert.equal(s.floor(s.x,s.z),0);
});
test('an ephemeral visitor never reads or modifies persistent trips or campaign data',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage;});
  let reads=0,writes=0,saved;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(key){assert.equal(key,journeySlot);reads++;return saved??null;},
    setItem(key,data){assert.equal(key,journeySlot);writes++;saved=data;}
  }});
  const book=journal();book.record('trip','conover');book.record('finds','hill');
  const guest=journal(true);guest.record('trip','phelps');guest.record('finds','phelps');
  assert.equal(reads,1);assert.equal(writes,2);
  assert.deepEqual(journal(true).book,{finds:[],trip:[]});
  assert.deepEqual(journal().book,{finds:['hill'],trip:['conover']});
  assert.deepEqual(tripBook({trip:['odd','phelps','phelps'],finds:8}),{finds:[],trip:['phelps']});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('storage blocked');}});
  const blocked=journal();blocked.record('finds','grade');
  assert.equal(blocked.temporary,true);assert.deepEqual(blocked.book.finds,['grade']);
});
