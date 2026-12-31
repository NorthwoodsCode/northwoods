import {clamp} from './mechanics.js';
import {vehicles,floats} from './fleet.js';
import {support} from './region.js';

const {abs,min,exp,sin,cos}=Math;
// Suspension travel (m), natural frequency (rad/s), landing tolerance
// (m/s), minimum clear gap (m), pitch authority and rollover angle (rad).
const road={travel:.14,frequency:16,limit:15,gap:.45,trim:.15,tip:1.05};
const heavy={travel:.18,frequency:11,limit:14,gap:.58,trim:.09,tip:.94};
const trail={travel:.24,frequency:13,limit:21,gap:.27,trim:.29,tip:.9};
const profiles={
  semi:heavy,plow:heavy,tow:heavy,dozer:heavy,tractor:heavy,
  pickup:{...heavy,limit:18,gap:.4,trim:.17},suv:{...heavy,limit:17,gap:.4},
  viper:{...road,frequency:22,travel:.09,limit:12},
  atv:{...trail,tip:.74},utv:{...trail,limit:25},motorbike:trail,cycle:trail,
  sled:{...trail,gap:.22,trim:.34},monster:{...trail,travel:.33,limit:27,frequency:10}
};
export const rideProfile=p=>profiles[p.type]??road;
const ratios=[.43,.7,1];
export function drivetrain(p,drive,turn,dt,base){
  let {limit,traction,grip}=base;
  const kit=p.kit;
  if(kit?.studs&&p.surface.name==='Lake ice'){grip*=1.8;traction*=1.23;}
  // A tall gear cuts wheel torque at low speed. Low is useful for hauling
  // out of snow. Reverse and the emergency brake work in any gear.
  const gear=kit?.manual?(p.gear??1):0;
  if(gear&&drive>=0){
    limit*=ratios[gear-1];
    if(drive>0)traction*=gear===1?1.32:gear===2?min(1.08,.72+p.pace*.065):min(1,.47+p.pace*.06);
  }
  // Sawing at full lock in loose powder digs the driven wheels in.
  // Unwind the steering and ease off, or reverse over the packed track.
  const digs=p.surface.powder&&drive>.8&&abs(turn)>.76&&p.pace<7&&!p.boost&&!p.pulse&&gear!==1;
  p.rut=clamp((p.rut||0)+dt*(digs?.94:drive<0||!p.surface.powder||gear===1?-3:drive<.7||abs(turn)<.4?-1.5:-.32),0,1);
  if(drive>0&&p.rut){
    traction*=1-.86*p.rut;
    limit*=1-.96*p.rut;
  }
  // Transfer some of the tires' available cornering grip to braking.
  if(drive*p.speed<0)grip*=.8;
  // Less load on the inside wheels leaves less grip for steering.
  if(p.unloaded){grip*=1-.34*p.unloaded;traction*=1-.16*p.unloaded;}
  return {limit,traction,grip,power:kit?.tune?1.25:1};
}

// Wheel motion is relative to the same nose/tail plane as the rendered
// chassis. A hole beyond full extension leaves a wheel in the air.
export function chassisPlane(p){
  const {base}=vehicles[p.type],f=sin(p.heading),g=cos(p.heading);
  const nose=support(p,p.x+base*f,p.z-base*g),tail=support(p,p.x-base*f,p.z+base*g);
  const bank=support(p,p.x-g,p.z-f)-support(p,p.x+g,p.z+f);
  return {nose,tail,bank};
}
function contacts(p,travel){
  const {track,base}=vehicles[p.type],f=sin(p.heading),g=cos(p.heading);
  const {nose,tail,bank}=chassisPlane(p);
  p.bumps??=[0,0,0,0];
  let lifted=0;
  for(let i=0;i<4;i++){
    const side=i&1?track:-track,end=i&2?1:-1;
    const h=support(p,p.x+end*base*f-side*g,p.z-end*base*g-side*f);
    const rise=h-(end>0?nose:tail)-bank*side*.5;
    if(rise< -travel)lifted++;
    p.bumps[i]=clamp(rise,-travel,travel);
  }
  p.lifted=lifted;
}

// Semi-implicit springs retain compression velocity across the landing.
// Use short integration steps even for a low frame rate or a paused tab.
function spring(p,key,rate,target,hz,damping,dt){
  let value=p[key]||0,v=value||key==='compression'?p[rate]||0:0;
  const count=Math.ceil(dt*110),h=dt/count;
  for(let i=0;i<count;i++){
    v+=((target-value)*hz*hz-2*damping*hz*v)*h;
    value+=v*h;
  }
  p[key]=value;p[rate]=v;
}
export function touchdown(p,load,pitch,bank){
  const {travel}=rideProfile(p),damp=p.kit?.shocks?.64:1;
  p.compression=Math.min(travel*.65,load*.011)*damp;
  p.springSpeed=Math.min(5,load*.34)*damp;
  p.pitch=clamp(pitch,-.16,.16)*damp;p.bank=clamp(bank,-.18,.18)*damp;
  p.pitchSpeed=p.rollSpeed=p.sample=0;
}
export function suspension(p,speed,yaw,dt,reduce,bump=0){
  const spec=vehicles[p.type];
  if(spec.air||p.type==='train'||floats(p)){
    p.pitch=p.bank=p.compression=0;p.hubs=null;return;
  }
  const sled=p.type==='sled',bike=p.type==='motorbike'||p.type==='cycle';
  const accel=clamp((p.speed-speed)/dt,-19,15);
  const corner=clamp(p.speed*yaw/dt,-23,23);
  const lean=sled?.014:bike?.023:-.005;
  const {frequency,travel}=rideProfile(p),shocks=p.kit?.shocks;
  const stiffness=shocks?.64:1,damping=shocks?.84:.49;
  // Always sample tire contact. Reduced motion only changes presentation.
  if(spec.track){
    p.sample=(p.sample??0)-dt;
    if(p.sample<=0&&(p.pace||!p.bumps)){
      contacts(p,travel);p.sample=1/24;
    }
  }
  const transfer=spec.cab||p.type==='atv'?clamp((abs(corner)-13)*.06,0,.6):0;
  p.unloaded=clamp((p.lifted||0)*.25+transfer,0,1);
  if(reduce){
    p.pitch=p.bank=p.compression=p.pitchSpeed=p.rollSpeed=p.springSpeed=0;p.hubs=null;return;
  }
  spring(p,'pitch','pitchSpeed',accel*.005*stiffness,frequency,damping,dt);
  spring(p,'bank','rollSpeed',corner*lean*(spec.cab?stiffness:1),frequency,damping,dt);
  p.compression=(p.compression||0)+clamp(bump,-.12,.12)*stiffness;
  spring(p,'compression','springSpeed',0,frequency,damping,dt);
  if(p.compression>travel){
    p.compression=travel;p.springSpeed=-abs(p.springSpeed)*.26;
  }
  p.compression=Math.max(-travel*.58,p.compression);
  if(!spec.track)return;
  p.hubs??=[0,0,0,0];
  for(let i=0;i<4;i++){
    const inside=(i&1?1:-1)*corner<0;
    const lift=inside?transfer*travel:0;
    p.hubs[i]+=(p.bumps[i]+lift-p.hubs[i])*(1-exp(-dt*29));
  }
}
export function hubLift(p,x,z){
  if(p.flight)return -.42*rideProfile(p).travel;
  return p.hubs?.[(x>0?1:0)+(z>0?2:0)]??0;
}
