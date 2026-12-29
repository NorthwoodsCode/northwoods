import {mountain} from './geography.js';
// The toe, travel direction and grade define the same deck for wheels,
// paws and both renderers. Distances are in metres along the approach.
function ramp(id,name,x,z,dx,dz,base,length,width,grade,runout){
  return {id,name,x,z,dx,dz,base,length,width,grade,runout,heading:Math.atan2(dx,-dz)};
}
export const ramps=[
  ramp('den','The Bunny Hop',-15.9,2,0,-1,.05,6,3.9,.22,48),
  ramp('lake','Ice Breaker',42,-114,0,-1,.05,9,7,.33,85),
  ramp('freight','Freight Train',-150,-462,-1,0,15.8,9,6,.37,110),
  ramp('logs','Logger’s Launch',170,-825,-1,0,11,9,6,.4,115),
  ramp('road','Highway to Hell',160,-387,1,0,12.79,10,6,.46,128),
  ramp('rib','The Widowmaker',mountain.x+24.5,mountain.z+26,0,1,82.16,8,6,.24,200)
];
export const along=(r,x,z)=>(x-r.x)*r.dx+(z-r.z)*r.dz;
export const across=(r,x,z)=>(z-r.z)*r.dx-(x-r.x)*r.dz;
export function rampAt(x,z){
  for(const r of ramps){
    if(Math.abs(z-r.z)>r.length||Math.abs(x-r.x)>r.length)continue;
    const d=along(r,x,z);
    if(d>=0&&d<=r.length&&Math.abs(across(r,x,z))<=r.width/2)return r;
  }
}
export function launchLane(x,z,radius){
  for(const r of ramps){
    if(Math.abs(across(r,x,z))>r.width/2+radius+1.5)continue;
    const d=along(r,x,z);
    if(d>=-26&&d<=r.runout)return true;
  }
  return false;
}
