import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,destination,streamValley,progress,resumeExplore} from '../site/lib/roam.js';
import {ground,regionAt,distance,shoreDistance,cellSize} from '../site/lib/region.js';
import {trails,birch,feeder,cedar,hardwood,pine,bog,farm,crag,bonusSpecies,forestProps} from '../site/lib/habitats.js';
import {clearStep,scentTrail} from '../site/lib/navigation.js';
import {species,jobGoal,earned,badges,logPhoto,photoCount,denStyle} from '../site/lib/journal.js';
import {framedAnimal,subjectHeight} from '../site/lib/woodland.js';
import {winterTime,forecast,waitUntil} from '../site/lib/winter.js';
import {visibleAnimal} from '../site/lib/sightings.js';
import {travel} from '../site/lib/travel.js';
import {patches,closest,collect,available} from '../site/lib/outfit.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';
import {roamCamera} from '../site/lib/valley.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function at(site,dx=0,dz=0){
  const s=startExplore();
  s.x=site.x+dx;s.z=site.z+dz;streamValley(s);
  return s;
}
const resident=(s,p)=>s.animals.find(a=>a.species===p.animal);

test('forest and wetland scenery survives tile eviction and reload in the 25-tile window',()=>{
  const s=startExplore(),seen=new Set();
  for(const site of trails){
    s.x=site.x;s.z=site.z;streamValley(s);
    if(site!==feeder)assert.equal(regionAt(s),site.name);
    assert.equal(s.tiles.size,25);
    const before=[...s.tiles.values()];
    for(const tile of before)for(const p of [...tile.props,...tile.cover])seen.add(p.kind);
    s.x=380;s.z=-905;streamValley(s);
    assert.equal(s.tiles.size,25);
    assert.ok(![...s.tiles.values()].some(tile=>before.includes(tile)));
    s.x=site.x;s.z=site.z;streamValley(s);
    assert.deepEqual([...s.tiles.values()],before);
    assert.deepEqual([...reload(s).tiles.values()],before);
  }
  for(const k of ['oak','maple','leaves','cedar','tamarack','cattails','birch','pine','granite','sapling'])
    assert.ok(seen.has(k),k);
  const rows=at(pine).props.filter(p=>p.kind==='pine');
  assert.ok(rows.length>170);
  for(const p of rows)for(const coord of [p.x,p.z])
    assert.ok(Math.abs(coord*6/cellSize-Math.round(coord*6/cellSize-.5)-.5)<1e-9);
});

test('all wildlife pins restore and can be reached on foot from the den',()=>{
  for(const site of trails){
    const start=startExplore();start.waypoint=site;
    const s=reload(start);
    assert.equal(destination(s),site);
    for(let i=0;i<480&&distance(s,site)>3;i++){
      const next=scentTrail(s,site).find(p=>distance(s,p)>2.4)??site;
      s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
      advanceExplore(s,{forward:1,sprint:distance(s,site)>8},.1);
    }
    assert.ok(distance(s,site)<3.1,site.name);
    assert.equal(s.waypoint,null);
    assert.ok(clearStep(s,site.x,site.z));
    assert.equal(s.tiles.size,25);
  }
  for(const o of forestProps){
    const s=reload(at(o));
    assert.ok(clearStep(s,s.x,s.z),o.fixture);
  }
});

test('habitat forage appends to old saves and footing changes traction and speed',()=>{
  assert.equal(patches[86].x,390);
  for(const site of trails.filter(p=>p.forage)){
    const s=at(site),p=closest(s,site.forage[0]);
    assert.ok(p.patch>=87&&distance(p,site)<9);
    s.x=p.x;s.z=p.z;
    assert.ok(collect(s,p).startsWith('+2'));
    assert.equal(available(reload(s),p),false);
  }
  function brake(p){
    const s=at(p);s.vx=4;travel(s,{},.1);return s.vx;
  }
  assert.ok(brake(hardwood)<brake(birch));
  assert.ok(brake(crag)>brake(birch));
  function pace(p){
    const s=at(p),slope=(ground(s.x+2,s.z)-ground(s.x-2,s.z))/4;
    travel(s,{right:1},.1);
    return s.vx/(1-(slope>0?.44:.22)*slope);
  }
  assert.ok(pace(pine)>pace(birch)&&pace(cedar)<pace(birch)&&pace(bog)<pace(cedar));
});

