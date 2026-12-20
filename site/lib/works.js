import * as T from '../vendor/three.module.min.js';
import {batch,label} from './settlement.js';
import {glow} from './weapons.js';
import {yards,mill,weir,sledTrail,dockY,timberStacks,wildIsle,outpost} from './frontier.js';
import {ground,distance,blocks,cellSize} from './region.js';
import {cabins} from './waystations.js';
import {activeLine,lineGoal} from './patrol.js';

const {sin,cos,PI}=Math;
const brass=0xc89048,iron=0x24323a,oak=0x774737,charcoal=0x211b1d,snow=0xc7ddeb,
  lamp=0xffbe66,brick=0x924434,green=0x23716c;
const local=(group,sun,x,y,z)=>batch(group,sun,{x,z},y);
function flywheel(parent,sun,x,y,z,r){
  const b=local(parent,sun,x,y,z);
  for(let i=0;i<24;i++){
    const a=i*PI/12,c=cos(a),s=sin(a);
    b.box(.88*c,.88*s,0,.18,.27,.17,brass,0,0,a);
    b.box(c,s,0,.13,.11,.14,iron,0,0,a);
    if(i%3===0){
      b.box(.42*c,.42*s,0,.84,.095,.14,brass,0,0,a);
      b.rod(.86*c,.86*s,.12,.046,.1,lamp,PI/2);
    }
  }
  b.rod(0,0,.06,.245,.36,iron,PI/2);
  b.rod(0,0,.27,.127,.084,brass,PI/2);
  const part=b.finish();part.scale.setScalar(r);
  return part;
}

