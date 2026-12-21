import * as T from '../vendor/three.module.min.js';
import {winterKit} from './winter-scenes.js';
import {energyMart,homeCenter,fireHall,lettering,windowPane,gable} from './conover.js';
import {fireStation} from './winter-rescue.js';
import {landscape} from './journey-land.js';
import {seedStream} from './seed.js';
import {towns} from './journey.js';
import {drawWildlife} from './fauna.js';

const {PI,sin,cos}=Math,wood=0x8e572d,iron=0x293447,pine=0x20483c,cream=0xffebc6,red=0xc72e1e;
function group(kit,x,z,angle,draw,y=0){
  const node=new T.Group();
  kit.build(kit.scene);
  kit.scene.add(node);node.position.set(x,y,z);node.rotation.y=angle;
  const attach=object=>{node.add(object);return object;};
  draw({...kit,scene:node,halo:(...args)=>attach(kit.halo(...args)),shadow:(...args)=>attach(kit.shadow(...args))});
  kit.build(node);
  return node;
}
function sign(k,line,sub,width=5,paint='#154335',height=2.2){
  for(const side of [-1,1]){
    k.part(width*.39*side,height*.56,0,.183,height*1.13,.18,wood);
    k.part(width*.39*side,.14,0,.265,.27,.28,iron);
  }
  k.part(0,height,0,width+.21,1.433,.19,0x61361d);
  lettering(k,0,height+.18,.11,width,1,[line],paint,'#fff3d1');
  lettering(k,0,height-.455,.11,width,.322,[sub],paint,'#ffdc92');
}
function snowmobile(k,x,z,yaw,side){
  const {box,lamp}=k;
  return group(k,x,z,yaw,q=>{
    for(const u of [-.49,.49]){
      q.part(u,.09,.65,.188,.11,1.333,iron,0,box);
      q.part(u,.191,1.338,.174,.093,.443,iron,0,box,undefined,-.44);
      q.part(u,.32,.583,.063,.5,.07,iron);
    }
    q.part(0,.246,-.624,.67,.436,1.642,iron,0,box);
    q.part(0,.728,.298,1.04,.663,1.43,side>0?red:0xffb30d,0,box,undefined,.2);
    q.part(0,1.166,.064,.888,.574,.089,0x1b3c52,0,box,undefined,-.55);
    q.part(0,.743,-.779,.621,.306,1.321,iron,0,box);
    q.part(0,.865,.96,.489,.15,.14,cream,0,box,lamp);
    q.part(0,1.25,-.21,.997,.06,.06,iron);
    q.part(0,1.03,-.21,.074,.448,.073,iron);
    q.shadow(3,4.8,.82).position.set(0,.031,0);
  });
}
function road(k,tick){
  const {part,scene}=k;
  for(const [x,z,a,label,dir] of [[-6,-58,PI/2,'K','WEST'],[12,-109,0,'K','EAST'],[-6,-86,PI/2,'45','NORTH'],[29,-109,0,'PHELPS','COUNTY K   →']]){
    group(k,x,z,a,q=>sign(q,label,dir,label.length>2?4:1.48));
  }
  for(let i=0;i<6;i++){
    const x=-5.4,z=15-i*28;
    part(x,4.6,z,.21,9.2,.2,wood);part(x,8.8,z,.23,.14,2,wood,0,undefined,undefined,0,PI/2);
    if(i===5)break;
    for(const u of [-.79,0,.79]){
      const p=[0,14,28].map(d=>new T.Vector3(x+u,d===14?7.75:9,z-d));
      scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),14,.018,4),new T.MeshBasicMaterial({color:0x17151a})));
    }
  }
  for(const x of [36,65,101,139]){
    part(x,.6,-92,.13,1.27,.13,wood);part(x,1.38,-92,.35,.38,.59,pine,0,k.box);
    part(x+.2,1.58,-92,.02,.29,.06,red);part(x+.2,1.72,-92,.02,.102,.18,red);
  }
  // The pickup stays in the far lane. The plow passes the forecourt
  // when a player sends it, independent of the ambient traffic loop.
  function truck(q,plow){
    const {part,box,ball,lamp}=q,c=plow?0xff791e:0x195879;
    part(0,.66,0,2.05,.69,4.88,c,0,box);
    part(0,1.12,.53,1.98,.29,3.66,c,0,box);
    part(0,1.52,.47,1.851,.753,1.82,0x243748,0,box);
    part(0,1.96,.47,1.94,.164,1.92,c,0,box);
    part(0,1.04,-1.61,1.74,.11,1.55,iron);
    part(0,.57,2.424,2.13,.2,.177,0xb2c6c8);
    for(const side of [-1,1]){
      part(side*.894,1.32,.46,.083,1.15,.106,c);
      part(side*.716,.95,2.411,.44,.202,.097,cream,0,box,lamp);
      part(side*.851,.841,-2.423,.207,.257,.08,red,0,box,lamp);
      for(const z of [-1.49,1.53]){
        part(side*.927,.414,z,.454,.881,.867,0x17191f,0,ball);
        part(side*1.118,.413,z,.097,.471,.471,0xbebfb9,0,ball);
      }
    }
    if(plow){
      part(0,2.13,.48,.92,.211,.238,0xffb111,0,box,lamp);
      part(0,.44,2.88,2.84,.784,.18,0xffa30d,0,box,undefined,.24,.12);
    }
    q.shadow(4.3,9,.89).position.set(0,.02,0);
  }
  const pickup=group(k,-1.9,-20,0,q=>truck(q,false));
  const plow=group(k,1.9,12,PI,q=>truck(q,true));
  tick.push((s,id,still)=>{
    pickup.position.z=(s.time*7+89)%195-150;
    plow.visible=id==='mart';plow.position.z=still?0:13-s.age*5%120;
  });
}

