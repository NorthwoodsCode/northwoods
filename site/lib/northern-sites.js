import {dartShacks} from './dart-venues.js';
import {dartboard} from './dartboard.js';
import {fishingSpots} from './ice-fishing.js';
// Town assemblies are rigid instanced parts. Moving gears, the Hodag's
// neck and the signal arms pivot around their own local bearings.
import * as T from '../vendor/three.module.min.js';
import {batch,label} from './settlement.js';
import {glow} from './weapons.js';
import {stoveSmoke} from './powder.js';
import {lakeHuts,sledMarks} from './waystations.js';
import {distance,ground} from './region.js';
import {rhinelander,conover,boulder,border,pawTrail,clues,gates,shanties,levers,pumps,lookout,beacon} from './lakeland.js';

const {PI,sin,cos}=Math;
const brass=0xcf8741,iron=0x24333a,black=0x152129,wood=0x704331,rust=0xaa4224,
  spruce=0x206359,amber=0xffc477,green=0x53ffd3,snow=0xb5d2de,ivory=0xffebbc;
const local=(parent,light,x,y,z)=>batch(parent,light,{x,z},y);
function wheel(parent,light,x,y,z,r){
  const b=local(parent,light,x,y,z);
  for(let j=0;j<24;j++){
    const a=j*PI/12,u=cos(a),v=sin(a);
    b.box(.87*u,.87*v,0,.145,.244,.2,brass,0,0,a);
    b.box(.977*u,.977*v,0,.132,.105,.152,iron,0,0,a);
    if(j%3===0){
      b.box(.46*u,.46*v,0,.81,.097,.12,brass,0,0,a);
      b.rod(.87*u,.87*v,.108,.039,.059,amber,PI/2);
    }
  }
  b.rod(0,0,0,.27,.32,iron,PI/2);b.rod(0,0,.17,.18,.12,brass,PI/2);
  const group=b.finish();group.scale.setScalar(r);return group;
}
function roof(b,y,w,d,paint){
  for(const side of [-1,1]){
    b.box(side*w*.51,y,0,w*1.14,.19,d,paint,0,0,-side*.39);
    b.box(side*w*.51,y+.2,0,w*1.14,.26,d,snow,0,0,-side*.39);
    for(let j=-2;j<=2;j++)b.round(side*w*1.018,y-w*.192,j*d*.19,.13,.36+.11*cos(j*4),.11,snow);
  }
}
function windowPane(b,x,y,z,w,h){
  b.box(x,y,z,w+.21,h+.21,.13,black);
  b.box(x,y,z+.08,w,h,.07,amber);
  for(const j of [-1,0,1])b.box(x+j*w*.29,y,z+.134,.055,h,.04,iron);
  b.box(x,y,z+.14,w,.067,.04,iron);
  b.box(x,y-h*.5,z+.165,w+.39,.14,.32,snow);
}
function marks(parent,light,p,index,bear){
  const b=batch(parent,light,p),lamp=glow(b.group);
  if(bear){
    for(let j=-1;j<=2;j++){
      const x=(j%2)*.29,z=-j*.73;
      const y=ground(p.x+x,p.z+z)-b.group.position.y;
      b.round(x,y+.04,z,.185,.058,.244,iron);
      for(let k=-2;k<=2;k++)b.round(x+k*.089,y+.057,z-.21+.018*k*k,.044,.053,.07,iron);
    }
  }else if(!index){
    for(let i=-2;i<=2;i++){
      b.box(i*.29,.041,0,.09,.08,1.62,iron,0,.25);
      b.rod(i*.31,.093,.68,.09,.16,brass);
    }
  }else{
    const gear=wheel(b.group,light,0,.24,0,.85);gear.rotation.x=-1.37;
    b.box(-.58,.22,-.53,.17,.41,.68,brass,.36,0,.46);
  }
  b.finish();
  return (s,t)=>{
    const progress=bear?s.trips.tracker:s.trips.hodag;
    b.group.visible=distance(s,p)<57;
    lamp(0,.29+.082*sin(t*2),0,2.6,progress===index?0xffb744:green,progress===index?1.6:progress>index?.28:0);
  };
}

