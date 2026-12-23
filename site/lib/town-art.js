import {downtownArt} from './downtown-art.js';
// Walk-up storefronts on the 400 Block and the supper club on the east shore.
// Collision, lighting and the two rendering paths share the same site data.
import {sceneModels} from './story-graphics.js';
import {drawResidents} from './traffic.js';
import {fallingActors} from './pedestrian-impacts.js';
import * as T from '../vendor/three.module.min.js';
import {batch,label} from './settlement.js';
import {ground,city,distance} from './region.js';
import {hut,supper,blackout,carvings,banks,poles,rink} from './town-sites.js';
import {visitors} from './district.js';
import {glow} from './weapons.js';

const {sin,cos,PI}=Math;
const snow=0xd4e9ed,shadow=0x83adbe,iron=0x253341,boot=0x251f20,pine=0x174534;
const wood=0x784328,oak=0xb97c46,bark=0x462a1e,cream=0xffdd99,red=0xc12f24;
const strand=[0xff4935,0xffc358,0x40ffc3,0x77dfff];
const height=p=>ground(p.x,p.z);

function neon(parent,text,x,y,z,width,color,textures){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
  const c=canvas.getContext('2d');
  c.fillStyle='#260f16';c.fillRect(0,0,1024,160);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 95px sans-serif';
  c.shadowColor=c.strokeStyle=color;c.shadowBlur=16;c.lineWidth=6;
  c.strokeRect(10,10,1004,140);c.fillStyle='#fff3d7';
  for(let i=0;i<3;i++)c.fillText(text,512,87,962);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.push(map);
  const panel=new T.Mesh(new T.PlaneGeometry(width,width*160/1024),new T.MeshBasicMaterial({map}));
  panel.position.set(x,y,z);parent.add(panel);
}

// Gables face the plowed approach. The dark panes and the signboard remain
// in place through the outage. Only the lit inserts switch with the power.
function lodge(parent,light,p,textures){
  const club=p===supper,b=batch(parent,light,p),on=batch(b.group,light,{x:0,z:0},0);
  const {w,d}=p,h=club?3.35:2.48,rise=club?2.14:1.52,angle=Math.atan(rise/w);
  const roof=Math.hypot(w,rise)+.6;
  b.box(0,h/2-.15,0,w*2,h+.3,d*2,wood);
  for(let j=0;j<h/.22;j++)b.box(0,.07+j*.22,d,2*w,.208,.14,j%3?wood:0x925732);
  for(let j=0;j<10;j++)b.box(0,h+(j+.5)*rise/10,0,2*w*(1-j/10),rise/10,2*d,pine);
  b.box(0,.21,d+.12,2*w,.44,.23,bark);
  for(const side of [-1,1]){
    for(let j=0;j<h/.22;j++)b.box(w*side,.07+j*.22,0,.14,.208,d*2+.26,j%3?wood:oak);
    b.box(side*w*.5,h+rise*.5,0,roof,.24,d*2+1.1,iron,0,0,-angle*side);
    b.box(side*w*.5,h+rise*.5+.18,0,roof+.08,.23,d*2+1.17,snow,0,0,-angle*side);
    b.beam([0,h+rise,d+.52],[side*(w+.41),h-.19,d+.52],.117,oak);
    b.rod(side*(w-.14),h/2,d+.14,.145,h+.14,bark);
    for(let j=0;j<(club?2:1);j++){
      const x=side*(club?2.15+j*2.11:1.68),y=club?1.48:1.36,a=club?1.69:1.13;
      b.box(x,y,d+.121,a+.2,1.57,.13,bark);
      b.box(x,y,d+.204,a,1.36,.05,0x132b3a);
      on.box(x,y,d+.236,a,1.36,.026,0xffaa4c);
      for(let i=-1;i<=1;i++)b.box(x+i*a*.38,y,d+.268,.048,1.39,.05,bark);
      b.box(x,y+.18,d+.27,a,.056,.06,bark);
      b.box(x,y-.73,d+.225,a+.24,.11,.33,snow);
      glow(on.group)(x,y,d+.31,a*.95,0xff8c33,.48);
    }
  }
  b.box(0,1.13,d+.16,1.53,2.38,.12,bark);
  b.box(0,1.1,d+.245,1.25,2.19,.09,club?0x883724:pine);
  b.box(0,1.56,d+.305,.88,.87,.04,iron);
  on.box(0,1.56,d+.332,.82,.81,.035,cream);
  b.round(.47,.98,d+.36,.067,.067,.067,cream);
  b.box(0,.08,d+.41,1.83,.16,.79,oak);
  b.box(-w*.68,h+.56,-.33,.57,1.98,.65,0x693c34);
  b.box(-w*.68,h+1.53,-.33,.77,.18,.84,snow);
  const width=club?6.6:4.72;
  textures.push(label(b.group,club?'THE RUSTY MUSKY':'400 BLOCK  •  WARMING HOUSE',0,h+.12,d+.37,width));
  if(club){
    // A spotted musky mount over the entry and a red window sign.
    const z=d+.38,y=h+1.12;
    b.round(.05,y,z,1.06,.245,.15,0x999452);
    b.round(.14,y-.097,z+.025,.92,.135,.135,0xe0b869);
    b.round(.98,y-.012,z,.34,.126,.109,0x86804e);
    b.round(.973,y+.057,z+.105,.042,.042,.034,boot);
    for(const side of [-1,1])b.beam([-.83,y,z],[-1.24,y+side*.22,z],.099,oak);
    b.cone(-.45,y+.24,z,.14,.28,oak);
    for(let i=-4;i<=4;i++)b.round(i*.172,y+.05*sin(i*5),z+.148,.037,.096,.018,0x545837);
    b.box(0,2.612,d+.36,3.42,.56,.064,boot);
    neon(on.group,'FRIDAY FISH FRY',0,2.612,d+.402,3.34,'#ff3428',textures);
  }
  for(let i=-10;i<=10;i++){
    const x=w*i/10,y=h+rise-Math.abs(i)*rise/10-.17;
    on.round(x,y,d+.56,.071,.103,.071,strand[(10+i)%4]);
  }
  const group=b.finish(),lit=on.finish();
  return (s,power)=>{group.visible=distance(s,p)<102;lit.visible=power;};
}

