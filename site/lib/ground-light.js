import * as T from '../vendor/three.module.min.js';
import {ground} from './region.js';
import {nearPortico,insideHall,parking} from './wittenberg.js';
import {stations} from './east-sites.js';
import {westonLots,westonEdge,maple,xena} from './weston.js';
import {shops,apron} from './junction.js';
import {vehicles} from './fleet.js';

// Paint over both the landscape and raised street geometry. Lights follow
// existing fixtures, so a broken lamp or an outage also removes its pool.
export function streetPools(s,put){
  const night=1-s.sky.day;
  if(night>.05&&s.x>2150)for(const {x,z} of stations)if(Math.hypot(s.x-x,s.z-z)<46){
    for(const k of [-1,1])put(x,z+3.8*k,7,5.9,0,night*.58,true);
  }
  if(Math.abs(s.x-2930)<100&&Math.abs(s.z-1152)<85){
    for(const p of parking)if(Math.abs(p.x-s.x)<40&&Math.abs(p.z-s.z)<40)
      put(p.x,p.z,3.6,1.72,0,.85,false);
    if(night>.05){
      for(const x of [2889,2917])for(const z of [1110,1190])put(x,z,8,8,0,night*.64,true);
      for(const k of [-1,1])put(2941,1152+k*4,7.5,5,0,.72*night,true);
    }
    if(insideHall(s)||nearPortico(s))put(s.x,s.z,3.5,3.5,0,.41,true,0);
  }
  if(westonEdge(s.x,s.z)<40){
    for(const {x,z,d,title,side} of westonLots){
      const v=z+side*d;
      if(Math.abs(s.x-x)>40||Math.abs(s.z-v)>40)continue;
      if(!title)put(x-.7,v+1.45*side,.42,.32,0,.46,false);
      if(night>.05){
        put(x-(title?0:.17),v+side*.98,title?4.2:2.5,2.5,0,.52*night,true,side);
        if(!title)put(x-2.67,v+side*.46,1.64,1.82,0,.29*night,true);
      }
    }
    for(const p of [maple,xena])put(p.x,p.z,p===maple?.77:.52,.56,0,.58,false);
  }
  if(night>.05&&!s.junction.outage&&apron(s.x,s.z)<40){
    for(const o of shops)if(Math.abs(o.x-s.x)<42)
      put(o.x,191.15,5.8,3.32,0,.48*night,true);
    for(const o of s.scenery)if(o.junction&&o.smash==='lamp'&&!o.broken)
      put(o.x,o.z+.87,4,4,0,.59*night,true);
  }
}

export function humanShade(p,put,sky){
  if(p.lift>.85)return;
  const size=p.size??1,flat=Math.abs(Math.sin(p.tilt||0));
  const weight=1-(p.lift||0)/.85;
  put(p.x,p.z,size*.64,size*(.55+.81*flat),p.yaw,.59*weight,false);
  if(!sky||sky.day<.05||flat>.5)return;
  // The short contact under the boots stays put. A second, softer
  // shadow follows the sun across the pavement and fades in a squall.
  const strength=sky.day*(1-.88*sky.storm)*weight;
  const reach=.78*size/Math.max(.34,sky.sunY);
  const x=sky.sunX*reach,z=sky.sunZ*reach;
  put(p.x-x,p.z-z,size*.49,size*.42+1.28*Math.hypot(x,z),Math.atan2(x,z),.46*strength,false);
}

// A single transparent batch. Fit each disc to a tangent at its centre
// instead of casting another depth map for every lamp and pedestrian.
export function groundLights(parent){
  // Keep the light count fixed. The nearest doorway lights people and
  // their clothes as well as the ground. Fade before switching buildings.
  const porch=new T.PointLight(0xffcf95,0,7,2);
  parent.add(porch);
  const plane=new T.PlaneGeometry(2,2),pose=new T.Object3D();
  plane.rotateX(-Math.PI/2);
  const mesh=new T.InstancedMesh(plane,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 offset;
      varying vec3 tint;
      void main(){
        tint=instanceColor;offset=uv*2.-1.;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying vec3 tint;
      void main(){
        float r=dot(offset,offset);
        float fade=max(0.,1.-r);
        gl_FragColor=vec4(mix(vec3(.009,.017,.035),vec3(1.,.545,.18),tint.x),
          tint.y*fade*fade/(1.+r*3.));
      }`
  }),128);
  const ink=new T.Color();
  let sky;
  mesh.frustumCulled=false;mesh.renderOrder=-1;parent.add(mesh);
  function put(x,z,w,d,yaw,alpha,warm){
    if(mesh.count>=mesh.instanceMatrix.count||alpha<=0)return;
    const y=ground(x,z);
    const flat=x>2863&&x<2990&&Math.abs(z-1152)<45||westonEdge(x,z)<0||apron(x,z)<0;
    const rise=flat?0:ground(x,z+.5)-ground(x,z-.5);
    const bank=flat?0:ground(x+.5,z)-ground(x-.5,z);
    pose.position.set(x,y+(flat?.102:.025),z);
    pose.rotation.set(-Math.atan(rise),yaw,Math.atan(bank),'ZXY');
    pose.scale.set(w,1,d);pose.updateMatrix();
    mesh.setMatrixAt(mesh.count,pose.matrix);
    mesh.setColorAt(mesh.count++,ink.setRGB(warm?1:0,alpha,0));
  }
  return {
    begin(s,photo){
      sky=s.sky;mesh.count=0;
      // Light the doorway in view when standing between two rows of houses.
      const focusX=s.x+Math.sin(s.yaw)*2.6,focusZ=s.z-Math.cos(s.yaw)*2.6;
      let nearest=7.8,second=Infinity;
      porch.intensity=0;
      streetPools(s,(x,z,w,d,yaw,alpha,warm,side=1)=>{
        put(x,z,w,d,yaw,alpha,warm);
        if(!warm||w<2)return;
        const range=Math.hypot(x-focusX,z-focusZ);
        second=Math.min(second,Math.max(nearest,range));
        if(range>=nearest)return;
        nearest=range;
        porch.position.set(x,ground(x,z)+2.91,z+side*1.32);
        porch.intensity=alpha*39*Math.min(1,(7.8-range)*.45);
      });
      porch.intensity*=Math.min(1,(second-nearest)*.85);
      // Ground the chassis even at quality levels without shadow maps.
      // The terrain shader already handles paws outside raised aprons.
      for(const p of [...s.sleds,...s.motorists]){
        if(p.hidden||p.flight||p.type==='ufo'||(p.x-s.x)**2+(p.z-s.z)**2>38**2)continue;
        const {radius,tail}=vehicles[p.type];
        put(p.x,p.z,radius*2.05,tail*1.52,-p.heading,.77,false);
      }
      if(!s.sled&&!s.lift&&(!photo||!s.lens)&&(insideHall(s)||nearPortico(s)||westonEdge(s.x,s.z)<0||apron(s.x,s.z)<0))
        put(s.x,s.z,.85,1.53,-s.heading,.59,false);
    },
    person(p){if(p.distance<30)humanShade(p,put,sky);},
    finish(){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
  };
}