function foundry(parent,light,sign){
  const b=batch(parent,light,{x:179,z:-581});
  b.box(0,2,0,11.4,4,5.1,0x743527);
  for(let j=-5;j<=5;j++)b.box(j,2,2.58,.123,4,.123,iron);
  for(let j=0;j<10;j++)b.box(0,4+.224*j,2.38,11.5-j*1.18,.222,.12,wood);
  roof(b,5.16,6,6.2,iron);
  for(const side of [-1,1]){
    windowPane(b,4.1*side,2.02,2.66,2,2.23);
    const h=side===1?8.1:6.9;
    b.rod(4.51*side,h*.5,-.82,.57,h,iron);
    for(let i=0;i<4;i++)b.rod(4.51*side,h-.18-.55*i,-.82,.62,.12,brass);
    b.rod(4.51*side,h-.04,-.82,.65,.11,snow);
  }
  b.box(0,1.89,2.65,5.54,3.78,.25,black);
  for(let i=0;i<13;i++){
    const a=PI*i/12;
    b.box(cos(a)*2.65,2.52+sin(a)*1.43,2.84,.42,.62,.33,brass,0,0,a);
  }
  sign(b,'RHINELANDER   •   IRON WORKS',0,4.72,3.19,6.91);
  // A horned forest creature assembled from riveted bronze scales.
  const animal=local(b.group,light,0,0,3.62);
  animal.round(.16,1.31,0,1.53,.75,.68,spruce);
  for(let i=-3;i<=3;i++){
    const r=Math.sqrt(1-i*i*.056),x=i*.4+.13;
    animal.rod(x,1.31,0,r*.77,.087,i%2?brass:iron,0,PI/2);
    animal.cone(x,1.34+.88*r,0,.17,.53*r,brass);
    for(const side of [-1,1])animal.round(x,1.39,r*.75*side,.059,.059,.054,ivory);
  }
  for(let i=0;i<8;i++){
    const r=.339-i*.034;
    animal.round(1.36+.22*i,1.29-.4*sin(i*.45),-.11*i,r+.089,r,r,spruce);
    animal.cone(1.36+.22*i,1.29-.4*sin(i*.45)+r,-.11*i,.086,.28,brass);
  }
  for(const end of [-1,1])for(const side of [-1,1]){
    const x=end*.86,z=side*.516;
    animal.round(x,.95,z,.43,.58,.34,iron);
    animal.rod(x,.989,z+side*.31,.23,.11,brass,PI/2);
    animal.rod(x,.47,z,.21,.68,spruce);
    animal.round(x-.09,.209,z,.41,.18,.29,iron);
    for(let k=-1;k<=1;k++)animal.round(x-.38,.178,z+k*.15,.19,.078,.071,ivory);
  }
  // Copper ribs, boiler pipes and backlit steam vents around the brass spine.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=j*.39-.93,r=.68+.083*cos(x*2);
      animal.beam([x,1.93,.43*side],[x+.21,1.38,r*side],.059,brass);
      animal.beam([x+.21,1.38,r*side],[x+.06,.97,(r-.06)*side],.053,iron);
      animal.round(x+.21,1.35,(r+.036)*side,.048,.061,.046,amber);
    }
    animal.rod(.47,2.06,side*.45,.14,.85,iron);
    for(let j=0;j<4;j++)animal.rod(.47,2.13+j*.112,side*.45,.156,.046,j%2?brass:amber);
  }
  const head=local(animal.group,light,-1.18,1.57,0);
  head.round(-.21,.04,0,.62,.63,.65,spruce);
  head.round(-.64,-.013,0,.57,.285,.562,0x37756a);
  head.round(-1.03,.052,0,.227,.18,.446,iron);
  const jaw=local(head.group,light,-.36,-.274,0);
  jaw.round(-.373,-.113,0,.477,.134,.49,brass);
  const eyes=[];
  for(const side of [-1,1]){
    const z=side*.531;
    head.round(-.524,.206,z,.183,.161,.123,iron);
    head.round(-.566,.217,z*1.124,.111,.091,.082,amber);
    head.beam([-.239,.38,z*.57],[-.26,.87,z*1.52],.121,brass);
    head.cone(-.26,1.01,z*1.52,.121,.48,ivory);
    head.beam([-.31,.32,z*1.12],[-.78,.394,z*.95],.063,brass);
    for(let k=0;k<5;k++)jaw.cone(-k*.151-.087,.023,z*.75,.052,k===4?.28:.18,ivory);
    eyes.push(glow(head.group));
  }
  jaw.finish();head.finish();animal.finish();b.finish();
  const pin=glow(b.group);
  return (s,t)=>{
    b.group.visible=distance(s,rhinelander)<116;
    const awake=s.trips.hodag===3;
    head.group.rotation.set(0,awake?.71+.19*sin(t*1.05):.5,awake?-.12+.095*cos(t*2):.54);
    jaw.group.rotation.z=awake?.29+.19*sin(t*3):.018;
    const fight=s.boss?.type==='hodag'?s.boss:null;
    animal.group.position.set(0,awake?.025*sin(t*4):-.165,fight?15:3.62);
    animal.group.rotation.y=fight?-PI/2-fight.heading:0;
    if(fight){
      const reel=Math.max(0,(fight.hit-s.time)/.8);
      head.group.rotation.y=.21*sin(t*1.4);
      head.group.rotation.z+=.27*reel-(fight.attack?.24:0);
      jaw.group.rotation.z+=fight.attack?.34:0;
      animal.group.position.y+=.17*reel;
      animal.group.position.x=fight.x-rhinelander.x;
      animal.group.position.y+=fight.y-b.group.position.y;
      animal.group.position.z=fight.z-rhinelander.z+7;
    }
    animal.group.scale.setScalar(fight?1.46:1);
    eyes.forEach((fn,j)=>fn(-.59,.245,j?.656:-.656,.81,fight?.hp?0xff4828:0x66ffb4,awake?.88:0));
    pin(0,3.89,3.3,1.78,awake?green:amber,awake?.42:.36);
  };
}

