import {eastExits} from './east-plan.js';
// Local streets bridge the divided section of WIS 29. Coordinates are at
// the median. X changes by slope per metre south along each cross street.
export const crossings29=[
  {name:'Alderson Street',x:855.5,z:1499,slope:-1/281,width:3.5},
  {name:'Birch Street',x:1055.2,z:1496,slope:1/248,width:3.5},
  {name:'Camp Phillips Road',x:1255.2,z:1488,slope:3/60,width:4.3},
  ...eastExits.map(b=>({...b,slope:0}))
];
export const bridgeY=10.6,span=22;
export const deckX=(b,z)=>b.x+b.slope*(z-b.z);
export function flyoverAt(x,z,margin=0){
  if(z<1390||z>1528||x<840||x>2880)return;
  for(const b of crossings29)if(Math.abs(z-b.z)<=span+margin&&
    Math.abs(x-deckX(b,z))<=b.width+.6+margin)return b;
}
// Follow the side the traveller entered from, including when they stop,
// turn the camera, get out or resume a save under the bridge.
export function deckLevel(p,x,z){
  const b=flyoverAt(x,z);
  if(!b)return;
  // Sideways movement and reversing can disagree with the camera heading.
  if(flyoverAt(p.x,p.z)!==b)return Math.abs(p.z-b.z)>span;
  return p.overpass??(Math.abs(z-b.z)>span-2||Math.abs(Math.cos(p.heading??0))>.7);
}
export const onFlyover=p=>deckLevel(p,p.x,p.z)===true;
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
export function highwayCut(x,z){
  if(z<1398||z>1521||x<767||x>2946)return 0;
  for(const b of crossings29){
    const dx=Math.abs(x-b.x);
    if(dx>86)continue;
    const dz=Math.abs(z-b.z+(x-b.x)*(b.number?0:b.x>1200?.054:.015));
    return 7.6*ease((86-dx)/74)*ease((21-dz)/10);
  }
  return 0;
}
export function overRail(p,x,z){
  const b=p.overpass&&flyoverAt(p.x,p.z);
  return b&&!flyoverAt(x,z)&&Math.abs(z-b.z)<span-1;
}
