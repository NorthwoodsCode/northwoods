// The valley uses fixed world coordinates in metres. North is -Z.
import {clamp,weapons} from './mechanics.js';
import {seedStream} from './seed.js';

const {sin,cos,hypot,atan2,PI,exp}=Math;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const radius=76;
export const den={x:0,z:30,name:'Pack den'};
export const archZ=den.z+6;
export const prison={x:0,z:-26,name:'Ice hollow'};
export const tower={x:38,z:-12,name:'Signal station'};
export const ridge={x:-39,z:-36,name:'Granite ridge'};
export const grove={x:-34,z:27,name:'Black spruce'};
export const places=[den,prison,tower,ridge,grove];
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function shoreDistance(x,z){
  const lake=hypot(x*.88,z)-18+.69*sin(.42*x)+.8*sin(.53*z+.22*x);
  const creek=Math.abs(z-6*sin(x*.148))-3.1+Math.max(0,x);
  return Math.min(lake,creek);
}
export function ground(x,z){
  const d=shoreDistance(x,z);
  if(d<=0)return 0;
  const ridgeHeight=9*exp(-((x+40)**2+(z+37)**2)/465);
  const drift=.23*sin(x*.47+z*.19)+.17*cos(z*.61-x*.24)+.59*sin(.16*x)*sin(.21*z);
  return ease(d/5)*(1.24+drift+ridgeHeight+2*ease((d-8)/32))+(8+2.7*sin(.19*x)+2.2*sin(.41*z+.13*x))*ease((hypot(x,z)-68)/19);
}
export function regionAt(p){
  const site=places.find(s=>distance(s,p)<(s===ridge?18:9));
  if(site)return site.name;
  return shoreDistance(p.x,p.z)<=0?(p.x<-19?'Raven creek':'Mirror lake'):'Black spruce';
}

// Render and collision share the same placements, including on low settings.
export function createValley(){
  const random=seedStream(96154),objects=[];
  for(let i=0;i<1340;i++){
    const a=random()*2*PI,r=97*Math.sqrt(random());
    const x=r*sin(a),z=r*cos(a),pos={x,z};
    if(shoreDistance(x,z)<1.4||places.some(p=>distance(pos,p)<6))continue;
    if(Math.abs(x)<6&&z>-34&&z<41)continue;
    const tree=random()<.78,h=tree?4+random()*9:.55+random()**2*3.6;
    const size=tree?.18+h*.022:h*.84;
    if(objects.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+size+1.3)**2))continue;
    objects.push({x,z,y:ground(x,z),tree,r:size,h,type:Math.floor(random()*6),angle:random()*6.28});
  }
  return objects;
}
const walker=(x,z)=>({x,z,vx:0,vz:0,heading:0,stride:0,phase:0,pace:0,lift:0,turn:0});
export function startExplore(){
  const props=createValley();
  const targets=[{...prison,r:1.85,h:3.6,weapon:2},{...tower,r:1,h:5.6,weapon:0},
    ...[[-12,9],[14,-7],[-33,27],[-39,-36],[29,34],[33,-42]].map(([x,z])=>({x,z,r:.84,h:2.5,weapon:1}))];
  for(const t of targets){
    t.y=ground(t.x,t.z);
    t.broken=false;
  }
  const solids=props.filter(o=>o.x**2+o.z**2<(radius+5)**2&&!targets.some(t=>distance(t,o)<o.r+t.r+2));
  const arch=[-1,1].map(side=>({x:side*3.65,y:ground(side*3.65,archZ),z:archZ,r:1.92,h:4}));
  return {...walker(0,22),time:0,yaw:0,pitch:.18,zoom:1,aim:false,vision:false,
    stamina:1,tired:false,vertical:0,weapon:2,heat:0,nextShot:0,shots:[],howl:-10,
    message:'',until:0,targets,props:solids,solids:[...solids,...targets,...arch],
    stage:0,companion:{...walker(0,-26),heading:PI},trail:[],found:new Set([den.name])};
}
export function destination(s){return [prison,s.companion,den,null][s.stage];}
export function objective(s){
  if(s.stage===3)return 'Pack reunited · Explore the valley';
  if(s.stage===2)return 'Lead the wolf back to the den';
  if(s.stage===1)return 'Approach the white wolf';
  return distance(s,prison)<36?'Melt the ice with a fireball':'Find the lost wolf across the lake';
}
function note(s,text,duration=2.6){s.message=text;s.until=s.time+duration;}
export function action(s,key){
  if(key==='jump'&&s.lift===0&&s.vertical===0){
    s.vertical=6.45;
  }
  if(key==='weapon'){
    s.weapon=(s.weapon+1)%weapons.length;note(s,weapons[s.weapon].name,1);
  }
  if(key==='vision')s.vision=!s.vision;
  if(key==='howl'&&s.time-s.howl>2.2){
    s.howl=s.time;
    note(s,s.stage<2?'Scent picked up · Follow the gold trail':s.stage===2?'The trail leads home':'Pack reunited');
  }
  if(key==='interact'){
    if(s.stage===1&&distance(s,s.companion)<4.8){
      s.stage=2;note(s,'The white wolf is following you');
      s.trail.push({x:s.x,z:s.z,lift:s.lift});
    }else if(s.stage===2&&distance(s,den)<5&&distance(s.companion,den)<9){
      s.stage=3;note(s,'Home together · Pack reunited',5);
    }else if(distance(s,den)<5){
      s.stamina=1;s.tired=false;note(s,'Rested at the den');
    }else note(s,objective(s));
  }
}
export function prompt(s){
  if(s.stage===1&&distance(s,s.companion)<4.8)return 'Befriend wolf';
  if(distance(s,den)<5)return s.stage===2&&distance(s.companion,den)<9?'Reunite pack':'Rest';
  return '';
}

