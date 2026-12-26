import {alertRadio} from '../site/lib/chatter.js';
import {cast} from '../site/lib/people.js';
import {Vector3} from '../site/vendor/three.module.min.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,progress,resumeExplore,action,destination,objective,prompt,
  streamValley,regionAt,travelToTown,distance,ground} from '../site/lib/roam.js';
import {clearStep} from '../site/lib/navigation.js';
import {surface,mountSled} from '../site/lib/free-ride.js';
import {tales,hideaway,fishRoute,river,backwater} from '../site/lib/outing-sites.js';
import {outingGoal,recorded,riverAnimal,riverPhoto} from '../site/lib/outings.js';
import {westonTour,westonArrival,westonLots,westonPavement,westonStreet,greeters,westSpruces,maple,xena} from '../site/lib/weston.js';
import {drivewayScene} from '../site/lib/annabelle-art.js';
import {storyScenes,storyDeer} from '../site/lib/story-scenes.js';
import {conditions} from '../site/lib/winter.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function move(s,p){
  Object.assign(s,{x:p.x,z:p.z,vx:0,vz:0,pace:0,yaw:Math.PI/2,heading:Math.PI/2});
  streamValley(s);
}
function hike(s,p){
  for(let i=0;i<520&&distance(s,p)>1.2;i++){
    s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
    advanceExplore(s,{forward:1,looking:true},.08);
  }
  advanceExplore(s,{},.9);
  assert.ok(distance(s,p)<2,p.name);
}
function render(s,t=s.time){
  const count=[0,0,0,0],actors=[],labels=[];
  const part=(x,y,z,w,h,d,c,round,a,b,r,lit)=>{
    assert.ok([x,y,z,w,h,d,c].every(Number.isFinite)&&w>0&&h>0&&d>0);
    count[(lit?2:0)+(round?1:0)]++;
  };
  storyScenes(s,t,(...p)=>actors.push(p[7]),part,(...p)=>labels.push(p[5]));
  westonPavement(s,part);
  assert.ok(count.every((n,i)=>n<=[1024,256,160,192][i]),count.join('/'));
  return {count,actors,labels};
}
test('Fish On! survives tracking changes, reload and a real walk across Lake Wausau',()=>{
  let s=startExplore();
  move(s,fishRoute[0]);assert.equal(outingGoal(s,'fish'),null);
  assert.doesNotMatch(prompt(s),/Tackle/);
  Object.assign(s,{stage:3,trail:[{x:s.x,z:s.z,lift:0}]});
  s.pack.survival=false;
  assert.match(prompt(s),/Bait/);
  action(s,'interact');s=reload(s);
  assert.equal(s.outings.fish,1);assert.equal(destination(s),fishRoute[1]);
  const plain=render(s).count;
  action(s,'vision');assert.ok(render(s,0).count[2]>plain[2]);
  hike(s,fishRoute[1]);action(s,'interact');s=reload(s);advanceExplore(s,{},.1);
  assert.equal(s.sky.label,'Whiteout');
  assert.equal(s.outings.fish,2);
  s.waypoint=null;s=reload(s);advanceExplore(s,{},.1);
  assert.equal(s.sky.label,conditions(s.minutes).label);
  assert.equal(s.outings.fish,2);
  s.waypoint=outingGoal(s,'fish');
  hike(s,fishRoute[2]);assert.match(prompt(s),/Help/);action(s,'interact');
  assert.equal(s.outings.fish,3);
  const start={...s.outings.angler};
  hike(s,{x:-11,z:-101});
  assert.ok(distance(s.outings.angler,start)>3);
  const halfway={...s.outings.angler};
  s=reload(s);assert.equal(distance(halfway,s.outings.angler),0);
  move(s,{x:0,z:0});advanceExplore(s,{},.2);
  assert.equal(destination(s),s.outings.angler);
  assert.notEqual(s.sky.label,'Whiteout');
  assert.equal(distance(s.outings.angler,halfway),0);
  move(s,halfway);hike(s,fishRoute[3]);advanceExplore(s,{},1);
  assert.equal(prompt(s),'Light the shelter');
  const before=s.outfit.xp;action(s,'interact');s=reload(s);
  assert.equal(s.outings.fish,4);assert.equal(s.outfit.xp,before+60);
  assert.equal(s.waypoint,null);assert.equal(outingGoal(s,'fish'),null);
  assert.ok(render(s).labels.includes('Shelter'));
  assert.ok(!render(s).actors.includes('ice-angler'));
  assert.notEqual(s.sky.label,'Whiteout');
  move(s,fishRoute[0]);assert.doesNotMatch(prompt(s),/Bait/);
});
test('seven independent sightings lead to a single brass scale and a permanent sanctuary',()=>{
  let s=startExplore();
  const before=s.pack.chapter;
  move(s,hideaway);assert.equal(prompt(s),'Read sightings');
  action(s,'interact');assert.equal(s.waypoint.outing,'buck');
  for(const [i,p] of [...tales].reverse().entries()){
    s.waypoint=outingGoal(s,p.id);move(s,p);
    assert.equal(prompt(s),p.ask);
    action(s,'interact');s=reload(s);
    assert.equal(s.outings.pages[p.id],1);assert.equal(s.waypoint.outing,p.id);
    assert.equal(recorded(s),i);
    advanceExplore(s,{},.1);
    if(p.id==='light')assert.equal(s.sky.label,'Midnight');
    if(p.id==='train')assert.equal(s.sky.label,'Rail fog');
    if(p.id==='buck')assert.equal(storyDeer(s,s.time).type,'stag');
    render(s);render(s,0);
    hike(s,destination(s));advanceExplore(s,{},5.5);
    if(prompt(s)==='Use Vision')action(s,'interact');
    assert.equal(prompt(s),p.act,p.id);
    action(s,'interact');s=reload(s);
    assert.equal(recorded(s),i+1);
  }
  assert.equal(destination(s),hideaway);
  move(s,hideaway);assert.equal(prompt(s),'Fit the brass scale');
  action(s,'interact');s=reload(s);
  assert.equal(s.pack.chapter,before);assert.equal(s.outings.scale,true);
  assert.equal(s.outfit.xp,275);
  assert.equal(outingGoal(s,'board'),null);
  const sanctuary=outingGoal(s,'buck');
  move(s,sanctuary);assert.equal(storyDeer(s,0).type,'stag');
});
test('a working beaver dam floods the shallows and both river portraits require aiming',()=>{
  let s=startExplore();
  move(s,river[1]);assert.equal(backwater(s,64,-449),false);
  advanceExplore(s,{},16);s=reload(s);
  assert.equal(s.outings.logs,3);assert.equal(backwater(s,64,-449),true);
  render(s);
  for(const p of river){
    move(s,p);s.waypoint=p;s.lens=true;
    const animal=riverAnimal(s,p.outing);
    s.yaw=Math.PI;assert.equal(riverPhoto(s,true),undefined);
    s.yaw=Math.atan2(animal.x-s.x,s.z-animal.z);
    s.pitch=Math.atan2(ground(s.x,s.z)+1.45-animal.y,distance(s,animal));
    assert.match(riverPhoto(s),/Save PNG/);
    riverPhoto(s,true);riverPhoto(s,true);
    assert.equal(s.waypoint,null);
  }
  s=reload(s);assert.equal(s.outfit.xp,40);assert.deepEqual(s.outings.photos,['eagle','beaver']);
});
test('Weston turn prompts, road grip, clearance, scenery and both bulbs use the same layout',()=>{
  let s=startExplore();
  assert.ok(travelToTown(s,westonArrival));
  assert.match(objective(s),/Schofield/);
  const pickup=s.sleds.find(p=>p.type==='pickup');
  Object.assign(pickup,{x:s.x,z:s.z,heading:s.heading});mountSled(s,pickup);
  advanceExplore(s,{forward:1},1.1);
  assert.ok(s.x>westonArrival.x+1);
  assert.equal(s.sled.surface.name,'Packed trail');
  s=startExplore();travelToTown(s,westonArrival);
  for(const [i,p] of westonTour.entries()){
    assert.equal(s.waypoint,p);
    hike(s,p);s=reload(s);
    assert.equal(s.waypoint,westonTour[i+1]??null);
    if(i>=2)assert.ok(render(s).labels.includes('Annabelle Ct'));
    else assert.ok(render(s).labels.includes(i?'E Jelinek Ave':'Von Kanel St'));
  }
  for(let x=1416;x<=1500;x++){
    const z=x<1454?1451:1452;
    move(s,{x,z});
    assert.equal(surface(s).name,'Packed trail');
    assert.ok(clearStep(s,x,z,2.25));
    assert.equal(ground(x,z),10.6);
    if(x===1416||x===1500)assert.equal(regionAt(s),'Annabelle Court');
  }
  for(const p of westonLots){
    move(s,p);
    const restored=reload(s);
    assert.ok(clearStep(restored,restored.x,restored.z));
  }
});
test('west Annabelle has a wooded, unobstructed turning circle and no houses or driveways',()=>{
  const s=startExplore();
  move(s,{x:1416,z:1451});
  assert.ok(!westonLots.some(p=>p.x<1460&&p.z>1440));
  assert.ok(westSpruces.length>10);
  for(const p of westSpruces)assert.ok(s.solids.some(o=>o.tree&&o.x===p.x&&o.z===p.z));
  for(let i=0;i<24;i++){
    const x=s.x+3.7*Math.cos(i*Math.PI/12),z=s.z+3.7*Math.sin(i*Math.PI/12);
    assert.ok(westonStreet(x,z)&&clearStep(s,x,z,2.25));
  }
  westonPavement(s,(x,y,z,w,h,d,color)=>assert.ok(color!==0x83949c||x>=1460||z<1440));
});
test('the last north-side driveway has four greeters, with Xena beside Maple and a clear road',()=>{
  const s=startExplore(),turn=westonTour.at(-1);
  move(s,{x:1493.67,z:turn.z});s.yaw=0;
  const home=westonLots.filter(p=>!p.title&&p.z<turn.z&&p.side===1).sort((a,b)=>b.x-a.x)[0];
  const draw=(t,photo=false)=>{
    const parts=[],labels=[];
    const people=cast();
    drivewayScene(s,t,(...p)=>parts.push(p),(...p)=>labels.push(p),photo,(x,z,yaw,coat,step,skate,size,key,action)=>{
      const r=people.actor({x,z,yaw,coat,key,t,...action});
      const arm=r.limb.find(o=>o.k===action.wave);
      const wrist=r.mesh.skeleton.bones[arm.hand];
      const tip=wrist.localToWorld(new Vector3(0,-.15,0));
      parts.push([tip.x,tip.y,tip.z]);
    });
    people.dispose();
    return {parts,labels};
  };
  const start=draw(0),later=draw(.42);
  assert.deepEqual(start.labels.map(p=>p.slice(5,7)),[['Brandon','Hi!'],['Amanda','Hi!'],['Maple','Hi!'],['Xena','Hi!']]);
  // Maple's tail extends to the left of her haunches as she wags.
  for(const {parts} of [start,later]){
    const tail=parts.filter(([x,y,,,,,,round])=>round&&x<maple.x-.36&&y<10.65+.6).sort((a,b)=>a[0]-b[0]);
    assert.equal(tail[0][6],0xffffff);
    assert.ok(tail.length>1&&tail.slice(1).every(part=>part[6]===0xffcf70));
  }
  assert.ok(distance(maple,xena)>.95&&distance(maple,xena)<1.25);
  for(const p of greeters){
    assert.ok(Math.abs(p.x-home.x)<home.w&&p.z>home.z+home.d&&p.z<turn.z);
    assert.ok(!westonStreet(p.x,p.z)&&clearStep(s,p.x,p.z,.42));
    if(p===xena){
      // The two fans of bright flight feathers move with the wings.
      for(const side of [-1,1]){
        const feathers=start.parts.filter(([x,,,,,,,round,,,,lit])=>lit&&round&&(x-p.x)*side>0);
        assert.equal(feathers.length,5);
        assert.ok(feathers.some(part=>Math.abs(part[0]-later.parts[start.parts.indexOf(part)][0])>.02));
      }
      continue;
    }
    // Look for motion above the shoulder or in the Lab's raised paw.
    const lab=p===maple;
    assert.ok(start.parts.some(([x,y,z],i)=>Math.abs(x-p.x)<.88&&
      y>10.65+(lab?.45:1.6)&&y<10.65+(lab?.69:2)&&
      Math.hypot(x-later.parts[i][0],y-later.parts[i][1],z-later.parts[i][2])>.06),p.name);
  }
  assert.deepEqual(draw(.42,true),{parts:later.parts,labels:[]});
  const {labels}=render(s);
  assert.ok(labels.includes('Maple')&&labels.includes('Xena'));
  s.chatter.ambient=false;
  assert.deepEqual(draw(0),{parts:start.parts,labels:[]});
  s.chatter.ambient=true;
  move(s,westonTour[2]);assert.equal(draw(0).labels.length,0);
  assert.notEqual(prompt(s),'Say hi');
});
test('Say hi works after a reload with neighbors muted and lets Xena finish before dispatch',()=>{
  const original=startExplore();
  move(original,{x:1493.67,z:1452});
  original.chatter.ambient=false;original.minutes=750;original.waypoint=westonTour.at(-1);
  const s=reload(original);
  assert.equal(prompt(s),'Say hi');
  action(s,'interact');action(s,'interact');
  assert.equal(s.waypoint,westonTour.at(-1));
  s.waypoint=null;
  alertRadio(s,s.calls[0],true);
  advanceExplore(s,{},15);
  const lines=s.chatter.history.slice().reverse();
  assert.deepEqual(lines.slice(0,4).map(o=>o.who),['Brandon','Amanda','Maple','Xena']);
  assert.ok(lines.slice(0,4).every(o=>o.line.startsWith('Hi')));
  assert.equal(lines[4].who,'Dispatch');
  move(s,{x:1493.67,z:1440.5});
  assert.notEqual(prompt(s),'Say hi');
});
test('absent and corrupt records cannot award discoveries, rescue or a waypoint',()=>{
  const data=progress(startExplore());
  delete data.outings;assert.equal(resumeExplore(data).outings.fish,0);
  data.outings={fish:44,angler:{x:Infinity},pages:{giant:-1,buck:3},photos:['robot'],pin:'fish',scale:true,logs:3.5};
  const s=resumeExplore(data);
  assert.equal(s.outings.fish,0);assert.equal(s.outings.scale,false);assert.equal(recorded(s),0);
  assert.deepEqual(s.outings.photos,[]);assert.equal(s.outings.logs,0);assert.equal(s.waypoint,null);
});
