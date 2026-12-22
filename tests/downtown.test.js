import test from 'node:test';
import assert from 'node:assert/strict';
import {action,advanceExplore,prompt,startExplore,travelToTown,progress,resumeExplore,streamValley,destination,distance,objective} from '../site/lib/roam.js';
import {downtownRoute,stewart,streetAt,westSpans} from '../site/lib/downtown.js';
import {current} from '../site/lib/free-ride.js';
import {blocks,city,ground,regionAt} from '../site/lib/region.js';
import {clearStep} from '../site/lib/navigation.js';
import {gpsPath} from '../site/lib/gps.js';
import {deckY,deckHalf} from '../site/lib/waystations.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function depart(){
  const s=startExplore();
  assert.ok(travelToTown(s,stewart));
  assert.equal(distance(s,stewart),0);
  assert.match(objective(s),/Stewart Avenue/);
  return s;
}
test('both downtown spans connect the banks with level, clear approaches',()=>{
  const s=startExplore();
  for(const p of westSpans){
    s.x=p.x;s.z=p.z;streamValley(s);
    for(let x=p.x-deckHalf-4;x<=p.x+deckHalf+4;x+=.5){
      assert.ok(streetAt(x,p.z));
      assert.ok(clearStep(s,x,p.z,1.3));
      assert.ok(!current(x,p.z));
      assert.ok(Math.abs(ground(x,p.z)-deckY)<.15);
    }
  }
  const tower=blocks.find(p=>p.high),grand=blocks.find(p=>p.lot==='grand');
  assert.ok(tower.x>westSpans[1].x+deckHalf&&tower.x<city.x&&tower.z<city.z);
  assert.equal(grand.z,city.z);
  assert.ok(grand.x-grand.w-city.x>=30);
});

test('walk from Stewart over the river, reload at the tower and cross the square to the Grand',()=>{
  let s=depart();
  const stops=[];
  for(let i=0;i<780&&s.waypoint;i++){
    const p=destination(s);
    if(stops.at(-1)!==p.name){
      stops.push(p.name);
      if(p.name==='Dudley Tower'){
        s=reload(s);assert.equal(destination(s),p);
      }
    }
    const next=gpsPath(s,p).find(q=>distance(s,q)>2.4)??p;
    s.yaw=Math.atan2(next.x-s.x,s.z-next.z);
    advanceExplore(s,{forward:1},.1);
  }
  assert.deepEqual(stops,['Stewart Avenue','Scott Street','Wisconsin River','Dudley Tower','Third Street','The 400 Block','Cross the square','Grand Theater']);
  assert.equal(s.waypoint,null);
  assert.match(s.message,/tour complete/);
  assert.equal(regionAt(s),'Grand Theater');
});
test('the Stewart sedan can drive the tour around the plaza to Fourth Street',()=>{
  let s=depart();
  const car=s.sleds.find(p=>p.home==='Downtown');
  for(let i=0;i<35&&distance(s,car)>3.2;i++){
    s.yaw=Math.atan2(car.x-s.x,s.z-car.z);
    advanceExplore(s,{forward:1},.05);
  }
  assert.equal(prompt(s),'Drive sedan');
  action(s,'interact');assert.equal(s.sled,car);
  const turns=downtownRoute(s);
  assert.deepEqual(turns.slice(-3).map(p=>p.name),['Jefferson Street','Fourth Street','Grand Theater']);
  for(const p of turns){
    for(let i=0;i<370&&distance(s,p)>2.7;i++){
      const angle=Math.atan2(p.x-s.x,s.z-p.z)-s.heading;
      const right=3*Math.atan2(Math.sin(angle),Math.cos(angle));
      advanceExplore(s,{forward:.21,right},1/15);
    }
    assert.ok(distance(s,p)<=2.7,'Blocked going to '+p.name+' at '+s.x+', '+s.z);
    if(p.name==='Third Street'){
      s=reload(s);assert.equal(s.sled?.home,'Downtown');
    }
  }
  assert.equal(s.waypoint,null);
  assert.equal(s.sled.damage,0);
});

test('old saves inside the new storefronts recover on foot and behind the wheel',()=>{
  const data=progress(startExplore());
  Object.assign(data,{x:136,z:-336});
  const wolf=resumeExplore(data);
  assert.ok(clearStep(wolf,wolf.x,wolf.z));
  assert.ok(distance(data,wolf)<12);
  data.sleds=[{home:'Downtown',x:data.x,z:data.z,heading:Math.PI/2,riding:true}];
  const driver=resumeExplore(data);
  assert.equal(driver.sled?.home,'Downtown');
  assert.equal(distance(driver,driver.sled),0);
  for(const d of [-1.33,0,1.33])assert.ok(clearStep(driver,driver.x+d,driver.z,1.12));
  assert.equal(distance(reload(driver),driver),0);
});
