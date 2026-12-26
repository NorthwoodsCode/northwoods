import * as T from '../vendor/three.module.min.js';
import {hubLift} from './suspension.js';
import {vehicles} from './fleet.js';
import {fleetShapes} from './fleet-shapes.js';
import {paintDial} from './snowmobile.js';

const {PI,sin,cos}=Math;
const rubber=0x101925,steel=0x8799a6,chrome=0xe0edf7;

// Average the reflections across adjacent panels, including different
// colors of paint. Preserve hard breaks at the bumper and window pillars.
function smoothPanels(panels){
  const seams=new Map(),point=new T.Vector3();
  for(const geo of panels){
    const {normal,position}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const key=point.fromBufferAttribute(position,i).toArray().join('/');
      if(!seams.has(key))seams.set(key,[]);
      seams.get(key).push({normal,i,n:new T.Vector3().fromBufferAttribute(normal,i)});
    }
  }
  for(const seam of seams.values())for(const {normal,i,n} of seam){
    point.set(0,0,0);
    for(const neighbor of seam)if(neighbor.n.dot(n)>.67)point.add(neighbor.n);
    point.normalize();normal.setXYZ(i,point.x,point.y,point.z);
  }
}

function rearPlate(kit,body,sport){
  const map=kit.texture(384,144,c=>{
    c.fillStyle='#f5edd8';c.fillRect(0,0,384,144);
    c.fillStyle='#ab2426';c.fillRect(0,0,384,34);
    c.textAlign='center';c.fillStyle='#fff4e2';c.font='bold 30px sans-serif';
    c.fillText('WISCONSIN',192,28);
    c.fillStyle='#112a38';c.font='bold 96px monospace';
    c.fillText(sport?'V10-51':'EV-4X4',192,122);
    c.fillStyle='#165f42';c.fillRect(0,132,384,12);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(sport?.306:.448,sport?.116:.154),
    new T.MeshLambertMaterial({map}));
  plate.position.set(0,sport?.493:.572,sport?-2.271:-2.771);plate.rotation.y=PI;
  body.add(plate);
}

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
    const curved=[];
    for(const [color,vertices] of panels){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.computeVertexNormals();curved.push(geo);
      part(0,0,0,1,1,1,color,0,geo,kit.solid);
    }
    if(curved.length)smoothPanels(curved);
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
    const wheel=new T.Group(),sport=type==='viper',electric=type==='hummer';
    if(sport||electric)rearPlate(kit,body,sport);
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
        if(sport||electric){
          // Stepped rotor behind the spokes, recessed hub and lug nuts.
          part(0,0,0,o.w+.038,(rim-.35)*r,(rim-.35)*r,0x57616b,0,tire);
          part(0,0,0,o.w+.041,.58*r,.58*r,0x213143,0,tire);
          part(0,0,0,o.w+.064,.29*r,.29*r,0x213143,0,tire);
          for(let i=0;i<(sport?6:8);i++){
            const a=i*2*PI/(sport?6:8);
            part(0,.191*r*cos(a),.191*r*sin(a),o.w+.071,.068*r,.068*r,chrome,0,tire);
          }
        }
        part(0,0,0,o.w+.047,.47*r,.47*r,chrome,0,tire);
        const count=sport?5:7,offset=sport?.412:.344;
        for(let i=0;i<count;i++){
          const a=i*2*PI/count;
          part(0,offset*r*cos(a),offset*r*sin(a),o.w+.052,(sport?.55:.32)*r,.068,
            electric?0x263847:chrome,0,kit.cube,kit.solid,a);
          if(sport||electric){
            const b=a+.104;
            part(0,offset*r*cos(b),offset*r*sin(b),o.w+.057,.51*r,.023,steel,0,kit.cube,kit.solid,b+.16);
          }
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
  if(cab){
    // Recess the dial in a metal bezel. Keep the top of the wheel below
    // the digits at the driver's eye point, even in the low coupe.
    for(const k of [-1,1]){
      part(x+k*.208,panelY,panelZ-.06,.014,.181,.017,steel,0,box,kit.solid,.32);
      part(x,panelY+k*.087,panelZ-.06+k*.029,.421,.009,.016,steel,0,box);
    }
  }
  kit.build(body);
  steering.position.set(x,panelY-.222,panelZ-.197);
  if(cab){
    const rim=new T.Mesh(new T.TorusGeometry(.196,.022,8,32),new T.MeshLambertMaterial({color:rubber}));
    steering.add(rim);body.add(steering);
    part(0,0,0,.391,.052,.061,steel,0,box);
    part(0,-.099,0,.048,.18,.04,steel,0,box);
    part(0,0,0,.133,.105,.087,rubber,0,box);
    part(0,.196,0,.021,.045,.048,type==='viper'?0xe31724:steel,0,box);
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
