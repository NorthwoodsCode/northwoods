import {cast,occupants} from './people.js';
import {accessories,loadSize,paintCode} from './garage.js';
import {buildRamps} from './ramp-art.js';
import {airPose} from './stunts.js';
import {rampAt} from './ramps.js';
import {vehicles} from './fleet.js';
import {fleetModel} from './fleet-model.js';
import {roadsideArt,trafficKit} from './roadside-art.js';
import * as T from '../vendor/three.module.min.js';
import {ground,distance} from './region.js';
import {winterKit} from './winter-scenes.js';
import {offroadModel} from './offroad.js';
import {snowmobileModel} from './sled-model.js';

const {sin,cos,PI}=Math;
const frame=new T.Object3D();

// Build each accessory once per pooled body. A stock vehicle can reuse
// this model without inheriting the last owner's lights or cargo.
function fitAccessories(kit,model,p){
  const {lights,rack,cargo}=p.kit??{};
  const load=cargo&&loadSize(cargo)>0;
  const groups=model.accessories??={};
  if(groups.lights)groups.lights.visible=!!lights;
  if(groups.rack)groups.rack.visible=!!rack;
  if(groups.load)groups.load.visible=!!load;
  if(lights&&!groups.lights||rack&&!groups.rack||load&&!groups.load){
    const batches=new Map();
    accessories(p,(id,...args)=>{
      if(groups[id])return;
      if(!batches.has(id))batches.set(id,[]);
      batches.get(id).push(args);
    });
    for(const [id,parts] of batches){
      for(const [x,y,z,w,h,d,color,lit] of parts)
        kit.part(x,y,z,w,h,d,color,0,kit.box,lit?kit.lamp:kit.solid);
      const group=groups[id]=new T.Group();
      kit.build(group);model.body.add(group);
    }
  }
}
// Cache only the painted panels on each pooled chassis. Reset the original
// colors when a model passes to a different rider, including NPC traffic.
function paintBody(model,p){
  const finish=paintCode(p);
  if((model.finish??0)===finish)return;
  model.finish=finish;
  if(!model.panels){
    const stock=vehicles[p.type].paint??({sled:0xff741c,atv:0x99c934,pickup:0xc83e28,plow:0xe77922})[p.type];
    const color=new T.Color();
    model.panels=[];
    model.sled.traverse(mesh=>{
      if(!mesh.instanceColor)return;
      for(let i=0;i<mesh.count;i++){
        mesh.getColorAt(i,color);
        if(color.getHex()===stock)model.panels.push({mesh,i,stock});
      }
    });
  }
  for(const {mesh,i,stock} of model.panels){
    mesh.setColorAt(i,new T.Color(finish||stock));mesh.instanceColor.needsUpdate=true;
  }
}