function fishingHole(parent,light,p){
  const b=batch(parent,light,p);
  b.rod(0,.025,0,.56,.05,snow);
  b.rod(0,.054,0,.42,.02,0x0b3851);
  for(const side of [-1,1])b.box(-.68,.074,0,.14,.115,1.12,wood,0,side*.79);
  b.rod(-.68,.86,0,.034,1.6,iron);
  b.box(-.94,1.44,0,.55,.36,.045,0xff3616);
  b.box(-.78,1.44,0,.055,.36,.054,ivory);
  b.beam([-.89,.18,0],[.04,.79,0],.039,brass);
  b.beam([.04,.79,0],[.04,.07,0],.008,ivory);
  b.round(.04,.105,0,.064,.096,.064,0xff4726);
  b.rod(.79,.205,0,.205,.41,spruce);
  b.rod(.79,.39,0,.228,.07,brass);
  b.rod(.79,.43,0,.195,.03,black);
  b.finish();
  const lamp=glow(b.group);
  return s=>{
    b.group.visible=distance(s,p)<85;
    if(b.group.visible)lamp(-.68,1.63,0,.64,0xff9235,.8);
  };
}

const chimney={x:-1.23,y:4.3,z:.52};
function fishingHut(parent,light,p,face){
  const b=batch(parent,light,p);
  b.box(0,1.34,0,3.8,2.58,3.18,p.paint);
  // Board-and-batten siding with a closed gable under the snow cap.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++)b.box(0,2.66+.14*j,side*1.54,3.76-.62*j,.15,.11,p.paint);
    for(let j=-4;j<=4;j++)b.box(side*1.91,1.36,.36*j,.044,2.54,.056,p.paint);
    b.box(side*1.84,1.37,1.6,.114,2.57,.098,wood);
    b.box(0,.26,side*1.59,3.84,.18,.1,wood);
    b.box(side*1.3,.105,0,.25,.21,4.31,iron);
  }
  roof(b,3,2.23,3.8,wood);
  const darts=dartShacks.some(v=>v.hut===p);
  if(darts){
    b.box(-.8,1.52,1.66,1.49,1.62,.14,wood);
    b.rod(-.8,1.54,1.77,.66,.14,black,PI/2);
    const board=new T.Mesh(new T.PlaneGeometry(1.32,1.32),new T.MeshBasicMaterial({map:face,alphaTest:.45}));
    board.position.set(-.8,1.54,1.85);b.group.add(board);
    b.box(-.8,2.33,1.78,1.58,.11,.46,iron);
    b.box(-.8,2.26,1.88,1.15,.06,.18,amber);
    b.box(-.8,2.42,1.78,1.64,.1,.47,snow);
  }else windowPane(b,-.77,1.56,1.66,1.07,.82);
  b.box(.5,1.55,-1.62,1.18,.96,.11,iron);
  b.box(.5,1.55,-1.69,1.04,.82,.06,amber);
  b.box(.5,1.55,-1.74,.058,.84,.04,wood);
  b.box(.5,1.55,-1.74,1.06,.058,.04,wood);
  b.box(.5,1.1,-1.76,1.32,.12,.28,snow);
  b.box(.89,1.1,1.63,1.09,2.21,.116,black);
  for(let i=-2;i<=2;i++)b.box(.89+i*.196,1.11,1.71,.19,2.04,.08,wood);
  for(const y of [.49,1.83])b.box(1.21,y,1.78,.42,.09,.042,iron);
  b.rod(.56,1.11,1.8,.069,.14,brass,PI/2);
  b.rod(chimney.x,3.51,chimney.z,.107,1.53,iron);
  b.rod(chimney.x,4.15,chimney.z,.13,.08,brass);
  b.cone(chimney.x,chimney.y,chimney.z,.21,.155,iron);
  // Brass hurricane lantern hanging from the eave beside the door.
  b.rod(1.63,2.21,1.85,.024,.52,black);
  b.rod(1.63,1.81,1.85,.119,.32,amber);
  for(const y of [1.63,2])b.rod(1.63,y,1.85,.158,.066,brass);
  for(const side of [-1,1])b.rod(1.63+side*.127,1.81,1.85,.017,.35,iron);
  b.cone(1.63,2.08,1.85,.174,.138,black);
  b.finish();
  const pane=glow(b.group),lantern=glow(b.group);
  return s=>{
    const d=distance(s,p);
    b.group.visible=d<213;
    if(!b.group.visible)return;
    const strength=(1-.68*s.sky.day+.48*s.sky.storm)*Math.min(1,(213-d)/55);
    if(darts)pane(-.8,2.25,2,.94,0xffb764,.44*strength,.32);
    else pane(-.77,1.56,1.84,2.2,0xff912d,.94*strength,1.19);
    lantern(1.63,1.83,2,1.26+Math.min(d,150)*.015,0xffb543,(.56+Math.min(1.14,d*.039))*strength);
  };
}

