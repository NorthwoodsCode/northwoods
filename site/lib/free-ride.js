// Free Ride uses the same metres, clock and collision tiles as Timber on foot.
// Only the scenic ride follows a spline. Here the skis set the heading.
import {advanceMotor,canBoost,parkRide,rechargeDuration} from './snowmobile.js';
import {clamp} from './mechanics.js';
import {distance,ground,shoreDistance,runDistance,inBounds} from './region.js';
import {clearStep} from './navigation.js';
import {trailDistance} from './lakeland.js';
import {onDeck,northPath,pathDistance,riverX} from './waystations.js';
import {roadClearance} from './roads.js';
import {onThinIce} from './travel.js';
import {dockDistance} from './frontier.js';

const {sin,cos,atan2,exp,PI}=Math;
const bays=[
  ['Pack den',-2.6,20.3,-.12],['Spruce cabin',-49,66,0],
  ['Fishing huts',-23,-76,.02],['Wausau riverfront',64,-340,0],
  ['Tomahawk landing',84,-436,0],['Minocqua',30,-461,0],
  ['Rhinelander',175,-566,-.09],['Eagle River',243,-674,.1],
  ['Eagle River trail',249,-653,0],['Conover',211,-820,-.08],
  ['Boulder Junction',111,-861,0],['Land O’ Lakes',248,-931,0]
];
export function fleet(){
  return bays.map(([home,x,z,heading])=>({home,name:'Snowmobile · '+home,x,z,heading,speed:0,pace:0,turn:0,
    slip:0,boost:0,recharge:0,mount:0,travel:0,compression:0,braking:false}));
}

// The running boards and the front skis extend well beyond a wolf's radius.
const offsets=[-1,-.2,.6,1.4];
export function parkedSolids(s){
  // Share parked footprints with collision, sight lines and the scent path.
  return s.sleds.filter(p=>p!==s.sled&&distance(s,p)<150).flatMap(p=>offsets.map(d=>{
    const x=p.x+sin(p.heading)*d,z=p.z-cos(p.heading)*d;
    return {x,z,y:ground(x,z),r:.73,h:1.05,sled:p};
  }));
}
function fits(s,x,z,heading){
  const f=sin(heading),g=cos(heading);
  for(const d of offsets){
    const u=x+f*d,v=z-g*d;
    if(!clearStep(s,u,v,.87))return false;
  }
  return true;
}
export function nearbySled(s){
  if(s.room||s.sled||s.lift||s.vertical||s.stage===2||s.boss||s.dash>s.time)return null;
  let nearest=null,range=3.5;
  for(const p of s.sleds){
    const d=distance(s,p);
    if(d<range&&[.25,.5,.75].every(t=>clearStep(s,s.x+t*(p.x-s.x),s.z+t*(p.z-s.z),.34,p))){
      nearest=p;range=d;
    }
  }
  return nearest;
}
function exitSpot(s,p){
  const f=sin(p.heading),g=cos(p.heading);
  for(const [side,along] of [[1.8,0],[-1.8,0],[1.7,-1],[-1.7,-1],[0,-2.65],[0,3]]){
    const x=p.x+side*g+along*f,z=p.z+side*f-along*g;
    if(clearStep(s,x,z,.66)&&clearStep(s,(x+p.x)*.5,(z+p.z)*.5,.55)&&!current(x,z)&&
      Math.abs(ground(x,z)-ground(p.x,p.z))<1.6)return {x,z};
  }
}
function align(s,p){
  s.x=p.x;s.z=p.z;s.heading=s.yaw=p.heading;
  s.vx=s.vz=s.pace=s.skid=s.turn=s.stress=0;
  s.aim=s.vision=false;s.cameraSpring=s.path=null;
}
export function mountSled(s,p){
  if(s.waypoint===p)s.waypoint=null;
  p.from={x:s.x,z:s.z};p.ridden=true;p.firstPerson=false;p.mount=0;
  p.homePitch=s.pitch;p.checkAt=0;p.anchor={x:p.x,z:p.z,heading:p.heading};
  s.sled=p;s.pitch=.21;align(s,p);
}
export function recoverSled(s){
  const p=s.sled;
  // The last clear stretch is nearby, even when both skis are wedged.
  const a=p.anchor;
  if(distance(p,a)<36&&fits(s,a.x,a.z,a.heading))Object.assign(p,a);
  for(const angle of [0,PI,PI/2,-PI/2,PI/4,-PI/4]){
    const h=p.heading+angle;
    if(fits(s,p.x,p.z,h)&&fits(s,p.x+sin(h)*2,p.z-cos(h)*2,h)){
      p.heading=h;break;
    }
  }
  parkRide(p);p.pulse=false;p.compression=0;p.braking=false;
  align(s,p);
}
export function dismountSled(s){
  const p=s.sled;
  let spot=exitSpot(s,p);
  if(!spot){recoverSled(s);spot=exitSpot(s,p);}
  if(!spot)return 'No room to hop off · Back up to a clearing';
  parkRide(p);p.mount=0;p.pulse=p.braking=p.firstPerson=false;p.compression=0;
  align(s,p);Object.assign(s,spot);s.pitch=p.homePitch;s.sled=null;
  return 'Parked · Find your sled on the map';
}
export function rideAction(s,key){
  const p=s.sled;
  if(key==='interact')return dismountSled(s);
  if(key==='boost'&&canBoost(p))p.pulse=true;
  if(key==='view')p.firstPerson=!p.firstPerson;
  if(key==='brake'){parkRide(p);s.vx=s.vz=s.skid=s.pace=s.turn=0;p.pulse=false;p.braking=true;p.brakeUntil=s.time+.42;}
  if(key==='recover'){recoverSled(s);return 'Snowmobile recovered';}
}

