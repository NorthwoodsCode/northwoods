import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,advanceExplore,progress,resumeExplore,action} from '../site/lib/roam.js';
import {mountSled,takeWheel} from '../site/lib/free-ride.js';
import {clearStep} from '../site/lib/navigation.js';
import {pedestrianStep,fallingActors} from '../site/lib/pedestrian-impacts.js';
import {drawResidents} from '../site/lib/traffic.js';

const z=-393.58;
function drive(s,x=15,speed=15){
  const p=s.sleds.find(p=>p.type==='pickup');
  Object.assign(p,{x,z,heading:Math.PI/2});
  mountSled(s,p);p.mount=1;p.speed=speed;p.pace=s.pace=Math.abs(speed);
  s.cx=null;streamValley(s);
  return p;
}
function parked(type,speed=15){
  const s=startExplore(),v=s.sleds.find(o=>o.type===type);
  Object.assign(v,{x:22,z,heading:Math.PI/2});
  const p=drive(s,speed<0?27.3:15,speed);
  return {s,p,v};
}
test('parked vehicles slide according to mass, move their collision shapes and save at rest',()=>{
  function crash(type){
    const {s,p,v}=parked(type);
    advanceExplore(s,{},.45);
    assert.ok(p.speed<0&&v.x>23);
    advanceExplore(s,{},1.4);
    assert.ok(!v.shove&&v.ridden);
    assert.ok(clearStep(s,19.7,z,.2));
    assert.ok(!clearStep(s,v.x,z,.2));
    const loaded=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
    assert.equal(loaded.sleds.find(o=>o.home===v.home).x,v.x);
    return v.x-22;
  }
  assert.ok(crash('atv')>crash('semi'));
});
test('reverse impacts push backward, solid walls stop slides and creeping does not ram',()=>{
  const reverse=parked('sedan',-4);
  advanceExplore(reverse.s,{forward:-1},.25);
  assert.ok(reverse.v.x<22);
  const wall=parked('sedan');
  wall.s.structures.push({x:26,z,r:.5,h:4});
  wall.s.cx=null;streamValley(wall.s);
  advanceExplore(wall.s,{},1.7);
  assert.ok(wall.v.x>22&&wall.v.x<23.2);
  const slow=parked('sedan');
  slow.p.speed=slow.p.pace=.85;
  slow.p.x=slow.s.x=16.9;
  advanceExplore(slow.s,{},.3);
  assert.equal(slow.v.x,22);
});
test('a displaced plow eases back to its route or can be taken at the new position',()=>{
  for(const borrow of [false,true]){
    const s=startExplore(),v=s.traffic.find(p=>p.id==='county');
    const start=v.x;
    drive(s,start-6.5);v.speed=v.pace=0;
    advanceExplore(s,{},.5);
    assert.ok(v.shove&&v.x>start+2);
    const x=v.x,travel=v.travel,origin=v.shove.x;
    if(borrow){
      action(s,'interact');takeWheel(s,v);
      assert.equal(s.sled.x,x);assert.equal(s.sled.type,'plow');
      assert.equal(v.x,origin);
      assert.ok(!s.shoves.size);
    }else{
      advanceExplore(s,{},1.9);
      assert.ok(v.x<x&&v.x>start&&v.travel===travel);
      advanceExplore(s,{},2);
      assert.ok(!v.shove&&v.travel>travel);
    }
  }
});
test('reloading in the displaced driver’s lane keeps the two vehicles separate',()=>{
  const s=startExplore(),v=s.traffic.find(o=>o.id==='county');
  v.speed=v.pace=0;
  drive(s,v.x-6.5,29);
  advanceExplore(s,{forward:1},2.2);
  assert.ok(Math.abs(s.x-v.shove.x)<1);
  const saved=JSON.parse(JSON.stringify(progress(s))),t=resumeExplore(saved);
  const truck=t.traffic.find(o=>o.id==='county');
  assert.ok(truck.x-t.x>5&&truck.shove);
  const x=t.x;
  advanceExplore(t,{forward:-1},1);
  assert.ok(t.x<x-1);
  saved.roadside.runs.find(row=>row.id==='county').displaced={x:1e7,z:1};
  assert.ok(!resumeExplore(saved).shoves?.size);
});
function person(s,x){
  const r=s.residents[0];
  Object.assign(r,{x,z,wait:10,hidden:false});
  return r;
}
test('driving through a pedestrian knocks them down once, pauses their route and lets them recover',()=>{
  const s=startExplore(),p=drive(s,15,8),r=person(s,20);
  const miss=Object.assign(s.residents[1],{x:20,z:z+2,hidden:false,wait:10});
  // The pickup gets a road speed bonus. Keep it below the 9 m/s launch threshold.
  advanceExplore(s,{forward:.36},.85);
  const hit=s.falls.get(r);
  assert.ok(hit&&!hit.high&&p.x>r.x&&!s.falls.has(miss));
  assert.equal(r.x,20);
  advanceExplore(s,{},.3);
  assert.equal(s.falls.get(r),hit);
  advanceExplore(s,{},3);
  assert.ok(!s.falls.size&&r.wait<10);
  assert.equal(s.outfit.xp,0);
});
test('high-speed launch rolls once per hit, bounces twice and respects reduced motion',()=>{
  for(const [roll,reduce,high] of [[.249,false,true],[.25,false,false],[0,true,false]]){
    const s=startExplore();drive(s);const r=person(s,17);
    pedestrianStep(s,reduce,()=>roll);
    const h=s.falls.get(r);
    assert.equal(h.high,high);
    pedestrianStep(s,reduce,()=>assert.fail('duplicate impact'));
    function lift(time){
      s.time=time;
      let y;
      drawResidents(s,reduce?0:time,fallingActors(s,reduce?0:time,(x,z,yaw,coat,step,skate,size,tilt,lift)=>{
        if(coat===r.coat)y=lift;
      }));
      return y;
    }
    if(high){
      const [a,b,c]=h.arcs,peak=lift(a/2),second=lift(a+b/2),third=lift(a+b+c/2);
      assert.ok(peak>5&&peak>second&&second>third&&third>0);
      assert.equal(lift(a),0);
    }else assert.equal(lift(.8),0);
  }
});
test('a grounded vehicle can hit a local story actor, a jump clears them',()=>{
  const s=startExplore(),p=drive(s);
  const story=s.stories.order.indexOf('blowers');
  s.stories.order.splice(story,1);s.stories.order.unshift('blowers');
  p.x=s.x=-13.78;p.z=s.z=14.9;s.cx=null;streamValley(s);
  p.flight={};pedestrianStep(s,false);
  assert.ok(!s.falls);
  p.flight=null;pedestrianStep(s,false);
  assert.ok(s.falls.has('blowers0'));
  assert.ok(!s.stories.done.has('blowers'));
});
