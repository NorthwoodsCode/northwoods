import {watersmeet,casinoHall} from './lakeland.js';
import {ground,distance} from './region.js';

// Brass fins, a stepped parapet and chasing bulbs frame the south entrance.
export function casinoExterior(s,t,part,sign){
  if(distance(s,watersmeet)>80)return;
  const {x,z,w,d}=casinoHall,y=ground(x,z);
  const gold=0xe8aa55,dark=0x112a35,slate=0x284352,snow=0xe4f5ff,red=0x9f183b;
  function box(a,b,c,width,height,depth,color,lit=false,roll=0){
    part(x+a,y+b,z+c,width,height,depth,color,false,0,roll,0,lit);
  }
  function bulb(a,b,c,on){
    part(x+a,y+b,z+c,.14,.14,.14,on?0xffeba2:0xff8435,true,0,0,0,true);
  }
  box(0,3.05,0,2*w,6.1,2*d,slate);
  box(0,3.05,d-.03,2*w,6.1,.1,slate);
  box(0,6.18,d+.1,24.75,.36,.5,snow);
  box(0,5.9,0,24.48,.25,14.48,gold);
  box(0,6.18,0,24.75,.36,14.75,snow);
  box(0,4,4,9,8,6.4,dark);
  box(0,8,4,9.27,.25,6.61,snow);
  box(0,4.32,4.7,6.5,8.64,5.12,red);
  box(0,8.71,4.7,6.66,.21,5.33,snow);
  box(0,8.38,7.34,1.07,1.07,.12,gold,true,Math.PI/4);
  for(const k of [-1,1]){
    for(const a of [2.13,2.36,4.23,7.7,11.55]){
      box(k*a,2.94,7.18,.15,5.88,.36,gold);
      box(k*a,2.94,7.38,.065,5.8,.069,0xffe2a3,true);
    }
    for(const a of [5.1,6.62,8.78,10.3]){
      box(k*a,2.69,7.02,1.49,3.39,.135,0x081625);
      box(k*a,2.69,7.12,1.26,3.03,.058,0xe89646);
      box(k*a,2.65,7.18,.094,3.13,.1,dark);
      box(k*a,3.42,7.18,1.31,.1,.105,dark);
    }
    box(k*.88,1.7,7.29,1.74,3.4,.32,gold);
    box(k*.88,1.74,7.48,1.54,3.08,.11,0x09505c);
    box(k*.28,1.4,7.61,.088,.84,.15,gold);
    for(let i=0;i<3;i++)box(k*(3.72+i*.29),6.9-i*.31,7.37,.18,2.32-i*.28,.12,gold);
  }
  // Snow on the canopy, a carpet and a pair of lights guide the player in.
  box(0,3.79,8.61,8.5,.5,3.27,red);
  box(0,3.52,8.61,8.53,.115,3.33,gold);
  box(0,4.11,8.58,8.63,.18,3.31,snow);
  box(0,.052,11.95,3.62,.09,8.9,red);
  for(const k of [-1,1])box(k*1.69,.11,11.95,.08,.04,8.9,gold);
  for(let i=-11;i<=11;i++)bulb(i*.357,3.81,10.31,(i+Math.floor(t*6))%3!==0);
  for(let i=-8;i<=8;i++)bulb(i*.43,7.44,7.67,(i+Math.floor(t*6))%3===0);
  sign(x,y+5.89,z+7.62,8.07,2.75,'Aurora Casino','WATERSMEET   •   MICHIGAN','casino');
  const post=x-5.4,turn=watersmeet.z+11;
  part(post,ground(post,turn)+1.64,turn,.16,3.28,.18,gold);
  sign(post,ground(post,turn)+2.81,turn,4.3,1.58,'Watersmeet','↑  AURORA CASINO','board');
}