// Grip is lateral response in inverse seconds. Shallow snow, powder and
// polished ice have different acceleration and sideways slide.
const trail={name:'Packed trail',limit:1,traction:1,grip:10};
const ice={name:'Lake ice',limit:1,traction:.76,grip:2.65};
const thin={name:'Thin ice',fragile:true,limit:.22,traction:.42,grip:2};
const snow={name:'Snow',limit:.95,traction:.9,grip:7};
const powder={name:'Deep powder',powder:true,limit:.7,traction:.64,grip:5};
export function surface(s){
  const {x,z}=s;
  if(onDeck(x,z)||dockDistance(x,z)<=0)return trail;
  if(shoreDistance(x,z)<0)return onThinIce(s)?thin:ice;
  if(trailDistance(x,z)<3.2||northPath(x,z)<3||pathDistance(x,z)<3||
    roadClearance(x,z)<0||runDistance(x,z)<3)return trail;
  return sin(x*.084)+cos(z*.091)>.46?powder:snow;
}
function current(x,z){
  return z< -297&&z> -495&&!onDeck(x,z)&&Math.abs(x-riverX(z)-2.8*sin(z*.33))<3.8;
}
function recordTrack(s,p){
  const tracks=s.snowTracks,prev=tracks.at(-1);
  if(prev&&prev.id===p.home&&distance(prev,p)<.41)return;
  tracks.push({x:p.x,z:p.z,heading:p.heading,id:p.home});
  if(tracks.length>640)tracks.shift();
  if(s.time>=(p.checkAt??0)&&fits(s,p.x+2*sin(p.heading),p.z-2*cos(p.heading),p.heading)&&exitSpot(s,p)){
    p.anchor={x:p.x,z:p.z,heading:p.heading};p.checkAt=s.time+.55;
  }
}
export function rideStep(s,input,dt){
  const p=s.sled;
  p.surface=surface(s);
  if(p.mount<1){
    p.mount=input.reduce?1:Math.min(1,p.mount+dt/.38);
    return;
  }
  const drive=clamp(input.forward||0,-1,1),turn=clamp(input.right||0,-1,1);
  const f=sin(p.heading),g=cos(p.heading),h=ground(s.x,s.z);
  const grade=clamp((ground(s.x+f,s.z-g)-ground(s.x-f,s.z+g))*.5,-.65,.65);
  const {limit,traction,grip}=p.surface;
  p.braking=!!input.brake||drive<0&&p.speed>0||s.time<p.brakeUntil;
  advanceMotor(p,dt,drive,!!input.brake,p.pulse&&p.surface!==thin,limit*(1-Math.max(0,grade)*.57),
    traction*(1-grade*.58));
  p.pulse=false;
  if(p.surface===thin){
    if(p.boost){p.boost=0;p.recharge=rechargeDuration;}
    p.speed=clamp(p.speed,-4,5);p.pace=Math.abs(p.speed);
  }
  p.turn+=(turn-p.turn)*(1-exp(-dt*8));
  const yaw=p.turn*Math.sign(p.speed)*Math.min(1,p.pace/3)*2.28/(1+.043*p.pace);
  const heading=p.heading+yaw*dt;
  // Velocity catches up with the skis more slowly on ice.
  p.slip=clamp((p.slip-yaw*dt)*exp(-dt*grip),-.83,.83);
  const dx=sin(heading+p.slip)*p.speed*dt,dz=-cos(heading+p.slip)*p.speed*dt;
  const open=(x,z,h)=>!current(x,z)&&fits(s,x,z,h);
  if(open(s.x+dx,s.z+dz,heading)){
    p.x+=dx;p.z+=dz;p.heading=heading;
  }else if(open(s.x+dx,s.z+dz,p.heading)){
    p.x+=dx;p.z+=dz;
  }else if(Math.abs(dx)>.0001&&open(s.x+dx,s.z,heading)){
    p.x+=dx;p.heading=heading;p.speed*=exp(-dt*4);
  }else if(Math.abs(dz)>.0001&&open(s.x,s.z+dz,heading)){
    p.z+=dz;p.heading=heading;p.speed*=exp(-dt*4);
  }else if(p.pace){
    parkRide(p);p.compression=.12;
    if(s.time>s.until){s.message='Blocked · Reverse or recover';s.until=s.time+1.6;}
  }
  const rise=ground(p.x,p.z)-h;
  p.compression=clamp(p.compression*exp(-dt*8)+rise-grade*p.speed*dt,-.09,.15);
  p.travel+=p.speed*dt;p.pace=Math.abs(p.speed);
  s.vx=(p.x-s.x)/dt;s.vz=(p.z-s.z)/dt;
  s.x=p.x;s.z=p.z;s.pace=p.pace;s.heading=p.heading;s.turn=p.turn;
  s.skid=Math.abs(p.slip);
  const delta=p.heading-s.yaw;
  if(p.firstPerson)s.yaw=p.heading;
  else if(p.pace>.1)s.yaw+=atan2(sin(delta),cos(delta))*(1-exp(-dt*6));
  if(p.pace>.15)recordTrack(s,p);
}

// Store only machines Timber moved. Never resume with throttle, momentum or
// an active burst. Old valley saves simply use the original parking bays.
export function saveSleds(s){
  return s.sleds.filter(p=>p.ridden).map(p=>({
    home:p.home,x:p.x,z:p.z,heading:p.heading,riding:s.sled===p,
    recharge:p.boost?rechargeDuration:p.recharge
  }));
}
export function loadSleds(s,records){
  if(!Array.isArray(records)||records.length>s.sleds.length)return;
  for(const p of s.sleds){
    const r=records.find(v=>v?.home===p.home);
    if(!r||![r.x,r.z,r.heading].every(Number.isFinite)||!inBounds(r.x,r.z))continue;
    p.x=r.x;p.z=r.z;p.heading=r.heading;p.ridden=true;
    p.recharge=Number.isFinite(r.recharge)?clamp(r.recharge,0,rechargeDuration):0;
    if(r.riding===true&&!s.sled&&s.stage!==2&&!s.room&&distance(s,p)<.01){
      mountSled(s,p);p.mount=1;
    }
  }
}