function park(k,tick,winter){
  const {part,box,lamp,ball}=k;
  group(k,48,-88,PI,q=>{
    sign(q,'PIONEER CREEK','RECREATION  TRAIL',5.6,'#98642c');
    for(const side of [-1,1])for(let j=0;j<3;j++){
      q.part(2.54*side,1.94+j*.235,.148,.455-j*.115,.412,.045,pine,0,new T.ConeGeometry(.5,1,6));
    }
  });
  const snowshoe=group(k,46,-88.3,0,q=>{
    const loop=new T.Mesh(new T.TorusGeometry(.34,.028,7,28),new T.MeshLambertMaterial({color:0xe8a746}));
    loop.scale.y=1.83;loop.position.y=.76;q.scene.add(loop);
    for(let i=-3;i<=3;i++)q.part(0,.76+i*.116,0,.58-Math.abs(i)*.03,.027,.026,cream);
    q.part(0,.74,0,.024,1.18,.024,wood);q.part(0,.25,0,.071,.54,.064,wood);
  });
  group(k,75,-87,PI,q=>sign(q,'CONOVER  TOWN  PARK','YOUR STARTING POINT OF ADVENTURE!',6,'#973127'));
  // Pavilion, rink and playing field are separate from the lantern run.
  for(const x of [60,68])for(const z of [-83,-77])part(x,1.63,z,.27,3.29,.27,wood);
  gable(k,64,3.2,-76.5,9,1.94,7,1,wood);
  part(64,.64,-80,5,.26,1.31,wood);part(64,.35,-80,1,.7,.61,wood);
  const string=group(k,64,-83.4,0,q=>{
    for(let i=-9;i<=9;i++)q.part(i*.48,3+.09*cos(i*.7),0,.162,.198,.162,i%2?0xffc54a:0xff7040,0,ball,lamp);
  });
  const y=winter?.1:.04;
  part(62,y,-55,22,.15,16,winter?0xa7d4e5:0x629043);
  for(const side of [-1,1]){
    if(winter){
      part(62,.567,-55+side*8,22,1,.16,cream);
      part(62,1.061,-55+side*8,22,.093,.17,red);
      part(51,.567,-55,.155,1,16,cream);
    }else{
      part(62,.128,-55+side*7,20,.012,.083,cream);
      part(62+side*10,.128,-55,.086,.012,14,cream);
    }
    part(50,4.1,-55+side*8,.159,8.2,.17,iron);
    part(50,8.1,-55+side*8,.47,.65,1.522,cream,0,box,lamp);
  }
  for(let i=0;i<5;i++){
    const walker=group(k,0,0,0,q=>{
      const c=[red,0xff9914,0x175da4,0x794281,pine][i];
      q.part(0,.961,0,.51,.75,.342,c,0,box);q.part(0,1.492,0,.372,.41,.372,0xe3a274,0,ball);
      q.part(0,1.646,0,.435,.23,.398,c,0,ball);
      for(const side of [-1,1])q.part(side*.357,1.04,0,.17,.632,.17,c,side*.55,box);
    });
    const legs=[-1,1].map(side=>group(k,0,0,0,q=>{
      q.part(side*.144,-.298,0,.176,.64,.21,iron,0,box);q.part(side*.144,-.62,.052,.19,.14,.31,0x191624,0,box);
    }));
    tick.push(s=>{
      const a=i*1.27+s.time*.31;
      walker.position.set(62+7*cos(a),y+.107,-55+4*sin(a));walker.rotation.y=Math.atan2(-7*sin(a),4*cos(a));
      legs.forEach((leg,j)=>{leg.position.copy(walker.position);leg.position.y+=.645;leg.rotation.set(.38*sin(a*15+j*PI),walker.rotation.y,0,'YXZ');});
    });
  }
  const stars=group(k,54,-55,PI/2,q=>{
    const pts=[[-6,14],[-3,14.4],[0,13.7],[2,12],[7,12.4],[6,9],[2.9,9.3]];
    const line=pts.map(([x,y])=>{
      q.part(x,y,0,.34,.34,.34,cream,0,ball,lamp);
      q.halo(x,y,0,2.44,0xffffaa);return new T.Vector3(x,y,0);
    });
    q.scene.add(new T.Line(new T.BufferGeometry().setFromPoints([...line,line[3]]),new T.LineBasicMaterial({color:0xffe39b})));
  });
  tick.push((s,id)=>{
    stars.visible=id==='hill';string.visible=id==='park'||s.light===2;
    snowshoe.position.set(id==='pioneer'?47:51,0,id==='pioneer'?-88.3:-90);
    snowshoe.rotation.x=id==='pioneer'?0:1.47;
  });
}