test('woodpecker strikes, chickadees flit, grouse flush and turkeys move together',()=>{
  const s=at(birch,-23),bird=resident(s,birch);
  advanceExplore(s,{},.12);const atStart=bird.peck;
  assert.match(s.message,/red crest/);
  advanceExplore(s,{},.05);assert.notEqual(bird.peck,atStart);
  const woods=at(hardwood,0,7),grouse=resident(woods,hardwood);
  advanceExplore(woods,{},.1);assert.ok(grouse.buried);
  action(woods,'howl');advanceExplore(woods,{},.91);
  assert.ok(!grouse.buried&&grouse.lift>1&&woods.flush);
  advanceExplore(woods,{},3);assert.equal(grouse.lift,0);
  const close=at(hardwood);
  advanceExplore(close,{},1);assert.ok(resident(close,hardwood).flight);
  advanceExplore(close,{},4);assert.equal(resident(close,hardwood).lift,0);
  for(const site of [farm,feeder]){
    const s=at(site),group=s.animals.filter(p=>p.species===site.animal);
    assert.equal(group.length,site===farm?8:5);
    advanceExplore(s,{},.1);
    if(site===farm){
      const before=group.map(p=>p.x);
      advanceExplore(s,{},1);
      assert.ok(group.every((p,i)=>p.x>before[i]+.5));
    }else{
      const perched=new Set(),flying=new Set();
      for(let i=0;i<20;i++){
        advanceExplore(s,{},.2);
        for(const p of group)(p.wing>0?flying:perched).add(p);
      }
      assert.equal(flying.size,5);assert.equal(perched.size,5);
    }
  }
});

test('porcupine climbs, otter slides onto ice and coyote answers once at a distance',()=>{
  const s=at(cedar),climber=resident(s,cedar);
  advanceExplore(s,{},2.3);assert.ok(climber.lift>3);
  s.x+=16;advanceExplore(s,{},11);assert.equal(climber.lift,0);
  const marsh=at(bog),otter=resident(marsh,bog);
  assert.ok(ground(otter.x,otter.z)>1);
  advanceExplore(marsh,{},1.8);
  assert.ok(otter.slide&&shoreDistance(otter.x,otter.z)<0);
  advanceExplore(marsh,{},1.2);
  const x=otter.x;
  advanceExplore(marsh,{},.15);
  assert.ok(otter.x>x&&Math.sin(otter.heading)>0);
  advanceExplore(marsh,{},4.55);
  assert.ok(!otter.slide&&ground(otter.x,otter.z)>1);
  const ledge=at(crag,25),coyote=resident(ledge,crag);
  action(ledge,'howl');advanceExplore(ledge,{},.45);assert.equal(coyote.call,0);
  advanceExplore(ledge,{},.7);assert.equal(coyote.call,1);
  assert.match(ledge.message,/coyote answers/);
  const until=ledge.until;
  advanceExplore(ledge,{},2);assert.equal(coyote.call,0);assert.equal(ledge.until,until);
});

function frame(s,p){
  const camera=new PerspectiveCamera();camera.aspect=16/9;
  s.lens=true;s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
  s.pitch=Math.atan2(ground(s.x,s.z)+1.45-ground(p.x,p.z)-subjectHeight(p),distance(s,p));
  assert.ok(s.pitch>=-.96&&s.pitch<=.92);
  roamCamera(camera,s,true);
  return framedAnimal(s,camera.position,(x,y,z)=>new Vector3(x,y,z).project(camera));
}

test('all eight bonus portraits can be framed through the wildlife lens, fisher only at night',()=>{
  for(const site of trails){
    const s=site===bog?at(site,4,1):at(site,0,3);
    const p=resident(s,site);
    if(site===pine){
      winterTime(s,720);
      assert.equal(visibleAnimal(s,p),false);assert.notEqual(frame(s,p),p);
      assert.ok(waitUntil(s,forecast(s.minutes).find(t=>t.name==='Night').at));
      assert.ok(visibleAnimal(s,p));
    }
    advanceExplore(s,{},.86);
    assert.equal(frame(s,p)?.species,site.animal);
    if(site===pine){
      winterTime(s,1380);assert.notEqual(frame(s,p),p);
      assert.equal(visibleAnimal(reload(s),p),false);
    }
  }
});

test('bonus photos can neither substitute for a Wild portrait nor revoke or repeat its reward',()=>{
  const s=at(birch);s.book.track='album';
  for(const name of species.slice(0,-1))logPhoto(s,{species:name});
  assert.match(logPhoto(s,resident(s,birch)),/Bonus 1/);
  assert.equal(s.book.photos.length,5);
  assert.equal(earned(s,'album'),false);
  assert.equal(jobGoal(reload(s)).species,'Bear');
  assert.equal(s.book.track,'album');
  assert.match(logPhoto(s,{species:'Bear'}),/Aurora/);
  assert.equal(s.book.track,null);
  s.book.theme='album';
  for(const name of bonusSpecies.slice(1))assert.match(logPhoto(s,{species:name}),/Bonus/);
  const data=progress(s);
  data.journal.photos.push('Coyote','Unknown');
  const back=resumeExplore(data);
  assert.equal(photoCount(back,bonusSpecies),8);
  assert.equal(back.book.photos.length,13);
  assert.ok(badges(back).includes('Naturalist'));
  assert.equal(denStyle(back).theme,'Aurora');
  assert.match(logPhoto(back,resident(back,birch)),/already logged/);
});
