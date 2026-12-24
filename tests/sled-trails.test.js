import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,distance,streamValley,progress,resumeExplore,shoreDistance} from '../site/lib/roam.js';
import {mountSled,rideStep,surface} from '../site/lib/free-ride.js';
import {clearStep} from '../site/lib/navigation.js';
import {sledTrails,sledDistance,ridingTrail,trailStakes,trailHalfWidth} from '../site/lib/sled-trails.js';
import {ufoStep} from '../site/lib/ufo.js';
import {framedSubject} from '../site/lib/woodland.js';
import {badges,logPhoto,earned} from '../site/lib/journal.js';
import {roamCamera} from '../site/lib/valley.js';
import {PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';

const {sin,cos,atan2}=Math;
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));

test('all eight groomed routes stay on land, clear the fleet and fit their atlas views',()=>{
  const s=startExplore();
  let length=0;
  assert.equal(sledTrails.length,8);
  assert.equal(sledTrails.filter(p=>p.loop).length,3);
  for(const {points,name,loop} of sledTrails){
    if(loop)assert.deepEqual(points[0],points.at(-1));
    for(const [i,p] of points.entries()){
      Object.assign(s,p);streamValley(s);
      if(i)length+=distance(p,points[i-1]);
      assert.ok(p.z>=-500||Math.abs(p.x)<355,name);
      assert.ok(shoreDistance(p.x,p.z)>trailHalfWidth,name);
      assert.ok(clearStep(s,p.x,p.z,2),name);
      assert.equal(surface(s).name,'Packed trail');
      assert.ok(ridingTrail(p));
    }
  }
  assert.ok(length>3500);
  assert.ok(trailStakes.length>175);
  for(const p of trailStakes)assert.ok(sledDistance(p.x,p.z)>trailHalfWidth);
  assert.equal(surface({x:0,z:-10,relay:{lake:false}}).name,'Lake ice');
});

test('a snowmobile can ride each full trail through tile changes without collisions or recovery',()=>{
  for(const {name,points} of sledTrails){
    const s=startExplore(),p=s.sleds[0],{x,z}=points[0];
    mountSled(s,Object.assign(p,{x,z,heading:atan2(points[1].x-x,z-points[1].z)}));
    streamValley(s);
    let next=1;
    // Steer at a point at least five metres ahead, using normal drive inputs.
    for(let frame=0;frame<90*90;frame++){
      while(next<points.length-1&&distance(s,points[next])<5)next++;
      if(next===points.length-1&&distance(s,points[next])<2)break;
      const q=points[next],delta=atan2(q.x-s.x,s.z-q.z)-s.heading;
      s.time+=1/90;
      rideStep(s,{forward:.8,right:atan2(sin(delta),cos(delta))*2.55},1/90);
      streamValley(s);
      assert.equal(p.surface.name,'Packed trail',name);
      assert.equal(p.damage,0,name);
      assert.ok(!p.blockedFor,name);
    }
    assert.equal(next,points.length-1,name);
    assert.ok(distance(s,points.at(-1))<2,name);
  }
});

test('UFO timing varies, survives saves, and stays out of indoor and scripted events',()=>{
  const s=startExplore(),later=startExplore();
  ufoStep(s,1,false,()=>0);ufoStep(later,1,false,()=>.99);
  assert.ok(s.events.ufoWait>0&&s.events.ufoWait<later.events.ufoWait);
  assert.equal(reload(s).events.ufoWait,s.events.ufoWait);
  const bad=progress(s);bad.events.ufoWait=-1;
  assert.equal(resumeExplore(bad).events.ufoWait,undefined);
  s.events.ufoWait=0;
  for(const blocked of [{room:{}},{boss:{}},{stage:2},{sled:{flight:{}}},{events:{run:{},ufoWait:0}},
    {x:300,z:216},{sky:{storm:1}},{until:2}]){
    const scene={...s,...blocked};
    ufoStep(scene,.1,true);
    assert.ok(!scene.ufo);
  }
  const pin=s.waypoint={x:31,z:80,name:'GPS pin',pin:true};
  const order=s.rumors.order.slice();
  ufoStep(s,.01,false,()=>.3);
  const first=s.ufo;
  assert.ok(first?.scan);
  advanceExplore(s,{},3);
  assert.equal(s.ufo.beam,1);
  assert.equal(s.waypoint,pin);
  assert.match(s.message,/UFO/);
  assert.deepEqual(s.rumors.order,order);
  assert.equal(s.rumors.done.size,0);
  const loaded=reload(s);
  assert.ok(!loaded.ufo&&loaded.events.ufoWait>=100);
  advanceExplore(s,{},16);
  assert.ok(!s.ufo);
  ufoStep(s,s.events.ufoWait-.1,false,()=>.9);
  assert.ok(!s.ufo);
  ufoStep(s,.2,false,()=>.9);
  assert.equal(s.ufo.scan,false);
  assert.notEqual(s.ufo.side,first.side);
  advanceExplore(s,{},3);
  assert.equal(s.ufo.beam,0);
  s.room={};ufoStep(s,.01,false);
  assert.equal(s.ufo,null);
});

test('a rider can photograph a clear UFO once for a badge without completing Wild portraits',()=>{
  const s=startExplore(),cam=new PerspectiveCamera(60,1.6,.1,1640);
  mountSled(s,s.sleds[0]);s.cx=null;streamValley(s);
  s.events.ufoWait=0;
  ufoStep(s,.1,true,()=>.2);
  const p=s.ufo;
  assert.ok(p);
  const {x,y,z}=p;
  advanceExplore(s,{reduce:true},2);
  assert.deepEqual([p.x,p.y,p.z,p.spin],[x,y,z,0]);
  const subject=()=>{
    roamCamera(cam,s,true,true);
    return framedSubject(s,cam.position,(x,y,z)=>new Vector3(x,y,z).project(cam));
  };
  assert.equal(subject(),p);
  s.yaw+=Math.PI;assert.notEqual(subject(),p);s.yaw-=Math.PI;
  s.solids.push({x:(s.x+x)/2,z:(s.z+z)/2,r:2,y:0,h:20});
  assert.notEqual(subject(),p);s.solids.pop();
  assert.match(logPhoto(s,subject()),/Close encounter/);
  assert.match(logPhoto(s,p),/already logged/);
  const loaded=reload(s);
  assert.equal(loaded.book.photos.filter(id=>id==='UFO').length,1);
  assert.ok(badges(loaded).includes('Close encounter'));
  assert.equal(earned(loaded,'album'),false);
});
