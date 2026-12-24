import {clamp} from './mechanics.js';
import {ground,inBounds,shoreDistance} from './region.js';
import {clearStep} from './navigation.js';
import {parkRide} from './snowmobile.js';

// A powered flight keeps its departure point as the last safe save.
// The two aircraft share an altitude hold. The plane needs a takeoff run.
export function flightControl(s,p){
  if(p.flight?.powered){
    p.flight.landing=!p.flight.landing;
    return p.flight.landing?'Descending · Find a clear landing':'Climbing';
  }
  if(p.flight||p.mount<1)return;
  if(p.type==='plane'&&p.speed<9)return 'Reach 20 mph, then take off';
  p.anchor={x:p.x,z:p.z,heading:p.heading};
  p.flight={powered:true,y:ground(p.x,p.z),pitch:0,bank:0,roll:0,spin:0,landing:false};
  p.firstPerson=p.cinematic=p.rear=p.drifting=false;
  s.cameraSpring=null;s.pitch=.38;
  return 'Steer to fly · Press Land over open ground';
}
export function cruise(s,p,input,dt,canLand){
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
  p.heading=heading;p.pace=Math.abs(p.speed);
  s.vx=(p.x-s.x)/dt;s.vz=(p.z-s.z)/dt;
  s.x=p.x;s.z=p.z;s.pace=p.pace;s.heading=heading;s.turn=p.turn;
  const floor=ground(s.x,s.z);
  const gap=floor+(a.landing?0:plane?34:23)-a.y;
  const climb=clamp(gap,-dt*8,dt*11);
  a.y=Math.max(floor,a.y+climb);
  a.pitch=input.reduce?0:climb/dt*.013;a.bank=input.reduce?0:-p.turn*(plane?.56:.24);
  s.yaw=heading;
  if(!a.landing||a.y-floor>1.2)return;
  if(shoreDistance(s.x,s.z)<2||!canLand()){
    a.landing=false;s.message='Landing blocked · Find open ground';s.until=s.time+2.5;return;
  }
  if(a.y-floor>.01)return;
  p.flight=null;parkRide(p);s.pitch=.21;s.vx=s.vz=s.pace=0;
  p.anchor={x:p.x,z:p.z,heading:p.heading};
  s.message='Landed · Safe to exit';s.until=s.time+1.8;
}
