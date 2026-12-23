import test from 'node:test';
import assert from 'node:assert/strict';
import {action,advanceExplore,destination,objective,progress,prompt,resumeExplore,startExplore,streamValley,travelToTown} from '../site/lib/roam.js';
import {campCenter,deerCamp,hatley} from '../site/lib/roads.js';
import {campBuildings,campStep,campStories,currentScene,hunterPosition,hunters,loadCamp} from '../site/lib/deer-camp.js';
import {campAnimals,campScene} from '../site/lib/camp-art.js';
import {clearStep} from '../site/lib/navigation.js';
import {distance,regionAt} from '../site/lib/region.js';
import {gpsPath} from '../site/lib/gps.js';
import {chatterStep} from '../site/lib/chatter.js';

const save=s=>JSON.parse(JSON.stringify(progress(s)));
const reload=s=>resumeExplore(save(s));
function move(s,p){
  s.x=p.x;s.z=p.z;streamValley(s);
}
function arrive(){
  const s=startExplore();
  assert.equal(travelToTown(s,deerCamp),true);
  return s;
}
function tick(s,dt){
  s.time+=dt;chatterStep(s);
}
function walkToCue(s){
  const p=destination(s);
  assert.ok(clearStep(s,p.x,p.z),objective(s));
  const path=gpsPath(s,p);
  assert.ok(distance(path.at(-1)??s,p)<2,objective(s));
  move(s,p);
}

test('Hatley camp connects to WIS 29 with clear travel, vehicle bays and no displaced survey herds',()=>{
  const s=arrive();
  assert.equal(regionAt(s),deerCamp.name);
  assert.equal(s.waypoint,deerCamp);
  assert.ok(clearStep(s,s.x,s.z));
  for(let z=hatley.z;z>=deerCamp.z;z-=.4)assert.ok(clearStep(s,campCenter.x,z,2.5));
  for(const p of Object.values(campBuildings))assert.equal(clearStep(s,p.x,p.z),false);
  const parked=s.sleds.filter(o=>distance(o,campCenter)<22);
  assert.deepEqual(parked.map(o=>o.type),['pickup','atv']);
  assert.equal(s.deer.length,24);
  assert.equal(s.sightings.size,0);
  for(const blocked of [{stage:2},{room:{}},{boss:{}},{sled:parked[0]},{lift:1},{shots:[{done:false}]}]){
    assert.equal(travelToTown(Object.assign(startExplore(),blocked),deerCamp),false);
  }
});

test('each shuffled scene has two reachable steps, survives a reload and pays once',()=>{
  let s=arrive();
  const start=s.outfit.xp;
  const seen=new Set();
  for(let i=0;i<campStories.length;i++){
    const p=currentScene(s);
    assert.ok(!seen.has(p.id));seen.add(p.id);
    walkToCue(s);
    assert.equal(prompt(s),p.ask);
    action(s,'interact');
    assert.equal(s.chatter.caption.who,hunters[p.host].name);
    assert.equal(s.chatter.caption.line,p.setup);
    action(s,'interact');assert.equal(s.deerCamp.done.size,i);
    s=reload(s);
    assert.ok(s.deerCamp.started);
    assert.equal(currentScene(s),p);assert.equal(s.waypoint,deerCamp);
    walkToCue(s);
    assert.equal(prompt(s),p.act);
    action(s,'interact');
    assert.ok(s.chatter.caption.line.includes(p.end));
    assert.equal(s.deerCamp.done.size,i+1);
    assert.equal(s.outfit.xp,start+3*(i+1));
    action(s,'interact');
    tick(s,7);
    assert.equal(s.chatter.caption?.line,p.aside);
    assert.equal(s.chatter.caption.channel,'timber');
    tick(s,7);
  }
  assert.equal(seen.size,10);assert.equal(s.waypoint,null);
  assert.equal(currentScene(reload(s)),undefined);
  assert.equal(s.sightings.size,0);
  assert.equal(s.stories.done.size,0);
});

test('a howl wakes Dale only after checking the snoring at his stand',()=>{
  const s=arrive();
  s.deerCamp.order.sort((a,b)=>Number(b==='sleep')-Number(a==='sleep'));
  walkToCue(s);
  action(s,'howl');
  assert.equal(s.deerCamp.started,false);
  action(s,'interact');
  tick(s,3);
  move(s,deerCamp);
  action(s,'howl');
  assert.equal(s.deerCamp.done.size,0);
  tick(s,3);
  walkToCue(s);
  action(s,'howl');
  assert.deepEqual([...s.deerCamp.done],['sleep']);
  assert.equal(s.chatter.caption.who,'Dale Kowalski');
  tick(s,6);
  assert.equal(s.chatter.caption.who,'Timber');
});

