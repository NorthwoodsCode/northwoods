import {ground,distance} from './region.js';
import {clearStep} from './navigation.js';

// The marker is locked to the ground when the enemy winds up. Both renderers
// and the hit test use this exact footprint, even if Timber changes direction.
export const opponent=s=>s.boss?.hp?s.boss:!s.boss&&s.mission?.enemy&&distance(s,s.mission)<32?s.mission:null;
// The two ceramic stacks are sacrificial cover for a jet or a charge.
// A checkpoint remembers broken stacks until the next fight.
export function cover(b,mask=0){
  b.stacks=[-1,1].map((side,i)=>({x:b.x+side*5,z:b.z+4,broken:!!(mask&(1<<i))}));
}
export function warning(s){
  const b=opponent(s);
  if(!b)return '';
  if(b.attack?.cover&&distance(b,s)>b.attack.length)return 'Cover will break';
  if(b.attack)return b.attack.label+' · Dodge';
  if(b.wave&&b.pulse)return 'Jump the ring';
  return b.exposed>s.time?'Exposed · Fire now':'Dodge or jump';
}
export function evade(s){
  if(!opponent(s)||s.lift||s.vertical||s.recover>s.time)return '';
  if(s.stamina<.16)return 'Recover stamina';
  s.stamina-=.16;s.recover=s.time+(s.outfit.charm?.625:1.25);s.dash=s.time+.31;
  s.evading=true;
  return 'Sidestep';
}
export function strike(s,b){
  if(s.dash>s.time||s.lift>.45){
    b.exposed=s.time+1.3;
    return s.dash>s.time?'Clean dodge · Counter now':'Clean jump · Counter now';
  }
  s.impact=1;s.hurt=s.time;s.stamina=Math.max(0,s.stamina-.38);
  if(s.pack.survival){
    s.pack.warmth=Math.max(0,s.pack.warmth-.1);
    if(!s.outfit.heatLeft)s.outfit.bruise=75;
  }
  s.vx*=.25;s.vz*=.25;
  if(s.stamina<=0)s.tired=true;
  return 'Hit · Dodge the next attack';
}
function lock(s,b,kind,range){
  const d=distance(s,b),len=Math.min(range,d);
  const dx=d?(s.x-b.x)/d:0,dz=d?(s.z-b.z)/d:1;
  const line=kind==='Steam jet'||kind==='Charge';
  b.attack={label:kind,x:b.x+len*dx,z:b.z+len*dz,ox:b.x,oz:b.z,dx,dz,
    line,length:range,r:line?1.55:kind==='Pounce'?1.85:2.6,at:s.time+(b.enemy?.88:1.14)};
  if(line&&b.stacks){
    const a=b.attack;
    for(const p of b.stacks){
      const x=p.x-b.x,z=p.z-b.z,l=x*dx+z*dz;
      if(p.broken||l<=0||l>=a.length||Math.abs(x*dz-z*dx)>.95)continue;
      a.length=l;a.cover=p;
    }
  }
  b.heading=Math.atan2(dx,-dz);
  return b.attack.cover?'Steam stack in the line of fire':kind+' · Dodge the marked snow';
}
// A pounce or charge follows the committed direction. Stop before a
// trunk, a wall or Timber's body so the reticle never crosses the target.
function rush(s,b,a,dt){
  const left=a.at-s.time;
  const cat=a.label==='Pounce';
  if((!cat&&a.label!=='Charge')||left>.33||left<=0)return;
  const length=Math.min(Math.hypot(a.x-a.ox,a.z-a.oz)-2.7,a.length-b.r-.8,cat?3:4.5);
  if(length<=0)return;
  const v=length*Math.sin(Math.PI*left/.33)*Math.PI/.66;
  const x=b.x+a.dx*v*dt,z=b.z+a.dz*v*dt;
  if(!clearStep(s,x,z,b.r)||distance(s,{x,z})<b.r+.92)return;
  b.x=x;b.z=z;b.y=ground(x,z);b.pace=v;b.phase=(b.phase??0)+dt*v*3;
}
function resolve(s,b,dt){
  rush(s,b,b.attack,dt);
  const a=b.attack;
  if(s.time<a.at)return '';
  b.attack=null;b.pace=0;
  const x=s.x-a.ox,z=s.z-a.oz,along=x*a.dx+z*a.dz;
  const hit=a.line?along>=0&&along<=a.length&&Math.abs(x*a.dz-z*a.dx)<a.r:distance(a,s)<=a.r;
  if(a.cover)a.cover.broken=true;
  const p=a.cover??a;
  s.burst={x:p.x,z:p.z,time:s.time,metal:!!a.cover};
  if(hit)return strike(s,b);
  b.exposed=s.time+1.3;
  return a.cover?'Cover shattered · Counter now':'Missed · Counter now';
}
export function bossAttack(s,b,dt){
  if(b.attack)return resolve(s,b,dt);
  const rail=b.type==='warden';
  b.heading=Math.atan2(s.x-b.x,b.z-s.z);
  b.cool-=dt;
  if(b.wave>0){
    b.wave+=dt*(8+(3-b.hp)*1.5);
    if(b.wave>(rail?14:32)){b.wave=0;b.pulse=false;}
    if(b.pulse&&b.wave>=distance(s,b)){
      b.pulse=false;
      return strike(s,b);
    }
  }
  if(b.cool>0)return '';
  b.cool=rail?2.25:2.35+.42*b.hp;
  b.round=(b.round??0)+1;
  b.wave=0;b.pulse=false;
  if(rail&&(b.hp===1||b.round%2===0))return lock(s,b,'Steam jet',25);
  if(!rail&&b.hp<=2&&b.round%2===1)return lock(s,b,b.hp===1?'Charge':'Furnace blast',23);
  b.wave=.1;b.pulse=true;
  return 'Jump the ring';
}

export function hunt(s,m,dt,d){
  if(m.attack)return resolve(s,m,dt);
  const gun=m.type==='sentry',cat=m.type==='lynx',range=gun?18:cat?7:11;
  m.cool-=dt;
  if(d<=range&&m.cool<=0){
    m.cool=gun?3.3:cat?2.6:3.5;
    return lock(s,m,gun?'Steam jet':cat?'Pounce':'Charge',range);
  }
  // Sentries keep a firing distance, lynxes circle toward a flank, elk close head on.
  const speed=gun?(d<5?-1.5:d<13?0:2.5):d<2?0:cat?4.8:3.8;
  const angle=Math.atan2(s.x-m.x,m.z-s.z);
  m.heading=angle;m.pace=0;
  if(!speed||m.hit>s.time)return '';
  const arc=cat&&d<16?.73*Math.sin(s.time*1.8):0;
  for(const offset of [arc,.72,-.72,1.42,-1.42]){
    const a=angle+offset,x=m.x+dt*speed*Math.sin(a),z=m.z-dt*speed*Math.cos(a);
    if(!clearStep(s,x,z,.76))continue;
    Object.assign(m,{x,z,y:ground(x,z),pace:Math.abs(speed),phase:(m.phase??0)+dt*Math.abs(speed)*3.8});
    break;
  }
  return '';
}

// Shared outline and centre strip of the hazard, draped over uneven snow.
export function hazard(a,i,n,edge=1){
  const t=i/n;
  if(!a.line){
    const angle=t*Math.PI*2;
    return [a.x+Math.cos(angle)*a.r*edge,a.z+Math.sin(angle)*a.r*edge];
  }
  return [a.ox+a.dx*a.length*t+a.dz*a.r*edge,a.oz+a.dz*a.length*t-a.dx*a.r*edge];
}
