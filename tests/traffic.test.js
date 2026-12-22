import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,advanceExplore,distance,action,prompt,progress,resumeExplore,
  aimAt,fireExplore,objective} from '../site/lib/roam.js';
import {driveTraffic,trafficPose,walkTown,trafficClear} from '../site/lib/traffic.js';
import {mountSled,vehicles} from '../site/lib/free-ride.js';
import {winterTime} from '../site/lib/winter.js';
import {clearStep} from '../site/lib/navigation.js';
import {roadsideStep,fragments} from '../site/lib/roadside.js';

function move(s,x,z){
  s.x=x;s.z=z;streamValley(s);
}
const save=s=>JSON.parse(JSON.stringify(progress(s)));
function callAt(id,minutes=752){
  const s=startExplore(),p=s.traffic.find(p=>p.id===id);
  move(s,p.call.x+10,p.call.z+7);
  winterTime(s,minutes);
  advanceExplore(s,{},id==='angler'?29:9);
  return s;
}

test('all traffic and pedestrian routes clear the streamed world including the turnarounds',()=>{
  const s=startExplore();
  assert.equal(s.traffic.length,10);
  const seen=new Set();
  for(const p of s.traffic){
    if(seen.has(p.route))continue;
    seen.add(p.route);
    const {offsets,radius}=vehicles[p.type];
    for(let d=0;d<p.route.lap;d+=.55){
      trafficPose(p,d);
      if(distance(s,p)>32)move(s,p.x,p.z);
      for(const t of [...offsets,...(p.role==='plow'?[2.12]:[])]){
        const x=p.x+Math.sin(p.heading)*t,z=p.z-Math.cos(p.heading)*t;
        assert.ok(clearStep(s,x,z,radius),p.id+' at '+x+', '+z);
      }
    }
    trafficPose(p,0);const {x,z}=p;
    trafficPose(p,p.route.lap-.01);
    assert.ok(distance(p,{x,z})<.011);
  }
  for(const p of s.residents){
    for(let i=1;i<p.path.length;i++){
      const [x,z]=p.path[i-1],[u,v]=p.path[i];move(s,x,z);
      for(let t=0;t<1;t+=.015)
        assert.ok(clearStep(s,x+(u-x)*t,z+(v-z)*t,.37),p.path+' at '+t);
    }
  }
  for(const o of s.scenery){
    move(s,o.x,o.z);
    assert.ok(clearStep({solids:s.solids.filter(q=>q!==o)},o.x,o.z,o.r),o.id??o.owner.roadside);
  }
});

test('drivers brake for Timber, parked vehicles, other traffic and crossing deer, then resume',()=>{
  for(const hazard of ['wolf','parked','deer','traffic']){
    const s=startExplore(),p=s.traffic.find(p=>p.id==='mill');
    trafficPose(p,p.travel=34);
    const obstacle={x:p.x+14,z:p.z};
    if(hazard==='wolf')move(s,obstacle.x,obstacle.z);
    if(hazard==='parked')Object.assign(s.sleds[0],obstacle);
    if(hazard==='deer')s.crossing.push(obstacle);
    const lead=s.traffic.find(o=>o.id==='trailhead');
    if(hazard==='traffic'){
      trafficPose(lead,lead.travel=48);lead.call.active=true;
    }
    for(let i=0;i<135;i++)driveTraffic(s,1/30);
    assert.ok(p.x>obstacle.x-13&&p.x<obstacle.x-3&&p.speed<.1&&p.braking,hazard);
    assert.ok(!trafficClear(s,p.x,p.z,.62));
    move(s,0,22);s.sleds[0].x=0;s.crossing=[];lead.call.active=false;
    for(let i=0;i<105;i++)driveTraffic(s,1/30);
    assert.ok(p.x>obstacle.x&&p.speed>4,hazard);
  }
});