// Warm plank floors and a cutaway front keep Timber visible at the door.
// The mill tunnel is a separate walkable corridor beyond the rear wall.
function interior(parent,sun,industrial){
  const b=local(parent,sun,0,0,0),wall=industrial?brick:oak;
  for(let i=-10;i<=10;i++){
    b.box(.4*i,-.121,0,.394,.24,8.4,i%3?oak:0x674134);
    for(const side of [-1,1])b.rod(i*.4,.0,3.64*side,.027,.014,iron);
  }
  for(const side of [-1,1]){
    b.box(side*4.05,1.92,0,.18,4,8,wall);
    b.box(side*2.86,1.92,-4,2.76,4,.23,wall);
    for(let i=0;i<13;i++){
      b.rod(side*2.84,.31*i,-3.94,.143,2.67,wall,0,PI/2);
      b.rod(side*3.96,.31*i,0,.143,8,wall,PI/2);
    }
    for(let i=-1;i<=1;i++){
      b.box(3.76*side,2.06,i*3,.28,4.1,.29,charcoal);
      b.rod(3.55*side,2.49,i*3,.119,.42,lamp);
      b.cone(3.55*side,2.8,i*3,.28,.29,brass);
    }
    b.box(side*2.74,2.08,-3.75,1.47,1.52,.14,industrial?lamp:0x8ec3d8);
    for(const i of [-1,0,1]){
      b.box(side*2.74+i*.75,2.08,-3.64,.09,1.63,.12,charcoal);
      b.box(side*2.74,2.08+i*.76,-3.64,1.56,.1,.13,charcoal);
    }
    b.box(side*1.45,1.98,-3.81,.17,4.16,.35,charcoal);
  }
  let gear;
  if(industrial){
    b.box(0,-.13,-9,3.3,.25,10,0x524842);
    b.box(0,2,-14,3.2,4,.25,iron);
    for(const side of [-1,1]){
      b.box(1.59*side,1.93,-9,.21,4,10,0x594137);
      b.rod(1.32*side,.8,-9,.14,10,brass,PI/2);
      b.rod(.68*side,.035,-9,.057,10,iron,PI/2);
      for(let i=0;i<10;i++){
        b.box(1.47*side,1.7,-4-i,.18,3.4,.25,iron);
        b.box(.68*side,.012,-4-i,1.46,.04,.2,oak);
        if(i%2===0)b.rod(1.28*side,1.94,-4-i,.12,.41,lamp);
      }
    }
    b.rod(0,1.53,-13.7,1.41,.44,charcoal,PI/2);
    gear=flywheel(b.group,sun,0,1.53,-13.18,1.12);
    flywheel(b.group,sun,-2.67,1.23,-3.12,1.14);
    b.rod(2.91,1.4,-3,.63,2.8,iron);
    for(let i=0;i<4;i++)b.rod(2.91,.34+.68*i,-3,.68,.12,brass);
  }else{
    b.box(0,2,-4,3.04,4,.24,brick);
    b.rod(0,2.65,-3.34,.24,3.02,charcoal);
    b.box(0,.89,-3.31,1.71,1.78,1,iron);
    b.box(0,.87,-2.79,1.31,.96,.08,lamp);
    for(let i=-3;i<=3;i++)b.box(.196*i,.86,-2.71,.052,1.14,.08,iron);
    for(let i=-7;i<=7;i++)b.box(0,.012,.164*i,3.84,.021,.159,i%3?brick:0xc99c6b);
    for(let i=0;i<9;i++)b.rod(-2.54+i%3*.32,.16+.32*Math.floor(i/3),-3,.173,1.14,oak,PI/2);
    b.box(2.86,.75,-2.95,1.6,.17,1.2,oak);
    b.rod(2.86,.37,-2.95,.32,.71,charcoal);
    b.rod(2.86,1.16,-2.95,.167,.66,lamp);
  }
  const light=glow(b.group);
  b.finish();
  return (s,t)=>{
    b.group.visible=!!s.room&&s.room.mill===industrial;
    if(!b.group.visible)return;
    if(gear)gear.rotation.z=s.pack.chapter>1?t*.88:0;
    light(0,1.1,industrial?-13:-2.55,3.4,industrial&&s.pack.chapter>1?0x62ffc4:0xff8529,.99+.12*sin(5*t));
  };
}
function station(parent,sun,p,textures){
  const b=batch(parent,sun,p),{w,d}=p,large=p===mill,h=large?5.9:3.4;
  b.box(0,h/2,0,2*w,h,2*d,large?brick:oak);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(1.56+(w-1.9)*i/3);
      b.box(x,h*.53,d+.07,.14,h,.14,iron);
    }
    const x=side*w*.61;
    for(const y of large?[1.7,4.36]:[1.61]){
      b.box(x,y,d+.128,w*.68,1.7,.11,charcoal);
      b.box(x,y,d+.22,w*.62,1.53,.09,lamp);
      for(let k=-2;k<=2;k++)b.box(x+k*w*.151,y,d+.28,.067,1.61,.05,iron);
      b.box(x,y,d+.3,w*.67,.08,.07,iron);
      b.box(x,y-.85,d+.24,w*.75,.15,.47,snow);
    }
    b.box(side*w*.51,h+.61,0,w*1.12,.27,d*2+1,iron,0,0,-side*Math.atan(1.5/w));
    b.box(side*w*.51,h+.79,0,w*1.12,.18,d*2+1,snow,0,0,-side*Math.atan(1.5/w));
    b.rod(side*w*.88,h*.5,d+.26,.135,h,brass);
  }
  for(let i=0;i<9;i++)b.box(0,h+i*.16,d,2*w*(1-i/9),.22,.35,oak);
  b.box(0,1.32,d+.1,1.82,2.64,.25,iron);
  b.box(0,1.31,d+.26,1.55,2.42,.12,green);
  b.rod(.52,1.12,d+.33,.09,.13,brass,PI/2);
  b.rod(w*.62,h+.44,-.88,.45,large?8:4,brick);
  b.rod(w*.62,h+(large?4.47:2.45),-.88,.56,.23,iron);
  textures.push(label(b.group,p.name.toUpperCase(),0,3.03,d+.39,large?5.7:4.9));
  const wheel=large?flywheel(b.group,sun,0,4.58,5.4,.98):null;
  if(p===outpost){
    b.rod(0,6,0,.16,6,iron);
    for(let j=0;j<4;j++)b.rod(0,8-j*.49,0,.06,1.7+.52*j,brass,0,PI/2);
    b.round(0,9.1,0,.21,.23,.21,lamp);
  }
  b.finish();
  return (s,t)=>{
    b.group.visible=distance(s,p)<185;
    if(wheel)wheel.rotation.z=s.pack.chapter>1?t*.4:0;
  };
}

