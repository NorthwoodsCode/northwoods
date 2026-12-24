import {route} from './navigation.js';
import {vehicles,current,boatBlocked} from './free-ride.js';
import {floats} from './fleet.js';
import {streetAt} from './downtown.js';
import {westonStreet} from './weston.js';
import {lanes,roadBounds} from './roads.js';
import {trailHalfWidth,sledDistance,trailApproach} from './sled-trails.js';
import {thinZones,thinIceAt} from './travel.js';
import {distance,radius} from './region.js';
import {northEdge,trailDistance} from './lakeland.js';
import {bridges,deckHalf,riverX} from './waystations.js';

// Invert the two atlas projections. The real Wisconsin reference has no pins.
export function mapPin(u,v,north){
  const extent=north?720:2*radius;
  return {x:(u-.5)*extent,z:Math.max(northEdge,(v-.5)*extent-(north?660:0)),pin:true,name:'GPS pin'};
}

// Land vehicles need a bridge. Aim for the near entrance first,
// then stay between the bridge rails until the far end is clear.
function crossing(s,goal){
  if(s.z> -282||s.z< -495||goal.z> -282)return goal;
  const bank=Math.sign(s.x-riverX(s.z)),end=Math.sign(goal.x-riverX(Math.max(-495,goal.z)));
  for(const p of bridges){
    if(Math.abs(s.z-p.z)<3&&Math.abs(s.x-p.x)<deckHalf+1)
      return Math.abs(goal.z-p.z)<3&&Math.abs(goal.x-p.x)<deckHalf?goal:{x:p.x+end*(deckHalf+3),z:p.z};
  }
  if(bank===end)return goal;
  let next=goal,best=Infinity;
  for(const p of bridges){
    const entry={x:p.x+bank*(deckHalf+3),z:p.z};
    const cost=distance(s,entry)+distance(p,goal);
    if(cost<best){next=distance(s,entry)<3?p:entry;best=cost;}
  }
  return next;
}

const onRoad=(x,z)=>streetAt(x,z)||westonStreet(x,z)||
  (z>=roadBounds.north&&z<=roadBounds.south&&lanes.some(p=>Math.abs(x-p.x)<=p.w+3&&Math.abs(z-p.z)<=p.d+3));
const onTrail=(x,z)=>sledDistance(x,z)<trailHalfWidth||trailDistance(x,z)<3;
// Prefer the route the player joined. It remains possible to leave a road
// for a driveway, cut around a parked truck or reach an off-trail pin.
function localWeight(s){
  if(floats(s.sled)||s.sled?.flight)return null;
  const follow=s.sled?.type==='sled'&&onTrail(s.x,s.z)?onTrail:
    s.sled&&onRoad(s.x,s.z)?onRoad:null;
  const ice=thinZones.some(p=>distance(s,p)<80);
  if(!follow&&!ice)return null;
  return (x,z)=>ice&&thinIceAt(x,z,s.relay.lake)?8:follow&&!follow(x,z)?2.4:1;
}

// Route only through loaded collision tiles. Keep this cache separate from
// the companion's scent trail and discard it when switching vehicles.
export function gpsPath(s,goal){
  if(!goal||s.room)return [];
  if(s.sled?.type==='ufo')return [goal];
  const path=s.gps;
  if(path&&path.vehicle===s.sled&&distance(path.end,goal)<1&&distance(path,s)<1.6&&path.until>s.time)
    return path.points;
  const padding=s.sled?vehicles[s.sled.type].radius+.48:.95;
  const boat=floats(s.sled);
  const avoid=boat?boatBlocked:s.sled&&s.z< -249&&s.z> -543?current:null;
  let target=s.sled&&!boat?crossing(s,goal):goal;
  if(target===goal&&s.sled?.type==='sled'&&sledDistance(s.x,s.z)<trailHalfWidth&&sledDistance(goal.x,goal.z)<trailHalfWidth)
    target=trailApproach(s,goal);
  // Approach a parked machine from the near side, inside interaction range.
  const arrival=target===goal&&s.sleds.includes(goal)?Math.max(3.1,vehicles[goal.type].tail+.8):.8;
  const points=route(s,s,target,{padding,avoid,arrival,weight:localWeight(s)});
  s.gps={vehicle:s.sled,x:s.x,z:s.z,end:{x:goal.x,z:goal.z},points,until:s.time+.9};
  return points;
}
