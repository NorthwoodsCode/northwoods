import {remember} from './chatter.js';
import {blocks,city,distance} from './region.js';
import {rink,musky,warming,blackout,stranded,poles} from './town-sites.js';
import {recover,earn} from './outfit.js';

// Derive counters and signs from the same seeded façades. Side is the
// direction of the outward normal on the two east/west-facing doors.
export const street=[
  ['stories','The Old Fashioned','Local stories and side trips',165,-351,0],
  ['motors','Timberline Motors','Mechanical upgrades',123,-330,1],
  ['badger','Badger Stop','Rations and fast travel',165,-330,-1],
  ['trade','Pine Hollow Trading Post','Trade and craft',123,-351,0]
].map(([store,name,tip,x,z,side])=>{
  const block=blocks.find(p=>p.x===x&&p.z===z);
  return {store,name,tip,block,side,x:x+side*(block.w+1.76),z:z+(side?0:block.d+1.76)};
});
export const stops=[...street,warming,musky];
export function closed(s,p){
  if(p.store==='motors'&&s.stage!==3)return 'Reunite the pack first';
  if((p.store==='trade'||p===warming)&&!s.relay.city)return 'Start the downtown generator';
  if(p===musky&&blackout(s))return calling(s)?'Power out · Follow the poles':'Power out · Resume Last Call';
  return '';
}
export function stopAt(s){
  if(s.room||s.boss||s.lift||s.vertical)return;
  return stops.find(p=>distance(s,p)<2.25);
}
export function trade(s,give,take){
  const a=s.outfit.stock;
  if(stopAt(s)?.store!=='trade'||!s.relay.city||give===take||
     ![0,1,2].includes(give)||![0,1,2].includes(take)||a[give]<2||a[take]>=30)return false;
  a[give]-=2;a[take]++;remember(s,'purchase');return true;
}
export function provisions(s){
  if(stopAt(s)?.store!=='badger'||s.outfit.stock[1]<1||s.pack.rations>=9)return false;
  s.outfit.stock[1]--;s.pack.rations++;remember(s,'purchase');return true;
}

// Last Call is a fixed, optional side trip. Its pin can be put away at
// any step. The group waits on the plowed road until Timber returns.
export const calling=s=>s.book.track==='lastCall';
export const completedCall=s=>s.lastCall.step===7;
export function loadCall(s,data){
  const valid=s.stage===3&&Number.isInteger(data?.step)&&data.step>=0&&data.step<=7;
  const step=valid?data.step:0;
  const x=step===6&&Number.isFinite(data.x)&&data.x>=musky.x&&data.x<=stranded.x?data.x:stranded.x;
  s.lastCall={step,x:step===7?musky.x:x,z:musky.z};
  if(valid&&step<7&&data.tracked===true&&!s.book.track&&!s.waypoint)s.book.track='lastCall';
}
export function trackCall(s){
  if(s.stage!==3||s.room||s.boss||completedCall(s))return false;
  s.book.track=calling(s)?null:'lastCall';s.waypoint=s.path=null;
  return true;
}
export function travelers(s){
  const {step}=s.lastCall;
  return step===5||step===6?s.lastCall:null;
}
const lagging=s=>distance(s,travelers(s))>11;
export function callGoal(s){
  const step=s.lastCall.step;
  if(step===0)return musky;
  if(step<=4)return poles[step-1];
  if(step===5)return stranded;
  if(step===6)return lagging(s)?travelers(s):musky;
}
export function callHint(s){
  switch(s.lastCall.step){
    case 0:return 'Last Call · Visit the Rusty Musky';
    case 4:return 'Repair the transformer';
    case 5:return 'Find the stranded travelers';
    case 6:return lagging(s)?'Return to the travelers':s.lastCall.x>musky.x+3&&distance(s,musky)<5?
      'Wait for the travelers':'Lead the travelers to the Rusty Musky';
    case 7:return 'Travelers safe · Warm refuge';
    default:return 'Follow the poles · '+s.lastCall.step+' / 3';
  }
}
export function callPrompt(s){
  if(!calling(s)||s.lift||s.vertical||s.room||s.boss||s.stage!==3)return '';
  const step=s.lastCall.step;
  if(step===7||distance(s,callGoal(s))>3.6)return '';
  if(step===6)return distance(s,musky)<3.6&&s.lastCall.x<=musky.x+3?'See travelers inside':'';
  return ['Start Last Call','Check pole 1','Check pole 2','Check pole 3','Repair transformer','Guide travelers'][step];
}
export function callAction(s){
  if(!callPrompt(s))return '';
  const step=++s.lastCall.step;
  s.path=null;
  if(step===7){
    s.lastCall.x=musky.x;s.book.track=null;recover(s);
    return 'Travelers safe · Rusty Musky restored'+earn(s,10);
  }
  return ['','Blizzard · Power is out at the Rusty Musky','Line intact · Follow the wire',
    'Next pole beyond the rise','Broken transformer ahead','Lights back on · Check the pickup',
    'Stay close · Lead both travelers west'][step];
}
function escortTarget(s){
  if(!calling(s)||s.lastCall.step!==6||s.room||distance(s,s.lastCall)>14)return s.lastCall.x;
  // One saved coordinate keeps both walkers on the clear lane. They never
  // overtake Timber or teleport to the door after a fast-travel jump.
  return distance(s,musky)<4?musky.x+1.5:Math.max(musky.x,s.x+1.45);
}
export function callStep(s,dt){
  const group=s.lastCall;
  if(group.step!==6)return;
  const target=escortTarget(s);
  group.x-=Math.min(Math.max(0,group.x-target),dt*5.15);
}

// Both renderers use the same route around the rink and the same two
// walking positions. Stable actor keys also identify vehicle contacts.
export function visitors(s,t,person){
  const {sin,cos,PI}=Math;
  if(s.relay.city&&distance(s,city)<56){
    for(let i=0;i<3;i++){
      const a=t*.56+i*2*PI/3;
      person(rink.x+5.94*cos(a),rink.z+3.96*sin(a),Math.atan2(-5.94*sin(a),3.96*cos(a)),
        [0xc12f24,0x16869c,0xe9932a][i],sin(t*3+i),true,i===2?.77:.94,'skater'+i);
    }
    for(const side of [-1,1])for(let j=0;j<2;j++)
      person(city.x+side*(9.4+.64*j),city.z-2.8+j*1.04,-side*1.34,j?0x386994:0xa93438,.15*cos(t+j),false,j?.87:1,'rink'+side+':'+j);
  }
  const group=travelers(s);
  if(group&&distance(s,group)<62){
    const moving=group.x>escortTarget(s);
    for(const side of [-1,1])person(group.x,group.z+side*.75,moving?-PI/2:Math.atan2(s.x-group.x,s.z-group.z),
      side<0?0xd54424:0x169586,moving?sin(t*9+side):0,false,side<0?1:.88,'traveler'+side);
  }
}