// One ribbon follows the bend. Cross-track metres keep the skis the same
// distance apart through the turn, with churned powder between them.
function sledTracks(parent){
  const last=sledMarks.length-1,strip=new T.PlaneGeometry(2,1,1,last);
  const {position,uv}=strip.attributes;
  let length=0;
  sledMarks.forEach((p,i)=>{
    const a=sledMarks[Math.max(0,i-1)],b=sledMarks[Math.min(last,i+1)];
    length+=distance(p,a);
    const span=distance(a,b);
    for(let j=0;j<2;j++){
      const side=1-2*j;
      position.setXYZ(2*i+j,p.x+side*(a.z-b.z)/span,.016,p.z+side*(b.x-a.x)/span);
      uv.setXY(2*i+j,side,length);
    }
  });
  const marks=new T.Mesh(strip,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{total:{value:length}},
    vertexShader:`
      varying vec2 st;
      varying float fade;
      void main(){
        st=uv;
        vec4 view=modelViewMatrix*vec4(position,1.);
        fade=1.-smoothstep(18.,49.,-view.z);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float total;
      varying vec2 st;
      varying float fade;
      void main(){
        float grain=fract(sin(dot(floor(st*34.),vec2(43.6,9.83)))*941.43);
        float x=abs(st.x+.041*(grain-.5)+.012*sin(st.y*6.));
        float ski=1.-smoothstep(.035,.101,abs(x-.52));
        float tread=(1.-smoothstep(.16,.26,x))*(.6+.34*sin(38.*st.y+14.*x));
        float powder=.29*(1.-smoothstep(.44,.85,x));
        float alpha=(.54*ski+.36*tread+powder)*(.29+.57*grain);
        alpha*=fade*smoothstep(0.,9.,min(st.y,total-st.y));
        gl_FragColor=vec4(.71,.86,.97,alpha);
      }`
  }));
  parent.add(marks);
  return marks;
}

function lakeVillage(parent,light,face){
  const huts=lakeHuts.map(p=>fishingHut(parent,light,p,face));
  const tracks=sledTracks(parent);
  const smoke=stoveSmoke(parent,lakeHuts.map(p=>({x:p.x+chimney.x,y:chimney.y,z:p.z+chimney.z})));
  return (s,t)=>{
    for(const draw of huts)draw(s);
    const d=distance(s,lakeHuts[1]);
    tracks.visible=d<110;
    smoke(s,d<171?t:0);
  };
}

