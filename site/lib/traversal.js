import {support} from './region.js';
import {clamp} from './mechanics.js';
import {nearSolids,solid} from './navigation.js';
import {crest,landingPlane} from './airborne.js';

const gravity=19;
export function jump(s){
  if(s.dash>s.time||s.stumble>s.time)return;
  if((s.lift||s.vertical)&&!s.perch&&!(s.grace>s.time)){
    // Accept the next press just before touchdown, never a midair retry.
    if(s.vertical<0)s.queuedJump=s.time+.14;
    return;
  }
  s.vertical=6.45;s.leftGround=s.time;
  s.pushOff=true;s.extension=.21;s.scrambled=false;
  s.queuedJump=s.grace=0;s.perch=null;
}

function leaveEdge(s,vy){
  s.leftGround=s.time;s.perch=null;s.grace=s.time+.115;s.scrambled=false;
  s.vertical=vy;s.extension=0;
}
function land(s,speed){
  s.vertical=s.grace=s.extension=0;
  s.impact=clamp(speed/8,0,1);s.landed=s.time;
  if(speed>12.5){
    s.stumble=s.time+.34;
    s.vx*=.57;s.vz*=.57;s.queuedJump=0;
  }
}

// Update height in world space. A paw on a crate or a parked machine
// still has positive clearance above terrain, but can push off again.
export function strideHeight(s,input,dt,x,z){
  if(s.queuedJump>s.time&&(!s.lift||s.perch))jump(s);
  const speed=Math.hypot(s.vx,s.vz);
  if(!s.lift&&!s.vertical&&(speed<.01||s.overpass||s.dash>s.time||s.stumble>s.time||s.time-s.landed<.14))return;
  const previous=support(s,x,z),floor=support(s);
  const y=previous+s.lift;
  if(s.perch){
    s.lift=Math.max(0,y-floor);
    if(!s.lift)s.perch=null;
    return;
  }
  if(!s.lift&&!s.vertical){
    const edge=previous-floor>.24;
    if(!edge&&(speed<7.6||s.nextCrest>s.time))return;
    s.nextCrest=s.time+.032;
    const vy=edge?0:crest(s,s.vx,s.vz,speed,gravity,.92,.19);
    if(vy==null)return;
    leaveEdge(s,vy);
  }
  if(s.pushOff){
    if(!s.lift&&speed>.1){
      const dx=s.vx/speed,dz=s.vz/speed;
      const slope=(support(s,x+dx,z+dz)-support(s,x-dx,z-dz))*.5;
      s.vertical+=clamp(slope*speed,-1.2,2.6);
    }
    s.pushOff=false;
  }
  const hold=input.jumpHeld&&s.extension>0?Math.min(dt,s.extension):0;
  s.extension=hold?s.extension-hold:0;
  // Release ends the extra push, even if jump is pressed again in flight.
  const change=hold*13-dt*gravity;
  s.lift=Math.max(0,y-floor+dt*(s.vertical+change*.5));
  s.vertical+=change;
  if(!s.lift)land(s,landingPlane(s,s.vx,s.vz,s.vertical,.65).impact);
}

function overlaps(p,o,r){
  if(o.w)return Math.abs(p.x-o.x)<o.w+r&&Math.abs(p.z-o.z)<o.d+r;
  return (p.x-o.x)**2+(p.z-o.z)**2<(o.r+r)**2;
}
function top(o){
  return o.sled?support(o.sled)+o.h:(o.y??support(o))+o.h;
}
function climbable(o){
  return !o.tree&&!o.rail&&!o.post&&!o.tower&&!o.job&&o.weapon==null&&
    !o.owner&&!o.sled?.shove&&!o.sled?.burning&&o.smash!=='glass'&&o.smash!=='lamp'&&
    (o.w||o.r>=.36);
}

export function foothold(s,x,z){
  if(!s.lift&&!s.perch&&!s.vertical&&s.pace<.1)return;
  const floor=support(s),y=floor+s.lift;
  let best,high=floor;
  for(const o of nearSolids(s,s.x,s.z)){
    if(!solid(o)||!overlaps(s,o,.64)||!climbable(o))continue;
    const h=top(o),rise=h-y;
    if(h<=high||h<=floor+.015)continue;
    const step=!s.vertical&&(!s.lift||s.perch)&&rise>0&&rise<=.3;
    const closing=(s.x-x)*(o.x-s.x)+(s.z-z)*(o.z-s.z)>0;
    // Catch a reachable lip with the forepaws and pull the hind legs up.
    const scramble=!s.perch&&s.lift&&s.vertical<=2.6&&s.vertical>=-2.5&&rise>.015&&rise<.42&&
      closing&&!s.scrambled&&overlaps(s,o,.49);
    const touch=s.vertical<0&&rise>=-.018&&rise<=Math.max(.1,-s.vertical*.014)&&overlaps(s,o,.24);
    const standing=s.perch&&Math.abs(rise)<.08&&overlaps(s,o,closing?.64:.31);
    if(standing||touch||scramble||step&&closing){
      best=o;high=h;
      if(scramble){s.scrambled=true;s.scrambleUntil=s.time+.25;}
    }
  }
  if(best){
    if(s.vertical)land(s,Math.max(0,-s.vertical));
    s.perch=best;s.lift=high-floor;
  }else if(s.perch)leaveEdge(s,0);
}

// Keep a small paw-sized contact while airborne. On the far side of a
// ledge the departing hind paws must not catch the same wall again.
export function clearsShape(s,o,x,z){
  if(!overlaps(s,o,.64)||o===s.perch)return true;
  const y=support(s)+s.lift;
  if(y>=top(o)-.02)return true;
  if(!s.lift||!climbable(o))return false;
  if(!overlaps(s,o,.46))return true;
  return (x-o.x)**2+(z-o.z)**2<(s.x-o.x)**2+(s.z-o.z)**2&&overlaps({x,z},o,.64);
}