function rail(k,tick){
  const {part}=k;
  for(const i of [-1,1]){
    part(23,.59,-73+i*2.95,.218,1.2,.221,wood);
    part(23,1,-73+i*2.95,.18,.151,1.79,cream);
  }
  const tracks=group(k,24,-73,0,q=>{
    for(const side of [-1,1])q.part(0,.18,side*.82,30,.13,.136,0x66636a);
    for(let i=-18;i<=18;i++)q.part(i*.8,.06,0,.266,.11,2.67,wood);
    q.part(18,1.19,-3,2.1,2.38,.2,wood);q.part(18,2.38,-3,3,.144,2,pine);
    for(const side of [-1,1])q.part(1,.578,.765*side,5,.44,.297,red);
    for(let j=0;j<5;j++)q.part(1.1,.93+j%2*.66,(j%3-1)*.66,.68,5.46,.68,wood,PI/2,new T.CylinderGeometry(.5,.5,1,12),undefined,0,0);
  });
  tick.push((s,id)=>{tracks.visible=id==='grade';});
}
function conover(k,tick,winter){
  group(k,-16,0,PI/2,energyMart);
  if(winter){
    snowmobile(k,-10.58,-2.87,-.9,1);
    const random=seedStream(111);
    for(let i=0;i<142;i++){
      const z=random()*138-115;
      if(Math.abs(z)<11||Math.abs(z+56)<7)continue;
      k.part(-5.06,-.14,z,1.36+random(),.62+random()*.86,2+random()*2,0xc3d4e9,.14*random(),k.ball);
    }
    const smoke=Array.from({length:9},()=>k.halo(0,0,0,1,0xa3a4ae));
    tick.push(s=>smoke.forEach((p,i)=>{
      const t=(s.time*.36+i/9)%1;
      p.position.set(-18.88+2.8*t*t,5+t*3.58,5.1+.283*sin(t*6));
      p.scale.setScalar(.61+2*t);p.material.opacity=.21*(1-t);
    }));
  }
  group(k,26,-33,-PI/2,homeCenter);
  group(k,118,-79,PI,q=>{
    const {part}=q;
    part(0,2,-6,22,4,12,0x893e2e);
    part(0,4.04,-6,23,.31,13,iron);
    for(let i=0;i<22;i++)part(0,.12+i*.174,.02,22,.017,.037,0xbaa08e);
    lettering(q,1.3,2.427,.12,4.17,1.43,['CONOVER','CENTER'],'','#f1e5cd');
    for(const x of [-8,7.25])windowPane(q,x,2.09,.09,5.412,2.32);
    part(-3.62,1.755,1.53,4.34,3.51,3.06,0x853828);
    part(-3.62,3.57,1.53,5.04,.25,3.45,iron);
    for(let i=0;i<4;i++)windowPane(q,-5.088+i*.974,1.959,3.121,.855,2.188);
    part(-8,3,3,.088,6,.088,cream);
  });
  const flag=group(k,126,-82,0,q=>{
    for(let i=0;i<13;i++)q.part(.91,i*.067,0,1.79,.067,.032,i%2?cream:red);
    q.part(.381,.638,-.028,.735,.466,.035,0x102961);
  });
  group(k,154,-79,PI,q=>fireHall(q,0,0,0));
  let wave;
  const crew=group(k,155,-79,PI,q=>{
    wave=fireStation({...q,floor:()=>0});
  });
  // The original truck uses the mission's z=22 origin.
  crew.position.z+=12.6;
  tick.push((s,id,still)=>{
    flag.position.y=id==='center'?5.05:1.62;wave(s.time,still);
    crew.position.x=id==='hall'?153:155;
  });
  rail(k,tick);park(k,tick,winter);road(k,tick);
}

