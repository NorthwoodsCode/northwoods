import {vehicles,floats} from './fleet.js';
import {crest,landingPlane} from './airborne.js';
import {touchdown,rideProfile} from './suspension.js';
import {ground,distance} from './region.js';
import {along,across,ramps} from './ramps.js';
import {clamp} from './mechanics.js';
import {parkRide,rechargeDuration} from './snowmobile.js';
import {remember,stuntReaction} from './chatter.js';

const {sin,cos,PI,abs,atan,exp}=Math;
const badges={
  first:'Hold My Brandy',long:'Wisconsin Airlines',plow:'Municipal Misconduct',
  semi:'Freight Expectations',wreck:'Insurance Fraud',all:'Frequent Flyer'
};
export function loadStunts(data){
  const valid=(values,ids)=>Array.isArray(values)?[...new Set(values.filter(v=>ids.includes(v)))]:[];
  const cleared=valid(data?.cleared,ramps.map(r=>r.id));
  const earned=valid(data?.earned,Object.keys(badges));
  const streak=Number.isInteger(data?.streak)?clamp(data.streak,0,5):0;
  return {cleared,earned,streak};
}
export const stuntBadges=s=>s.stunts?.earned.map(id=>badges[id])??[];
function result(s,p,success){
  const a=p.flight,b=s.stunts,newBadges=[];
  function award(key){
    if(b.earned.includes(key))return;
    b.earned.push(key);newBadges.push(badges[key]);
  }
  if(success){
    b.streak=0;
    if(!b.cleared.includes(a.ramp.id))b.cleared.push(a.ramp.id);
    award('first');
    if(distance(a,p)>=100)award('long');
    if(p.type==='semi'||p.type==='plow')award(p.type);
    if(b.cleared.length===ramps.length)award('all');
  }else{
    b.streak=Math.min(5,b.streak+1);
    if(b.streak===5)award('wreck');
  }
  const trick=success&&a.rate?' · '+(a.roll?'Barrel roll':'Backflip'):'';
  s.message=(success?a.ramp.name+trick+' · Landed':'Crash · Recover to repair')+
    (newBadges.length?' · ★ '+newBadges.join(' · '):'');
  s.until=s.time+(newBadges.length?4:2.2);
  s.stuntNotice={text:s.message,end:s.until};
  s.stuntSave=true;
  stuntReaction(s,success,a.ramp.id,!!trick);
}
function burst(s,p,smash){
  s.debris.push({x:p.x,z:p.z,heading:p.heading+PI,time:s.time,smash});
  if(s.debris.length>8)s.debris.shift();
}
export function dent(s,p,severity){
  p.damage=Math.min(3,p.damage+severity);
  burst(s,p,'sparks');
}
// Share the same ballistic flight, controls, collisions and save recovery
// as the six stunt decks. Only a marked approach can earn its stamp.
function launch(p,ramp,y,vy,drop=false){
  const direction=p.heading+p.slip;
  p.flight={ramp,x:p.x,z:p.z,y,drop,
    vx:sin(direction)*p.speed,vz:-cos(direction)*p.speed,vy,
    age:0,pitch:atan(vy/Math.max(1,p.pace)),bank:0,spin:0,roll:0,rate:0};
  p.braking=p.drifting=p.driftHeld=false;p.slide=null;
  p.compression=-.08;p.springSpeed=0;
}
export function leaveHill(s,p){
  const spec=vehicles[p.type];
  if(spec.air||p.type==='train'||floats(p)||p.overpass||p.burning||p.surface.fragile||
      p.speed<7||s.time<p.nextCrest)return;
  p.nextCrest=s.time+.032;
  const line=p.heading+p.slip,speed=p.speed;
  const vy=crest(p,sin(line)*speed,-cos(line)*speed,speed,9.81,
    clamp(spec.base,.85,1.9),rideProfile(p).gap);
  if(vy==null)return;
  // Keep a straight run-up to a marked deck usable at boost speed.
  for(const r of ramps){
    const d=along(r,p.x,p.z);
    if(d>=-22&&d<0&&abs(across(r,p.x,p.z))<r.width/2+1&&cos(line-r.heading)>.8)return;
  }
  // Resolve road speed along the tangent rather than adding free energy.
  p.speed=p.pace=speed/Math.hypot(1,vy/speed);
  launch(p,null,ground(p.x,p.z),vy*p.speed/speed);
}
export function takeOff(s,p,r){
  // Rolling off the side still obeys gravity but cannot earn a badge.
  const d=along(r,p.x,p.z);
  const lateral=abs(across(r,p.x,p.z))>r.width/2;
  if(d<0||d<=r.length&&!lateral)return;
  const direction=p.heading+p.slip;
  const forward=cos(direction-r.heading);
  const drop=lateral||p.speed<4||forward<.72;
  const y=r.base+d*r.grade;
  if(drop&&y-ground(p.x,p.z)<.35)return;
  const kick=({sled:1.13,atv:1.08,utv:1.04,suv:.96,semi:.82,plow:.87})[p.type]??1;
  const angle=drop?0:atan(r.grade*forward*kick);
  const speed=Math.min(31,p.speed);
  p.speed=speed*cos(angle);p.pace=abs(p.speed);
  launch(p,r,y,speed*sin(angle),drop);
  if(drop)return;
  s.message=r.name+' · Flip with Shift, LT or tap';s.until=s.time+1.6;
}
export function flip(p){
  const a=p.flight;
  if(a.rate||a.crash||a.drop)return;
  a.roll=abs(p.turn)>.35?Math.sign(p.turn):0;
  const duration=({semi:2.05,plow:1.86,atv:.88,sled:.98,utv:1.05})[p.type]??1.32;
  a.rate=2*PI/duration;
}
export function airPose(p,reduce){
  const a=p.flight,spin=reduce?0:a.spin;
  return {pitch:a.pitch+(a.roll?0:spin),bank:a.bank+a.roll*spin};
}
function wreck(s,p){
  const a=p.flight;
  if(!a.drop&&a.ramp)result(s,p,false);
  else if(!a.ramp){
    s.message='Tumbled · Recover to repair';s.until=s.time+2.2;
    s.stuntNotice={text:s.message,end:s.until};
  }
  dent(s,p,2);remember(s,'crash');
  a.crash=true;a.age=0;
  a.impact=Math.min(3,p.speed*.12);
  if(!a.rate)a.roll=1;
  burst(s,p,'landing');
  a.y=Math.max(a.y,ground(p.x,p.z));
  parkRide(p);s.vx=s.vz=s.pace=s.skid=s.turn=0;
}
export function fly(s,p,input,dt,blocked,recover,glance){
  const a=p.flight;
  a.age+=dt;
  if(a.crash){
    // Let the vehicle tumble before returning to the last safe approach.
    const t=a.age/.95;
    a.spin+=dt*(11-7*t);
    const bounce=abs(sin(t*PI*2))*a.impact*(1-t);
    a.y+=(ground(p.x,p.z)+bounce-a.y)*(1-exp(-dt*12));
    if(!a.rebound&&t>=.5){a.rebound=true;burst(s,p,'sparks');}
    if(t>=1)recover(s);
    return;
  }
  if(p.boost){
    p.boost=Math.max(0,p.boost-dt);
    if(!p.boost)p.recharge=rechargeDuration;
  }else p.recharge=Math.max(0,p.recharge-dt);
  p.turn=clamp(input.right||0,-1,1);
  a.spin=Math.min(2*PI,a.spin+a.rate*dt);
  a.bank+=(p.turn*.34-a.bank)*(1-exp(-dt*5));
  const trim=clamp(input.forward||0,-1,1)*(a.ramp?.1:rideProfile(p).trim);
  const target=atan(a.vy/Math.max(6,p.pace))*.58-trim-(p.type==='plow'?.1:0);
  a.pitch+=(target-a.pitch)*(1-exp(-dt*4));
  let x=p.x+a.vx*dt,z=p.z+a.vz*dt;
  a.y+=a.vy*dt-4.905*dt*dt;a.vy-=9.81*dt;
  // The far side of a dip can meet the wheels while still ascending.
  const floor=ground(x,z),land=a.y<=floor&&(!a.ramp||a.vy<0);
  const altitude=land?-Infinity:a.y;
  const hit=blocked(x,z,altitude);
  if(a.age>10||hit&&(a.ramp||!hit.wall?.tree||!glance(hit,a.vx*dt,a.vz*dt,altitude))){
    wreck(s,p);return;
  }
  if(hit){
    // At a grazing contact use the same sliding resistance as the tires.
    // The blocked component is restored once the chassis clears the trunk.
    const loss=p.speed/p.pace;
    a.vx*=loss;a.vz*=loss;s.pace=p.pace=p.speed;
    x=p.x;z=p.z;
  }
  s.x=p.x=x;s.z=p.z=z;s.vx=a.vx;s.vz=a.vz;
  p.travel+=p.speed*dt;
  if(!land)return;
  const error=a.rate?2*PI-a.spin:0;
  const spec=vehicles[p.type],profile=rideProfile(p);
  const {impact,angle}=landingPlane(p,a.vx,a.vz,a.vy,spec.base);
  const attitude=abs(a.pitch-angle);
  const cross=sin(p.heading),north=cos(p.heading);
  const bank=atan((ground(x-north,z-cross)-ground(x+north,z+cross))*.5);
  const sideways=abs(a.bank-bank);
  if(error>.68||!a.ramp&&(attitude>1.04&&impact>11||sideways>profile.tip&&impact>6)){
    wreck(s,p);return;
  }
  const load=impact+Math.max(0,attitude-.32)*7+Math.max(0,sideways-.4)*5;
  const hard=load>profile.limit+(p.kit?.shocks?5:0)||error>.36;
  if(!a.drop&&a.ramp)result(s,p,true);
  if(hard){
    dent(s,p,1);
    if(a.ramp&&!a.drop){s.message+=' · Hard landing';s.stuntNotice.text=s.message;}
  }
  if(!a.ramp&&(a.age>.48||hard)){
    const trick=a.rate?(a.roll?'Barrel roll':'Backflip')+' · ':'';
    s.message=trick+Math.round(distance(a,p))+' m · '+(hard?'Hard landing':'Landed');
    s.until=s.time+1.65;s.stuntNotice={text:s.message,end:s.until};
  }
  if(impact>2||a.ramp)burst(s,p,'landing');
  p.flight=null;p.nextCrest=s.time+.21;
  touchdown(p,load,a.pitch-angle,a.bank-bank);
  p.speed*=hard?.55:a.ramp?.88:clamp(1-load*.009,.8,1);
  s.pace=p.pace=abs(p.speed);
  p.slip*=.3;p.turn=s.turn=0;
}
