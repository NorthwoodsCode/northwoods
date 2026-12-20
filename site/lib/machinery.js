import * as T from '../vendor/three.module.min.js';
import {city,distance,ground,lake} from './region.js';
import {onPlate,secondPlate,online} from './relay.js';
import {glow} from './weapons.js';
import {instances} from './banks.js';

const {sin,cos,PI}=Math;
function add(parent,geometry,material,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material);
  parent.add(o);o.position.set(x,y,z);return o;
}

export function fieldRepairs(parent,maps,shards,locks){
  const brass=new T.MeshStandardMaterial({color:0xbc7941,metalness:.61,roughness:.32});
  const steel=new T.MeshStandardMaterial({color:0x485770,metalness:.46,roughness:.38,map:maps.alloy});
  const box=new T.BoxGeometry();
  const light=color=>new T.MeshBasicMaterial({color,fog:false});
  const amber=light(0xffc361),mint=light(0x76ffcc);
  function mount(p){
    const g=new T.Group();parent.add(g);g.position.set(p.x,ground(p.x,p.z),p.z);return g;
  }
  function wheel(hub,radius){
    const disc=new T.Group();hub.add(disc);
    const teeth=[],m=new T.Object3D();
    for(let i=0;i<24;i++){
      const a=i*PI/12;
      m.rotation.z=a;m.position.set(cos(a),sin(a),0);
      m.scale.set(.17,.132,.118);m.updateMatrix();teeth.push(m.matrix.clone());
    }
    for(let i=0;i<4;i++){
      m.position.set(0,0,0);m.rotation.z=i*PI/4;m.scale.set(1.92,.083,.095);
      m.updateMatrix();teeth.push(m.matrix.clone());
    }
    instances(disc,box,brass,teeth);
    add(disc,new T.TorusGeometry(.929,.086,8,56),brass);
    add(disc,new T.TorusGeometry(.65,.032,8,48),brass);
    add(disc,new T.TorusGeometry(.27,.044,8,32),brass);
    disc.scale.setScalar(radius);return disc;
  }
  const ice=mount(lake),shell=new T.Group();ice.add(shell);
  shards(shell,true);shell.scale.set(.85,.91,.85);
  const core=new T.Group();ice.add(core);
  add(core,new T.OctahedronGeometry(.29),amber);
  const cage=wheel(core,.58),shine=glow(core);
  const generator=mount(locks[1]);
  add(generator,new T.CylinderGeometry(1.1,1.22,.32,24),steel,0,.16);
  add(generator,new T.CylinderGeometry(.68,.91,2,20),steel,0,1.22);
  for(const h of [.37,.56,1.98,2.22])add(generator,new T.CylinderGeometry(.94,.94,.088,24),brass,0,h);
  for(const side of [-1,1]){
    add(generator,new T.CylinderGeometry(.132,.15,2.52,10),brass,side*.98,1.28);
    add(generator,new T.SphereGeometry(.158,12,8),amber,side*.98,2.54);
  }
  const rotor=wheel(generator,.85);rotor.position.set(0,1.29,.84);
  const jam=new T.Group();generator.add(jam);jam.position.set(0,1.21,1);jam.scale.set(.24,.36,.24);shards(jam,false);
  const eye=add(generator,new T.SphereGeometry(.185,16,12),amber,0,1.29,1);
  const flare=glow(generator);
  function pad(location,paint){
    const g=mount(location);
    add(g,new T.CylinderGeometry(1.4,1.49,.115,40),steel,0,.05);
    add(g,new T.TorusGeometry(1.34,.06,8,48),brass,0,.131).rotation.x=PI/2;
    const ring=add(g,new T.TorusGeometry(1.15,.06,8,48),paint,0,.132);
    ring.rotation.x=PI/2;
    const mark=add(g,new T.SphereGeometry(.36,16,8),paint,0,.117,.25);
    mark.scale.set(1.33,.069,.94);
    for(let i=0;i<4;i++){
      const toe=add(g,new T.SphereGeometry(.134,12,8),paint,(i-1.5)*.3,.123,Math.abs(i-1.5)*.185-.52);
      toe.scale.set(.85,.15,1.39);
    }
    return (pressed,visible)=>{
      g.visible=visible;g.position.y=ground(location.x,location.z)-(pressed?.048:0);
      paint.color.setHex(pressed?0x76ffcc:location===city?0xffb74c:0xc1e8ff);
    };
  }
  const left=pad(city,light(0xffb74c)),right=pad(secondPlate,light(0xc1e8ff));
  return (s,t)=>{
    ice.visible=!s.relay.lake&&distance(s,lake)<85;
    if(ice.visible){
      shell.visible=!s.locks[0].broken;
      core.position.y=1.18+.097*sin(t*2);
      cage.rotation.set(.18*cos(t),.54*sin(t),t*.54);
      shine(0,0,0,2.4,online(s)?0xff9e32:0x6ad6ff,1.54);
    }
    const near=distance(s,city)<74;
    generator.visible=near;
    const on=s.relay.city;
    left(on||onPlate(s,city),near);right(on||onPlate(s.companion,secondPlate),near);
    if(near){
      eye.material=on?mint:amber;jam.visible=!s.locks[1].broken;
      rotor.rotation.z=on?t:0;
      flare(0,1.3,1.16,on?3:1.9,on?0x40ffad:0xff9922,.98);
    }
  };
}
