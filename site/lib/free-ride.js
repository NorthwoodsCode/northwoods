// Explore retains its original sleds save key and stable home IDs for all vehicles.
// Positive offsets run forward from the centre, in metres.
import {advanceMotor,canBoost,parkRide,rechargeDuration} from './snowmobile.js';
import {clamp} from './mechanics.js';
import {distance,ground,shoreDistance,runDistance,inBounds} from './region.js';
import {clearStep} from './navigation.js';
import {trafficClear} from './traffic.js';
import {ram} from './roadside.js';
import {trailDistance} from './lakeland.js';
import {onDeck,northPath,pathDistance,riverX} from './waystations.js';
import {roadClearance} from './roads.js';
import {onThinIce} from './travel.js';
import {dockDistance} from './frontier.js';

const {sin,cos,atan2,exp,PI}=Math;
export const vehicles={
  sled:{label:'Snowmobile',action:'Ride snowmobile',color:'#76eafa',radius:.73,offsets:[-1,-.2,.6,1.4],turn:2.28},
  pickup:{label:'Pickup',action:'Drive pickup',color:'#ff8b70',radius:1.08,offsets:[-1.55,-.78,0,.78,1.55],turn:1.44},
  atv:{label:'ATV',action:'Ride ATV',color:'#b6f36a',radius:.77,offsets:[-.56,0,.56],turn:2.85}
};
const bays=[
  ['Pack den',-2.6,20.3,-.12],['Spruce cabin',-49,66,0],
  ['Fishing huts',-23,-76,.02],['Wausau riverfront',64,-340,0],
  ['Tomahawk landing',84,-436,0],['Minocqua',30,-461,0],
  ['Rhinelander',175,-566,-.09],['Eagle River',243,-674,.1],
  ['Eagle River trail',249,-653,0],['Conover',211,-820,-.08],
  ['Boulder Junction',111,-861,0],['Land O’ Lakes',248,-931,0],
  ['Den turnout',10.9,17.5,0,'pickup'],['WIS 29',117,-398,-PI/2,'pickup'],
  ['Conover depot',221,-814,0,'pickup'],
  ['Den trail',6.6,20.5,0,'atv'],['Supper club',185,-104,PI,'atv'],
  ['Eagle River landing',254,-662,0,'atv']
];
export function fleet(){
  return bays.map(([home,x,z,heading,type='sled'])=>({home,type,name:vehicles[type].label+' · '+home,x,z,heading,speed:0,pace:0,turn:0,
    slip:0,boost:0,recharge:0,mount:0,travel:0,compression:0,braking:false}));
}

