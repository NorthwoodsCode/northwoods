import {homes,countyStops} from './county-sites.js';
import {route,obstacle} from './navigation.js';
import {clearApproach} from './free-ride.js';
import {vehicles} from './fleet.js';
import {blocks,distance,places,radius,eastEdge,southEdge,northLimit} from './region.js';
import {landmarks as eastLandmarks} from './east-land.js';
import {eastStops} from './east-plan.js';
import {hallFootprint,hotel} from './wittenberg.js';
import {landmarks,metroStops} from './metro-plan.js';
import {casinoHall,watersmeet} from './lakeland.js';
import {rail,shops,storefronts} from './junction.js';
import {street} from './district.js';
import {clinic,hut,warming,supper,musky} from './town-sites.js';
import {westonLots} from './weston.js';
import {deckHalf} from './waystations.js';
import {networkRoute,profile,bridgeAt} from './route-network.js';
import {maneuvers} from './directions.js';

// Invert the two atlas projections. The real Wisconsin reference has no pins.
export function mapCenter(s,north){
  if(north)return {x:0,z:-660};
  if(!s||s.x<=radius&&s.z<=radius)return {x:0,z:0};
  const x=Math.max(0,Math.min(s.x,eastEdge-radius));
  return {x,z:Math.max(x>radius?northLimit(x)+radius:0,Math.min(s.z,southEdge-radius))};
}
export function mapPin(u,v,north,s){
  const extent=north?720:2*radius;
  const center=mapCenter(s,north);
  const x=center.x+(u-.5)*extent;
  return {x,z:Math.max(northLimit(x),center.z+(v-.5)*extent),pin:true,name:'GPS pin'};
}

// Preserve the original map click in saves. Only route to a different
// location when the building has an authored public side or entrance.
const entrances=[
  ...homes.map(p=>[{x:p.x,z:p.z-5,w:4.4,d:3.4},p]),
  ...countyStops.map(p=>[{x:p.x,z:p.z-3.55,w:2.5,d:1.36},p]),
  ...[hallFootprint,hotel].map(b=>[b,eastStops.find(p=>p.name==='Ho-Chunk Gaming')]),
  ...eastLandmarks.map(b=>[b,eastStops.find(p=>p.name===b.title)??{
    x:b.x+(b.face==='E'?1:b.face==='W'?-1:0)*(b.w+2.8),
    z:b.z+(b.face==='S'?1:b.face==='N'?-1:0)*(b.d+2.8),name:b.title}]),
  ...landmarks.map(b=>[b,metroStops.find(p=>p.name===(b.kind==='hall'?'Municipal Center':
    b.kind==='hospital'?'Marshfield Medical Center':b.title))]),
  ...street.map(p=>[p.block,p]),
  [blocks.find(b=>b.lot==='clinic'),clinic],[hut,warming],[supper,musky],[casinoHall,watersmeet],
  ...storefronts.map((b,i)=>[b,shops[i]]),
  ...westonLots.map(b=>[b,{x:b.x+(b.title?0:1.67),z:b.z+b.side*(b.d+2),name:b.title||'Driveway'}])
].map(([building,{x,z,name}])=>({building,stop:{x,z,name,pin:true,access:true}}));
export function pinAccess(goal){
  if(!goal?.pin||goal.access)return goal;
  return entrances.find(({building:b})=>Math.abs(goal.x-b.x)<=b.w&&Math.abs(goal.z-b.z)<=b.d)?.stop??goal;
}

// The local leg must reach a usable part of the bridge before turning
// across it. Keep the selected deck until we drive off the route.
function splitLeg(s,goal,plan){
  let length=0,previous=s;
  for(let i=0;i<plan.length;i++){
    const p=plan[i],bridge=bridgeAt(p);
    length+=distance(previous,p);previous=p;
    if(bridge&&bridgeAt(s)!==bridge&&Math.abs(s.x-bridge.x)>deckHalf+3){
      const entry={x:bridge.x+Math.sign(s.x-bridge.x)*(deckHalf+2),z:bridge.z};
      if(distance(s,entry)<45&&distance(s,entry)>3)return {target:entry,preview:plan.slice(i)};
    }
    if(length>=40&&i<plan.length-5)return {target:p,preview:plan.slice(i+1)};
  }
  return {target:goal,preview:[]};
}

function localLeg(s,goal,plan,mode){
  const {target,preview}=splitLeg(s,goal,plan);
  const parked=target===goal&&s.sleds.includes(goal);
  const landmark=places.includes(target)&&obstacle(s,target.x,target.z,0);
  const arrival=parked?Math.max(3.1,vehicles[goal.type].tail+.8):
    landmark?.r&&landmark.x===target.x&&landmark.z===target.z?landmark.r+mode.padding+.85:.8;
  const accept=parked?(x,z)=>clearApproach(s,goal,Math.hypot(x-goal.x,z-goal.z),{x,z}):null;
  const avoid=mode.boat||s.z< -249&&s.z> -543?mode.avoid:null;
  const points=route(s,s,target,{padding:mode.padding,avoid,arrival,accept,weight:mode.weight});
  const end=points.at(-1)??s;
  const reached=distance(end,target)<arrival&&(!accept||accept(end.x,end.z));
  // Never join a dead end to the far side of a wall with a solid line.
  return {points,preview:reached?preview:[],reached};
}

