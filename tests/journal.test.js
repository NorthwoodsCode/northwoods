import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,fireExplore,aimAt,objective,destination,
  progress,resumeExplore,prompt,streamValley} from '../site/lib/roam.js';
import {distance,ground,terrainHeight,prison,regionAt} from '../site/lib/region.js';
import {scentTrail,clearStep} from '../site/lib/navigation.js';
import {northRoute,crossings,deckY,bottom,summit,cache,wreck,woodStand} from '../site/lib/waystations.js';
import {jobs,earned,jobGoal,changeDen,denStyle,badges,scentDuration,logPhoto,species} from '../site/lib/journal.js';
import {framedAnimal} from '../site/lib/woodland.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';
import {roamCamera} from '../site/lib/valley.js';
import {roomDoors} from '../site/lib/patrol.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function at(p,dx=0,dz=0){
  const s=startExplore();
  s.x=p.x+dx;s.z=p.z+dz;streamValley(s);
  return s;
}
function hike(s,goal,reach=3){
  for(let j=0;j<1100&&distance(s,goal)>reach;j++){
    const point=scentTrail(s,goal).find(p=>distance(s,p)>2.4)??goal;
    s.yaw=Math.atan2(point.x-s.x,s.z-point.z);
    advanceExplore(s,{forward:1,sprint:distance(s,goal)>7},.1);
  }
  advanceExplore(s,{},.55);
  assert.ok(distance(s,goal)<reach+1,'Stuck near '+s.x+', '+s.z+' going to '+JSON.stringify(goal));
}
function interact(s,label){
  assert.equal(prompt(s),label);
  action(s,'interact');
}
function shot(s,p,weapon=p.weapon){
  s.yaw=Math.atan2(p.x-s.x,s.z-p.z);s.weapon=weapon;
  assert.equal(aimAt(s).lock,p);
  fireExplore(s);advanceExplore(s,{},1.5);
  assert.equal(p.broken,weapon===p.weapon);
}

test('US 51 can be walked from spawn, stamped in order, paused and resumed',()=>{
  const stray=at(northRoute[1]);
  action(stray,'interact');assert.equal(stray.book.stamps,0);
  let s=startExplore();
  s.book.track='north';
  for(const [i,post] of northRoute.entries()){
    assert.equal(destination(s),post);
    hike(s,post);
    assert.equal(regionAt(s),post.name);
    interact(s,'Stamp journal');
    action(s,'interact');
    s=reload(s);
    assert.equal(s.book.stamps,i+1);
  }
  assert.equal(s.book.track,null);
  assert.equal(destination(s),prison);
  assert.ok(badges(s).includes('Northbound'));
  changeDen(s);assert.equal(denStyle(reload(s)).theme,'North Star');
  changeDen(s);assert.equal(denStyle(s),undefined);
});

test('both bridge decks are walkable above the river and power the laser upgrade',()=>{
  let s=at(crossings[0],24);
  s.book.track='river';
  for(const [i,p] of crossings.entries()){
    assert.equal(ground(p.x,p.z),deckY);
    assert.ok(terrainHeight(p.x,p.z)<deckY);
    assert.ok(!clearStep(s,p.x,p.z-3));
    assert.ok(clearStep(s,p.x,p.z));
    hike(s,{x:p.x+8,z:p.z},1.6);
    shot(s,s.field[2+i]);
    hike(s,{x:p.x-24,z:p.z},2);
    s=reload(s);
  }
  assert.ok(earned(s,'river'));assert.equal(s.book.track,null);
  const start=at({x:0,z:18});
  assert.equal(aimAt(start).lock,null);
  start.weapon=0;start.field[2].broken=start.field[3].broken=true;
  assert.equal(aimAt(start).lock,start.targets[0]);
});

test('the fox waits at trail bends and leads to a persistent mainspring',()=>{
  let s=startExplore();s.book.track='fox';
  assert.equal(scentDuration(s),5);
  for(let i=0;i<180&&s.book.fox!==3;i++){
    const p=jobGoal(s);
    s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
    advanceExplore(s,{forward:distance(s,p)>2?1:0},.1);
  }
  assert.equal(s.book.fox,3);
  s=reload(s);assert.equal(jobGoal(s),cache);
  hike(s,cache);interact(s,'Open cache');
  assert.equal(scentDuration(reload(s)),9);
  assert.ok(earned(s,'fox'));assert.equal(s.book.track,null);
});

