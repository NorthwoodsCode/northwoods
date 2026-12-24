import {clamp} from './mechanics.js';
import {ground,inBounds,shoreDistance} from './region.js';
import {clearStep} from './navigation.js';
import {parkRide} from './snowmobile.js';
import {vehicles} from './fleet.js';
import {rampAt} from './ramps.js';

export const hoverMin=10,hoverMax=60;
export function adjustHeight(a,direction){
  if(!a.landing)a.height=clamp(a.height+direction*5,hoverMin,hoverMax);
}

// A powered flight keeps its departure point as the last safe save.
// All aircraft hold altitude above terrain. Only the plane needs a takeoff run.
export function flightControl(s,p){
  if(p.flight?.powered){
    p.flight.landing=!p.flight.landing;
    if(p.type==='ufo'&&p.flight.landing){
      parkRide(p);
      return 'Holding position · Checking landing site';
    }
    return p.flight.landing?'Descending · Find a clear landing':'Climbing';
  }
  if(p.flight||p.mount<1)return;
  if(p.type==='plane'&&p.speed<9)return 'Reach 20 mph, then take off';
  p.anchor={x:p.x,z:p.z,heading:p.heading};
  p.flight={powered:true,y:ground(p.x,p.z),pitch:0,bank:0,roll:0,spin:0,landing:false};
  p.firstPerson=p.cinematic=p.rear=p.drifting=false;
  s.cameraSpring=null;s.pitch=.38;
  if(p.type==='ufo'){
    p.flight.height=30;
    s.pitch=.56;
    return 'Release to hover · + / − altitude · Land to park';
  }
  return 'Steer to fly · Press Land over open ground';
}

// Test the whole rim as well as the pilot's exit. Reject the descent
// above the obstacle so the pilot can fly away without getting stuck.
const rim=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
function landingSite(p,canLand){
  const r=vehicles.ufo.radius,y=ground(p.x,p.z);
  if(shoreDistance(p.x,p.z)<r+.4||rampAt(p.x,p.z)||!canLand())return false;
  return rim.every(([dx,dz])=>{
    const x=p.x+dx*r,z=p.z+dz*r;
    return inBounds(x,z)&&shoreDistance(x,z)>0&&!rampAt(x,z)&&Math.abs(ground(x,z)-y)<.75;
  });
}

function flySaucer(s,p,input,dt,canLand){
  const a=p.flight,r=vehicles.ufo.radius;
  // Keep the footprint fixed during liftoff and touchdown. At cruising
  // speed, ease off the yaw rate to keep small corrections controllable.
  const hold=a.landing||a.y-ground(p.x,p.z)<4;
  const brake=input.brake||a.braking;
  const drive=hold||brake?0:clamp(input.forward||0,-1,1);
  const target=drive*(drive<0?18:53.6);
  const step=dt*(brake?58:drive?22:28);
  p.speed+=clamp(target-p.speed,-step,step);
  const turn=hold?0:clamp(input.right||0,-1,1);
  p.turn+=(turn-p.turn)*(1-Math.exp(-dt*8));
  p.heading+=p.turn*dt*vehicles.ufo.turn/(1+Math.abs(p.speed)*.023);
  const x=p.x+Math.sin(p.heading)*p.speed*dt,z=p.z-Math.cos(p.heading)*p.speed*dt;
  if(p.speed){
    if(inBounds(x,z)&&ground(x,z)<a.y-2&&clearStep(s,x,z,r,p,false,a.y-.35)){
      p.x=x;p.z=z;p.travel+=p.speed*dt;
    }else p.speed=0;
  }
  if(!p.speed)a.braking=false;
  // Sample the HUD preview at 10 Hz. Recheck on every descent step in
  // case traffic enters the landing area after the pilot commits.
  if(a.landing||s.time>=(a.checkAt??0)){
    a.clear=landingSite(p,canLand);a.checkAt=s.time+.1;
    if(a.landing&&!a.clear){
      a.landing=false;s.message='Landing blocked · Find flat, open land';s.until=s.time+2.5;
    }
  }
  const floor=ground(p.x,p.z),gap=floor+(a.landing?0:a.height)-a.y;
  const climb=clamp(gap,-dt*14,dt*17);
  // Lowering the hover height over a tall tree or roof must never put
  // the rim inside it. Resume the requested altitude once clear.
  if(climb>=0||a.landing||clearStep(s,p.x,p.z,r,p,false,a.y+climb-.35))a.y+=climb;
  a.pitch=input.reduce?0:-p.speed*.0026;
  a.bank=input.reduce?0:-p.turn*.23;
}

export function cruise(s,p,input,dt,canLand){
  if(p.type==='ufo')flySaucer(s,p,input,dt,canLand);
  else flyConventional(s,p,input,dt);
  const a=p.flight;
  p.pace=Math.abs(p.speed);
  s.vx=(p.x-s.x)/dt;s.vz=(p.z-s.z)/dt;
  s.x=p.x;s.z=p.z;s.pace=p.pace;s.heading=s.yaw=p.heading;s.turn=p.turn;
  const height=a.y-ground(s.x,s.z);
  if(!a.landing||height>1.2)return;
  if(p.type!=='ufo'&&(shoreDistance(s.x,s.z)<2||!canLand())){
    a.landing=false;s.message='Landing blocked · Find open ground';s.until=s.time+2.5;return;
  }
  if(height>.01)return;
  p.flight=null;parkRide(p);s.pitch=.21;s.vx=s.vz=s.pace=s.turn=0;
  p.anchor={x:p.x,z:p.z,heading:p.heading};
  s.message='Landed · Safe to exit';s.until=s.time+1.8;
}
function flyConventional(s,p,input,dt){
  const a=p.flight,plane=p.type==='plane',turn=clamp(input.right||0,-1,1);
  const throttle=clamp(input.forward||0,-1,1);
  const target=plane?(a.landing?7:26+throttle*12):throttle*23;
  p.speed+=clamp((input.brake&&!plane?0:target)-p.speed,-dt*14,dt*9);
  p.turn+=(turn-p.turn)*(1-Math.exp(-dt*5));
  const heading=p.heading+p.turn*dt*(plane?.9:1.58);
  const dx=Math.sin(heading)*p.speed*dt,dz=-Math.cos(heading)*p.speed*dt;
  const x=p.x+dx,z=p.z+dz,deck=ground(x,z);
  if(inBounds(x,z)&&clearStep(s,x,z,1.24,p,false,a.y+.14)&&deck<a.y+1){
    p.x=x;p.z=z;p.travel+=p.speed*dt;
  }else p.speed=0;
  p.heading=heading;
  const floor=ground(p.x,p.z);
  const gap=floor+(a.landing?0:plane?34:23)-a.y;
  const climb=clamp(gap,-dt*8,dt*11);
  a.y=Math.max(floor,a.y+climb);
  a.pitch=input.reduce?0:climb/dt*.013;a.bank=input.reduce?0:-p.turn*(plane?.56:.24);
}
