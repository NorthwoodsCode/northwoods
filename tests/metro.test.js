import assert from 'node:assert/strict';
import test from 'node:test';
import {startExplore,advanceExplore,streamValley,progress,resumeExplore,regionAt,prompt} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {city,distance,ground,inBounds,mountain,shoreDistance,support} from '../site/lib/region.js';
import {crossings29,deckLevel,span} from '../site/lib/metro-crossings.js';
import {landmarks,metroStops} from '../site/lib/metro-plan.js';
import {buildings,edges,metroSample,streetPath,lotAt} from '../site/lib/metro.js';
import {metroPin} from '../site/lib/metro-map.js';
import {gpsGuide,mapPin,pinAccess} from '../site/lib/gps.js';
import {bridgeAt} from '../site/lib/route-network.js';
import {clearStep} from '../site/lib/navigation.js';
import {westonTour} from '../site/lib/weston.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
test('both river systems have dry crossings, island shores and distinct local names',()=>{
  assert.ok(mountain.x<city.x&&mountain.z>city.z+100);
  for(const [x,z,area] of [[1232,566,'Eau Claire River'],[516,737,'Eau Claire Flowage'],
    [103,840,'Lake Wausau'],[186,83,'Wisconsin River']]){
    assert.ok(shoreDistance(x,z)<0,area);
    assert.equal(regionAt({x,z}),area);
  }
  assert.ok(shoreDistance(83,315)>0&&shoreDistance(181,40)>0);
  for(const [x,z,road] of [[186,104,'Thomas Street bridge'],[1259,568,'Camp Phillips Road'],
    [1660,827,'Ross Avenue'],[487,885,'Grand Avenue'],[257,1405,'WIS 29']]){
    assert.ok(shoreDistance(x,z)<0&&ground(x,z)>10,road);
    assert.equal(regionAt({x,z}),road);
  }
});

test('Weston routes use the right side of the County X diamond and the Municipal Street trailhead',()=>{
  const weston=metroStops.find(p=>p.name==='Weston');
  const trail=metroStops.find(p=>p.name==='Mountain-Bay Trail');
  assert.equal(regionAt(trail),'Municipal Street');
  assert.ok(trail.x>weston.x&&trail.z<weston.z);
  const s=startExplore();
  for(const [x,z,exit,entrance] of [[1000,1503,1524,1464],[1595,1473,1464,1524]]){
    Object.assign(s,{x,z});streamValley(s);
    const path=gpsGuide(s,weston);
    assert.ok(!path.partial);
    assert.equal(path.cues[0].name,'173 · Weston');
    assert.ok(path.preview.some(p=>p.z===exit&&Math.abs(p.x-1256)<3));
    const back=streetPath(weston,x<1250?{x:719,z:1496}:{x:1523,z:1472});
    assert.ok(back.some(p=>p.z===entrance&&Math.abs(p.x-1256)<3));
    assert.ok(back.every(p=>metroSample(p.x,p.z)?.meters<.01));
  }
  const through=streetPath({x:1000,z:1503},{x:1595,z:1473});
  assert.ok(through.every(p=>p.z>1470&&p.z<1510));
});

test('a driver stays above or below each overpass through the crossing and a reload',()=>{
  for(const {x,z,width} of crossings29){
    assert.equal(deckLevel({x:x-width-1,z,heading:0},x-width,z),false);
    assert.equal(deckLevel({x,z:z-span-1,heading:Math.PI/2},x,z-span),true);
  }
  for(const b of crossings29)for(const upper of [true,false]){
    let s=startExplore();
    const x=upper?b.x:b.x-27,z=upper?b.z-27:b.z+5;
    mountSled(s,Object.assign(s.sleds.find(p=>p.type==='viper'),{x,z,heading:upper?Math.PI-Math.atan(b.slope):Math.PI/2}));
    s.cx=null;streamValley(s);
    const along=()=>upper?s.z-b.z:s.x-b.x;
    let saved=false;
    for(let i=0;i<200&&along()<27;i++){
      advanceExplore(s,{forward:.4},.05);
      if(!saved&&along()>=0){
        for(let j=0;j<2;j++){
          assert.equal(regionAt(s),upper?b.name:'WIS 29');
          assert.equal(support(s)>10,upper);
          assert.equal(support(s),support(s.sled));
          if(!j)s=reload(s);
        }
        saved=true;
      }
    }
    assert.ok(saved&&along()>=27,b.name);
    assert.equal(s.sled.damage,0);
  }
});

test('cross-town pins use Thomas Street without a trip to the downtown grid or WIS 29',()=>{
  const s=startExplore();
  Object.assign(s,{x:-358,z:0});streamValley(s);
  const goal={x:309,z:-87,pin:true};
  const path=gpsGuide(s,goal);
  assert.ok(!path.partial&&path.remaining<900);
  assert.ok(path.preview.some(p=>regionAt(p)==='Thomas Street bridge'));
  assert.ok(path.preview.every(p=>metroSample(p.x,p.z)?.meters<.01));
});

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
      const y=support({x,z,heading:Math.atan2(edge.u,-edge.v)});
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
  // The new eastern boundary lets the chart center on the player here.
  assert.equal(distance(mapPin(.572,.767,false,nearCourt),westonTour.at(-1)),0);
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
    // The relocated base lodge now has a longer approach from 17th.
    assert.ok(!path.partial&&path.remaining<1050);
    assert.ok(path.cues.some(c=>c.name==='Granite Peak Road'||c.name==='South 17th Ave'));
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
