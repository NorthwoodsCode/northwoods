import * as T from '../vendor/three.module.min.js';
import {distance,ground} from './region.js';
import {campCenter} from './roads.js';
import {campBuildings,hunterPosition,hunters} from './deer-camp.js';
import {glow} from './weapons.js';

// Soft contact shadows on the graded clearing, with one shared draw for
// the moving feet, posts and buildings. No global shadow pass.
export function campLight(parent,textures){
  const group=new T.Group();
  parent.add(group);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,'white');gradient.addColorStop(.46,'#ffffff9c');gradient.addColorStop(1,'#ffffff00');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const map=new T.CanvasTexture(canvas);
  textures.push(map);
  const groundPlane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new T.MeshBasicMaterial({map,color:0x071125,transparent:true,opacity:.65,depthWrite:false});
  const shadows=new T.InstancedMesh(groundPlane,material,32);
  shadows.frustumCulled=false;group.add(shadows);
  const pool=new T.Mesh(groundPlane,new T.MeshBasicMaterial({map,color:0xff8c24,transparent:true,
    blending:T.AdditiveBlending,depthWrite:false}));
  const {fire,lodge}=campBuildings,y=ground(fire.x,fire.z);
  pool.position.set(fire.x,y+.055,fire.z);pool.scale.set(6,1,5);
  group.add(pool);
  const flicker=glow(group);
  const smoke=Array.from({length:10},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map,color:0xaabcce,transparent:true,depthWrite:false}));
    group.add(puff);return puff;
  });
  const pose=new T.Object3D();
  function shadow(x,z,w,d,yaw=0){
    pose.position.set(x,y+.041,z);pose.scale.set(w,1,d);pose.rotation.y=yaw;pose.updateMatrix();
    shadows.setMatrixAt(shadows.count++,pose.matrix);
  }
  return (s,t)=>{
    group.visible=distance(s,campCenter)<66;
    if(!group.visible)return;
    shadows.count=0;
    for(const p of Object.values(campBuildings))shadow(p.x,p.z,2.8*p.w+.88,2.85*p.d+.91);
    for(const key in hunters){
      if(key==='dale'||s.falls?.has(hunters[key]))continue;
      const p=hunterPosition(s,key,t);
      shadow(p.x,p.z,1.45,.92);shadow(p.x+.27,p.z+.35,1.12,2.26,.58);
    }
    for(const p of [campBuildings.west,campBuildings.east]){
      for(const k of [-1,1])for(const j of [-1,1])shadow(p.x+k*1.22,p.z+j*1.18,.82,.88);
    }
    shadow(fire.x-2.84,fire.z+1.31,2.15,1.42);
    shadows.instanceMatrix.needsUpdate=true;
    const intensity=.95+.11*Math.sin(t*9)+.065*Math.sin(t*15);
    pool.material.opacity=.41*intensity;
    flicker(fire.x,y+.76,fire.z,1.75,0xff8c36,intensity*1.25,1.18);
    for(const [i,puff] of smoke.entries()){
      const u=(t*.167+i/smoke.length)%1;
      puff.position.set(lodge.x+2.82+u*u*3.3+u*.27*Math.sin(i*4),y+6.03+u*4.7,lodge.z-1+u*.51*Math.cos(i*6));
      puff.scale.setScalar(.86+2.15*u);
      puff.material.opacity=.53*(1-u);
    }
  };
}
