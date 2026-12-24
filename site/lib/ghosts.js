import {city,den,distance,ground,inBounds,lake,mountain,pisteX,shoreDistance,townDistance} from './region.js';
import {rink} from './town-sites.js';
import {westSpans} from './downtown.js';
import {westonEdge} from './weston.js';
import {apron} from './junction.js';
import {clearSight,clearStep} from './navigation.js';
import {clamp} from './mechanics.js';

const {sin,cos,PI,atan2,abs}=Math;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const scott=westSpans.find(p=>p.name==='Scott Street bridge');
const theater={x:city.x+29,z:city.z};

// Paths run from 0 to 1. These figures never join the solid, traffic,
// wildlife or mission lists. Some routes deliberately end inside a wall.
const sites=[
  {kind:'usher',at:theater,path:u=>[theater.x+5*smooth((u-.71)/.27),theater.z+3*sin(2*PI*u)]},
  {kind:'skater',at:rink,path:u=>[rink.x+6.3*sin(4*PI*u),rink.z+3.5*sin(8*PI*u)]},
  {kind:'keeper',at:scott,path:u=>[scott.x-21+42*u,scott.z+2+.24*sin(6*PI*u)]},
  {kind:'pedestrian',at:{x:city.x-30,z:city.z+5},
    path:u=>[city.x-30-4*smooth((u-.78)/.2),city.z+16-24*u]},
  {kind:'angler',at:lake,path:u=>[lake.x+5*sin(2*PI*u),lake.z-6+2*cos(2*PI*u)]},
  {kind:'angler',at:{x:-32,z:-94},path:u=>[-32+5*sin(2*PI*u),-103+1.5*cos(2*PI*u)]}
];
function slope(s){
  const t=clamp(s.z-mountain.z-12,0,118);
  let run=0;
  for(let i=-2;i<=1;i++)if(abs(pisteX(i,t)-s.x)<abs(pisteX(run,t)-s.x))run=i;
  return {kind:'skier',at:{x:pisteX(run,t),z:mountain.z+t},path:u=>{
    const d=t+43*u;
    return [pisteX(run,d)+2.8*sin(6*PI*u),mountain.z+d];
  }};
}

export function ghostChance(minutes){
  const hour=minutes%1440/60;
  return hour<3?1:hour<6||hour>=18?.83:hour<8||hour>=16?.35:.012;
}

// Require actual trees and a clear first view. Look down a trail as well
// as to either side of it so a moving rider gets time to see the figure.
function forestOpening(s,side){
  if(distance(s,den)<32||townDistance(s.x,s.z)<12||westonEdge(s.x,s.z)<5||
    apron(s.x,s.z)<8||shoreDistance(s.x,s.z)<=0)return;
  let trees=0;
  for(const tree of s.props)if(tree.tree&&distance(tree,s)<22&&++trees>=4)break;
  if(trees<4)return;
  const eye={x:s.x,y:ground(s.x,s.z)+1.6,z:s.z};
  for(const d of [s.sled?22:15,10,7])for(const turn of [.24,-.24,0,.46,-.46]){
    const yaw=s.yaw+side*turn,x=s.x+sin(yaw)*d,z=s.z-cos(yaw)*d;
    if(!clearStep(s,x,z,.68)||shoreDistance(x,z)<1||townDistance(x,z)<5)continue;
    const y=ground(x,z)+1.4;
    if(abs(y-eye.y)<d*.45&&clearSight(s,eye,{x,y,z},d,.1))return {x,z};
  }
}

function woodland(s,side,random){
  const at=forestOpening(s,side);
  if(!at)return;
  const kinds=['lumberjack','hiker','watcher','apparition','wolf'];
  if(s.sky.aurora>.5)kinds.push('wolf','wolf','wolf');
  if(s.sled?.type==='sled')kinds.push('rider','rider','rider','rider','rider');
  const choices=kinds.filter(id=>id!==s.ghosts.last&&(id!=='watcher'||distance(s,at)>9));
  const kind=choices[Math.floor(random()*choices.length)],yaw=s.yaw;
  const path=u=>{
    if(kind==='watcher')return [at.x,at.z];
    const across=side*7*u,along=kind==='hiker'?15*u:2*sin(PI*u);
    return [at.x+cos(yaw)*across+sin(yaw)*along,at.z+sin(yaw)*across-cos(yaw)*along];
  };
  return {kind,at,path};
}

