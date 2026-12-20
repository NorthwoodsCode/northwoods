import * as T from '../vendor/three.module.min.js';
import {ground,shoreDistance} from './region.js';
import {seedStream} from './seed.js';

// Ballistic flecks stay in world space as the wolf moves away. Recycle a
// fixed pool so a long downhill sprint cannot grow the particle count.
export function looseSnow(group){
  const flakes=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:0xc9ecff,transparent:true,opacity:.74,depthWrite:false}),96);
  flakes.frustumCulled=false;group.add(flakes);
  const m=new T.Object3D(),random=seedStream(417);
  const pool=Array.from({length:96},()=>({at:-1}));
  let owner,lastStep,landed,fracture,shake,index=0;
  function emit(s,p,count,force){
    const side=lastStep%2?.24:-.24;
    const x=p.x+(p===s?side*Math.cos(s.heading)-.57*Math.sin(s.heading):0);
    const z=p.z+(p===s?side*Math.sin(s.heading)+.57*Math.cos(s.heading):0);
    const y=ground(x,z)+.065;
    for(let i=0;i<count;i++){
      const f=pool[index++%pool.length],angle=random()*6.28,v=force*(.6+random()*2.1);
      f.x=x;f.y=y;f.z=z;f.at=s.time;f.size=(.014+random()*.036)*force;
      f.vx=v*Math.cos(angle)-.13*s.vx;f.vz=v*Math.sin(angle)-.13*s.vz;
      f.vy=(.68+random()*2.6)*force;f.floor=y-.1;
      if(p.h){
        f.x+=Math.cos(angle)*v;f.z+=Math.sin(angle)*v;
        f.y+=.8+random()*Math.min(3,p.h*.43);f.vy=-random();
      }
    }
  }
  return (s,reduce)=>{
    if(owner!==s){
      owner=s;lastStep=-1;landed=s.landed;fracture=null;
      for(const f of pool)f.at=-1;
    }
    flakes.count=0;
    if(reduce)return;
    if(s.shake&&s.shake!==shake){shake=s.shake;emit(s,shake,68,.87);}
    if(s.landed!==landed){landed=s.landed;emit(s,s,28,1.15);}
    if(s.fracture&&s.fracture!==fracture){fracture=s.fracture;emit(s,fracture,42,1.55);}
    const step=Math.floor(s.phase/Math.PI);
    if(!s.lift&&s.pace>3.1&&step!==lastStep){
      lastStep=step;
      emit(s,s,s.pace>7?11:5,(shoreDistance(s.x,s.z)<0?.52:.71)+s.skid*.82);
    }
    for(const f of pool){
      const age=s.time-f.at;
      if(age>.65)continue;
      const y=f.y+(f.vy-age*7.5)*age;
      if(y<f.floor)continue;
      m.position.set(f.x+age*f.vx,y,f.z+age*f.vz);
      m.rotation.set(age*4,index+age*6,age*3);
      m.scale.setScalar(f.size*(1-age/.65));m.updateMatrix();flakes.setMatrixAt(flakes.count++,m.matrix);
    }
    flakes.instanceMatrix.needsUpdate=true;
  };
}