function district(parent,sun,textures){
  const b=local(parent,sun,0,0,0);
  // Stepped brick parapets, lit arched windows and paved street extensions.
  for(const p of blocks.filter(o=>o.x<122&&o.z< -331)){
    const z=p.z+p.d+.11;
    for(let i=-4;i<=4;i++){
      const x=p.x+i*p.w*.216;
      b.box(x,3.8+p.h+.13,z,p.w*.22,1.7-.26*Math.abs(i),.43,brick);
      b.box(x,3.8+p.h+1-.13*Math.abs(i),z,p.w*.22,.14,.55,snow);
      if(i%2===0)continue;
      b.rod(x,9,z,.9,.27,brass,PI/2);
      b.rod(x,9,z+.105,.73,.21,lamp,PI/2);
      b.box(x,8,z+.18,1.44,2,.19,lamp);
      b.box(x,8.3,z+.32,.09,2.79,.12,iron);
      b.box(x,8.94,z+.33,1.69,.12,.12,iron);
    }
  }
  for(const x of [112.5,133.5,154.5]){
    for(let j=0;j<28;j++){
      const z=-381+j*3.62;
      b.box(x,3.804,z,4.6,.022,3.59,j%2?0x617584:0x697f91);
      for(const side of [-1,1])b.box(x+2.5*side,3.87,z,.5,.15,3.62,snow);
    }
  }
  const y=ground(90,-320);
  b.rod(90,y+1,-321,.16,2.6,iron);
  b.rod(90,y+2,-321,1.1,.47,brass,PI/2);
  b.rod(90,y+2,-320.73,.94,.13,0xffdd9f,PI/2);
  for(let i=0;i<12;i++)b.box(90+.82*sin(i*PI/6),y+2+.82*cos(i*PI/6),-320.64,.05,.19,.08,iron,0,0,-i*PI/6);
  b.box(90.22,y+2.19,-320.55,.69,.09,.06,iron,0,0,.72);
  textures.push(label(b.group,'RIVER CLOCK',90,y+3.51,-321,3.52));
  b.finish();
  return s=>b.group.visible=distance(s,{x:123,z:-333})<142;
}
function timberYard(parent,sun,p){
  const b=batch(parent,sun,p);
  for(let row=0;row<4;row++)for(let col=0;col<5-row;col++){
    const z=col*.52+row*.26;
    b.rod(0,.27+row*.448,z,.27,5.2,oak,0,PI/2);
    for(const side of [-1,1])b.rod(side*2.61,.27+row*.448,z,.213,.066,0xc99c65,0,PI/2);
  }
  for(const side of [-1,1]){
    b.rod(side*2,.98,1.05,.036,2.34,iron);
    b.rod(side*2,3,-1,.145,6.4,iron);
    b.beam([side*2,4,-1],[side*3.4,0,1.6],.12,oak);
  }
  b.rod(0,6.1,-1,.16,7.36,oak,0,PI/2);
  b.rod(0,4.55,-1,.048,3,brass);
  flywheel(b.group,sun,0,4.18,-1,.53);
  b.finish();return s=>b.group.visible=distance(s,p)<116;
}
function lakefront(parent,sun){
  const b=local(parent,sun,0,0,0);
  // Carry the deck on paired pilings over the frozen channel.
  for(let j=0;j<39;j++){
    const x=41.298+j*.596,z=-469.116-j*.232,y=dockY;
    b.box(x,y-.07,z,.635,.14,2.64,j%3?oak:0x6e4134,0,.371);
    if(j%4===0)for(const side of [-1,1]){
      const u=x+side*.46,v=z+side*1.19;
      b.rod(u,1.15,v,.105,2.83,iron);
      b.rod(u,y+1,v,.134,.108,snow);
      if(j<36)b.beam([u,y+.8,v],[u+2.384,y+.8,v-.928],.052,brass);
    }
  }
  const y=ground(wildIsle.x,wildIsle.z);
  b.rod(66,y+1.4,-481,.11,3.8,brass);
  b.box(66,y+1.32,-481,.92,1.18,.68,iron);
  b.box(66,y+1.32,-480.64,.53,.68,.08,lamp);
  for(let j=0;j<7;j++)b.rod(65,.21,-460+j*.58,.297,5.71,oak,0,PI/2);
  for(const x of [63,67])b.box(x,.52,-458.28,.18,.11,4.16,iron);
  b.finish();return s=>b.group.visible=distance(s,wildIsle)<167;
}
function wisps(parent){
  const count=64,smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){
      v=uv;vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      p.xy+=position.xy*instanceMatrix[0].x;gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`varying vec2 v;void main(){
      float w=length(v-.5)+.03*sin(v.x*21.+v.y*17.);
      gl_FragColor=vec4(.69,.76,.83,.13*(1.-smoothstep(.08,.51,w)));
    }`
  }),count);
  smoke.frustumCulled=false;parent.add(smoke);
  const m=new T.Matrix4();
  return (s,t)=>{
    smoke.count=0;
    if(!t)return;
    for(const p of [...cabins,mill,...yards.slice(1)]){
      if(distance(s,p)>93||p===mill&&s.pack.chapter<2)continue;
      const x=p.x+(p.w?p.w*.62:2.63),y=ground(p.x,p.z)+(p===mill?10.41:p.w?5.86:6.57);
      for(let i=0;i<11&&smoke.count<count;i++){
        const u=(t*.28+i/11)%1,size=.68+u*2.74;
        m.makeScale(size,size,size).setPosition(x+u*u*(2+6*s.sky.storm)+.18*sin(u*12+t),y+u*5,p.z-.93+u*.4);
        smoke.setMatrixAt(smoke.count++,m);
      }
    }
    smoke.instanceMatrix.needsUpdate=true;
  };
}

