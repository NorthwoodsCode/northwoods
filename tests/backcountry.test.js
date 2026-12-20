import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,advanceExplore,progress,resumeExplore,objective,prompt,
  action,aimAt,fireExplore,destination,distance} from '../site/lib/roam.js';
import {materials,patches,closest,available,make,blueprints,consume,rank,pitch,atCamp} from '../site/lib/outfit.js';
import {events,beginEvent,activeEvent,current,eventStep,followEvent,limitFor,abandon,valveOpen} from '../site/lib/events.js';
import {clearStep,scentTrail} from '../site/lib/navigation.js';
import {winterTime} from '../site/lib/winter.js';
import {selectField,startPatrol} from '../site/lib/patrol.js';
import {travel,weakIce} from '../site/lib/travel.js';
import {strike} from '../site/lib/combat.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function hike(s,stop=1.92){
  const p=destination(s);
  for(let i=0;i<240&&distance(s,p)>stop;i++){
    const next=scentTrail(s,p).find(v=>distance(s,v)>2.4)??p;
    s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
    advanceExplore(s,{forward:1,sprint:distance(s,p)>9},.1);
  }
  advanceExplore(s,{},.57);
  assert.ok(distance(s,p)<stop+.94,'Stuck en route to '+p.name+' at '+s.x+' / '+s.z);
}
function gather(s,i){
  const p=s.waypoint=closest(s,i);
  hike(s);
  const label='Gather '+materials[i].toLowerCase();
  assert.equal(objective(s),label);
  assert.equal(prompt(s),label);
  action(s,'interact');
  assert.equal(s.waypoint,null);
  assert.ok(!available(s,p));
  return p;
}

test('gather via Vision, mark a second patch, craft, eat and regrow across saves',()=>{
  let s=startExplore();
  assert.equal(s.pack.survival,false);
  const berries=gather(s,1);
  assert.deepEqual(s.outfit.stock,[0,2,0]);
  assert.notEqual(closest(s,1),berries);
  s.waypoint=closest(s,0);s=reload(s);
  assert.equal(s.waypoint,patches[0]);
  assert.equal(s.outfit.ready[berries.patch],180);
  gather(s,0);gather(s,2);
  assert.ok(!make(s,blueprints[2]));
  assert.ok(make(s,blueprints[0]));
  assert.ok(!make(s,blueprints[0]));
  assert.equal(rank(s),1);
  s=reload(s);
  assert.equal(s.outfit.xp,13);
  assert.equal(consume(s,'mix'),false);
  s.stamina=.15;
  assert.ok(consume(s,'mix'));
  assert.equal(s.stamina,1);
  assert.equal(s.outfit.mix,0);
  s.time+=180;
  assert.ok(available(s,berries));
  assert.deepEqual(progress(s).outfit.ready,{});
});

test('all supply coordinates are clear and unique across streamed terrain',()=>{
  const s=startExplore();
  assert.equal(new Set(patches.map(p=>p.x+','+p.z)).size,87);
  for(const p of patches){
    s.x=p.x;s.z=p.z;streamValley(s);
    assert.ok(clearStep(s,p.x,p.z),p.name+' at '+p.x+','+p.z);
    assert.equal(closest(s,p.material),p);
  }
});

test('equipment unlocks, recovery, survival effects and moving a single camp',()=>{
  let s=startExplore();
  strike(s,{});assert.equal(s.outfit.bruise,0);
  s.pack.survival=true;
  strike(s,{});assert.equal(s.outfit.bruise,75);
  s.outfit.stock=[30,30,30];s.outfit.xp=125;
  for(const r of blueprints){
    assert.ok(make(s,r));
    if(!r.stack)assert.ok(!make(s,r));
  }
  assert.ok(consume(s,'heat'));assert.equal(s.outfit.bruise,0);
  strike(s,{});assert.equal(s.outfit.bruise,0);
  assert.ok(pitch(s));assert.ok(atCamp(s));
  s.waypoint=s.outfit.camp;
  s.heat=1;advanceExplore(s,{},1);
  assert.ok(s.heat<.46);
  s=reload(s);assert.equal(s.waypoint,s.outfit.camp);
  assert.equal(s.outfit.made,6);assert.ok(Math.abs(s.outfit.heatLeft-89)<.001);
  s.stamina=.1;s.pack.warmth=.1;
  assert.equal(prompt(s),'Rest at camp');
  action(s,'interact');assert.equal(s.stamina,1);assert.equal(s.pack.warmth,1);
  const old=s.outfit.camp;s.x=-5;s.yaw+=1.6;
  assert.ok(pitch(s));assert.ok(distance(old,s.outfit.camp)>2);
  s.x=0;s.z=0;assert.ok(!pitch(s));
});

test('cleats improve braking and ice stress, the charm halves dodge recovery',()=>{
  const regular=startExplore(),equipped=startExplore();
  Object.assign(equipped.outfit,{cleats:1,charm:1});
  for(const s of [regular,equipped]){
    s.x=weakIce[0].x+6;s.z=weakIce[0].z;s.vz=-9;streamValley(s);
    travel(s,{},.08);
    assert.ok(s.stress>0);
    assert.ok(startPatrol(s,'sentry',true,()=>.3));
    action(s,'dodge');assert.ok(s.recover>s.time);
  }
  assert.ok(equipped.stress<regular.stress);
  assert.ok(Math.abs(equipped.vz)<Math.abs(regular.vz));
  assert.equal(equipped.recover*2,regular.recover);
});

