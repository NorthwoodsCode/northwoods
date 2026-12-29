// A playable-scale Carnegie library and railway exhibit on Superior St.
// Local coordinates are measured from the foot of the building.
const iron=0x263342,stone=0xdec49a,trim=0xf5e3c7,brickRed=0x9b4938,slate=0x495565;
const gold=0xeaca7b,black=0x182430,steel=0x71828c,red=0xb23927,green=0x214243;
const sides=[-1,1],half=Math.PI/2;
import {brick,slab} from './street-detail.js';

export function museum({s,near,box,orb,sign,snow,night}){
  if(!near(3197,-1026,138))return;
  const x=3197,z=-1026,roof=s.season?slate:snow;
  const block=(a,y,b,...rest)=>box(x+a,y,z+b,...rest);
  const oval=(a,y,b,...rest)=>orb(x+a,y,z+b,...rest);
  block(0,3.42,0,11,8.16,14,brickRed,brick);
  block(0,.53,0,11.21,1.3,14.31,stone,brick);
  block(0,1.24,0,11.4,.19,14.46,trim);
  block(0,6.39,0,11.19,.31,14.22,stone);
  block(0,7.12,0,11.82,.44,14.79,trim);
  block(0,7.62,0,12.08,.62,15.01,roof);
  block(0,8.18,0,9.78,.65,12.81,roof);
  block(0,8.68,0,6.9,.45,9.92,roof);
  block(-3.28,8.6,-3.92,1.05,2.9,1.28,brickRed,brick);
  block(-3.28,10.08,-3.92,1.26,.23,1.53,trim);
  // Paired arched windows, stone keystones and a columned portico.
  for(const k of sides){
    for(const i of [3.71,5.64]){
      block(5.56,3.49,i*k,.21,3.72,1.61,stone);
      oval(5.58,5.25,i*k,.23,1.58,1.58,stone);
      block(5.72,3.55,i*k,.13,3.18,1.18,night?gold:iron,0,night);
      oval(5.72,5.12,i*k,.15,1.19,1.19,night?gold:iron,night);
      block(5.83,3.74,i*k,.1,3.44,.096,trim);
      block(5.83,4.97,i*k,.1,.1,1.27,trim);
      block(5.75,1.82,i*k,.46,.24,1.69,trim);
      block(5.73,5.94,i*k,.21,.53,.32,trim);
    }
    for(let i=-2;i<=2;i++){
      block(i*2.06,3.72,7.09*k,1.46,3.76,.2,stone);
      block(i*2.06,3.72,7.23*k,1.16,3.36,.1,iron);
      block(i*2.06,3.72,7.32*k,.087,3.36,.08,trim);
      block(i*2.06,4.54,7.31*k,1.16,.095,.08,trim);
    }
    for(const a of [1.57,2.51]){
      block(6.59,.68,a*k,.76,1.38,.76,stone);
      block(6.59,3.47,a*k,.51,4.39,.51,trim);
      block(6.59,5.59,a*k,.81,.38,.81,stone);
      block(6.59,5.83,a*k,.94,.23,.94,trim);
    }
    block(6.09,7.27,k*1.47,2.28,.24,3.26,roof,0,false,0,0,k*.35);
  }
  block(6.19,6.32,0,2.26,.94,5.95,stone);
  block(6.21,6.81,0,2.45,.22,6.24,trim);
  block(5.62,2.55,0,.26,4.2,2.51,trim);
  block(5.81,2.58,0,.24,3.94,2.13,green);
  for(const k of sides)block(5.96,2.98,k*.46,.08,1.94,.72,night?gold:slate,0,night);
  for(let i=0;i<4;i++)block(6.76+i*.38,.31-i*.08,0,1.42,.65-i*.15,2.97,stone,slab);
  sign(3204.44,6.25,z,5.73,.83,'LANGLADE COUNTY MUSEUM','',half);
  sign(3203.35,4.85,z,2.22,.68,'1905','',half);
  if(!near(3188.5,-1026,68))return;
  const trackX=3188.5,at=(x,y,z,...args)=>box(trackX+x,y,z,...args);
  for(let i=0;i<29;i++)at(0,.083,-1035.7+i*.69,2.57,.16,.29,0x5f4839);
  for(const k of sides)at(.79*k,.19,-1026,.11,.21,19.82,steel);
  // No. 440. Boiler shell and its steel bands share a radius around Z.
  at(0,1.26,-1030.02,2.31,.34,10.29,black);
  at(0,2.11,-1031.56,1.66,1.7,6.42,black);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,dx=Math.cos(angle),dy=Math.sin(angle);
    at(.91*dx,2.28+.91*dy,-1031.42,.14,.53,6.66,i<6?green:black,0,false,0,angle);
    for(const c of [-1034.7,-1033.36,-1030.33,-1028.18])
      at(.99*dx,2.28+.99*dy,c,.086,.54,.12,steel,0,false,0,angle);
  }
  orb(trackX,2.28,-1034.81,1.96,1.96,.18,iron);
  orb(trackX,2.28,-1034.97,1.52,1.52,.17,black);
  orb(trackX,3.05,-1035.14,.4,.4,.24,gold,true);
  sign(trackX,2.19,-1035.12,1.04,.45,'440','',Math.PI);
  for(const [c,r,h] of [[-1033.62,.35,.99],[-1031.94,.44,.55],[-1029.9,.42,.62]]){
    at(0,3.09+h*.5,c,r*1.52,h,r*1.52,iron);
    orb(trackX,3.13+h,c,r*2,.24,r*2,c< -1033?steel:black);
  }
  at(0,2.4,-1026.5,2.44,2.33,3.1,green);
  at(0,3.62,-1026.5,2.73,.26,3.46,s.season?black:snow);
  // Connected wooden caboose with raised cupola, ladders and end rails.
  at(0,1.03,-1020.63,2.43,.31,7.75,black);
  at(0,2.08,-1020.63,2.38,1.92,6.27,red);
  at(0,3.1,-1020.63,2.7,.19,6.62,s.season?black:snow);
  at(0,3.51,-1020.36,1.94,.86,2.16,red);
  at(0,3.98,-1020.36,2.21,.19,2.39,s.season?iron:snow);
  for(const k of sides){
    at(k*1.06,1.63,-1031,.071,.093,7.59,gold);
    at(k*1.23,2.8,-1026.79,.09,1.16,1.72,stone);
    at(k*1.29,2.8,-1026.79,.067,.93,1.47,iron);
    at(k*1.34,2.8,-1026.79,.058,1,.1,stone);
    sign(trackX+1.25*k,1.86,-1026.63,1.36,.51,'440','',k*half);
    for(let i=-1;i<=1;i++){
      at(1.21*k,2.36,-1020.63+1.91*i,.1,.99,1.19,stone);
      at(1.27*k,2.36,-1020.63+1.91*i,.078,.79,1,iron);
      at(.98*k,3.56,-1020.36+i*.63,.09,.46,.51,black);
    }
    for(const a of [-1024.33,-1016.93]){
      at(1.11*k,1.71,a,.076,1.21,.074,gold);
      at(1.11*k,2.26,a,.069,.069,.84,gold);
    }
    for(const c of [-1034.48,-1033.58,-1032.23,-1030.46,-1028.69,-1026.61,-1023.12,-1022.12,-1019.34,-1018.34]){
      const large=c> -1033&&c< -1028,r=large?.85:.46;
      orb(trackX+k*.83,.25+r,c,.44,2*r,2*r,steel);
      orb(trackX+k*.98,.25+r,c,.29,1.81*r,1.81*r,black);
      if(large)for(let j=0;j<7;j++)at(k*1.16,.25+r,c,.086,1.55*r,.085,steel,0,false,0,0,j*Math.PI/7);
      orb(trackX+k*1.18,.25+r,c,.16,r*.49,r*.49,red);
    }
    at(k*1.25,.91,-1030.43,.12,.14,4.02,stone);
    at(k*1.24,1.22,-1033,.12,.14,2.27,steel,0,false,0,0,.28);
  }
}
