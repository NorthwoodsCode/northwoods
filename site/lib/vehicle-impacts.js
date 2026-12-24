import {reputationChange} from './reputation.js';
import {incident} from './incidents.js';
import {distance,ground} from './region.js';
import {vehicles} from './fleet.js';
import {moveSolid} from './navigation.js';
import {parkRide} from './snowmobile.js';
import {remember} from './chatter.js';
import {dent} from './stunts.js';

const {sin,cos,min,max,abs,hypot,exp}=Math;
// Relative mass for arcade impacts. The blade and the load count too.
const mass={sled:.45,atv:.55,utv:.85,boat:1.2,sedan:1.45,suv:1.9,pickup:2.25,plow:3.3,semi:5};
const weight=v=>vehicles[v.type].mass??mass[v.role==='plow'?'plow':v.type]+(v.role==='logs'?.6:0);

// Only the driver's intended move may impart an impulse. Camera, steering
// retries, safe parking and respawn probes all remain read-only.
export function bump(s,v,dx,dz){
  const p=s.sled,d=hypot(dx,dz);
  if(!v||!d||p.pace<1.2||v.shove?.at>s.time-.25)return false;
  const x=dx/d,z=dz/d;
  if((v.x-p.x)*x+(v.z-p.z)*z<=0)return false;
  const share=weight(p)/(weight(p)+weight(v));
  const speed=p.pace,sign=Math.sign(p.speed);
  const kick=min(19,speed*(.34+1.2*share));
  if(v.type!=='train')startShove(s,v,x*kick,z*kick);
  if(speed>13){
    dent(s,p,1);
    if(v.owner||v.source)reputationChange(s,-1);
  }
  if(speed>2.5){remember(s,'crash');incident(s,v,'crash');}
  parkRide(p);
  p.speed=-sign*min(5,speed*(1-share)*.45);
  p.pace=abs(p.speed);
  p.compression=.15;
  return true;
}

export function startShove(s,v,vx,vz){
  const origin=v.shove??v;
  v.shove={x:origin.x,z:origin.z,at:s.time,vx,vz};
  (s.shoves??=new Set()).add(v);
  v.speed=v.pace=0;
  v.braking=true;
}

export function stopShove(s,v){
  if(!v.shove)return;
  // A takeover keeps the impacted pose for Timber and the route for the AI.
  if(v.owner){v.x=v.shove.x;v.z=v.shove.z;}
  v.shove=null;v.braking=false;
  s.shoves.delete(v);
}

function touchesPlayer(s,v,x,z){
  if(distance(s,{x,z})>8||s.sled?.flight)return false;
  const a=vehicles[v.role==='plow'?'plow':v.type],p=s.sled,b=p&&vehicles[p.type];
  for(const d of a.offsets){
    const u=x+sin(v.heading)*d-s.x,w=z-cos(v.heading)*d-s.z;
    if(!p){if(hypot(u,w)<a.radius+.63)return true;continue;}
    for(const k of b.offsets){
      if(hypot(u-sin(p.heading)*k,w+cos(p.heading)*k)<a.radius+b.radius+.1)return true;
    }
  }
  return false;
}

export function slideVehicles(s,dt,canMove){
  if(!s.shoves?.size)return;
  for(const v of s.shoves){
    const q=v.shove;
    let dx=q.vx*dt,dz=q.vz*dt;
    if(hypot(q.vx,q.vz)<.35){
      if(!v.owner){stopShove(s,v);continue;}
      // Wait, then ease back to the interrupted route. Never pull through
      // Timber if he has stopped in the lane.
      if(s.time-q.at<1.7)continue;
      const gap=distance(q,v);
      if(gap<.01){stopShove(s,v);continue;}
      if(distance(v,s)>105){
        if(!s.sleds.some(o=>distance(o,q)<6))stopShove(s,v);
        continue;
      }
      const step=min(1,dt*3/gap);
      dx=(q.x-v.x)*step;dz=(q.z-v.z)*step;
    }
    const x=v.x+dx,z=v.z+dz;
    const closing=(s.x-v.x)*dx+(s.z-v.z)*dz>0;
    if((closing&&touchesPlayer(s,v,x,z))||!canMove(s,v,x,z)){
      const speed=hypot(q.vx,q.vz);
      if(speed>3){
        for(const other of [...s.sleds,...s.motorists]){
          if(other===s.sled||other===v||other.hidden||other.shove||other.type==='train')continue;
          const u=other.x-x,w=other.z-z;
          if(u*q.vx+w*q.vz<=0||hypot(u,w)>vehicles[v.type].tail+vehicles[other.type].tail+.4)continue;
          const touch=vehicles[v.type].offsets.some(i=>vehicles[other.type].offsets.some(j=>
            hypot(u+sin(other.heading)*j-sin(v.heading)*i,w-cos(other.heading)*j+cos(v.heading)*i)
              <vehicles[v.type].radius+vehicles[other.type].radius+.23));
          if(touch){
            const scale=.88*weight(v)/(weight(v)+weight(other));
            startShove(s,other,q.vx*scale,q.vz*scale);break;
          }
        }
      }
      q.vx=q.vz=0;
      continue;
    }
    v.x=x;v.z=z;
    const drag=exp(-dt*3.1);
    q.vx*=drag;q.vz*=drag;
    if(!v.owner){
      v.ridden=true;
      for(const o of s.footprints.get(v)??[])moveSolid(s,o,o.x+dx,o.z+dz,ground(o.x+dx,o.z+dz));
    }
  }
}
