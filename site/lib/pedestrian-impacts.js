import {incident} from './incidents.js';
import {vehicles} from './fleet.js';
import {visitors} from './district.js';
import {drawResidents} from './traffic.js';
import {storyScenes} from './story-scenes.js';
import {clearStep} from './navigation.js';

const {sin,cos,atan2,hypot,abs,min,max,PI}=Math;
const normal=[.48],launch=[1.56,.81,.42];

// Walk the same set of visible actors used by the renderers. Keep their
// authored routes, mission progress and save positions separate from falls.
export function pedestrianStep(s,reduce,random=Math.random){
  if(s.falls?.size)for(const [key,h] of s.falls){
    if(h.treated&&h.back>.5)h.back=.5;
    if(s.time-h.at>=h.air+1.5+h.back)s.falls.delete(key);
  }
  const p=s.sled;
  if(!p||p.flight||p.mount<1||p.pace<2.5||!s.pace)return;
  const {offsets,radius}=vehicles[p.type],f=sin(p.heading),g=cos(p.heading);
  const direction=p.heading+p.slip+(p.speed<0?PI:0),t=reduce?0:s.time;
  function check(x,z,yaw,coat,step,skate,size,key){
    const dx=x-p.x,dz=z-p.z;
    if(abs(dx)>5||abs(dz)>5||s.falls?.has(key))return;
    const along=max(offsets[0],min(offsets.at(-1),dx*f-dz*g));
    if(hypot(dx-f*along,dz+g*along)>radius+.26)return;
    const high=!reduce&&p.pace>=9&&random()<.25;
    const arcs=high?launch:normal,air=arcs.reduce((a,b)=>a+b,0);
    const heading=direction+Math.sign(dx*g+dz*f)*.26;
    const u=sin(heading),v=-cos(heading);
    const reach=reduce?.65:high?min(17,7+p.pace*.48):min(4,1+p.pace*.17);
    let d=0;
    while(d+.2<=reach&&clearStep(s,x+u*(d+.2),z+v*(d+.2),.32))d+=.2;
    const injury={at:s.time,x,z,dx:u*d,dz:v*d,arcs,air,high,back:d/4.5};
    (s.falls??=new Map()).set(key,injury);
    incident(s,{...injury,key},'medic');
  }
  drawResidents(s,t,check);
  visitors(s,t,check);
  storyScenes(s,t,check);
}

// Ballistic arcs with a lower rebound on each landing. Return to the
// original walking route only after standing up, even if Timber hops out.
export function fallingActors(s,t,draw){
  return (x,z,yaw,coat,step,skate,size,key,action)=>{
    const h=s.falls?.get(key);
    if(!h)return draw(x,z,yaw,coat,step,skate,size,0,0,key,action);
    const age=s.time-h.at,stand=max(0,min(1,(age-h.air-.9)/.6));
    const back=stand<1?0:max(0,min(1,(age-h.air-1.5)/max(.01,h.back)));
    const slide=1-(1-min(1,age/h.air))**2;
    let lift=0,tilt=PI*.5*(1-stand),clock=age;
    if(t){
      for(const duration of h.arcs){
        if(clock<duration){
          lift=9*clock*(duration-clock);
          if(h.high)tilt+=2*PI*clock/duration;
          break;
        }
        clock-=duration;
      }
      tilt*=min(1,age/.18);
    }
    const u=h.x+h.dx*slide,v=h.z+h.dz*slide;
    const angle=back>0?atan2(x-u,z-v):atan2(h.dx,h.dz);
    draw(u+(x-u)*back,v+(z-v)*back,angle,coat,back>0?sin(t*14):.7,skate,size,tilt,lift,key,action);
  };
}