function square(parent,light){
  const b=batch(parent,light,city),decor=batch(b.group,light,{x:0,z:0},0);
  const {box,rod,round}=b;
  // Low painted curbs leave all four approaches and the paw plates open.
  const rz=rink.z-city.z;
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      box(side*rink.w,.073,rz+end*3.22,.159,.15,3.65,red);
      box(side*4.37,.073,rz+end*rink.d,5.9,.15,.16,red);
    }
    for(const z of [-6,6]){
      const x=side*9;
      rod(x,2.52,z,.069,5.04,iron);
      round(x,5.03,z,.21,.27,.21,oak);
      decor.round(x,5.06,z,.234,.29,.234,cream);
      glow(decor.group)(x,5.09,z,2.4,0xffb246,.87);
      for(let j=0;j<27;j++){
        const a=j*1.29,r=.834-j*.022;
        decor.round(x+cos(a)*r,.81+j*.07,z+sin(a)*r,.09,.096,.09,strand[j%4]);
      }
    }
  }
  function garland(x,z,dx,dz,count){
    const point=i=>[x+dx*i/count,5-.93*sin(PI*i/count),z+dz*i/count];
    for(let j=0;j<count;j++){
      b.beam(point(j),point(j+1),.019,iron);
      const [u,y,v]=point(j);
      decor.round(u,y-.091,v,.083,.131,.083,strand[j%4]);
    }
  }
  garland(-9,-6,18,0,32);
  for(const side of [-1,1])garland(side*9,-6,0,12,22);
  for(const p of carvings){
    const x=p.x-city.x,z=p.z-city.z,bear=p.fixture==='snowbear';
    box(x,.1,z,1.65,.25,1.38,shadow);
    round(x,.75,z,.65,.73,.61,snow);
    round(x,1.54,z,.48,.474,.478,snow);
    for(const side of [-1,1]){
      round(x+.182*side,1.61,z+.433,.052,.054,.056,boot);
      if(bear){
        round(x+.36*side,1.87,z,.166,.17,.119,snow);
        round(x+.33*side,.38,z+.46,.243,.199,.27,snow);
      }else b.beam([x+.36*side,1.03,z],[x+.86*side,1.46,z],.042,wood);
    }
    if(bear){
      round(x,1.42,z+.47,.222,.159,.167,shadow);
      round(x,1.48,z+.604,.089,.067,.058,boot);
    }else{
      rod(x,1.26,z,.507,.156,red);box(x-.21,1.02,z+.51,.18,.58,.094,red);
      rod(x,1.93,z,.51,.084,iron);rod(x,2.065,z,.34,.264,iron);
      b.beam([x,1.492,z+.41],[x+.15,1.50,z+.71],.072,0xff7c25);
    }
  }
  const bulbs=decor.finish(),group=b.finish();
  return s=>{group.visible=distance(s,city)<89;bulbs.visible=s.relay.city;};
}

