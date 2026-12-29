import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,fireExplore,aimAt,objective,destination,
  progress,resumeExplore,prompt,streamValley,travelToTown} from '../site/lib/roam.js';
import {distance,ground,den,shoreDistance} from '../site/lib/region.js';
import {towns,levers,gates,clues,cracks,pumps,pawTrail,conover,border} from '../site/lib/lakeland.js';
import {scentTrail,clearStep} from '../site/lib/navigation.js';
import {onThinIce} from '../site/lib/travel.js';
import {finished,completed} from '../site/lib/expeditions.js';
import {badges,changeDen,denStyle,logPhoto} from '../site/lib/journal.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';
import {roamCamera} from '../site/lib/valley.js';
import {framedAnimal} from '../site/lib/woodland.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function hike(s,p,stop=2.6){
  for(let j=0;j<1650&&distance(s,p)>stop;j++){
    const next=scentTrail(s,p).find(v=>distance(s,v)>2.4)??p;
    s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
    advanceExplore(s,{forward:1,sprint:distance(s,p)>8},.1);
  }
  advanceExplore(s,{},.6);
  assert.ok(distance(s,p)<stop+.8,'Stuck near '+s.x+', '+s.z+' going to '+p.x+', '+p.z);
}
function interact(s,label){
  assert.equal(prompt(s),label);
  action(s,'interact');
}
function shoot(s,p,weapon=p.weapon){
  s.yaw=Math.atan2(p.x-s.x,s.z-p.z);s.weapon=weapon;
  assert.equal(aimAt(s).lock,p);
  fireExplore(s);advanceExplore(s,{},1.55);
  assert.equal(p.broken,p.weapon===weapon);
}

test('walk from Wausau through all five towns with no teleport, including a real bear sight line',()=>{
  let s=startExplore();
  s.book.track='hodag';
  for(const [i,p] of clues.entries()){
    assert.equal(destination(s),p);
    hike(s,p);
    if(i===0)interact(s,'Read claw marks');
    if(i===1)interact(s,'Examine gear');
    if(i===2)action(s,'howl');
    s=reload(s);
    assert.equal(s.trips.hodag,i+1);
  }
  assert.equal(destination(s),null);
  s.book.track='iceRun';
  for(const [i,p] of gates.entries()){
    assert.equal(destination(s),p);
    assert.ok(shoreDistance(p.x,p.z)<0);
    hike(s,p,.9);s=reload(s);
    assert.equal(s.trips.iceRun,i+1);
  }
  s.book.track='tracker';
  for(const p of pawTrail){
    assert.equal(destination(s),p);hike(s,p,2.2);interact(s,'Read tracks');
  }
  s=reload(s);
  const bear=destination(s);
  assert.ok(bear.reserve);
  hike(s,bear,10);
  // A prior bear portrait from the valley must not block this challenge.
  logPhoto(s,s.animals.find(p=>p.species==='Bear'&&!p.reserve));
  assert.ok(!finished(s,'tracker'));
  s.lens=true;
  s.yaw=Math.atan2(bear.x-s.x,s.z-bear.z);
  s.pitch=Math.atan2(ground(s.x,s.z)+.47-ground(bear.x,bear.z),distance(s,bear));
  const cam=new PerspectiveCamera();cam.aspect=16/9;roamCamera(cam,s,true);
  const subject=framedAnimal(s,cam.position,(x,y,z)=>new Vector3(x,y,z).project(cam));
  assert.equal(subject,bear);
  logPhoto(s,subject);s=reload(s);
  assert.ok(finished(s,'tracker'));
  s.book.track='rail';
  for(const i of [0,2]){
    hike(s,levers[i],2.4);interact(s,'Pull switch '+(i+1));
    s=reload(s);
  }
  assert.equal(s.trips.rail,7);assert.equal(s.book.track,null);
  s.book.track='lights';
  for(const [i,p] of pumps.entries()){
    const target=destination(s);
    assert.equal(target.x,p.x);
    hike(s,p,3.6);
    if(!i)shoot(s,target,0);
    shoot(s,target);
    s=reload(s);
  }
  assert.equal(destination(s),border);
  hike(s,border);interact(s,'Start beacon');
  s=reload(s);
  assert.equal(completed(s),5);
  assert.ok(badges(s).includes('Five towns'));
  assert.equal(destination(s),null);
  changeDen(s);assert.equal(denStyle(reload(s)).theme,'Borealis');
  assert.equal(s.trips.visited.length,5);
  for(const p of [...towns,den]){
    assert.ok(travelToTown(s,p));
    assert.ok(clearStep(s,s.x,s.z));
    assert.ok(distance(s,p)<8);
  }
});

test('out of order actions, unvisited travel and invalid saves cannot grant progress',()=>{
  const s=startExplore();
  assert.equal(travelToTown(s,conover),false);
  Object.assign(s,{x:gates[3].x,z:gates[3].z});streamValley(s);
  advanceExplore(s,{},.2);assert.equal(s.trips.iceRun,0);
  s.relay.lake=true;
  Object.assign(s,cracks[0]);assert.ok(onThinIce(s));
  Object.assign(s,{x:border.x,z:border.z});streamValley(s);
  action(s,'interact');assert.equal(s.trips.lights,0);
  const save=progress(s);
  save.journal.trips={hodag:4,iceRun:-1,rail:'7',lights:1,tracker:9,visited:['invalid','rail','rail']};
  const sane=resumeExplore(save);
  assert.equal(completed(sane),0);
  assert.deepEqual(sane.trips.visited,['rail']);
  sane.stage=2;assert.equal(travelToTown(sane,conover),false);
  sane.stage=3;
  assert.ok(travelToTown(sane,conover));
  assert.equal(destination(sane),null);
  sane.book.track=conover.id;
  assert.ok(travelToTown(sane,conover));
  assert.equal(sane.book.track,conover.id);
  assert.ok(distance(sane,sane.companion)<3);
  assert.ok(clearStep(sane,sane.companion.x,sane.companion.z));
  sane.vertical=1;assert.equal(travelToTown(sane,den),false);
  delete save.journal.trips;
  save.journal.track='north';save.journal.stamps=3;
  assert.match(objective(resumeExplore(save)),/Minocqua/);
});

test('Conover compass solves every signal combination even after reloading',()=>{
  for(let bits=0;bits<7;bits++){
    let s=startExplore();
    s.trips.rail=bits;s.book.track='rail';
    const seen=new Set();
    while(!finished(s,'rail')){
      assert.ok(!seen.has(s.trips.rail)&&seen.size<3);
      seen.add(s.trips.rail);
      const target=destination(s);
      assert.ok(levers.includes(target));
      Object.assign(s,{x:target.x,z:target.z+2});streamValley(s);
      interact(s,'Pull switch '+(1+levers.indexOf(target)));
      s=reload(s);
    }
    assert.equal(s.book.track,null);
  }
});
