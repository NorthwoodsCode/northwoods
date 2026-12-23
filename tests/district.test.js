import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,progress,resumeExplore,advanceExplore,action,prompt,objective,destination} from '../site/lib/roam.js';
import {city,den,distance} from '../site/lib/region.js';
import {eventStep} from '../site/lib/events.js';
import {conditions} from '../site/lib/winter.js';
import {scentTrail,clearStep} from '../site/lib/navigation.js';
import {street,stops,closed,trade,provisions,trackCall,travelers,visitors} from '../site/lib/district.js';
import {warming,musky,rink,skating,blackout,byFire,poles,stranded,supper,banks,sleds} from '../site/lib/town-sites.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function pack({x,z},lit=false){
  const data=progress(startExplore());
  Object.assign(data,{stage:3,x,z,trail:[{x,z,lift:0}],companion:{x:x+1,z:z+2,heading:0}});
  data.targets[0]=true;
  data.targets[1]=data.relay.unjammed=data.relay.city=lit;
  return resumeExplore(data);
}
function hike(s,p,reach=1.65){
  for(let i=0;i<650&&distance(s,p)>reach;i++){
    const next=scentTrail(s,p).find(v=>distance(s,v)>2.4)??p;
    s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
    advanceExplore(s,{forward:1,sprint:distance(s,p)>10},.1);
  }
  advanceExplore(s,{},.6);
  assert.ok(distance(s,p)<reach+.72,'Stuck approaching '+p.name+' from '+s.x+', '+s.z);
}
const interact=s=>action(s,'interact');
const [stories,motors,badger,post]=street;
test('400 Block opens in stages, pins survive saves and all counters are accessible from the plaza',()=>{
  const fresh=startExplore(),dark=pack(city),lit=pack(city,true);
  assert.ok(!closed(fresh,stories)&&!closed(fresh,badger));
  assert.ok(closed(fresh,motors)&&!closed(dark,motors)&&closed(dark,post)&&closed(dark,warming));
  assert.ok(!skating(dark,rink.x,rink.z)&&skating(lit,rink.x,rink.z));
  const skaters=[];
  for(const s of [dark,lit]){
    visitors(s,0,(x,z,yaw,coat,step,skate)=>{if(skate)skaters.push({x,z});});
    assert.equal(skaters.length,s===dark?0:3);
  }
  for(const p of stops){
    lit.waypoint=p;
    const s=reload(lit);
    assert.equal(destination(s),p);
    hike(s,p);
    assert.ok(clearStep(s,p.x,p.z));
    if(p!==warming&&p!==musky){
      assert.equal(prompt(s),'Visit '+p.name);
      assert.equal(interact(s),p);
    }else{
      assert.equal(prompt(s),'Warm up');
      s.stamina=s.pack.warmth=.15;interact(s);
      assert.equal(s.pack.warmth,1);assert.equal(s.stamina,1);
    }
  }
});
test('a weather flare aimed at the generator leaves the plaza and all town doors clear',()=>{
  const diagonal=16/Math.SQRT2;
  const s=pack({x:city.x-diagonal,z:city.z+diagonal});
  assert.ok(clearStep(s,s.x,s.z));
  s.events.moved=63;s.heading=Math.PI/4;
  eventStep(s,.1);
  const flare=s.events.signal;
  assert.ok(flare&&distance(flare,city)>=16);
  assert.ok(stops.every(p=>distance(flare,p)>=5.6));
});

