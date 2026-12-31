import {strideHeight} from './traversal.js';
import {deckLevel,overRail} from './metro-crossings.js';
import {plankGap} from './east-land.js';
import {backwater} from './outing-sites.js';
import {support,shoreDistance} from './region.js';
import {clamp} from './mechanics.js';
import {roadSample} from './north-roads.js';
import {onDeck,riverX} from './waystations.js';
import {dockDistance} from './frontier.js';
import {skating} from './town-sites.js';
import {habitatAt} from './habitats.js';
import {cracks} from './lakeland.js';

const {sin,cos,hypot,exp}=Math;
// Walking, driving, navigation and the Canvas river use the same channel.
export function current(x,z){
  return z< -297&&z> -495&&!onDeck(x,z)&&Math.abs(x-riverX(z)-2.8*sin(z*.33))<3.8;
}
// Keep the Lake Wausau waypoint and the approaches to the ice gates clear.
export const weakIce=[{x:-63,z:-99}],thinRadius=8;
export const thinZones=[...weakIce,...cracks];
export function thinIceAt(x,z,stabilized){
  return (z< -500||!stabilized)&&(z< -500?cracks:weakIce).some(p=>(p.x-x)**2+(p.z-z)**2<thinRadius**2);
}
export const onThinIce=s=>thinIceAt(s.x,s.z,s.relay?.lake);

// Sample across a few strides. Small drifts tilt the rig without constantly
// changing its speed. A jump keeps a world-space arc over uneven ground.
export function travel(s,input,dt,yaw=s.yaw){
  const {x,z}=s;
  const dock=dockDistance(x,z)<=0;
  const wading=!dock&&(current(x,z)||backwater(s,x,z));
  const ice=skating(s,x,z)||!dock&&!wading&&shoreDistance(x,z)<0&&!onDeck(x,z)&&
    plankGap(x,z)>=1.85&&!(roadSample(x,z)?.gap<3.6),thin=ice&&onThinIce(s);
  if(wading&&!s.lift)s.wet=1;
  else s.wet=Math.max(0,(s.wet??0)-dt*.025);
  s.coatSnow=clamp((s.coatSnow??.21)+dt*(.017*s.sky.snow-.0035-.08*s.wet),.05,.84);
  const right=input.right||0,forward=input.forward||0;
  const mag=hypot(right,forward),scale=1/Math.max(1,mag);
  const dx=(right*cos(yaw)+forward*sin(yaw))*scale;
  const dz=(right*sin(yaw)-forward*cos(yaw))*scale;
  if(s.evading){
    s.evading=false;
    s.dashX=mag>.15?dx/Math.hypot(dx,dz):cos(s.yaw);
    s.dashZ=mag>.15?dz/Math.hypot(dx,dz):sin(s.yaw);
  }
  const air=!s.perch&&!!(s.lift||s.vertical),stumbling=s.stumble>s.time;
  const sprint=input.sprint&&!s.aim&&!input.walk&&!s.tired&&mag>.2&&!air&&!stumbling;
  const slope=ice||s.perch||mag<.01?0:(support(s,x+dx*2,z+dz*2)-support(s,x-dx*2,z-dz*2))*.25;
  const grade=clamp(slope,-.62,1);
  const site=ice||wading?null:habitatAt(x,z);
  const speed=(wading?.58:site?.speed??1)*(stumbling?1.7:sprint?10:input.walk||s.aim?2.35:5.5)*(1-(grade>0?.44:.22)*grade);
  // Wind blows east. Change effort without steering the player or
  // interfering with a precision approach to a paw plate.
  const wind=s.sky.sheltered?0:s.sky.storm;
  const drain=.128*(s.outfit?.bruise&&s.pack.survival?1.65:1)*((s.pack?.kit&1)?.72:1)*(1+Math.max(0,grade)*.8)*(s.relay.lit?.65:1)*(1-wind*dx*(dx<0?.45:.18));
  s.stamina=clamp(s.stamina+dt*(sprint?-drain:s.outfit?.heatLeft?.168:.098),0,1);
  if(s.stamina===0)s.tired=true;
  if(s.stamina>.28)s.tired=false;

  const old=hypot(s.vx,s.vz);
  // On a steep descent the paws keep sliding briefly after releasing
  // the stick. Walking or steering uphill digs in and restores traction.
  if(air||s.perch||ice||wading||input.walk||stumbling||old<3||mag&&grade>-.16)s.slideUntil=0;
  else if(grade<-.43&&old>6)s.slideUntil=s.time+.27;
  const sliding=s.slideUntil>s.time;
  const turn=old>1?clamp(1-(dx*s.vx+dz*s.vz)/old,0,1):0;
  if(s.pushOff&&mag&&old<3){
    // Give a standing jump a push in the requested direction.
    const stride=input.walk?2.35:input.sprint&&!s.tired&&!s.aim?7.5:4;
    s.vx=dx*stride;s.vz=dz*stride;
  }else if(air){
    // Push sideways to trim the trajectory. Releasing a stick leaves the
    // takeoff velocity intact, and steering cannot create extra speed.
    const steer=1-exp(-dt*1.55);
    const limit=Math.max(old,5.5),weight=Math.min(1,mag);
    const braking=dx*s.vx+dz*s.vz<0;
    s.vx+=(dx*limit-s.vx*weight)*steer;
    s.vz+=(dz*limit-s.vz*weight)*steer;
    if(!braking&&old>5.5&&weight){
      const carry=old/hypot(s.vx,s.vz);
      s.vx*=carry;s.vz*=carry;
    }
  }else{
    const grip=sliding?(mag?6.8:2.85):ice?(s.outfit?.cleats?10:input.walk?7:3.9-turn*.8):(mag?11-3*turn:15)*(site?.grip??1);
    const response=1-exp(-dt*grip);
    s.vx+=(dx*speed-s.vx)*response;s.vz+=(dz*speed-s.vz)*response;
    if(sliding&&grade<-.32){
      const slide=(-grade-.32)*dt*29;
      s.vx+=dx*slide;s.vz+=dz*slide;
    }
  }
  if(s.dash>s.time){
    const burst=15*Math.sin(Math.PI*(s.dash-s.time)/.31);
    s.vx=s.dashX*burst;s.vz=s.dashZ*burst;
  }
  if(overRail(s,x+dt*s.vx,z+dt*s.vz))s.vx=0;
  s.overpass=deckLevel(s,x+dt*s.vx,z+dt*s.vz);
  s.x+=dt*s.vx;s.z+=dt*s.vz;
  s.skid=sliding?.57:ice&&!air?turn*Math.min(1,old/6):0;
  s.impact*=exp(-dt*8);
  strideHeight(s,input,dt,x,z);
  const stress=thin&&!s.lift&&(old>6.45||s.impact>.6);
  s.stress=clamp(s.stress+dt*(stress?s.outfit?.cleats?.61:1.05:-.85),0,1);
  if(s.stress>=1){
    s.stress=0;s.fracture={x:s.x,z:s.z,time:s.time};
    s.vx*=.32;s.vz*=.32;s.stamina=Math.max(0,s.stamina-.26);
    s.tired=true;
    return 'Ice buckled · Trot or jump over cracks';
  }
  if(thin&&!s.warned){s.warned=true;return 'Thin ice · Slow down or jump';}
  if(!thin)s.warned=false;
  return '';
}
