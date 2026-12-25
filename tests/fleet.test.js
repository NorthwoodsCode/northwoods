import test from 'node:test';
import assert from 'node:assert/strict';
import {action,advanceExplore,distance,progress,prompt,resumeExplore,startExplore,streamValley} from '../site/lib/roam.js';
import {boatBlocked,current,mountSled,nearbySled,nearestVehicle,surface,vehicles} from '../site/lib/free-ride.js';
import {fleetShapes} from '../site/lib/fleet-shapes.js';
import {gpsPath} from '../site/lib/gps.js';
import {bridges} from '../site/lib/waystations.js';

const restore=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
const types=['suv','sedan','semi','utv','boat','viper','hummer'];

test('each new type can be pinned, driven, parked and found again across saves',()=>{
  for(const type of types){
    let s=startExplore();
    assert.equal(s.sleds.filter(p=>p.type===type).length,type==='boat'||type==='semi'?3:2);
    const chosen=nearestVehicle(s,type);
    s.waypoint=chosen;
    s=restore(s);
    const p=nearestVehicle(s,type);
    assert.equal(s.waypoint,p);
    assert.equal(p.home,chosen.home);
    s.x=p.x+1.9*Math.cos(p.heading);s.z=p.z+1.9*Math.sin(p.heading);
    streamValley(s);
    assert.equal(prompt(s),vehicles[type].action);
    action(s,'interact');
    assert.equal(s.sled,p);assert.equal(s.waypoint,null);
    assert.notEqual(nearestVehicle(s,type),p);
    advanceExplore(s,{forward:1},1.22);
    assert.ok(distance(s,chosen)>1,type);
    assert.equal(!!s.snowTracks.length,type!=='boat');
    const mounted=restore(s);
    assert.equal(mounted.sled.home,p.home);
    assert.equal(mounted.sled.speed,0);assert.equal(distance(mounted,p),0);
    action(mounted,'interact');
    const parked=restore(mounted);
    assert.equal(parked.sled,null);
    assert.equal(distance(nearbySled(parked),p),0);
    assert.equal(prompt(parked),vehicles[type].action);
  }
});

function driveFrom(type,x,z){
  const s=startExplore(),p=s.sleds.find(o=>o.type===type);
  // Clear the crossing so we measure water restrictions independently of a parked hull.
  s.sleds=s.sleds.filter(o=>o.home!=='Wisconsin River');
  Object.assign(p,{x,z,heading:Math.PI/2});
  mountSled(s,p);s.cx=null;streamValley(s);
  return s;
}
test('the Viper leads on packed roads, the side-by-side turns tightly and the semi turns wide',()=>{
  function run(type){
    const s=driveFrom(type,170,-395);
    advanceExplore(s,{forward:1},3.8);
    const speed=s.pace;
    advanceExplore(s,{forward:1,right:1},.32);
    return {speed,yaw:s.heading-Math.PI/2};
  }
  const sedan=run('sedan'),suv=run('suv'),semi=run('semi'),utv=run('utv');
  assert.ok(run('viper').speed>sedan.speed);
  assert.ok(sedan.speed>suv.speed&&suv.speed>semi.speed&&semi.speed>0);
  assert.ok(utv.yaw>suv.yaw&&suv.yaw>semi.yaw&&semi.yaw>0);
});

test('the Hummer pulls away from the Viper in deep powder',()=>{
  const runs=['viper','hummer'].map(type=>{
    const s=driveFrom(type,-64,11);
    assert.ok(surface(s).powder);
    advanceExplore(s,{forward:1},1.25);
    assert.ok(surface(s).powder);
    return s.pace;
  });
  assert.ok(runs[0]>0&&runs[1]>runs[0]);
});

test('the Viper has two separate white stripes across the red hood, roof and rear deck',()=>{
  assert.equal(vehicles.viper.paint,0xe31724);
  assert.equal(vehicles.hummer.paint,0xffcf13);
  for(const type of ['viper','hummer']){
    const shapes=fleetShapes(type);
    assert.ok(shapes.some(o=>o.color===vehicles[type].paint));
    assert.equal(shapes.filter(o=>o.layer==='wheel').length,4);
  }
  const stripes=fleetShapes('viper').filter(o=>o.points&&o.color===0xffffff);
  for(const z of [1.3,-.65,-2]){
    const cut=stripes.filter(o=>o.points.some(p=>p[2]<z)&&o.points.some(p=>p[2]>z));
    assert.equal(cut.length,2);
    for(const side of [-1,1])assert.ok(cut.some(o=>o.points.every(p=>p[0]*side>0)));
  }
});

