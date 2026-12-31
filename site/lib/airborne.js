import {support} from './region.js';
import {rampAt} from './ramps.js';
import {clamp} from './mechanics.js';

// Project the incoming tangent over a short stretch of trail. The ground
// has to fall away faster than gravity both at the lip and farther out.
// Sampling over a wheelbase filters the little ridges between tire tracks.
export function crest(p,vx,vz,speed,gravity,span,clearance){
  if(p.overpass||rampAt(p.x,p.z))return;
  const dx=vx/speed,dz=vz/speed;
  const height=d=>support(p,p.x+dx*d,p.z+dz*d);
  const y=height(0),grade=clamp((y-height(-span))/span,-.95,.72);
  const near=.65*span;
  const gap=d=>y+grade*d-.5*gravity*(d/speed)**2-height(d);
  if(gap(near)<.024||gap(.16)<.002)return;
  // A vertical seam behind the axle is not a takeoff angle.
  if(grade>(y-height(-.3))/.3+.24)return;
  const far=Math.max(near*2,speed*.225);
  if(gap(far)<clearance||rampAt(p.x+dx*far,p.z+dz*far))return;
  return grade*speed;
}

// Measure impact perpendicular to the landing slope. Matching a steep
// downhill is a soft landing even with a large vertical speed.
export function landingPlane(p,vx,vz,vy,span){
  const speed=Math.hypot(vx,vz);
  const dx=vx*span/(speed||1),dz=vz*span/(speed||1);
  const slope=(support(p,p.x+dx,p.z+dz)-support(p,p.x-dx,p.z-dz))/(2*span);
  return {angle:Math.atan(slope),impact:Math.max(0,speed*slope-vy)/Math.hypot(1,slope)};
}