test('six individual hunters rotate lines across visits with automatic captions disabled',()=>{
  const s=arrive();
  const lines=campStories.flatMap(p=>[p.setup,p.end,p.aside]);
  s.chatter.ambient=s.chatter.timber=s.chatter.scanner=false;
  s.deerCamp.done=new Set(s.deerCamp.order);
  assert.equal(Object.keys(hunters).length,6);
  for(const [key,hunter] of Object.entries(hunters)){
    const p=hunterPosition(s,key,s.time);
    move(s,{x:p.x,z:p.z+(key==='dale'?2.2:0)});
    assert.ok(clearStep(s,s.x,s.z),key);
    assert.match(prompt(s),/^Talk to /);
    action(s,'interact');
    assert.equal(s.chatter.caption.who,hunter.name);
    assert.equal(s.chatter.caption.line,hunter.lines[0]);
    const again=reload(s);
    action(again,'interact');
    assert.equal(again.chatter.caption.line,hunter.lines[1]);
    tick(s,9);lines.push(...hunter.lines);
  }
  assert.ok(lines.length>=40);
  assert.equal(new Set(lines).size,lines.length);
});

test('camp chatter respects the scanner, neighbors, Timber, and the escort',()=>{
  const s=arrive();
  move(s,{x:campCenter.x,z:hatley.z});
  s.time=7;s.chatter.scanner=false;
  campStep(s);assert.equal(s.chatter.caption,null);
  s.chatter.scanner=true;campStep(s);
  assert.equal(s.chatter.caption.channel,'scanner');
  tick(s,20);
  const key=currentScene(s).host==='chad'?'barb':'chad';
  move(s,hunterPosition(s,key,s.time));
  s.chatter.ambient=false;campStep(s);assert.equal(s.chatter.caption,null);
  s.chatter.ambient=true;campStep(s);
  assert.equal(s.chatter.caption.channel,'ambient');
  s.chatter.timber=false;
  move(s,destination(s));action(s,'interact');tick(s,2);
  move(s,destination(s));action(s,'interact');tick(s,6);
  assert.ok(!s.chatter.history.some(item=>item.who==='Timber'));
  s.stage=2;s.time+=4;
  assert.doesNotMatch(prompt(s),/^Talk to /);
});

test('every stage fits the shared rendering budgets, including still poses and animal cameos',()=>{
  const s=arrive();
  for(const p of campStories){
    loadCamp(s,null,()=>0);
    s.deerCamp.order.sort((a,b)=>Number(b===p.id)-Number(a===p.id));
    s.time=10;
    for(const age of [-1,1,5]){
      if(age>=0)Object.assign(s.deerCamp,{ending:p,endedAt:s.time-age});
      for(const t of [s.time,0]){
        let boxes=0,rounds=0,windows=0,bulbs=0;
        campScene(s,t,()=>{},(x,y,z,w,h,d,color,round,yaw,roll,pitch,lit)=>{
          assert.ok([x,y,z,w,h,d,color,yaw,roll,pitch].every(Number.isFinite));
          assert.ok(w>0&&h>0&&d>0);
          if(lit)round?bulbs++:windows++;
          else round?rounds++:boxes++;
        },()=>{});
        assert.ok(boxes>100&&boxes<=512&&rounds<=256&&windows<=12&&bulbs<=48);
        const animals=campAnimals(s,t);
        assert.equal(animals.length,({bear:1,sleep:1,escape:2})[p.id]??0);
        for(const a of animals)assert.ok(!s.animals.includes(a)&&!s.deer.includes(a));
      }
    }
  }
});

test('legacy and invalid saves keep camp progress safe and resolve collisions',()=>{
  const data=save(startExplore());
  delete data.deerCamp;
  Object.assign(data,{x:campBuildings.lodge.x,z:campBuildings.lodge.z});
  const s=resumeExplore(data);
  assert.ok(clearStep(s,s.x,s.z));
  assert.equal(s.deerCamp.order.length,10);
  loadCamp(s,{order:['unknown'],done:['sleep','sleep','bad'],started:true,next:{ron:-2}});
  assert.deepEqual([...s.deerCamp.done],['sleep']);
  assert.equal(s.deerCamp.started,false);assert.equal(s.deerCamp.next.ron,0);
  const a=arrive(),truck=a.sleds.find(o=>o.home===deerCamp.name);
  truck.x=a.x;truck.z=a.z;truck.ridden=true;a.cx=null;
  travelToTown(a,deerCamp);
  assert.ok(clearStep(a,a.x,a.z));
  const back=reload(a);
  assert.ok(clearStep(back,back.x,back.z));
  advanceExplore(back,{},.2);
});