function frozenCourse(parent,light,sign,face){
  const course=gates.map((p,i)=>{
    const b=batch(parent,light,p),lights=[];
    for(const side of [-1,1]){
      const x=side*4;
      b.rod(x,2.2,0,.19,4.5,iron);
      b.rod(x,.26,0,.46,.64,brass);
      for(let j=0;j<5;j++)b.rod(x,1+j*.72,0,.211,.27,j%2?rust:snow);
      b.box(x,4.38,0,.53,.68,.53,amber);b.cone(x,4.96,0,.52,.52,spruce);
      b.beam([x,2.81,0],[x*.65,4.26,0],.094,brass);
      lights.push(glow(b.group));
    }
    b.box(0,4.26,0,8,.24,.27,wood);b.box(0,4.44,0,8,.14,.37,snow);
    sign(b,'EAGLE RIVER    ◆    0'+(i+1),0,4.32,.23,5.65);
    b.finish();
    return (s,t)=>{
      b.group.visible=distance(s,p)<156;
      const active=s.trips.iceRun===i;
      lights.forEach((f,j)=>f(j?4:-4,4.38,.32,active?3.4:2.6,
        active?0xffb236:s.trips.iceRun>i?green:0x4cbaff,active?1+.14*sin(4*t):.78));
    };
  });
  const huts=shanties.map(p=>fishingHut(parent,light,p,face));
  return (s,t)=>{
    course.forEach(draw=>draw(s,t));
    for(const draw of huts)draw(s);
  };
}

function shelter(parent,light,sign){
  const b=batch(parent,light,lookout);
  roof(b,3.93,4.39,5.94,spruce);
  for(let i=0;i<12;i++){
    b.rod(0,.14+i*.26,-2.45,.153,7.9,wood,0,PI/2);
    if(i<4)for(const x of [-3.8,3.8])b.rod(x,.14+i*.26,0,.153,5,wood,PI/2);
  }
  for(const x of [-3.77,3.77]){
    b.rod(x,1.57,2.28,.19,3.16,wood);
    b.box(x,2.31,2.57,.29,.62,.31,amber);
    b.beam([x,1.68,2.28],[x*.62,3.07,2.28],.123,wood);
  }
  b.box(0,3.04,2.31,7.84,.19,.29,wood);
  b.box(0,.37,.26,6.53,.25,1.72,wood);
  b.box(0,.23,1.38,5.66,.36,.63,wood);
  sign(b,'BOULDER JUNCTION',0,3.62,2.66,6.2);
  return b.finish();
}

