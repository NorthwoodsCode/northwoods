import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,prompt,progress,resumeExplore,streamValley,travelToTown} from '../site/lib/roam.js';
import {clearStep} from '../site/lib/navigation.js';
import {den,distance,ground,regionAt,shoreDistance} from '../site/lib/region.js';
import {mountSled} from '../site/lib/free-ride.js';
import {gpsGuide,pinAccess} from '../site/lib/gps.js';
import {eastDestinations,eastPin} from '../site/lib/metro-map.js';
import {eastStops,eastExits} from '../site/lib/east-plan.js';
import {boardwalk,fields,landmarks,plankGap} from '../site/lib/east-land.js';
import {exhibits,displays,pumps} from '../site/lib/east-sites.js';
import {insideHall,hotel,hallFootprint,machines,tables,counters,dispenser} from '../site/lib/wittenberg.js';
import {playCasino,selectTable,tables as games} from '../site/lib/casino.js';
import {watersmeet} from '../site/lib/lakeland.js';
import {casinoCaption} from '../site/lib/chatter.js';
import {storyScenes} from '../site/lib/story-scenes.js';
import {farmScene} from '../site/lib/farm-art.js';
import {cropMesh} from '../site/lib/crop-mesh.js';
import {leaves,stalks} from '../site/lib/street-detail.js';

const where=name=>eastDestinations.find(p=>p.name===name);
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function place(s,x,z,yaw=0){
  Object.assign(s,{x,z,heading:yaw,yaw,vx:0,vz:0,cx:null,gps:null});
  streamValley(s);
}
function drive(x,z,heading){
  const s=startExplore();
  mountSled(s,Object.assign(s.sleds.find(p=>p.type==='viper'),{x,z,heading}));
  s.cx=null;streamValley(s);
  return s;
}

test('the eastern chart selects and saves every road stop, with clear access to the landmarks',()=>{
  const s=startExplore();
  assert.equal(eastDestinations.length,12);
  for(const p of eastDestinations){
    assert.equal(eastPin((p.x+205)/4010,(p.z+1930)/4010),p);
    place(s,p.x,p.z);
    assert.ok(clearStep(s,p.x,p.z,2),p.name);
    s.waypoint=p;
    const restored=reload(s);
    assert.equal(restored.waypoint,p,p.name);
    assert.ok(distance(s,restored)<.001);
  }
  for(const b of [...landmarks,hotel,hallFootprint]){
    const goal=pinAccess({x:b.x,z:b.z,pin:true});
    assert.ok(goal.access);
    place(s,goal.x,goal.z);
    assert.ok(clearStep(s,goal.x,goal.z),goal.name);
    if(b===hotel||b===hallFootprint)assert.equal(goal.name,'Ho-Chunk Gaming');
  }
  for(const p of exhibits){
    place(s,p.x,p.z);
    assert.equal(clearStep(s,p.x,p.z),false);
  }
  for(const f of fields)assert.equal(ground(f.x,f.z),10.6);
});

test('Wittenberg routes from the pack den cross Thomas Street without a downtown detour',()=>{
  const s=startExplore(),stop=where('Wittenberg');
  for(const target of [stop,den]){
    const g=gpsGuide(s,target);
    assert.ok(!g.partial&&g.remaining<4600);
    assert.ok(g.preview.some(p=>regionAt(p)==='Thomas Street bridge'));
    assert.ok(!g.preview.some(p=>regionAt(p)==='Forest Street'));
    assert.ok(distance(g.preview.at(-1),target)<2);
    place(s,target.x,target.z);
  }
});

test('the eastern loop uses signed exits on 29, Casino Drive, Superior and the 52 return',()=>{
  const weston=where('Weston'),wausau=where('Wausau'),antigo=where('Antigo'),casino=where('Ho-Chunk Gaming');
  for(const {x,z,number} of eastExits){
    for(const k of [-1,1]){
      const s=drive(x-k*204,z+6*k,Math.PI*k/2);
      const g=gpsGuide(s,number===195?casino:where('Hatley · County Y'));
      assert.ok(g.cues.some(q=>q.kind==='Exit right'&&q.name.startsWith(number+' ·')),number+' / '+k);
      assert.ok(!g.partial);
    }
  }
  for(const [origin,target,via] of [
    [weston,casino,['WIS 29 ramp','WIS 29','US 45','Casino Drive']],
    [casino,antigo,['US 45','South Superior Street','Superior Street']],
    [antigo,wausau,['US 45','WIS 52','East Wausau Avenue']],
    [wausau,antigo,['WIS 52','US 45','Superior Street']],
    [antigo,where('Antigo · North side'),['Neva Road']]
  ]){
    const s=drive(origin.x,origin.z,0),g=gpsGuide(s,target);
    assert.ok(!g.partial,origin.name);
    const line=[...g.points,...g.preview];
    assert.ok(distance(line.at(-1),target)<1);
    const streets=new Set(line.map(regionAt));
    if(target===casino)assert.equal(regionAt(line.at(-1)),'Ho-Chunk Gaming · Wittenberg');
    for(const road of via)assert.ok(streets.has(road)||g.cues.some(c=>c.name===road),road);
  }
});

