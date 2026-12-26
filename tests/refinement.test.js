import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,progress,resumeExplore,streamValley,prompt,ground} from '../site/lib/roam.js';
import {neighbor} from '../site/lib/traffic.js';
import {sayHi} from '../site/lib/chatter.js';
import {clearStep} from '../site/lib/navigation.js';
import {nearbySled,dismountSled} from '../site/lib/free-ride.js';
import {greeters,westonPavement} from '../site/lib/weston.js';
import {streetPools,humanShade} from '../site/lib/ground-light.js';
import {siding,shingles,circle} from '../site/lib/street-detail.js';
import {scenePads} from '../site/lib/story-graphics.js';
import {roamPose} from '../site/lib/valley.js';
import {createWolf} from '../site/lib/wolf.js';

function driveway(){
  const s=startExplore();
  Object.assign(s,{x:1493.67,z:1452,yaw:0,heading:0});
  streamValley(s);
  return s;
}

test('driveway greetings rotate across saves and repeated taps keep the family in order',()=>{
  let s=driveway();
  const jokes=new Set();
  for(let i=0;i<5;i++){
    sayHi(s,greeters);sayHi(s,greeters);
    const c=s.chatter,lines=[c.caption,...c.lines];
    assert.equal(c.next.driveway,i+1);
    assert.deepEqual(lines.map(l=>l.who),greeters.map(g=>g.name));
    assert.ok(lines.every(l=>/^Hi\b/.test(l.line)));
    if(!i)assert.deepEqual(lines.map(l=>l.line),greeters.map(g=>g.line));
    jokes.add(lines.map(l=>l.line).join('|'));
    s=resumeExplore(JSON.parse(JSON.stringify(progress(s))));
  }
  assert.equal(jokes.size,5);
});

test('Timber looks at the speaker without turning the camera, with a reduced motion opt-out',()=>{
  const s=driveway();
  action(s,'interact');advanceExplore(s,{},.4);
  assert.equal(s.attention.target.name,'Brandon');
  assert.ok(s.attention.yaw<0&&s.attention.wag>.6);
  assert.equal(s.yaw,0);assert.equal(s.heading,0);
  const rig=createWolf(false,true);
  roamPose(rig,s,s.time);
  const head=rig.head.rotation.y;
  roamPose(rig,{...s,attention:null},s.time);
  assert.ok(Math.abs(head-rig.head.rotation.y)>.05);
  assert.ok(!('attention' in progress(s)));
  advanceExplore(s,{reduce:true},.2);
  assert.equal(s.attention,null);
});

test('a wall and trunk do not push Timber inside one another or prevent backing out',()=>{
  const s=startExplore();
  Object.assign(s,{x:0,z:22,yaw:0,heading:0});
  s.solids=[{x:1.2,z:20,w:.5,d:4,h:3},{x:-.4,z:20,r:.35,h:6,tree:true}];
  for(let i=0;i<25;i++){
    advanceExplore(s,{forward:1,right:.55},.04);
    assert.ok(clearStep(s,s.x,s.z));
  }
  assert.ok(s.z<21);
  advanceExplore(s,{forward:-1},.5);
  assert.ok(s.z>22);
});

test('nearby vehicles respect the camera, a tracked ride and intervening walls',()=>{
  const s=startExplore(),[a,b]=s.sleds.filter(p=>p.type==='sled');
  s.sleds=[a,b];s.solids=[];s.yaw=0;
  Object.assign(a,{x:s.x,z:s.z-2.4});Object.assign(b,{x:s.x,z:s.z+2.3});
  assert.equal(nearbySled(s),a);
  s.yaw=Math.PI;assert.equal(nearbySled(s),b);
  s.waypoint=a;assert.equal(nearbySled(s),a);
  s.solids.push({x:s.x,z:s.z-1.2,w:2,d:.1,h:2});
  assert.equal(nearbySled(s),b);
  assert.equal(prompt(s),'Ride snowmobile');
  action(s,'interact');
  assert.equal(s.sled,b);
});

test('a person behind a wall cannot prompt a conversation',()=>{
  const s=startExplore(),p=s.people[0];
  Object.assign(p,{x:s.x,z:s.z-1.9,hidden:false});
  s.solids=[];
  assert.equal(neighbor(s),p);
  s.solids.push({x:s.x,z:s.z-.94,y:ground(s.x,s.z),w:1,d:.2,h:3});
  assert.equal(neighbor(s),undefined);
});

test('a blocked dismount uses a free forward corner without moving the sled',()=>{
  const s=startExplore(),p=s.sled=s.sleds[0];
  Object.assign(p,{x:0,z:22,heading:0});
  s.solids=[[1.8,0],[-1.8,0],[1.8,1],[-1.8,1],[0,2.92],[0,-2.92]]
    .map(([x,z])=>({x,z:z+22,r:.22}));
  dismountSled(s);
  assert.equal(s.sled,null);
  assert.deepEqual([p.x,p.z],[0,22]);assert.equal(s.z,21);
  assert.ok(clearStep(s,s.x,s.z,.66));
});

test('porch and shop lights follow daylight, outages and broken lamps',()=>{
  const s=driveway();
  function lit(){
    const points=[];
    streetPools(s,(x,z,w,d,yaw,alpha,warm)=>{if(warm)points.push([x,z]);});
    return points;
  }
  s.sky.day=1;assert.equal(lit().length,0);
  s.sky.day=0;assert.ok(lit().length);
  s.x=276;s.z=193;streamValley(s);
  const lamps=lit().length;
  const lamp=s.scenery.find(o=>o.junction&&o.smash==='lamp'&&!o.broken);
  lamp.broken=true;assert.equal(lit().length,lamps-1);
  s.junction.outage=1;assert.equal(lit().length,0);
  const alpha=[];
  for(const lift of [0,.4,1])humanShade({x:0,z:0,lift,yaw:0},(...args)=>alpha.push(args[5]));
  assert.equal(alpha.length,2);assert.ok(alpha[0]>alpha[1]);
});

test('both round ends of Annabelle and the siding and roof have distinct surface treatments',()=>{
  const s=driveway(),ends=[],pads=[];
  westonPavement(s,(...part)=>{if(part.at(-1)===circle)ends.push(part);});
  assert.equal(ends.length,2);
  assert.ok(ends.every(p=>p[3]===p[5]));
  s.season=2;
  scenePads(s,1,()=>{},pads,false);
  for(const surface of [siding,shingles])assert.ok(pads.some(p=>p.facadeX===1492&&p.surface===surface));
});
