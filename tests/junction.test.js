import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,advanceExplore,fireExplore,prompt,startExplore,streamValley,progress,resumeExplore,travelToTown,ground} from '../site/lib/roam.js';
import {junction,shops,laboratory,rail,newBays} from '../site/lib/junction.js';
import {junctionPavement} from '../site/lib/junction-art.js';
import {leads,photoRumor,rumors} from '../site/lib/rumors.js';
import {worksites} from '../site/lib/steam.js';
import {fishingSpots} from '../site/lib/ice-fishing.js';
import {incident,ignite,incidentStep} from '../site/lib/incidents.js';
import {mountSled} from '../site/lib/free-ride.js';
import {weakIce} from '../site/lib/travel.js';
import {fleetShapes} from '../site/lib/fleet-shapes.js';
import {clearStep} from '../site/lib/navigation.js';
import {storyScenes} from '../site/lib/story-scenes.js';
import {smash} from '../site/lib/roadside.js';
import {talk} from '../site/lib/chatter.js';
import {startShove} from '../site/lib/vehicle-impacts.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function place(s,x,z){
  Object.assign(s,{x,z,yaw:0,heading:0,cx:null});
  streamValley(s);
}
function drive(type){
  const s=startExplore(),p=s.sleds.find(o=>o.type===type);
  mountSled(s,p);p.mount=1;s.cx=null;streamValley(s);
  return s;
}
test('all Pine Junction doors, counter services, customers and indoor saves work',()=>{
  let s=startExplore();
  assert.ok(travelToTown(s,junction));
  assert.equal(prompt(s),'Enter No Vacancy');
  for(const o of shops){
    place(s,o.x,o.z);
    assert.ok(clearStep(s,s.x,s.z),o.name);
    assert.equal(prompt(s),'Enter '+o.name);
    action(s,'interact');assert.equal(s.room.door,o);
    assert.equal(prompt(s),'Go outside');
    advanceExplore(s,{forward:1},1.6);
    assert.equal(prompt(s),o.service);
    s=reload(s);assert.equal(s.room.door,o);
    assert.equal(prompt(s),o.service);
    action(s,'interact');assert.ok(s.message);
    advanceExplore(s,{right:1},.7);
    assert.equal(prompt(s),'Talk to customer');
    action(s,'interact');assert.match(s.message,/Customer/);
    advanceExplore(s,{forward:-1},1.5);action(s,'interact');assert.equal(s.room,null);
  }
  assert.ok(s.works.cash>=10);
});
test('bank keeps job cash separate from casino chips, refuses overdrafts and survives reload',()=>{
  let s=startExplore();const b=shops.find(o=>o.id==='bank');
  place(s,b.x,b.z);s.works.cash=10;action(s,'interact');
  assert.match(s.message,/Left to withdraw/);
  advanceExplore(s,{forward:1},1.5);
  s.room.x=-.6;
  assert.equal(prompt(s),'Bank $10');
  action(s,'interact');action(s,'interact');
  s=reload(s);assert.equal(s.works.cash,0);assert.equal(s.junction.bank,10);
  advanceExplore(s,{right:-1},.7);
  assert.equal(prompt(s),'Withdraw $10');
  action(s,'interact');action(s,'interact');
  assert.deepEqual([s.junction.bank,s.works.cash,s.club.chips],[0,10,100]);
});
test('active sightings leave room to enter the foundry and fish on Lake Wausau',()=>{
  const s=startExplore();
  s.rumors.order=['saucer','hodag','shack'];
  const forge=worksites.find(o=>o.key==='forge'),hole=fishingSpots[0];
  place(s,forge.x-1,forge.z+1.4);assert.match(prompt(s),/Enter works/);
  place(s,hole.x-3,hole.z);assert.equal(prompt(s),'Ice fish');
  for(const o of leads(s)){
    place(s,o.x,o.z);assert.equal(prompt(s),o.ask);
  }
});
test('all nine shuffled encounters persist, pay once, and unlock both underground entrances',()=>{
  let s=startExplore();
  const order=[...s.rumors.order];
  for(let i=0;i<rumors.length;i++){
    const o=leads(s)[0];assert.equal(o.rumor,order[i]);
    place(s,o.x,o.z);s.waypoint=o;
    assert.ok(clearStep(s,s.x,s.z),o.name);
    assert.equal(prompt(s),o.ask);
    action(s,'interact');assert.equal(s.message,o.setup);
    s=reload(s);assert.equal(s.waypoint,o);assert.equal(prompt(s),o.act);
    advanceExplore(s,{},1);
    if(o.rumor==='foot'){
      assert.equal(photoRumor(s,true),undefined);
      place(s,o.x,o.z+8);s.yaw=Math.PI;assert.equal(photoRumor(s,true),undefined);
      s.yaw=0;assert.match(photoRumor(s,true),/verified/);
      assert.equal(photoRumor(s,true),undefined);
    }else action(s,'interact');
    if(o.rumor==='house'){assert.ok(s.casino);s.casino=null;}
    assert.equal(s.works.cash,(i+1)*25,o.name);
    assert.equal(s.waypoint,null);
    assert.ok(s.rumors.done.has(o.rumor));
  }
  s=reload(s);assert.equal(leads(s).length,0);
  place(s,laboratory.x,laboratory.z);action(s,'interact');assert.equal(s.room.door,laboratory);
  action(s,'interact');place(s,288,178);action(s,'interact');assert.ok(s.casino);
});
test('aircraft take off, fly and land, and reload at the departure point while airborne',()=>{
  for(const type of ['plane','heli']){
    const s=drive(type),p=s.sled;
    if(type==='plane'){
      action(s,'boost');assert.ok(!p.flight);
      advanceExplore(s,{forward:1},1.7);
    }
    const x=p.x,z=p.z;
    action(s,'boost');assert.ok(p.flight.powered);
    advanceExplore(s,{forward:1},1.2);
    action(s,'interact');assert.equal(s.sled,p);
    assert.ok(p.flight.y-ground(s.x,s.z)>10);
    const back=reload(s);
    assert.deepEqual([back.sled.x,back.sled.z,back.sled.speed],[x,z,0]);
    action(s,'boost');advanceExplore(s,{},2.5);
    assert.equal(p.flight,null);
    action(s,'interact');assert.equal(s.sled,null);
  }
});
test('locomotive stays on the spur, jet ski floats and all Junction vehicles have valid geometry',()=>{
  for(const [,,,,type] of newBays){
    const shapes=fleetShapes(type);
    assert.ok(shapes.length>5);
    for(const o of shapes){
      if(o.points){
        assert.equal(o.points.length,4);
        assert.ok(o.points.every(p=>p.length===3&&p.every(Number.isFinite)));
        assert.ok(Number.isFinite(o.color));
      }else for(const v of ['x','y','z','w','h','d','color','roll','tilt'])assert.ok(Number.isFinite(o[v]),type+' '+v);
    }
  }
  const s=drive('train');
  advanceExplore(s,{forward:1,right:1},9);
  assert.ok(s.x<=rail.end&&s.x>rail.end-1);assert.equal(s.heading,Math.PI/2);
  advanceExplore(s,{forward:-1},2);assert.equal(s.z,rail.z);
  assert.equal(reload(s).sled.type,'train');
  const water=drive('jetski');advanceExplore(water,{forward:1},2);
  assert.equal(water.snowTracks.length,0);assert.ok(water.pace>6);
});
test('a shot sends witnesses running, a crash attracts a phone, and personal memories persist',()=>{
  let s=startExplore();travelToTown(s,junction);s.minutes=720;advanceExplore(s,{},.14);
  const p=s.residents.find(p=>p.area===junction.name);
  place(s,p.x+3,p.z);const x=p.x;fireExplore(s);advanceExplore(s,{},.35);
  assert.ok(p.reaction.flee);assert.ok(p.x<x);
  advanceExplore(s,{},3);incident(s,p,'crash');assert.ok(p.reaction.record);
  s=reload(s);
  const witness=s.residents.find(q=>q.name===p.name);
  assert.match(talk(s,witness,'tip'),/insurance/);
  assert.equal(s.junction.memories[p.name],undefined);
});
test('rescue crews save engines, a second fire hit causes a blast and repair restores movement',()=>{
  const s=drive('cruiser'),p=s.sled;
  ignite(s,p);advanceExplore(s,{},4.5);
  assert.equal(p.burning,0);assert.equal(p.damage,2);assert.ok(!p.wrecked);
  ignite(s,p);ignite(s,p);advanceExplore(s,{},.7);
  assert.equal(p.wrecked,true);assert.ok(s.junction.blasts.length);
  const back=reload(s);assert.ok(back.sled.wrecked);
  action(back,'recover');assert.equal(back.sled.damage,0);
  advanceExplore(back,{forward:1},1);assert.ok(back.sled.pace>1);
});
test('a shunt propagates through parked vehicles and the new glass, lights and fences stay broken',()=>{
  const s=startExplore();travelToTown(s,junction);
  const [one,two]=s.sleds.filter(p=>['cruiser','tow'].includes(p.type));
  two.x=one.x+2.66;const before=two.x;
  place(s,217,201);startShove(s,one,16,0);advanceExplore(s,{},.4);
  assert.ok(two.x>before);
  for(const type of ['glass','lamp','fence']){
    const part=s.scenery.find(o=>o.smash===type);
    place(s,part.x,part.z+6);assert.ok(!clearStep(s,part.x,part.z,.1));smash(s,part,0);
    assert.ok(clearStep(s,part.x,part.z,.1));
  }
  const back=reload(s);
  assert.equal(back.scenery.filter(o=>o.broken&&o.junction).length,3);
  assert.equal(back.junction.outage,45);
  incidentStep(back,46);assert.equal(back.junction.outage,0);
});
test('weak ice gives way under a truck and recovers it to its last stable ground',()=>{
  const s=drive('pickup'),p=s.sled;
  const {x,z}=p.anchor;
  Object.assign(p,weakIce[0]);place(s,p.x,p.z);advanceExplore(s,{},4.9);
  assert.ok(p.sinking);assert.equal(reload(s).sled.x,x);
  advanceExplore(s,{},2);
  assert.deepEqual([p.x,p.z,p.damage],[x,z,1]);
});
test('tow winch moves a parked vehicle, cruiser beacons switch off on exit',()=>{
  const s=drive('tow');
  action(s,'blade');
  const car=s.sled.winch.car,before=car.x;
  advanceExplore(s,{},1.2);
  assert.ok(car.ridden&&Math.abs(car.x-before)>1);assert.ok(!s.sled.winch);
  assert.equal(reload(s).sleds.find(o=>o.home===car.home).x,car.x);
  const c=drive('cruiser'),p=c.sled;
  action(c,'blade');assert.equal(p.beacons,true);
  action(c,'interact');assert.equal(p.beacons,false);
});
test('actual shots damage a parked car while a nearby pedestrian receives first aid after an impact',()=>{
  const s=startExplore(),p=s.sleds.find(o=>o.type==='cruiser');
  place(s,p.x,p.z+6);
  fireExplore(s);advanceExplore(s,{},1);assert.equal(p.damage,2);
  fireExplore(s);advanceExplore(s,{},1);assert.ok(p.burning);
  fireExplore(s);advanceExplore(s,{},1);assert.equal(p.wrecked,true);
  const t=drive('cart'),ped=t.residents[0];
  Object.assign(ped,{x:t.x,z:t.z-3,hidden:false,wait:10});
  advanceExplore(t,{forward:.57},.9);
  assert.ok(t.falls?.has(ped));
  assert.ok(t.junction.responders.some(r=>r.target.key===ped));
  advanceExplore(t,{},5);assert.ok(!t.falls.has(ped));
});
test('Junction scene geometry stays within shared render budgets',()=>{
  const initial=startExplore();travelToTown(initial,junction);
  // Unlocked hatches stay open after loading without an animation start time.
  initial.rumors.done.add('lab');initial.rumors.done.add('house');
  const s=reload(initial);
  for(const x of [210,276,300,350]){
    place(s,x,205);
    const counts=[0,0,0,0];
    const part=(x,y,z,w,h,d,col,round,yaw,roll,pitch,lit)=>{
      assert.ok([x,y,z,w,h,d,col].every(Number.isFinite));counts[(lit?2:0)+(round?1:0)]++;
    };
    storyScenes(s,1,()=>{},part,()=>{});
    junctionPavement(s,part);
    for(const [i,limit] of [1024,256,80,192].entries())assert.ok(counts[i]<=limit);
  }
});
