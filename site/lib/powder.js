import * as T from '../vendor/three.module.min.js';
import {ground,shoreDistance} from './region.js';
import {seedStream} from './seed.js';

// The gait solver counts strides separately for each limb. Project the
// weight-bearing part of the step once, even when a photo holds the pose.
export function pawContacts(){
  const steps=[],landings=[];
  let owner;
  return (s,limbs,paws)=>{
    landings.length=0;
    if(owner!==s||s.sled||s.lift||s.pace<.2){steps.length=0;owner=s;}
    if(s.sled||s.lift||s.pace<.2)return landings;
    for(const [i,leg] of limbs.entries()){
      const point=paws[i];
      if(!leg.planted||point.z<.5||steps[i]===leg.contact)continue;
      steps[i]=leg.contact;
      // The lake shader packs the horizontal coordinates into xy, and
      // the contact weight into z. Never retain its mutable vectors.
      landings.push({x:point.x,z:point.y,front:leg.front,side:leg.s});
    }
    return landings;
  };
}

// Ballistic flecks stay in world space as the wolf moves away. Recycle a
// fixed pool so a long downhill sprint cannot grow the particle count.
export function looseSnow(group){
  const flakes=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:0xc9ecff,transparent:true,opacity:.74,depthWrite:false}),96);
  flakes.frustumCulled=false;group.add(flakes);
  const m=new T.Object3D(),random=seedStream(417);
  const pool=Array.from({length:96},()=>({at:-1}));
  let owner,landed,fracture,shake,flush,index=0;
  function emit(s,p,count,force){
    const {x,z}=p;
    const y=ground(x,z)+.065;
    for(let i=0;i<count;i++){
      const f=pool[index++%pool.length],angle=random()*6.28,v=force*(.6+random()*2.1);
      f.x=x;f.y=y;f.z=z;f.at=s.time;f.size=(.014+random()*.036)*force;
      f.vx=v*Math.cos(angle)-.13*s.vx;f.vz=v*Math.sin(angle)-.13*s.vz;
      if(p.side){
        // Forepaws push crust aside. The hind paws kick it back.
        const back=p.front?.35:1.28,side=p.side*(.46+random());
        f.vx+=force*(side*Math.cos(s.heading)-back*Math.sin(s.heading));
        f.vz+=force*(side*Math.sin(s.heading)+back*Math.cos(s.heading));
      }
      f.vy=(.68+random()*2.6)*force;f.floor=y-.1;
      if(p.h){
        f.x+=Math.cos(angle)*v;f.z+=Math.sin(angle)*v;
        f.y+=.8+random()*Math.min(3,p.h*.43);f.vy=-random();
      }
    }
  }
  return (s,reduce,prints=[])=>{
    if(owner!==s){
      owner=s;landed=s.landed;fracture=null;
      for(const f of pool)f.at=-1;
    }
    flakes.count=0;
    if(reduce)return;
    flakes.material.color.setHex(s.season?0xa77b46:0xc9ecff);
    if(s.flush&&s.flush!==flush){flush=s.flush;emit(s,flush,42,1.1);}
    if(s.shake&&s.shake!==shake){shake=s.shake;emit(s,shake,68,.87);}
    if(!s.sled&&s.landed!==landed){landed=s.landed;emit(s,s,28,1.15);}
    if(s.fracture&&s.fracture!==fracture){fracture=s.fracture;emit(s,fracture,42,1.55);}
    if(!s.sled&&!s.lift&&s.pace>2.4&&(!s.season||s.season===3)){
      for(const p of prints){
        const ice=shoreDistance(p.x,p.z)<0;
        if(ice&&s.season)continue;
        const force=(ice?.3:.47)+Math.min(.38,s.pace*.035)+s.skid*.62;
        emit(s,p,p.front?2:s.pace>7?9:4,force);
      }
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

// One instanced draw per mist source. The shader reads radius and opacity
// from the scale, keeping the billboard facing the reflection camera too.
function mistBatch(group,count){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      varying float opacity;
      void main(){
        st=position.xy;
        vec4 center=modelViewMatrix*instanceMatrix[3];
        center.xy+=st*instanceMatrix[0].x;
        opacity=instanceMatrix[1].y;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float opacity;
      void main(){
        float soft=max(0.,1.-dot(st,st));
        gl_FragColor=vec4(.78,.891,.965,soft*soft*opacity);
      }`
  });
  const mist=new T.InstancedMesh(new T.PlaneGeometry(2,2),material,count);
  mist.frustumCulled=false;mist.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mist);
  return mist;
}

export function stoveSmoke(group,stacks){
  const count=16,mist=mistBatch(group,count*stacks.length),matrix=new T.Matrix4();
  return (s,t)=>{
    mist.visible=t>0;
    if(!mist.visible)return;
    // Age is derived from simulation time, so photos and pauses hold the plume.
    const breeze=1.9+6*s.sky.storm;
    stacks.forEach(({x,y,z},i)=>{
      for(let j=0;j<count;j++){
        const age=(t*.23+i*.37+j/count)%1;
        const curl=age*Math.sin(12*age-t*1.5+i);
        matrix.makeScale(.18+age*1.29,.29*(1-age)**2,1);
        matrix.setPosition(x+breeze*age*age+.42*curl,y+4.4*age+.18*curl,z+.39*curl);
        mist.setMatrixAt(i*count+j,matrix);
      }
    });
    mist.instanceMatrix.needsUpdate=true;
  };
}

// Record the muzzle in world space so a puff stays behind during a turn.
export function winterBreath(group){
  const mist=mistBatch(group,32);
  const pool=Array.from({length:mist.count},()=>({at:-2,p:new T.Vector3(),v:new T.Vector3()}));
  const matrix=new T.Matrix4(),last=[-1,-1];
  let owner,index=0;
  function breathe(s,p,rig,i){
    if(!rig.root.visible||s.time-last[i]<.075)return;
    const fatigue=1-(p.stamina??1);
    const effort=Math.min(1,fatigue+p.pace*.084);
    const blowing=Math.sin(2.03*s.time+.86*i)>.6||effort>.35&&Math.sin(9*s.time)>.36||
      s.time-p.howl<1.3;
    if(!blowing)return;
    last[i]=s.time;
    const f=pool[index++%pool.length];
    f.at=s.time;f.alpha=.094+.087*effort;
    rig.breath.getWorldPosition(f.p);
    f.v.set(1,0,0).transformDirection(rig.jaw.matrixWorld);
    f.p.addScaledVector(f.v,.096);
    f.v.multiplyScalar(.82+.33*effort);
    f.v.y+=.22+.074*Math.cos(index*1.45);
    f.v.x+=.35*(p.vx??0)+.11*Math.sin(index);
    f.v.z+=.35*(p.vz??0)+.11*Math.cos(index);
  }
  return (s,wolf,friend,reduce)=>{
    mist.count=0;
    if(owner!==s||reduce){
      owner=s;last.fill(-1);
      for(const f of pool)f.at=-2;
    }
    if(reduce)return;
    breathe(s,s,wolf,0);
    if(s.stage>0)breathe(s,s.companion,friend,1);
    const wind=s.sky.sheltered?.055:.27+.61*s.sky.storm;
    for(const f of pool){
      const age=s.time-f.at;
      if(age<0||age>=1)continue;
      const r=.061+.305*age,opacity=f.alpha*(1-age)*Math.min(1,age*12);
      matrix.makeScale(r,opacity,1);
      matrix.setPosition(f.p.x+age*(f.v.x+wind*age),f.p.y+age*(f.v.y+.156*age),f.p.z+f.v.z*age);
      mist.setMatrixAt(mist.count++,matrix);
    }
    if(mist.count)mist.instanceMatrix.needsUpdate=true;
  };
}