function railYard(parent,light,sign){
  const b=batch(parent,light,conover),arms=[],signals=[];
  const house=local(b.group,light,0,0,-11);
  house.box(0,2.3,0,13.8,4.6,4.18,0x934022);
  for(let j=-13;j<=13;j++)house.box(j*.52,2.3,2.13,.081,4.57,.11,wood);
  for(const x of [-5.1,-2.61,2.61,5.1])windowPane(house,x,2.82,2.21,1.8,2.43);
  house.box(0,1.66,2.23,1.82,3.32,.13,black);
  house.box(0,2.17,2.34,1.48,1.75,.12,amber);
  for(const x of [-6.64,6.64])house.rod(x,2.47,2.29,.13,4.94,brass);
  house.box(0,4.77,0,15,.52,5.79,spruce);
  house.box(0,5.12,0,15.36,.26,6.08,snow);
  house.rod(-4.44,6.14,0,.57,2.21,iron);
  house.rod(-4.44,7.23,0,.67,.31,brass);
  sign(house,'CONOVER    •    NORTH LINE',0,5.24,3.14,8.02);house.finish();
  for(let j=-30;j<=30;j++)b.box(j*.74,.077,-5.4,.41,.151,2.97,wood);
  for(const z of [-6.43,-4.37])b.box(0,.186,z,45,.178,.14,iron);
  for(const z of [-7.24,-3.56]){
    b.box(0,.89,z,29.3,.095,.11,iron);
    b.box(0,1.33,z,29.3,.12,.14,brass);
    for(let i=-7;i<=7;i++)b.rod(i*2.07,.72,z,.097,1.44,iron);
  }
  for(const [i,p] of levers.entries()){
    const x=p.x-conover.x;
    b.rod(x,1.23,0,.125,2.64,iron);
    b.rod(x,.38,0,.42,.74,brass);
    b.box(x,2.35,0,.73,1.25,.61,iron);
    b.rod(x,2.46,.347,.267,.134,amber,PI/2);
    const arm=local(b.group,light,x,1.26,.213);
    arm.rod(.53,0,0,.065,1.11,brass,0,PI/2);
    arm.box(.98,0,0,.87,.25,.17,rust);
    arm.box(1.24,0,0,.11,.27,.18,snow);
    arms.push(arm.finish());signals.push(glow(b.group));
  }
  const train=local(b.group,light,0,0,-5.4);
  train.box(0,1.06,0,8.3,.48,2.19,iron);
  train.rod(-.72,2.26,0,1.04,5.46,spruce,0,PI/2);
  for(let j=-3;j<2;j++)train.rod(j,2.26,0,1.091,.095,brass,0,PI/2);
  train.rod(-2.58,3.78,0,.37,1.37,black);
  train.rod(-2.58,4.45,0,.55,.34,brass);
  train.rod(-3.56,2.26,0,.81,.25,iron,0,PI/2);
  train.round(-3.73,2.26,0,.26,.36,.36,amber);
  train.box(2.72,2.44,0,2.39,3.19,2.47,rust);
  windowPane(train,2.71,3.01,1.25,1.69,1.37);
  train.box(2.72,4.16,0,3.22,.28,2.86,black);
  train.box(2.72,4.36,0,3.39,.18,2.92,snow);
  const wheels=[-2.71,-.92,.87,2.64].map(x=>wheel(train.group,light,x,1.16,1.17,.848));
  const piston=local(train.group,light,0,1.19,1.43);
  piston.box(0,0,0,5.74,.164,.141,iron);
  for(const x of [-2.71,-.92,.87,2.64])piston.rod(x,0,0,.133,.24,brass,PI/2);
  piston.finish();train.finish();b.finish();
  return (s,t)=>{
    b.group.visible=distance(s,conover)<144;
    if(!b.group.visible)return;
    const bits=s.trips.rail,live=bits===7;
    for(let i=0;i<3;i++){
      const open=bits&(1<<i);
      arms[i].rotation.z=open?1.17:0;
      signals[i](i*7-7,2.46,.51,1.68,open?green:0xff301e,1.24);
    }
    const x=live?10*cos((s.pack.chapter>9?.64:.37)*t):10,turn=(10-x)/.87;
    train.group.position.x=x;
    for(const part of wheels)part.rotation.z=turn;
    piston.group.position.set(.41*cos(turn),1.16+.41*sin(turn),1.43);
  };
}

