import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera} from '../site/vendor/three.module.min.js';
import {startExplore,advanceExplore,streamValley,progress,resumeExplore,travelToTown} from '../site/lib/roam.js';
import {ghostStep,ghostChance,visibleGhost} from '../site/lib/ghosts.js';
import {ghostOpacity,haunting} from '../site/lib/ghost-art.js';
import {ghostLines} from '../site/lib/ghost-lines.js';
import {chatterStep} from '../site/lib/chatter.js';
import {walkTown} from '../site/lib/traffic.js';
import {distance,ground,den,mountain} from '../site/lib/region.js';
import {stewart} from '../site/lib/downtown.js';
import {clearStep} from '../site/lib/navigation.js';
import {winterTime,waitUntil} from '../site/lib/winter.js';
import {sledTrails} from '../site/lib/sled-trails.js';

function visit(x=196,z=-336,yaw=Math.PI/2){
  const s=startExplore();
  Object.assign(s,{x,z,yaw,heading:yaw});
  streamValley(s);winterTime(s,1440);
  return s;
}
function encounter(s,roll=.25,reduce=false){
  const random=()=>roll;
  ghostStep(s,.01,reduce,random);
  s.time=12;ghostStep(s,1.5,reduce,random);
  return s.ghosts.active[0];
}
function trail(roll,sled=false,aurora=0){
  const path=sledTrails[0].points,a=path[24],b=path[26];
  const s=visit(a.x,a.z,Math.atan2(b.x-a.x,a.z-b.z));
  if(sled)s.sled={type:'sled',speed:0};
  s.sky.aurora=aurora;
  encounter(s,roll);
  return s;
}

test('six Wausau routes float above their surfaces, pass through scenery and leave no obstacles',()=>{
  for(const [kind,x,z] of [['usher',196,-336],['skater',176,-334],['keeper',29,-362],
    ['pedestrian',150,-322],['angler',9,-150],['angler',-32,-94],['skier',mountain.x+2,mountain.z]]){
    const s=visit(x,z),solids=s.solids.slice();
    s.waypoint=den;
    const p=encounter(s);
    assert.equal(p.kind,kind);
    assert.ok(p.duration>=12&&p.duration<=30);
    assert.ok(p.alpha>.9&&p.y>ground(p.x,p.z));
    assert.ok(clearStep(s,p.x,p.z));
    const from={x:p.x,z:p.z};
    for(let i=0;i<20;i++)ghostStep(s,.12,false);
    assert.equal(p.trail.length,9);
    assert.ok(distance(p,from)>.25);
    ghostStep(s,p.duration-p.age-.5,false);
    assert.ok(p.alpha>0&&p.alpha<.25);
    if(kind==='usher'||kind==='pedestrian')assert.ok(!clearStep(s,p.x,p.z));
    ghostStep(s,.6,false);
    assert.equal(s.ghosts.active.length,0);
    assert.deepEqual(s.solids,solids);
    assert.equal(s.waypoint,den);
  }
});

test('time of day, storms, distance, cap and cooldown control appearances',()=>{
  const odds=[720,990,1320,1440].map(ghostChance);
  assert.ok(odds[0]<.02&&odds[0]<odds[1]&&odds[1]<odds[2]&&odds[2]<odds[3]);
  const noon=visit();winterTime(noon,720);assert.equal(encounter(noon),undefined);
  const squall=visit();squall.sky.storm=1;assert.equal(encounter(squall),undefined);
  const s=visit(176,-334);
  encounter(s,.8);
  for(let i=0;i<3;i++){s.time+=4;ghostStep(s,4,false,()=>.8);}
  assert.deepEqual(s.ghosts.active.map(p=>p.kind),['skater','usher','pedestrian']);
  s.x+=90;ghostStep(s,.1,false);
  assert.equal(s.ghosts.active.length,0);
  s.x-=90;s.time+=6;ghostStep(s,.1,false);
  assert.equal(s.ghosts.active.length,0);
  s.time+=70;ghostStep(s,.1,false,()=>.8);
  assert.equal(s.ghosts.active.length,1);
});

test('forest clearings support six distinct encounters, aurora wolves and snowmobile-only riders',()=>{
  for(const [roll,kind] of [[.05,'lumberjack'],[.25,'hiker'],[.45,'watcher'],[.65,'apparition'],[.95,'wolf']]){
    const s=trail(roll),p=visibleGhost(s);
    assert.equal(p.kind,kind);
    if(kind==='hiker'||kind==='watcher'){
      s.x=p.x+2;s.z=p.z;ghostStep(s,.01,false);ghostStep(s,1.5,false);
      assert.equal(s.ghosts.active.length,0);
    }
  }
  assert.equal(visibleGhost(trail(.65,false,1)).kind,'wolf');
  assert.equal(visibleGhost(trail(.95,true)).kind,'rider');
  assert.equal(encounter(visit(den.x,den.z)),undefined);
  const clearing=trail(.05);
  clearing.ghosts=null;clearing.props=[];
  assert.equal(encounter(clearing),undefined);
});

