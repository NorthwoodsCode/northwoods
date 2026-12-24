// Temporary road hazards and permanent scenery share the streamed solid
// references used for travel, camera obstruction, aiming and pathfinding.
import {reputationChange} from './reputation.js';
import {incident} from './incidents.js';
import {distance,ground,inBounds} from './region.js';
import {startShove} from './vehicle-impacts.js';
import {clearStep,nearSolids} from './navigation.js';
import {remember,alertRadio} from './chatter.js';
import {earn} from './outfit.js';
import {trafficPose} from './traffic.js';

const {sin,cos,min,max}=Math;
const calls={
  stall:['Dead battery','Jump-start the engine'],
  spill:['Spilled freight','Ram or shoot both crates'],
  frost:['Frozen plow','Thaw the plow with a fireball']
};
const scenery=[
  [10,8],[11.8,8],[-24,-66],[-25.6,-66],[-22,-90],
  [102,-390.5],[105,-390.5],[170,-399.6],[172,-399.6],
  [-185,-449.4],[-187,-449.4],[345,-227.6],[347,-227.6],
  [189,-105.5],[224,-809],[256,-657]
];
const barriers=[[11,3],[-23,-62],[98,-390.5],[176,-399.6],[-191,-449.4],[350,-227.6],[191,-104]];
function prop(x,z,material,id,owner){
  const rail=material==='barrier';
  return {x,z,y:ground(x,z),r:rail?1.05:material==='ice'?.98:.69,h:rail?1.18:material==='ice'?1.82:1.32,
    smash:material,id,owner,broken:!!owner};
}
export function roadside(s){
  s.debris=[];
  s.scenery=[...scenery.map(([x,z])=>prop(x,z,'crate',x+','+z)),
    ...barriers.map(([x,z])=>prop(x,z,'barrier',x+','+z))];
  for(const [type,x,z,r,h] of [
    ...[231,255,279,303,327].map(x=>['lamp',x,197,.19,4.5]),
    ...[0,1,2,3,4,5].map(i=>['fence',334+i*2.38,215,1.12,1.3]),
    ...Array.from({length:12},(_,i)=>['glass',219+i*12,191.6,1.02,2.65])
  ])s.scenery.push({...prop(x,z,type,type+x),r,h,junction:true});
  s.calls=[];
  for(const p of s.traffic){
    if(!p.issue)continue;
    const [name,hint]=calls[p.issue],point={route:p.route};
    trafficPose(point,p.stop);
    const {x,z,heading}=point;
    const call=p.call={x,z,name,hint,roadside:p.id,issue:p.issue,parts:[],
      active:false,pending:false,cooldown:0,left:0};
    for(const gap of p.issue==='spill'?[5.3,8]:p.issue==='frost'?[5.1]:[]){
      const part=prop(x+gap*sin(heading),z-gap*cos(heading),p.issue==='spill'?'crate':'ice',null,call);
      call.parts.push(part);s.scenery.push(part);
    }
    s.calls.push(call);
  }
  s.structures.push(...s.scenery);
}
function announce(s,text){
  s.message=text;s.until=s.time+3.6;
}
export function callObjective(call){
  const count=call.parts.filter(o=>o.broken).length;
  return call.issue==='spill'?'Clear the freight · '+count+' / 2':call.hint;
}
export function release(s,call,helped){
  call.active=call.pending=false;call.cooldown=helped?180:90;
  for(const o of call.parts)o.broken=true;
  if(s.waypoint===call)s.waypoint=null;
  s.gps=s.path=null;
  alertRadio(s,call,true);
  if(helped){
    incident(s,call,'help');remember(s,'rescue');reputationChange(s,2);
    remember(s,call.issue==='stall'?'jump':call.issue==='frost'?'ice':'freight');
  }
  if(helped)announce(s,(call.issue==='stall'?'Engine restarted':call.issue==='spill'?'Freight cleared':'Plow thawed')+earn(s,6));
}
export function stalled(s){
  if(s.room||s.sled||s.stage===2||s.boss||s.lift||s.vertical)return;
  return s.traffic.find(p=>p.call?.active&&p.issue==='stall'&&distance(s,p)<3.9)?.call;
}
export function restartEngine(s){
  const call=stalled(s);
  if(call)release(s,call,true);
}
// Arm on approach. Never place a new solid under a wolf, a camp, a
// parked vehicle or another job. A tracked call waits for the player.
function safe(s,o){
  return distance(s,o)>5&&distance(s.companion,o)>3&&
    (!s.outfit.camp||distance(s.outfit.camp,o)>4)&&
    !s.sleds.some(p=>distance(p,o)<4)&&!s.events.run?.points.some(p=>distance(p,o)<3)&&
    clearStep(s,o.x,o.z,o.r+.2);
}
export function roadsideStep(s,dt){
  for(const p of s.traffic){
    const c=p.call;
    if(!c)continue;
    if(c.cooldown>0){c.cooldown=max(0,c.cooldown-dt);continue;}
    const gap=distance(s,c);
    if(c.active){
      if(gap>32&&s.waypoint!==c){
        c.left-=dt;
        if(c.left<=0)release(s,c,false);
      }
      continue;
    }
    if(p.borrowed)continue;
    if(!c.pending){
      const approach=p.stop-p.travel;
      if(approach>30||approach<16||gap>66||s.stage===2||s.boss||
        c.issue==='frost'&&s.sky.snow<.13)continue;
      c.pending=true;
    }
    if(p.travel!==p.stop)continue;
    c.pending=false;
    if(gap>76||s.stage===2||s.boss||c.issue==='frost'&&s.sky.snow<.13||!c.parts.every(o=>safe(s,o))){
      c.cooldown=12;continue;
    }
    c.active=true;c.left=75;alertRadio(s,c);
    p.pace=p.speed=0;p.braking=true;
    for(const o of c.parts)o.broken=false;
    s.gps=s.path=null;
    // Dispatch already queued the call. Avoid cutting off a requested conversation.
    if(s.time>=s.until&&!s.book.track&&!s.waypoint&&s.chatter?.caption?.channel!=='greeting')
      announce(s,c.name+' · '+c.hint);
  }
  while(s.debris.length&&s.time-s.debris[0].time>1.2)s.debris.shift();
}
export function smash(s,o,heading){
  if(o.broken)return;
  o.broken=true;s.path=s.gps=null;
  s.debris.push({x:o.x,z:o.z,heading,time:s.time,smash:o.smash});
  if(s.debris.length>8)s.debris.shift();
  if(o.junction){
    reputationChange(s,-1);
    if(o.smash==='lamp')s.junction.outage=45;
    incident(s,o,'crash');
    announce(s,o.smash==='lamp'?'Power line down · Junction blackout for 45 seconds':o.smash==='glass'?'Window shattered':'Fence down');
    return;
  }
  if(o.owner){
    if(o.owner.parts.every(part=>part.broken))release(s,o.owner,true);
    else announce(s,callObjective(o.owner));
  }else if(s.time>=s.until)announce(s,o.smash==='crate'?'Crate smashed':'Barricade down');
}
export function ram(s,x,z,r,heading){
  for(const o of nearSolids(s,x,z,r)){
    if(!o.smash||o.smash==='ice'||o.broken)continue;
    if((x-o.x)**2+(z-o.z)**2<(o.r+r)**2){smash(s,o,heading);remember(s,'ram');}
  }
}
// A short fan of chips and snow falls back to the surface. Freeze this
// motion in photo mode and omit it for reduced motion.
export function fragments(s,draw){
  for(const burst of s.debris){
    const t=s.time-burst.time;
    for(let i=0;i<12;i++){
      const u=t/(.62+.05*i);
      if(u>=1)continue;
      const a=burst.heading+sin(17*i)*1.65,d=(1.1+i*.26)*u;
      const color=burst.smash==='landing'?0xe0f6ff:burst.smash==='sparks'?(i%2?0xffb027:0xff5722):
        burst.smash==='ice'||burst.smash==='glass'||i%3===0?0xb2edff:burst.smash==='barrier'?0xff7824:0xb57840;
      draw(burst.x+sin(a)*d,burst.z-cos(a)*d,(.86+u*(2+i*.6))*(1-u),a+u*8,color);
    }
  }
}
export function saveRoadside(s){
  return {broken:s.scenery.filter(o=>o.id&&o.broken).map(o=>o.id),
    runs:s.traffic.map(p=>({id:p.id,travel:p.travel,cooldown:p.call?.cooldown,
      displaced:p.shove?{x:p.x,z:p.z}:undefined,
      pending:p.call?.pending,left:p.call?.active?p.call.left:0,
      cleared:p.call?.active?p.call.parts.map(o=>o.broken):undefined})),
    tracked:s.waypoint?.roadside};
}
export function loadRoadside(s,data){
  const broken=Array.isArray(data?.broken)?data.broken:[];
  for(const o of s.scenery)if(o.id){
    // A pre-existing save always has priority over newly added scenery.
    o.broken=broken.includes(o.id)||(!data||!!o.junction)&&(distance(s,o)<o.r+.7||distance(s.companion,o)<o.r+.7||
      s.sleds.some(p=>distance(p,o)<o.r+2.8)||s.outfit.camp!=null&&distance(s.outfit.camp,o)<o.r+2);
  }
  if(!Array.isArray(data?.runs)||data.runs.length>s.traffic.length)return;
  for(const p of s.traffic){
    const row=data.runs.find(r=>r?.id===p.id);
    if(!Number.isFinite(row?.travel)||row.travel<0||row.travel>=p.route.lap)continue;
    p.travel=row.travel;trafficPose(p,p.travel);
    // Timber or another parked vehicle may now occupy the old lane.
    // Restore the displaced position at rest, keeping the authored route.
    const pos=row.displaced;
    if(!p.borrowed&&Number.isFinite(pos?.x)&&Number.isFinite(pos.z)&&inBounds(pos.x,pos.z)&&distance(pos,p)<105){
      startShove(s,p,0,0);
      p.x=pos.x;p.z=pos.z;
    }
    const c=p.call;
    if(!c)continue;
    if(Number.isFinite(row.cooldown))c.cooldown=max(0,min(180,row.cooldown));
    c.pending=!c.cooldown&&row.pending===true&&p.travel<p.stop&&p.stop-p.travel<=30;
    if(c.cooldown||!Number.isFinite(row.left)||row.left<=0||row.left>75||p.travel!==p.stop)continue;
    c.active=true;c.left=row.left;
    p.speed=p.pace=0;p.braking=true;
    c.parts.forEach((o,i)=>o.broken=row.cleared?.[i]===true);
    if(c.parts.length&&c.parts.every(o=>o.broken)){release(s,c,false);continue;}
    if(!s.book.track&&!s.waypoint&&data.tracked===p.id)s.waypoint=c;
  }
}
