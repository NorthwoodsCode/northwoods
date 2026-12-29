import {stops} from './district.js';
import {insideHall} from './wittenberg.js';
import {ground,inBounds,distance,den,city} from './region.js';
import {clearStep,route} from './navigation.js';
import {earn,patches} from './outfit.js';

export const events=[
  {id:'surge',name:'Steam surge',steps:['case','vent','reset'],seconds:120,
    copy:'Find the repair case. Bleed pressure in the green zone, then restart the pump.'},
  {id:'rescue',name:'Snowbound',steps:['thaw','hare','stove'],seconds:150,
    copy:'Thaw the snare with a fireball. Approach the hare slowly and carry it to the stove.'},
  {id:'aurora',name:'Aurora watch',steps:['howl','laser','howl'],seconds:105,
    copy:'Howl beside the first mast. Hit the prism with a laser and answer the last beacon.'},
  {id:'trial',name:'Guardian circuit',steps:['thaw','vent','laser','howl','reset'],seconds:90,
    copy:'Race five stations. Each win shortens the next run, down to 50 seconds.'}
];
const info=id=>events.find(e=>e.id===id);
export const liveEvent=s=>s.events.run&&info(s.events.run.id);
export const current=s=>s.events.run?.points[s.events.run.step];
export const tracking=s=>!!s.waypoint?.event&&s.waypoint===current(s)&&!s.book.track;
export const activeEvent=s=>tracking(s)&&!s.room&&s.stage!==2&&!s.boss;
export const pressure=s=>Math.sin((s.events.run.limit-s.events.run.left)*2.4);
export const valveOpen=s=>pressure(s)>.29;
export const conditionsEvent=s=>events[s.sky.storm>.35?1:s.sky.day<.25?2:0];
export function limitFor(s,e){
  return e.id==='trial'?Math.max(50,90-8*s.events.wins.trial):e.seconds;
}
const hints={
  case:'Find the repair case',vent:'Vent on green',reset:'Restart the pump',thaw:'Thaw the snare · Fireball',
  hare:'Walk up to the hare',stove:'Carry the hare to warmth',howl:'Howl beside the mast',laser:'Light the prism · Laser'
};
function station(step,p){
  return {x:p.x,z:p.z,y:ground(p.x,p.z),action:step,event:true,name:hints[step],
    weapon:step==='laser'?0:step==='thaw'?2:null,r:1.14,h:step==='laser'?2.9:1.55};
}
export function eventHint(s){
  const r=s.events.run;
  return (r.step+1)+'/'+r.points.length+' · '+current(s).name;
}
export function eventClock(s){
  const r=s.events.run,n=Math.ceil(r.left);
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
function validPoint(p){
  return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&inBounds(p.x,p.z);
}
export function loadEvents(s,v){
  const wins={};
  for(const e of events){
    const n=v?.wins?.[e.id];
    wins[e.id]=Number.isInteger(n)&&n>0&&n<=9999?n:0;
  }
  const best=Number.isFinite(v?.best)&&v.best>0&&v.best<=90?v.best:0;
  const m=s.events={wins,best,moved:0,run:null,signal:null,afterglow:0};
  if(Number.isFinite(v?.ufoWait)&&v.ufoWait>=0&&v.ufoWait<=220)m.ufoWait=v.ufoWait;
  if(Number.isFinite(v?.afterglow)&&v.afterglow>0&&v.afterglow<=120)m.afterglow=v.afterglow;
  const r=v?.run,e=info(r?.id);
  if(!e||e.id==='trial'&&!s.pack.guardian||!Number.isInteger(r.step)||r.step<0||r.step>=e.steps.length||
     !Array.isArray(r.points)||r.points.length!==e.steps.length||!r.points.every(validPoint)||
     !Number.isFinite(r.left)||r.left<=0||r.left>limitFor(s,e))return;
  const points=e.steps.map((k,i)=>station(k,r.points[i]));
  m.run={id:r.id,step:r.step,left:r.left,limit:limitFor(s,e),points};
  if(r.tracked===true&&!s.book.track&&!s.waypoint)s.waypoint=current(s);
}
export function saveEvents(s){
  const {run,wins,best,afterglow,ufoWait}=s.events;
  return {wins:{...wins},best,afterglow,ufoWait,run:run&&{id:run.id,step:run.step,left:run.left,
    tracked:tracking(s),points:run.points.map(({x,z})=>({x,z}))}};
}

// Check every leg against the streamed world, including the previous stop.
// Keep the whole outing in range of the same tiles, even on a town street.
function point(s,from,points,angle){
  for(let j=0;j<36;j++){
    const a=angle+j*2.4,d=16+(j*7)%20;
    const p={x:from.x+Math.sin(a)*d,z:from.z-Math.cos(a)*d};
    if(distance(p,s)>43||distance(p,s)<9||distance(p,den)<7||s.outfit.camp&&distance(p,s.outfit.camp)<4||
       distance(p,city)<16||stops.some(q=>distance(p,q)<5.6)||!clearStep(s,p.x,p.z,1.95)||
       points.some(q=>distance(p,q)<10)||patches.some(q=>distance(p,q)<4))continue;
    const end=route(s,from,p).at(-1);
    if(end&&distance(end,p)<1.4)return p;
  }
}
export function followEvent(s){
  if(!current(s)||s.room||s.boss||s.stage===2)return false;
  s.book.track=s.path=null;s.waypoint=current(s);return true;
}
export function beginEvent(s,e,random=Math.random){
  if(!events.includes(e)||s.events.run||s.boss||s.room||s.stage===2||s.mission||
     e.id==='trial'&&!s.pack.guardian)return false;
  const points=[];
  for(const k of e.steps){
    const p=point(s,points.at(-1)??s,points,s.yaw+(random()-.5)*(points.length?6.28:1.6));
    if(!p)return false;
    points.push(station(k,p));
  }
  const limit=limitFor(s,e);
  s.events.run={id:e.id,limit,left:limit,step:0,points};s.events.signal=null;
  return followEvent(s);
}
export function abandon(s){
  if(tracking(s))s.waypoint=s.path=null;
  s.events.run=null;s.events.moved=0;
}
export function eventStep(s,dt){
  const m=s.events;
  m.afterglow=Math.max(0,m.afterglow-dt);
  if(m.run){
    if(activeEvent(s)){
      m.run.left-=dt;
      if(m.run.left<=0){
        abandon(s);return 'Time expired · Try another route in Events';
      }
    }
    return '';
  }
  if(m.signal){
    m.signal.left-=dt;
    if(m.signal.left<=0||distance(m.signal,s)>75){m.signal=null;m.moved=0;}
  }
  if(s.boss||s.room||insideHall(s)||s.mission||s.waypoint||s.book.track||s.stage===2||m.signal)return '';
  m.moved+=s.pace*dt;
  if(m.moved<62)return '';
  m.moved=0;
  const p=point(s,s,[],s.heading);
  if(p){
    const e=conditionsEvent(s);
    m.signal={...p,id:e.id,left:50};
    return e.name+' · Amber flare nearby · Field → Events';
  }
  return '';
}
export const signalNear=s=>s.events.signal&&!s.mission&&!s.book.track&&!s.waypoint&&s.stage!==2&&
  !s.room&&!s.boss&&!s.lift&&distance(s,s.events.signal)<3.3;
export function answerSignal(s){
  if(!signalNear(s))return '';
  const e=info(s.events.signal.id);
  return beginEvent(s,e)?e.name+' · '+eventHint(s):'Move to open ground and try again';
}
export function eventPrompt(s){
  if(!activeEvent(s)||s.lift||s.vertical||distance(s,current(s))>3.3)return '';
  switch(current(s).action){
    case 'case':return 'Take tools';
    case 'reset':return 'Start pump';
    case 'vent':return valveOpen(s)?'Vent now':'Wait for green';
    case 'hare':return s.pace<2.65?'Lift hare':'Slow down';
    case 'stove':return 'Warm the hare';
    default:return '';
  }
}
export function eventAction(s,key,target){
  if(!activeEvent(s))return '';
  const p=current(s),r=s.events.run;
  if(key==='shot'){
    if(p!==target||p.weapon==null)return '';
  }else if(key==='howl'){
    if(p.action!=='howl'||distance(s,p)>5)return '';
  }else if(key==='interact'){
    const label=eventPrompt(s);
    if(!label)return '';
    if(label==='Wait for green'||label==='Slow down')return label;
  }else return '';
  s.path=null;
  if(r.step+1<r.points.length){
    s.waypoint=r.points[++r.step];
    return eventHint(s);
  }
  const e=info(r.id),trial=e.id==='trial',m=s.events;
  const elapsed=Math.max(.1,Math.round((r.limit-r.left)*10)/10);
  const record=trial&&(!m.best||elapsed<m.best);
  if(record)m.best=elapsed;
  m.wins[e.id]=Math.min(9999,m.wins[e.id]+1);
  if(e.id==='aurora')m.afterglow=120;
  if(e.id==='rescue'){s.pack.warmth=1;s.pack.rations=Math.min(9,s.pack.rations+2);}
  if(e.id==='surge')s.outfit.stock[2]=Math.min(30,s.outfit.stock[2]+3);
  const gears=trial?5:2;
  s.pack.gears=Math.min(999,s.pack.gears+gears);s.stamina=1;s.tired=false;
  abandon(s);
  return (record?'Record · '+elapsed+' s':e.name+' complete')+' · +'+gears+' gears'+earn(s,trial?30:16);
}
