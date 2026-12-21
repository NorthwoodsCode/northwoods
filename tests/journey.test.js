import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {towns,places,first,local,journey,stepJourney,walkTo,tripBook,journal,onPath,journeySlot,
  destinationFor,tripEntries,tripText} from '../site/lib/journey.js';
import {sites,roads,highwayX,countyZ,roadDistance,slope,rink} from '../site/lib/conover-layout.js';
import {visits} from '../site/lib/winter-lights.js';
import {startRide,driveRide,parkRide,snowPoint,snowFloor,loopLength,inClearing,canBoost} from '../site/lib/snowmobile.js';

test('one boost reaches 60 mph, expires after three seconds and recharges in six',()=>{
  for(const reduced of [false,true]){
    const s=startRide(journey('hill'),true);
    s.cruise=true;
    const tick=(boost=false)=>driveRide(s,.1,0,.75,false,reduced,boost);
    for(let i=0;i<20;i++)tick();
    assert.equal(s.speed,9);
    assert.ok(canBoost(s));
    const start=s.distance;
    for(let i=0;i<30;i++){
      tick(i===0||i===18);
      if(i===12)s.firstPerson=true;
      if(i>=6)assert.equal(Math.round(s.speed*2.23694),60);
      if(i<29)assert.ok(s.boost>0);
      assert.ok(!canBoost(s)&&inClearing(s.x,s.z));
    }
    assert.ok(s.distance-start>70);
    assert.equal(s.boost,0);assert.equal(s.recharge,6);
    for(let i=0;i<59;i++)tick(i===36);
    assert.equal(s.speed,9);assert.equal(s.cruise,true);
    assert.ok(!canBoost(s));tick();assert.ok(canBoost(s));
    tick(true);assert.ok(s.boost);
    if(reduced)assert.equal(s.time,0);
  }
});

test('braking, reversing and parking cancel a burst and block accidental boosts',()=>{
  const s=startRide(journey('hill'),false);
  driveRide(s,.1,0,0,false,false,true);
  assert.equal(s.boost,0);
  for(let i=0;i<6;i++)driveRide(s,.1,0,0,false,false);
  driveRide(s,.1,0,0,true,false,true);
  assert.equal(s.speed,0);assert.equal(s.recharge,0);
  driveRide(s,.1,-1,0,false,false);
  driveRide(s,.1,0,0,false,false,true);
  assert.equal(s.boost,0);
  for(const stop of ['brake','reverse','park']){
    const ride=startRide(journey('hill'),true);
    driveRide(ride,.1,1,0,false,true,true);
    assert.ok(ride.boost);
    if(stop==='park')parkRide(ride);
    else driveRide(ride,.1,stop==='reverse'?-1:0,0,stop==='brake',true);
    assert.equal(ride.boost,0);assert.ok(ride.recharge>0);
    assert.ok(!canBoost(ride));
  }
});

test('Timber mounts, steers through a complete loop, brakes, backs up and hops off',()=>{
  const walk=journey('hill'),ride=startRide(walk,false);
  for(let n=0;n<6;n++)driveRide(ride,.1,1,0,false,false);
  assert.equal(ride.mount,1);
  assert.equal(ride.speed,0);
  ride.cruise=true;
  for(let n=0;n<1080;n++){
    driveRide(ride,.05,0,n<120?1:-1,false,false);
    if(n===119)assert.ok(ride.side>4);
    assert.ok(Math.abs(ride.side)<=4.2);
    assert.ok(inClearing(ride.x,ride.z));
    assert.ok(Number.isFinite(ride.yaw+ride.heading+snowFloor(ride.x,ride.z)));
  }
  assert.ok(ride.side<0&&ride.distance>loopLength);
  assert.deepEqual(snowPoint(0),snowPoint(loopLength));
  for(let n=0;n<6;n++)driveRide(ride,.1,0,0,true,false);
  assert.equal(ride.speed,0);assert.equal(ride.cruise,false);
  const stop=ride.distance;
  for(let n=0;n<10;n++)driveRide(ride,.1,-1,0,false,false);
  assert.ok(ride.distance<stop&&ride.speed<0);
  parkRide(ride);ride.leaving=true;
  for(let n=0;n<6;n++)driveRide(ride,.1,0,0,false,false);
  assert.equal(ride.mount,0);
  assert.deepEqual(walk,journey('hill'));
  const reduced=startRide(walk,true);
  driveRide(reduced,.1,1,0,false,true);
  assert.ok(reduced.distance>0&&reduced.time===0);
});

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
      assert.ok(roadDistance(s.x,s.z)>4.3,'Walk entered a traffic lane');
      assert.ok(Math.hypot(s.x-x,s.z-z)<.59);
      assert.ok(Number.isFinite(s.heading+s.phase+s.yaw+s.floor(s.x,s.z)));
    }
    assert.equal(s.place,end);assert.equal(s.target,null);
    assert.equal(s.x,end.x);assert.equal(s.z,end.z);
  }
});
test('the two County K junctions, storefronts, hill and public buildings keep their bearings',()=>{
  const {mart,hardware,center,hall,park,hill}=sites;
  const west=roads.west.at(-1),east=roads.east[0];
  assert.ok(mart.object.x<highwayX(mart.z)&&hardware.object.x>highwayX(hardware.z));
  assert.ok(mart.z>hardware.z&&hardware.z>west.z&&west.z>east.z&&west.x<east.x);
  assert.ok(park.x<center.x&&center.x<hall.x);
  assert.ok(hall.object.z<center.object.z);
  assert.ok(hall.object.x-center.object.x>33,'Center and fire hall footprints must stay separate');
  for(const p of [center,hall]){
    assert.ok(p.object.z>p.z&&p.z>countyZ(p.x));
    assert.equal(p.rotation,Math.PI);
  }
  assert.ok(hill.z>rink.z&&hill.z>park.z&&Math.cos(hill.yaw)>.95);
  assert.ok(slope(hill.x,hill.z)>6);
  assert.equal(slope(rink.x,rink.z),0);
  for(const p of local)assert.equal(p.object,sites[p.id].object);
});
test('saved visits keep the original scene and the public guide, including after a reload',()=>{
  const log=journal(true);
  for(const id of ['hill','park','hall','hardware','grade'])log.record('trip',id);
  const book=tripBook(JSON.parse(JSON.stringify(log.book)));
  assert.deepEqual(book.trip,['hill','hardware','grade']);
  const [park,store,trail]=tripEntries(book);
  assert.equal(park.scene.id,'hill');
  assert.equal(park.destination.guide,visits.conover.park);
  assert.equal(store.destination.name,'Jensen-Akins');
  assert.equal(trail.destination.guide,visits.conover.url);
  assert.equal(destinationFor(journey('hall').place),park.destination);
  const exported=tripText(book,'https://example.org/game/');
  assert.match(exported,/game\/#winter-lights\/journey\/hill/);
  assert.doesNotMatch(exported,/Energy Mart|apparatus|fire-rescue-department/);
  assert.equal(exported.split('Conover Town Park').length,2);
  log.record('trip','hill');log.record('trip','park');
  assert.equal(tripEntries(log.book).at(-1).scene.id,'park');
  const old=tripBook({finds:['hall'],trip:['conover','phelps','invalid','phelps']});
  assert.deepEqual(old,{finds:['hall'],trip:['conover','phelps']});
  assert.doesNotMatch(tripText(old,''),/mart|\/hill|\/park\b/i);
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