test('spirit wolf follows Timber and the phantom sled holds pace, then fades on dismount',()=>{
  for(const riding of [false,true]){
    const s=trail(.95,riding),p=visibleGhost(s),speed=riding?30:4;
    if(riding)s.sled.speed=speed;
    for(let i=0;i<180;i++){
      s.x+=Math.sin(s.heading)*speed/90;s.z-=Math.cos(s.heading)*speed/90;
      ghostStep(s,1/90,false);
    }
    assert.ok(distance(s,p)<8);
    if(riding){
      const ahead=(p.x-s.x)*Math.sin(s.heading)-(p.z-s.z)*Math.cos(s.heading);
      assert.ok(ahead>3&&ahead<7);
      s.sled=null;ghostStep(s,.1,false);ghostStep(s,1.5,false);
      assert.equal(s.ghosts.active.length,0);
    }
  }
});

test('sightings respect active scenes and end on a time skip, travel or reload',()=>{
  for(const busy of [{room:{}},{stage:2},{boss:{}},{sled:{flight:true}},{events:{run:true}},{fishing:{}},{casino:{}},{darts:{}}]){
    const s=visit();assert.ok(encounter(s));
    Object.assign(s,busy);ghostStep(s,.1,false);
    assert.equal(s.ghosts.active.length,0);
  }
  const s=visit();assert.ok(encounter(s));
  assert.ok(!resumeExplore(JSON.parse(JSON.stringify(progress(s)))).ghosts);
  assert.ok(waitUntil(s,1450));assert.ok(!s.ghosts);
  s.time=0;encounter(s);
  assert.ok(travelToTown(s,stewart));assert.ok(!s.ghosts);
});

test('all forms fit the instanced mesh and reuse it, Vision brightens them and reduced motion removes ripple and trails',()=>{
  const group=new Group(),draw=haunting(group),camera=new PerspectiveCamera();
  const s=visit(),p=encounter(s,.5,true);
  assert.ok(ghostOpacity(p,true,true)>ghostOpacity(p,false,true));
  const still=[p.x,p.y,p.z,ghostOpacity(p,false,true)];
  ghostStep(s,2,true);
  assert.deepEqual([p.x,p.y,p.z,ghostOpacity(p,false,true)],still);
  assert.deepEqual(p.trail,[]);
  for(let i=0;i<10;i++)ghostStep(s,.15,false);
  for(const kind of ['usher','skater','keeper','pedestrian','angler','skier','lumberjack','hiker','rider','wolf','watcher','apparition']){
    p.kind=kind;
    draw(s,camera,false);
    const model=group.children.find(o=>o.isInstancedMesh);
    assert.ok(model.visible&&model.count>12&&model.count<=model.instanceMatrix.count);
    assert.ok(model.instanceMatrix.array.every(Number.isFinite));
    assert.ok(ghostLines['ghost_'+kind].length>=2);
  }
  assert.equal(group.children.length,2);
  s.ghosts=null;draw(s,camera,false);
  assert.ok(group.children.every(o=>!o.visible));
});

test('Timber reacts to a visible ghost once, remembers his next line and recognizes a UFO night',()=>{
  const s=visit();
  advanceExplore(s,{},5);
  assert.equal(s.chatter.caption.line,ghostLines.ghost_usher[0]);
  assert.equal(visibleGhost(s),undefined);
  const next=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
  advanceExplore(next,{},5);
  assert.equal(next.chatter.caption.line,ghostLines.ghost_usher[1]);
  const sky=visit();sky.ufo={notice:'UFO'};encounter(sky);chatterStep(sky);
  assert.equal(sky.chatter.caption.line,ghostLines.ghost_sky[0]);
});

test('neighbors need line of sight, captions can be muted independently and dispatch yields to a phantom rider quip',()=>{
  // Vic is still on Third Street at 9 PM, before he goes inside for the night.
  const street=visit(151,-324,-Math.PI/2);
  winterTime(street,21*60);
  for(let i=0;i<125;i++){
    street.time+=1/30;walkTown(street,1/30);ghostStep(street,1/30,false,()=>.25);
  }
  chatterStep(street);
  assert.equal(street.chatter.caption.who,'Vic Hall');
  assert.equal(street.chatter.lines[0].line,ghostLines.ghost_pedestrian[0]);

  const s=visit(),p=encounter(s);
  s.yaw+=Math.PI;assert.equal(visibleGhost(s),undefined);
  s.yaw-=Math.PI;p.x=210;assert.equal(visibleGhost(s),undefined);
  p.x=205;
  s.people=[{name:'Hidden',hidden:true,x:197,z:-336},{name:'Inside',x:210,z:-336},{name:'Outside',x:198,z:-336}];
  s.chatter.timber=false;chatterStep(s);
  assert.equal(s.chatter.caption.who,'Outside');
  assert.equal(s.chatter.caption.line,ghostLines.ghost_witness[0]);
  assert.deepEqual(s.chatter.lines,[]);
  const muted=trail(.95,true);
  Object.assign(muted.chatter,{scanner:false,ambient:false,timber:false});
  chatterStep(muted);assert.equal(muted.chatter.caption,null);
  muted.time+=1;muted.chatter.scanner=true;chatterStep(muted);
  assert.equal(muted.chatter.caption.who,'Dispatch');
  assert.equal(muted.chatter.caption.line,ghostLines.ghost_radio[0].split('|')[0]);
  const sled=trail(.95,true);chatterStep(sled);
  assert.equal(sled.chatter.caption.line,ghostLines.ghost_rider[0]);
});
