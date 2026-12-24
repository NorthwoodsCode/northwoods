import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../site/vendor/three.module.min.js';
import {seasons,seasonIndex,seasonalTree} from '../site/lib/seasons.js';
import {seasons as journeySeasons} from '../site/lib/journey.js';
import {conditions,cycle,forecast,waitUntil,winterTime} from '../site/lib/winter.js';
import {startExplore,advanceExplore,progress,resumeExplore} from '../site/lib/roam.js';
import {surface} from '../site/lib/free-ride.js';
import {illuminate,shadowRay} from '../site/lib/winter-light.js';
import {woodsLight} from '../site/lib/moonlight.js';
import {snowfall} from '../site/lib/snowfall.js';

test('manual seasons share Journey indices and the calendar follows Wisconsin midnight',()=>{
  assert.deepEqual(seasons.map(({id})=>seasonIndex(id)),[0,1,2,3]);
  assert.deepEqual(journeySeasons,['Winter','Spring','Summer','Autumn']);
  for(const key of [null,'snow','__proto__',23])assert.equal(seasonIndex(key),0);
  for(const [date,n] of [['03-01T06',1],['06-01T05',2],['09-01T05',3],['12-01T06',0]]){
    const midnight=new Date('2026-'+date+':00:00Z');
    assert.equal(seasonIndex('auto',midnight),n);
    assert.equal(seasonIndex('auto',new Date(midnight-1)),(n+3)%4);
  }
});

test('each forecast matches the actual sky, including after a day or cycle boundary',()=>{
  const s=startExplore();
  for(const [i,profile] of seasons.entries()){
    s.season=i;
    for(const minutes of [0,330,570,720,1430,cycle-1]){
      const next=forecast(minutes,i);
      assert.equal(next.find(p=>p.name==='Dawn').at%1440,profile.dawn);
      assert.equal(next.find(p=>p.name==='Dusk').at%1440,profile.dusk);
      for(const event of next){
        winterTime(s,minutes);
        assert.ok(waitUntil(s,event.at));
        assert.equal(s.sky.label,event.label);
        assert.equal(s.season,i);
      }
    }
    assert.equal(conditions(570,{},i).label,['Squall','Showers','Thunderstorm','Rain'][i]);
    assert.equal(conditions(720,{},i).label,'Clear');
    assert.ok(conditions(720,{},i).sunY>.4);
    assert.ok(shadowRay(profile.dawn+90,i).x>0);
  }
  assert.equal(conditions(360,{},1).mist,1);
  assert.equal(conditions(405,{},3).mist,1);
  assert.equal(conditions(1140,{},2).day,1);
  assert.equal(conditions(1140).day,0);
});

test('switching scenery preserves the trail and vehicles and keeps the same crossings',()=>{
  const s=startExplore();
  s.works.cash=250;s.x=9;s.z=-158;
  const before=JSON.stringify(progress(s)),lake=surface(s);
  for(const i of [1,2,3,0]){
    s.season=i;winterTime(s,s.minutes);
    assert.equal(surface(s),lake);
    assert.equal(JSON.stringify(progress(s)),before);
    const saved=resumeExplore(JSON.parse(before));
    assert.equal(saved.works.cash,250);
    assert.equal(saved.sleds.length,s.sleds.length);
  }
  const p={x:2,z:24,r:.4,h:8,type:4,tree:true};
  assert.equal(seasonalTree(p,0),p);
  assert.deepEqual(seasonalTree(p,3),{...p,kind:'maple'});
  assert.equal(seasonalTree({...p,kind:'cedar'},2).kind,'cedar');
});

test('summer rain, spring petals and fall leaves reset cleanly for winter, reduced motion and arcade',()=>{
  const s=startExplore(),light=woodsLight(),u=light.uniforms;
  const particles=snowfall(new Group(),true);
  for(const i of [1,2,3,0]){
    s.season=i;winterTime(s,570);
    advanceExplore(s,{},.1);
    assert.equal(s.sky.rain,i?1:0);
    assert.equal(s.sky.snow,i?0:1);
    illuminate(u,s,false);light.landscape(s.props,0,0,s.minutes);
    assert.equal(u.season.value,i);assert.equal(u.climate.value.z,1);
    particles.draw(s,false,720);
    assert.equal(particles.mesh.material.uniforms.mode.value,i?4:0);
    winterTime(s,720);particles.draw(s,false,720);
    assert.equal(particles.mesh.material.uniforms.mode.value,i);
    particles.draw(s,true,720);assert.equal(particles.mesh.visible,false);
    light.landscape(null);assert.equal(u.season.value,0);
  }
  light.dispose();
});
