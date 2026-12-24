import {distance,ground,inBounds} from './region.js';
import {clearStep,clearSight,route} from './navigation.js';
import {current,onThinIce} from './travel.js';
import {rampAt} from './ramps.js';
import {earn} from './outfit.js';
import {reputationChange} from './reputation.js';
import {incident} from './incidents.js';
import {quip} from './chatter.js';

// Optional encounters never claim the compass. Each one owns a small
// patch of terrain and a clock measured in active outdoor play.
export const detours={
  belt:{name:'Stranded rider',pay:35,trust:2,hint:'Find the spare in the yellow bag'},
  cargo:{name:'Fish fry delivery',pay:30,trust:1,hint:'Collect 3 coolers on foot or by vehicle'},
  signal:{name:'Storm relay',pay:40,trust:2,hint:'Restore the emergency radio'},
  meteor:{name:'Meteor shower',pay:25,trust:0,hint:'Find the glowing fragment'},
  cache:{name:'Friends of the pack',pay:45,trust:0,hint:'Use Vision near the blue pennant'}
};
const {sin,cos,min,max}=Math;
const known=id=>typeof id==='string'&&Object.hasOwn(detours,id);
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&inBounds(p.x,p.z);
export function loadDetours(s,data){
  const d=s.detours={wait:Number.isFinite(data?.wait)?max(0,min(120,data.wait)):null,
    last:known(data?.last)?data.last:null,tip:data?.tip===true,done:{},active:null};
  for(const key of Object.keys(detours)){
    const n=data?.done?.[key];
    if(Number.isInteger(n)&&n>0)d.done[key]=min(9999,n);
  }
  const a=data?.active;
  if(!a||!known(a.id)||!valid(a)||!Number.isFinite(a.heading)||distance(a,s)>105||
    !Number.isInteger(a.step)||a.step<0||a.step>=(a.id==='cargo'?3:a.id==='belt'?2:1)||
    !Number.isFinite(a.age)||a.age<0||a.age>=100)return;
  const {x,z,id,heading,step,age}=a;
  d.active={x,z,id,heading,step,age};
}
export function saveDetours(s){
  const {wait,last,tip,done,active}=s.detours;
  return {wait,last,tip,done:{...done},active:active&&!active.complete?{...active}:null};
}
export function offset(a,side,along){
  const f=sin(a.heading),g=cos(a.heading);
  return {x:a.x+side*g+along*f,z:a.z+side*f-along*g};
}
export function detourGoal(a){
  if(!a||a.complete)return;
  if(a.id==='belt'&&!a.step)return offset(a,-3.8,-3);
  if(a.id==='cargo')return offset(a,a.step===1?1:-1,6*(a.step-1));
  return a;
}
function place(s,id,random){
  const side=random()<.5?-1:1,heading=s.sled&&s.pace>1?s.heading:s.yaw;
  const eye={x:s.x,z:s.z,y:ground(s.x,s.z)+1.65};
  const range=min(38,17+s.pace*.88);
  for(const d of [range,range*.78,14])for(const yaw of [.19,-.19,.36,-.36,0]){
    const a={id,step:0,age:0,heading,x:s.x+d*sin(heading+side*yaw),z:s.z-d*cos(heading+side*yaw)};
    let clear=true;
    for(let step=0;step<(id==='belt'?2:id==='cargo'?3:1);step++){
      const p=detourGoal({...a,step});
      if(!clearStep(s,p.x,p.z,1.65)||rampAt(p.x,p.z)||current(p.x,p.z)||onThinIce({...p,relay:s.relay})||
        s.people.some(o=>!o.hidden&&distance(o,p)<3)||s.motorists.some(o=>!o.hidden&&distance(o,p)<4)||
        !clearSight(s,eye,{...p,y:ground(p.x,p.z)+1.25},distance(s,p),.2)){
        clear=false;break;
      }
    }
    if(!clear)continue;
    const end=route(s,s,a,{avoid:current,arrival:1.5}).at(-1);
    if(end&&distance(end,a)<2)return a;
  }
}
function blocked(s){
  return s.room||s.stage===2||s.boss||s.events.run||s.sled?.flight||s.sled?.burning||s.sled?.sinking||s.sled?.wrecked;
}
export function detourStep(s,dt,reduce,random=Math.random){
  const d=s.detours,a=d.active;
  if(blocked(s))return;
  if(a){
    a.age+=dt;
    if(a.age>=100||distance(s,a)>105||a.complete&&a.age>7){
      d.active=null;return;
    }
    if(a.id==='cargo'&&!a.complete&&distance(s,detourGoal(a))<2.25)collect(s,a);
    return;
  }
  d.wait??=19+random()*18;
  d.wait=max(0,d.wait-dt);
  if(d.wait||s.time<s.until||s.ufo||s.aim||s.book.track==='patrol'||s.mission?.enemy&&distance(s,s.mission)<25||s.time-s.fired<4||
    s.chatter.caption||s.chatter.lines.length||s.calls.some(c=>c.active&&distance(s,c)<40))return;
  const options=['belt','cargo'];
  if(s.sky.storm>.25)options.push('signal','signal','signal');
  if(s.sky.day<.35&&s.sky.snow<.25)options.push('meteor','meteor');
  if(s.reputation.score>=8)options.push('cache');
  const pool=options.filter(id=>id!==d.last);
  const id=d.tip?'cache':pool[Math.floor(random()*pool.length)];
  const event=place(s,id,random);
  if(!event){d.wait=3;return;}
  if(id==='meteor'&&reduce)event.age=3;
  d.active=event;d.last=id;d.tip=false;d.wait=60+random()*55;
  s.message=detours[id].name+' · '+detours[id].hint;s.until=s.time+4;
}
export const liveSignal=a=>a.age%4>=2.25;
export function detourHint(s){
  const a=s.detours.active,p=detourGoal(a);
  if(!p||blocked(s)||distance(s,p)>74)return '';
  const name=a.id==='belt'&&a.step?'Fit the belt':a.id==='cargo'?'Coolers '+a.step+'/3':detours[a.id].name;
  const dir=Math.atan2(p.x-s.x,s.z-p.z)-s.yaw;
  const arrow='↑↗→↘↓↙←↖'[(Math.round(dir*4/Math.PI)%8+8)%8];
  return distance(s,p)<4&&s.sled&&a.id!=='cargo'?'Stop and get out · '+name:arrow+' '+name+' · '+Math.round(distance(s,p))+' m';
}
export function detourPrompt(s){
  const a=s.detours.active,p=detourGoal(a);
  if(!p||blocked(s)||s.sled||s.lift||distance(s,p)>3.3)return '';
  if(a.id==='signal')return liveSignal(a)?'Connect · GREEN':'Wait for green';
  if(a.id==='belt')return a.step?'Fit drive belt':'Take spare belt';
  if(a.id==='meteor'&&a.age>=3)return 'Collect meteorite';
  if(a.id==='cache')return s.vision?'Open cache':'Use Vision';
  return '';
}
function collect(s,a){
  a.step++;
  if(a.id==='belt'&&a.step===1){
    s.message='Spare belt · Take it to the rider';s.until=s.time+2;return;
  }
  if(a.id==='cargo'&&a.step<3){
    s.message='Coolers recovered · '+a.step+' / 3';s.until=s.time+1.3;return;
  }
  const {name,pay,trust}=detours[a.id],d=s.detours;
  d.done[a.id]=(d.done[a.id]||0)+1;
  a.complete=true;a.age=0;
  s.works.cash+=pay;s.works.paid=true;
  if(trust){reputationChange(s,trust);incident(s,a,'help');}
  s.message=name+' · +$'+pay+earn(s,8);s.until=s.time+3.4;
  quip(s,a.id);
}
export function helpDetour(s){
  const prompt=detourPrompt(s);
  if(!prompt)return;
  if(prompt==='Wait for green'||prompt==='Use Vision'){
    s.message=prompt==='Use Vision'?'Turn on Vision to see the latch':'Watch the relay lights · Try again on green';
    s.until=s.time+1.5;return;
  }
  collect(s,s.detours.active);
}