const active=o=>!o.broken||o.weapon===0;
function collide(s,p){
  for(const o of s.solids){
    if(!active(o)||p.lift>o.h+.06)continue;
    const dx=p.x-o.x,dz=p.z-o.z,r=.63+o.r;
    if(Math.abs(dx)>=r||Math.abs(dz)>=r)continue;
    const len=hypot(dx,dz);
    if(len>=r)continue;
    const nx=len?dx/len:1,nz=len?dz/len:0;
    p.x+=nx*(r-len);p.z+=nz*(r-len);
    const into=Math.min(0,p.vx*nx+p.vz*nz);
    p.vx-=into*nx;p.vz-=into*nz;
  }
  const r=hypot(p.x,p.z);
  if(r>radius){
    p.x*=radius/r;p.z*=radius/r;
    if(s.time>s.until)note(s,'High cliffs · Turn back toward the valley');
  }
}

// Sweep the camera arm and weapon rays against the same solid objects.
// Project each centre onto the horizontal ray, then test vertical clearance.
function obstruction(s,x,y,z,dx,dy,dz,limit,width){
  for(const o of s.solids){
    if(!active(o))continue;
    const rx=o.x-x,rz=o.z-z,along=rx*dx+rz*dz;
    const r=(width&&o.tree?Math.max(o.r,o.h*.086):o.r)+width;
    if(along<0||along>limit+r)continue;
    const across=rx*dz-rz*dx;
    if(Math.abs(across)>=r)continue;
    const edge=along-Math.sqrt(r*r-across*across);
    if(edge<0&&width)continue;
    if(y+dy*along<o.y+o.h)limit=Math.min(limit,Math.max(0,edge));
  }
  return limit;
}
export function cameraArm(s,reach){
  const x=-sin(s.yaw),z=cos(s.yaw),y=ground(s.x,s.z)+1.34+s.lift*.68;
  const slope=Math.tan(s.pitch);
  let length=obstruction(s,s.x,y,s.z,x,slope,z,reach,.22);
  for(let t=.5;t<length;t+=.3){
    if(ground(s.x+x*t,s.z+z*t)+.43>y+t*slope){length=t;break;}
  }
  return {x,z,y,slope,length:Math.max(3.8,length),rise:Math.max(0,3.8-length)*.69};
}
export function aimAt(s){
  const dx=sin(s.yaw),dz=-cos(s.yaw),y=ground(s.x,s.z)+1.29+s.lift;
  // Small angle assist keeps gamepad and touch aim usable across the lake.
  let lock=null,length=37;
  for(const t of s.targets){
    if(t.broken)continue;
    const x=t.x-s.x,z=t.z-s.z,d=x*dx+z*dz;
    if(d<=0||d>length||Math.abs(x*dz-z*dx)>t.r+.069*d)continue;
    lock=t;length=d;
  }
  const slope=lock?(lock.y+lock.h*.5-y)/length:.17-s.pitch;
  const limit=obstruction(s,s.x,y,s.z,dx,slope,dz,length,0);
  let d=limit;
  for(let i=.4;i<limit;i+=.35){
    if(ground(s.x+i*dx,s.z+i*dz)>=y+i*slope){d=i;break;}
  }
  if(lock&&d<length-lock.r-.025)lock=null;
  return lock?{x:lock.x,y:lock.y+lock.h*.5,z:lock.z,lock}:
    {x:s.x+dx*d,y:y+slope*d,z:s.z+dz*d,lock:null};
}
export function fireExplore(s){
  if(s.nextShot>s.time)return;
  const end=aimAt(s),type=weapons[s.weapon];
  const y=ground(s.x,s.z)+1.26+s.lift;
  const hit=s.time+distance(s,end)/type.speed;
  s.shots.push({x:s.x,y,z:s.z,end,time:s.time,weapon:s.weapon,hit});
  s.heat=Math.min(1,s.heat+type.heat);
  s.nextShot=s.time+(s.heat>=1?1.35:type.interval);
}
function impacts(s){
  for(const shot of s.shots){
    if(shot.hit>s.time||shot.done)continue;
    shot.done=true;
    const target=shot.end.lock;
    if(!target||target.broken)continue;
    if(shot.weapon!==target.weapon){
      note(s,'Switch to '+weapons[target.weapon].name);
      continue;
    }
    target.broken=true;
    if(target.weapon===2){s.stage=1;note(s,'Ice melted · Approach the wolf');}
    if(target.weapon===0)note(s,'Signal station online · Beacons visible');
    if(target.weapon===1)note(s,'Crystal shattered · Stamina restored');
    s.stamina=1;s.tired=false;
  }
  while(s.shots.length&&s.time-s.shots[0].hit>.5)s.shots.shift();
}
function track(p,x,z,dt,face){
  const dx=p.x-x,dz=p.z-z,step=hypot(dx,dz);
  p.pace+=(step/dt-p.pace)*(1-exp(-dt*13));
  p.stride+=step;
  p.phase+=step*2*PI/(2.32+2.106*ease((p.pace-5)/4));
  p.turn=0;
  if(step>.00001||face!=null){
    const angle=(face??atan2(dx,-dz))-p.heading;
    p.turn=clamp(atan2(sin(angle),cos(angle)),-dt*10,dt*10);
    p.heading+=p.turn;p.turn/=dt*10;
  }
}
// The ice hollow and den have open clearings. Step out of the ice path
// and come alongside at the den so the two wolves can see each other.
function approach(p,point,dt,face){
  const {x,z}=p,d=distance(p,point);
  if(d>.01){
    const step=Math.min(d,dt*2.85)/d;
    p.x+=(point.x-x)*step;p.z+=(point.z-z)*step;
  }
  p.lift=0;
  track(p,x,z,dt,d<.38?face:null);
}
function follow(s,dt){
  const p=s.companion;
  if(s.stage===1){
    const face=atan2(s.x-p.x,p.z-s.z);
    approach(p,{x:prison.x+2.1,z:prison.z+.55},dt,face);
    return;
  }
  if(s.stage===3&&s.pace<.25&&distance(s,den)<5&&distance(p,den)<9){
    const side=cos(s.heading)>=0?1:-1;
    const next={x:s.x+side*2.15,z:s.z};
    if(Math.abs(next.x)>4.6)next.x=s.x-side*2.15;
    next.z=clamp(next.z,den.z-4,den.z+2.1);
    approach(p,next,dt,s.heading+Math.sign(s.x-next.x)*.32);
    s.trail.length=1;
    s.trail[0]={x:s.x,z:s.z,lift:0};
    return;
  }
  if(distance(s,s.trail.at(-1))>.62)s.trail.push({x:s.x,z:s.z,lift:s.lift});
  const x=p.x,z=p.z;
  while(s.trail.length>1&&distance(p,s.trail[0])<.65)s.trail.shift();
  const point=s.trail[0],d=distance(point,p);
  const stride=Math.min(d,dt*Math.min(13,Math.max(0,(s.trail.length-3)*1.73)));
  if(stride>0){
    p.x+=(point.x-p.x)*stride/d;p.z+=(point.z-p.z)*stride/d;
  }
  p.lift=stride>0?point.lift:0;
  track(p,x,z,dt);
}
function step(s,input,dt){
  s.time+=dt;
  const {x,z}=s,ice=shoreDistance(x,z)<0;
  const right=input.right||0,forward=input.forward||0;
  const mag=hypot(right,forward),scale=1/Math.max(1,mag);
  const sprint=input.sprint&&!s.aim&&!input.walk&&!s.tired&&mag>.2&&s.lift===0;
  const speed=sprint?10:input.walk||s.aim?2.35:5.5;
  s.stamina=clamp(s.stamina+dt*(sprint?-.128:.098),0,1);
  if(s.stamina===0)s.tired=true;
  if(s.stamina>.28)s.tired=false;
  const response=1-exp(-dt*(s.lift>0?2.5:ice?3.9:mag?11:15));
  const dx=right*cos(s.yaw)+forward*sin(s.yaw),dz=right*sin(s.yaw)-forward*cos(s.yaw);
  s.vx+=(dx*speed*scale-s.vx)*response;s.vz+=(dz*speed*scale-s.vz)*response;
  s.x+=dt*s.vx;s.z+=dt*s.vz;
  s.lift=Math.max(0,s.lift+dt*(s.vertical-9.5*dt));
  s.vertical=s.lift?s.vertical-dt*19:0;
  collide(s,s);
  track(s,x,z,dt,s.aim||input.fire?s.yaw:null);
  if(s.stage>=1)follow(s,dt);
  if(input.fire)fireExplore(s);
  impacts(s);
  s.heat=Math.max(0,s.heat-dt*.37);

  for(const site of places)if(!s.found.has(site.name)&&distance(site,s)<5){
    s.found.add(site.name);
    note(s,site.name+' · '+s.found.size+' / '+places.length+' places');
  }
}
// Short substeps prevent passing through tree trunks on slow frames.
export function advanceExplore(s,input,seconds){
  const count=Math.ceil(seconds*90);
  for(let i=0;i<count;i++)step(s,input,seconds/count);
}
// Save the last grounded position and discoveries. Held controls, airborne
// velocity and active projectiles are deliberately transient.
export function progress(s){
  const {x,z,yaw,heading,stage,weapon}=s;
  const companion={x:s.companion.x,z:s.companion.z,heading:s.companion.heading};
  return {x,z,yaw,heading,stage,weapon,companion,found:[...s.found],
    targets:s.targets.map(t=>t.broken),trail:s.trail};
}
export function resumeExplore(data){
  const s=startExplore();
  const onMap=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&hypot(p.x,p.z)<=radius+.01;
  if(!onMap(data)||!onMap(data.companion)||
    ![data.yaw,data.heading,data.companion.heading].every(Number.isFinite)||
    ![0,1,2,3].includes(data.stage)||![0,1,2].includes(data.weapon)||
    !Array.isArray(data.found)||!Array.isArray(data.targets)||data.targets.length!==s.targets.length||
    !Array.isArray(data.trail)||data.trail.length>100||(!data.trail.length&&data.stage>=2)||
    !data.trail.every(p=>onMap(p)&&Number.isFinite(p.lift)&&p.lift>=0&&p.lift<2))return s;
  for(const key of ['x','z','yaw','heading','stage','weapon'])s[key]=data[key];
  for(const key of ['x','z','heading'])s.companion[key]=data.companion[key];
  s.trail=data.trail;
  for(const site of places)if(data.found.includes(site.name))s.found.add(site.name);
  s.targets.forEach((t,i)=>t.broken=i===0?s.stage>0:data.targets[i]===true);
  return s;
}
