import * as T from '../vendor/three.module.min.js';
import {hubLift} from './suspension.js';
import {vehicles} from './fleet.js';
import {fleetShapes} from './fleet-shapes.js';
import {paintDial} from './snowmobile.js';

const {PI,sin,cos}=Math;
const rubber=0x101925,steel=0x8799a6,chrome=0xe0edf7;

// The body follows suspension travel while wheels roll at ground level.
// Consolidate all rigid panels in a batch, split off glass for cockpit view.
export function fleetModel(kit,type){
  const {part,box,lamp}=kit;
  const {wheel:r,eye:[x,y,z],cab,track,tail,tailLight}=vehicles[type];
  const sled=new T.Group(),body=new T.Group(),windows=new T.Group(),wheels=[];
  const fan=new T.Group(),steering=new T.Group();
  const shade=kit.shadow(track*5,tail*2.83,.88);
  shade.position.y=.04;sled.add(body,shade);body.add(windows);
  const tire=r&&new T.CylinderGeometry(.5,.5,1,20).rotateZ(PI/2);
  const shapes=fleetShapes(type);
  for(const layer of ['glass','body','lamp']){
    // Keep each curved finish in one batch, including the factory
    // paint, so the garage can recolor it without changing the stripes.
    const panels=new Map();
    for(const o of shapes)if(o.layer===layer){
      if(!o.points){
        part(o.x,o.y,o.z,o.w,o.h,o.d,o.color,o.roll,box,layer==='lamp'?lamp:kit.solid,o.tilt);
        continue;
      }
      if(!panels.has(o.color))panels.set(o.color,[]);
      for(const i of [0,1,2,0,2,3])panels.get(o.color).push(...o.points[i]);
    }
    for(const [color,vertices] of panels){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.computeVertexNormals();
      part(0,0,0,1,1,1,color,0,geo,kit.solid);
    }
    kit.build(layer==='glass'?windows:body);
  }
  const rotor=new T.Group();
  if(vehicles[type].air){
    const hub=shapes.find(o=>o.layer==='rotor');
    rotor.position.set(hub.x,hub.y,hub.z);body.add(rotor);
    for(const o of shapes)if(o.layer==='rotor')part(0,0,0,o.w,o.h,o.d,o.color,0,box);
    kit.build(rotor);
  }
  if(r){
    const wheel=new T.Group(),sport=type==='viper';
    for(const o of shapes)if(o.layer==='wheel'){
      if(!wheel.children.length){
        part(0,0,0,o.w,2*r,2*r,rubber,0,tire);
        if(!sport)for(let i=0;i<20;i++){
          const a=i*PI/10;
          part(0,r*cos(a),r*sin(a),o.w+.012,.041,.093,0x25323c,0,kit.cube,kit.solid,a);
        }
        const rim=sport?1.51:1.21;
        part(0,0,0,o.w+.024,rim*r,rim*r,steel,0,tire);
        part(0,0,0,o.w+.034,(rim-.2)*r,(rim-.2)*r,rubber,0,tire);
        part(0,0,0,o.w+.047,.47*r,.47*r,chrome,0,tire);
        const count=sport?5:7,offset=sport?.412:.344;
        for(let i=0;i<count;i++){
          const a=i*2*PI/count;
          part(0,offset*r*cos(a),offset*r*sin(a),o.w+.052,(sport?.55:.32)*r,.068,
            type==='hummer'?0x405060:chrome,0,kit.cube,kit.solid,a);
        }
        kit.build(wheel);
      }
      const hub=wheel.clone();
      hub.position.set(o.x,o.y,o.z);sled.add(hub);wheels.push(hub);
    }
    wheel.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
  }else if(type==='boat'){
    fan.position.set(0,1.548,-1.813);body.add(fan);
    for(let i=0;i<3;i++){
      const a=i*PI/3;
      part(0,0,0,.096,1.762,.054,rubber,a,box);
      for(const end of [-1,1])part(-end*.819*sin(a),end*.819*cos(a),0,.114,.123,.06,0xffad35,a,box);
    }
    kit.build(fan);
  }
  const lights=[-1,1].map(side=>kit.halo(side*track*.82,tailLight??(type==='semi'?.684:type==='suv'?1.164:.784),-tail,.94,0xff3014));
  body.add(...lights);
  // Fit instruments relative to the driver's eye so the larger tractor
  // and low sedan both have a clear view over the lip of the hood.
  const panelY=y-(type==='viper'?.322:cab?.366:.571),panelZ=z+(cab?.613:.773);
  part(x,panelY-.091,panelZ+.091,cab?.74:.58,.249,.23,rubber,0,box);
  kit.build(body);
  steering.position.set(x,panelY-.175,panelZ-.197);
  if(cab){
    const rim=new T.Mesh(new T.TorusGeometry(.196,.022,8,32),new T.MeshLambertMaterial({color:rubber}));
    steering.add(rim);body.add(steering);
    part(0,0,0,.391,.052,.061,steel,0,box);
    part(0,-.099,0,.048,.18,.04,steel,0,box);
    part(0,0,0,.133,.105,.087,rubber,0,box);
    kit.build(steering);
  }
  const gauge=kit.texture(384,160,()=>{});
  const dash=new T.Mesh(new T.PlaneGeometry(.397,.166),new T.MeshBasicMaterial({map:gauge}));
  dash.position.set(x,panelY,panelZ-.061);dash.rotation.set(.32,PI,0);body.add(dash);
  let last;
  return {sled,body,windows,update(p,reduce,cockpit){
    shade.visible=!p.flight;
    windows.visible=!cockpit;
    body.position.y=reduce?0:-p.compression;
    for(const hub of wheels){
      const flat=p.damage>=2&&hub.position.z>0&&hub.position.x>=0;
      hub.position.y=(flat?r*.63:r)+(reduce||p.flight?0:hubLift(p,hub.position.x,hub.position.z));
      hub.scale.set(1,flat?.63:1,flat?.63:1);
      hub.rotation.set(p.travel/r,hub.position.z>0?-.45*p.turn:0,0,'YXZ');
    }
    steering.rotation.z=p.turn*1.74;
    rotor.rotation[type==='heli'?'y':'z']=reduce?0:p.rotor||0;
    fan.rotation.z=reduce?0:p.travel*1.8;
    for(const o of lights)o.material.opacity=p.braking?.94:p.mount?.38:.08;
    const mph=Math.round(p.speed*2.23694),key=mph+':'+!!p.boost;
    if(last!==key){
      paintDial(gauge.image.getContext('2d'),mph,p.boost);
      gauge.needsUpdate=true;last=key;
    }
  }};
}
