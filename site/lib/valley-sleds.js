import * as T from '../vendor/three.module.min.js';
import {ground,distance} from './region.js';
import {winterKit} from './winter-scenes.js';
import {snowmobileModel} from './sled-model.js';

const {sin,cos,PI}=Math;
const frame=new T.Object3D();

// Fit the skis and track to the same height field used for travel. The
// handlebar camera and Timber's paws use this exact chassis transform.
function fit(node,p,reduce){
  const {x,z,heading}=p,f=sin(heading),g=cos(heading);
  const nose=ground(x+1.5*f,z-1.5*g),tail=ground(x-1.5*f,z+1.5*g);
  const bank=ground(x-g,z-f)-ground(x+g,z+f);
  node.position.set(x,(nose+tail)*.5+.025,z);
  node.rotation.set(-Math.atan((nose-tail)/3),PI-heading,Math.atan(bank/2)+(reduce?0:p.slip*.18),'YXZ');
}
export function riderPose(root,p,reduce){
  fit(frame,p,reduce);
  const u=reduce?1:p.mount;
  root.position.set(0,.926-(reduce?0:p.compression),-.37);
  frame.localToWorld(root.position);
  if(u<1){
    root.position.lerp(new T.Vector3(p.from.x,ground(p.from.x,p.from.z),p.from.z),1-u);
    root.position.y+=3.6*u*(1-u);
  }
  root.quaternion.premultiply(frame.quaternion);
}
export function handlebarCamera(camera,p,reduce){
  fit(frame,p,reduce);
  frame.localToWorld(camera.position.set(0,2-(reduce?0:p.compression),-.37));
  camera.rotation.set(-frame.rotation.x-.28,-p.heading,0,'YXZ');
  camera.fov=camera.aspect<.86?93:74;
}

// A ring of persistent impressions. Write only the new stamps, including
// those crossed between frames on slower devices.
function impressions(group){
  const tracks=new T.InstancedMesh(new T.PlaneGeometry(1.55,.74),new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:`varying vec2 st;
      void main(){
        st=uv-.5;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 st;
      void main(){
        float x=abs(st.x);
        float edge=1.-smoothstep(.022,.05,abs(x-.437));
        float tread=(1.-smoothstep(.21,.26,x))*(.48+.52*step(.34,fract(st.y*6.)));
        gl_FragColor=vec4(.12,.23,.32,max(edge,tread)*.48);
      }`
  }),640);
  tracks.count=0;tracks.frustumCulled=false;group.add(tracks);
  const stamp=new T.Object3D();
  let owner,index=0,last;
  return s=>{
    if(s!==owner){owner=s;last=null;index=tracks.count=0;}
    const a=s.snowTracks;
    if(!a.length||last===a.at(-1))return;
    for(let i=last?a.lastIndexOf(last)+1:0;i<a.length;i++){
      const p=a[i];
      stamp.position.set(p.x,ground(p.x,p.z)+.029,p.z);
      stamp.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),
        new T.Vector3(ground(p.x-.5,p.z)-ground(p.x+.5,p.z),1,ground(p.x,p.z-.5)-ground(p.x,p.z+.5)).normalize());
      stamp.rotateZ(-p.heading);stamp.updateMatrix();
      tracks.setMatrixAt(index++%640,stamp.matrix);
    }
    tracks.count=Math.min(index,640);tracks.instanceMatrix.needsUpdate=true;last=a.at(-1);
  };
}

export function valleySleds(group,low){
  const kit=winterKit(),pool=[],marks=impressions(group);
  // Only build machines in the visible neighbourhood. Reuse them when
  // crossing tiles or visiting another town.
  const spray=Array.from({length:low?10:28},()=>kit.halo(0,0,0,.6,0xe6f5ff));
  const glow=[-1,1].map(()=>kit.halo(0,0,0,1.4,0x2aceff));
  group.add(...spray,...glow);
  return (s,reduce,beam)=>{
    let count=0;
    for(const p of s.sleds){
      if(distance(s,p)>68)continue;
      if(!pool[count]){
        const model=snowmobileModel(kit);
        group.add(model.sled);pool.push(model);
      }
      const model=pool[count++];
      model.sled.visible=true;
      fit(model.sled,p,reduce);model.update(p,reduce);
    }
    for(let i=count;i<pool.length;i++)pool[i].sled.visible=false;
    marks(s);
    const p=s.sled;
    beam.set(0,0,0,0);
    for(const o of spray)o.visible=!!p&&!reduce&&p.pace>1;
    for(const o of glow)o.visible=!!p&&!!p.boost;
    if(!p)return;
    const f=sin(p.heading),g=cos(p.heading);
    beam.set(p.x,p.z,f,-g);
    for(let i=0;i<2;i++){
      glow[i].position.set(p.x-1.7*f+g*(i-.5)*.8,ground(p.x,p.z)+.4,p.z+1.7*g+f*(i-.5)*.8);
    }
    if(!spray[0].visible)return;
    const intensity=Math.min(1,p.pace/18);
    for(const [i,o] of spray.entries()){
      const u=(s.time*2.6+i/spray.length)%1;
      const side=(i%2?1:-1)*(.32+u*(.6+.6*sin(i*33)))-u*p.slip*3;
      const back=1.3+u*p.speed*.22;
      const x=p.x-back*f+g*side,z=p.z+back*g+f*side;
      o.position.set(x,ground(x,z)+.13+u*(1-u)*(2+sin(i*3))*intensity,z);
      o.scale.setScalar(.34+intensity*.59);
      o.material.opacity=(1-u)*intensity*(p.surface?.powder?.95:.68);
    }
  };
}
