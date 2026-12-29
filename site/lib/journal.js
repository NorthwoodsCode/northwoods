// Side trips are independent of the rescue and relay. A single optional
// tracking choice overrides the compass without resetting either story.
import {stuntBadges} from './stunts.js';
import {bonusSpecies} from './habitats.js';
import {worksites,powered} from './steam.js';
import {distance,ground} from './region.js';
import {bridgeLamps,camps,bottom,summit,cache,wreck,northRoute} from './waystations.js';
import {pumps,townFor,towns} from './lakeland.js';
import {finished,completed,loadTrips,tripGoal,tripHint,tripPhoto} from './expeditions.js';

export const species=['Deer','Fox','Hare','Owl','Bear'];
const album=[...species,...bonusSpecies,'UFO'];
export const photoCount=(s,list)=>list.filter(name=>s.book.photos.includes(name)).length;
export const jobs=[
  {id:'hearth',name:'Hearth keeper',reward:'Copper coil · 30% less weapon heat',theme:'Ember',color:0xff7135},
  {id:'river',name:'River lights',reward:'Prism · 50 m laser range',theme:'Glacier',color:0x70dcff},
  {id:'lift',name:'Last chair',reward:'Drive belt · Lift travel',theme:'Evergreen',color:0xa8ef89},
  {id:'fox',name:'Fox tracks',reward:'Mainspring · 9 s scent trail',theme:'Rose',color:0xff93aa},
  {id:'album',name:'Wild portraits',reward:'Aurora lights for the den',theme:'Aurora',color:0x57ffcb},
  {id:'north',name:'US 51 north',reward:'North Star lights for the den',theme:'North Star',color:0xbea3ff}
];
const polar={id:'polar',theme:'Borealis',color:0x71fbe7};
const styles=[...jobs,polar];
export function fieldTargets(){
  const target=(p,job,r,h,weapon)=>({...p,job,y:ground(p.x,p.z),r,h,weapon,broken:false});
  return [...camps.map(p=>target(p,'hearth',.84,1.3,2)),
    ...bridgeLamps.map(p=>target(p,'river',.52,3,0)),target(wreck,'lift',1.35,2.35,1),
    ...pumps.map((p,i)=>target(p,'lights',1.2,3.4,i?0:2))];
}
export function newJournal(){
  return {track:null,belt:false,lift:false,fox:0,cache:false,photos:[],theme:null,stamps:0};
}
export function earned(s,id){
  if(id==='polar')return completed(s)===towns.length;
  if(townFor(id))return finished(s,id);
  if(id==='north')return s.book.stamps===northRoute.length;
  if(id==='album')return species.every(name=>s.book.photos.includes(name));
  if(id==='fox')return s.book.cache;
  if(id==='lift')return s.book.lift;
  return (id==='river'||id==='hearth')&&!s.field.some(t=>t.job===id&&!t.broken);
}
export const scentDuration=s=>s.book.cache?9:5;
export const denStyle=s=>styles.find(j=>j.id===s.book.theme);
export function changeDen(s){
  const available=[null,...styles.filter(j=>earned(s,j.id)).map(j=>j.id)];
  s.book.theme=available[(available.indexOf(s.book.theme)+1)%available.length];
}
export function journalSave(s){
  return {...s.book,photos:[...s.book.photos],hits:s.field.map(p=>p.broken),
    trips:{...s.trips,visited:[...s.trips.visited]}};
}
export function loadJournal(s,data){
  if(!data)return;
  const b=s.book;
  if(Array.isArray(data.hits))s.field.forEach((p,i)=>p.broken=data.hits[i]===true);
  loadTrips(s,data.trips);
  b.belt=s.field[4].broken&&data.belt===true;
  b.lift=b.belt&&data.lift===true;
  b.fox=[1,2,3].includes(data.fox)?data.fox:0;
  b.cache=b.fox===3&&data.cache===true;
  if(Number.isInteger(data.stamps)&&data.stamps>=0&&data.stamps<=northRoute.length)b.stamps=data.stamps;
  if(Array.isArray(data.photos))b.photos=album.filter(k=>data.photos.includes(k));
  if(styles.some(j=>j.id===data.theme)&&earned(s,data.theme))b.theme=data.theme;
  if(data.track==='story'&&!s.relay.lit)b.track='story';
  if((jobs.some(j=>j.id===data.track)||townFor(data.track))&&!earned(s,data.track))b.track=data.track;
}
export function subjectName(p){return p.species??'Deer';}
export function photoGoal(s){
  let best=null,range=Infinity;
  for(const group of [s.animals,s.deer])for(const p of group){
    if(!species.includes(subjectName(p))||s.book.photos.includes(subjectName(p)))continue;
    const d=distance(s,p);
    if(d<range){best=p;range=d;}
  }
  return best;
}
export function jobGoal(s,id=s.book.track){
  if(!id||earned(s,id))return null;
  if(townFor(id))return tripGoal(s,id);
  if(id==='album')return photoGoal(s);
  if(id==='north')return northRoute[s.book.stamps];
  if(id==='fox')return s.book.fox===3?cache:s.animals[0];
  if(id==='lift')return s.book.belt?bottom:s.field[4];
  const choices=s.field.filter(p=>p.job===id&&!p.broken);
  return choices.length===2&&distance(s,choices[1])<distance(s,choices[0])?choices[1]:choices[0];
}
export function jobHint(s,id=s.book.track){
  const target=jobGoal(s,id);
  if(!target)return '';
  if(townFor(id))return tripHint(s,id);
  if(id==='north')return 'Stamp · '+target.name;
  if(id==='album')return 'Photograph '+(target.species==='Owl'?'an ':'a ')+subjectName(target).toLowerCase();
  if(id==='fox')return s.book.fox===3?'Open the cache':s.book.fox?'Follow the red fox':'Find the red fox';
  if(id==='lift')return s.book.belt?'Fit the belt at Granite Peak':target.broken?'Salvage the drive belt':'Free the snowcat with tracers';
  const last=s.field.some(p=>p.job===id&&p.broken);
  return (id==='river'?'Laser · ':'Fireball · ')+target.name+(last?' (2/2)':'');
}
export function badges(s){
  return [s.book.photos.includes('UFO')&&'Close encounter',s.events?.wins.trial&&'Circuit champion',s.events&&['surge','rescue','aurora'].every(id=>s.events.wins[id])&&'First responder',
    s.outfit?.xp>=125&&'Trail keeper',s.pack?.guardian&&'Guardian',s.pack?.pressure&&worksites.every(p=>powered(s,p))&&'Steam engineer',s.stage===3&&'Pack reunited',s.relay.lit&&'Beacon keeper',s.sightings.size===12&&'Tracker',
    jobs.slice(0,4).every(j=>earned(s,j.id))&&'Machinist',earned(s,'album')&&'Naturalist',
    earned(s,'north')&&'Northbound',earned(s,'polar')&&'Five towns',...stuntBadges(s)].filter(Boolean);
}
function finish(s,id){
  if(s.book.track===id)s.book.track=null;
  return jobs.find(j=>j.id===id).reward;
}
export function fieldHit(s,t){
  if(t.job==='lights')return tripHint(s,'lights');
  if(earned(s,t.job))return finish(s,t.job);
  if(t.job==='lift')return 'Snowcat open · Salvage the belt';
  return t.job==='river'?'Lamp powered · One bridge left':'Fire lit · One camp left';
}
export function logPhoto(s,p){
  if(!p)return '';
  const name=subjectName(p),bear=tripPhoto(s,p);
  if(s.book.photos.includes(name))return bear||name+' already logged';
  if(!album.includes(name))return '';
  s.book.photos.push(name);
  if(name==='UFO')return 'UFO logged · Close encounter badge';
  if(bonusSpecies.includes(name))return name+' · Bonus '+photoCount(s,bonusSpecies)+' / '+bonusSpecies.length;
  const result=earned(s,'album')?finish(s,'album'):name+' portrait · '+photoCount(s,species)+' / '+species.length;
  return bear||result;
}
export function fieldPrompt(s){
  if(s.lift||s.vertical)return '';
  const b=s.book;
  if(northRoute[b.stamps]&&distance(s,northRoute[b.stamps])<4.5)return 'Stamp journal';
  if(!b.cache&&b.fox===3&&distance(s,cache)<3.8)return 'Open cache';
  if(!b.belt&&s.field[4].broken&&distance(s,wreck)<4.3)return 'Take drive belt';
  if(b.belt&&!b.lift&&distance(s,bottom)<5)return 'Start chairlift';
  if(b.lift&&s.stage!==2&&!s.shots.some(p=>!p.done)){
    if(distance(s,bottom)<5)return 'Lift to crest';
    if(distance(s,summit)<5)return 'Lift to base';
  }
  if(s.field.some(p=>p.job==='hearth'&&p.broken&&distance(s,p)<4))return 'Warm up';
  return '';
}
export function fieldAction(s,command){
  if(!command||command!==fieldPrompt(s))return '';
  const b=s.book;
  if(command==='Stamp journal'){
    const post=northRoute[b.stamps++];
    return earned(s,'north')?finish(s,'north'):post.name+' · Next stop '+northRoute[b.stamps].name;
  }
  if(command==='Open cache'){b.cache=true;return finish(s,'fox');}
  if(command==='Take drive belt'){b.belt=true;return 'Drive belt found · Repair Granite Peak lift';}
  if(command==='Start chairlift'){b.lift=true;return finish(s,'lift');}
  if(command==='Warm up'){s.stamina=1;s.tired=false;return 'Warm by the fire · Stamina restored';}
  // Fast travel at the two lift terminals. Arrive outside the trigger,
  // with room for a companion and no stale detour, aim or velocity.
  const up=command==='Lift to crest',to=up?summit:bottom;
  const arrive=(p,x)=>Object.assign(p,{x:to.x+x,z:to.z+(up?-5.5:5.5),lift:0,vx:0,vz:0,pace:0,detour:null});
  arrive(s,0);
  if(s.stage===3){
    arrive(s.companion,2);s.trail=[{x:s.x,z:s.z,lift:0}];
  }
  s.path=s.cameraSpring=null;s.stress=s.impact=s.skid=0;
  return to.name;
}