function regional(k,tick,id,winter){
  const {part,ball,box,lamp}=k;
  const cylinder=new T.CylinderGeometry(.5,.5,1,16);
  const log=(x,y,z,w,h,color)=>part(x,y,z,w,h,w,color,PI/2,cylinder);
  if(id==='eagle-river'){
    const blocks=group(k,0,-4,0,q=>{
      for(const side of [-1,1]){
        for(let j=0;j<11;j++)for(let i=0;i<6;i++){
          if(j===10&&i%2)continue;
          q.part(side*(2.48+i*.951),.29+j*.574,0,.942,.567,2.57,i<3?0x91dbff:0x638bde,0,box);
        }
        for(let n=0;n<6;n++){
          const a=(n+.5)*PI/12;
          q.part(side*2.48*cos(a),2.21+2.48*sin(a),1.394,.67,.77,1.09,0xa1eaff,a*side,box);
        }
        q.halo(side*5,1.4,1.8,6,0x35aaff);
      }
    });
    group(k,-6.4,1,.34,q=>sign(q,'EAGLE RIVER','SILVER LAKE   •   ICE HARVEST',5.68));
    tick.push((s,active)=>{blocks.visible=winter||!!active;blocks.position.y=active?0:-1.85;});
  }else if(id==='land-o-lakes'){
    group(k,-3,-1,.24,q=>sign(q,'WISCONSIN','LAND O’ LAKES',5));
    const other=group(k,3,-1,-.24,q=>sign(q,'MICHIGAN','WILDERNESS LAKES',5));
    for(let x=-10;x<=10;x+=5){
      part(x,1,-6,.236,2,.236,wood);
      if(x<10)part(x+2.5,1.4,-6,5,.14,.14,wood);
    }
    tick.push((s,active)=>{other.visible=!!active;});
  }else if(id==='three-lakes'){
    for(let j=0;j<10;j++)log(-2, .22+j*.426,-2, .46,8,wood);
    gable(k,-2,4.25,-1.383,8.56,2.2,7,1,wood);
    part(-2,2,-5,7.89,4,6,wood);
    part(-1,1.31,-1.65,1.38,2.622,.163,pine);
    windowPane(k,-4,2.18,-1.65,1.523,1.43);
    const logs=group(k,5,0,0,()=>{
      for(let j=0;j<4;j++)for(let i=0;i<4-j;i++)log(0,.33+j*.583,-i*.67-j*.33,.67,4.7,wood);
    });
    tick.push((s,active)=>{logs.position.y=active?0:-1.6;});
  }else if(id==='st-germain'){
    group(k,0,-4,0,q=>sign(q,'ST. GERMAIN','SNOWMOBILE RACING',6));
    for(const side of [-1,1]){
      const sled=snowmobile(k,side*3,2,side*-.29,side);
      tick.push((s,active)=>{sled.position.x=side*3+(active?1.24*sin(s.age*2+side):0);});
    }
  }else if(id==='minocqua'){
    for(let z=-43;z<=3;z++){
      part(0,.136,z,5.1,.32,.99,wood);
      for(const x of [-2.26,2.26]){
        if(z%3===0)part(x,.657,z,.232,2.61,.26,wood);
        part(x,1.729,z,.228,.19,1.06,wood);part(x,1.15,z,.105,.1,1.06,wood);
      }
    }
    const rails=group(k,0,0,0,q=>{
      for(const x of [-.81,.81])q.part(x,.416,-20,.141,.204,47,iron);
      for(let i=0;i<47;i++)q.part(0,.31,3-i,3,.081,.39,0x49271b);
    });
    tick.push((s,active)=>{rails.visible=!!active;});
  }else if(id==='rhinelander'){
    group(k,-4,-1,.24,q=>sign(q,'RHINELANDER','HODAG COUNTRY',4.8));
    for(let j=0;j<11;j++)part(1.6+.27*cos(j*3),.025,6-j*.68,.39,.064,.45,0x403025,0,ball);
    const beast=group(k,2,0,-.62,q=>{
      const green=0x237349;
      q.part(0,1.1,0,2.18,2.08,3.57,green,0,ball);
      q.part(0,1.48,1.54,2.27,1.837,1.912,0x348354,0,ball);
      q.part(0,1.28,2.266,1.521,.502,.488,iron,0,ball);
      for(let j=0;j<8;j++){
        q.part(0,2.18,-1.22+j*.331,.45,.946,.453,cream,0,new T.ConeGeometry(.5,1,7));
        q.part((j-3.5)*.16,1.298,2.49,.114,.279,.089,cream,0,box);
      }
      for(const side of [-1,1]){
        q.part(side*.67,2.19,1.317,.55,1.56,.54,cream,-side*.47,new T.ConeGeometry(.5,1,9));
        q.part(side*.433,1.869,2.28,.29,.246,.146,0xffd640,0,ball,lamp);
        for(const z of [-.85,.85])q.part(side*.806,.55,z,.622,1.12,.624,green,0,box);
      }
    });
    tick.push((s,active)=>{beast.visible=!!active;beast.rotation.y=-.56+.2*sin(s.time);});
  }else{
    const loon=id==='phelps';
    const animal=group(k,0,-2,0,q=>{
      if(loon){
        q.part(0,0,0,1.342,.58,.626,0x142632,0,ball);
        q.part(.41,.29,0,.282,.739,.309,0x162325,0,ball);
        q.part(.477,.622,0,.447,.382,.37,0x101e25,0,ball);
        q.part(.785,.621,0,.461,.083,.125,iron,0,ball);
        q.part(.558,.659,.165,.057,.057,.057,0xea3626,0,ball,lamp);
        for(let i=0;i<6;i++)for(let j=0;j<3;j++)q.part(-.41+i*.127,.07+j*.073,.255-.029*j,.086,.052,.081,cream,0,ball);
        q.part(.392,.377,0,.261,.068,.29,cream,0,ball);
      }else{
        q.part(0,0,0,3.32,.77,.822,0x809447,0,ball);
        q.part(-1.614,0,0,.776,1.27,.136,0x91672b,0,new T.ConeGeometry(.5,1,7));
        q.part(1.189,.132,.272,.126,.126,.134,iron,0,ball);
        for(let j=-4;j<=3;j++)q.part(j*.225,.041,.334,.115,.47,.101,0x4e6032,0,ball);
      }
    });
    group(k,-5,2,.38,q=>sign(q,loon?'NORTH TWIN LAKE':'BOULDER JUNCTION',loon?'LAKEFRONT PINES':'MUSKY COUNTRY',4.79));
    tick.push((s,active,still)=>{
      animal.visible=!winter;
      animal.position.set((active?0:2)+1.42*sin(s.time*.4),loon?-.048:active?.97+(still?0:.44*sin(s.time*4)):-.2,active?.1:-2);
    });
  }
}

