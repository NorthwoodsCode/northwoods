import * as T from '../vendor/three.module.min.js';
import {crossings} from './mechanics.js';
import {ease,gallopRate} from './motion.js';
import {createWolf} from './wolf.js';
import {stoneAndSnow} from './banks.js';

export function obstacles(track,maps,light){
  const bark=stoneAndSnow(maps,light,'wood');
  const snow=new T.MeshStandardMaterial({map:maps.lake,color:0xbad8e8,emissive:0x455569,roughness:.76});
  const slab=new T.MeshStandardMaterial({color:0x86c2d5,emissive:0x26435a,map:maps.lake,roughness:.25,flatShading:true});
  const water=new T.ShaderMaterial({
    uniforms:{ice:{value:maps.lake}},
    vertexShader:`
      varying vec3 p;
      void main(){
        vec4 v=modelMatrix*vec4(position,1.);
        p=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D ice;
      void main(){
        vec2 uv=vec2(p.x*.091,p.z*.62);
        float light=texture2D(ice,uv).g;
        float ripples=texture2D(ice,uv*2.7+light*.3).r;
        gl_FragColor=vec4(vec3(.011,.048,.077)+vec3(.3,.48,.62)*(light+smoothstep(.21,.49,ripples)),1.);
      }`
  });
  const stone=new T.DodecahedronGeometry(1);
  const objects=crossings.map(c=>{
    const obj=new T.Group();track.add(obj);obj.position.z=-10*c.time;
    function add(geometry,material,x,y,z){
      const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);obj.add(mesh);
      return mesh;
    }
    if(c.action==='duck'){
      for(const [y,r,mat] of [[1.68,.331,bark],[1.858,.25,snow]]){
        const log=add(new T.CylinderGeometry(r,r*.85,21,15),mat,0,y,0);
        log.rotation.z=Math.PI/2+.022;
      }
      for(let i=0;i<23;i++){
        const twig=add(new T.CylinderGeometry(.009,.094,.34+i%5*.155,7),bark,8*Math.sin(i*4),1.94,.04);
        twig.rotation.set(Math.sin(i)*.88,.17,Math.cos(i*4)*1.21);
      }
    }else{
      const creek=c.label==='Creek';
      if(creek)add(new T.BoxGeometry(16,.03,3.1),water,0,.005,0);
      for(let i=0;i<55;i++){
        const rock=add(stone,i%4?slab:snow,(i-27)*.32,.04,creek?(i%2?1.43:-1.43):Math.cos(i));
        rock.rotation.set(i,i*.073,i*.257);
        rock.scale.set(.43,creek?.15:.35+.23*Math.sin(i*8),.34);
      }
    }
    return obj;
  });
  return travel=>objects.forEach(obj=>{
    const z=obj.position.z+travel;
    obj.visible=z>-46&&z<2.1;
  });
}

export function companions(route,maps,light,sun){
  const pack=[-1,1,0].map((side,i)=>{
    const wolf=createWolf(false,true);
    route.add(wolf.root);
    wolf.finish.horizon.value=maps.horizon;wolf.finish.metal.value=maps.alloy;wolf.finish.machining.value=maps.machining;
    Object.assign(wolf.finish,sun);
    wolf.root.scale.setScalar(.61-i*.02);
    wolf.root.rotation.y=Math.PI/2;
    if(!side)wolf.root.traverse(p=>{
      if(!p.isMesh)return;
      const colors=p.geometry.attributes.alloy;
      for(let v=0;v<colors.count;v++)if(!p.geometry.attributes.lamp.getX(v))colors.setXYZ(v,.76,.85,.93);
    });
    return {side,wolf,i};
  });
  return run=>{
    const t=run.time;
    for(const {wolf,side,i} of pack){
      const enter=ease(25+i*.67,28+i*.67,t),leave=ease(39,43+i,t);
      wolf.root.visible=enter>0&&leave<1&&(side?(!light||side<0):run.discovery);
      if(!wolf.root.visible)continue;
      const x=(side||1)*(side?5.12:6.45);
      const z=7-11*enter+Math.sin(t*1.21+i*3)*1.56+13*leave-(side?0:3);
      wolf.root.position.set(x+.25*Math.sin(t*2),0,z);
      const jump=Math.max(0,1-((t-35.2-z/10)/.51)**2);
      wolf.root.position.y+=jump*.68;
      wolf.pose(t*gallopRate*1.22+i*3.7,1-.81*jump,0,jump);
    }
  };
}