// Fit the skis and track to the same height field used for travel. The
// handlebar camera and Timber's paws use this exact chassis transform.
function terrainPose(node,p,reduce){
  const {x,z,heading}=p,f=sin(heading),g=cos(heading);
  const {base}=vehicles[p.type];
  if(p.flight){
    const {pitch,bank}=airPose(p,reduce);
    node.rotation.set(-pitch,PI-heading,bank,'YXZ');
    const pivot=vehicles[p.type].height*.48;
    node.position.set(x,p.flight.y+.025+pivot,z);
    node.translateY(-pivot);
    return;
  }
  const ramp=rampAt(x,z);
  if(ramp){
    node.position.set(x,ground(x,z)+.025,z);
    node.rotation.set(-Math.atan(ramp.grade*cos(heading-ramp.heading)),PI-heading,0,'YXZ');
    return;
  }
  const nose=ground(x+base*f,z-base*g),tail=ground(x-base*f,z+base*g);
  const bank=ground(x-g,z-f)-ground(x+g,z+f);
  node.position.set(x,(nose+tail)*.5+.025,z);
  node.rotation.set(-Math.atan((nose-tail)/(2*base)),PI-heading,Math.atan(bank/2)+(reduce?0:p.slip*.18),'YXZ');
}
// Keep the wheels on the terrain plane. Apply the same sprung-body tilt
// to the rider, the handlebars and the model, even on banked turns.
function fit(node,p,reduce,body){
  terrainPose(node,p,reduce);
  const pitch=reduce||p.flight?0:p.pitch||0,lean=reduce||p.flight?0:p.bank||0;
  if(body)body.rotation.set(-pitch,0,lean,'YXZ');
  else {node.rotateX(-pitch);node.rotateZ(lean);}
}
export function riderPose(root,p,reduce){
  fit(frame,p,reduce);
  const u=reduce?1:p.mount;
  const {seat,eye}=vehicles[p.type];
  root.position.set(0,(seat??0)-(reduce?0:p.compression),p.type==='atv'?-.21:eye[2]);
  frame.localToWorld(root.position);
  if(u<1){
    root.position.lerp(new T.Vector3(p.from.x,ground(p.from.x,p.from.z),p.from.z),1-u);
    root.position.y+=3.6*u*(1-u);
  }
  root.quaternion.premultiply(frame.quaternion);
}
export function handlebarCamera(camera,p,reduce){
  fit(frame,p,reduce);
  const {eye:[x,y,z],cab}=vehicles[p.type];
  frame.localToWorld(camera.position.set(x,y-(reduce?0:p.compression),z));
  const tilt=cab?.178:p.type==='atv'?.214:.28;
  camera.rotation.set(-frame.rotation.x-tilt,-p.heading,0,'YXZ');
  camera.fov=camera.aspect<.86?93:74;
}

