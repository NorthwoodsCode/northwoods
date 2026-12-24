import {distance,ground} from './region.js';
import {detourGoal,offset,liveSignal} from './detours.js';

const coal=0x142938,gold=0xffba26,ivory=0xfff2cd,red=0xd34529,blue=0x2681ca,green=0x43ffab;
export function detourScene(s,t,person,part,sign,photo){
  const a=s.detours?.active;
  if(!a||s.room||distance(s,a)>69)return;
  const goal=detourGoal(a);
  if(a.id==='belt'){
    const rider=offset(a,1.4,0);
    person(rider.x,rider.z,-a.heading-Math.PI/2,0xe55526,0,false,1,a);
  }
  if(!part)return;
  function shape(side,along,y,w,h,d,color,round=false,lit=false,pitch=0){
    const p=offset(a,side,along);
    part(p.x,ground(p.x,p.z)+y,p.z,w,h,d,color,round,-a.heading,0,pitch,lit);
  }
  if(goal&&!photo){
    const tall=a.id==='signal'?3.95:a.id==='belt'&&a.step?2.5:1.95;
    sign(goal.x,ground(goal.x,goal.z)+tall,goal.z,.51,.6,'!','','marker');
  }
  if(a.id==='belt'){
    for(const k of [-1,1]){
      shape(k*.58,.86,.13,.19,.17,1.84,coal);
      shape(k*.55,1.81,.23,.19,.16,.45,gold,false,false,.5);
      shape(k*.55,.69,.45,.08,.7,.12,ivory);
    }
    shape(0,-.58,.34,.88,.61,1.91,coal);
    shape(0,-.21,.65,1.14,.21,2.66,red);
    shape(0,-.65,.84,.85,.19,1.42,coal);
    shape(0,1,1,1.19,.51,1.35,red,false,false,a.complete?.2:-.52);
    shape(0,.42,1.27,.09,.7,.1,coal);
    shape(0,.45,1.56,1.05,.09,.09,coal);
    shape(0,-1.56,.65,.47,.13,.08,0xff5031,false,true);
    if(!a.step){
      shape(-3.8,-3,.29,1.05,.54,.66,gold);
      shape(-3.8,-3,.62,.48,.16,.16,coal);
      for(const i of [-4.13,-3.47])shape(i,-3,.31,.1,.56,.68,coal);
    }
  }else if(a.id==='cargo'){
    for(let i=a.step;i<3;i++){
      const x=i===1?1:-1,z=6*(i-1);
      shape(x,z,.34,1.1,.64,.72,blue);
      shape(x,z,.68,1.17,.16,.79,ivory);
      shape(x,z,.36,.36,.15,.78,ivory);
      shape(x,z,.46,1.14,.08,.76,red);
    }
  }else if(a.id==='signal'){
    shape(0,0,1.58,.16,3.16,.16,coal);
    shape(0,0,.77,1.02,1.28,.74,red);
    shape(0,0,1.44,1.14,.15,.84,ivory);
    for(const h of [2.1,2.46,2.82])shape(0,0,h,4.2-h,.09,.09,coal);
    for(const x of [-.3,0,.3])shape(x,0,1,.18,.18,.8,a.complete||liveSignal(a)?green:gold,false,true);
    shape(0,0,3.24,.35,.35,.35,a.complete||liveSignal(a)?green:gold,true,true);
  }else if(a.id==='meteor'&&!a.complete){
    if(t&&a.age<3){
      for(let i=0;i<5;i++){
        const u=(a.age-i*.33)/1.55;
        if(u<0||u>1)continue;
        for(let k=0;k<9;k++){
          const v=1-u+k*.018,r=.34-.032*k;
          const p=offset(a,(i-4)*4+v*16,4-i);
          part(p.x,ground(a.x,a.z)+.4+v*17,p.z,r,r,r,k<3?ivory:gold,true,0,0,0,true);
        }
      }
    }else{
      shape(0,0,.06,2.1,.15,1.92,0x5995ad,true);
      shape(0,0,.28,1.2,.89,1.26,coal,true);
      for(let i=0;i<3;i++)shape((i-1)*.23,0,.37,.083,.72,1.14,0xff8c36,true,true);
    }
  }else if(a.id==='cache'){
    shape(0,0,.81,.095,1.7,.095,coal);
    shape(.35,0,1.42,.73,.42,.06,blue);
    if(s.vision||a.complete){
      shape(0,0,.33,1.35,.61,.8,0x965429);
      shape(0,.21,a.complete?.99:.69,1.41,.14,.83,0xc48b55,false,false,a.complete?-1.1:0);
      shape(0,0,.53,.28,.28,.9,gold,false,true);
    }
  }
}
