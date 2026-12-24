import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,progress,resumeExplore,streamValley} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {driftLabel} from '../site/lib/drift.js';
import {weakIce} from '../site/lib/travel.js';

const corner={forward:1,right:1,drift:true};
function rolling(type='pickup',speed=13,x=320,z=222){
  const s=startExplore(),p=s.sleds.find(p=>p.type===type);
  Object.assign(p,{x,z,heading:Math.PI/2});
  mountSled(s,p);p.mount=1;p.pace=Math.abs(speed);p.speed=speed;
  s.cx=null;streamValley(s);
  return s;
}
test('holding drift in a straight line, at rest or in reverse cannot start a slide',()=>{
  const s=rolling('pickup',0),p=s.sled;
  advanceExplore(s,{drift:true,right:1},.4);
  assert.equal(p.pace,0);assert.equal(driftLabel(p),'Reach 12 mph');
  advanceExplore(s,{...corner,forward:-1},.8);
  assert.ok(p.speed<0);assert.equal(driftLabel(p),'Drive forward');
  assert.ok(!p.drifting&&!p.slide);
  action(s,'brake');advanceExplore(s,{drift:true,forward:1},1.4);
  assert.ok(p.pace>8);assert.equal(driftLabel(p),'Steer to drift');
  assert.ok(!p.drifting&&!p.slide);
});
test('powered drift carries speed, follows the rear wheels and exits without a sudden change of course',()=>{
  for(const type of ['pickup','atv','sled','sedan']){
    const s=rolling(type),p=s.sled;
    advanceExplore(s,corner,1.2);
    assert.ok(p.speed>10&&p.slip<-.5&&p.slip>-.8,type);
    assert.ok(p.drifting&&p.slide.metres>9);
    assert.match(driftLabel(p),/° · \d+ m/);
    assert.ok(s.snowTracks.some(o=>o.skid>.7&&Math.abs(o.heading-p.heading)>.3));
    const course=p.heading+p.slip;
    advanceExplore(s,{forward:1},.2);
    assert.ok(!p.driftHeld&&!p.drifting);
    assert.ok(Math.abs(p.heading+p.slip-course)<.42,type);
    assert.ok(p.slip<-.09&&p.slip>-.4);
    advanceExplore(s,{forward:1},.45);
    assert.ok(Math.abs(p.slip)<.03);assert.match(driftLabel(p),/^Drift \d+ m$/);
    advanceExplore(s,{},1.3);assert.equal(driftLabel(p),undefined);
  }
});
test('countersteering catches the tail and links a second bend without resetting distance',()=>{
  const s=rolling(),p=s.sled;
  advanceExplore(s,corner,1.2);
  const start=p.slide.metres;
  advanceExplore(s,{...corner,right:-1},.3);
  assert.ok(Math.abs(p.slip)<.12);
  advanceExplore(s,{...corner,right:-1},.46);
  assert.ok(p.slip>.5&&p.slide.metres>start+6);
  assert.ok(s.yaw>p.heading);
});
test('holding the stick diagonally sustains the slide, lifting off slows it, ice takes longer to grip',()=>{
  const touch=rolling(),coast=rolling(),road=rolling(),ice=rolling('pickup',13,0,-75);
  advanceExplore(touch,{drift:true,right:Math.SQRT1_2,forward:Math.SQRT1_2},1.2);
  advanceExplore(coast,{drift:true,right:1},1.2);
  assert.ok(touch.sled.speed>13&&coast.sled.speed<9);
  assert.ok(touch.sled.slip<-.38);
  for(const s of [road,ice])advanceExplore(s,corner,1.2);
  assert.equal(ice.sled.surface.name,'Lake ice');
  assert.ok(ice.sled.slip<road.sled.slip-.08);
  for(const s of [road,ice])advanceExplore(s,{},.25);
  assert.ok(ice.sled.slip<road.sled.slip-.1);
});
test('boost cuts out on entry and stopping, recovering, dismounting and reloading clear the slide',()=>{
  for(const key of ['brake','recover','interact','reload']){
    const s=rolling(),p=s.sled;
    action(s,'boost');advanceExplore(s,{},.1);
    assert.ok(p.boost);
    advanceExplore(s,corner,.7);
    assert.ok(p.slide.metres>4&&!p.boost&&p.recharge);
    if(key==='reload'){
      const back=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
      assert.equal(back.sled.type,'pickup');assert.ok(!back.sled.slide&&!back.sled.drifting&&!back.sled.pace);
    }else{
      action(s,key);
      assert.ok(!p.slide&&!p.driftHeld&&!p.drifting&&!p.pace,key);
    }
  }
});
test('aircraft, rails, thin ice and vehicles with dedicated equipment keep their original controls',()=>{
  for(const type of ['plane','heli','train','tow','plow','cruiser']){
    const s=rolling(type,8,310,type==='train'?242:224);
    advanceExplore(s,corner,.35);
    assert.ok(!s.sled.drifting&&!s.sled.driftHeld&&!s.sled.slide,type);
  }
  const s=rolling('pickup',8,weakIce[0].x,weakIce[0].z);
  advanceExplore(s,corner,.1);assert.equal(s.sled.surface.name,'Thin ice');
  assert.ok(!s.sled.drifting&&s.sled.speed<=5);
});
