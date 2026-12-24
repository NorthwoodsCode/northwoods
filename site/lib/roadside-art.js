import * as T from '../vendor/three.module.min.js';
import {ground,distance} from './region.js';
import {snowSections,snowParts} from './snow-jobs.js';
import {rescueBody} from './service-art.js';
import {services} from './town-life.js';
import {fragments} from './roadside.js';

const iron=0x203344,snow=0xe3f4ff,orange=0xff7923;
export function trafficKit(kit,sled,role,type){
  const {part,box,ball,lamp}=kit;
  const jacket=0x178d9c,service=services[role];
  const blade=role==='plow'?new T.Group():null;
  if(role==='rider'){
    part(0,1.33,-.29,.66,.97,.52,jacket,0,ball,undefined,.23);
    part(0,1.81,-.15,.46,.49,.48,iron,0,ball);
    part(0,1.86,-.12,.47,.12,.48,orange,0,ball);
    part(0,1.79,-.005,.41,.19,.27,0x8ddce9,0,ball);
    for(const side of [-1,1]){
      part(.31*side,1.46,-.14,.19,.54,.24,jacket,side*.11,box,undefined,-.45);
      part(.37*side,1.35,.16,.18,.19,.51,jacket,0,box);
      part(.39*side,1.32,.38,.2,.19,.22,iron,0,ball);
      part(.42*side,1,-.24,.2,.26,.56,iron,0,box);
      part(.48*side,.84,-.06,.2,.52,.24,iron,0,box,undefined,.38);
      part(.49*side,.64,-.05,.22,.16,.42,0x141c26,0,box);
    }
  }else if(role==='logs'){
    const rig=type==='semi',lift=rig?.32:0,center=rig?-1.96:-1.49,length=rig?2.14:1.62;
    const log=new T.CylinderGeometry(.5,.5,1,9).rotateX(Math.PI/2);
    for(let i=0;i<3;i++)for(let j=0;j<4-i;j++){
      const x=(j-1.5+i*.5)*.41,y=1.29+i*.36;
      part(x,y+lift,center,.39,.39,length,0x67371b,0,log);
      part(x,y+lift,center,.34,.34,length+.02,0xe6af6f,0,log);
    }
    for(const z of rig?[-2.68,-1.22]:[-2,-1]){
      for(const side of [-1,1])part(side*.65,1.72+lift,z,.06,1.16,.1,orange,-.54*side);
      part(0,2.21+lift,z,.76,.07,.1,orange);
    }
  }else if(role==='plow'){
    part(0,.53,2.61,.58,.24,.54,iron);
    part(0,.59,2.93,2.53,.94,.21,orange,0,box,undefined,-.22,.09);
    part(0,.14,3.05,2.55,.15,.18,iron,0,box,undefined,0,.09);
    for(const side of [-1,1]){
      part(1.17*side,1.16,2.85-side*.1,.06,.67,.07,iron);
      part(1.17*side,1.48,2.85-side*.1,.095,.22,.095,orange,0,box,lamp);
    }
    for(let i=-2;i<=2;i++)part(i*.426,.636,2.794-i*.037,.096,.849,.121,iron,0,box,undefined,-.22,.09);
    kit.build(blade);sled.add(blade);
    part(0,2.09,.16,1.44,.1,.32,iron);
    part(0,2.2,.16,1.34,.14,.28,0xffad1f,0,box,lamp);
  }else if(service)rescueBody(role,(x,y,z,w,h,d,color,lit)=>part(x,y,z,w,h,d,color,0,box,lit?lamp:kit.solid));
  kit.build(sled);
  if(service){
    const bars=[-1,1].map(side=>kit.halo(side*.52,2.24,.22,2.95,side===1?service.light:0xff3020));
    sled.add(...bars);
    return (p,reduce,t)=>bars.forEach((light,i)=>{light.material.opacity=reduce?.58:.49+(i?1:-1)*.43*Math.sin(t*9);});
  }
  const glow=kit.halo(0,role==='plow'?2.22:2.06,.17,2.5,0xff8d20);
  sled.add(glow);
  return (p,reduce,t)=>{
    if(blade)blade.position.y=p.type==='plow'&&!p.blade?.54:0;
    glow.visible=role==='plow'||!!p.call?.active;
    glow.material.opacity=reduce?.55:.55+.39*Math.sin(t*5);
  };
}