test('residents walk during shifts, wait near Timber and go inside during a squall or outage',()=>{
  const s=startExplore(),resident=s.residents[0],club=s.residents[2];
  winterTime(s,750);
  for(let i=0;i<60;i++)walkTown(s,.1);
  assert.ok(resident.moving&&club.moving);
  const {x,z}=resident;
  move(s,x+1,z);walkTown(s,.1);
  assert.ok(!resident.moving&&resident.x===x&&resident.z===z);
  assert.equal(prompt(s),'Talk');
  action(s,'interact');assert.match(s.message,/rider/);
  s.fired=s.time;walkTown(s,.1);
  assert.equal(resident.dir,-1);
  assert.ok(resident.moving);
  s.lastCall.step=2;
  for(let i=0;i<120;i++)walkTown(s,.1);
  assert.ok(club.hidden);
  winterTime(s,570);
  for(let i=0;i<400;i++)walkTown(s,.1);
  assert.ok(s.residents.every(p=>p.hidden));
  s.time+=60;winterTime(s,330);walkTown(s,.1);
  assert.ok(!resident.hidden&&club.hidden);
});

test('a stalled rider waits without stealing GPS and a jump-start rewards once and frees the lane',()=>{
  let s=startExplore();
  s.waypoint={x:49,z:-25,name:'GPS pin',pin:true};
  advanceExplore(s,{},29);
  assert.ok(s.waypoint.pin);
  const p=s.traffic[0];
  assert.ok(p.call.active&&p.speed===0);
  s.waypoint=p.call;
  move(s,p.x+2.6,p.z);
  s=resumeExplore(save(s));
  const rider=s.traffic[0];
  assert.equal(s.waypoint,rider.call);
  assert.match(objective(s),/Jump-start/);
  advanceExplore(s,{},.6);
  assert.equal(prompt(s),'Jump-start engine');
  action(s,'interact');
  assert.equal(s.waypoint,null);
  assert.equal(s.outfit.xp,6);
  action(s,'interact');
  assert.equal(s.outfit.xp,6);
  move(s,0,22);advanceExplore(s,{},2);
  assert.ok(rider.speed>3&&distance(p,rider)>4);
  assert.ok(resumeExplore(save(s)).traffic[0].call.cooldown>170);
});

test('a stopped pickup blocks walking, slides under a boosted impact and still needs help',()=>{
  const s=callAt('trailhead'),p=s.traffic.find(o=>o.id==='trailhead');
  assert.ok(p.call.active);
  move(s,p.x,p.z+6);s.yaw=0;
  advanceExplore(s,{forward:1},2);
  assert.ok(s.z>p.z+1.6);
  assert.equal(prompt(s),'Jump-start engine');
  const truck=s.sleds.find(o=>o.type==='pickup');
  Object.assign(truck,{x:p.x-14,z:p.z,heading:Math.PI/2});
  mountSled(s,truck);truck.mount=1;s.cx=null;streamValley(s);
  action(s,'boost');advanceExplore(s,{},1.4);
  assert.ok(truck.speed<0&&p.x>p.call.x+1);
  assert.ok(distance(s,p)>5&&p.shove&&p.call.active);
  advanceExplore(s,{forward:-1},1.5);
  assert.ok(distance(s,p)>9&&p.call.active);
});

test('freight uses real solids and saves partial progress, then reopens after both hits',()=>{
  let s=callAt('timber');
  const call=s.calls.find(c=>c.active);
  assert.equal(call.issue,'spill');
  const [first,last]=call.parts;
  assert.ok(!clearStep(s,first.x,first.z)&&!clearStep(s,last.x,last.z));
  s.waypoint=call;
  move(s,last.x+6,last.z);s.yaw=-Math.PI/2;
  assert.equal(aimAt(s).lock,last);
  fireExplore(s);advanceExplore(s,{},.7);
  assert.equal(s.outfit.xp,0);
  assert.ok(clearStep(s,last.x,last.z));
  s=resumeExplore(save(s));
  assert.equal(s.waypoint.parts[1].broken,true);
  assert.equal(aimAt(s).lock,s.waypoint.parts[0]);
  fireExplore(s);advanceExplore(s,{},.8);
  assert.equal(s.outfit.xp,6);
  assert.equal(s.waypoint,null);
  assert.ok(clearStep(s,first.x,first.z)&&clearStep(s,last.x,last.z));
  assert.ok(s.debris.length);
  let chips=0;fragments(s,()=>chips++);assert.ok(chips>0);
  advanceExplore(s,{},2);assert.equal(s.debris.length,0);
});