test('a drive from Exit 195 to the hotel survives a reload without a shortcut through the lot',()=>{
  let s=drive(2680,1426,Math.PI/2);
  const stop=s.waypoint=where('Ho-Chunk Gaming');
  let saved=false,turned=false,enRoute=false;
  for(let i=0;i<780&&s.waypoint;i++){
    const g=gpsGuide(s,stop);
    assert.ok(!g.partial);
    const p=g.points[6]??g.points.at(-1)??stop;
    const angle=Math.atan2(p.x-s.x,s.z-p.z)-s.heading;
    const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
    advanceExplore(s,{forward:g.turnDistance<23||Math.abs(turn)>.4?.21:.5,right:Math.max(-1,Math.min(1,turn*2))},.1);
    turned||=regionAt(s)==='WIS 29 ramp';
    enRoute||=regionAt(s)==='US 45';
    if(!saved&&s.z<1330){
      s=reload(s);saved=true;
      assert.equal(s.waypoint,stop);assert.ok(s.sled);
    }
  }
  assert.ok(turned&&enRoute&&saved);
  assert.equal(s.waypoint,null);assert.ok(distance(s,stop)<5);assert.equal(s.sled.damage,0);
  assert.match(s.message,/canopy/);
});

test('Timber can walk into the lobby, interact with counters and return to the road on foot',()=>{
  let s=startExplore();
  place(s,2946,1152,Math.PI/2);
  for(let i=0;i<85;i++)advanceExplore(s,{forward:1},.05);
  assert.ok(insideHall(s)&&s.x>2966&&!s.room&&!s.casino);
  s=reload(s);
  assert.ok(insideHall(s)&&!s.casino);
  const route=gpsGuide(s,where('Antigo'));
  assert.ok(!route.partial&&route.points.some(p=>Math.abs(p.x-2954)<1&&Math.abs(p.z-1152)<1.5));
  s.yaw=-Math.PI/2;
  for(let i=0;i<85;i++)advanceExplore(s,{forward:1},.05);
  assert.ok(s.x<2950&&!insideHall(s));
  place(s,2951,1152);
  assert.equal(prompt(s),'Enter lobby');action(s,'interact');assert.ok(insideHall(s));
  for(const p of counters){
    place(s,p.x,p.z+Math.sign(1152-p.z)*2);
    assert.equal(prompt(s),p.label);
    s.stamina=.5;action(s,'interact');
    if(p.label==='Ask the host')assert.match(s.message,/Robin/);
    else assert.equal(s.stamina,1);
    assert.ok(!s.casino);
  }
  const car=drive(2945,1152,Math.PI/2);
  for(let i=0;i<54;i++)advanceExplore(car,{forward:.5},.05);
  assert.ok(car.x<2954&&!insideHall(car));
});

test('individual cabinets and tables open the correct game with a separate Wittenberg host',()=>{
  let s=startExplore();
  const spots=[...machines,...tables,dispenser];
  assert.deepEqual(new Set(spots.map(p=>p.game)),new Set(games));
  for(const p of spots){
    place(s,p.x-2,p.z);
    assert.equal(prompt(s),'Play '+p.game);
    action(s,'interact');
    assert.equal(s.casino.table,p.game);
    assert.equal(casinoCaption(s).who,'Robin');
    assert.ok(s.casino.wittenberg);
    for(const game of games){selectTable(s,game);assert.equal(s.casino.table,game);}
    s.casino=null;
  }
  place(s,2977,1145);action(s,'interact');
  assert.ok(playCasino(s,'Deal',()=>0));
  const {hand,chips}=s.club;assert.ok(hand);
  s=reload(s);
  assert.equal(prompt(s),'Resume game');
  action(s,'interact');assert.deepEqual(s.casino.cards,hand);
  assert.equal(s.club.chips,chips);
  s.casino=null;
  assert.ok(travelToTown(s,watersmeet));
  action(s,'interact');assert.equal(casinoCaption(s).who,'Megan B.');
  assert.deepEqual(s.casino.cards,hand);assert.equal(s.club.chips,chips);
  assert.ok(playCasino(s,'Stand',()=>.5));
  assert.equal(s.club.rounds,1);
});

