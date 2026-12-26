import {asphalt,slab,circle} from './street-detail.js';
// The final blocks match the Greater Wausau centreline junctions.
// House exteriors and the family driveway are fictional.
export const westonArrival={name:'Schofield Avenue',x:1426,z:1185};
const schofield=westonArrival.name,von='Von Kanel Street',court='Annabelle Court';
export const westonTour=[
  [1460,1185,schofield,'East on Schofield Ave · Turn south on Von Kanel'],
  [1460,1284,von,'Continue south across E Jelinek Ave'],
  [1460,1452,court,'Turn east onto Annabelle Court'],
  [1500,1452,court,'East turning circle · Annabelle Court']
].map(([x,z,name,hint],index)=>({x,z,name,hint,index,outing:'weston'}));

export function westonPosition(p){
  // Migrate parked cars, followers and pins in the former compressed village.
  if(!p||p.x<238||p.x>331||p.z< -283||p.z> -229)return p;
  const x=p.x+1186+(p.z> -248?Math.max(-19,Math.min(14,(p.x-274)*.85)):0);
  const z=p.z< -259?p.z+1452:p.z< -249?1284+p.z+251:p.z+1689;
  return {...p,x,z};
}

export const streets=[];
function strip(name,x,z,w,d){streets.push({name,x,z,w,d});}
strip(schofield,1460,1185,70,9.6);
strip('East Jelinek Avenue',1460,1284,124,7);
strip(von,1460,1324,6.4,278);
strip(court,1480,1452,40,5.6);
for(let x=1416;x<1460;x++){
  const t=Math.min(1,Math.max(0,(x-1448)/12));
  strip(court,x,1451+t,1.1,5.6);
}
const ends=[[1416,1451],[1500,1452]];
for(const [x,z] of ends)for(let j=-5;j<=5;j++){
  strip(court,x+j,z,1.06,2*Math.sqrt(31-j*j));
}
export const westonEdge=(x,z)=>Math.min(
  Math.max(1414-x,x-1500,1169-z,z-1202),
  Math.max(1405-x,x-1510,1435-z,z-1465),
  Math.max(1452-x,x-1468,1185-z,z-1453));
export function westonStreet(x,z){
  if(x<1398||x>1522||z<1180||z>1464)return;
  return streets.find(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2);
}
export const westonLots=[
  [1449,1173,6,4,4.2,0x765439,'Pine Pharmacy','SCHOFIELD AVE',1],
  [1476,1173,10,4,4,0x9b5b43,'Everest Market','GROCERY • DELI',1],
  [1434,1197,6.5,3,4,0x805441,'County Hardware','TOOLS • SALT',-1],
  [1450,1197,5,3,3.4,0xad533a,'JJ Diner','BREAKFAST',-1],
  ...[[1470,1444.4,1,0x637489],[1481,1444.4,1,0x92694f],[1492,1444.4,1,0xb8a880],
      [1473,1459.4,-1,0x637489],[1484,1459.4,-1,0x7c635b],[1495,1459.4,-1,0x6c8580]]
    .map(([x,z,side,paint])=>[x,z,3.9,2.6,4.4,paint,null,null,side])
].map(([x,z,w,d,h,paint,title,line,side])=>({x,z,w,d,h,paint,title,line,side,weston:true}));

// West of Von Kanel the court ends in woods. Keep the bulb and shoulders open.
export const westSpruces=[
  [241,-238,10],[242,-243,8],[245,-246,11],[250,-247,9],[254,-245,7],
  [257,-247,12],[261,-245,9],[265,-247,10],[268,-244,7],
  [243,-232,8],[247,-230,11],[252,-230,8],[256,-232,9],[260,-229,12],
  [263,-231,7],[267,-229,11],[270,-231,8]
].map(([x,z,h])=>({x:x+1167,z:z+1689.6,h,r:.2+h*.02}));

// The last north-side driveway before the east turning circle. Keep the
// greeters between the garage door and the curb, clear of the driving lane.
const house=westonLots.find(p=>p.x===1492&&p.z===1444.4);
const drive=house.x+1.67,front=house.z+house.d;
export const maple={name:'Maple',x:drive-.39,z:front+1.46,line:'Hi! *drops both mittens*'};
export const xena={name:'Xena',x:maple.x+1.1,z:maple.z+.08,line:'Hi! *slow blink and a purr*'};
export const greeters=[
  {name:'Brandon',x:drive-1.46,z:front+.94,line:'Hi, Timber! Any chance you’ve seen my other mitten?'},
  {name:'Amanda',x:drive+1.57,z:front+.94,line:'Hi, Timber! He’s asking the wrong dog.'},
  maple,xena
];
export function byDriveway(s,range){
  return !s.room&&s.z>=front&&s.z<1455.7&&Math.hypot(s.x-drive,s.z-front-1.2)<range;
}
export function canGreet(s){
  return !s.lift&&!s.vertical&&!s.boss&&s.stage!==2&&!s.events.run&&s.time-s.fired>=3&&byDriveway(s,4.5);
}
export function westonPavement(s,part){
  if(westonEdge(s.x,s.z)>92)return;
  const pave=(x,z,w,d,col,level)=>part(x,10.62+level*.014,z,w,.04,d,col,false,0,0,0,false,level?0:col===0x425263?asphalt:slab);
  // The main surface and markings use the same sampled centreline as GPS.
  const width=2*Math.sqrt(31);
  for(const [x,z] of ends)if(Math.hypot(s.x-x,s.z-z)<92)
    part(x,10.62,z,width,.04,width,0x425263,false,0,0,0,false,circle);
  for(const p of westonLots){
    if(Math.hypot(s.x-p.x,s.z-p.z)>85)continue;
    const apron=p.title?4.6:2.25;
    pave(p.x+(p.title?0:1.67),p.z+p.side*(p.d+apron/2),p.title?2*p.w:3.25,apron,0x83949c,0);
  }
}
