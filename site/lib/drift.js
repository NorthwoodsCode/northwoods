import {clamp} from './mechanics.js';
import {vehicles} from './fleet.js';

const {abs,exp,min,sign}=Math;
const entrySpeed=5.3,exitSpeed=3.2;

// Holding the button arms the drift. Wait for a corner and some forward
// speed before breaking traction, even if the player holds it from rest.
export function driftDrive(p,held,drive,turn){
  p.driftHeld=!!held;
  p.drifting=p.driftHeld&&drive>=0&&p.speed>=(p.drifting?exitSpeed:entrySpeed)&&
    (abs(turn)>.14||!!p.drifting&&abs(p.slip)>.08);
  if(!p.drifting)return drive;
  if(!p.slide||p.slide.idle>.3)p.slide={metres:0,idle:0};
  // A diagonal thumbstick has less forward travel than W + D. Keep the
  // throttle usable at full lock while leaving room to feather it or coast.
  return min(1,drive*(1+.45*abs(turn)))*(.94-.18*abs(p.slip));
}

// The body points along heading, the velocity along heading + slip. On
// entry the tail swings out while momentum keeps the car on the road.
// On exit share the correction between the nose and the direction of travel.
export function steerRide(p,turn,grip,dt){
  const spec=vehicles[p.type],sliding=p.drifting;
  const recovering=!sliding&&p.slide&&p.slide.idle<.32&&p.speed>0;
  const counter=sliding&&turn*p.slip>0;
  const response=counter?16:sliding||recovering?11:8;
  p.turn+=(turn-p.turn)*(1-exp(-dt*response));
  const yaw=p.turn*sign(p.speed)*min(1,p.pace/3)*spec.turn/(1+.043*p.pace);
  if(!sliding&&!recovering){
    p.slip=clamp((p.slip-yaw*dt)*exp(-dt*grip),-.83,.83);
    return p.heading+yaw*dt;
  }
  const loose=clamp((10-grip)/8,0,1);
  const speed=clamp((p.speed-exitSpeed)/6,0,1);
  const angle=(.65+.16*loose)*min(1,1.7/spec.base)*speed;
  const target=sliding?-p.turn*angle:clamp(-yaw/grip,-.83,.83);
  const rate=counter?6:sliding?3.6:4.6-2*loose;
  const change=clamp((target-p.slip)*(1-exp(-dt*rate)),-2.45*dt,2.45*dt);
  const entering=sliding&&abs(target)>abs(p.slip)&&!counter;
  p.slip+=change;
  return p.heading+yaw*dt*(sliding?1.08:1)-change*(entering?.76:.53);
}

// Count only the path actually travelled sideways. A short transition
// through straight wheels can link the two halves of an S-bend.
export function measureDrift(p,metres,dt){
  const slide=p.slide;
  if(!slide)return;
  if(p.drifting&&abs(p.slip)>.16&&metres>0){
    slide.metres+=metres;slide.idle=0;
  }else{
    slide.idle+=dt;
    if(slide.idle>1.8||slide.idle>.32&&slide.metres<3)p.slide=null;
  }
}

export function driftLabel(p){
  const slide=p.slide;
  if(slide?.metres){
    const length=Math.floor(slide.metres)+' m';
    if(slide.idle<.3)return Math.round(abs(p.slip)*180/Math.PI)+'° · '+length;
    if(slide.metres>=3)return 'Drift '+length;
  }
  if(p.driftHeld)return p.drifting?'Drifting':p.speed<0?'Drive forward':p.speed<entrySpeed?'Reach 12 mph':'Steer to drift';
}