test('older and partially invalid saves keep the existing campaign and ignore corrupt equipment and runs',()=>{
  const s=startExplore();s.pack.gears=4;s.pack.chapter=1;selectField(s,'line');
  const v=progress(s);delete v.events;delete v.outfit;
  const old=resumeExplore(v);
  assert.equal(old.pack.chapter,1);assert.equal(old.book.track,'line');
  assert.equal(rank(old),0);assert.equal(old.events.run,null);
  v.outfit={xp:Infinity,stock:[-1,31,1.5],tent:1,camp:{x:0,z:0},pin:'camp',ready:{2:999}};
  v.events={wins:{surge:-1},best:999,run:{id:'trial',points:[],left:1,step:0}};
  const bad=resumeExplore(v);
  assert.equal(bad.pack.gears,4);assert.equal(bad.outfit.camp,null);
  assert.deepEqual(bad.outfit.stock,[0,0,0]);assert.equal(bad.events.run,null);
  assert.equal(bad.events.wins.surge,0);assert.equal(bad.events.best,0);
});

test('generate every event across 29 regions, with clear stations and room for each approach',()=>{
  const s=startExplore();
  s.pack.guardian=true;
  for(const p of patches.filter(p=>p.material===0)){
    s.x=p.x;s.z=p.z;streamValley(s);
    for(const event of events)for(const seed of [.02,.51,.86]){
      assert.ok(beginEvent(s,event,()=>seed),event.id+' near '+p.patch);
      for(const station of s.events.run.points){
        assert.ok(clearStep(s,station.x,station.z,1.95));
        assert.ok(distance(s,station)<=43);
      }
      abandon(s);
    }
  }
});

test('weather flares can expire or be answered without replacing a campaign or patrol',()=>{
  for(const [minutes,id] of [[570,'rescue'],[780,'surge'],[1350,'aurora']]){
    const s=startExplore();winterTime(s,minutes);
    s.events.moved=63;selectField(s,'line');
    eventStep(s,.1);assert.equal(s.events.signal,null);
    selectField(s,null);eventStep(s,.1);
    assert.equal(s.events.signal.id,id);
    eventStep(s,51);assert.equal(s.events.signal,null);
    s.events.moved=64;eventStep(s,.1);
    const p=s.events.signal;
    s.x=p.x;s.z=p.z;streamValley(s);
    assert.equal(prompt(s),'Answer flare');
    action(s,'interact');assert.equal(s.events.run.id,id);
    assert.equal(startPatrol(s,'hare'),false);
    abandon(s);assert.ok(startPatrol(s,'hare'));
    assert.ok(!beginEvent(s,events[0]));
  }
});

test('switching objectives suspends an event, including on reload, and timeout pays nothing',()=>{
  let s=startExplore();
  assert.ok(!beginEvent(s,events[3]));
  assert.ok(beginEvent(s,events[0],()=>.23));
  const first=current(s);
  advanceExplore(s,{},.4);const left=s.events.run.left;
  selectField(s,'line');s=reload(s);advanceExplore(s,{},.4);
  assert.equal(s.book.track,'line');assert.equal(s.events.run.left,left);
  assert.ok(!activeEvent(s));assert.ok(followEvent(s));
  assert.deepEqual(destination(s),first);
  s.events.run.left=.1;advanceExplore(s,{},.2);
  assert.equal(s.events.run,null);assert.equal(s.waypoint,null);
  assert.equal(s.pack.gears,0);assert.equal(s.outfit.xp,0);
  assert.ok(beginEvent(s,events[0],()=>.87));
  assert.ok(distance(current(s),first)>2);
});

for(const e of events)test('complete '+e.name+' on foot with real inputs, reload at each station',()=>{
  let s=startExplore();
  s.pack.guardian=e.id==='trial';
  assert.ok(beginEvent(s,e,()=>.5));
  for(const [i,k] of e.steps.entries()){
    s=reload(s);assert.ok(activeEvent(s));
    assert.equal(s.events.run.step,i);
    const p=current(s);
    assert.equal(p.action,k);assert.equal(destination(s),p);
    hike(s,p.weapon!=null?4:1.95);
    if(k==='howl'){
      action(s,'howl');
    }else if(p.weapon!=null){
      s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
      s.weapon=(p.weapon+1)%3;
      assert.equal(aimAt(s).lock,p);fireExplore(s);advanceExplore(s,{},1.5);
      assert.equal(current(s),p);
      s.weapon=p.weapon;fireExplore(s);advanceExplore(s,{},1);
    }else{
      if(k==='vent'){
        while(valveOpen(s))advanceExplore(s,{},.1);
        action(s,'interact');assert.equal(current(s),p);
        while(!valveOpen(s))advanceExplore(s,{},.1);
        assert.equal(prompt(s),'Vent now');
      }
      if(k==='hare'){
        s.pace=5;action(s,'interact');assert.equal(current(s),p);s.pace=0;
      }
      action(s,'interact');
    }
    assert.notEqual(current(s),p,s.message);
  }
  assert.equal(s.events.run,null);assert.equal(s.waypoint,null);
  s=reload(s);assert.equal(s.events.wins[e.id],1);
  assert.equal(s.pack.gears,e.id==='trial'?5:2);assert.equal(s.outfit.xp,e.id==='trial'?30:16);
  if(e.id==='surge')assert.equal(s.outfit.stock[2],3);
  if(e.id==='rescue')assert.equal(s.pack.rations,4);
  if(e.id==='aurora'){advanceExplore(s,{},.1);assert.equal(s.sky.aurora,1);}
  if(e.id==='trial'){
    assert.ok(s.events.best>0);assert.equal(limitFor(s,e),82);
    s.events.wins.trial=50;assert.equal(limitFor(s,e),50);
  }
});
