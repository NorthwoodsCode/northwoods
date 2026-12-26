import assert from 'node:assert/strict';
import test from 'node:test';
import {startExplore,advanceExplore,streamValley,progress,resumeExplore,regionAt,prompt} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {distance,ground,inBounds,shoreDistance} from '../site/lib/region.js';
import {landmarks,metroStops} from '../site/lib/metro-plan.js';
import {buildings,edges,metroSample,streetPath,lotAt} from '../site/lib/metro.js';
import {metroPin} from '../site/lib/metro-map.js';
import {gpsGuide,mapPin,pinAccess} from '../site/lib/gps.js';
import {bridgeAt} from '../site/lib/route-network.js';
import {clearStep} from '../site/lib/navigation.js';
import {westonTour} from '../site/lib/weston.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
test('Greater Wausau map targets use connected streets, solid lots and driveable grades',()=>{
  const origin={x:202,z:-278};
  assert.ok(buildings.length>1400);
  for(const b of buildings){
    assert.ok(inBounds(b.x,b.z)&&shoreDistance(b.x,b.z)>0,JSON.stringify(b));
    assert.ok(lotAt(b.x,b.z));
  }
  for(const edge of edges){
    let last;
    for(let i=0;i<=edge.length;i+=2){
      const x=edge.a.x+edge.u*i/edge.length,z=edge.a.z+edge.v*i/edge.length;
      const label=edge.name+' at '+x+', '+z;
      assert.ok(inBounds(x,z)&&metroSample(x,z).meters<.01,label);
      assert.equal(lotAt(x,z,2.25),undefined,label);
      const y=ground(x,z);
      if(last!=null)assert.ok(Math.abs(y-last)<.8,label);
      last=y;
    }
  }
  for(const stop of metroStops){
    assert.equal(metroPin((stop.x+550)/2500,(stop.z+540)/2500),stop);
    const line=streetPath(origin,stop);
    assert.ok(line.every(p=>metroSample(p.x,p.z)?.meters<.01),stop.name);
    assert.ok(distance(line.at(-1),stop)<.01);
  }
});

test('the local map follows Timber into Weston and building pins lead to public entrances',()=>{
  const nearCourt={x:1428,z:1185};
  assert.equal(distance(mapPin(.58,.767,false,nearCourt),westonTour.at(-1)),0);
  for(const b of landmarks){
    const stop=pinAccess({x:b.x,z:b.z,pin:true});
    assert.ok(stop.access&&!lotAt(stop.x,stop.z,1)&&distance(b,stop)<55,b.title);
  }
  // Enter the circle from the west, drive around its south side and
  // take the north exit. The shorter clockwise arc is one-way against us.
  const line=streetPath({x:825,z:1691},{x:855,z:1660});
  assert.ok(line.some(p=>p.z===1701)&&line.some(p=>p.x===865));
});

test('short trips between Foundry and Granite Peak take a downtown bridge in both directions',()=>{
  const foundry=metroStops.find(p=>p.name==='Foundry on 3rd');
  const lodge=metroStops.find(p=>p.name==='Granite Peak');
  for(const [from,to] of [[foundry,lodge],[lodge,foundry]]){
    const s=startExplore();
    s.x=from.x;s.z=from.z;streamValley(s);
    const path=gpsGuide(s,to);
    assert.ok(!path.partial&&path.remaining<900);
    assert.ok(path.preview.some(bridgeAt));
  }
});

test('the Viper follows GPS from Third Street through Schofield into Weston and resumes mid-drive',()=>{
  let s=startExplore();
  mountSled(s,Object.assign(s.sleds.find(p=>p.type==='viper'),{x:150,z:-336,heading:Math.PI}));
  s.cx=null;streamValley(s);s.minutes=750;
  const stop=s.waypoint=metroStops.find(p=>p.name==='Annabelle Court');
  const path=gpsGuide(s,stop);
  assert.ok(path.remaining>2600&&path.remaining<2900);
  assert.deepEqual(path.cues.slice(-4).map(p=>p.name),['Grand Ave','Schofield Ave','Von Kanel St','Annabelle Ct']);
  const visited=new Set();
  let resumed=false;
  for(let i=0;i<3200&&s.waypoint;i++){
    if(!resumed&&s.x>690){
      s=reload(s);resumed=true;
      assert.equal(s.sled.type,'viper');assert.equal(s.waypoint,stop);
    }
    visited.add(regionAt(s));
    const guide=gpsGuide(s,stop);
    assert.ok(!guide.partial);
    const next=guide.points[6]??guide.points.at(-1)??stop;
    const angle=Math.atan2(next.x-s.x,s.z-next.z)-s.heading;
    const right=Math.max(-1,Math.min(1,2*Math.atan2(Math.sin(angle),Math.cos(angle))));
    advanceExplore(s,{forward:guide.turnDistance<20?.22:.41,right},.1);
  }
  assert.ok(resumed);
  for(const name of ['Grand Avenue','Schofield Avenue','Von Kanel Street','East Jelinek Avenue','Annabelle Court'])
    assert.ok(visited.has(name),name);
  assert.ok(distance(s,stop)<5);assert.equal(s.waypoint,null);assert.equal(s.sled.damage,0);
});

test('legacy Weston saves keep the family greeting, tour and parked cars across repeated loads',()=>{
  const data=progress(startExplore());
  delete data.metroVersion;
  data.x=293.67;data.z=-237;
  data.outings.pin='weston';data.outings.turn=3;
  const car={home:'Downtown'};
  data.sleds=[car];
  Object.assign(car,{x:275,z:-251,heading:0});
  const s=resumeExplore(data);
  assert.equal(prompt(s),'Say hi');
  assert.equal(s.waypoint,westonTour.at(-1));
  assert.ok(clearStep(s,s.x,s.z));
  assert.ok(distance(s.sleds.find(p=>p.home===car.home),westonTour[1])<2);
  const again=reload(s);
  assert.equal(distance(again,s),0);
  assert.equal(prompt(again),'Say hi');
});