function buildProp(kit,target,type){
  const {part,box}=kit;
  if(type==='ice'){
    const crystal=new T.OctahedronGeometry(.5);
    for(let i=-2;i<=2;i++){
      const h=1.9-.29*Math.abs(i);
      part(i*.31,h*.41,.21*Math.sin(i*4),.95,h*1.23,1.17,i%2?0x65cde9:0xa7eeff,-i*.18,crystal);
    }
  }else if(type==='barrier'){
    for(const side of [-1,1]){
      part(side*.71,.48,0,.12,.98,.15,iron);
      part(side*.71,.08,0,.25,.16,.83,iron);
    }
    part(0,.91,0,2.16,.44,.14,snow);
    for(let i=-2;i<=2;i++)part(i*.41,.91,0,.21,.44,.16,orange,-.42);
    part(0,1.16,0,2.22,.09,.23,snow,0,box);
  }else{
    part(0,.65,0,1.21,1.26,1.21,0x995028);
    for(const side of [-1,1]){
      for(const end of [-1,1])part(.56*side,.65,.56*end,.16,1.27,.16,0xe19b52);
      for(const y of [.11,1.14]){
        part(0,y,.62*side,1.26,.14,.08,0xdba261);
        part(.62*side,y,0,.08,.14,1.26,0xdba261);
      }
      part(0,.62,.62*side,.13,1.29,.08,0xe3ab65,.81);
      part(.62*side,.62,0,.08,1.29,.13,0xe3ab65,0,box,undefined,.81);
      part(.635*side,.87,0,.06,.22,.29,orange);
    }
    part(0,1.3,0,1.31,.12,1.32,snow,0,box);
  }
  kit.build(target);
}
export function roadsideArt(group,kit){
  const scenery=[],badges=[];
  const banks=new T.InstancedMesh(kit.cube,kit.solid,48*8+96*3);
  banks.frustumCulled=false;group.add(banks);
  function section(o,kind){
    const f=Math.sin(o.heading),g=Math.cos(o.heading);
    snowParts(kind,(side,y,along,w,h,d,paint)=>{
      const x=o.x+side*g+along*f,z=o.z+side*f-along*g;
      const a=ground(x+f*d/2,z-g*d/2),b=ground(x-f*d/2,z+g*d/2);
      pose.position.set(x,(a+b)/2+y,z);pose.scale.set(w,h,d);
      pose.rotation.set(-Math.atan2(a-b,d),Math.PI-o.heading,0,'YXZ');pose.updateMatrix();
      banks.setMatrixAt(banks.count,pose.matrix);banks.setColorAt(banks.count++,color.setHex(paint));
    });
  }
  const mark=kit.texture(128,128,c=>{
    c.fillStyle='#172838';c.beginPath();c.arc(64,64,61,0,Math.PI*2);c.fill();
    c.fillStyle='#ffba4b';c.beginPath();c.arc(64,64,52,0,Math.PI*2);c.fill();
    c.fillStyle='#152335';c.fillRect(56,27,16,45);c.fillRect(56,82,16,15);
  });
  const material=new T.SpriteMaterial({map:mark});
  const chips=new T.InstancedMesh(kit.cube,kit.solid,96);
  chips.frustumCulled=false;group.add(chips);
  const pose=new T.Object3D(),color=new T.Color();
  function chip(x,z,lift,angle,paint){
    pose.position.set(x,ground(x,z)+lift,z);pose.rotation.set(angle,angle*2,.7);
    pose.scale.set(.12,.11,.43);pose.updateMatrix();
    chips.setMatrixAt(chips.count,pose.matrix);chips.setColorAt(chips.count++,color.setHex(paint));
  }
  return (s,reduce,photo)=>{
    banks.count=0;snowSections(s,section);banks.visible=banks.count>0;
    if(banks.visible)banks.instanceMatrix.needsUpdate=banks.instanceColor.needsUpdate=true;
    for(const node of scenery)node.visible=false;
    for(const o of s.scenery){
      if(o.junction||o.broken||distance(s,o)>73)continue;
      let node=scenery.find(n=>!n.visible&&n.name===o.smash);
      if(!node){
        node=new T.Group();node.name=o.smash;
        buildProp(kit,node,o.smash);group.add(node);scenery.push(node);
      }
      node.position.set(o.x,o.y,o.z);node.visible=true;
    }
    for(const b of badges)b.visible=false;
    if(!photo)for(const c of s.calls){
      if(!c.active||distance(s,c)>65)continue;
      let b=badges.find(b=>!b.visible);
      if(!b){b=new T.Sprite(material);group.add(b);badges.push(b);}
      b.visible=true;b.position.set(c.x,ground(c.x,c.z)+3.32,c.z);
      b.scale.setScalar(Math.max(.84,distance(s,c)*.044));
    }
    chips.count=0;
    if(!reduce)fragments(s,chip);
    chips.visible=chips.count>0;
    if(chips.visible)chips.instanceMatrix.needsUpdate=chips.instanceColor.needsUpdate=true;
  };
}
