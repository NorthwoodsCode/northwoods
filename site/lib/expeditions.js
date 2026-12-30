import {homes} from './county-sites.js';
import {venues} from './games/venues.js';
import {westonArrival} from './weston.js';
import {junction} from './junction.js';
import {dartShacks} from './dart-venues.js';
import {fishingSpots} from './ice-fishing.js';
import {deerCamp} from './roads.js';
import {stewart} from './downtown.js';
import {worksites,powered} from './steam.js';
import {den,distance} from './region.js';
import {towns,watersmeet,townFor,clues,gates,pawTrail,levers,border} from './lakeland.js';

const titles=['The brass Hodag','Ice gates','Bear country','Switch yard','Headwaters'];
// Pulls commute and pulling twice cancels. Search each subset once, in
// order of size, so a compass-guided pull always shortens the solution.
const flips=[3,7,6];
const hints=Array.from({length:7},(_,bits)=>{
  for(const set of [1,2,4,3,5,6,7]){
    let result=bits;
    for(const [i,mask] of flips.entries())if(set&(1<<i))result^=mask;
    if(result===7)return levers.find((_,i)=>set&(1<<i));
  }
});
const limits={hodag:3,iceRun:gates.length,tracker:pawTrail.length+1,rail:7,lights:1};
export function newTrips(){
  // Bit i of rail represents the green light on switch i.
  return {visited:[],hodag:0,iceRun:0,tracker:0,rail:2,lights:0};
}
export const finished=(s,id)=>s.trips[id]===limits[id]&&!!townFor(id);
export const completed=s=>towns.filter(p=>finished(s,p.id)).length;
export const northernPhoto=s=>s.trips.tracker===pawTrail.length;
export function loadTrips(s,data){
  if(!data)return;
  const t=s.trips;
  if(Array.isArray(data.visited))t.visited=towns.filter(p=>data.visited.includes(p.id)).map(p=>p.id);
  for(const {id} of towns){
    const n=data[id];
    if(Number.isInteger(n)&&n>=0&&n<=limits[id])t[id]=n;
  }
  if(s.field.some(p=>p.job==='lights'&&!p.broken))t.lights=0;
}
export function tripGoal(s,id){
  const t=s.trips;
  if(finished(s,id))return null;
  if(id==='hodag')return clues[t.hodag];
  if(id==='iceRun')return gates[t.iceRun];
  if(id==='tracker')return pawTrail[t.tracker]??s.animals.find(p=>p.reserve);
  if(id==='rail')return hints[t.rail];
  if(id==='lights')return s.field.find(p=>p.job==='lights'&&!p.broken)??border;
  return null;
}
export const signalText=bits=>levers.map((_,i)=>bits&(1<<i)?'●':'○').join(' ');
export function tripHint(s,id){
  const t=s.trips;
  if(finished(s,id))return '✓ '+titles[towns.findIndex(p=>p.id===id)];
  if(id==='hodag')return ['Inspect the claw marks','Find the broken gear','Howl at the foundry'][t.hodag];
  if(id==='iceRun')return 'Cross ice gate '+(t.iceRun+1)+' of '+gates.length;
  if(id==='tracker')return northernPhoto(s)?'Photograph the forest bear':'Read bear tracks '+(1+t.tracker)+' of '+pawTrail.length;
  if(id==='rail')return 'Turn all lights green · '+signalText(t.rail);
  const p=tripGoal(s,id);
  return p===border?'Start the lake beacon':p.weapon===2?'Fireball · West pump':'Laser · East pump';
}
function complete(s,id){
  if(s.book.track===id)s.book.track=null;
  if(completed(s)===towns.length)return 'Five towns restored · Borealis den lights unlocked';
  return {hodag:'The brass Hodag awakens',iceRun:'Eagle River · Ice crossing complete',
    tracker:'Boulder Junction · Bear portrait logged',rail:'Conover · Steam line restored',
    lights:'Land O’ Lakes · Headwaters lit'}[id];
}
export function tripStep(s){
  if(s.z> -485)return '';
  const t=s.trips;
  for(const town of towns){
    if(distance(s,town)>32||t.visited.includes(town.id))continue;
    t.visited.push(town.id);
    return town.name+' · Travel unlocked';
  }
  const gate=gates[t.iceRun];
  if(gate&&Math.abs(s.z-gate.z)<1.35&&Math.abs(s.x-gate.x)<3.4&&!s.lift){
    t.iceRun++;
    if(finished(s,'iceRun'))return complete(s,'iceRun');
    return 'Gate '+t.iceRun+' lit · Follow the amber arch';
  }
  return '';
}
export function tripPrompt(s){
  if(s.z> -490||s.lift||s.vertical)return '';
  const t=s.trips;
  if(t.hodag<2&&distance(s,clues[t.hodag])<3.5)return t.hodag?'Examine gear':'Read claw marks';
  if(t.tracker<pawTrail.length&&distance(s,pawTrail[t.tracker])<3.2)return 'Read tracks';
  if(!finished(s,'rail')){
    const index=levers.findIndex(p=>distance(s,p)<3.2);
    if(index>=0)return 'Pull switch '+(index+1);
  }
  if(!t.lights&&distance(s,border)<4.8&&tripGoal(s,'lights')===border)return 'Start beacon';
  return '';
}
export function tripInteract(s){
  const command=tripPrompt(s);
  if(!command)return '';
  const t=s.trips;
  if(command==='Read tracks'){
    t.tracker++;
    return northernPhoto(s)?'Fresh trail · Frame the bear with the wildlife lens':'Tracks lead northwest · Follow the prints';
  }
  if(command.startsWith('Pull')){
    const i=levers.findIndex(p=>distance(s,p)<3.2);
    t.rail^=flips[i];
    return finished(s,'rail')?complete(s,'rail'):'Each switch flips its neighbors · '+signalText(t.rail);
  }
  if(command==='Start beacon'){
    t.lights=1;
    return complete(s,'lights');
  }
  return ++t.hodag===1?'Brass shavings · Look east for a broken gear':'The gear bears a wolf emblem · Howl at the foundry';
}
export function tripHowl(s){
  if(s.trips.hodag!==2||distance(s,clues[2])>6||s.lift)return '';
  s.trips.hodag=3;
  return complete(s,'hodag');
}
export function tripPhoto(s,p){
  if(!p?.reserve||!northernPhoto(s))return '';
  s.trips.tracker++;
  return complete(s,'tracker');
}