function headwaters(parent,light,sign){
  const b=batch(parent,light,beacon,0);
  for(const end of [-1,1])for(const side of [-1,1]){
    const x=side*2.96,z=end*2.66;
    b.beam([x,-.6,z],[x*.56,9,z*.56],.232,iron);
    for(let i=0;i<3;i++){
      const lo=1-.144*i,hi=lo-.144;
      b.beam([x*lo,i*3,z*lo],[-x*hi,i*3+3,z*hi],.102,brass);
      b.beam([x*lo,i*3,z*lo],[x*hi,i*3+3,-z*hi],.083,iron);
    }
  }
  b.box(0,8.86,0,5.3,.41,5.3,iron);
  b.box(0,9.13,0,5.35,.18,5.35,snow);
  // Walkway, railings and the stacked glass rings of the beacon lens.
  for(const side of [-1,1]){
    for(const y of [9.63,10.15]){
      b.box(0,y,side*2.58,5.23,.074,.078,brass);
      b.box(side*2.58,y,0,.078,.074,5.23,brass);
    }
    for(let j=-3;j<=3;j++){
      b.rod(.86*j,9.66,side*2.58,.051,1.09,iron);
      if(Math.abs(j)<3)b.rod(side*2.58,9.66,.86*j,.051,1.09,iron);
    }
    for(const k of [-1,1]){
      b.round(side*2.58,10.25,k*2.58,.129,.176,.129,ivory);
      b.beam([side*2.56,8.77,k*2.56],[side*1.04,7.14,k*1.04],.097,iron);
    }
  }
  b.rod(0,10.37,0,1.36,2.23,amber);
  for(let j=-5;j<=5;j++)b.rod(0,10.37+j*.191,0,1.443-.012*Math.abs(j),.104,j%2?ivory:brass);
  for(let j=0;j<12;j++)b.rod(cos(j*PI/6)*1.53,10.37,sin(j*PI/6)*1.53,.101,2.42,iron);
  b.cone(0,12.17,0,2.32,1.54,spruce);
  b.cone(0,12.46,0,1.83,1.19,snow);
  b.rod(0,13.27,0,.113,2.21,brass);
  b.round(0,14.37,0,.27,.28,.27,ivory);
  // A copper loon silhouettes against the sky above the border.
  b.rod(0,14.88,0,.066,1.02,brass);
  b.round(-.12,15.13,0,1.19,.42,.42,iron);
  b.round(-.12,15,0,1.04,.32,.44,ivory);
  b.round(-.27,15.24,0,.95,.29,.47,spruce);
  b.round(.77,15.53,0,.28,.59,.29,iron);
  b.rod(.78,15.62,0,.289,.105,ivory);
  b.round(.87,15.99,0,.39,.32,.33,iron);
  b.round(1.41,15.97,0,.51,.084,.104,brass);
  for(const k of [-1,1]){
    b.round(.99,16.06,.309*k,.057,.057,.052,amber);
    for(let i=-2;i<=2;i++)b.round(-.27+i*.24,15.28,.46*k,.064,.053,.048,ivory);
  }
  b.rod(0,3.4,0,.66,8.27,iron);
  const gear=wheel(b.group,light,0,3.73,2.75,1.83);
  b.box(0,6.5,2.29,8.4,1.21,.26,wood);
  sign(b,'LAND O’ LAKES',0,6.5,2.54,8.24);
  const rays=local(b.group,light,0,10.31,0);
  for(const end of [-1,1]){
    rays.rod(2.07*end,0,0,.53,1.44,brass,0,PI/2);
    rays.rod(2.82*end,0,0,.417,.18,ivory,0,PI/2);
  }
  const flash=glow(b.group),tip=glow(b.group);
  rays.finish();b.finish();
  const engines=pumps.map((p,i)=>{
    const m=batch(parent,light,p);
    m.rod(0,1.36,0,.96,2.86,spruce);
    for(let j=0;j<3;j++)m.rod(0,.21+j*1.16,0,1.02,.166,brass);
    m.round(0,2.79,0,1.02,.4,1.02,iron);
    m.rod(0,3.31,0,.31,.42,amber);
    for(const side of [-1,1]){
      m.rod(side*1.16,.89,0,.165,2.2,brass);
      m.beam([side*.75,2.16,0],[side*1.16,1.89,0],.167,brass);
    }
    const fan=wheel(m.group,light,0,1.48,1,.74);
    sign(m,i?'EAST  •  LASER':'WEST  •  FIREBALL',0,2.65,1.06,3.35);
    const halo=glow(m.group);m.finish();
    return (s,t)=>{
      const on=s.field[5+i].broken;
      m.group.visible=distance(s,p)<111;
      fan.rotation.z=on?t*2:0;
      halo(0,3.42,.32,4.7,on?green:i?0x38bdff:0xff7319,1.91);
    };
  });
  return (s,t)=>{
    b.group.visible=distance(s,border)<265;
    const live=s.trips.lights;
    gear.rotation.z=live?t*.86:0;rays.group.rotation.y=live?t:0;
    flash(0,10.38,1.65,live?7:3.9,live?green:amber,live?.84+.23*sin(t*2):.34);
    tip(0,14.37,0,3.6,green,live?1.09:0);
    for(const update of engines)update(s,t);
  };
}

export function northernSites(parent,light){
  const face=new T.CanvasTexture(dartboard());face.colorSpace=T.SRGBColorSpace;
  const textures=[face];
  const sign=(b,...args)=>textures.push(label(b.group,...args));
  const lodge=shelter(parent,light,sign);
  const events=[...fishingSpots.map(p=>fishingHole(parent,light,p)),lakeVillage(parent,light,face),foundry(parent,light,sign),frozenCourse(parent,light,sign,face),
    railYard(parent,light,sign),headwaters(parent,light,sign),
    ...clues.slice(0,2).map((p,i)=>marks(parent,light,p,i,false)),
    ...pawTrail.map((p,i)=>marks(parent,light,p,i,true))];
  return {draw(s,t){
    lodge.visible=distance(s,boulder)<96;
    for(const update of events)update(s,t);
  },dispose(){textures.forEach(tex=>tex.dispose());}};
}