test('fireballs ignite the two camps, restore stamina and reduce weapon heat',()=>{
  let s=startExplore();s.book.track='hearth';
  const fresh=startExplore();fireExplore(fresh);
  for(let i=0;i<2;i++){
    const camp=jobGoal(s);
    hike(s,{x:camp.x,z:camp.z+4},1.6);
    if(!i)shot(s,camp,0);
    shot(s,camp);
    hike(s,camp,2.9);s.stamina=0;s.tired=true;
    interact(s,'Warm up');assert.equal(s.stamina,1);assert.equal(s.tired,false);
    s=reload(s);
  }
  assert.ok(earned(s,'hearth'));fireExplore(s);
  assert.equal(s.heat,fresh.heat*.7);
});

test('the Spruce firewood rack leaves the fire, door and stove accessible',()=>{
  const s=at(woodStand,0,4);
  assert.ok(!clearStep(s,woodStand.x,woodStand.z));
  shot(s,s.field[0]);
  hike(s,roomDoors[0],1.1);
  interact(s,'Enter cabin');
  advanceExplore(s,{forward:1},1.5);
  s.pack.warmth=.25;interact(s,'Rest at stove');
  assert.equal(s.pack.warmth,1);
  advanceExplore(s,{forward:-1},2);
  interact(s,'Go outside');
  assert.ok(clearStep(s,s.x,s.z));
});

test('the lift requires a salvaged belt and carries the reunited pack both ways',()=>{
  let s=at(wreck,0,3.5);
  s.book.track='lift';
  assert.equal(prompt(s),'');
  shot(s,s.field[4]);
  s=reload(s);assert.match(objective(s),/Salvage/);
  interact(s,'Take drive belt');
  s=reload(s);assert.equal(destination(s),bottom);
  hike(s,bottom);
  interact(s,'Start chairlift');assert.ok(earned(s,'lift'));
  s.stage=2;
  assert.equal(prompt(s),'');
  s.stage=3;
  interact(s,'Lift to crest');
  assert.ok(distance(s,summit)<6&&distance(s,s.companion)<3);
  assert.ok(clearStep(s,s.x,s.z));
  s=reload(s);
  hike(s,summit);interact(s,'Lift to base');
  assert.ok(distance(s,bottom)<6&&distance(s,s.companion)<3);
  assert.ok(clearStep(s,s.x,s.z));
});

test('photo challenge checks camera projection, range and obstruction, then logs each species once',()=>{
  let s=startExplore();s.book.track='album';
  const cam=new PerspectiveCamera();cam.aspect=16/9;
  const framed=()=>{
    roamCamera(cam,s,true);
    return framedAnimal(s,cam.position,(x,y,z)=>new Vector3(x,y,z).project(cam));
  };
  const deer=framed();
  assert.equal(deer,s.deer[0]);
  s.lens=true;assert.equal(framed(),null);
  s.yaw=Math.atan2(deer.x-s.x,s.z-deer.z);
  assert.equal(framed(),deer);
  s.solids.push({x:6,z:17,w:3,d:2,h:20,y:0});assert.equal(framed(),null);
  assert.equal(framedAnimal(s,{x:400,y:25,z:400},()=>({x:0,y:0,z:0})),null);
  logPhoto(s,deer);logPhoto(s,deer);assert.deepEqual(s.book.photos,['Deer']);
  s=reload(s);
  for(const name of species.slice(1)){
    const p=s.animals.find(a=>a.species===name);
    logPhoto(s,p);
  }
  assert.equal(s.book.track,null);assert.equal(jobGoal(s,'album'),null);
  assert.ok(badges(reload(s)).includes('Naturalist'));
});

test('old saves and inconsistent journal entries cannot grant unearned equipment',()=>{
  const data=progress(startExplore());
  delete data.journal;
  assert.deepEqual(resumeExplore(data).book,startExplore().book);
  data.journal={hits:[1,false],photos:['Fox','Fox','Cat'],belt:true,lift:true,stamps:999,theme:'lift',track:'ghost',cache:true};
  const s=resumeExplore(data);
  assert.deepEqual(s.book.photos,['Fox']);
  assert.ok(jobs.every(j=>!earned(s,j.id)));
  assert.equal(s.book.track,null);assert.equal(denStyle(s),undefined);
});
