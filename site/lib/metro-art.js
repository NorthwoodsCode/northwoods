import {aprons} from './metro-plan.js';
import {displays} from './east-sites.js';
import {bridgeY,crossings29,flyoverAt,span} from './metro-crossings.js';
import {ground} from './region.js';
import {brick,siding,shingles,slab} from './street-detail.js';
import {nearbyLots,metroSample,edges} from './metro.js';

const pi=Math.PI,iron=0x27394a,cream=0xe9d6ad,snow=0xe1edf5,red=0xa44436;
const masonry=[0xa9573f,0xcaa579,0x80695d,0x795142,0x857466];
const paint=[0x886d50,0x588187,0xa39474,0x914738,0x566c83];
const signals=[
  [2860,1570,'Grand Ave','GENESEE ST'],[3210,-1070,'Fifth Ave','SUPERIOR ST'],
  [3210,-1012,'Seventh Ave','SUPERIOR ST'],[3213,-1157,'Second Ave','SUPERIOR ST'],
  [3267,-1517,'WIS 64','US 45   •   NEVA RD'],[3284,-1374,'North Ave','NEVA RD'],
  [232,-241,'Forest St','GRAND AVE'],[309,-87,'E Thomas St','GRAND AVE'],
  [359,91,'Townline Rd','GRAND AVE'],[441,389,'Kent St','GRAND AVE'],
  [498,907,'Schofield Ave','WESTON ↖'],[511,934,'Ross Ave','SCHOFIELD'],
  [857,1100,'Alderson St','SCHOFIELD AVE'],[1056,1210,'Birch St','SCHOFIELD AVE'],
  [1250,1208,'Camp Phillips Rd','WESTON'],[1460,1185,'Von Kanel St','SCHOFIELD AVE'],
  [1460,1284,'E Jelinek Ave','VON KANEL ST'],[1254,1464,'WIS 29 West','WAUSAU'],
  [1257,1524,'WIS 29 East','GREEN BAY'],[1660,1224,'Municipal St','SCHOFIELD AVE'],
  [449,488,'Lake View Dr','GRAND AVE'],[-358,0,'W Thomas St','17TH AVE'],
  [-353,-338,'17th Ave','US 51 ←'],[-430,-338,'Stewart Ave','RIB MOUNTAIN ↓'],
  [1255,1031,'Ross Ave','CAMP PHILLIPS RD'],[1056,1695,'Ministry Pkwy','MEDICAL CENTER']
];
// Give the facade facing the street a door, sheltered glass and a driveway.
// The shader supplies the other elevations beyond the nearby trim.
function frontage(s,b,part,sign,distance){
  const {x,z,w,d,h,title,kind}=b,y=ground(x,z);
  const seed=Math.round(Math.abs(13*x+37*z)),home=!title&&w*d<18&&h<6.5;
  const tone=kind==='museum'?0xc5934e:kind==='hospital'?0xc9c3b5:
    kind==='pool'?0x408d91:(home?paint:masonry)[seed%5];
  const pane=s.sky.day<.42?0xffc56f:0x41667c;
  const roof=s.season?iron:snow;
  function box(a,v,c,width,height,depth,col,finish=0,roll=0,lit=false){
    part(x+a,y+v,z+c,width,height,depth,col,false,0,roll,0,lit,finish,x);
  }
  if(!title&&distance>42)return;
  box(0,h/2-.43,0,w*2+.025,h+.86,2*d+.025,tone,home?siding:brick);
  box(0,h+.14,0,w*2+.46,.3,2*d+.46,roof);
  if(home){
    for(const k of [-1,1]){
      box(k*w*.5,h+.35+w*.19,0,w*1.16,.19,d*2+.63,roof,shingles,-k*.37);
      box(k*w*.5,h+.24+w*.19,d+.21,w*1.13,.15,.13,cream,0,-k*.37);
    }
    box(-w*.51,h+.5,-d*.41,.55,1.8,.55,red,brick);
  }else{
    box(-w*.46,h+.63,-d*.32,Math.min(2,w*.67),.86,Math.min(2,d*.66),0x72828c);
    box(w*.53,h+.58,d*.15,.57,1,.57,iron);
  }
  const close=distance<29||title;
  const road=metroSample(x,z);
  const front=b.face??(road?nearestFace(x,z,road):'S');
  for(const [face,n,k] of [['N',false,-1],['S',false,1],['W',true,-1],['E',true,1]]){
    const length=n?d:w,depth=n?w:d;
    const primary=face===front;
    if(!primary&&(n?s.x-x:s.z-z)*k<depth)continue;
    function panel(u,v,t,a,height,r,col,light=false){
      const side=k*(depth+t);
      box(n?side:u,v,n?u:side,n?r:a,height,n?a:r,col,0,0,light);
    }
    const floors=Math.max(1,Math.round(h/3.2)),slots=Math.max(1,Math.floor(length*2/(home?2.3:3.25)));
    for(let row=0;row<floors;row++){
      for(let i=0;i<slots;i++){
        const u=(i+.5)*length*2/slots-length;
        if(!row&&primary&&Math.abs(u)<1.35)continue;
        const lit=s.sky.day<.42&&(seed+row+i)%4!==0;
        const width=length*2/slots*(home?.59:row?.51:.81);
        const level=(row+.5)*h/floors;
        panel(u,level,.047,width,row?1.55:home?1.3:2,.09,lit?pane:0x476e84,lit);
        if(close){
          panel(u,level-(row?.81:home?.7:1.04),.12,width+.23,.135,.26,cream);
          panel(u,level,.115,.087,row?1.58:home?1.32:2.04,.08,iron);
          if(kind==='foundry'&&row&&i%3===1){
            panel(u,level-.92,.5,width+1,.18,1,iron);
            panel(u,level-.52,.92,width+1,.71,.08,0x475563);
          }
        }
      }
    }
    if(!primary)continue;
    const doors=home?.98:2.3;
    panel(0,1.2,.13,doors+.27,2.4,.25,cream);
    panel(0,1.12,.28,doors,2.24,.1,iron);
    panel(0,1.5,.35,doors*.79,1.18,.09,pane,s.sky.day<.42);
    panel(0,2.58,.57,Math.min(length*1.95,doors+2),.22,1.25,kind==='school'?0x1f634e:iron);
    panel(0,2.72,.57,Math.min(length*1.95,doors+2),.08,1.27,roof);
    if(home)panel(0,.06,1.1,1.64,.15,2.14,0xa0a8a8);
    if(title){
      const offset=k*(depth+.39);
      const level=Math.min(h-.62,4.07);
      const width=Math.min(8.4,length*1.7);
      panel(0,level,.18,width+.51,2.32,.34,iron);
      sign(x+(n?offset:0),y+level,z+(n?0:offset),width,2.04,title,b.line,'board',n?k*pi/2:k>0?0:pi);
      if(kind==='hospital'){
        panel(0,12,.14,2.2,6,.25,red);panel(0,12,.14,6,2.2,.25,red);
      }
    }
  }
  if(kind==='lanes'){
    for(const k of [-1,1]){
      box(0,h+.36,k*d,2*w+.6,.22,.3,0xff6960,0,0,true);
      // Oversize white pins on either side of the marquee.
      const a=k*4.61;
      for(const [height,r] of [[.39,.36],[.92,.48],[1.46,.4],[1.91,.23],[2.34,.26]])
        part(x+a,y+2.61+height,z+d+.62,r*2,.89,r*2,0xfff3cb,true);
      for(const v of [4.43,4.62])box(a,v,d+.62,.48,.095,.48,red);
    }
  }
  if(kind==='museum')for(let i=-2;i<=2;i++)box(i*2.5,5.6,-d-.21,2.1,1.8,.36,[red,0xe7a739,0x4a8d93,0x364672,0x88aa4a][i+2]);
  if(kind==='school'||kind==='foundry')for(let i=-w+1;i<w;i+=4)
    box(i,h*.5,-d-.11,.39,h+.15,.24,cream);
  if(kind==='pool'){
    box(14,.04,1,15,.15,17,cream);
    box(14,.15,1,13,.1,15,s.season?0x1aaabe:0x93bed1);
    for(let j=-2;j<=2;j++)box(14+j*2,.24,1,.09,.08,14,cream);
  }
  if(kind==='park'){
    for(let j=0;j<4;j++)box(0,1+j*.35,-6-j,25,.6,1,0x316859);
    for(const k of [-1,1]){
      box(k*13,6,0,.2,12,.2,iron);box(k*13,12,0,3,1.45,.25,iron);
      for(let j=-1;j<=1;j++)box(k*13+j,12,.2,.64,.94,.16,cream,0,0,true);
    }
  }
  if(kind==='lodge')for(const k of [-1,1])
    box(k*w*.5,h+2,0,w*1.18,.37,d*2+.8,roof,shingles,-k*.37);
}
function nearestFace(x,z,{segment:e,t}){
  const dx=e.a.x+t*e.u-x,dz=e.a.z+t*e.v-z;
  return Math.abs(dx)>Math.abs(dz)?dx>0?'E':'W':dz>0?'S':'N';
}

