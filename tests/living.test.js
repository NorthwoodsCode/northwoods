import test from 'node:test';
import assert from 'node:assert/strict';
import {action,startExplore,advanceExplore,streamValley,progress,resumeExplore,
  prompt,destination,objective,distance} from '../site/lib/roam.js';
import {buySupply,cleared,plowed,plowStep} from '../site/lib/snow-jobs.js';
import {winterTime} from '../site/lib/winter.js';
import {townStep} from '../site/lib/town-life.js';
import {trafficPose,neighbor} from '../site/lib/traffic.js';
import {release} from '../site/lib/roadside.js';
import {clearStep} from '../site/lib/navigation.js';

const save=s=>JSON.parse(JSON.stringify(progress(s)));
function move(s,x,z){
  s.x=x;s.z=z;streamValley(s);
}
function mount(s,j){
  const p=s.sleds.find(v=>v.home===j.name);
  move(s,p.x+1.9*Math.cos(p.heading),p.z+1.9*Math.sin(p.heading));
  s.waypoint=j;
  assert.equal(destination(s),p);
  assert.equal(prompt(s),'Drive snowplow');
  action(s,'interact');
  assert.equal(s.sled,p);
  assert.equal(destination(s),j);
}
test('each of the four jobs is drivable from its bay and pays once until midnight',()=>{
  const s=startExplore();
  assert.equal(s.works.jobs.length,4);
  for(const j of s.works.jobs){
    s.waypoint=j;
    assert.equal(destination(s).home,j.name);
  }
  let total=0;
  for(const j of s.works.jobs){
    mount(s,j);
    action(s,'blade');
    advanceExplore(s,{forward:1},10);
    assert.equal(cleared(j),j.sections.length,j.name);
    assert.equal(j.done,true);
    assert.equal(s.waypoint,null);
    total+=j.pay;
    assert.equal(s.works.cash,total);
    assert.ok(s.works.tracks.length<=96);
    const p=s.sled;
    action(s,'interact');
    assert.equal(p.blade,false);
    // Revisit a cleared marker with a lowered blade.
    plowStep(s,{...j.sections[0],x:j.sections[0].x-3*Math.sin(j.sections[0].heading),
      z:j.sections[0].z+3*Math.cos(j.sections[0].heading),blade:true,speed:4});
    assert.equal(s.works.cash,total);
  }
  assert.equal(total,275);
  const r=resumeExplore(save(s));
  assert.ok(r.works.jobs.every(j=>j.done));
  assert.equal(r.works.cash,total);
  winterTime(r,1440);
  assert.ok(r.works.jobs.every(j=>!j.done&&cleared(j)===0));
  assert.equal(r.works.cash,total);
});
test('only forward blade work counts and GPS and packed sections survive a mid-route reload',()=>{
  const s=startExplore(),j=s.works.jobs[0];
  mount(s,j);
  advanceExplore(s,{forward:1},2);
  assert.equal(cleared(j),0);
  assert.equal(s.works.tracks.length,0);
  action(s,'brake');action(s,'blade');
  advanceExplore(s,{forward:-1},2.5);
  assert.equal(cleared(j),0);
  assert.equal(s.works.tracks.length,0);

  const a=startExplore();
  mount(a,a.works.jobs[0]);action(a,'blade');
  advanceExplore(a,{forward:1},2);
  const n=cleared(a.waypoint);
  assert.ok(n>0&&n<a.waypoint.sections.length);
  winterTime(a,1440);
  const b=resumeExplore(save(a));
  assert.equal(b.sled.blade,true);
  assert.equal(b.waypoint,b.works.jobs[0]);
  assert.equal(cleared(b.waypoint),n);
  assert.equal(distance(destination(b),b.waypoint.sections[n]),0);
  assert.match(objective(b),/Den service trail/);
  assert.ok(plowed({...b,...b.waypoint.sections[0]}));
  assert.equal(b.works.tracks.length,0);
  advanceExplore(b,{forward:1},8);
  assert.equal(b.works.cash,35);
  assert.equal(buySupply(b,'map'),false);
  assert.equal(buySupply(b,'heat'),true);
  b.outfit.mix=9;
  assert.equal(buySupply(b,'mix'),false);
  b.outfit.mix=0;
  assert.equal(buySupply(b,'mix'),true);
  assert.equal(buySupply(b,'heat'),false);
  const r=resumeExplore(save(b));
  assert.deepEqual([r.works.cash,r.outfit.heat,r.outfit.mix],[10,1,1]);
});
test('older or corrupted work records do not create payments, jobs or blocked parking',()=>{
  const s=startExplore(),data=save(s);
  delete data.town;delete data.works;
  const {x,z}=s.life.workers[0].vehicle;
  const r=resumeExplore({...data,x,z});
  assert.ok(r.life.workers[0].vehicle.hidden);
  assert.equal(r.works.cash,0);
  assert.equal(r.works.jobs.length,4);
  const j=s.works.jobs[0];
  data.works={cash:-100,day:0,cleared:{[j.name]:{includes:1,0:true}},tracked:'Unknown'};
  data.town={workers:{'Rose Novak':{phase:'driving',stop:1,x:99999}}};
  const fresh=resumeExplore(data);
  assert.equal(fresh.works.cash,0);
  assert.equal(cleared(fresh.works.jobs[0]),0);
  assert.equal(fresh.waypoint,null);
  assert.equal(fresh.life.workers[0].vehicle.x,169);
});
function tick(s,seconds){
  for(let i=0;i<seconds*30;i++)townStep(s,1/30,release);
}
test('named neighbors and drivers have distinct roles and commuters attend work, lunch and home',()=>{
  const s=startExplore(),actors=[...s.people,...s.traffic];
  assert.equal(s.residents.length,41);
  assert.equal(new Set(actors.map(o=>o.name)).size,68);
  assert.ok(actors.every(o=>o.name&&o.job));
  s.minutes=495;s.sky.storm=0;
  const first=s.life.workers[0];
  tick(s,3);
  assert.equal(first.phase,'driving');
  assert.ok(first.vehicle.x>first.stops[0][0]);
  const r=resumeExplore(save(s));
  assert.equal(r.life.workers[0].vehicle.x,first.vehicle.x);
  r.sky.storm=0;
  const stops=()=>r.life.workers.map(w=>w.stop);
  tick(r,30);
  assert.deepEqual(stops(),[1,1,1,1,1]);
  r.minutes=750;tick(r,24);
  assert.deepEqual(stops(),[1,2,1,1,1]);
  r.sky.storm=1;tick(r,40);
  assert.deepEqual(stops(),[0,0,0,0,0]);
  r.sky.storm=0;r.minutes=495;
  move(r,140,-362);tick(r,20);
  assert.equal(r.life.workers[0].vehicle.braking,true);
  assert.ok(r.life.workers[0].vehicle.x<137);
  move(r,0,0);tick(r,20);
  assert.equal(r.life.workers[0].stop,1);
  r.minutes=1380;tick(r,40);
  assert.deepEqual(stops(),[0,0,0,0,0]);
});
test('commuter streets, doorstep walks and emergency shoulders clear the streamed scenery',()=>{
  const s=startExplore();
  function check(name,a,b,r){
    const n=Math.ceil(distance(a,b)*5);
    for(let i=0;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
      if(distance(s,{x,z})>30)move(s,x,z);
      assert.ok(clearStep(s,x,z,r),name+' at '+x+', '+z);
    }
  }
  for(const u of s.life.units)check(u.call.roadside,u.station,u.stop,1.1);
  for(const {stops,vehicle,driver} of s.life.workers){
    const xs=stops.map(a=>a[0]),z=vehicle.z;
    check(driver.name,{x:Math.min(...xs),z},{x:Math.max(...xs),z},1.1);
    for(const [park,x,door] of stops){
      check(driver.name,{x:park,z:z+Math.sign(door-z)*1.68},{x,z:door},.32);
    }
  }
});
function dispatchAll(s){
  for(const p of s.traffic)if(p.call){
    p.travel=p.stop;trafficPose(p,p.stop);
    p.call.active=true;p.call.left=75;
    for(const part of p.call.parts)part.broken=false;
  }
}
test('EMS, fire and sheriff crews reach every incident, wait for pins and return after release',()=>{
  const s=startExplore();
  dispatchAll(s);
  s.waypoint=s.calls[0];
  tick(s,20);
  for(const u of s.life.units){
    assert.equal(u.phase,'on scene',u.call.roadside);
    assert.equal(u.vehicle.hidden,false);
    assert.equal(u.crew.length,2);
    move(s,u.vehicle.x,u.vehicle.z);
    for(const p of u.crew){
      assert.equal(p.hidden,false);
      for(let i=1;i<p.path.length;i++)for(let n=0;n<=20;n++){
        const [x,z]=p.path[i-1].map((a,k)=>a+(p.path[i][k]-a)*n/20);
        assert.ok(clearStep(s,x,z,.37),p.name);
      }
    }
  }
  move(s,0,0);
  const r=resumeExplore(save(s));
  assert.equal(r.waypoint,r.calls[0]);
  assert.deepEqual(r.life.units.map(u=>u.elapsed),s.life.units.map(u=>u.elapsed));
  assert.ok(r.life.units.every(u=>u.phase==='on scene'));
  tick(r,56);
  const [first,...rest]=r.life.units;
  assert.ok(rest.every(u=>u.phase==='ready'&&u.vehicle.hidden&&u.crew.every(p=>p.hidden)&&!u.call.active));
  assert.equal(r.outfit.xp,0);
  assert.equal(first.call.active,true);
  const person=first.crew[0];
  move(r,person.x,person.z+1.2);
  assert.equal(neighbor(r),person);
  assert.equal(prompt(r),'Talk');
  action(r,'interact');assert.ok(r.message.includes(person.name));
  move(r,first.call.x,first.call.z);
  assert.equal(prompt(r),'Jump-start engine');
  action(r,'interact');
  assert.equal(r.outfit.xp,6);
  assert.equal(r.waypoint,null);
  move(r,0,0);tick(r,16);
  assert.equal(first.phase,'ready');
  assert.ok(first.crew.every(p=>p.hidden));
});