// A ring of persistent impressions. Write only the new stamps, including
// those crossed between frames on slower devices.
function impressions(group){
  const geometry=new T.PlaneGeometry(1.55,.74);
  const tires=new T.InstancedBufferAttribute(new Float32Array(640*2),2);
  geometry.setAttribute('tires',tires);
  const tracks=new T.InstancedMesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:`attribute vec2 tires; varying vec2 wheels; varying vec2 st;
      void main(){
        st=uv-.5; wheels=tires;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 wheels; varying vec2 st;
      void main(){
        float x=abs(st.x);
        float edge=1.-smoothstep(.022,.05,abs(x-.437));
        float tread=(1.-smoothstep(.21,.26,x))*(.48+.52*step(.34,fract(st.y*6.)));
        float tire=1.-smoothstep(.05,.09+.04*wheels.y,abs(x-(wheels.x>1.5?0.:.39)));
        float track=wheels.x>.5?tire*mix(.7+.3*step(.35,fract(st.y*5.)),1.,wheels.y):max(edge,tread);
        gl_FragColor=vec4(.12,.23,.32,track*(.48+.35*wheels.y));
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
      const kind=p.type==='sled'?0:vehicles[p.type].track?1:2;
      stamp.scale.x=kind===1?Math.max(.52,p.width/.61):1;
      tires.setXY(index%640,kind,p.skid);
      stamp.rotateZ(-p.heading);stamp.updateMatrix();
      tracks.setMatrixAt(index++%640,stamp.matrix);
    }
    tracks.count=Math.min(index,640);tracks.instanceMatrix.needsUpdate=tires.needsUpdate=true;last=a.at(-1);
  };
}

function seatPassengers(model,passengers){
  if(!model.riders&&!passengers.length)return;
  if(!model.riders){
    model.riders=cast(model.body);
    // Cab panes share the fleet's solid material. Clone once so the tint
    // applies only to the occupied vehicle, including its side windows.
    model.windows?.traverse(o=>{
      if(!o.material)return;
      o.material=o.material.clone();o.material.transparent=true;
    });
  }
  model.riders.begin();
  for(const p of passengers)model.riders.actor(p);
  model.windows?.traverse(o=>{
    if(o.material){
      o.material.opacity=passengers.length?.32:1;
      o.material.depthWrite=!passengers.length;
    }
  });
}

export function valleySleds(group,low){
  const kit=winterKit(),pools={},marks=impressions(group),roads=roadsideArt(group,kit);
  buildRamps(kit,group);
  // Only build machines in the visible neighbourhood. Reuse them when
  // crossing tiles or visiting another town.
  const spray=Array.from({length:low?10:28},()=>kit.halo(0,0,0,.6,0xe6f5ff));
  const glow=[-1,1].map(()=>kit.halo(0,0,0,1.4,0x2aceff));
  const smoke=Array.from({length:7},()=>{
    const puff=kit.halo(0,0,0,1,0x30343b);
    puff.material.blending=T.NormalBlending;
    return puff;
  });
  group.add(...spray,...glow,...smoke);
  return (s,reduce,beam,photo)=>{
    for(const pool of Object.values(pools))for(const model of pool)model.sled.visible=false;
    roads(s,reduce,photo);
    for(const p of [...s.sleds,...s.motorists]){
      if(p.hidden||p.type==='ufo')continue;
      if(distance(s,p)>68)continue;
      const role=p.type==='plow'?'plow':p.role;
      const pool=pools[role?p.type+'-'+role:p.type]??=[];
      let model=pool.find(m=>!m.sled.visible);
      if(!model){
        model=p.type==='sled'?snowmobileModel(kit):vehicles[p.type].paint?fleetModel(kit,p.type):offroadModel(kit,p.type,role);
        if(role)model.service=trafficKit(kit,model.sled,role,p.type);
        group.add(model.sled);pool.push(model);
      }
      seatPassengers(model,occupants(s,p,reduce?0:s.time));
      paintBody(model,p);
      if(p.kit||model.accessories)fitAccessories(kit,model,p);
      model.sled.visible=true;model.service?.(p,reduce,s.time);
      fit(model.sled,p,reduce,model.body);if(p.sinking)model.sled.position.y-=Math.min(1.5,p.sinking);model.update(p,reduce,p.firstPerson&&!p.flight&&!p.rear&&!photo);
    }
    marks(s);
    const p=s.sled?.type==='ufo'?null:s.sled;
    beam.set(0,0,0,0);
    for(const o of spray)o.visible=!!p&&!p.flight&&!reduce&&p.pace>1;
    for(const o of glow)o.visible=!!p&&!p.flight&&!!p.boost;
    for(const puff of smoke)puff.visible=!!p?.damage&&!reduce&&!p.flight;
    if(!p||p.flight)return;
    const f=sin(p.heading),g=cos(p.heading);
    const {cab:truck,tail}=vehicles[p.type];
    if(smoke[0].visible){
      for(const [i,puff] of smoke.entries()){
        const u=(s.time*.82+i/smoke.length)%1;
        const nose=tail*.57-u*p.speed*.21;
        const side=.52+sin(17*i)*u*.39;
        puff.position.set(p.x+nose*f+side*g,ground(p.x,p.z)+vehicles[p.type].height*.73+u*2.55,p.z-nose*g+side*f);
        puff.scale.setScalar(.66+u*1.54);
        puff.material.opacity=(1-u)*p.damage*.31;
      }
    }
    beam.set(p.x,p.z,f,-g);
    for(let i=0;i<2;i++){
      glow[i].position.set(p.x-tail*f+g*(i-.5)*(truck?1.44:.8),ground(p.x,p.z)+.4,p.z+tail*g+f*(i-.5)*(truck?1.44:.8));
    }
    if(!spray[0].visible)return;
    const plowing=p.type==='plow'&&p.blade&&p.speed>0;
    const slide=p.drifting?Math.abs(p.slip):0;
    const intensity=Math.min(1,p.pace/(plowing?8:18)+slide*.65);
    for(const [i,o] of spray.entries()){
      const u=(s.time*2.6+i/spray.length)%1;
      const side=(i%2?1:-1)*((plowing?1.22:truck?.91:.32)+u*(.6+.6*sin(i*33)))-u*p.slip*3;
      const back=(plowing?-3.25:tail-.4)+u*p.speed*.22;
      const x=p.x-back*f+g*side,z=p.z+back*g+f*side;
      o.position.set(x,ground(x,z)+.13+u*(1-u)*(2+sin(i*3))*intensity,z);
      o.scale.setScalar(.34+intensity*.59+slide*.61);
      o.material.opacity=(1-u)*intensity*(p.surface?.powder?.95:.68);
    }
  };
}
