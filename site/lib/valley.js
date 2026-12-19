import * as T from '../vendor/three.module.min.js';
import {ravenFlock} from './wildlife.js';
import {winterSky} from './wilderness.js';
import {environment} from './environment.js';
import {shade} from './optics.js';
import {moonlight} from './moonlight.js';
import {conifers} from './conifers.js';
import {instances,rockShape,stoneAndSnow} from './banks.js';
import {winterWolf} from './pelt.js';
import {createWolf} from './wolf.js';
import {glow,bolt} from './weapons.js';
import {bodyScale,ease} from './motion.js';
import {clamp} from './mechanics.js';
import {cameraArm,den,archZ,ground,shoreDistance,destination,distance,aimAt} from './roam.js';

const {sin,cos,PI}=Math;
const V=(...v)=>new T.Vector3(...v);
function mesh(group,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);group.add(o);return o;
}
const basic=color=>new T.MeshBasicMaterial({color});
const surface=color=>new T.MeshStandardMaterial({color,roughness:.86});

export function roamPose(rig,p,t,scale=bodyScale){
  const {x,z,heading,lift,pace}=p;
  const dir=sin(heading),north=-cos(heading);
  const y=ground(x,z);
  const slope=(dx,dz)=>Math.atan((ground(x+dx,z+dz)-ground(x-dx,z-dz))*.5);
  const gallop=ease(5,9,pace),air=ease(0,.98,lift);
  const {root}=rig;
  root.scale.setScalar(scale);
  root.position.set(x,y+lift,z);
  root.rotation.set(-slope(-north,dir)*(1-air),PI/2-heading,slope(dir,north)*(1-air),'YZX');
  rig.pose(t,ease(0,1.64,pace)*(1-.8*air),0,air,null,0,
    {phase:p.phase,gallop,length:(2.32+2.106*gallop)/scale});
  rig.body.rotation.x=-.136*p.turn;
  rig.head.rotation.y-=.31*p.turn;
  for(const [i,joint] of rig.tail.entries())joint.rotation.y+=.123*p.turn*cos(i*.31);
  if(p.howl!=null){
    const call=ease(0,.42,t-p.howl)*(1-ease(1.02,1.56,t-p.howl));
    rig.head.rotation.z+=.47*call;rig.neck.rotation.z+=.27*call;rig.jaw.rotation.z-=.22*call;
  }
}

export function roamCamera(camera,s,photo){
  const reach=(s.aim?3.85:camera.aspect<.85?6.7:5.9)*s.zoom;
  const a=cameraArm(s,reach);
  const lift=s.aim?.15:photo?0:.57;
  const height=Math.max(a.y+a.length*a.slope+lift+a.rise,ground(s.x+a.x*a.length,s.z+a.z*a.length)+.45);
  camera.position.set(s.x+a.x*a.length,height,s.z+a.z*a.length);
  camera.lookAt(s.x-a.x*2,a.y+.12,s.z-a.z*2);
  camera.fov=s.aim?43:camera.aspect<.85?68:57;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

// The terrain mesh and paws sample the same height field. The shore
// attribute blends wet snow into the ice with no separate water plane.
function terrain(group,maps,low,sun){
  const n=low?192:320;
  const land=new T.PlaneGeometry(192,192,n,n).rotateX(-PI/2);
  const pos=land.attributes.position,coast=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    pos.setY(i,ground(x,z));coast[i]=shoreDistance(x,z);
  }
  land.setAttribute('bank',new T.BufferAttribute(coast,1));land.computeVertexNormals();
  mesh(group,land,new T.ShaderMaterial({
    uniforms:{...sun,horizon:{value:maps.horizon},lake:{value:maps.lake},rock:{value:maps.granite}},
    vertexShader:`
      attribute float bank;
      varying vec3 world,n;
      varying float edge;
      void main(){
        world=position;n=normal;edge=bank;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${environment}
      ${shade}
      ${moonlight}
      uniform sampler2D lake,rock;
      varying vec3 world,n;
      varying float edge;
      void main(){
        vec2 q=world.xz;
        vec3 ray=normalize(world-cameraPosition);
        vec3 normal=normalize(n);
        float dust=texture2D(rock,q*.22).g;
        vec3 cracks=texture2D(lake,q*.049).rgb;
        float pale=texture2D(lake,q*.43).g;
        float ripple=.14*sin(q.x*1.9+q.y*.52+dust*4.);
        float lighting=.51+.52*max(0.,dot(normal,moonRay));
        vec3 snow=vec3(.59,.756,.91)*lighting*(.61+dust*.32+.32*pale+.21*cracks.g+ripple*.19);
        snow+=vec3(.02,.066,.089)*northernLight(world);
        vec3 ice=vec3(.012,.057,.108)+cracks*vec3(.36,.64,.76)*(.68+pale*.54);
        vec3 reflection=reflect(ray,normalize(normal+vec3(.042*(pale-.5),0.,.036*(dust-.5))));
        ice+=mountains(reflection,2.5)*.52*pow(1.-max(0.,-ray.y),2.);
        ice+=vec3(.013,.14,.113)*smoothstep(.16,.45,reflection.y)*northernLight(world);
        float rim=edge+cracks.g*.73+dust*.5;
        vec3 color=mix(ice,snow,smoothstep(-.39,.8,rim));
        color*=sunlight(world+vec3(0.,.035,0.));
        float d=distance(world,cameraPosition);
        gl_FragColor=vec4(mix(color,vec3(.102,.213,.302),1.-exp(-.00044*d*d)),1.);
      }`
  }));
}