// Distances on each approach are measured from the junction, so the paint
// follows the bearing of the incoming lane, including the bends on Grand.
function approach(e,reverse,part){
  const {a,b,length,width}=e,start=reverse?b:a;
  if(length<27||!signals.some(([x,z])=>x===start.x&&z===start.z))return;
  const u=(reverse?-1:1)*e.u/length,v=(reverse?-1:1)*e.v/length;
  const yaw=Math.atan2(u,v);
  function mark(along,side,w,d,offset=0,col=cream){
    const x=start.x+along*u+side*v,z=start.z+along*v-side*u;
    part(x,ground(x,z)+.066,z,w,.026,d,col,false,yaw+offset);
  }
  for(let k=-4;k<=4;k++)mark(7,k*.93,.49,1.42);
  mark(8.65,width*.5,width-.64,.24);
  // Inner lane arrow for the left-turn pocket, then a tapered painted
  // refuge with a yellow edge separating the opposite approaches.
  mark(15,1.55,.17,2.3);mark(13.9,1.16,.91,.17);
  for(const k of [-1,1])mark(13.9+k*.21,.81,.64,.155,-k*.71);
  const amber=0xffbb4a;
  if(length<70)return;
  for(const k of [-1,1])mark(32,k*.48,.12,12,0,amber);
  for(let i=27;i<=37;i+=2)mark(i,0,.92,.12,-.62,amber);
}

