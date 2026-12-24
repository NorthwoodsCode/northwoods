import {route} from './navigation.js';
import {vehicles,current,boatBlocked} from './free-ride.js';
import {distance,radius} from './region.js';
import {northEdge} from './lakeland.js';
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

// Route only through loaded collision tiles. Keep this cache separate from
// the companion's scent trail and discard it when switching vehicles.
export function gpsPath(s,goal){
  if(!goal||s.room)return [];
  const path=s.gps;
  if(path&&path.vehicle===s.sled&&distance(path.end,goal)<1&&distance(path,s)<1.6&&path.until>s.time)
    return path.points;
  const padding=s.sled?vehicles[s.sled.type].radius+.48:.95;
  const boat=s.sled?.type==='boat'||s.sled?.type==='jetski';
  const avoid=boat?boatBlocked:s.sled&&s.z< -249&&s.z> -543?current:null;
  const target=s.sled&&!boat?crossing(s,goal):goal;
  // Approach a parked machine from the near side, inside interaction range.
  const arrival=target===goal&&s.sleds.includes(goal)?Math.max(3.1,vehicles[goal.type].tail+.8):.8;
  const points=route(s,s,target,{padding,avoid,arrival});
  s.gps={vehicle:s.sled,x:s.x,z:s.z,end:{x:goal.x,z:goal.z},points,until:s.time+.9};
  return points;
}
