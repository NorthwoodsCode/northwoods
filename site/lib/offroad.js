import * as T from '../vendor/three.module.min.js';
import {hubLift} from './suspension.js';
import {services} from './town-life.js';
import {paintDial} from './snowmobile.js';

const paint=0xc83e28,green=0x99c934,dark=0x172330,black=0x0e151f,steel=0x899ba8,
  chrome=0xd8e4e7,glass=0x1b3a4c,cream=0xfff1c8;
const {PI,sin,cos}=Math;

// +Z is forward in the model frame. Rigid parts are instanced together,
// with separate transforms for the suspension, steering and rolling wheels.
export function offroadModel(kit,type,role){
  const red=services[role]?.paint??(role==='plow'?0xe77922:role==='local'?0x2575a4:role==='logs'?0x267657:paint);
  const truck=type==='pickup'||type==='plow',r=truck?.46:.354,track=truck?.91:.58,axle=truck?1.49:.73;
  const {part,box,lamp}=kit;
  const sled=new T.Group(),body=new T.Group(),wheels=[],lights=[];
  sled.add(body);
  const shade=kit.shadow(truck?4.6:3.1,truck?7:4,.94);
  shade.position.y=.042;sled.add(shade);
  const tire=new T.CylinderGeometry(.5,.5,1,20).rotateZ(PI/2);
  const width=truck?.35:.39;
  // Clone the finished wheel's transforms, sharing its geometry and materials.
  const wheel=new T.Group();
  part(0,0,0,width,r*2,r*2,black,0,tire);
  for(let i=0;i<18;i++){
    const a=i*PI/9;
    part(0,r*cos(a),r*sin(a),width+.02,.056,.108,0x24313b,0,kit.cube,undefined,a);
  }
  part(0,0,0,width+.024,r*1.24,r*1.24,steel,0,tire);
  part(0,0,0,width+.035,r*.97,r*.97,dark,0,tire);
  part(0,0,0,width+.058,r*.49,r*.49,chrome,0,tire);
  for(let i=0;i<6;i++){
    const a=i*PI/3;
    part(0,.29*r*cos(a),.29*r*sin(a),width+.047,.058,.058,steel,0,tire);
  }
  kit.build(wheel);
  for(const side of [-1,1])for(const end of [-1,1]){
    const hub=wheel.clone();
    hub.position.set(side*track,r,end*axle);
    wheels.push(hub);sled.add(hub);
  }
  wheel.traverse(o=>{if(o.isInstancedMesh)o.dispose();});

  const panel=(x,y,z,w,h,d,color,tilt=0)=>part(x,y,z,w,h,d,color,0,box,undefined,tilt);
  const light=(x,y,z,w,h,d,color)=>part(x,y,z,w,h,d,color,0,box,lamp);
  function tail(x,y,z){
    light(x,y,z,truck?.165:.26,truck?.33:.086,.06,0xd2281b);
    const halo=kit.halo(x,y,z-.04,.8,0xff2b13);
    body.add(halo);lights.push(halo);
  }
  const windows=new T.Group();body.add(windows);
  if(truck){
    // Long bed with ribbed liner, inset tailgate, tow hitch and two-tone cab.
    panel(0,.56,0,1.72,.38,4.66,dark);
    panel(0,.82,-.02,1.96,.25,4.68,red);
    panel(0,.954,-1.41,1.78,.065,1.78,black);
    for(let i=-5;i<=5;i++)panel(i*.14,1,-1.39,.047,.025,1.69,0x384553);
    panel(0,1.05,-2.34,1.92,.52,.12,red);
    panel(0,1.3,-2.34,1.92,.068,.145,dark);
    panel(0,1.17,-2.412,.34,.085,.03,black);
    panel(0,1,-2.41,.69,.05,.035,chrome);
    panel(0,.658,-2.41,2.05,.18,.22,steel);
    panel(0,.68,-2.534,.39,.145,.04,cream);
    panel(0,.415,-2.45,.18,.11,.38,black);
    panel(0,.51,-2.59,.075,.09,.08,steel);
    panel(0,1.09,-.53,1.94,.41,.16,red);
    panel(0,1.6,-.6,.045,.68,.045,dark);
    panel(0,1.97,.16,1.96,.15,1.7,cream);
    panel(0,1.89,-.63,.49,.08,.06,black);
    light(0,1.9,-.672,.39,.045,.04,0xff3921);
    panel(0,1.08,1.75,1.96,.44,1.18,red,.05);
    panel(0,1.315,1.76,1.1,.065,1.05,red,.05);
    panel(0,1.017,2.36,1.42,.434,.065,dark);
    for(let i=0;i<4;i++)panel(0,.86+i*.094,2.408,1.24,.032,.048,steel);
    panel(0,.662,2.36,2.09,.21,.26,steel);
    for(const side of [-1,1]){
      const x=side*.95;
      panel(x,1.091,-1.41,.14,.45,1.86,red);
      panel(x,1.318,-1.44,.15,.07,1.91,dark);
      panel(x,1.05,.42,.13,.5,1.95,red);
      panel(x*1.074,1.1,.12,.024,.084,4.41,cream);

      panel(x,1.63,-.49,.133,.7,.146,red);
      panel(x,1.6,1.065,.127,.808,.116,red,-.43);
      panel(x*1.1,1.2,-.238,.051,.061,.243,chrome);
      panel(x*1.126,1.406,.863,.284,.15,.16,dark);
      panel(x*1.138,1.406,.773,.23,.103,.013,steel);
      panel(x*1.06,.515,0,.21,.11,1.76,steel);
      for(const end of [-1,1])panel(side*.976,.986,end*axle,.246,.146,1.17,dark);
      light(side*.809,1.1,2.362,.32,.19,.08,cream);
      light(side*.86,.91,2.37,.21,.077,.07,0xffae38);
      tail(side*.86,1.072,-2.407);
    }
    kit.build(body);
    panel(0,1.61,-.56,1.81,.69,.06,glass);
    for(const x of [-.95,.95])panel(x,1.61,.27,.05,.644,1.52,glass);
    kit.build(windows);
    const windshield=new T.Mesh(new T.PlaneGeometry(1.84,.76),
      new T.MeshLambertMaterial({color:glass,side:T.DoubleSide}));
    windshield.position.set(0,1.615,1.07);windshield.rotation.x=-.43;windows.add(windshield);
    panel(0,1.211,.94,1.89,.18,.53,dark);
    for(const side of [-1,1]){
      panel(side*.69,1.198,.662,.251,.116,.06,black);
      for(let i=0;i<3;i++)panel(side*.69,1.163+.031*i,.629,.218,.009,.012,steel);
    }
  }else{
    panel(0,.44,0,.79,.49,1.82,dark);
    panel(0,.79,0,.86,.24,2.02,green);
    panel(0,.93,-.199,.54,.19,1.19,black);
    panel(0,.95,.63,.67,.264,.74,green,.23);
    panel(0,.68,1.058,.76,.27,.15,black);
    for(let i=0;i<3;i++)panel(0,.603+.065*i,1.151,.512,.031,.03,steel);
    for(const side of [-1,1]){
      panel(.51*side,.4,0,.35,.086,.84,dark);
      for(const end of [-1,1]){
        panel(side*.54,.815,end*.738,.44,.133,.837,green);
        panel(side*.49,.907,end*.82,.046,.055,.52,dark);
        part(side*.399,.53,end*.73,.084,.54,.13,0xef8030,.42*side,box);
        for(let i=0;i<3;i++)panel(0,.926,end*(.661+i*.137),1.087,.045,.035,dark);
      }
      light(side*.425,.758,1.129,.34,.159,.096,cream);
      tail(side*.42,.752,-1.146);
      panel(side*.55,.62,-1.03,.149,.13,.38,steel);
    }
    panel(0,.47,-1.071,1.04,.093,.141,dark);
    panel(0,1.156,.45,.1,.4,.101,steel,-.3);
  }
  kit.build(body);

  const steering=new T.Group();
  body.add(steering);
  if(truck){
    steering.position.set(.391,1.133,.455);
    const rim=new T.Mesh(new T.TorusGeometry(.213,.023,8,32),new T.MeshLambertMaterial({color:black}));
    steering.add(rim);
    panel(0,0,0,.463,.047,.04,steel);
    panel(0,-.116,0,.06,.201,.044,steel);
    panel(0,0,0,.194,.132,.092,dark);
    panel(0,.209,0,.029,.045,.048,cream);
  }else{
    steering.position.set(0,1.333,.403);
    panel(0,0,0,1.23,.063,.057,steel);
    for(const side of [-1,1]){
      panel(.531*side,0,0,.257,.105,.104,black);
      panel(.368*side,.026,0,.096,.124,.118,dark);
      panel(.368*side,.072,0,.048,.048,.119,red);
      panel(.496*side,0,.131,.294,.033,.044,steel);
    }
  }
  kit.build(steering);
  const gauge=kit.texture(384,160,()=>{});
  const dash=new T.Mesh(new T.PlaneGeometry(.385,.16),new T.MeshBasicMaterial({map:gauge}));
  dash.rotation.set(.38,PI,0,'XYZ');
  dash.position.set(truck?.391:0,truck?1.404:1.389,truck?.804:.62);
  body.add(dash);
  panel(dash.position.x,dash.position.y-.026,dash.position.z+.06,.44,.219,.098,dark,.38);
  kit.build(body);
  let last;
  return {sled,body,windows,update(p,reduce,cockpit){
    shade.visible=!p.flight;
    windows.visible=!cockpit;
    for(const hub of wheels){
      hub.position.y=r+(reduce||p.flight?0:hubLift(p,hub.position.x,hub.position.z));
      hub.rotation.set(p.travel/r,hub.position.z>0?-.45*p.turn:0,0,'YXZ');
    }
    if(truck)steering.rotation.z=p.turn*1.74;
    else steering.rotation.y=-.31*p.turn;
    body.position.y=reduce?0:-p.compression;
    for(const o of lights)o.material.opacity=p.braking?.98:p.mount?.44:.1;
    const mph=Math.round(p.speed*2.23694),key=mph+':'+!!p.boost;
    if(last!==key){
      paintDial(gauge.image.getContext('2d'),mph,p.boost);
      gauge.needsUpdate=true;last=key;
    }
  }};
}