function machines(parent,sun){
  const robot=local(parent,sun,0,0,0),cat=local(parent,sun,0,0,0),box=local(parent,sun,0,0,0);
  for(const side of [-1,1]){
    robot.rod(.87*side,1.42,0,.28,.85,brass,0,.36*side);
    robot.round(.68*side,1.96,0,.34,.36,.35,green);
    robot.rod(.31*side,.57,0,.22,1.13,iron);
    robot.box(.31*side,.17,-.12,.51,.29,.75,brass);
    cat.cone(.31*side,1.81,-.91,.17,.53,brass);
    cat.round(.22*side,1.49,-1.31,.1,.07,.12,0xff482b);
    cat.cone(.227*side,1.017,-1.31,.064,.34,0xffd39e);
    for(const z of [-.62,.66]){
      cat.round(.33*side,.81,z,.256,.39,.27,green);
      cat.rod(.361*side,.411,z,.132,.76,brass);
      cat.round(.36*side,.16,z-.12,.2,.149,.32,iron);
    }
    box.box(.71*side,.54,0,.113,1.06,1.14,brass);
  }
  cat.round(0,1.05,0,.49,.49,1.28,iron);
  for(let i=-2;i<3;i++)cat.rod(0,1.05,i*.245,.53,.078,brass,PI/2);
  cat.round(0,1.37,-.98,.48,.44,.44,iron);
  cat.round(0,1.22,-1.34,.29,.16,.15,brass);
  // Riveted collars, radiator fins and pressure lines flank the sight.
  for(const side of [-1,1]){
    const x=.68*side;
    robot.rod(x,2.06,.18,.187,.88,iron);
    robot.rod(x,2.52,.18,.212,.12,brass);
    robot.rod(x,2.594,.18,.153,.043,charcoal);
    robot.rod(x,1.94,-.34,.225,.19,iron,PI/2);
    robot.rod(x,1.94,-.45,.147,.055,brass,PI/2);
    robot.rod(x,1.94,-.49,.073,.047,green,PI/2);
    robot.beam([side*.48,1.97,-.29],[side*.43,1.31,-.51],.062,brass);
    for(let j=0;j<4;j++){
      robot.rod(side*(.76+.072*j),1.71-.196*j,0,.296,.066,iron,0,.36*side);
      robot.rod(side*.31,.4+.126*j,0,.239,.044,brass);
    }
    for(let k=-1;k<2;k++)robot.rod(side*1.06,.925,.139*k,.084,.343,iron);
  }
  robot.rod(0,1.56,0,.62,1.04,green);
  for(const y of [1.07,1.19,1.91,2.03]){
    robot.rod(0,y,0,.641,.067,brass);
    for(let j=-3;j<=3;j++){
      const a=j*.34;
      robot.round(.645*sin(a),y,-.645*cos(a),.034,.034,.034,iron);
    }
  }
  robot.rod(0,1.535,-.621,.32,.18,iron,PI/2);
  robot.rod(0,1.535,-.73,.252,.075,brass,PI/2);
  robot.rod(0,1.535,-.79,.212,.07,charcoal,PI/2);
  for(let j=-2;j<=2;j++)robot.box(0,1.535+j*.066,-.833,.33-.024*j*j,.032,.041,lamp);
  robot.rod(0,2.54,0,.492,.072,brass);
  robot.rod(0,2.77,0,.286,.115,green);
  robot.rod(0,2.85,0,.169,.065,brass);
  robot.round(0,2.32,0,.51,.48,.46,iron);
  robot.rod(0,2.36,-.39,.23,.23,brass,PI/2);
  robot.rod(0,2.36,-.53,.153,.08,0xff5131,PI/2);
  box.box(0,.49,0,1.78,.95,1.05,oak);
  box.box(0,.54,.54,.29,.38,.1,lamp);
  const snare=local(parent,sun,0,0,0);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    snare.cone(.64*cos(a),.18,.64*sin(a),.091,.64+.23*sin(a*3),0x76c9ff);
  }
  const props={hare:snare.finish(),sentry:robot.finish(),lynx:cat.finish(),cache:box.finish()};
  const light=glow(parent),pin=glow(parent);
  const ring=new T.Mesh(new T.RingGeometry(.949,1,96).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xff843d,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));
  parent.add(ring);
  return (s,t)=>{
    const warden=s.boss?.type==='warden';
    const m=warden?s.boss:s.boss?null:s.mission;
    for(const [key,mesh] of Object.entries(props)){
      mesh.visible=(warden?key==='sentry':m?.type===key)&&distance(s,m)<84;
      if(key==='sentry')mesh.scale.setScalar(warden?1.68:1);
      if(mesh.visible){
        mesh.position.set(m.x,m.y+(key==='cache'||key==='hare'?0:.033*sin(t*8)),m.z);
        mesh.rotation.y=key==='cache'?0:-m.heading;
      }
    }
    const p=s.boss??m;
    const lit=p&&distance(s,p)<(s.pack.kit&8?70:35);
    const color=p?.enemy?0xff4423:s.boss?[0x78f8ff,0xffc36a,0xff6128][p.weapon]:0xffce79;
    if(lit)light(p.x,p.y+p.h+.38,p.z,p.hit>s.time?4:1.6,color,1.15);
    else light(0,0,0,0,0,0);
    const marker=activeLine(s)&&lineGoal(s);
    if(marker&&!s.boss&&distance(s,marker)<52)pin(marker.x,ground(marker.x,marker.z)+2,marker.z,1.6,0xffb437,1.42);
    else pin(0,0,0,0,0,0);
    ring.visible=!!s.boss?.wave&&!!s.boss.hp&&(!warden||s.boss.wave<=14);
    if(ring.visible){
      ring.material.color.setHex(warden?0x8ce6ff:0xff843d);
      ring.position.set(p.x,p.y+.29,p.z);ring.scale.setScalar(p.wave);
    }
  };
}
export function fieldWorks(parent,inside,sun){
  const textures=[];
  const rooms=[interior(inside,sun,false),interior(inside,sun,true)];
  const draw=[...yards.map(p=>station(parent,sun,p,textures)),district(parent,sun,textures),
    ...timberStacks.map(p=>timberYard(parent,sun,{x:p.x,z:p.z-1})),
    lakefront(parent,sun),cascade(parent,sun),sledRoute(parent,sun,textures),wisps(parent),machines(parent,sun)];
  return {
    update(s,t){for(const f of s.room?rooms:draw)f(s,t);},
    dispose(){for(const texture of textures)texture.dispose();}
  };
}