test('a plow freezes only in snow and needs a fireball to release it',()=>{
  const clear=callAt('county');
  assert.ok(!clear.calls.some(c=>c.active));
  const s=callAt('county',484),c=s.calls.find(c=>c.active);
  assert.equal(c.issue,'frost');
  const ice=c.parts[0];
  move(s,ice.x+6,ice.z);s.yaw=-Math.PI/2;
  s.weapon=0;
  assert.equal(aimAt(s).lock,ice);
  fireExplore(s);advanceExplore(s,{},.7);
  assert.ok(!ice.broken&&c.active);assert.match(s.message,/Fireball/);
  s.weapon=2;fireExplore(s);advanceExplore(s,{},.7);
  assert.ok(ice.broken&&!c.active&&s.outfit.xp===6);
});

test('ramming breaks crates and barricades at speed while creeping and recovery probes do no damage',()=>{
  for(const fast of [false,true]){
    const s=startExplore(),p=s.sleds.find(p=>p.type==='pickup');
    mountSled(s,p);
    p.mount=1;s.cx=null;streamValley(s);
    const crates=s.scenery.filter(o=>o.z===8),rail=s.scenery.find(o=>o.x===11);
    assert.equal(crates.length,2);
    if(fast)action(s,'boost');
    advanceExplore(s,{forward:fast?1:.12},fast?1.25:6);
    assert.ok(crates.every(o=>o.broken===fast));
    assert.equal(rail.broken,fast);
    const next=resumeExplore(save(s));
    assert.equal(next.scenery.find(o=>o.id===rail.id).broken,fast);
    assert.ok(next.scenery.filter(o=>o.z===8).every(o=>o.broken===fast));
    if(!fast){
      assert.ok(s.z>10&&s.z<12);
      action(s,'recover');assert.ok(crates.every(o=>!o.broken));
    }
  }
});

test('unattended calls clear without XP, pinned calls wait, and older saves take priority',()=>{
  const s=callAt('timber'),c=s.calls.find(c=>c.active);
  move(s,0,22);s.waypoint=c;
  for(let i=0;i<80;i++)roadsideStep(s,1);
  assert.ok(c.active);
  s.waypoint=null;
  for(let i=0;i<80;i++)roadsideStep(s,1);
  assert.ok(!c.active&&c.parts.every(o=>o.broken)&&s.outfit.xp===0);
  const data=save(s);delete data.roadside;
  data.x=10;data.z=8;
  assert.ok(clearStep(resumeExplore(data),10,8));
  data.roadside={runs:[{id:'angler',travel:Infinity,left:50}],broken:'bad'};
  const clean=resumeExplore(data);
  assert.ok(!clean.calls.some(c=>c.active)&&Number.isFinite(clean.traffic[0].x));
});

test('a player parked in a new traffic lane can drive out of a legacy save',()=>{
  const s=startExplore(),data=save(s),other=s.traffic.find(p=>p.id==='county');
  delete data.roadside;
  data.x=other.x;data.z=other.z;
  data.sleds=[{home:'WIS 29',x:data.x,z:data.z,heading:Math.PI/2,riding:true}];
  const loaded=resumeExplore(data);
  assert.equal(loaded.sled.type,'pickup');
  assert.ok(trafficClear(loaded,data.x,data.z,2.6));
  advanceExplore(loaded,{forward:1},1);
  assert.ok(loaded.x>data.x+1);
});