function finish(s,goal,mode,leg){
  const {points,preview,reached}=leg;
  const last=preview.at(-1)??points.at(-1)??s;
  const gap=distance(last,goal);
  const partial=!reached||preview.length>0&&gap>2;
  const after=preview.length&&gap<2?gap:0;
  const path={...leg,partial,mode,vehicle:s.sled,end:{x:goal.x,z:goal.z},lake:s.relay.lake,
    origin:{x:s.x,z:s.z},check:s.time+.42,retry:s.time+2,solids:s.solids,
    remaining:0,rerouted:0,air:!!s.sled?.flight};
  // Sum metres independently of the surface penalties used for pathfinding.
  const line=[...points,...preview];
  let tail=after,prev;
  for(const p of line){
    if(prev)tail+=distance(prev,p);
    prev=p;
  }
  path.tail=tail;
  path.cues=maneuvers(path.origin,line,mode.type);
  return path;
}

function planTrip(s,goal,mode,spine){
  if(mode.type==='ufo'||s.sled?.flight)
    return finish(s,goal,mode,{points:[goal],preview:[],reached:true});
  if(mode.type==='train'){
    const stop={x:Math.max(rail.start,Math.min(rail.end,goal.x)),z:rail.z};
    return finish(s,goal,mode,{points:[stop],preview:[],reached:distance(stop,goal)<2});
  }
  // Short trips normally only need the collision grid. A crossing or
  // long way around a building may exceed it even for a nearby pin.
  const nearby=distance(s,goal)<42;
  let leg;
  if(!spine&&nearby){
    leg=localLeg(s,goal,[],mode);
    if(leg.reached?leg.points.length<48:distance(leg.points.at(-1)??s,goal)<3)
      return finish(s,goal,mode,leg);
  }
  const plan=spine??networkRoute(s,goal,mode);
  leg=localLeg(s,goal,plan,mode);
  if(!leg.reached&&spine&&plan.length)return planTrip(s,goal,mode);
  return finish(s,goal,mode,leg);
}

function blockedAhead(s,path){
  // Validate the entrance AND the visible part of the deck before
  // committing to a crossing. A queue or wreck can be past the local leg.
  for(const line of [path.points,path.preview]){
    for(const p of line){
      if(Math.abs(p.x-s.x)>56||Math.abs(p.z-s.z)>56)break;
      const wall=obstacle(s,p.x,p.z,path.mode.padding);
      if(wall&&!(line===path.preview&&wall.job==='river'))return true;
    }
  }
  return false;
}

// Match against a short forward window. An overpass or a later bend of
// the same loop must not count as driving the intervening kilometres.
function advance(s,path){
  const {points,mode}=path;
  let best=distance(s,path.origin),passed=0;
  for(let i=0;i<Math.min(16,points.length);i++){
    const d=distance(s,points[i]);
    if(d<best){best=d;passed=i+1;}
  }
  if(best>(mode.type?4.5:2.7))return false;
  for(let i=0;i<passed;i++){
    if(points.length>1)path.tail-=distance(points[0],points[1]);
    path.origin=points.shift();
    path.index=(path.index??0)+1;
  }
  return true;
}

export function gpsGuide(s,goal){
  if(!goal||s.room){s.gps=null;return null;}
  goal=pinAccess(goal);
  let path=s.gps;
  const direct=s.sled?.type==='ufo'||s.sled?.flight;
  const same=path&&path.vehicle===s.sled&&path.mode.type===s.sled?.type&&
    path.air===!!s.sled?.flight&&distance(path.end,goal)<1&&path.lake===s.relay.lake;
  if(!same)path=planTrip(s,goal,profile(s,goal));
  else if(!direct&&path.mode.type!=='train'){
    const off=!advance(s,path);
    const check=path.solids!==s.solids||s.time>=path.check;
    if(check){path.check=s.time+.42;path.solids=s.solids;}
    if(off||check&&blockedAhead(s,path)){
      path=planTrip(s,goal,path.mode);
      path.rerouted=s.time+1.25;
    }else if(path.points.length<10&&path.preview.length){
      const until=path.rerouted,phase=(path.phase??0)+(path.index??0);
      path=planTrip(s,goal,path.mode,path.points.concat(path.preview));
      path.rerouted=until;path.phase=phase%5;
    }else if(path.partial&&s.time>=path.retry)path=planTrip(s,goal,path.mode);
  }
  s.gps=path;
  const first=path.points[0]??path.preview[0]??path.origin;
  path.remaining=Math.max(0,path.tail+distance(s,first));
  const index=path.index??0;
  path.turn=path.cues.find(c=>c.index>index);
  path.turnDistance=path.turn?Math.max(0,path.remaining-path.turn.after):Infinity;
  path.estimated=!!path.preview.length;
  return path;
}

export function gpsPath(s,goal){
  return gpsGuide(s,goal)?.points??[];
}