function cascade(parent,sun){
  const b=batch(parent,sun,weir);
  b.box(0,1.44,-.54,13.9,2.9,2.4,0x475052);
  for(const side of [-1,1]){
    b.box(side*5.46,1.84,0,3.06,3.84,4.05,0x586367);
    b.box(side*5.46,3.79,0,3.26,.33,4.26,snow);
    b.rod(side*4.34,3.54,1.86,.097,2.58,brass);
  }
  b.rod(0,4.52,0,.125,11.24,iron,0,PI/2);
  for(let i=0;i<25;i++){
    const x=3.81*sin(i*2.39);
    b.round(x,.065,2.11+.39*cos(i),.46,.23+.096*cos(i*2),.56,0xb8e2ec);
    const d=.71+.45*cos(i);
    b.cone(x,2.98-d/2,.948,.098,d,0xc3e5ef);
  }
  const chute=new T.Mesh(new T.PlaneGeometry(7.94,3.34,24,20),new T.ShaderMaterial({
    uniforms:{clock:{value:0}},side:T.DoubleSide,
    vertexShader:`varying vec2 v;uniform float clock;
      void main(){
        v=uv;vec3 p=position;
        p.z+=.35*(1.-v.y*v.y)+.038*sin(p.x*13.+clock+v.y*5.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 v;uniform float clock;
      void main(){
        float t=clock*4.4+v.y*6.;
        float current=sin(122.*v.x+t)+.68*cos(75.*v.x-2.*t)+.55*sin(347.*v.x+t*3.);
        float foam=.6*(1.-smoothstep(.0,.23,v.y))+.28*smoothstep(.86,1.,v.y);
        gl_FragColor=vec4(mix(vec3(.038,.19,.23),vec3(.66,.89,.98),.36+.18*current+foam),1.);
      }`
  }));
  chute.position.set(0,1.52,1.29);chute.rotation.x=-.33;b.group.add(chute);b.finish();
  return (s,t)=>{b.group.visible=distance(s,weir)<146;chute.material.uniforms.clock.value=t;};
}