function forest(group,s,maps,low,lighting){
  const focus=new T.Vector2(),plant=conifers(maps,low,lighting,focus);
  const stone=stoneAndSnow(maps,lighting.uniforms),rock=[[],[],[]],clusters=new Map();
  const m=new T.Object3D();
  for(const p of s.props){
    if(p.tree){
      const x=Math.floor(p.x/16)*16+8,z=Math.floor(p.z/16)*16+8,key=x+z*512;
      if(!clusters.has(key))clusters.set(key,{x,z,trees:[]});
      clusters.get(key).trees.push({...p,y:p.y-.24,near:true});
    }else{
      m.position.set(p.x,p.y,p.z);m.scale.set(p.r,p.h*1.17,p.r*.88);
      m.rotation.set(0,p.angle,.11);m.updateMatrix();rock[p.type%3].push(m.matrix.clone());
    }
  }
  rock.forEach((list,i)=>instances(group,rockShape(low,i),stone,list));
  for(const c of clusters.values()){
    c.group=new T.Group();group.add(c.group);c.select=plant(c.group,c.trees);
  }
  // Reuse a single instanced draw for soft contact shadows under every tree.
  const patches=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st; varying float strength; void main(){st=uv;vec4 p=instanceMatrix*vec4(position,1.);strength=1.-smoothstep(18.,44.,distance(cameraPosition,p.xyz));gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 st; varying float strength; void main(){gl_FragColor=vec4(.006,.046,.087,.54*strength*(1.-smoothstep(.0,.48,length(st-.5))));}`
  }),s.props.length);
  group.add(patches);
  const normal=V(),up=V(0,1,0);
  s.props.forEach(({x,y,z,h,r,tree},i)=>{
    normal.set(ground(x-.6,z)-ground(x+.6,z),1.2,ground(x,z-.6)-ground(x,z+.6)).normalize();
    m.quaternion.setFromUnitVectors(up,normal);
    m.position.set(x,y+.09,z);m.scale.setScalar(tree?h*.26:r*1.64);
    m.updateMatrix();patches.setMatrixAt(i,m.matrix);
  });
  return (s,tier)=>{
    focus.set(s.x,s.z);
    for(const c of clusters.values()){
      const d=distance(s,c);
      c.group.visible=d<78;
      if(c.group.visible)c.select(tier>1&&d<(tier===2?22:33));
    }
  };
}

function landmarks(group,s,maps,lighting){
  const stone=stoneAndSnow(maps,lighting.uniforms),rock=rockShape(false);
  const metal=surface(0x243849),light=basic(0xffbb61);
  const arch=new T.Group();group.add(arch);
  // An arch of granite slabs over the den, open towards the lake.
  for(let i=0;i<9;i++){
    const a=PI*i/8,x=den.x+3.8*cos(a),z=archZ;
    const b=mesh(arch,rock,stone,x,ground(x,z)+3.2*sin(a),z);
    b.scale.set(1.76,2,1.87);b.rotation.z=a*.7;
  }
  const beacon=new T.Group();group.add(beacon);
  const ember=glow(beacon);
  ember(2.3,ground(2.3,archZ-2)+1.42,archZ-2,2.3,0xff9933,1.05);
  const lamp=mesh(beacon,new T.OctahedronGeometry(.41),light,2.3,ground(2.3,archZ-2)+1.4,archZ-2);
  const sites=s.targets.map((target,i)=>{
    const cluster=new T.Group();group.add(cluster);
    cluster.position.set(target.x,target.y,target.z);
    const halo=glow(cluster);
    if(i===1){
      mesh(cluster,new T.CylinderGeometry(.16,.32,7,10),metal,0,3.5,0);
      for(let j=0;j<3;j++){
        mesh(cluster,new T.BoxGeometry(1.26,1,.65),metal,0,1+j*1.35);
        mesh(cluster,new T.BoxGeometry(1.32,.09,.74),light,0,1.3+j*1.35);
      }
      mesh(cluster,new T.ConeGeometry(.45,1,12),light,0,7.3,0);
    }else{
      const ice=new T.MeshStandardMaterial({color:0x7cdfed,emissive:0x145477,roughness:.21,
        flatShading:true,transparent:i===0,opacity:i===0?.68:1});
      for(let j=-2;j<=2;j++){
        const shard=mesh(cluster,new T.OctahedronGeometry(1),ice,j*.56,1.55-.13*Math.abs(j),.23*cos(j*4));
        shard.rotation.set(.16*sin(j),j,-.16*j);shard.scale.set(.85,2.37-.42*Math.abs(j),.91);
      }
      if(i>1)cluster.scale.setScalar(.52);
    }
    return (s,t)=>{
      const obj=s.targets[i];
      cluster.visible=!obj.broken||i===1;
      if(i>1){
        cluster.rotation.y=t*.74;cluster.position.y=obj.y+.4+.14*sin(t*1.82+i);
      }
      halo(0,i===1?7.35:1.76,0,i===1?3:4.6,obj.broken?0x6dffbb:i===1?0xff8b33:0x48e7ff,1.5);
    };
  });
  return (s,t,camera)=>{
    // Cut away the roof when the camera is inside or behind the den.
    const {x,z}=camera.position;
    arch.visible=Math.min(Math.abs(x),Math.abs(s.x))>6||
      Math.min(z,s.z)>archZ+2.1||Math.max(z,s.z)<archZ-2.1;
    beacon.visible=distance(camera.position,lamp.position)>2;
    lamp.rotation.y=t;sites.forEach(draw=>draw(s,t));
  };
}

function trails(group){
  const fly=ravenFlock(group);
  let roost=null,lastStep=-1,stepId=0,owner;
  const stamps=new T.InstancedMesh(new T.PlaneGeometry(.205,.25),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv-.5;
          gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        void main(){
          vec2 a=vec2(abs(st.x),st.y);
          float pad=length((a-vec2(.0,-.13))*vec2(1.,1.35))-.31;
          float toe=length((a-vec2(.115,.27))*vec2(1.,.74))-.10;
          float outer=length((a-vec2(.325,.102))*vec2(1.,.78))-.091;
          float edge=min(pad,min(toe,outer));
          gl_FragColor=vec4(mix(vec3(.045,.1,.16),vec3(.62,.8,.98),smoothstep(-.055,.021,edge)),
            .7*(1.-smoothstep(.0,.054,edge)));
        }`
    }),96);
  stamps.count=0;stamps.frustumCulled=false;group.add(stamps);
  const foot=new T.Object3D(),normal=V(),axis=V(0,0,1);
  return (s,reduce)=>{
    if(owner!==s){owner=s;stepId=stamps.count=0;lastStep=-1;roost=null;fly(-1,0,0,0,1);}
    if(!reduce&&(!roost||s.time-roost.at>6)){
      const tree=s.props.find(p=>p.tree&&p.h>7&&distance(s,p)<(s.time-s.howl<.4?16:7)&&
        (p.x-s.x)*sin(s.yaw)-(p.z-s.z)*cos(s.yaw)>1.4);
      if(tree)roost={...tree,at:s.time};
    }
    if(roost)fly(reduce?-1:s.time-roost.at,roost.x,roost.y+2.4,roost.z,roost.x>s.x?1:-1);
    if(s.lift||s.pace<.2||lastStep===Math.floor(s.phase/PI))return;
    lastStep=Math.floor(s.phase/PI);
    const f=sin(s.heading),g=cos(s.heading),side=lastStep%2?.24:-.24;
    for(const offset of [-.64,.58]){
      const x=s.x+offset*f+side*g,z=s.z-offset*g+side*f;
      normal.set(ground(x-.5,z)-ground(x+.5,z),1,ground(x,z-.5)-ground(x,z+.5)).normalize();
      foot.quaternion.setFromUnitVectors(axis,normal);foot.rotateZ(-s.heading);
      foot.position.set(x,ground(x,z)+.027,z);foot.updateMatrix();
      stamps.setMatrixAt(stepId++%96,foot.matrix);
    }
    stamps.count=Math.min(stepId,96);stamps.instanceMatrix.needsUpdate=true;
  };
}

