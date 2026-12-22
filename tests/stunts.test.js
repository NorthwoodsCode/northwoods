import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,streamValley,action,advanceExplore,progress,resumeExplore,ground} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {badges} from '../site/lib/journal.js';
import {ramps} from '../site/lib/ramps.js';
import {chatterStep,stuntReaction} from '../site/lib/chatter.js';
import {loadStunts,airPose} from '../site/lib/stunts.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function drive(id,type,boost=true){
  const s=startExplore(),r=ramps.find(o=>o.id===id),p=s.sleds.find(o=>o.type===type);
  Object.assign(p,{x:r.x-r.dx*13,z:r.z-r.dz*13,heading:r.heading});
  mountSled(s,p);p.mount=1;s.cx=null;streamValley(s);
  if(boost)action(s,'boost');
  for(let i=0;i<120&&!p.flight;i++)advanceExplore(s,{forward:1},.04);
  assert.equal(p.flight?.ramp,r,type+' on '+id);
  return s;
}
function land(s){
  for(let i=0;i<240&&s.sled.flight;i++)advanceExplore(s,{forward:1},.04);
  assert.ok(!s.sled.flight);
}
test('six clear approaches, airborne travel and all completion badges survive saves',()=>{
  let score;
  for(const [i,type] of ['plow','boat','semi','utv','pickup','sled'].entries()){
    const s=drive(ramps[i].id,type),p=s.sled;
    if(score)s.stunts=score;
    const xp=s.outfit.xp,marks=s.snowTracks.length;
    advanceExplore(s,{},.25);
    assert.ok(p.flight.y>ground(s.x,s.z));assert.equal(s.snowTracks.length,marks);
    land(s);
    assert.ok(s.stunts.cleared.includes(ramps[i].id),type);
    assert.equal(s.outfit.xp,xp);
    score=reload(s).stunts;
    assert.deepEqual(score,s.stunts);
    if(i===5)for(const name of ['Hold My Brandy','Wisconsin Airlines','Municipal Misconduct','Freight Expectations','Frequent Flyer']){
      assert.ok(badges(s).includes(name),name);
    }
  }
});
test('a boosted straight approach leaves room for long wheelbases and fast downhill landings',()=>{
  for(const [id,type] of [['freight','plow'],['rib','pickup'],['rib','sedan'],['rib','suv']]){
    const s=drive(id,type);
    land(s);
    assert.deepEqual(s.stunts.cleared,[id],type);
  }
});
test('the original Conover side-by-side faces a reachable ramp',()=>{
  const s=startExplore(),p=s.sleds.find(o=>o.home==='Conover trail');
  mountSled(s,p);p.mount=1;s.cx=null;streamValley(s);
  action(s,'boost');
  advanceExplore(s,{forward:1},5);
  assert.deepEqual(s.stunts.cleared,['logs']);
});
test('boost extends travel, a roll finishes upright and airborne saves restore the approach',()=>{
  const slow=drive('lake','atv',false),fast=drive('lake','atv');
  const p=fast.sled;
  advanceExplore(fast,{right:1},.08);action(fast,'brake');
  advanceExplore(fast,{},.18);
  assert.ok(airPose(p,false).bank>1);
  assert.ok(airPose(p,true).bank<.35);
  action(fast,'swap');action(fast,'interact');assert.equal(fast.sled,p);
  const back=reload(fast);
  assert.equal(back.sled.home,p.home);assert.equal(back.z,p.anchor.z);
  assert.equal(back.pace,0);assert.ok(!back.sled.flight);
  land(fast);land(slow);
  assert.match(fast.message,/Barrel roll/);
  assert.ok(fast.z<slow.z-12);
});
test('a late flip crashes, tumbles, recovers and leaves repairable damage',()=>{
  const s=drive('den','suv',false),p=s.sled;
  s.stunts.streak=4;
  action(s,'brake');
  for(let i=0;i<70&&!p.flight?.crash;i++)advanceExplore(s,{},.02);
  assert.ok(p.flight?.crash);
  assert.ok(s.debris.some(d=>d.smash==='sparks'));
  assert.ok(badges(s).includes('Insurance Fraud'));
  assert.equal(s.stunts.cleared.length,0);
  land(s);
  assert.ok(Math.abs(p.z-p.anchor.z)<.01);assert.ok(p.damage>0);
  const back=reload(s);
  assert.equal(back.sled.damage,p.damage);
  action(back,'recover');assert.equal(back.sled.damage,0);
});
test('airborne vehicles clear low objects but cannot tunnel through a tall obstacle',()=>{
  for(const h of [1,30]){
    const s=drive('lake','sedan'),p=s.sled;
    s.structures.push({x:p.x,z:p.z-13,y:0,h,w:4,d:.1});s.cx=null;streamValley(s);
    land(s);
    assert.equal(s.stunts.streak,h===1?0:1);
  }
});
test('witnesses and scanner respect preferences, pending notices and cooldown',()=>{
  const s=drive('lake','pickup');
  s.people=[{name:'Lou',x:s.x,z:s.z}];s.time=22;
  stuntReaction(s,true,'lake',true);
  s.until=23;chatterStep(s);assert.equal(s.chatter.caption,null);
  s.time=24;chatterStep(s);
  assert.equal(s.chatter.caption.who,'Lou');
  assert.match(s.chatter.caption.line,/tire rotation/);
  stuntReaction(s,true,'lake',false);assert.equal(s.chatter.stunt,null);
  s.time=40;s.chatter.ambient=false;s.chatter.scanner=false;
  stuntReaction(s,false,'lake',false);assert.equal(s.chatter.stunt,null);
  s.chatter.scanner=true;stuntReaction(s,false,'lake',false);
  assert.equal(s.chatter.stunt.channel,'scanner');
});
test('old and malformed saves cannot introduce unknown badges or duplicate completions',()=>{
  assert.deepEqual(loadStunts({cleared:'den',earned:42,streak:-1}),loadStunts());
  assert.deepEqual(loadStunts({cleared:['den','den','no'],earned:['first','made-up'],streak:99}),
    {cleared:['den'],earned:['first'],streak:5});
});