function sledRoute(parent,sun,textures){
  const b=local(parent,sun,0,0,0);
  for(let i=1;i<sledTrail.length;i++){
    const [x,z]=sledTrail[i-1],[u,v]=sledTrail[i],a=Math.atan2(u-x,v-z);
    const h=ground(x,z);
    b.rod(x,h+1.57,z,.086,3.35,oak);
    b.box(x,h+2.54,z,.54,.54,.12,lamp,0,0,PI/4);
    if(i===2)textures.push(label(b.group,'EAGLE RIVER   •   SLED TRAIL',x,h+1.84,z+.15,5.2));
    for(let j=0;j<48;j++){
      const t=j/48,px=x+(u-x)*t,pz=z+(v-z)*t;
      for(const side of [-1,1]){
        const xx=px+.61*side*cos(a),zz=pz-.61*side*sin(a);
        const length=Math.hypot(u-x,v-z)/48;
        const slope=ground(xx+.25*sin(a),zz+.25*cos(a))-ground(xx-.25*sin(a),zz-.25*cos(a));
        b.box(xx,ground(xx,zz)+.024,zz,.117,.044,length*1.07,0x7b97ac,-Math.atan(slope*2),a);
      }
    }
  }
  b.finish();return s=>b.group.visible=distance(s,{x:260,z:-700})<162;
}

// The small plants share three instanced meshes. Refill only on a tile
// boundary, using the same leaning tree and rock positions on return.
export function brush(parent,low){
  const bark=new T.MeshStandardMaterial({color:0x594231,roughness:1});
  const pine=new T.MeshStandardMaterial({color:0x1d4038,roughness:1});
  const cap=new T.MeshStandardMaterial({color:0xb4c7d4,roughness:.93});
  const twig=new T.CylinderGeometry(.42,1,1,5),sprig=new T.ConeGeometry(1,1,6);
  const mesh=(geometry,material,n)=>{
    const obj=new T.InstancedMesh(geometry,material,n);parent.add(obj);
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);return obj;
  };
  const count=low?145:470;
  const wood=mesh(twig,bark,count),shoots=mesh(sprig,pine,count),powder=mesh(sprig,cap,count);
  const temp=new T.Object3D();
  function part(o,x,y,z,r,h,lean,yaw=0){
    if(o.count>=count)return;
    temp.position.set(x,y,z);temp.scale.set(r,h,r);temp.rotation.set(0,yaw,lean);
    temp.updateMatrix();o.setMatrixAt(o.count++,temp.matrix);
  }
  let last;
  return s=>{
    if(last===s.tiles)return;
    last=s.tiles;
    wood.count=shoots.count=powder.count=0;
    const center={x:s.cx*cellSize,z:s.cz*cellSize};
    for(const p of s.props){
      if(!p.tree||p.type===1||distance(p,center)>51)continue;
      const x=p.x+cos(p.angle)*1.28,z=p.z+sin(p.angle)*1.28;
      const y=ground(x,z),k=p.h*.069;
      if(!y||Math.abs(y-p.y)>1)continue;
      if(p.type===0){
        part(wood,x,y+.13,z,.174,2.49,1.55,p.angle);
        for(let j=0;j<3;j++)part(wood,x,y+.36,z,.044,.74,.86*j-.82,p.angle);
      }else if(p.type===4){
        for(let j=0;j<5;j++)part(wood,x+.14,y+.24,z,.019,.38+.094*j,.41*j-.8,p.angle+j);
      }else{
        for(let i=0;i<3;i++){
          const height=y+k*(.37+i*.33),width=k*(.59-.12*i);
          part(shoots,x,height,z,width,k*.96,.071,p.angle);
          part(powder,x,height+.095,z,width*.94,k*.87,.071,p.angle);
        }
      }
    }
    for(const o of [wood,shoots,powder]){
      o.instanceMatrix.needsUpdate=true;
      o.computeBoundingSphere();
    }
  };
}
