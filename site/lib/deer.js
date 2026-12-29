import {distance,ground,shoreDistance} from './region.js';
import {clearStep} from './navigation.js';
import {seedStream} from './seed.js';

const {sin,cos,atan2,hypot}=Math;
export const ranges=[
  [12,12],[-67,88],[-175,-150],[194,-194],[-216,267],[281,223],
  [38,344],[-356,-81],[-231,-279],[160,35],[58,47],[-37,-9]
];

export function createHerds(){
  return ranges.flatMap(([x,z],id)=>[0,1].map(i=>({
    id,buck:!i,home:{x,z},x:x+i*3,z:z+i*2,heading:1.28+i*.6,
    mode:'graze',pace:0,phase:i*2,until:3+i,alarm:0,placed:false,
    random:seedStream(8917+id*173+i*103)
  })));
}

function vacant(s,p,x,z){
  return clearStep(s,x,z,.58)&&s.deer.every(o=>o===p||Math.abs(o.x-x)>1.6||Math.abs(o.z-z)>1.6||distance(o,{x,z})>1.6);
}
function move(s,p,dt){
  const d=distance(s,p);
  if(d>67)return;
  if(!p.placed){
    for(let i=0;i<30&&!vacant(s,p,p.x,p.z);i++){
      p.x=p.home.x+p.random()*10-5;p.z=p.home.z+p.random()*10-5;
    }
    p.placed=true;
  }
  const running=s.pace>6,slow=s.pace<=2.65;
  const startled=(s.time-s.howl<.4||s.time-s.fired<.35)&&d<40;
  const nearWolf=s.stage>=2&&distance(s.companion,p)<3;
  // Snow muffles footfalls. A shot or howl still alarms both animals.
  const radius=slow?3.5:running?16:10-3.6*s.sky.snow;
  if(startled||nearWolf||d<radius){
    p.alarm=s.time+2.45;
    for(const o of s.deer)if(o.id===p.id)o.alarm=p.alarm;
  }
  const home=distance(p,p.home);
  if(p.alarm>s.time){
    p.mode='flee';p.goal=atan2(p.x-s.x,s.z-p.z);p.until=s.time+.8;
  }else if(d<15){
    p.mode='alert';p.goal=atan2(s.x-p.x,p.z-s.z);p.until=s.time+.35;
  }else if(home>14||p.until<=s.time){
    p.mode=home>14||p.mode!=='wander'?'wander':'graze';
    p.until=s.time+2.2+p.random()*3.7;
    p.goal=home>8?atan2(p.home.x-p.x,p.z-p.home.z):p.random()*6.28;
  }
  const speed=p.mode==='flee'?8.4:p.mode==='wander'?1.28:0;
  p.pace+=(speed-p.pace)*(1-Math.exp(-dt*7));
  // An animal lifts its head and swivels its ears before its body turns.
  // Keep this visual response independent of flight and sighting rules.
  const intent=p.mode==='alert'?1:0;
  p.watch=(p.watch??0)+(intent-(p.watch??0))*(1-Math.exp(-dt*6));
  const angle=(p.goal??p.heading)-p.heading;
  p.heading+=Math.max(-dt*6,Math.min(dt*6,atan2(sin(angle),cos(angle))));
  const travel=dt*p.pace;
  if(travel<.003)return;
  const y=ground(p.x,p.z);
  for(const turn of [0,.64,-.64,1.32,-1.32,2.3,-2.3]){
    const dir=p.heading+turn,x=p.x+sin(dir)*travel,z=p.z-cos(dir)*travel;
    if(!vacant(s,p,x,z)||Math.abs(ground(x,z)-y)>travel*1.1)continue;
    if(p.mode==='wander'&&shoreDistance(x,z)<-4)continue;
    p.phase+=travel*6.283/(1.9+.24*p.pace);
    p.x=x;p.z=z;p.heading=dir;
    if(turn)p.goal=dir;
    return;
  }
  p.pace=0;p.goal=p.heading+Math.PI;
}
export function updateDeer(s,dt){
  // Keep simulation inexpensive in distant woods. The render pose follows
  // the animal's stride, independent of how often it reconsiders its route.
  s.deerClock+=dt;
  if(s.deerClock<1/30)return;
  for(const p of s.deer)move(s,p,s.deerClock);
  s.deerClock=0;
}
export function nearestHerd(s){
  let nearest=null;
  for(const p of s.deer){
    if(!p.buck||s.sightings.has(p.id))continue;
    if(!nearest||distance(p,s)<distance(nearest,s))nearest=p;
  }
  return nearest;
}
export function sighting(s){
  if(s.lift||s.pace>2.65)return null;
  for(const p of s.deer){
    if(s.sightings.has(p.id)||p.mode==='flee'||distance(s,p)>8.5||s.time-s.fired<.4||s.time-s.howl<.4)continue;
    const dx=p.x-s.x,dz=p.z-s.z;
    if(sin(s.yaw)*dx-cos(s.yaw)*dz<.62*hypot(dx,dz))continue;
    let clear=true;
    for(let t=.12;t<.98;t+=.1)if(!clearStep(s,s.x+t*dx,s.z+t*dz,.05)){clear=false;break;}
    if(clear)return p;
  }
  return null;
}