function roadside(parent,light,textures){
  const group=new T.Group();parent.add(group);
  const drifts=batch(group,light,{x:0,z:0},0);
  for(const bank of banks)for(let i=-2;i<=2;i++){
    const x=bank.x+i*1.07;
    drifts.round(x,ground(x,bank.z)-.34,bank.z+.22*sin(x),1.97,bank.h+.32+.21*cos(x*3),1.21,snow);
  }
  drifts.finish();
  const line=batch(group,light,{x:0,z:0},0),lamps=[];
  for(const [i,p] of poles.entries()){
    const {x,z}=p,y=height(p);
    line.rod(x,y+3.6,z,.154,7.85,wood);
    line.box(x,y+6.76,z,.22,.24,2.68,oak);
    for(const side of [-1,1]){
      line.rod(x,y+7.02,z+side,.127,.36,iron);
      const next=poles[i+1];
      if(!next)continue;
      const point=t=>[x+(next.x-x)*t,y+7.15+(height(next)-y)*t-1.26*sin(t*PI),z+side];
      for(let j=0;j<8;j++)line.beam(point(j/8),point((j+1)/8),.026,boot);
    }
    const sign=new T.Group();group.add(sign);sign.position.set(x,y,z);
    textures.push(label(sign,i===3?'TRANSFORMER':'LINE  •  0'+(i+1),0,2.72,.194,1.64));
    line.box(x,y+1.54,z+.21,i===3?1.17:.48,i===3?1.43:.64,.432,iron);
    line.round(x,y+1.78,z+.455,.13,.13,.08,cream);
    lamps.push(glow(sign));
    if(i===3){
      line.rod(x,y+5.24,z+.6,.499,1.41,0x606e79);
      for(const dy of [4.62,5.88,6.01])line.rod(x,y+dy,z+.6,.533,.103,snow);
      line.box(x,y+1.36,z+.451,.82,.31,.082,red);
      line.beam([x,y+2.13,z+.38],[x,y+4.78,z+.62],.065,iron);
    }
  }
  line.finish();
  return (s,t)=>{
    group.visible=distance(s,poles[1])<127;
    if(!group.visible)return;
    lamps.forEach((f,i)=>{
      const live=s.lastCall.step>i+1||!blackout(s);
      f(0,1.79,.52,live?1.48:2.4,live?0x53ffc7:0xff450d,live?.83:1.21+.5*cos(t*4));
    });
  };
}