function effects(group){
  const a=V(),b=V(),c=V();
  const rounds=Array.from({length:6},()=>({line:bolt(group),flash:glow(group)}));
  const scent=new T.InstancedMesh(new T.OctahedronGeometry(.095),basic(0xffcb68),42);
  const m=new T.Object3D();group.add(scent);scent.frustumCulled=false;
  const echo=mesh(group,new T.RingGeometry(.974,1,64),new T.MeshBasicMaterial({
    color:0x8dece6,transparent:true,depthWrite:false,side:T.DoubleSide}));
  echo.rotation.x=-PI/2;
  return (s,reduce)=>{
    const age=s.time-s.howl,target=destination(s);
    echo.visible=age<1.55&&!reduce;
    echo.scale.setScalar(age*4+.24);echo.material.opacity=.78-age*.49;
    echo.position.set(s.x,ground(s.x,s.z)+.2,s.z);
    scent.visible=!!target&&(s.vision||age<5);
    if(scent.visible){
      const d=distance(s,target);
      scent.count=Math.min(42,Math.floor(d));
      for(let i=0;i<scent.count;i++){
        const t=(i+1)/d,x=s.x+(target.x-s.x)*t,z=s.z+(target.z-s.z)*t;
        m.position.set(x,ground(x,z)+.32+(reduce?0:.15*sin(s.time*4-i*.62)),z);
        m.scale.setScalar(i%3===0?1.4:.78);m.updateMatrix();scent.setMatrixAt(i,m.matrix);
      }
      scent.instanceMatrix.needsUpdate=true;
    }
    rounds.forEach(({line,flash},i)=>{
      const shot=s.shots[i];
      if(!shot){line(null,null,0,0);flash(0,0,0,0,0,0);return;}
      a.copy(shot);b.copy(shot.end);
      const age=s.time-shot.hit;
      const u=shot.weapon===0?1:clamp((s.time-shot.time)/(shot.hit-shot.time),0,1);
      c.lerpVectors(a,b,u);
      if(shot.weapon===2)c.y+=4*u*(1-u);
      const power=shot.weapon===0?1-age*4:age<0?1:0;
      if(shot.weapon!==0)a.lerp(c,.87);
      line(a,c,shot.weapon,Math.max(0,power),false);
      flash(c.x,c.y,c.z,age<0?.85:1.6+age*5,shot.weapon===2?0xff7223:0xffcf72,
        (reduce?.8:2.8)*clamp(1-age*3,0,1));
    });
  };
}

