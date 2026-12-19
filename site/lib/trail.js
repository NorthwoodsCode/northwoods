import {winterWolf} from './pelt.js';
import * as T from '../vendor/three.module.min.js';
import {crossings} from './mechanics.js';
import {bodyScale,ease,gallopRate} from './motion.js';
import {createWolf} from './wolf.js';
import {woodBuilder,rockShape,stoneAndSnow} from './banks.js';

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
  const stone=rockShape(true);
  const objects=crossings.map(c=>{
    const obj=new T.Group();track.add(obj);obj.position.z=-10*c.time;
    function add(geometry,material,x,y,z){
      const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);obj.add(mesh);
      return mesh;
    }
    if(c.action==='duck'){
      const wood=woodBuilder(false),V=(...v)=>new T.Vector3(...v);
      const cedar=wood.limb(V(-10.5,1.58,.09),V(10.5,1.74,-.12),.332,.26,V(.4,.13,.33));
      for(let i=0;i<23;i++){
        const base=cedar.getPointAt(.08+i*.038);
        const tip=base.clone().add(V(.57*Math.sin(i*2.1),.34+(i%5)*.145,.41*Math.cos(i)));
        const branch=wood.limb(base,tip,.087,.013,V(.16,.31,.03));
        wood.limb(branch.getPointAt(.52),tip.clone().add(V(.24,.12,.14)),.034,.004,V(.12,0,.08));
      }
      add(wood.geometry(),bark,0,0,0);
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

// Companions can be well beyond the hero shadow camera. Project a broad
// penumbra under each rib cage and a tighter patch at each planted paw.
function packShadows(route,count){
  const ground=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const opacity=new T.InstancedBufferAttribute(new Float32Array(count*5),1);
  ground.setAttribute('weight',opacity);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      varying float shade;
      attribute float weight;
      void main(){
        p=uv*2.-1.;shade=weight;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float shade;
      void main(){
        float fade=1.-smoothstep(0.,1.,dot(p,p));
        gl_FragColor=vec4(.008,.029,.053,shade*fade*fade);
      }`
  });
  const shadows=new T.InstancedMesh(ground,material,count*5);
  shadows.frustumCulled=false;shadows.name='Pack shadows';route.add(shadows);
  const m=new T.Object3D(),point=new T.Vector3();
  function patch(x,z,width,length,weight){
    m.position.set(x,.009,z);m.scale.set(width,1,length);m.updateMatrix();
    opacity.setX(shadows.count,weight);shadows.setMatrixAt(shadows.count++,m.matrix);
  }
  return {
    begin(){shadows.count=0;},
    add(wolf){
      const {x,y,z}=wolf.root.position;
      patch(x-.12,z+.18,.82+y*.45,1.62+y*.54,.58/(1+3*y));
      for(const {foot} of wolf.limbs){
        foot.getWorldPosition(point);
        if(point.y>.32)continue;
        patch(point.x,point.z-.046,.154+point.y*.42,.22+point.y*.52,
          .86*(1-ease(.071,.32,point.y)));
      }
    },
    finish(){
      shadows.visible=shadows.count>0;
      opacity.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    }
  };
}

export function companions(route,maps,light,sun){
  const pack=[-1,1,0].flatMap((side,i)=>{
    if(light&&side===1)return [];
    const wolf=createWolf(false,true);
    route.add(wolf.root);
    wolf.finish.horizon.value=maps.horizon;wolf.finish.metal.value=maps.alloy;wolf.finish.machining.value=maps.machining;
    Object.assign(wolf.finish,sun);
    wolf.root.scale.setScalar(.61-i*.02);
    wolf.root.rotation.y=Math.PI/2;
    return {side,wolf,i,pelt:winterWolf(wolf,sun,true,!side,true,maps.mask)};
  });
  const shadows=packShadows(route,pack.length);
  return run=>{
    const t=run.time;
    shadows.begin();
    for(const {wolf,side,i,pelt} of pack){
      const enter=ease(25+i*.67,28+i*.67,t),leave=ease(39,43+i,t);
      wolf.root.visible=enter>0&&leave<1&&(side!==0||run.discovery);
      if(!wolf.root.visible)continue;
      const x=(side||1)*(side?5.12:6.45);
      const z=7-11*enter+Math.sin(t*1.21+i*3)*1.56+13*leave-(side?0:3);
      wolf.root.position.set(x+.25*Math.sin(t*2),0,z);
      const jump=Math.max(0,1-((t-35.2-z/10)/.51)**2);
      wolf.root.position.y+=jump*.68;
      // Take shorter, faster strides when a smaller wolf catches up.
      // The moving road advances 10 metres per simulation second.
      const distance=t*10-z;
      const stride=distance*.1*gallopRate*bodyScale/wolf.root.scale.x;
      wolf.pose(stride+i*3.7,1-.81*jump,0,jump);
      pelt.show(t,1,0,true);
      shadows.add(wolf);
    }
    shadows.finish();
  };
}