export function nearestVehicle(s,type){
  let nearest=null;
  for(const p of s.sleds)if(p.type===type&&p!==s.sled&&(!nearest||distance(s,p)<distance(s,nearest)))nearest=p;
  return nearest;
}
export function parkedSolids(s){
  // Share parked footprints with collision, sight lines and the scent path.
  return s.sleds.filter(p=>p!==s.sled&&distance(s,p)<150).flatMap(p=>vehicles[p.type].offsets.map(d=>{
    const x=p.x+sin(p.heading)*d,z=p.z-cos(p.heading)*d;
    return {x,z,y:ground(x,z),r:vehicles[p.type].radius,h:p.type==='pickup'?2.02:1.05,sled:p};
  }));
}
function fits(s,x,z,heading,p=s.sled,ramming=false){
  const f=sin(heading),g=cos(heading);
  const {offsets,radius}=vehicles[p.type];
  for(const d of offsets){
    const u=x+f*d,v=z-g*d;
    if(!clearStep(s,u,v,radius+.14,p,ramming)||!trafficClear(s,u,v,radius))return false;
  }
  return true;
}
// A parked vehicle can be selected from the driver's seat across a clear gap.
export function nearbySled(s,switching=false){
  if(s.room||!!s.sled!==switching||s.lift||s.vertical||s.stage===2||s.boss||s.dash>s.time)return null;
  const reach=switching?6.5:3.5;
  let nearest=null,range=reach;
  for(const p of s.sleds){
    if(p===s.sled)continue;
    const d=distance(s,p);
    if(d>=reach||d>=range&&p!==s.waypoint)continue;
    let open=true;
    for(let t=.3;t<d;t+=.3){
      if(!clearStep(s,s.x+t*(p.x-s.x)/d,s.z+t*(p.z-s.z)/d,.34,p)){open=false;break;}
    }
    if(open){
      if(p===s.waypoint)return p;
      nearest=p;range=d;
    }
  }
  return nearest;
}
function exitSpot(s,p){
  const f=sin(p.heading),g=cos(p.heading);
  const sideGap=vehicles[p.type].radius+1.07,endGap=p.type==='pickup'?3.38:2.92;
  for(const [side,along] of [[sideGap,0],[-sideGap,0],[sideGap,-1],[-sideGap,-1],[0,-endGap],[0,endGap]]){
    const x=p.x+side*g+along*f,z=p.z+side*f-along*g;
    if(clearStep(s,x,z,.66)&&trafficClear(s,x,z,.66)&&clearStep(s,(x+p.x)*.5,(z+p.z)*.5,.55)&&!current(x,z)&&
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
  p.cinematic=p.rear=p.drifting=false;p.lookUntil=0;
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
function park(p){
  parkRide(p);p.mount=p.compression=0;
  p.brakeUntil=0;p.pulse=p.braking=p.firstPerson=p.cinematic=p.rear=p.drifting=false;
}
export function dismountSled(s){
  const p=s.sled;
  let spot=exitSpot(s,p);
  if(!spot){recoverSled(s);spot=exitSpot(s,p);}
  if(!spot)return 'No room to hop off · Back up to a clearing';
  park(p);
  align(s,p);Object.assign(s,spot);s.pitch=p.homePitch;s.sled=null;
  return vehicles[p.type].label+' parked · Find it on the map';
}
export function rideAction(s,key){
  const p=s.sled;
  if(key==='interact')return dismountSled(s);
  if(key==='swap'){
    const next=nearbySled(s,true);
    if(!next||p.pace>1)return 'Stop beside another vehicle to switch';
    park(p);s.pitch=p.homePitch;mountSled(s,next);
    return vehicles[next.type].label+' · '+next.home;
  }
  if(key==='boost'&&canBoost(p))p.pulse=true;
  if(key==='view'||key==='cinema'){
    p.firstPerson=key==='view'&&!p.firstPerson;
    p.cinematic=key==='cinema'&&!p.cinematic;
    p.lookUntil=0;s.yaw=p.heading;s.pitch=.21;s.cameraSpring=null;
    if(key==='cinema')return p.cinematic?'Cinematic camera':'Chase camera';
  }
  if(key==='brake'){parkRide(p);s.vx=s.vz=s.skid=s.pace=s.turn=0;p.pulse=false;p.braking=true;p.brakeUntil=s.time+.42;}
  if(key==='recover'){recoverSled(s);return vehicles[p.type].label+' recovered';}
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
export function current(x,z){
  return z< -297&&z> -495&&!onDeck(x,z)&&Math.abs(x-riverX(z)-2.8*sin(z*.33))<3.8;
}
// Pickups have a long wheelbase and a higher road speed. The quad has a
// tighter lock and keeps its acceleration in powder. Share the boost clock.
function handling(p){
  const {limit,traction,grip}=p.surface;
  if(p.type==='pickup'){
    const paved=p.surface===trail;
    return {limit:paved?1.38:limit*.91,traction:traction*(paved?.94:.72),grip:grip*.84};
  }
  if(p.type==='atv')return {limit:p.surface===powder?.94:limit*.92,traction:Math.max(.88,traction)*1.22,grip:grip*1.2};
  return p.surface;
}
function recordTrack(s,p){
  const tracks=s.snowTracks,prev=tracks.at(-1);
  if(prev&&prev.id===p.home&&distance(prev,p)<.41)return;
  tracks.push({x:p.x,z:p.z,heading:p.heading,id:p.home,type:p.type});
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
  const {limit,traction,grip}=handling(p);
  p.drifting=!!input.drift&&!input.brake&&p.pace>2;
  p.braking=p.drifting||!!input.brake||drive<0&&p.speed>0||s.time<p.brakeUntil;
  if(p.drifting&&p.boost){p.boost=0;p.recharge=rechargeDuration;}
  advanceMotor(p,dt,p.drifting?0:drive,!!input.brake,p.pulse&&!p.drifting&&p.surface!==thin,limit*(1-Math.max(0,grade)*.57),
    traction*(1-grade*.58));
  p.pulse=false;
  if(p.surface===thin){
    if(p.boost){p.boost=0;p.recharge=rechargeDuration;}
    p.speed=clamp(p.speed,-4,5);p.pace=Math.abs(p.speed);
  }
  p.turn+=(turn-p.turn)*(1-exp(-dt*8));
  const yaw=p.turn*Math.sign(p.speed)*Math.min(1,p.pace/3)*vehicles[p.type].turn*(p.drifting?1.4:1)/(1+.043*p.pace);
  const heading=p.heading+yaw*dt;
  // Velocity catches up with the skis more slowly on ice.
  p.slip=clamp((p.slip-yaw*dt)*exp(-dt*(p.drifting?1.2:grip)),-.83,.83);
  const dx=sin(heading+p.slip)*p.speed*dt,dz=-cos(heading+p.slip)*p.speed*dt;
  const ramming=p.pace>=(p.type==='pickup'?5:7);
  const open=(x,z,h)=>!current(x,z)&&fits(s,x,z,h,p,ramming);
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
  // Only damage objects crossed by the accepted move, never a failed
  // steering probe or an anchor search during recovery.
  if(ramming&&(p.x!==s.x||p.z!==s.z)){
    const {radius,offsets}=vehicles[p.type];
    for(const d of offsets)ram(s,p.x+sin(p.heading)*d,p.z-cos(p.heading)*d,radius+.14,p.heading+(p.speed<0?PI:0));
  }
  const rise=ground(p.x,p.z)-h;
  p.compression=clamp(p.compression*exp(-dt*8)+rise-grade*p.speed*dt,-.09,.15);
  p.travel+=p.speed*dt;p.pace=Math.abs(p.speed);
  s.vx=(p.x-s.x)/dt;s.vz=(p.z-s.z)/dt;
  s.x=p.x;s.z=p.z;s.pace=p.pace;s.heading=p.heading;s.turn=p.turn;
  s.skid=Math.abs(p.slip);
  // Rear view is momentary and never changes the direction of steering.
  const rear=!!input.rear;
  if(rear||p.rear||p.firstPerson)s.yaw=p.heading+(rear?PI:0);
  else if(p.cinematic){
    // Travel, not elapsed time, drives the low tracking shot. The camera
    // settles when parked and reduced motion holds a fixed three-quarter view.
    const offset=.69+(input.reduce?0:.39*sin(p.travel*.027));
    const delta=p.heading+offset-s.yaw;
    s.yaw+=atan2(sin(delta),cos(delta))*(input.reduce?1:1-exp(-dt*4.6));
  }else if(p.pace>.1&&s.time>p.lookUntil){
    const delta=p.heading-s.yaw;
    s.yaw+=atan2(sin(delta),cos(delta))*(1-exp(-dt*5));
  }
  p.rear=rear;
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

// A pre-fleet save can have Timber, a camp or a snowmobile in a new bay.
// Move the unused newcomer, never a player's saved vehicle or campsite.
export function reconcileBays(s,stream){
  const occupied=[s,s.companion,...s.sleds.filter(p=>p.ridden)];
  if(s.outfit.camp)occupied.push(s.outfit.camp);
  for(const p of s.sleds){
    if(p.ridden||p.type==='sled')continue;
    const {offsets,radius}=vehicles[p.type];
    const overlaps=(x,z)=>offsets.some(d=>{
      const point={x:x+sin(p.heading)*d,z:z-cos(p.heading)*d};
      return occupied.some(o=>{
        if(o.type){
          const profile=vehicles[o.type];
          return profile.offsets.some(t=>distance(point,{x:o.x+sin(o.heading)*t,z:o.z-cos(o.heading)*t})<radius+profile.radius+.14);
        }
        return distance(point,o)<radius+(o.camp?2.15:.66);
      });
    });
    if(!overlaps(p.x,p.z))continue;
    const local={...s,x:p.x,z:p.z,cx:null};
    stream(local);
    search:for(let r=3;r<=24;r+=2)for(let i=0;i<16;i++){
      const x=p.x+r*cos(i*PI/8),z=p.z+r*sin(i*PI/8);
      if(overlaps(x,z)||current(x,z)||!fits(local,x,z,p.heading,p))continue;
      Object.assign(p,{x,z,ridden:true});occupied.push(p);s.cx=null;break search;
    }
  }
}
