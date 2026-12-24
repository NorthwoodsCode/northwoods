import {reputationChange} from './reputation.js';
import {distance,ground} from './region.js';
import {clearStep} from './navigation.js';
import {shops,laboratory} from './junction.js';
import {parkRide} from './snowmobile.js';
import {vehicles} from './fleet.js';

const bounded=(x,max)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0;
const witnesses=s=>s.residents.filter(p=>!p.hidden&&!s.falls?.has(p));
export function loadIncidents(s,data){
  const used={},memories={};
  for(const o of [...shops,laboratory])if(Number.isInteger(data?.used?.[o.id]))used[o.id]=data.used[o.id];
  for(const p of s.residents){
    const value=data?.memories?.[p.name];
    if(value==='help'||value==='scare')memories[p.name]=value;
  }
  s.junction={used,memories,bank:bounded(data?.bank,1e9),ride:bounded(data?.ride,1e6),gossip:bounded(data?.gossip,1e6),
    reports:bounded(data?.reports,1e6),outage:bounded(data?.outage,60),cooled:bounded(data?.cooled,90),
    responders:[],blasts:[],last:-10};
}
export function saveIncidents(s){
  const {used,memories,bank,ride,gossip,reports,outage,cooled}=s.junction;
  return {used,memories,bank,ride,gossip,reports,outage:Math.ceil(outage),cooled:Math.ceil(cooled)};
}
function say(s,who,line,channel='ambient'){
  if(s.chatter[channel])s.chatter.incident={who,line,channel,until:s.time+10};
}
// Give a bystander a short, reversible detour. Save the impression the
// incident made, not a temporary location off their walking route.
export function incident(s,spot,event){
  const a=s.junction;
  if(!a)return;
  const danger=event==='shot'||event==='blast';
  const locals=witnesses(s).filter(p=>distance(p,spot)<(danger?20:28)).sort((u,v)=>distance(u,spot)-distance(v,spot));
  if(event==='help'){
    for(const p of locals)a.memories[p.name]='help';
    return;
  }
  if(event==='medic')reputationChange(s,-2);
  if(event==='medic'||event==='fire'){
    if(!a.responders.some(p=>p.target===spot)){
      const fire=event==='fire';
      for(let i=0;i<8;i++){
        const x=spot.x+Math.cos(i*.785)*9,z=spot.z+Math.sin(i*.785)*9;
        if(!clearStep(s,x,z,.4))continue;
        a.responders.push({x,z,origin:{x,z},target:spot,fire,at:s.time,coat:fire?0xf2a233:0x139c99,yaw:0,stride:0});
        if(a.responders.length>6)a.responders.shift();
        break;
      }
    }
    say(s,'Dispatch',event==='fire'?'Engine 4, vehicle fire. Save the fuzzy dice if you can.':'EMS requested. Keep the road clear. Yes, that means the wolf.','scanner');
  }
  if(event==='fire')return;
  for(const p of locals){
    a.memories[p.name]='scare';
    if(p.reaction&&s.time<p.reaction.until&&(p.reaction.flee||!danger))continue;
    const record=!danger&&p===locals[0];
    p.reaction={home:p.reaction?.home??{x:p.x,z:p.z},x:spot.x,z:spot.z,until:s.time+(danger?3:6),flee:danger,record};
  }
  if(locals.length&&s.time-a.last>5){
    a.last=s.time;a.reports++;
    say(s,locals[0].name,danger?'Inside! He figured out which end fires!':'I got the whole thing on video. Except the part where I said to do it.');
  }
}
function approach(s,p,x,z,d,dt,speed){
  const dx=x-p.x,dz=z-p.z,gap=Math.hypot(dx,dz);
  if(gap<.07){p.moving=false;return true;}
  const move=Math.min(speed*dt,gap),u=p.x+dx*move/gap,v=p.z+dz*move/gap;
  p.yaw=Math.atan2(dx,dz);p.moving=clearStep(s,u,v,d);
  if(p.moving){p.x=u;p.z=v;p.stride+=move*5.1;}
  return false;
}
export function react(s,p,dt){
  const r=p.reaction;
  if(s.time>r.until){
    r.record=false;
    if(approach(s,p,r.home.x,r.home.z,.29,dt,2)||s.time>r.until+8)p.reaction=null;
    return;
  }
  const dx=p.x-r.x,dz=p.z-r.z,gap=Math.max(.01,Math.hypot(dx,dz));
  const stop=r.flee?21:r.record?6:4;
  if((gap<stop&&r.flee)||(gap>stop&&!r.flee)){
    const dir=r.flee?1:-1;
    approach(s,p,p.x+dir*dx/gap,p.z+dir*dz/gap,.32,dt,r.flee?5.3:1.85);
  }else{p.moving=false;p.yaw=Math.atan2(-dx,-dz);}
}
export function ignite(s,p){
  if(p.burning){p.burning=Math.min(p.burning,.4);return;}
  if(p.type==='cycle'||p.flight)return;
  p.damage=3;p.ridden=true;p.burning=7;
  incident(s,p,'fire');
}
export function incidentStep(s,dt){
  const a=s.junction;
  a.blasts=a.blasts.filter(p=>s.time-p.at<1.35);
  for(const key of ['outage','cooled'])a[key]=Math.max(0,a[key]-dt);
  for(const p of a.responders){
    const target=p.target;
    const done=s.time-p.at>11||p.fire&&!target.burning||!p.fire&&!s.falls?.has(target.key);
    if(done){p.gone=approach(s,p,p.origin.x,p.origin.z,.32,dt,3)||s.time-p.at>16;continue;}
    const reach=p.fire?4.2:1.6;
    const x=target.x+(p.fire?0:target.dx),z=target.z+(p.fire?0:target.dz);
    if(Math.hypot(p.x-x,p.z-z)>reach)approach(s,p,x,z,.3,dt,5);
    else{
      p.moving=false;p.yaw=Math.atan2(x-p.x,z-p.z);
      p.working=(p.working||0)+dt;
      if(p.fire&&p.working>2.4){target.burning=0;target.damage=2;s.message='Fire crew · Engine saved';s.until=s.time+2;}
      if(!p.fire&&p.working>.3)s.falls.get(target.key).treated=true;
    }
  }
  a.responders=a.responders.filter(p=>!p.gone);
  for(const p of s.sleds){
    if(!p.burning)continue;
    p.burning=Math.max(0,p.burning-dt);
    if(p.burning>0)continue;
    const blast={x:p.x,z:p.z,at:s.time};
    a.blasts.push(blast);incident(s,blast,'blast');
    parkRide(p);
    p.wrecked=true;
    for(const other of s.sleds)if(other!==p&&!other.wrecked&&distance(p,other)<6){
      other.damage=Math.min(3,other.damage+2);other.ridden=true;
      if(other.damage===3)ignite(s,other);
    }
    if(distance(s,p)<24){s.message='Engine blown · Repair to restart';s.until=s.time+2.6;}
  }
  for(const v of s.motorists)if(!v.hidden&&v.braking&&distance(v,s)<9&&s.time>(v.nextHorn??4)){
    v.nextHorn=s.time+16;v.honk=s.time+1;
    say(s,v.owner,'HONK! That’s a turn lane, not a long-term relationship.');
  }
}
export function incidentParts(s,t,person,part,sign,photo){
  const a=s.junction;
  if(!a)return;
  for(const p of a.responders)if(distance(s,p)<56)
    person(p.x,p.z,p.yaw,p.coat,p.moving?Math.sin(p.stride):0,false,1,p);
  if(!part)return;
  const active=s.sled;
  if(active?.beacons)for(const k of [-1,1]){
    const {x,z,heading}=active,r=.27+(t?.19*Math.sin(t*7)*k:0);
    part(x+k*.35*Math.cos(heading),ground(x,z)+1.662,z+k*.35*Math.sin(heading),r*2,r,r,k===1?0x31aaff:0xff2928,true,0,0,0,true);
  }
  if(active?.winch){
    const car=active.winch.car;
    for(let i=0;i<24;i++){
      const u=i/24,x=car.x+(active.x-car.x)*u,z=car.z+(active.z-car.z)*u;
      part(x,ground(x,z)+.64+u*.52,z,.128,.128,.128,0xffbe47,true);
    }
  }
  for(const p of s.residents)if(p.reaction?.record&&!p.hidden&&distance(s,p)<40){
    const x=p.x+Math.sin(p.yaw)*.39,z=p.z+Math.cos(p.yaw)*.39,y=ground(p.x,p.z);
    part(x,y+1.55,z,.165,.31,.09,0x142132,false,p.yaw);
    part(x,y+1.61,z,.08,.08,.12,0x77efff,true,p.yaw,0,0,true);
    if(!photo)sign(p.x,y+2.2,p.z,.64,.25,'REC','','board');
  }
  for(const v of s.motorists)if(v.honk>s.time&&!photo&&!v.hidden)
    sign(v.x,ground(v.x,v.z)+2.9,v.z,.86,.36,'HONK','','board');
  for(const p of s.sleds)if((p.burning||p.wrecked||p.damage>=2)&&distance(s,p)<55){
    const y=ground(p.x,p.z),h=vehicles[p.type].height;
    if(p.burning||p.wrecked)for(let i=0;i<6;i++){
      const u=(t*.85+i/6)%1;
      part(p.x+.33*Math.sin(i*11),y+h*.6+u*2.7,p.z+.36*Math.cos(i*11),.58+u,1.3,.71+u,
        !p.burning||i>3?0x393f46:i%2?0xff811c:0xffcd48,true,0,0,0,!!p.burning&&i<4);
    }
    if(!photo&&p.burning)sign(p.x,y+h+1.3,p.z,.94,.41,'FIRE','','casino');
  }
  for(const p of a.blasts){
    const u=t?(s.time-p.at)/1.35:.64;
    for(let i=0;i<10;i++){
      const d=u*(2+i*.29),r=2.15*(1-u);
      part(p.x+d*Math.sin(i*4),ground(p.x,p.z)+.7+u*(5+i*.4)*(1-u),p.z+d*Math.cos(i*4),
        r,r*1.3,r,i%2?0xe85218:0xffbd48,true,0,0,0,true);
    }
  }
}