// A raised crossing has a concrete curb, steel rails and amber reflectors.
// The terrain supplies the drivable deck. Rails follow the same sampled
// centreline as the tires, rather than spanning bends with a single box.
function riverSpan(e,s,part,sign){
  const {a,length,width,name}=e;
  const u=e.u/length,v=e.v/length,yaw=Math.atan2(u,v);
  const water=name==='Thomas Street bridge'||name==='WIS 29'?'Wisconsin River':'Eau Claire River';
  const at=((s.x-a.x)*u+(s.z-a.z)*v);
  for(let j=0;j<length;j+=4){
    const d=Math.min(4,length-j),t=j+d/2;
    if(Math.abs(at-t)>70)continue;
    const x=a.x+t*u,z=a.z+t*v;
    for(const k of [-1,1]){
      const X=x+k*(width+.42)*v,Z=z-k*(width+.42)*u,Y=ground(X,Z);
      part(X,Y-.28,Z,.88,.99,d+.02,0x88929b,false,yaw);
      part(X,Y+.68,Z,.15,.98,.17,iron,false,yaw);
      part(X,Y+1.04,Z,.24,.19,d+.02,iron,false,yaw);
      part(X,Y+.63,Z,.17,.16,d+.02,0xb8c4c9,false,yaw);
      if(j%12===0)part(X,Y+1.19,Z,.19,.13,.2,0xffb43c,false,yaw,0,0,true);
    }
  }
  if(name==='WIS 29'&&a.x!==215)return;
  const X=a.x-(width+1.5)*v,Z=a.z+(width+1.5)*u,Y=ground(X,Z);
  part(X,Y+1.33,Z,.12,2.7,.12,iron);
  sign(X,Y+2.57,Z,4.5,1.22,water,name,'board',yaw);
}