function spawn(s,random){
  const g=s.ghosts,chance=ghostChance(s.minutes);
  if(g.active.length>=3||s.sky.storm>.85||s.aim||s.time-s.fired<3)return;
  const nearby=sites.filter(site=>distance(s,site.at)<32);
  if(distance(s,mountain)<200)nearby.push(slope(s));
  const site=nearby.filter(p=>distance(s,p.at)<32&&!(g.cooldown[p.kind]>s.time))
    .sort((a,b)=>distance(s,a.at)-distance(s,b.at))[0];
  const side=random()<.5?-1:1;
  let route=site;
  if(site)g.cooldown[site.kind]=s.time+42+random()*28;
  else{
    if(nearby.some(p=>distance(s,p.at)<32)||g.woodsAt>s.time)return;
    route=woodland(s,side,random);
    if(!route)return;
    g.woodsAt=s.time+(chance===1?18:chance>.5?30:48)+random()*22;
  }
  if(random()>=chance)return;
  if(!site)g.last=route.kind;
  const [x,z]=route.path(0);
  g.active.push({kind:route.kind,path:route.path,side,x,z,age:0,duration:12+18*random(),
    fadeIn:reduceFadeTime(s),
    yaw:0,phase:0,alpha:0,trail:[],sample:0});
  g.check=s.time+(chance===1?4:9);
}

// At trail speeds the player can cover the entire clearing in a second.
function reduceFadeTime(s){
  return clamp(7/Math.max(1,s.pace),.32,1.35);
}

function move(s,p,dt,reduce){
  p.age+=dt;
  const u=p.age/p.duration,t=reduce?0:p.age;
  const follows=p.kind==='rider'||p.kind==='wolf';
  if(follows){
    const rider=p.kind==='rider',across=p.side*(rider?4.2:2.5);
    // Lead by one smoothing interval to keep up even at full throttle.
    const along=rider?5+(s.sled?.speed??0)/5+smooth((u-.74)*4)*16:4-6*smooth(u*1.6);
    const k=1-Math.exp(-dt*(rider?5:2.4));
    p.x+=(s.x+cos(s.heading)*across+sin(s.heading)*along-p.x)*k;
    p.z+=(s.z+sin(s.heading)*across-cos(s.heading)*along-p.z)*k;
    p.yaw=PI-s.heading;
  }else{
    const pos=reduce?.08:u;
    const [x,z]=p.path(pos),[nx,nz]=p.path(pos+.001);
    p.x=x;p.z=z;
    const face=p.kind==='watcher'||p.kind==='apparition'||p.kind==='angler'||
      p.kind==='usher'&&u<.71||p.kind==='pedestrian'&&u>.36&&u<.62;
    p.yaw=face?atan2(s.x-x,s.z-z):atan2(nx-x,nz-z);
  }
  const d=distance(s,p);
  if(d>60||!inBounds(p.x,p.z)||u>=1)return false;
  if((p.kind==='watcher'&&d<8||p.kind==='hiker'&&d<4||p.kind==='rider'&&s.sled?.type!=='sled')&&!p.leaving)p.leaving=p.age;
  const left=p.leaving?Math.min(p.duration-p.age,1.4-p.age+p.leaving):p.duration-p.age;
  if(left<=0)return false;
  p.phase=t;
  p.y=ground(p.x,p.z)+(p.kind==='skater'||p.kind==='skier'?.13:.32)+.095*sin(2.4*t);
  p.alpha=smooth(p.age/p.fadeIn)*smooth(left/1.8)*smooth((60-d)/18)*smooth((d-1)/2);
  if(!reduce&&p.age>=p.sample){
    p.trail.unshift({x:p.x,y:p.y,z:p.z});
    if(p.trail.length>9)p.trail.pop();
    p.sample=p.age+.11;
  }
  return true;
}

export function ghostStep(s,dt,reduce,random=Math.random){
  const g=s.ghosts??={active:[],check:s.time+1,woodsAt:s.time+5+random()*6,cooldown:{}};
  if(s.sky.day>.5)g.saucer=g.mentioned=false;
  else if(s.ufo?.notice)g.saucer=true;
  if(s.room||s.stage===2||s.boss||s.events.run||s.sled?.flight||s.casino||s.darts||s.fishing){
    g.active.length=0;g.check=s.time+2;return;
  }
  if(s.time>=g.check){
    g.check=s.time+1.25;
    spawn(s,random);
  }
  for(let i=g.active.length-1;i>=0;i--)if(!move(s,g.active[i],dt,reduce))g.active.splice(i,1);
}

// Dialogue needs an actual sighting, not just a nearby route behind a wall.
export function seesGhost(s,viewer,p){
  const eye={x:viewer.x,z:viewer.z,y:ground(viewer.x,viewer.z)+1.6};
  return clearSight(s,eye,{x:p.x,z:p.z,y:p.y+1.1},distance(viewer,p));
}
export function visibleGhost(s){
  return s.ghosts.active.find(p=>{
    if(p.noticed||p.alpha<.55)return false;
    const d=distance(s,p);
    if(d>32||(p.x-s.x)*sin(s.yaw)-(p.z-s.z)*cos(s.yaw)<d*.63)return false;
    return seesGhost(s,s,p);
  });
}