test('airboats cross open water and stop at shore, while land drivers get a bridge route',()=>{
  const boat=driveFrom('boat',49,-336),car=driveFrom('suv',49,-336),goal={x:69,z:-336};
  assert.equal(surface(boat).name,'Lake ice');
  const path=gpsPath(boat,goal);
  assert.ok(path.some(p=>current(p.x,p.z)));
  assert.ok(path.every(p=>!boatBlocked(p.x,p.z)));
  assert.ok(distance(path.at(-1),goal)<1);
  const detour=gpsPath(car,goal);
  assert.ok(detour.every(p=>!current(p.x,p.z)));
  assert.ok(Math.abs(detour.at(-1).z-bridges[0].z)<2);
  advanceExplore(boat,{forward:1},2.2);
  assert.equal(surface(boat).name,'River water');
  const pilot=restore(boat);
  assert.equal(pilot.sled.type,'boat');
  action(pilot,'interact');
  assert.equal(pilot.sled,null);
  assert.equal(nearbySled(pilot).type,'boat');
  advanceExplore(boat,{forward:1},2);
  advanceExplore(car,{forward:1},4.2);
  assert.ok(car.x<58&&boat.x>goal.x);
  assert.equal(boat.pace,0);
  assert.ok(!boatBlocked(boat.x+1.44,boat.z));
  assert.ok(boatBlocked(boat.x+1.6,boat.z));
  assert.equal(boat.snowTracks.length,0);
  action(boat,'recover');
  assert.ok(!boatBlocked(boat.x,boat.z));
});

test('the pilot can glide over weak ice but cannot restore a boat on land or a bridge',()=>{
  const s=driveFrom('boat',249,-738);
  assert.ok(surface({...s,sled:null}).fragile);
  assert.equal(surface(s).name,'Lake ice');
  advanceExplore(s,{},.4);action(s,'boost');advanceExplore(s,{forward:1},.65);
  assert.ok(s.sled.boost&&s.pace>5);
  for(const {x,z} of [{x:0,z:22},...bridges]){
    assert.ok(boatBlocked(x,z));
    const data=progress(startExplore());
    data.x=x;data.z=z;data.sleds=[{x,z,heading:0,home:'Wausau inlet',riding:true}];
    const restored=resumeExplore(data);
    assert.equal(restored.sled,null);
    assert.equal(restored.sleds.find(p=>p.home==='Wausau inlet').ridden,undefined);
  }
});

test('mixed highway traffic is separate from the parked fleet',()=>{
  const s=startExplore();
  for(const type of ['suv','sedan']){
    const driver=s.traffic.find(p=>p.type===type);
    assert.ok(driver);
    s.x=driver.x;s.z=driver.z;
    assert.notEqual(nearestVehicle(s,type),driver);
  }
});

test('the long tractor can be boarded from just behind its rear bumper',()=>{
  const s=startExplore(),p=nearestVehicle(s,'semi');
  const gap=vehicles.semi.tail+.9;
  s.x=p.x-Math.sin(p.heading)*gap;s.z=p.z+Math.cos(p.heading)*gap;
  streamValley(s);
  assert.equal(nearbySled(s),p);
  action(s,'interact');assert.equal(s.sled,p);
});

test('old saves in an airboat bay keep the player in place and move the entire hull onto clear ice or water',()=>{
  const s=startExplore();
  for(const boat of s.sleds.filter(p=>p.type==='boat')){
    const old=progress(s);
    old.x=boat.x;old.z=boat.z;delete old.sleds;
    const t=resumeExplore(old),moved=t.sleds.find(p=>p.home===boat.home);
    assert.equal(distance(t,boat),0);
    assert.ok(distance(t,moved)>2);
    for(const d of vehicles.boat.offsets)
      assert.ok(!boatBlocked(moved.x+d*Math.sin(moved.heading),moved.z-d*Math.cos(moved.heading)));
    assert.equal(distance(restore(t).sleds.find(p=>p.home===boat.home),moved),0);
  }
});
