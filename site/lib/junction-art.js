import {brick,asphalt,slab} from './street-detail.js';
import {distance,ground} from './region.js';
import {apron,shops,rail} from './junction.js';
import {leads,rumors} from './rumors.js';
import {incidentParts} from './incidents.js';

const ink=0x172639,cedar=0x895038,cream=0xffedba,brass=0xe6a444,snow=0xe1f1fa,red=0xb32836,teal=0x176762;
const sides=[-1,1];
export function junctionScene(s,t,person,part,sign,photo){
  incidentParts(s,t,person,part,sign,photo);
  if(!part)return;
  if(apron(s.x,s.z)<60)mainStreet(s,part,sign);
  if(!s.rumors)return;
  const active=leads(s);
  for(const o of rumors){
    if(distance(s,o)>49)continue;
    const id=o.rumor,age=s.time-(s.rumors.ending.get(id)??-Infinity),done=s.rumors.done.has(id);
    if(done?age>=10&&!['house','lab'].includes(id):!active.includes(o))continue;
    const {x,z}=o,y=ground(x,z),start=s.rumors.started.has(id);
    const u=done?(t?Math.min(1,age/2):1):0;
    const shape=(a,b,c,w,h,d,col,round=false)=>part(x+a,y+b,z+c,w,h,d,col,round);
    const actor=(a,b,coat,k)=>person(x+a,z+b,0,coat,0,false,1,id+k);
    if(!done&&!photo)sign(x,y+(id==='saucer'?7:3.2),z,.61,.71,start?'!':'?','','marker');
    if(id==='saucer'){
      const lift=(1-u)*(2+.51*Math.sin(t*2));
      shape(0,5.2+u*9,0,5.4,.96,5.4,0x627f9c,true);
      shape(0,5.67+u*9,0,3.2,1.22,3.2,0x51ccde,true);
      for(let i=0;i<10;i++){
        const a=t+i*.628;
        shape(2.26*Math.sin(a),5.02+u*9,2.26*Math.cos(a),.34,.32,.34,i%2?cream:0x38efce,true);
      }
      if(!done)for(let i=0;i<4;i++)shape(0,4.6-i*.5,0,1.5+.35*i,.037,1.5+.35*i,0x64ffcf,true);
      shape(0,1+lift,0,1.92,1.07,.95,snow,true);
      shape(-.35,1.13+lift,0,.8,.89,1.02,ink,true);
      shape(.84,1.35+lift,0,.76,.86,.77,ink,true);
      shape(1.13,1.24+lift,.18,.51,.39,.68,0xf59594,true);
      for(const k of sides)for(const j of sides)shape(.63*k,lift+.39,.26*j,.17,.74,.18,ink);
      actor(-2,0,teal,0);
    }else if(id==='foot'||id==='hodag'){
      const foot=id==='foot',fur=foot?0x53372c:0x237348;
      shape(0,1.32,0,1.23,1.58,.87,foot?fur:ink,true);
      shape(0,2.24,0,.93,.97,.81,fur,true);
      shape(0,2.14,.38,.56,.48,.27,foot?cedar:teal,true);
      for(const k of sides){
        shape(k*.29,.48,0,.48,.96,.54,fur,true);
        shape(k*.66,1.26,0,.35,1.39,.42,fur,true);
        shape(k*.14,2.28,.509,.089,.079,.071,cream,true);
        if(!foot){shape(k*.41,2.58,0,.164,.58,.18,snow);shape(k*.138,1.849,.36,.34,.25,.29,red,true);}
      }
      if(!foot){shape(0,2.659,0,1.33,.092,.98,ink);shape(0,2.84,0,.79,.45,.68,ink);}
    }else if(id==='cheese'){
      for(let i=0;i<4;i++)actor(1.8*Math.sin(i*1.57),1.8*Math.cos(i*1.57),0x6b2951,i);
      shape(0,.42,0,1.65,.81,1.65,brass,true);
      for(let i=0;i<5;i++)shape(Math.sin(i*1.25)*.56,.61,Math.cos(i*1.25)*.56,.24,.2,.24,0xb86617,true);
    }else if(id==='lab'||id==='house'){
      shape(0,.24,0,3,.47,2.1,ink);
      for(const k of sides)shape(k*(.73+u),.54,0,1.45,.18,1.89,teal);
      sign(x,y+1.46,z,2.05,.69,id==='lab'?'Restricted':'Knock twice','','board');
    }else if(id==='shack'){
      actor(1,0,red,0);
      shape(-1,1.26,-7+u*6,2.91,2.5,2.54,teal);
      shape(-1,2.57,-7+u*6,3.25,.25,2.97,snow);
      shape(-1,1.17,-5.69+u*6,1,1.08,.1,cream);
    }else if(id==='zero'){
      actor(-1,0,red,0);actor(1,0,ink,1);
      sign(x,y+1.45,z,1.34,.5,'Green 0','','casino');
    }else{
      actor(1,0,cedar,0);
      shape(0,.43,0,1.12,.82,.92,red);
      shape(0,.99,-.22,.28,.78,.29,ink);
      for(const k of sides)shape(k*.42,.3,.42,.34,.56,.51,ink,true);
    }
  }
}
function mainStreet(s,part,sign){
  const lit=!s.junction.outage&&s.sky.day<.4,glass=lit?0xffcf83:s.junction.outage?0x1b3248:0x637f8f;
  for(const o of shops){
    if(distance(s,o)>64)continue;
    const x=o.x;
    const box=(dx,y,z,w,h,d,col,light=false,surface=0,display)=>part(x+dx,10+y,190.4+z,w,h,d,col,false,0,0,0,light,surface,x,display);
    box(0,2.54,-4.4,10.6,5.08,8.8,o.color,false,brick);
    box(0,5.24,-4.4,10.94,.32,9.22,s.season?ink:snow);
    box(0,4.12,.091,9.56,1.69,.24,ink);
    sign(x,14.12,190.71,6.41,1.58,o.name,o.kind,'board');
    box(0,3.033,.55,10.89,.22,1.37,cream);
    for(let i=-5;i<=5;i++)box(i,2.84,1.18,.97,.353,.17,i%2?o.color:cream);
    for(const k of sides){
      box(k*3.13,1.48,.091,3.48,2.16,.158,ink);
      if(k<0)box(k*3.13,1.48,.196,3.25,1.96,.084,glass,lit,0,o.id);
      for(const q of sides)box(k*3.13+q*.604,1.48,.26,.083,2.19,.11,ink);
      box(k*5.13,1.46,.19,.337,2.86,.356,cream);
      box(k*3.13,.398,.22,3.67,.19,.44,snow);
    }
    box(0,1.394,.142,1.95,2.786,.22,ink);
    box(0,1.694,.26,1.58,1.66,.093,glass,lit);
    box(.72,1.14,.343,.1,.42,.12,brass);
    if(distance(s,o)<4.1)sign(x,12.25,190.84,1.26,.47,'Open','','board');
  }
  for(const o of s.scenery){
    if(!o.junction||o.broken||distance(s,o)>64)continue;
    const {x,y,z}=o;
    if(o.smash==='lamp'){
      part(x,y+2.24,z,.201,4.49,.2,ink);
      part(x,y+.82,z,.261,1.31,.27,brass);
      part(x,y+4.51,z+.36,.28,.14,1.26,ink);
      part(x,y+4.36,z+.87,.54,.21,.77,glass,false,0,0,0,lit);
    }else if(o.smash==='glass'){
      const shop=shops.find(p=>p.x===x-3);
      part(x+.13,y+1.49,z-1,3.26,1.94,.06,glass,false,0,0,0,lit,0,x-3,shop?.id);
    }else{
      for(const k of sides)part(x+k*1.07,y+.66,z,.17,1.32,.21,cedar);
      for(const h of [.37,.93])part(x,y+h,z,2.33,.261,.14,0xbd7a3c);
      part(x,y+1.09,z,2.35,.088,.21,snow);
    }
  }
}
// The software renderer clips these flat surfaces against each terrain row.
// WebGL draws the same spans as boxes, with the painted strips just above.
export function junctionPavement(s,part){
  if(apron(s.x,s.z)>=60)return;
  for(const o of shops)if(distance(s,o)<64)part(o.x,10.046,192.41,10.94,.084,3.71,0x9aaeb9,false,0,0,0,false,slab);
  for(let x=rail.start;x<=rail.end;x+=6){
    if(Math.abs(s.x-x)>62)continue;
    part(x,10.011,227,6,.018,11.3,0x445466,false,0,0,0,false,asphalt);
    part(x,10.025,201,6,.047,7,0x596571,false,0,0,0,false,asphalt);
    for(let i=0;i<4;i++)part(x-2.25+i*1.5,10.04,rail.z,.27,.079,2.54,cedar);
    for(const k of sides){
      part(x,10.091,rail.z+k*.74,6,.13,.109,ink);
      part(x,10.041,227+k*5.4,5.98,.074,.16,snow);
    }
    part(x,10.03,227,2.7,.045,.139,snow);
    part(x,10.06,201,3,.045,.118,brass);
  }
  if(distance(s,{x:198,z:218})<52){
    for(const k of sides)part(198+k*1.39,10.062,218,.58,.074,5,brass);
    part(198,10.071,218,3,.074,.56,brass);
  }
}
