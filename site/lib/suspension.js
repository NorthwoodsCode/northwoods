import {clamp} from './mechanics.js';
import {vehicles,floats} from './fleet.js';
import {ground} from './region.js';

const {abs,min,exp,sin,cos}=Math;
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
  return {limit,traction,grip,power:kit?.tune?1.25:1};
}

// Sample the four contact patches relative to the plane the chassis sits
// on. Only the residual bumps move individual hubs, never a steady slope.
function contacts(p){
  const {track,base}=vehicles[p.type],f=sin(p.heading),g=cos(p.heading);
  const y=ground(p.x,p.z),ends=ground(p.x+base*f,p.z-base*g)-ground(p.x-base*f,p.z+base*g);
  const bank=ground(p.x-g,p.z-f)-ground(p.x+g,p.z+f);
  p.bumps??=[0,0,0,0];
  for(let i=0;i<4;i++){
    const side=i&1?track:-track,end=i&2?1:-1;
    const h=ground(p.x+end*base*f-side*g,p.z-end*base*g-side*f);
    p.bumps[i]=clamp(h-y-.5*(bank*side+ends*end),-.115,.115);
  }
}
export function suspension(p,speed,yaw,dt,reduce){
  const spec=vehicles[p.type];
  if(reduce||spec.air||p.type==='train'||floats(p)){
    p.pitch=p.bank=0;p.hubs=null;return;
  }
  const sled=p.type==='sled',bike=p.type==='motorbike'||p.type==='cycle';
  const response=1-exp(-dt*(p.kit?.shocks?11:7));
  const accel=clamp((p.speed-speed)/dt,-19,15);
  const corner=clamp(p.speed*yaw/dt,-18,18);
  const lean=sled?.014:bike?.023:-.005;
  const stiffness=p.kit?.shocks?.64:1;
  p.pitch=(p.pitch||0)*(1-response)+accel*.005*stiffness*response;
  p.bank=(p.bank||0)*(1-response)+corner*lean*response*(spec.cab?stiffness:1);
  if(!spec.track)return;
  p.sample=(p.sample??0)-dt;
  if(p.sample<=0&&(p.pace||!p.hubs)){
    contacts(p);p.sample=1/24;
  }
  p.hubs??=[0,0,0,0];
  for(let i=0;i<4;i++)p.hubs[i]+=(p.bumps[i]-p.hubs[i])*(1-exp(-dt*29));
}
export function hubLift(p,x,z){
  return p.hubs?.[(x>0?1:0)+(z>0?2:0)]??0;
}
