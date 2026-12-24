import * as T from '../vendor/three.module.min.js';
import {hubLift} from './suspension.js';
import {paintDial} from './snowmobile.js';
const {PI}=Math,iron=0x293447,red=0xc72e1e,cream=0xffebc6;

export function modelGroup(kit,x,z,angle,draw,y=0){
  const node=new T.Group();
  kit.build(kit.scene);
  kit.scene.add(node);node.position.set(x,y,z);node.rotation.y=angle;
  const attach=object=>{node.add(object);return object;};
  draw({...kit,scene:node,halo:(...args)=>attach(kit.halo(...args)),shadow:(...args)=>attach(kit.shadow(...args))});
  kit.build(node);
  return node;
}
// The windshield, instruments and steering column move with the actual sled.
function cockpit(kit,sled){
  const {part,box,ball}=kit;
  const rubber=0x12202a,aluminum=0x9eabb3;
  const windshield=new T.PlaneGeometry(1.05,.55,20,1);
  const glass=windshield.attributes.position;
  for(let i=0;i<glass.count;i++){
    const x=glass.getX(i),y=glass.getY(i);
    glass.setXYZ(i,x,y-x*x*.28,-x*x*.62);
  }
  const shield=new T.Mesh(windshield,new T.MeshBasicMaterial({
    color:0x284958,transparent:true,opacity:.38,side:T.DoubleSide,depthWrite:false
  }));
  shield.position.set(0,1.34,1.1);shield.rotation.x=-.48;sled.add(shield);
  const rim=new T.CatmullRomCurve3(Array.from({length:21},(_,i)=>new T.Vector3().fromBufferAttribute(glass,i)));
  shield.add(new T.Mesh(new T.TubeGeometry(rim,20,.012,6),new T.MeshLambertMaterial({color:rubber})));

  const gauge=kit.texture(384,160,()=>{});
  const display=new T.Mesh(new T.PlaneGeometry(.42,.175),new T.MeshBasicMaterial({map:gauge}));
  display.rotation.set(.51,PI,0,'XYZ');display.position.set(0,1.44,.694);sled.add(display);
  part(0,1.414,.744,.5,.244,.103,rubber,0,box,undefined,.51);
  for(const side of [-1,1]){
    part(.23*side,1.447,.7,.02,.02,.02,aluminum,0,ball);
    part(.365*side,1.27,.79,.218,.127,.36,0x2f3942,0,box,undefined,.25);
    for(let j=0;j<4;j++)part(side*.365,1.312+j*.017,.68+j*.066,.158,.014,.026,rubber,0,box,undefined,.25);
  }
  kit.build(sled);
  const bars=modelGroup(kit,0,.33,0,()=>{
    part(0,0,0,1.1,.065,.065,aluminum,0,box);
    part(0,.01,0,.285,.099,.104,rubber,0,box);
    for(const side of [-1,1]){
      part(side*.494,0,0,.29,.092,.102,rubber,0,box);
      for(let j=0;j<9;j++)part(side*(.414+j*.024),0,0,.012,.098,.108,0x384750,0,box);
      part(side*.356,.012,0,.072,.114,.12,iron,0,box);
      part(side*.356,.063,-.02,.045,.027,.044,side>0?0xcc3320:0xffac28,0,box);
      part(side*.496,.039,.105,.26,.023,.031,aluminum,0,box,undefined,0,-.18*side);
      part(side*.553,.042,.205,.312,.158,.087,0xff741c,.11*side,box,undefined,.3,.28*side);
    }
  },1.35);
  sled.add(bars);
  let lastMph,lastBoost;
  return p=>{
    bars.rotation.y=-.23*p.turn;
    const mph=Math.round(p.speed*2.23694),boosting=!!p.boost;
    if(mph===lastMph&&boosting===lastBoost)return;
    lastMph=mph;lastBoost=boosting;
    paintDial(gauge.image.getContext('2d'),mph,boosting);
    gauge.needsUpdate=true;
  };
}

// One articulated machine for the scenic loop and the open valley.
// +Z points through the nose. Keep the skis and belt on the ground while
// the sprung chassis, handlebars and rider move together.
export function snowmobileModel(kit){
  const {part,box,ball,lamp}=kit;
  const amber=0xff741c,rubber=0x162432;
  const sled=new T.Group();kit.scene.add(sled);
  const assembly=draw=>{
    const node=modelGroup(kit,0,0,0,draw);
    sled.add(node);return node;
  };
  let tail,shade;
  assembly(q=>{
    // Track, cleats, running boards and suspension.
    part(0,.30,-.56,.78,.56,2.04,rubber,0,box);

    for(const side of [-1,1]){
      for(let i=0;i<4;i++)part(side*.39,.31,-1.29+i*.48,.11,.37,.37,iron,0,ball);
    }
    shade=q.shadow(2.72,5.13,.94);shade.position.set(0,.068,0);
  });
  const belt=assembly(()=>{
    for(let i=0;i<16;i++)part(0,.045,-1.54+i*.126,.87,.105,.047,0x394858,0,box);
  });
  const skis=[-1,1].map(side=>{
    const ski=assembly(()=>{
      part(0,.11,0,.23,.12,1.65,rubber,0,box);
      part(0,.199,.91,.22,.122,.47,amber,0,box,undefined,-.48);
    });
    ski.position.set(side*.68,0,1.02);return ski;
  });
  const body=assembly(q=>{
    for(const side of [-1,1]){
      part(side*.51,.545,-.47,.35,.083,2.21,iron,0,box);
      for(let i=0;i<12;i++)part(side*.57,.591,-1.41+i*.15,.18,.034,.055,0xa4bbc6);
      part(side*.68,.37,.99,.111,.6,.126,0xb7cfd6,side*.23,box);
      part(side*.535,.451,1.1,.134,.721,.179,red,side*.59,box);
      part(side*.544,.77,.41,.12,.39,1.52,red,0,box,undefined,-.11);
      part(side*.584,.811,.49,.06,.08,1.26,cream,0,box,undefined,-.11);
    }
    part(0,.65,-.42,1.15,.286,2.4,amber,0,box);
    part(0,.844,-.41,.879,.18,1.78,rubber,0,box);
    part(0,.675,-1.637,.772,.12,.06,0xff3117,0,box,lamp);
    tail=q.halo(0,.67,-1.69,1.22,0xff361a);
    part(0,.876,1.09,1.19,.68,1.43,amber,0,box,undefined,.24);
    part(0,.683,1.726,.81,.25,.12,rubber,0,box);
    part(0,1.039,1.595,.785,.16,.146,cream,0,box,lamp);
    part(0,1.146,.444,.096,.46,.103,iron,0,box,undefined,-.4);
  });
  const instruments=cockpit(kit,body);
  return {sled,body,update(p,reduce=false){
    shade.visible=!p.flight;
    instruments(p);
    for(const ski of skis){
      ski.position.y=reduce||p.flight?0:hubLift(p,ski.position.x,1);
      ski.rotation.y=-.48*p.turn;
    }
    belt.position.z=reduce?0:-((p.travel??p.distance??0)%.126);
    body.position.y=reduce?0:-(p.compression||0);
    tail.material.opacity=p.braking?1:p.mount?.48:.12;
    tail.scale.setScalar(p.braking?2.5:1.12);
  }};
}