test('Springbrook has a continuous dry walking surface from Second Avenue around the marsh',()=>{
  const s=startExplore();place(s,...boardwalk[0]);
  let water=false;
  for(const [x,z] of boardwalk.slice(1)){
    let n=0;
    while(Math.hypot(x-s.x,z-s.z)>.5&&n++<200){
      s.yaw=Math.atan2(x-s.x,s.z-z);
      advanceExplore(s,{forward:1},.05);
      assert.ok(plankGap(s.x,s.z)<.5);
      assert.equal(ground(s.x,s.z),10.6);
      assert.equal(s.skid,0);assert.equal(s.wet,0);
      water||=shoreDistance(s.x,s.z)<0;
    }
    assert.ok(n<200,'blocked heading to '+x+', '+z);
    assert.equal(regionAt(s),'Springbrook Trail');
  }
  assert.ok(water);
  for(const p of displays){
    place(s,p.x+Math.sin(p.yaw)*1.25,p.z+Math.cos(p.yaw)*1.25);
    assert.equal(prompt(s),'Read sign');action(s,'interact');
    assert.equal(s.message,p.text);
  }
});

test('roadside service works only for a nearby parked vehicle',()=>{
  const s=startExplore(),car=s.sleds.find(p=>p.type==='viper');
  const {x,z}=pumps.find(p=>p.x===2873);
  car.damage=2;place(s,x-1.68,z);
  action(s,'interact');assert.equal(car.damage,2);
  Object.assign(car,{x:x-4,z});
  assert.equal(prompt(s),'Repair vehicle');
  action(s,'interact');assert.equal(car.damage,0);
  assert.equal(prompt(s),'Check service');
});

test('summer and fall crops stay in their rows and within the shared WebGL batches',()=>{
  const meshes=new Map([[leaves,cropMesh(false)],[stalks,cropMesh(true)]]);
  for(const mesh of meshes.values()){
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  }
  for(const field of fields){
    for(const season of [0,1,2,3]){
      const s={...field,season},count=new Map([[leaves,0],[stalks,0]]);
      farmScene({s,near:(x,z,r)=>Math.hypot(s.x-x,s.z-z)<r,snow:0xffffff,orb(){},
        box(x,y,z,w,h,d,col,tag){
          if(!count.has(tag))return;
          assert.ok(h>0&&d>0&&w>0);
          assert.ok(fields.some(p=>Math.abs(x-p.x)+w/2<=p.w&&Math.abs(z-p.z)+d/2<=p.d&&
            p.crop===(tag===leaves?'potato':'corn')));
          count.set(tag,count.get(tag)+1);
        }});
      for(const [tag,n] of count){
        assert.ok(n<=meshes.get(tag).instanceMatrix.count);
        if(season<2)assert.equal(n,0);
        else if(field.crop===(tag===leaves?'potato':'corn'))assert.ok(n>0);
      }
    }
  }
});

test('landmark models use finite dimensions and stay within the shared scene batch limits',()=>{
  const s=startExplore();
  for(const {x,z} of [...eastStops,...landmarks,...fields,{x:2965,z:1152},{x:2940,z:1154},{x:3380,z:-1195}]){
    place(s,x,z);
    const counts=[0,0,0,0],actors=new Set();
    storyScenes(s,5,(x,z,yaw,coat,step,skate,size,key)=>{
      assert.ok(key);assert.ok(!actors.has(key),key);actors.add(key);
    },(a,b,c,w,h,d,color,round,yaw=0,roll=0,pitch=0,lit=false)=>{
      assert.ok([a,b,c,w,h,d,color,yaw,roll,pitch].every(Number.isFinite)&&Math.min(w,h,d)>0,x+', '+z);
      counts[(round?1:0)+(lit?2:0)]++;
    },()=>{});
    for(const [i,cap] of [3072,256,512,320].entries())assert.ok(counts[i]<=cap,x+', '+z+' mesh '+i+': '+counts[i]);
  }
});
