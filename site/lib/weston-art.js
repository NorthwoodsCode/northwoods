import {brick,siding,shingles} from './street-detail.js';
import {westonEdge,westonLots} from './weston.js';
import {drivewayScene} from './annabelle-art.js';

const snow=0xe6f3fa,trim=0xe7ddbf,glass=0x28455a,steel=0x25303b,gold=0xffc373;
const blades=[
  [237,-262,'Schofield Ave','CAMP PHILLIPS RD',true],
  [279,-272,'Schofield Ave','WESTON',true],
  [270,-262,'Von Kanel St','SCHOFIELD AVE',true],
  [278,-255,'E Jelinek Ave','VON KANEL ST',false],
  [270.7,-241,'Annabelle Ct','WEST END',false],
  [277.3,-241,'Annabelle Ct','EAST END',false]
];

export function westonScene(s,t,part,sign,photo,person){
  if(westonEdge(s.x,s.z)>70)return;
  const near=(x,z,r)=>Math.hypot(x-s.x,z-s.z)<r;
  drivewayScene(s,t,part,sign,photo,person);
  let facade;
  const box=(x,y,z,w,h,d,col,roll=0,lit=false,surface=0)=>part(x,y+10.6,z,w,h,d,col,false,0,roll,0,lit,surface,facade??x);
  const dark=s.sky.day<.38,cap=s.season?0x414c58:snow;
  for(const [x,z,name,line,east] of blades){
    box(x,1.63,z,.11,3.26,.11,steel);
    sign(x,13.6,z,3.05,1.02,name,line,'board',east?Math.PI/2:0);
  }
  for(const x of [237,278]){
    box(x,3,-272,.2,6,.2,steel);box(x,5.88,-268,.15,.16,8,steel);
    for(const z of [-269,-265]){
      box(x,5.13,z,.52,1.4,.61,steel);
      for(let j=0;j<3;j++)part(x-.28,16.15-j*.42,z,.13,.32,.32,[0x73291f,0x92681e,0x46ffae][j],true,0,0,0,j===2);
    }
  }
  for(const {x,z,w,d,h,paint,title,line,side:k} of westonLots){
    if(!near(x,z,72))continue;
    facade=x;
    const front=z+k*d;
    if(title){
      box(x,h/2,z,2*w,h,2*d,paint,0,false,brick);
      box(x,h,z,2*w+.36,.32,2*d+.4,cap);
      box(x,1.55,front,2*w-.9,2.57,.12,glass);
      box(x,3,front+k*.49,2*w,.26,1.23,steel);
      box(x,3.18,front+k*.49,2*w,.11,1.3,s.season?paint:snow);
      if(h>5)box(x,4.62,front,2*w-1,2.21,.16,glass);
      sign(x,14.52,front+k*.22,5.5,1.74,title,line,'board');
      if(!near(x,z,45))continue;
      for(let a=1;a<2*w;a+=2){
        box(x-w+a,1.56,front+k*.1,.12,2.6,.14,trim);
        if(h>5)box(x-w+a,4.6,front+k*.1,.15,2.2,.23,trim);
        box(x-w+a+.64,2.25,front+k*.09,1.09,.53,.05,dark?gold:0x7595a3,0,dark);
      }
      for(const j of [-1,1]){
        box(x+j*2.7,1.5,front+k,.27,3,.27,trim);
        box(x+j*.56,1.3,front+k*.19,1.09,2.6,.1,steel);
        box(x+j*.56,1.59,front+k*.26,.9,1.48,.05,0x4a7280);
      }
    }else{
      const accent=x%3===0?0x385149:x%2?0x74332a:0x284359;
      const pane=dark?gold:0x658594;
      box(x,1.42,z,w*2,2.84,d*2,paint,0,false,siding);
      const close=near(x,z,30),rows=close?12:4;
      for(let j=0;j<rows;j++)box(x,2.84+(j+.5)*1.35/rows,z,7.64*(1-(j+.55)/rows),1.37/rows,2*d,paint,0,false,siding);
      for(const j of [-1,1]){
        box(x+j*2,3.54,z,4.81,.28,6.1,steel,-j*.37,false,shingles);
        if(!s.season)box(x+j*2,3.71,z,4.91,.18,6.18,snow,-j*.37);
        box(x+j*2,3.47,front+k*.47,4.72,.16,.11,trim,-j*.37);
      }
      box(x,.18,front,7.85,.36,.106,0x636b70);
      box(x+1.68,1.16,front,3.78,2.44,.12,steel);
      box(x+1.68,1.15,front+k*.066,3.53,2.3,.14,trim);
      box(x-.95,1.12,front,1.04,2.24,.15,steel);
      box(x-2.67,1.47,front,1.62,1.34,.17,trim);
      box(x-2.67,1.47,front+k*.09,1.38,1.09,.09,pane,0,dark);
      if(!near(x,z,37))continue;
      for(const side of [-1,1]){
        const wall=x+side*w;
        box(wall,1.64,z,.11,1.22,1.73,trim);
        box(wall+side*.063,1.64,z,.053,1.02,1.48,glass);
        box(wall+side*.104,1.64,z,.055,.94,.066,trim);
        box(wall+side*.104,1.64,z,.055,.063,1.47,trim);
        box(wall+side*.14,1,z,.4,.11,1.84,snow);
        box(wall,.24,z,.12,.47,2*d,0x6c7b7f);
      }
      for(let j=1;j<=4;j++)box(x+1.68,.45*j,front+k*.14,3.5,.027,.025,0x877a65);
      if(close){
        for(let j=0;j<4;j++){
          const dx=x+.41+j*.85;
          box(dx,2.026,front+k*.14,.713,.284,.069,steel);
          box(dx,2.026,front+k*.18,.619,.212,.03,0x3c5363);
          for(let r=0;r<4;r++)box(dx,.23+.45*r,front+k*.16,.742,.313,.044,0xc3bfae);
        }
        for(const side of [-1,1]){
          box(x+side*3.84,1.44,front+k*.067,.13,2.89,.14,trim);
          box(x+side*4.16,2.7,z,.17,.15,6.07,0x36414a);
          box(x-2.67+side*.951,1.48,front+k*.1,.244,1.4,.11,accent);
          box(x-.95+side*.56,1.16,front+k*.12,.099,2.32,.135,trim);
        }
        box(x-2.67,.804,front+k*.17,1.89,.113,.34,trim);
        box(x-.95,.105,front+k*.33,1.48,.21,.63,0x757979);
        box(x-.95,.65,front+k*.08,.71,.71,.1,accent);
        box(x-.56,1.064,front+k*.152,.09,.09,.14,0xc29543);
        box(x-.171,1.97,front+k*.168,.207,.409,.239,steel);
        box(x-.171,1.96,front+k*.23,.163,.279,.208,dark?gold:trim,0,dark);
        box(x,3.37,front+k*.07,.86,.48,.166,trim);
        for(let j=-1;j<=1;j++)box(x,3.37+.117*j,front+k*.16,.69,.059,.061,accent);
      }
      box(x-2.67,1.47,front+k*.17,.1,1.09,.04,steel);
      box(x-2.67,1.47,front+k*.17,1.39,.08,.04,steel);
      box(x-.95,2.55,front+k*.43,1.69,.16,1.04,s.season?accent:snow);
      box(x-.95,1.7,front+k*.09,.64,.6,.08,pane,0,dark);
      box(x-2.4,4,z-.92,.58,1.74,.68,0x994b38,0,false,brick);
      box(x-.7,.53,front+k*1.45,.11,1.06,.11,steel);
      box(x-.7,1.14,front+k*1.45,.26,.29,.55,glass);
      box(x-.54,1.35,front+k*1.45,.06,.27,.15,0xe43b24);
      part(x-2.6,10.84,front+k*.64,2.64,.66,1.14,s.season?0x31573c:snow,true);
    }
  }
  facade=null;
  // The west end uses the same streamed spruce trees as the rest of the woods.
  for(const [x,z] of [[306,-243],[308,-238],[306,-232],[280,-231],[290,-258],[301,-245],[315,-258]]){
    if(!near(x,z,58))continue;
    box(x,2.4,z,.31,4.8,.31,0x543a2b);
    for(let j=0;j<5;j++){
      const r=3.35-j*.66;
      part(x,12.48+j*.95,z,r,1.65,r,0x17433e,true);
      if(!s.season)part(x,12.92+j*.95,z,r*.87,1.12,r*.93,snow,true);
    }
  }
}
