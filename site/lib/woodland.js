import {clearStep,solid,nearSolids} from './navigation.js';
import {distance,ground,shoreDistance} from './region.js';
import {wildlife,foxTrail} from './waystations.js';
import {sightings,sightingStep,visibleAnimal} from './sightings.js';
import {subjectName} from './journal.js';

const {sin,cos,atan2,abs,PI}=Math;
export function woodland(){
  return [...wildlife,...sightings].map((p,i)=>({...p,home:p,heading:p.heading??1.8+i,pace:0,phase:i,alert:0,
    lift:p.lift??(p.species==='Owl'?3.6:0)}));
}
// Like deer, these animals simulate only near the player. An encountered
// fox waits at each bend until Timber catches up, including after reload.
export function resumeFox(s){
  Object.assign(s.animals[0],foxTrail[s.book.fox]);
}
export function wildlifeStep(s,dt){
  let message='';
  for(const [i,p] of s.animals.entries()){
    const d=distance(s,p);
    if(d>65||!visibleAnimal(s,p))continue;
    if(p.focus){
      message=sightingStep(s,p,d,dt)||message;
      continue;
    }
    const owl=p.species==='Owl',bear=p.species==='Bear',hare=p.species==='Hare';
    const home=p.home;
    let face,speed=0;
    if(i===0&&!s.book.cache){
      const b=s.book;
      if(!b.fox&&d<8){
        b.fox=1;
        message='A red fox is waiting · Follow it';
      }
      const target=foxTrail[b.fox],gap=distance(p,target);
      if(gap>.15&&d<15){
        speed=Math.min(5.7,gap/dt);face=atan2(target.x-p.x,p.z-target.z);
      }else{
        face=atan2(s.x-p.x,p.z-s.z);
        if(gap<=.15&&b.fox&&b.fox<3&&d<6)b.fox++;
      }
    }else if(owl){
      const a=s.time*.52+i;
      p.x=home.x+cos(a)*4;p.z=home.z+sin(a)*3;
      p.lift=3.4+.52*cos(a*2);p.heading=atan2(-4*sin(a),-3*cos(a));p.phase=a*9;
      continue;
    }else{
      if(d<(bear?7:hare?5:6)||d<26&&(s.time-s.fired<.4||s.time-s.howl<.3))p.alert=s.time+1.5;
      if(p.alert>s.time){
        speed=bear?3.7:6.4;face=atan2(p.x-s.x,s.z-p.z);
      }else if(distance(p,home)>6){
        speed=1.7;face=atan2(home.x-p.x,p.z-home.z);
      }else if(d<13)face=atan2(s.x-p.x,p.z-s.z);
      else{
        speed=sin(s.time*.62+i)>.27?.89:0;
        face=i*2.1+s.time*.31;
      }
    }
    const angle=face-p.heading;
    p.heading+=Math.max(-dt*7,Math.min(dt*7,atan2(sin(angle),cos(angle))));
    if(i===0&&!s.book.cache&&speed)p.heading=face;
    p.pace=speed;
    if(!speed)continue;
    const step=speed*dt;
    for(const turn of [0,.78,-.78,1.56,-1.56,PI]){
      const a=p.heading+turn,x=p.x+sin(a)*step,z=p.z-cos(a)*step;
      if(p.reserve&&(x-home.x)**2+(z-home.z)**2>144)continue;
      if(!clearStep(s,x,z,bear?.8:.42)||shoreDistance(x,z)<-.2)continue;
      p.x=x;p.z=z;p.heading=a;p.phase+=step*(hare?5:3.1);break;
    }
  }
  return message;
}

export function subjectHeight(p){
  if(p.focus)return p.lift+p.focus-(p.buried?.14:0);
  return p.species==='Owl'?p.lift:p.species==='Hare'?.29:p.species==='Fox'?.51:.98;
}
// The framing callback uses the actual perspective projection, including
// aspect ratio, camera collision and zoom. Check terrain and blockers too.
export function framedAnimal(s,eye,project){
  let best=null,score=Infinity;
  for(const animals of [s.animals,s.deer])for(const p of animals){
    const d=distance(eye,p);
    if(d<1||d>26||!visibleAnimal(s,p))continue;
    const y=ground(p.x,p.z)+subjectHeight(p),q=project(p.x,y,p.z);
    if(q.z< -1||q.z>1||abs(q.x)>.82||abs(q.y)>.78)continue;
    let blocked=false;
    for(let i=.25;i<d-.32&&!blocked;i+=.27){
      const t=i/d,x=eye.x+(p.x-eye.x)*t,z=eye.z+(p.z-eye.z)*t,h=eye.y+(y-eye.y)*t;
      if(h<ground(x,z)){blocked=true;break;}
      for(const o of nearSolids(s,x,z)){
        if(!solid(o)||h>o.y+o.h)continue;
        if(o.w?abs(x-o.x)<o.w&&abs(z-o.z)<o.d:(x-o.x)**2+(z-o.z)**2<o.r*o.r){blocked=true;break;}
      }
    }
    if(blocked)continue;
    const rank=q.x*q.x+q.y*q.y+(p.reserve&&s.trips.tracker===3?-2:s.book.photos.includes(subjectName(p))?2:0);
    if(rank<score){best=p;score=rank;}
  }
  return best;
}
