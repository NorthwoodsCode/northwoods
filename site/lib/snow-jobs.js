// Each orange marker is one four-metre section. Parking bays and routes
// share an origin, but a moved truck never moves its contract.
import {reputationChange} from './reputation.js';
import {remember} from './chatter.js';
import {distance,shoreDistance} from './region.js';
import {onDeck} from './waystations.js';

const routes=[
  ['Den service trail',-22,14,Math.PI,6,35],
  ['Wausau eastbound',155,-395,Math.PI/2,15,90],
  ['Marathon farms',-312,-448.45,Math.PI/2,11,65],
  ['Hatley trail',366,-217,Math.PI/2,15,85]
];
export const plowBays=routes.map(([name,x,z,h])=>[name,x,z,h,'plow']);
export const supplies=[['mix','Trail mix',10],['heat','Heat pack',15]];
const day=s=>Math.floor(s.minutes/1440);
export function loadJobs(s,data){
  const jobs=routes.map(([name,x,z,heading,n,pay])=>{
    const flags=data?.cleared?.[name];
    const valid=Array.isArray(flags)&&flags.length===n&&flags.every(v=>typeof v==='boolean')&&
      (data.day===day(s)||flags.includes(false));
    const sections=Array.from({length:n},(_,i)=>({
      x:x+(6+i*4)*Math.sin(heading),z:z-(6+i*4)*Math.cos(heading),heading,
      clear:valid&&flags[i]
    }));
    const next=sections.find(o=>!o.clear);
    return {name,pay,sections,snowJob:true,done:!next,x:next?.x??x,z:next?.z??z};
  });
  s.works={jobs,day:day(s),tracks:[],cash:Number.isSafeInteger(data?.cash)&&data.cash>=0?data.cash:0};
  if(!s.book.track&&!s.waypoint)s.waypoint=jobs.find(j=>!j.done&&j.name===data?.tracked)??null;
}
export function saveJobs(s){
  return {day:s.works.day,cash:s.works.cash,tracked:s.waypoint?.snowJob?s.waypoint.name:undefined,
    cleared:Object.fromEntries(s.works.jobs.map(j=>[j.name,j.sections.map(o=>o.clear)]))};
}
export function refreshJobs(s){
  if(!s.works||day(s)===s.works.day)return;
  s.works.day=day(s);
  for(const j of s.works.jobs)if(j.done){
    for(const o of j.sections)o.clear=false;
    j.done=false;j.x=j.sections[0].x;j.z=j.sections[0].z;
  }
}
export function buySupply(s,id){
  const item=supplies.find(([key])=>key===id);
  if(!item||s.works.cash<item[2]||s.outfit[id]>=9)return false;
  s.works.cash-=item[2];s.outfit[id]++;remember(s,'purchase');remember(s,id);return true;
}
export const cleared=j=>j.sections.filter(o=>o.clear).length;
export function jobTarget(s){
  const j=s.waypoint;
  if(!j?.snowJob)return;
  if(s.sled?.type==='plow')return j;
  // Prefer the truck at the assignment, unless the player already moved it away.
  const assigned=s.sleds.find(p=>p.type==='plow'&&p.home===j.name);
  if(assigned&&!assigned.ridden)return assigned;
  let best=null,cost=Infinity;
  for(const p of s.sleds)if(p.type==='plow'){
    const d=distance(s,p)+distance(p,j);
    if(d<cost){best=p;cost=d;}
  }
  return best;
}
export function snowGoal(s){
  const j=s.waypoint;
  if(s.sled?.type!=='plow')return 'Pick up a snowplow';
  return j.name+' · '+cleared(j)+' / '+j.sections.length;
}
export function bladeAction(s){
  const p=s.sled;
  p.blade=!p.blade;
  if(p.blade)remember(s,'blade');
  return p.blade?'Blade down · Drive through the markers':'Blade raised';
}
export function plowStep(s,p){
  if(!p.blade||!(p.speed>0))return;
  const f=Math.sin(p.heading),g=Math.cos(p.heading);
  const x=p.x+f*3,z=p.z-g*3;
  if(!Number.isFinite(x)||!Number.isFinite(z)||shoreDistance(x,z)<=0&&!onDeck(x,z))return;
  const {tracks,jobs}=s.works;
  const last=tracks.at(-1);
  if(!last||Math.hypot(x-last.x,z-last.z)>.66){
    tracks.push({x,z,heading:p.heading});
    if(tracks.length>96)tracks.shift();
  }
  for(const j of jobs){
    if(j.done||distance(j,p)>j.sections.length*4+6)continue;
    for(const o of j.sections){
      if(o.clear)continue;
      const dx=o.x-x,dz=o.z-z;
      if(Math.abs(dx*f-dz*g)>.55||Math.abs(dx*g+dz*f)>1.27)continue;
      o.clear=true;
      const next=j.sections.find(q=>!q.clear);
      if(next){
        j.x=next.x;j.z=next.z;
        if(!s.waypoint&&!s.book.track)s.waypoint=j;
      }else{
        remember(s,'paid');reputationChange(s,1);
        j.done=true;s.works.cash+=j.pay;s.works.paid=true;
        if(s.waypoint===j)s.waypoint=null;
        s.message=j.name+' cleared · +$'+j.pay+' · Balance $'+s.works.cash;
        s.until=s.time+5;
      }
      s.gps=null;
    }
  }
}
// Drive over a cleared strip for packed traction. The short free-form
// swath is transient. Contract sections stay cleared until the next shift.
export function plowed(s){
  if(!s.works)return false;
  for(const j of s.works.jobs){
    if(distance(j,s)>j.sections.length*4+3)continue;
    for(const o of j.sections)if(o.clear&&distance(s,o)<2.15)return true;
  }
  const a=s.works.tracks;
  for(let i=a.length-1;i>=0;i--)if(distance(s,a[i])<1.35)return true;
  return false;
}
export function snowSections(s,draw){
  for(const j of s.works.jobs)for(const o of j.sections)if(distance(s,o)<65)draw(o,o.clear?'bank':'drift');
  for(const o of s.works.tracks)if(distance(s,o)<45)draw(o,'swath');
}
// Shape callbacks use local lateral, vertical and forward offsets so the
// snowbanks and cleared strips follow the slope in either renderer.
export function snowParts(kind,box){
  if(kind==='drift'){
    box(0,.103,0,2.45,.22,3.87,0xe6f5ff);
    box(-.15,.25,.21,1.94,.151,2.92,0xf3fbff);
    for(const side of [-1,1]){
      box(1.52*side,.44,0,.077,.87,.077,0x8b5935);
      box(1.52*side,.82,0,.124,.29,.125,0xff731c);
      box(1.52*side,.82,0,.132,.073,.133,0xffecbb);
    }
  }else{
    const d=kind==='bank'?3.99:.91;
    box(0,.012,0,2.45,.039,d,0x6a879a);
    for(const side of [-1,1])box(1.42*side,.095,0,.398,.224,d,0xc6e3f4);
  }
}