export function valley(scene,initial,maps,low,lens,quality,shadow){
  const group=new T.Group();scene.add(group);
  const {sun,lighting}=lens;
  const sky=winterSky(maps,low,lighting);group.add(sky);
  terrain(group,maps,low,sun);
  const trees=forest(group,initial,maps,low,lighting),sites=landmarks(group,initial,maps,lighting);
  const drawEffects=effects(group),tracks=trails(group);
  const friend=createWolf(false,true);group.add(friend.root);
  const coat=winterWolf(friend,sun,true,true,true,maps.mask);
  const patches=[shadow.clone(),shadow.clone()];
  group.add(...patches);
  const aim=V();
  return {group,draw(camera,s,reduce){
    const t=reduce?0:s.time;
    lighting.uniforms.course.value=-1;
    lighting.uniforms.weather.value.set(t,.78+.2*sin(t*.14));
    sky.position.copy(camera.position);
    trees(s,quality.tier);sites(s,t,camera);drawEffects(s,reduce);tracks(s,reduce);
    const p=s.companion;
    friend.root.visible=distance(s,p)<52;
    if(friend.root.visible){
      roamPose(friend,p,s.time,.61);coat.show(t,.4,0,true);
    }
    for(const [i,o] of [s,p].entries()){
      const patch=patches[i];
      patch.position.set(o.x,ground(o.x,o.z)+.065,o.z);
      patch.quaternion.setFromUnitVectors(V(0,0,1),V(ground(o.x-.5,o.z)-ground(o.x+.5,o.z),1,
        ground(o.x,o.z-.5)-ground(o.x,o.z+.5)).normalize());
      patch.rotateZ(o.heading);
      patch.scale.set(.92,1.86,1).multiplyScalar(1-.36*o.lift);
    }
    const point=aimAt(s);
    aim.copy(point).project(camera);
    return {x:aim.x,y:aim.y,locked:!!point.lock};
  }};
}
