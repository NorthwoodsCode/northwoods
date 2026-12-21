import * as T from '../vendor/three.module.min.js';
import {winterKit} from './winter-scenes.js';
import {energyMart,homeCenter,fireHall,lettering,windowPane,gable} from './conover.js';
import {fireStation} from './winter-rescue.js';
import {landscape} from './journey-land.js';
import {seedStream} from './seed.js';
import {towns} from './journey.js';
import {roads,sites,highwayX,countyZ,rink,pavilion,slope} from './conover-layout.js';
import {drawWildlife} from './fauna.js';
import {snowPoint,snowFloor,loopLength,paintDial,maxSpeed,boostSpeed} from './snowmobile.js';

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
function landmark(kit,site,draw){
  return group(kit,site.object.x,site.object.z,site.rotation,draw);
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
  const west=roads.west.at(-1),east=roads.east[0];
  for(const [x,z,a,label,dir] of [[west.x-6,west.z-7,.46,'K','WEST'],[east.x+8,east.z-6,0,'K','EAST'],
    [highwayX(-63)+6,-63,0,'45','NORTH'],[east.x+27,east.z-6,-.51,'PHELPS','COUNTY K   →']]){
    group(k,x,z,a,q=>sign(q,label,dir,label.length>2?4:1.54));
  }
  for(let i=0;i<7;i++){
    const z=17-i*28,x=highwayX(z)-6.4;
    part(x,4.6,z,.21,9.2,.2,wood);part(x,8.8,z,.23,.14,2,wood,0,undefined,undefined,0,PI/2);
    if(i===6)break;
    for(const u of [-.79,0,.79]){
      const p=[0,14,28].map(d=>new T.Vector3(highwayX(z-d)-6.4+u,d===14?7.75:8.87,z-d));
      scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),14,.018,4),new T.MeshBasicMaterial({color:0x17151a})));
    }
  }
  for(const x of [36,65,126,161]){
    const z=countyZ(x)+10.2;
    part(x,.6,z,.13,1.27,.13,wood);part(x,1.38,z,.35,.38,.59,pine,0,k.box);
    part(x+.2,1.58,z,.02,.29,.06,red);part(x+.2,1.72,z,.02,.102,.18,red);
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
    function follow(vehicle,z,lane){
      vehicle.position.set(highwayX(z)+lane,0,z);
      vehicle.rotation.y=Math.atan2(highwayX(z+1)-highwayX(z-1),2)+(lane>0?PI:0);
    }
    follow(pickup,(s.time*7+89)%205-155,-1.9);
    plow.visible=id==='mart';
    follow(plow,still?0:13-s.age*5%152,1.9);
  });
}