function overpass(b,part,sign){
  const yaw=Math.atan(b.slope),road=b.width,y=bridgeY;
  const box=(side,along,level,w,h,d,color,lit=false)=>{
    const x=b.x+side+along*b.slope,z=b.z+along-side*b.slope;
    part(x,y+level,z,w,h,d,color,false,yaw,0,0,lit);
  };
  box(0,0,-.39,2*road+2,.85,span*2,0x84919a);
  box(0,0,.06,2*road,.075,span*2,0x3d4c5b);
  for(const k of [-1,1]){
    box(k*.12,0,.103,.095,.018,span*2,0xffbc49);
    box(k*(road-.42),0,.103,.12,.018,span*2,cream);
    box(k*(road+.51),0,.44,.54,.94,span*2,0xaeb7bc);
    box(k*(road+.51),0,.96,.63,.12,span*2,snow);
    box(k*(road+.51),0,-.95,.44,.56,span*2,0x315467);
    box(0,k*13,-4.28,road*2+1,7.45,1.9,0x88969e);
    box(0,k*12,-1.23,road*2+.9,.94,2.4,0x657887);
    for(let i=-18;i<=18;i+=6)box(k*(road+.51),i,1.08,.23,.14,.24,0xffba45,true);
    sign(b.x+k*(road+1.34),y-.2,b.z,6.6,1.45,b.name,b.town??'WESTON','board',yaw+k*pi/2);
  }
}

