import test from 'node:test';
import assert from 'node:assert/strict';
import {sectors,aimPoint,scoreDart,newLeg,steadyAim,sight,throwDart,advanceDarts,checkout} from '../site/lib/darts.js';
import {dartShacks,dartBars,dartVenue,beginDarts,playDarts} from '../site/lib/dart-venues.js';
import {startExplore,prompt,action,streamValley,advanceExplore,fireExplore,progress,resumeExplore,travelToTown} from '../site/lib/roam.js';
import {fishingSpots} from '../site/lib/ice-fishing.js';
import {worksites} from '../site/lib/steam.js';
import {onThinIce} from '../site/lib/travel.js';

function score(label){
  const {x,y}=aimPoint(label);
  return scoreDart(x,y);
}
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function at(p){
  const s=startExplore();
  s.x=p.x;s.z=p.z;streamValley(s);
  return s;
}
function throwAt(s,label){
  const d=s.darts;
  assert.equal(d.side,0);
  assert.equal(d.phase,'aim');
  d.aim=aimPoint(label);throwDart(d,true);
  assert.equal(d.phase,'flight');
  playDarts(s,.25);
}
function otherTurn(s,roll=()=>0){
  const d=s.darts;
  assert.equal(d.phase,'turn');
  playDarts(s,2,roll);assert.equal(d.side,1);
  for(let i=0;i<50&&d.side&&d.phase!=='over';i++)playDarts(s,.15,roll);
  assert.ok(!d.side||d.phase==='over');
}
test('all twenty wedges and both bulls share the drawn orientation and ring widths',()=>{
  assert.equal(sectors.length,20);
  assert.equal(new Set(sectors).size,20);
  assert.equal(scoreDart(0,-130).points,20);
  assert.equal(scoreDart(130,0).points,6);
  assert.equal(scoreDart(-130,0).points,11);
  assert.equal(scoreDart(0,130).points,3);
  for(let i=1;i<=20;i++){
    for(const [prefix,factor] of [['',1],['D',2],['T',3]]){
      const label=prefix+i;
      assert.deepEqual(score(label),{label,points:i*factor,double:factor===2});
    }
  }
  for(const [r,label] of [[0,'Bull'],[6.5,'25'],[15,'25'],[17,'20'],[98,'20'],[100,'T20'],[108,'20'],
    [161,'20'],[163,'D20'],[170,'D20'],[171,'Miss']])assert.equal(scoreDart(0,-r).label,label);
  assert.ok(score('Bull').double&&!score('25').double);
});
test('checkout hints always fit the remaining darts and finish on a double',()=>{
  for(let darts=1;darts<=3;darts++)for(let left=2;left<=171;left++){
    const route=checkout(left,darts);
    if(!route)continue;
    assert.ok(route.length<=darts&&score(route.at(-1)).double);
    assert.equal(route.reduce((sum,label)=>sum+score(label).points,0),left);
  }
  assert.deepEqual(checkout(170,3),['T20','T20','Bull']);
  assert.equal(checkout(169,3),null);
  assert.deepEqual(checkout(40,1),['D20']);
  assert.equal(checkout(25,1),null);
});
test('shack boards are accessible without taking over the holes or the Eagle River ice pump',()=>{
  const s=startExplore();
  assert.equal(travelToTown(s,dartShacks[1]),false);
  s.trips.visited.push('iceRun');
  for(const location of dartShacks){
    assert.equal(travelToTown(s,{...location}),false);
    assert.ok(travelToTown(s,location));advanceExplore(s,{},.65);
    assert.equal(onThinIce(s),false);assert.equal(prompt(s),'Play darts');
    action(s,'interact');
    assert.equal(s.darts.venue,location);
    assert.equal(travelToTown(s,fishingSpots[0]),false);
    const before=progress(s);
    advanceExplore(s,{forward:1},3);action(s,'jump');fireExplore(s);
    assert.deepEqual(progress(s),before);assert.equal(s.shots.length,0);
    assert.equal(reload(s).darts,null);
    s.darts=null;
  }
  for(const p of fishingSpots)assert.equal(prompt(at(p)),'Ice fish');
  assert.equal(prompt(at(worksites.find(p=>p.name==='Ice pump'))),'Enter works');
});
test('both tavern counters offer play locally and respect the blackout, vehicle and escort',()=>{
  const s=startExplore();beginDarts(s);assert.equal(s.darts,null);
  for(const v of dartBars){
    const p=at(v.stop);
    assert.equal(action(p,'interact'),v.stop);
    assert.equal(dartVenue(p),v);
    for(const state of [{room:{}},{stage:2},{sled:{}},{boss:{}},{fishing:{}},{shots:[{done:false}]}])
      assert.equal(dartVenue({...p,...state}),undefined);
    if(v.stop.store==='musky'){
      p.lastCall.step=3;assert.equal(dartVenue(p),undefined);p.lastCall.step=0;
    }
    beginDarts(p);assert.equal(p.darts.venue,v);
  }
});
test('the sight locks once per visit, flight cannot double fire, and pausing holds the match',()=>{
  const d=newLeg(dartShacks[0]);
  d.aim=aimPoint('T20');
  assert.notDeepEqual(sight(d,false),d.aim);
  steadyAim(d);assert.deepEqual(sight(d,false),d.aim);
  throwDart(d);throwDart(d);d.paused=true;advanceDarts(d,10);
  assert.equal(d.phase,'flight');assert.equal(d.scores[0],301);
  d.paused=false;advanceDarts(d,.3);
  assert.equal(d.scores[0],241);assert.equal(d.count,1);
  steadyAim(d);assert.ok(!d.steady);
  d.aim={x:194,y:0};throwDart(d,true);advanceDarts(d,.3);
  assert.equal(d.scores[0],241);assert.equal(d.throws[1].label,'Miss');
});
test('overshoot, a remainder of one, and non-double finishes restore the entire visit',()=>{
  for(const target of ['T20','19','20']){
    const s=at(dartShacks[0]);beginDarts(s);
    s.darts.start=s.darts.scores[0]=40;
    throwAt(s,'20');throwAt(s,target);
    assert.ok(s.darts.bust);assert.equal(s.darts.scores[0],40);
    otherTurn(s);
    assert.equal(s.darts.scores[1],121);assert.equal(s.darts.round,2);
    assert.equal(s.darts.throws.length,0);
  }
});
test('six darts win a leg, persist the best and award XP exactly once, even on reload',()=>{
  const s=at(dartShacks[0]);beginDarts(s);
  steadyAim(s.darts);
  for(let i=0;i<3;i++)throwAt(s,'T20');
  otherTurn(s);assert.ok(!s.darts.used);
  for(const label of ['T20','T17','D5'])throwAt(s,label);
  assert.equal(s.darts.phase,'over');assert.equal(s.darts.scores[0],0);
  assert.equal(s.chatter.aside.key,'wonDarts');
  playDarts(s,2);throwDart(s.darts);playDarts(s,2);
  const back=reload(s);assert.equal(back.outfit.xp,8);
  assert.deepEqual(back.dartStats,{games:1,wins:1,best:6});
  const data=progress(back);delete data.dartStats;
  assert.deepEqual(resumeExplore(data).dartStats,{games:0,wins:0,best:0});
  data.dartStats={games:-1,wins:NaN,best:1};
  assert.deepEqual(resumeExplore(data).dartStats,{games:0,wins:0,best:0});
});
test('an opponent can check out, and the player gets no XP for a loss',()=>{
  const s=at(dartShacks[1]);beginDarts(s);
  for(let i=0;i<2;i++){
    for(let j=0;j<3;j++)throwAt(s,'1');
    otherTurn(s);
  }
  assert.equal(s.darts.phase,'over');assert.equal(s.darts.scores[1],0);
  assert.equal(s.chatter.aside.key,'lostDarts');
  assert.equal(s.chatter.aside.deck,'rout');
  s.darts=null;advanceExplore(s,{},1.5);
  assert.match(s.chatter.caption.line,/295 points/);
  assert.deepEqual(s.dartStats,{games:1,wins:0,best:0});
  assert.equal(s.outfit.xp,0);
});

test('losing with a double left gets a close-game reaction',()=>{
  const s=at(dartShacks[0]);beginDarts(s);
  for(const label of ['T20','T20','T20'])throwAt(s,label);
  otherTurn(s);
  for(const label of ['T20','20','1'])throwAt(s,label);
  otherTurn(s);
  assert.deepEqual(s.darts.scores,[40,0]);
  assert.equal(s.chatter.aside.deck,'nearMiss');
  s.darts=null;advanceExplore(s,{},1.5);
  assert.match(s.chatter.caption.line,/Double 20/);
});