// Skaters, onlookers and travelers share an articulated winter outfit.
// Write the moving limbs into the same two instance buffers each frame.
function people(parent,textures){
  const scenes=sceneModels(parent,textures);
  const fabric=new T.MeshStandardMaterial({roughness:.92});
  const wool=new T.InstancedMesh(new T.SphereGeometry(1,10,7),fabric,480);
  const legs=new T.InstancedMesh(new T.CylinderGeometry(.82,1,1,7),fabric,336);
  for(const mesh of [wool,legs]){mesh.frustumCulled=false;parent.add(mesh);}
  const root=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color();
  const u=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  function add(mesh,paint){
    part.updateMatrix();matrix.multiplyMatrices(root.matrix,part.matrix);
    mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,color.setHex(paint));
  }
  function body(x,y,z,w,h,d,paint){
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(0,0,0);add(wool,paint);
  }
  function limb(a,b,r,paint){
    u.fromArray(a);v.fromArray(b).sub(u);
    part.position.copy(u).addScaledVector(v,.5);part.scale.set(r,v.length(),r);
    part.quaternion.setFromUnitVectors(up,v.normalize());add(legs,paint);
  }
  function person(x,z,yaw,coat,step,skate=false,size=1,tilt=0,lift=0,hair){
    root.rotation.set(tilt,yaw,0,'YXZ');
    root.position.set(x,ground(x,z)+lift,z);
    root.scale.setScalar(size);
    if(tilt){
      // Rotate around the hips, keeping the lowest limb above the snow.
      root.position.y+=size*(.95*(Math.abs(cos(tilt))-cos(tilt))+.26*Math.abs(sin(tilt)));
      root.position.x-=size*.95*sin(yaw)*sin(tilt);
      root.position.z-=size*.95*cos(yaw)*sin(tilt);
    }
    root.updateMatrix();
    const lean=skate?.11:0,scarf=coat===red?cream:0xff9628;
    body(0,1.054,lean,.287,.463,.215,coat);
    body(0,.813,lean*.47,.273,.184,.201,coat);
    if(hair){
      // Amanda wears her hair loose over the shoulders of her green coat.
      body(0,1.53,-.075,.219,.297,.17,hair);
      body(0,1.57,.027,.159,.202,.155,0xe6a579);
      body(0,1.719,-.003,.19,.126,.168,hair);
      body(-.062,1.709,.103,.122,.063,.073,hair);
      for(const side of [-1,1]){
        body(side*.171,1.505,.048,.062,.232,.12,hair);
        body(side*.064,1.582,.172,.015,.019,.01,iron);
        body(side*.154,1.482,.133,.018,.024,.018,cream);
      }
      body(0,1.495,.17,.038,.01,.01,0x963f37);
      body(0,1.371,.076,.204,.072,.155,cream);
      body(.089,1.175,.204,.065,.21,.035,cream);
      for(const y of [.86,1.04,1.22])body(-.044,y,.213,.023,.023,.014,cream);
    }else{
      body(0,1.553,lean*2,.166,.214,.158,0xba7d51);
      body(0,1.698,lean*2,.191,.146,.18,coat);
      body(0,1.846,lean*2,.074,.081,.074,snow);
      body(0,1.615,lean*2,.194,.062,.179,cream);
      body(0,1.405,lean*1.6,.207,.104,.201,scarf);
    }
    for(const side of [-1,1]){
      const f=step*side,foot=.1+Math.max(0,f)*.12;
      const knee=[side*.119,.419,.094+f*.135],end=[side*(.136+Math.abs(f)*lean),foot,f*.26];
      limb([side*.127,.841,0],knee,.111,iron);
      limb(knee,end,.095,iron);body(end[0],foot,end[2]+.05,.111,.093,.181,boot);
      if(skate)limb([end[0],foot-.081,end[2]-.127],[end[0],foot-.081,end[2]+.193],.021,snow);
      const elbow=[side*(.33+lean*1.3),1.073,-f*.136],hand=[side*(.34+lean*2.7),.882+lean,.071-f*.247];
      limb([.194*side,1.302,lean],elbow,.113,coat);limb(elbow,hand,.092,coat);
      body(...hand,.091,.115,.089,boot);
    }
  }
  return (s,t,photo)=>{
    wool.count=legs.count=0;
    const draw=fallingActors(s,t,person);
    visitors(s,t,draw);drawResidents(s,t,draw);scenes(s,t,draw,photo);
    for(const mesh of [wool,legs]){
      mesh.visible=mesh.count>0;
      if(mesh.visible){mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;}
    }
  };
}

export function townArt(parent,light){
  const textures=[],house=lodge(parent,light,hut,textures),club=lodge(parent,light,supper,textures);
  const downtown=downtownArt(parent,light,textures),plaza=square(parent,light),road=roadside(parent,light,textures),crowd=people(parent,textures);
  return {draw(s,t,photo){
    downtown(s);house(s,s.relay.city);club(s,!blackout(s));plaza(s);road(s,t);crowd(s,t,photo);
  },dispose(){textures.forEach(texture=>texture.dispose());}};
}