function park(k,tick,winter){
  const {part,box,lamp,ball}=k;
  const trail=sites.pioneer.object;
  landmark(k,sites.pioneer,q=>{
    sign(q,'PIONEER CREEK','RECREATION  TRAIL',5.6,'#98642c');
    for(const side of [-1,1])for(let j=0;j<3;j++){
      q.part(2.54*side,1.94+j*.235,.148,.455-j*.115,.412,.045,pine,0,new T.ConeGeometry(.5,1,6));
    }
  });
  const snowshoe=group(k,trail.x-2,trail.z-.3,0,q=>{
    const loop=new T.Mesh(new T.TorusGeometry(.34,.028,7,28),new T.MeshLambertMaterial({color:0xe8a746}));
    loop.scale.y=1.83;loop.position.y=.76;q.scene.add(loop);
    for(let i=-3;i<=3;i++)q.part(0,.76+i*.116,0,.58-Math.abs(i)*.03,.027,.026,cream);
    q.part(0,.74,0,.024,1.18,.024,wood);q.part(0,.25,0,.071,.54,.064,wood);
  });
  landmark(k,sites.park,q=>sign(q,'CONOVER  TOWN  PARK','YOUR STARTING POINT OF ADVENTURE!',6,'#973127'));
  const {x:px,z:pz}=pavilion,{x:rx,z:rz}=rink;
  // Covered picnic tables, warm-up shelter and outdoor rink. Their exact
  // setbacks are illustrative pending an on-site view down the hill.
  for(const side of [-1,1])for(const dz of [-6,0,6]){
    part(px+side*5,1.63,pz+dz,.28,3.29,.28,wood);
    part(px+side*4.5,2.68,pz+dz,.17,1.7,.17,wood,side*.81);
  }
  gable(k,px,3.2,pz+6.6,11,2.15,13.2,1,wood);
  for(const dz of [-4,0,4]){
    part(px,.78,pz+dz,6,.13,1.13,wood);
    for(const side of [-1,1]){
      part(px,.44,pz+dz+side*.91,6,.12,.37,wood);
      part(px+side*2,.4,pz+dz,.23,.8,2.11,wood);
    }
  }
  const string=group(k,px,pz-6.5,0,q=>{
    for(let i=-10;i<=10;i++){
      q.part(i*.5,3+.12*cos(i*.58),0,.16,.2,.16,i%2?0xffc54a:0xff7040,0,ball,lamp);
      if(i%3===0)q.halo(i*.5,3,0,2.1,0xffa24b).material.opacity=.45;
    }
  });
  group(k,rx-14,rz+3,0,q=>{
    q.part(0,1.52,-4,6,3.05,8,0x804a33);
    for(let i=0;i<15;i++)q.part(0,.1+i*.2,0,6,.17,.13,0x9e6138);
    gable(q,0,3,.47,6.4,1.55,9,1,wood);
    windowPane(q,-1.2,1.67,.13,2.2,1.27);
    q.part(1.36,1.13,.15,1.25,2.3,.15,pine);
    q.part(1.78,1.1,.251,.1,.1,.12,cream);
    q.part(-2,3.82,-6,.38,2.56,.37,iron);
  });
  const y=winter?.1:.04;
  part(rx,y,rz,16,.15,22,winter?0xa7d4e5:0x629043);
  for(const side of [-1,1]){
    if(winter){
      part(rx+side*8,.567,rz,.16,1,22,cream);
      part(rx+side*8,1.061,rz,.17,.093,22,red);
      part(rx,.567,rz+side*11,16,1,.155,cream);
      part(rx,1.061,rz+side*11,16,.093,.17,red);
      for(let j=-10;j<=10;j+=2)part(rx+side*8,.52,rz+j,.21,1,.082,iron);
      part(rx,.182,rz+side*4,16,.012,.138,0x4977b7);
      for(const dx of [-1,1])part(rx+dx,.68,rz+side*9,.095,1.15,.093,red);
      part(rx,1.22,rz+side*9,2.08,.092,.092,red);
    }else{
      part(rx+side*7,.128,rz,.083,.012,20,cream);
      part(rx,.128,rz+side*10,14,.012,.086,cream);
      for(const dx of [-1,1])part(rx+dx*2,1.17,rz+side*10,.11,2.2,.11,cream);
      part(rx,2.25,rz+side*10,4.1,.11,.11,cream);
    }
    for(const dz of [-9,9]){
      part(rx+side*9,4.1,rz+dz,.16,8.2,.16,iron);
      part(rx+side*9,8.1,rz+dz,.47,.65,1.522,cream,0,box,lamp);
      if(winter)k.halo(rx+side*9,8.08,rz+dz,3.1,0xffc686).material.opacity=.42;
    }
  }
  part(rx,y+.083,rz,15.9,.012,.135,winter?red:cream);
  for(let i=0;i<38;i++){
    const a=i*PI/19;
    part(rx+cos(a)*2.42,y+.084,rz+sin(a)*2.42,.11,.015,.416,winter?red:cream,0,undefined,undefined,0,-a);
  }
  // The open, north-facing run starts at a rounded, wooded crest.
  for(const side of [-1,1])for(let j=0;j<6;j++){
    const x=rx+side*6.7,z=sites.hill.z-3.37*j,h=slope(x,z);
    part(x,h+.67,z,.136,1.39,.136,wood);
    part(x,h+1.34,z,.16,.16,.16,0xff8c27);
    if(winter)part(x,h+.11,z,1.86,.46,3.8,0xd8e8f7,0,ball);
  }
  if(winter)group(k,rx+2.3,sites.hill.z-1,-.26,q=>{
    for(const dx of [-.42,.42]){
      q.part(dx,.13,0,.069,.14,1.85,iron);
      q.part(dx,.27,0,.086,.156,1.61,red);
    }
    for(let j=-3;j<=3;j++)q.part(j*.126,.375,0,.109,.097,1.58,j%2?0xbf3821:0xb2672c);
    q.part(0,.55,-.77,1.23,.11,.14,red);
  },slope(rx+2.3,sites.hill.z-1));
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
      walker.position.set(rx+5.6*cos(a),y+.107,rz+7*sin(a));walker.rotation.y=Math.atan2(-5.6*sin(a),7*cos(a));
      legs.forEach((leg,j)=>{leg.position.copy(walker.position);leg.position.y+=.645;leg.rotation.set(.38*sin(a*15+j*PI),walker.rotation.y,0,'YXZ');});
    });
  }
  const stars=group(k,rx,rz+5,0,q=>{
    const pts=[[-6,14],[-3,14.4],[0,13.7],[2,12],[7,12.4],[6,9],[2.9,9.3]];
    const line=pts.map(([x,y])=>{
      q.part(x,y,0,.34,.34,.34,cream,0,ball,lamp);
      q.halo(x,y,0,2.44,0xffffaa);return new T.Vector3(x,y,0);
    });
    q.scene.add(new T.Line(new T.BufferGeometry().setFromPoints([...line,line[3]]),new T.LineBasicMaterial({color:0xffe39b})));
  });
  tick.push((s,id)=>{
    stars.visible=id==='hill';string.visible=id==='park'||s.light===2;
    snowshoe.position.set(trail.x+(id==='pioneer'?-1:3),0,trail.z-(id==='pioneer'?.3:2));
    snowshoe.rotation.x=id==='pioneer'?0:1.47;
  });
}

