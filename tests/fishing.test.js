import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,travelToTown,advanceExplore,fireExplore,action,progress,resumeExplore,
  prompt,objective,destination,streamValley} from '../site/lib/roam.js';
import {advanceFishing,fishAction,fishSpecies,fishingSpotAt,fishingSpots} from '../site/lib/ice-fishing.js';
import {onThinIce} from '../site/lib/travel.js';
import {shoreDistance} from '../site/lib/region.js';

const [wausau,eagle]=fishingSpots;
const load=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function arrive(spot=wausau){
  const s=startExplore();
  if(spot.town)s.trips.visited.push(spot.town);
  assert.ok(travelToTown(s,spot));
  advanceExplore(s,{},.25);
  assert.equal(prompt(s),'Ice fish');
  action(s,'interact');
  assert.equal(s.fishing.spot,spot);
  return s;
}
function cast(s,roll=0){
  fishAction(s,false,()=>roll);
  assert.equal(s.fishing.phase,'wait');
  advanceFishing(s,s.fishing.wait+.1,false);
  assert.equal(s.fishing.phase,'bite');
  fishAction(s);
  assert.equal(s.fishing.phase,'fight');
}
function land(s,dt=.1){
  let reel=true;
  for(let i=0;i<18/dt&&s.fishing.phase==='fight';i++){
    if(s.fishing.tension>.64)reel=false;
    if(s.fishing.tension<.32)reel=true;
    advanceFishing(s,dt,reel);
  }
  assert.equal(s.fishing.phase,'landed');
}

test('both holes are on stable ice and have working pins, travel and walk-up prompts',()=>{
  for(const p of fishingSpots){
    const s=startExplore();
    assert.ok(shoreDistance(p.x,p.z)<0);
    assert.equal(travelToTown(s,{...p}),false);
    if(p.town)assert.equal(travelToTown(s,p),false);
    s.waypoint=p;
    assert.equal(destination(load(s)),p);
    assert.match(objective(s),/Ice fishing/);
    s.x=p.x;s.z=p.z+4;streamValley(s);
    advanceExplore(s,{},.2);
    assert.notEqual(prompt(s),'Ice fish');
    assert.equal(s.waypoint,p);
    advanceExplore(s,{forward:1},.45);
    assert.equal(onThinIce(s),false);
    assert.equal(prompt(s),'Ice fish');
    action(s,'interact');
    assert.equal(s.waypoint,null);
    assert.equal(s.fishing.spot,p);
    const back=load(s);
    assert.equal(back.fishing,null);
    assert.ok(travelToTown(back,p));
  }
});
test('fishing respects travel and escort limits and suspends movement, weapons and the world clock',()=>{
  const s=arrive();
  const before=progress(s);
  assert.equal(travelToTown(s,wausau),false);
  action(s,'jump');fireExplore(s);advanceExplore(s,{forward:1,fire:true},3);
  assert.deepEqual(progress(s),before);
  assert.equal(s.shots.length,0);
  const back=load(s);
  assert.equal(fishingSpotAt(back),wausau);
  for(const patch of [{boss:{}},{stage:2},{sled:{}},{room:{}},{lift:1},{vertical:-1},{dash:5},{shots:[{done:false}]}])
    assert.equal(fishingSpotAt({...back,...patch}),undefined);
});
test('jig shortens the wait, pausing freezes the bite, and missing or breaking the line never rewards',()=>{
  const s=arrive();
  fishAction(s,false,()=>0);
  const f=s.fishing,wait=f.wait;
  fishAction(s);
  assert.ok(f.wait<wait);
  const after=f.wait;fishAction(s);assert.equal(f.wait,after);
  advanceFishing(s,after+.1,true);
  assert.equal(f.phase,'bite');
  f.paused=true;fishAction(s);advanceFishing(s,8,true);
  assert.equal(f.phase,'bite');
  f.paused=false;advanceFishing(s,3,true);
  assert.equal(f.reason,'Missed the bite');
  assert.equal(s.chatter.aside.key,'lostFish');
  assert.equal(s.chatter.aside.deck,'missedBite');
  for(const reel of [true,false]){
    fishAction(s);cast(s);
    advanceFishing(s,6,reel);
    assert.equal(s.fishing.reason,reel?'Line snapped':'Hook slipped');
    assert.equal(s.chatter.aside.deck,reel?'snapped':'lostFish');
  }
  assert.deepEqual(s.catches,{});assert.equal(s.outfit.xp,0);
});
test('a released fish gets its actual length even during a frozen trail cooldown',()=>{
  const s=arrive();
  s.chatter.nextQuip=s.time+20;
  cast(s,.45);land(s);
  assert.equal(s.fishing.inches,10);
  fishAction(s);s.fishing=null;advanceExplore(s,{},1.5);
  assert.match(s.chatter.caption.line,/10 inches.*16.*20/);
});
test('all six species can be landed at different frame rates with alternating pressure',()=>{
  const seen=new Set();
  for(const spot of fishingSpots){
    const s=arrive(spot);
    for(const pool of [spot.shallow,spot.deep]){
      if(pool===spot.deep)fishAction(s,true);
      for(const [i,id] of pool.entries()){
        cast(s,i ? .999 : 0);land(s,i?1/60:.15);
        assert.equal(s.fishing.id,id);
        assert.equal(s.chatter.aside.key,'fish');
        const inches=s.fishing.inches;
        assert.equal(s.chatter.aside.deck,inches<10?'littleFish':inches>=30?'bigFish':'fish');
        assert.equal(s.catches[id].best,i?fishSpecies[id].max:fishSpecies[id].min);
        seen.add(id);
        const xp=s.outfit.xp;
        advanceFishing(s,30,true);
        assert.equal(s.outfit.xp,xp);
        assert.equal(s.catches[id].count,1);
        fishAction(s);
      }
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(fishSpecies)));
});
test('the log and XP persist on landing, rations only on keep, and old or invalid logs load safely',()=>{
  const s=arrive(),rations=s.pack.rations;
  cast(s,.45);land(s);
  const best=s.fishing.inches,xp=s.outfit.xp;
  assert.ok(xp>0);assert.equal(load(s).outfit.xp,xp);
  assert.equal(load(s).pack.rations,rations);
  fishAction(s,true);fishAction(s,true);
  assert.equal(load(s).pack.rations,rations+1);
  fishAction(s,true);cast(s);land(s);
  assert.ok(!s.fishing.record);
  assert.deepEqual(load(s).catches,{perch:{count:2,best}});
  s.pack.rations=9;fishAction(s,true);
  assert.equal(s.fishing.phase,'landed');
  fishAction(s);assert.equal(s.pack.rations,9);
  const data=progress(s);
  delete data.catches;
  assert.deepEqual(resumeExplore(data).catches,{});
  data.catches={perch:{best:99,count:1},musky:{best:34,count:-1},junk:{best:10,count:2}};
  assert.deepEqual(resumeExplore(data).catches,{});
});