export function journeyScene(s,maps,low){
  const kit=winterKit(),{scene,shadow}=kit,tick=[];
  const local=s.place.town===towns[0],winter=s.season===0;
  const weather=landscape(kit,maps,s,local,low);
  if(local)conover(kit,tick,winter);
  else regional(kit,tick,s.place.id,winter);
  kit.build(scene);
  // Swap roof snow for dark metal and pale window sills in warm seasons.
  if(!winter){
    const color=new T.Color();
    scene.traverse(o=>{
      if(o.isInstancedMesh&&o.material===kit.solid&&o.instanceColor){
        for(let j=0;j<o.count;j++){
          o.getColorAt(j,color);if(color.getHex()===0xe8f2ff)o.setColorAt(j,color.setHex(0x38534e));
        }
      }
    });
  }
  const wildlife=drawWildlife(scene,s.floor);
  const shade=shadow(2.9,4.35,.97),eagle=group(kit,0,0,0,q=>{
    q.part(0,0,0,.43,.297,1.29,0x402a21,0,q.ball);
    q.part(0,.061,-.612,.328,.282,.394,cream,0,q.ball);
    for(const sign of [-1,1])q.part(sign*.854,.165,0,1.92,.128,.732,0x332822,.201*sign,q.ball);
  });
  const tracks=Array.from({length:20},()=>shadow(.259,.31,.78));
  for(const print of tracks)print.visible=false;
  let previous=null,step=0;
  return {scene,dispose:kit.dispose,update(p,camera,still){
    const id=p.effect?p.place.id:'';
    const angle=p.yaw,x=sin(angle),z=-cos(angle),y=p.floor(p.x,p.z);
    const portrait=camera.aspect<.86;
    const close=p.close;
    const dist=close?.3:portrait?7.6:6.85;
    camera.fov=close?(portrait?49:32):portrait?78:53;
    camera.far=157;camera.near=.067;
    camera.position.set(p.x-dist*x,y+(close?2.16:portrait?3.45:2.72),p.z-dist*z);
    const sky=id==='hill',lake=close&&['phelps','boulder-junction'].includes(p.place.id);
    const crew=close&&p.place.id==='hall';
    camera.lookAt(p.x+13*x+(crew?1.88:0),y+(sky?1.42:lake?-.15:crew?1.21:close?2:.23),p.z+13*z);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    shade.position.set(p.x,y+.049,p.z);shade.rotation.set(-PI/2,0,-angle);
    if(!previous||Math.hypot(p.x-previous.x,p.z-previous.z)>.81){
      const print=tracks[step++%tracks.length],side=step%2?.167:-.167;
      print.visible=true;
      const u=p.x-z*side,v=p.z+x*side;
      print.position.set(u,p.floor(u,v)+.043,v);previous={x:p.x,z:p.z};
    }
    weather(p,camera);
    for(const update of tick)update(p,id,still);
    const t=p.time,e=t*.21;
    eagle.position.set((local?76:0)+cos(e)*19,10+cos(e*2),(local?-64:0)+sin(e)*15);
    eagle.rotation.set(0,PI-e,.212);
    const deer=local?[0,1].map(i=>({x:32+i*5+sin(t*.24)*5,z:-90+i*2,heading:cos(t*.24)>0?PI/2:-PI/2,
      phase:t*3+i,mode:'wander',pace:Math.abs(cos(t*.24))*1.2,buck:!i})):[];
    wildlife({x:p.x,z:p.z,time:t,crossing:[],deer,animals:[]},still);
  }};
}
