import {reachedStop} from './navigation.js';
import {distance} from './region.js';
import {highways,junction,marker,warning} from './roads.js';

export const directory={store:'highway',name:'WIS 29 · Wausau'};
function pin(branch,index,back){
  return {...highways[branch][index],branch,index,back};
}
export function loadRoad(s,data){
  s.medallion=[1,2].includes(data?.medallion)?data.medallion:0;
  if(!data||s.waypoint||s.book.track)return;
  const {branch,index,back}=data;
  if((branch!=='west'&&branch!=='east')||!Number.isInteger(index)||!highways[branch][index]||typeof back!=='boolean')return;
  // Old saves used a straight east road. Rejoin it at the new turn
  // instead of skipping a waypoint or cutting through downtown.
  if(!data.version&&branch==='east'&&index>0){
    s.waypoint=pin(branch,back&&s.x<=highways.east[1].x?0:1,back);
  }else if(!data.version&&branch==='west'&&index>=2&&index<=4){
    s.waypoint=pin(branch,back?1:2,back);
  }else s.waypoint=pin(branch,index,back);
}
export function saveRoad(s){
  const {branch,index,back}=s.waypoint??{};
  return branch?{medallion:s.medallion,version:2,branch,index,back}:{medallion:s.medallion};
}
// Rejoin on the nearest stretch, keeping upcoming turns and both bridge
// approaches. A distant player starts at the Wausau junction.
function nearestLeg(s,route){
  let gap=Infinity,leg=0;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.min(1,Math.max(0,((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(s.x-a.x-t*dx,s.z-a.z-t*dz);
    if(d<gap){gap=d;leg=i;}
  }
  return {gap,leg};
}
export function chooseRoad(s,choice){
  if(s.boss||s.room||s.stage===2)return false;
  const back=choice==='return';
  if(!back&&choice!=='east'&&choice!=='west')return false;
  const west=nearestLeg(s,highways.west),east=nearestLeg(s,highways.east);
  const branch=back?(west.gap<=east.gap?'west':'east'):choice;
  const {leg,gap}=branch==='east'?east:west;
  s.path=s.book.track=null;
  s.waypoint=pin(branch,gap>24?0:back?leg-1:leg,back);
  return true;
}
export function roadHint(s){
  const p=s.waypoint;
  if(!p.back&&p.branch==='west'&&p.index===highways.west.length-1&&s.medallion===1)
    return 'Fit the 45×90 medallion';
  return (p.back?'Return':p.branch==='west'?'West':'East')+' · '+p.name;
}
export function roadPrompt(s){
  if(s.lift||s.vertical||s.room||s.boss||s.stage===2)return '';
  if(distance(s,marker)<3.8&&s.medallion!==2)return s.medallion?'Fit medallion':'Uncover brass';
  if(distance(s,junction)<4.5||distance(s,marker)<3.8||distance(s,highways.east.at(-1))<5)return 'WIS 29 routes';
  return '';
}
export function useRoad(s){
  const label=roadPrompt(s);
  if(!label)return;
  if(label==='WIS 29 routes')return directory;
  if(!s.medallion){
    s.medallion=1;
    return 'Brass mechanism uncovered · Fit the coin to your harness';
  }
  s.medallion=2;
  if(s.waypoint?.branch==='west'&&!s.waypoint.back)s.waypoint=s.path=null;
  return '45×90 Club · Medallion fitted to Timber’s harness';
}

// Six passing deer use the normal deer rig, but never enter the survey,
// pack tracking or saved herd arrays. Pause and photo mode freeze game time.
function deerStep(s){
  if(!s.crossing.length){
    if(s.time<s.nextCrossing||distance(s,warning)>8)return;
    s.nextCrossing=s.time+42;
    for(let i=0;i<6;i++)s.crossing.push({
      x:warning.x+16+i*2.35,z:warning.z-13,heading:Math.PI,pace:0,
      buck:i===1||i===4,id:i,mode:'run',phase:i,start:s.time+.37*i
    });
  }
  for(const p of s.crossing){
    const t=Math.max(0,s.time-p.start);
    p.pace=t?3.9+.16*(p.id%3):0;
    p.z=warning.z-13+t*p.pace;
    p.phase=p.id+t*p.pace*2.7;
  }
  s.crossing=s.crossing.filter(p=>p.z<=warning.z+13);
}
export function roadStep(s){
  deerStep(s);
  const p=s.waypoint;
  if(!p?.branch||!reachedStop(s,p,3.25))return;
  const route=highways[p.branch],index=p.index+(p.back?-1:1);
  if(route[index]){
    s.waypoint=pin(p.branch,index,p.back);s.path=null;
    if(p.name===warning.name&&s.crossing.length&&!p.back)return 'Watch for Deer · Look east';
    return;
  }
  if(!p.back&&p.branch==='west'&&s.medallion!==2)return;
  s.waypoint=s.path=null;
  return 'Arrived · '+p.name;
}
