import {countyScene} from './county-art.js';
import {metroScene} from './metro-art.js';
import {wittenbergScene} from './wittenberg-art.js';
import {eastScene,eastVisitors} from './east-art.js';
import {metroSample} from './metro.js';
import {detourScene} from './detour-art.js';
import {outingScene,whiteBuck} from './outings-art.js';
import {westonScene} from './weston-art.js';
import {junctionScene} from './junction-art.js';
import {casinoExterior} from './casino-exterior.js';
import {campScene} from './camp-art.js';
import {distance,ground} from './region.js';
import {rink} from './town-sites.js';
import {cornholeCourts} from './waystations.js';
import {trailStakes} from './sled-trails.js';
import {availableStories,boards,stories} from './local-stories.js';

const amber=0xffb22b,red=0xc93c26,green=0x167452,blue=0x2168a3,black=0x162435,
  cream=0xffe7ae,snow=0xebf8ff,ice=0x71c4d4,wood=0x8b4c29,steel=0x6f8690;
const {sin,cos,PI}=Math;

function outdoorGames(s,part,sign){
  for(const p of cornholeCourts){
    if(distance(s,p)>44)continue;
    const {x,z}=p,y=ground(x,z);
    // Two low cornhole boards flank the standing area by the cabin.
    for(const k of [-1,1]){
      const u=x+k*1.37,v=z-1.35;
      part(u,y+.22,v,.81,.12,1.48,wood,false,0,0,.18);
      part(u,y+.3,v-.55,.72,.49,.12,wood);
      part(u,y+.37,v-.42,.27,.048,.27,black,true,0,0,.18);
      part(u+.14,y+.31,v+.11,.19,.085,.19,k===1?red:blue,false,.3,0,.18);
      part(u,y+.91,z-2.42,.1,1.92,.1,wood);
    }
    sign(x,y+1.72,z-2.33,3.15,1.08,p.name,'CORNHOLE','board');
  }
  if(distance(s,rink)<38){
    const x=rink.x+5,z=rink.z+1,y=ground(x,z);
    for(const [i,col] of [blue,snow,red,snow].entries()){
      const d=2.42-.61*i;
      part(x,y+.033+i*.012,z,d,.023,d,col,true);
    }
    for(const k of [-1,1]){
      part(x+k*.57,y+.17,z,.41,.22,.41,steel,true);
      part(x+k*.57,y+.28,z,.26,.085,.15,k>0?red:blue);
    }
  }
}

// An extra buck uses the normal deer rig without joining the survey herds.
const crossing=stories.find(o=>o.storyId==='deer');
export function storyDeer(s,t){
  if(distance(s,crossing)>48)return whiteBuck(s,t);
  const elapsed=s.time-s.stories.ending.get('deer');
  if(!(elapsed<12)&&!availableStories(s).includes(crossing))return;
  const step=elapsed>=0?(t?Math.min(1,elapsed/3):1):0;
  return {x:crossing.x-.4+step*3,z:crossing.z+.4,heading:step===1?-PI/2:PI/2,
    buck:true,h:1.81,mode:step>0&&step<1?'run':'alert',pace:step>0&&step<1?1.2:0,id:0,phase:step*11};
}