function rail(k,tick){
  const {part}=k,{x,z}=sites.grade.object;
  for(const i of [-1,1]){
    part(x-1,.59,z+i*2.95,.218,1.2,.221,wood);
    part(x-1,1,z+i*2.95,.18,.151,1.79,cream);
  }
  const tracks=group(k,x,z,0,q=>{
    for(const side of [-1,1])q.part(0,.18,side*.82,30,.13,.136,0x66636a);
    for(let i=-18;i<=18;i++)q.part(i*.8,.06,0,.266,.11,2.67,wood);
    q.part(18,1.19,-3,2.1,2.38,.2,wood);q.part(18,2.38,-3,3,.144,2,pine);
    for(const side of [-1,1])q.part(1,.578,.765*side,5,.44,.297,red);
    for(let j=0;j<5;j++)q.part(1.1,.93+j%2*.66,(j%3-1)*.66,.68,5.46,.68,wood,PI/2,new T.CylinderGeometry(.5,.5,1,12),undefined,0,0);
  });
  tick.push((s,id)=>{tracks.visible=id==='grade';});
}
function shoulders(k,winter){
  const {part,ball,box}=k,r=seedStream(4506);
  // Plowed snow and the exposed stones and grass at the same boundaries
  // in summer. Break the banks where the forecourts meet the highway.
  function bank(x,z,along){
    const w=1+r()*.9,h=.38+.64*r();
    if(winter){
      part(x,.06,z,along?2.7:w,h,along?w:2.7,0xcbd9e6,.13*r(),ball);
      part(x,.11,z,along?2.4:w*.96,h*.97,along?w*.96:2.4,0xe1ecf7,0,ball);
    }else{
      for(let j=0;j<4;j++){
        const u=x+(r()-.5)*2,v=z+(r()-.5)*2,s=.09+.31*r();
        part(u,-.065,v,s*1.35,s*.8,s,r()<.5?0x756c5a:0xa69b86,r(),ball);
        for(let i=0;i<3;i++)part(u+.3,.065,v,.021,.3+r()*.25,.027,r()<.5?0x89853a:0x66672d,r()-.5);
      }
    }
  }
  for(let z=-144;z<29;z+=1.47){
    const x=highwayX(z);
    if(Math.abs(z)>15&&Math.abs(z-roads.west.at(-1).z)>8)bank(x-5.42-r()*.4,z,false);
    if(z<-56&&z>-117&&Math.abs(z-sites.grade.z)>6)bank(x+5.24,z,false);
    if(z>-12&&z<22)bank(x+10.3,z,false);
  }
  for(let x=26;x<202;x+=1.56){
    const z=countyZ(x);
    bank(x,z-5.6-r(),true);
    if(x<66||x>98&&x<119||x>157&&x<163)bank(x,z+10.4,true);
  }
  // Delineators on the approach and a split rail fence at the park.
  for(const z of [-115,-99,-84,-69,10,24]){
    const x=highwayX(z)-4.72;
    part(x,.69,z,.083,1.44,.11,iron);
    part(x,1.32,z,.119,.15,.13,0xf3bd4f,0,box,k.lamp);
  }
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=rink.x+side*8.3,z=sites.hill.z-2.7*i,h=slope(x,z);
    part(x,h+.56,z,.15,1.18,.15,wood);
    if(i===7)continue;
    const dz=2.7,dy=slope(x,z-dz)-h;
    for(const y of [.48,.91])part(x,h+y+dy/2,z-dz/2,.11,.14,Math.hypot(dy,dz)+.11,wood,0,undefined,undefined,Math.atan2(dy,dz));
  }
}
function conover(k,tick,winter){
  const m=sites.mart.object,a=sites.center.object,h=sites.hall.object;
  landmark(k,sites.mart,energyMart);
  shoulders(k,winter);
  if(winter){
    snowmobile(k,m.x+5.42,-2.87,-.9,1);
    const smoke=Array.from({length:9},()=>k.halo(0,0,0,1,0xa3a4ae));
    tick.push(s=>smoke.forEach((p,i)=>{
      const t=(s.time*.36+i/9)%1;
      p.position.set(m.x-2.88+2.8*t*t,5+t*3.58,5.1+.283*sin(t*6));
      p.scale.setScalar(.61+2*t);p.material.opacity=.21*(1-t);
    }));
  }
  landmark(k,sites.hardware,homeCenter);
  landmark(k,sites.center,q=>{
    const {part}=q;
    // North-facing entrance between two offset wings. Local +X is west.
    for(const side of [-1,1]){
      const depth=side>0?30:25,front=side>0?0:-2;
      part(side*10,2,front-depth/2,20,4,depth,0x893e2e);
      part(side*10,4.04,front-depth/2,20.7,.31,depth+1,iron);
      for(const x of [13,17])windowPane(q,x*side,2.08,front+.09,2.33,1.6);
    }
    part(-5.5,2,-1,11,4,2,0x893e2e);
    part(-5.5,4.04,-1,11.46,.31,3,iron);
    for(let i=0;i<22;i++){
      part(0,.12+i*.174,.02,22,.017,.037,0xbaa08e);
      for(let j=0;j<47;j++)part(-10.89+j*.465+i%2*.23,.205+i*.174,.02,.015,.164,.033,0xab806c);
    }
    lettering(q,1.3,2.427,.12,4.17,1.43,['CONOVER','CENTER'],'','#f1e5cd');
    for(const x of [-8,7.25])windowPane(q,x,2.09,.09,5.412,2.32);
    part(-3.62,1.755,1.53,4.34,3.51,3.06,0x853828);
    part(-3.62,3.57,1.53,5.04,.25,3.45,iron);
    for(let i=0;i<4;i++)windowPane(q,-5.088+i*.974,1.959,3.121,.855,2.188);
    part(-8,3,3,.088,6,.088,cream);
  });
  for(let i=0;i<4;i++){
    k.part(a.x-11+i*3.3,.106,a.z-2,1.9,.22,.29,0x9f9b91,0,k.box);
    k.part(a.x-12.6+i*3.3,.016,a.z-4,.095,.018,5.5,0xf8eac6);
  }
  const flag=group(k,a.x+8,a.z-3,0,q=>{
    for(let i=0;i<13;i++)q.part(.91,i*.067,0,1.79,.067,.032,i%2?cream:red);
    q.part(.381,.638,-.028,.735,.466,.035,0x102961);
  });
  landmark(k,sites.hall,q=>fireHall(q,0,0,0));
  // The small red service shed and green-roofed outbuilding sit behind
  // the main hall. Keep the apron in front of all five doors unobstructed.
  for(const [dx,dz,w,d,paint] of [[18,15,5.5,7,red],[8,25,10,24,pine]]){
    group(k,h.x+dx,h.z+dz,PI,q=>{
      q.part(0,1.8,-d/2,w,3.6,d,paint);
      gable(q,0,3.6,.3,w+.5,1.1,d+.6,1,paint);
      q.part(0,1.53,.043,w*.69,3.1,.15,cream);
    });
  }
  let wave;
  const crew=landmark(k,sites.hall,q=>{
    wave=fireStation({...q,floor:()=>0});
  });
  // The original truck uses the mission's z=22 origin.
  crew.position.z+=12.6;
  tick.push((s,id,still)=>{
    flag.position.y=id==='center'?5.05:1.62;wave(s.time,still);
    crew.position.x=h.x+(id==='hall'?-1:1);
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
  const bars=group(kit,0,.33,0,()=>{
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

function snowRide(kit,s,maps,low){
  const {scene,part,box,ball,lamp}=kit;
  const weather=landscape(kit,maps,s,true,low);
  const amber=0xff741c,rubber=0x162432;
  // Stagger the paired reflectors around each bend. Leave space for
  // Timber to pull over before the trees begin.
  for(let i=0;i<36;i++)for(const side of [-1,1]){
    const d=i*loopLength/36;
    const {x,z}=snowPoint(d,side*6.95),h=snowFloor(x,z);
    part(x,h+.56,z,.105,1.36,.105,wood);
    part(x,h+1.14,z,.139,.26,.139,amber,0,box,lamp);
    part(x,h+1.32,z,.16,.113,.16,0xf3faff,0,box);
    for(let j=0;j<4;j++){
      const p=snowPoint(d+j*loopLength/144,side*(8.6+.58*sin(j+i)));
      part(p.x,snowFloor(p.x,p.z)-.14,p.z,4,.8+.56*cos(i+j),4,0xe6f2ff,0,ball);
    }
    if(side===-1&&i%9===1){
      const dir=snowPoint(d+1,side*6.95);
      group(kit,x,z,Math.atan2(x-dir.x,z-dir.z),q=>{
        sign(q,'TIMBER  LOOP','WINTER  TRAIL',3.6,'#144338',2.15);
      },h);
    }
  }
  const sled=group(kit,0,0,0,q=>{
    // Track, cleats, running boards and suspension.
    part(0,.30,-.56,.78,.56,2.04,rubber,0,box);
    for(let i=0;i<16;i++)part(0,.12,-1.54+i*.126,.87,.12,.047,0x394858,0,box);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)part(side*.39,.31,-1.29+i*.48,.11,.37,.37,iron,0,ball);
      part(side*.51,.545,-.47,.35,.083,2.21,iron,0,box);
      for(let i=0;i<12;i++)part(side*.57,.591,-1.41+i*.15,.18,.034,.055,0xa4bbc6);
      part(side*.68,.11,1.02,.23,.12,1.65,rubber,0,box);
      part(side*.68,.199,1.93,.22,.122,.47,amber,0,box,undefined,-.48);
      part(side*.68,.37,.99,.111,.6,.126,0xb7cfd6,side*.23,box);
      part(side*.535,.451,1.1,.134,.721,.179,red,side*.59,box);
      part(side*.544,.77,.41,.12,.39,1.52,red,0,box,undefined,-.11);
      part(side*.584,.811,.49,.06,.08,1.26,cream,0,box,undefined,-.11);
    }
    part(0,.65,-.42,1.15,.286,2.4,amber,0,box);
    part(0,.844,-.41,.879,.18,1.78,rubber,0,box);
    part(0,.675,-1.637,.772,.12,.06,0xff3117,0,box,lamp);
    q.halo(0,.67,-1.69,1.22,0xff361a).material.opacity=.56;
    part(0,.876,1.09,1.19,.68,1.43,amber,0,box,undefined,.24);
    part(0,.683,1.726,.81,.25,.12,rubber,0,box);
    part(0,1.039,1.595,.785,.16,.146,cream,0,box,lamp);
    part(0,1.146,.444,.096,.46,.103,iron,0,box,undefined,-.4);
    q.shadow(2.72,5.13,.94).position.set(0,.068,0);
  });
  const instruments=cockpit(kit,sled);
  const direction=new T.Euler(0,0,0,'YXZ');
  const spray=Array.from({length:low?14:36},()=>kit.halo(0,0,0,.6,0xe3f5ff));
  const boostLights=[-1,1].map(side=>kit.halo(side*.39,.36,-1.69,1.7,0x2aceff));
  sled.add(...boostLights);
  const beam=kit.halo(0,0,0,5.2,0xffe2a3);
  kit.build(scene);
  return {scene,dispose:kit.dispose,
    seat(root,p){
      // The wolf faces local +Z and stands on the saddle on all four paws.
      const u=p.mount;
      root.position.set(1.65*(1-u),.926*u+3.7*u*(1-u),-.37);
      sled.localToWorld(root.position);
      root.quaternion.premultiply(sled.quaternion);
    },
    update(p,camera,still){
      const x=sin(p.heading),z=-cos(p.heading),y=snowFloor(p.x,p.z);
      const grade=Math.atan((snowFloor(p.x+x,p.z+z)-snowFloor(p.x-x,p.z-z))/2);
      const roll=Math.atan((snowFloor(p.x+z,p.z-x)-snowFloor(p.x-z,p.z+x))/2);
      sled.position.set(p.x,y+.018,p.z);
      sled.rotation.set(-grade,PI-p.heading,roll+(still?0:p.slip*.26),'YXZ');
      instruments(p);
      const narrow=camera.aspect<.86;
      if(p.firstPerson){
        // Match the grade but keep the horizon level as the chassis banks.
        sled.localToWorld(camera.position.set(0,2,-.37));
        camera.quaternion.setFromEuler(direction.set(grade-.28,-p.heading,0));
        camera.fov=narrow?93:74;
      }else{
        const cx=sin(p.yaw),cz=-cos(p.yaw);
        // Use a rear quarter view to show the skis when stopped. Tuck in
        // at speed and beside the markers, and follow the local pitch.
        const sideView=still?.85:1.35+2.2*Math.max(0,1-p.pace/9);
        const offset=(narrow?.51:1)*sideView*(1-Math.max(0,-p.side)/4.5);
        const dist=(narrow?7.9:7.3)-offset*.26;
        camera.position.set(p.x-cx*dist+cz*offset,y+(narrow?4:3.45)-grade*dist,p.z-cz*dist-cx*offset);
        const at=snowPoint(p.distance+6,p.side);
        camera.lookAt(at.x-cz*offset*.64,y+(narrow?.1:-.68)+6*grade,at.z+cx*offset*.64);
        camera.fov=narrow?75:57;
      }
      const surge=still?0:T.MathUtils.smoothstep(p.pace,maxSpeed,boostSpeed);
      camera.fov+=surge*7;
      camera.far=157;camera.near=.065;
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      beam.position.set(p.x+5*x,snowFloor(p.x+5*x,p.z+5*z)+.18,p.z+5*z);
      beam.material.opacity=p.light===2?.43:.09;
      for(const light of boostLights)light.material.opacity=p.boost?.92*surge:0;
      for(let i=0;i<spray.length;i++){
        const particle=spray[i],u=(p.time*2.37+i/spray.length)%1;
        const side=(i%2?1:-1)*(.39+.6*u*(1+sin(i*11)));
        const back=1.2+u*p.speed*.22;
        particle.position.set(p.x-x*back+z*side,y+.19+u*(1-u)*(1+sin(i*3)),p.z-z*back-x*side);
        particle.scale.setScalar(.6+surge*.57);
        particle.material.opacity=still?0:(1-u)*Math.min(.54+surge*.2,p.pace*.044);
      }
      weather(p,camera);
    }};
}

export function journeyScene(s,maps,low){
  const kit=winterKit(),{scene,shadow}=kit,tick=[];
  if(s.ride)return snowRide(kit,s,maps,low);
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
    const sky=id==='hill',crest=local&&y>1&&z<-.35,lake=close&&['phelps','boulder-junction'].includes(p.place.id);
    const crew=close&&p.place.id==='hall';
    camera.lookAt(p.x+13*x+(crew?1.88:0),y+(sky?1.42:crest?-.31*y:lake?-.15:crew?1.21:close?2:.23),p.z+13*z);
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
    const deer=local?[0,1].map(i=>({x:46+i*5+sin(t*.24)*5,z:-118+i*2,heading:cos(t*.24)>0?PI/2:-PI/2,
      phase:t*3+i,mode:'wander',pace:Math.abs(cos(t*.24))*1.2,buck:!i})):[];
    wildlife({x:p.x,z:p.z,time:t,crossing:[],deer,animals:[]},still);
  }};
}