export function metroScene(s,part,sign){
  if(s.z< -550&&s.x<380)return;
  const near=(x,z,r)=>Math.abs(s.x-x)<r&&Math.abs(s.z-z)<r;
  for(const b of crossings29)if(near(b.x,b.z,170))overpass(b,part,sign);
  if(near(855,1691,62)){
    const y=ground(855,1691);
    part(855,y+.06,1691,11,.47,11,0x8c9899,true);
    part(855,y+.21,1691,10,.42,10,s.season?0x718440:snow,true);
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      part(855+4.6*Math.sin(a),y+.42,1691+4.6*Math.cos(a),1,.9,1,0x355a45,true);
    }
  }
  for(const b of nearbyLots(s.x,s.z,103)){
    const distance=Math.hypot(s.x-b.x,s.z-b.z);
    if(b.kind==='barn'||b.kind==='silo'||b.kind==='library')continue;
    if(b.title||distance<44)frontage(s,b,part,sign,distance);
  }
  for(const {x,z,w,d} of aprons){
    if(!near(x,z,72))continue;
    const y=ground(x,z);
    part(x,y+.015,z,2*w,.06,2*d,0x596673,false,0,0,0,false,slab);
    for(let j=-d+2;j<d-1;j+=2.6){
      if(Math.abs(j)<3)continue;
      part(x+w*.51,y+.057,z+j,w*.94,.025,.09,cream);
    }
  }
  // Short sidewalk panels track the street bearing and stop at junctions.
  for(const e of edges){
    const {a,b,u,v,length,width}=e;
    if(width<3||s.x<Math.min(a.x,b.x)-52||s.x>Math.max(a.x,b.x)+52||
       s.z<Math.min(a.z,b.z)-52||s.z>Math.max(a.z,b.z)+52)continue;
    const yaw=Math.atan2(u,v),at=((s.x-a.x)*u+(s.z-a.z)*v)/length;
    if(e.name==='Thomas Street bridge'||e.name==='Camp Phillips Road'&&a.z===542||
       e.name==='Ross Avenue'&&a.z===871||e.name==='Grand Avenue'&&a.z===868||
       e.name==='WIS 29'&&a.x>=215&&a.x<390){
      riverSpan(e,s,part,sign);
      continue;
    }
    if(e.name==='Grand Avenue'||e.name==='Schofield Avenue'||s.x>2500&&width>=3.5){
      if(near(a.x,a.z,56))approach(e,false,part);
      if(near(b.x,b.z,56))approach(e,true,part);
    }
    if(width>=4.7||e.divided){
      for(let i=Math.max(1,Math.floor((at-45)/8));i*8<Math.min(length-7,at+45);i++){
        for(const k of e.divided?[0]:[-1,1]){
          const x=a.x+(i*8*u+k*width*.47*v)/length,z=a.z+(i*8*v-k*width*.47*u)/length;
          if(near(x,z,44)&&metroSample(x,z)?.segment===e)
            part(x,ground(x,z)+.05,z,.11,.028,2.65,snow,false,yaw);
        }
      }
    }
    if(width>5.1||e.oneWay||['WIS 52','US 45','County Y','Casino Drive','Hotel parking'].includes(e.name))continue;
    for(let j=Math.max(2,Math.floor((at-47)/4));j*4<Math.min(length-7,at+47);j++){
      for(const k of [-1,1]){
        const x=a.x+(j*4*u+k*(width+1)*v)/length,z=a.z+(j*4*v-k*(width+1)*u)/length;
        if(!near(x,z,47)||flyoverAt(x,z,2)||metroSample(x,z)?.gap<3.45)continue;
        const y=ground(x,z);
        const rise=(ground(x+u/length,z+v/length)-ground(x-u/length,z-v/length))*.5;
        part(x,y+.01,z,1.62,.16,4.05,0x99a6ad,false,yaw,0,-Math.atan(rise),false,slab);
        if(signals.some(([a,b])=>Math.hypot(a-x,b-z)<14)||aprons.some(p=>Math.hypot(x-p.x,z-p.z)<15))continue;
        if(j%17===6&&k===1){
          part(x,y+.46,z,.32,.8,.32,red);
          part(x,y+.84,z,.39,.22,.39,red,true);
          part(x,y+.61,z,.61,.17,.17,cream,false,yaw);
        }
        if(j%7!==2||x>2700&&displays.some(p=>Math.hypot(p.x-x,p.z-z)<6))continue;
        part(x,y+2.25,z,.105,4.6,.105,iron);
        part(x,y+4.55,z,.46,.48,.46,s.sky.day<.48?0xffce73:cream,false,0,0,0,s.sky.day<.48);
        part(x,y+4.86,z,.64,.16,.64,iron);
      }
    }
  }
  for(const [x,z,name,line] of signals){
    if(!near(x,z,63))continue;
    const phase=(s.time+Math.abs(z))%28;
    for(const k of [-1,1]){
      const u=x+k*6.3,v=z-k*6.3,y=ground(u,v);
      // Leave the street name readable from either approach to the light.
      part(u,y+1.34,v,.16,2.68,.16,iron);
      sign(u,y+3.41,v,4.6,1.46,name,line,'board',k<0?pi/2:0);
      part(u,y+4.82,v,.16,1.36,.16,iron);
      part(x+k*4,y+5.45,v,5.1,.17,.16,iron);
      part(x+k*1.8,y+4.72,v,.64,1.68,.56,iron);
      const on=phase<10?2:phase<13?1:0;
      const cross=phase<14?0:phase<24?2:phase<27?1:0;
      part(u,y+5.45,z-k*4,.16,.17,5.1,iron);
      part(u,y+4.72,z-k*1.8,.56,1.68,.64,iron);
      for(let j=0;j<3;j++)part(u,y+5.21-j*.5,z-k*1.8,.78,.39,.39,
        cross===j?[0xff4f39,0xffb32a,0x44ffad][j]:0x354451,true,0,0,0,cross===j);
      for(let j=0;j<3;j++)part(x+k*1.8,y+5.21-j*.5,v,.39,.39,.78,
        on===j?[0xff4f39,0xffb32a,0x44ffad][j]:0x354451,true,0,0,0,on===j);
    }
  }
}