// Geometry is in metres. Both views share the actors, moving parts and
// post-interaction timing. Reduced motion shows the final pose directly.
export function storyScenes(s,t,person,part,sign,photo=false){
  countyScene(s,t,person,part,sign);
  detourScene(s,t,person,part,sign,photo);
  junctionScene(s,t,person,part,sign,photo);
  outingScene(s,t,person,part,sign,photo);
  eastVisitors(s,t,person);
  if(part)eastScene(s,part,sign);
  if(part)metroScene(s,part,sign);
  if(part)wittenbergScene(s,t,person,part,sign);
  if(part)westonScene(s,t,part,sign,photo,person);
  if(part)casinoExterior(s,t,part,sign);
  campScene(s,t,person,part,sign,photo);
  if(part)outdoorGames(s,part,sign);
  if(part)for(const {x,z,yaw} of trailStakes){
    if((x-s.x)**2+(z-s.z)**2>48**2||metroSample(x,z)?.gap<5)continue;
    const y=ground(x,z);
    part(x,y+.77,z,.135,1.94,.135,wood);
    part(x,y+.96,z,.15,.18,.15,0xffb441,false,yaw,0,0,true);
    part(x,y+1.62,z,.58,.58,.145,snow,false,yaw,PI/4);
    part(x,y+1.62,z,.46,.46,.16,0x19e6db,false,yaw,PI/4,0,true);
    part(x,y+1.62,z,.17,.17,.18,black,false,yaw,PI/4);
  }
  if(part)for(const o of boards)if(distance(s,o)<48){
    const y=ground(o.x,o.z);
    for(const k of [-1,1])part(o.x+k*.87,y+.66,o.z,.112,1.74,.13,wood);
    part(o.x,y+1.95,o.z,2.5,.86,.09,wood);
    part(o.x,y+2.41,o.z,2.61,.086,.2,snow);
    sign(o.x,y+1.95,o.z,2.5,.86,o.name,o.line,'board');
  }
  const active=availableStories(s);
  for(const o of stories){
    if(distance(s,o)>48)continue;
    const age=s.time-s.stories.ending.get(o.storyId),done=age>=0;
    if(done?age>12:!active.includes(o))continue;
    const started=s.stories.started.has(o.storyId),u=done?(t?Math.min(1,age/3):1):0;
    const {x,z,storyId:id}=o;
    let index=0;
    const actor=(a,c,yaw,coat,stride=0)=>person(x+a,z+c,yaw,coat,stride,false,1,id+index++);
    switch(id){
      case 'blowers':for(const k of [-1,1])actor(k*1.58,0,-k*PI/2,k<0?red:blue);break;
      case 'goodbye':for(const k of [-1,1])actor(k*(.65+u*.91),0,done?k*PI/2:-k*PI/2,k<0?blue:green,u>0&&u<1?sin(t*6):0);break;
      case 'watch':actor(-.62,0,.33,0x8d3c6b);break;
      case 'chair':actor(1,0,-1.3,red);break;
      case 'hodag':actor(-1.19,.14,1.11,green);break;
      case 'ice':actor(-1.2,.2,1,blue);break;
      case 'haul':for(const k of [-1,1])actor(k*1.26,0,-k*PI/2,k<0?red:green);break;
    }
    if(!part)continue;
    const y=ground(x,z);
    const box=(a,b,c,w,h,d,col,round=false)=>part(x+a,y+b,z+c,w,h,d,col,round);
    if(!done&&!photo)sign(x,y+3.12,z,.49,.57,started?'!':'?','','marker');
    switch(id){
      case 'blowers':{
        for(const k of [-1,1]){
          const a=k*.76;
          box(a,.33,0,.73,.51,.68,k<0?red:blue);
          box(a,.63,0,.45,.25,.48,black);
          box(a-k*.21,.86,0,.15,.47,.16,black);
          box(a-k*.21,.995,done?.12:0,done?.17:.43,.16,done?.39:.17,black);
          for(const j of [-1,1]){
            box(a+k*.25,.22,j*.32,.4,.4,.156,black,true);
            box(a+k*.42,.67,j*.21,.072,.62,.058,steel);
          }
          if(t)for(let n=0;n<18;n++){
            const f=(t*1.36+n/18)%1,r=sin(n*77)*.12;
            box(a-k*(.24+(done?0:1.6*f)),1.03+f*(2.5-3.46*f)+r,
              (done?1.75*f:0)+r,.115,.104,.13,snow,true);
          }
        }
        break;
      }
      case 'shanty':{
        const a=.57*sin(t*.54)+u*.8;
        box(a,1.04,0,1.94,1.94,1.69,blue);
        box(a,2.065,0,2.11,.18,1.94,snow);
        box(a,1.28,.86,.96,.68,.08,black);
        box(a,1.27,.92,.77,.53,.07,started||done?amber:cream);
        box(a+.66,2.32,-.5,.19,.62,.19,steel);
        for(const k of [-1,1])box(a,.11,.6*k,2.28,.19,.12,wood);
        box(a-.2,1.32,.99,.28,.3,.23,wood,true);
        box(a-.2,1.47,.99,.34,.17,.28,red,true);
        break;
      }
      case 'goodbye':
        for(const k of [-1,1]){
          box(k*(.65+u*.91),.64,.46,.44,.51,.29,wood);
          box(k*(.65+u*.91),.91,.46,.24,.12,.094,amber);
        }
        break;
      case 'deer':
        box(-1.22,1,0,.095,2.16,.095,steel);
        sign(x-1.22,y+1.93,z,1.21,.66,'DEER','CROSSING','warning');
        break;
      case 'mower':{
        const a=done?u*1.23:sin(t*.69)*.66;
        for(const k of [-1,1])for(const j of [-1,1]){
          const w=k<0?.61:.43;
          box(a+.55*k,w/2,.45*j,w,w,.23,black,true);
          box(a+.55*k,w/2,.56*j,w*.56,w*.56,.059,amber,true);
        }
        box(a,.29,0,1.78,.18,1.15,amber);
        box(a,.53,0,1.59,.35,.75,green);
        box(a+.49,.86,0,.75,.38,.68,green);
        box(a+.86,.86,0,.05,.24,.58,black);
        box(a-.5,.86,0,.33,.4,.53,black);
        box(a-.26,1.16,0,.42,.71,.49,red,true);
        box(a-.25,1.62,0,.32,.37,.31,wood,true);
        box(a-.25,1.8,0,.4,.23,.39,amber,true);
        for(const k of [-1,1]){
          box(a-.029,.8,k*.2,.49,.19,.15,blue);
          box(a+.14,.64,k*.2,.15,.39,.16,blue);
          box(a,1.18,k*.24,.45,.13,.14,red);
          box(a+.23,1.15,k*.24,.13,.14,.15,black);
        }
        break;
      }
      case 'watch':
        box(.7,.62,0,.13,1.2,.13,wood);
        box(.7,1.22,0,.47,.45,.69,blue);
        box(.7,1.45,0,.5,.083,.71,snow);
        box(.96,1.39,0,.062,.58,.058,red);
        box(.96,done?1.24:1.63,.11,.066,.13,.24,red);
        box(-.84,1.47,.19,.103,.39,.095,black);
        break;
      case 'chair':
        for(const k of [-1,1]){
          box(-.4+k*.35,.57,-.25,.06,1.12,.06,steel);
          box(-.4+k*.35,.27,.25-u*.45,.06,.56,.06,steel);
        }
        box(-.4,.97,-.25,.75,.33,.076,green);
        box(-.4,.57,-.21*u,.78,done?.62:.076,done?.08:.62,green);
        break;
      case 'hodag':
        box(.49,.86,0,1.79,.92,.13,green);
        box(1.18,1.43,0,.71,.53,.13,green);
        box(1.34,1.48,.078,.095,.096,.04,red);
        for(let i=0;i<5;i++)box(-.3+i*.29,1.36,0,.12,.31,.075,cream);
        for(const k of [-1,1]){
          box(.49+k*.6,.24,0,.26,.48,.12,wood);
          box(1.18+k*.24,1.75,0,.096,.31,.08,cream);
        }
        if(done)sign(x+.52,y+.81,z+.104,1.4,.46,'TICKETS','$3','warning');
        break;
      case 'ice':
        box(.42,.46,0,1.31,.92,1.23,ice);
        box(.42,1.18,0,1.54,.76,1.02,snow,true);
        for(const k of [-1,1])box(.18,1.42,k*.3,.92,.69,.32,ice,true);
        box(1.26,.21,.1,.47,.46,.42,snow,true);
        box(1.52,.18,.1,.23,.1,.24,amber);
        if(done)sign(x+.42,y+.5,z+.63,.59,.45,'1ST','','warning');
        break;
      case 'haul':
        for(const k of [-1,1]){
          box(.5*k,.18,0,.14,.32,1.14,wood);
        }
        box(0,.38,0,1.79,.13,1.13,wood);
        box(0,.55,0,.79,.19,.65,cream,true);
        box(0,.69,0,.61,.17,.49,red);
        box(0,.79,0,.65,.087,.51,amber);
        for(const k of [-1,1]){
          box(.22*k,.86,0,.066,.056,1.14,black);
          for(const side of [-1,1])box(.22*k,.64,.554*side,.066,.51,.042,black);
        }
        if(done)box(.64,.62,0,.22,.34,.23,blue);
        break;
    }
  }
}