export function canTravel(s){
  return !s.rec&&!s.casino&&!s.darts&&!s.fishing&&!s.sled&&!s.room&&!s.lift&&!s.vertical&&s.stage!==2&&!s.shots.some(p=>!p.done);
}
export function travelTo(s,p){
  const workshop=worksites.includes(p)&&powered(s,p);
  const fishing=fishingSpots.includes(p),lake=fishing||dartShacks.includes(p),outing=lake||homes.includes(p)||venues.includes(p)||p===westonArrival||p===junction||p===stewart||p===deerCamp||p===watersmeet;
  if(!canTravel(s)||outing&&s.boss||lake&&p.town&&!s.trips.visited.includes(p.town))return false;
  if(!workshop&&p!==den&&!outing&&(!towns.includes(p)||!s.trips.visited.includes(p.id)))return false;
  // Stand beside the hole so Timber does not obscure the bobber.
  const x=p.x+(fishing?1.5:0),z=p.z+(p===den?-5:fishing?2.4:workshop||outing?0:7);
  const arrive=(o,offset)=>Object.assign(o,{x:x+offset,z,vx:0,vz:0,
    pace:0,lift:0,heading:0,detour:null});
  arrive(s,0);
  if(s.stage===3){
    arrive(s.companion,workshop?0:2);if(workshop)s.companion.z+=2;s.trail=[{x:s.x,z:s.z,lift:0}];
  }
  s.waypoint=s.path=s.cameraSpring=null;
  // Visiting a town only continues its expedition if the player pinned it.
  s.book.track=towns.includes(p)&&s.book.track===p.id&&!finished(s,p.id)?p.id:null;
  s.yaw=s.impact=s.stress=s.skid=0;s.pitch=.096;
  return true;
}