test('resources stay in the existing pack, respect limits and require a visit',()=>{
  const s=pack(post,true);
  s.outfit.stock=[3,2,29];
  assert.ok(!provisions(s)&&!trade(s,0,0)&&!trade(s,1,-1));
  assert.ok(trade(s,0,2)&&!trade(s,1,2)&&!trade(s,0,1));
  assert.deepEqual(reload(s).outfit.stock,[1,2,30]);
  const shop=pack(badger);
  shop.outfit.stock[1]=2;shop.pack.rations=8;
  assert.ok(provisions(shop)&&!provisions(shop));
  assert.equal(reload(shop).pack.rations,9);assert.equal(shop.outfit.stock[1],1);
});
test('Last Call follows the line, pauses and resumes the escort, and restores a permanent refuge',()=>{
  let s=pack(den);
  assert.equal(trackCall(startExplore()),false);
  assert.ok(trackCall(s));assert.equal(destination(s),musky);
  hike(s,musky);assert.equal(prompt(s),'Start Last Call');
  interact(s);s=reload(s);
  assert.ok(blackout(s)&&!byFire(s));
  assert.equal(s.sky.label,'Blizzard');
  assert.ok(trackCall(s));s=reload(s);
  assert.equal(s.sky.label,conditions(s.minutes).label);
  assert.ok(blackout(s));assert.equal(prompt(s),'Check hours');
  assert.ok(trackCall(s));s=reload(s);
  assert.equal(s.sky.label,'Blizzard');
  for(const [i,p] of poles.entries()){
    assert.equal(destination(s),p);
    hike(s,p,2.38);
    assert.equal(prompt(s),i===3?'Repair transformer':'Check pole '+(i+1));
    interact(s);s=reload(s);
  }
  assert.ok(!blackout(s));assert.equal(destination(s),stranded);
  hike(s,stranded);assert.equal(prompt(s),'Guide travelers');
  interact(s);
  s.yaw=-Math.PI/2;
  advanceExplore(s,{forward:1,sprint:true},3.5);
  assert.equal(objective(s),'Return to the travelers');
  const waiting=travelers(s).x;
  assert.ok(waiting<stranded.x);
  advanceExplore(s,{},1);
  assert.equal(travelers(s).x,waiting);
  assert.ok(trackCall(s));s=reload(s);
  assert.equal(s.book.track,null);assert.equal(travelers(s).x,waiting);
  assert.ok(trackCall(s));s=reload(s);
  assert.equal(destination(s),travelers(s));
  // Reaching the lit door alone can restore stamina but cannot finish the trip.
  const alone=resumeExplore({...progress(s),x:musky.x,z:musky.z});
  assert.equal(prompt(alone),'Warm up');interact(alone);
  assert.equal(alone.lastCall.step,6);assert.equal(travelers(alone).x,waiting);
  for(let i=0;i<320&&distance(s,musky)>1.66;i++){
    const p=destination(s);
    s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
    advanceExplore(s,{forward:1},.1);
  }
  advanceExplore(s,{},2.6);
  assert.equal(prompt(s),'See travelers inside');
  const xp=s.outfit.xp;
  interact(s);s=reload(s);
  assert.equal(s.outfit.xp,xp+10);
  assert.equal(travelers(s),null);
  assert.ok(!trackCall(s)&&byFire(s)&&!blackout(s));
  s.pack.survival=true;s.pack.warmth=.3;
  advanceExplore(s,{},1);
  assert.ok(s.pack.warmth>.4);
  assert.equal(prompt(s),'Warm up');interact(s);
  assert.equal(s.outfit.xp,xp+10);
});
test('older saves on snowbank seams and between the parked sleds and club have a clear exit',()=>{
  const data=progress(pack(den));
  for(const p of [...banks,sleds]){
    const x=p.x-p.w,z=p.z;
    const s=resumeExplore({...data,x,z,companion:{x,z,heading:0},trail:[{x,z,lift:0}]});
    for(const wolf of [s,s.companion,...s.trail])assert.ok(clearStep(s,wolf.x,wolf.z),p.fixture);
    const after=reload(s);
    assert.equal(after.x,s.x);assert.equal(after.z,s.z);
  }
});

test('pre-district saves move clear of the new lodge and invalid checkpoints cannot strand the group',()=>{
  const data=progress(pack(den));
  data.x=supper.x;data.z=supper.z;
  delete data.lastCall;
  const s=resumeExplore(data);
  assert.ok(clearStep(s,s.x,s.z));assert.ok(!blackout(s));
  data.lastCall={step:6,x:-1e6,tracked:true};
  assert.equal(resumeExplore(data).lastCall.x,stranded.x);
  data.lastCall.step=9;
  assert.equal(resumeExplore(data).book.track,null);
});
