import {asphalt,slab,circle} from './street-detail.js';
// Weston is compressed into the strip north of WIS 29. Follow the village
// zoning map for the junctions and both branches of the court. Lots are fiction.
export const westonArrival={name:'Schofield Avenue',x:240,z:-267};
const schofield=westonArrival.name,von='Von Kanel Street',court='Annabelle Court';
export const westonTour=[
  [274,-267,schofield,'East on Schofield Ave · Turn south on Von Kanel'],
  [274,-251,von,'Continue south across E Jelinek Ave'],
  [274,-237,court,'Turn east onto Annabelle Court'],
  [300,-237,court,'East turning circle · Annabelle Court']
].map(([x,z,name,hint],index)=>({x,z,name,hint,index,outing:'weston'}));

// Axis-aligned pavement patches are shared by both renderers, atlas, tires
// and district names. Sample the curved west branch and both turning circles.
export const streets=[];
function strip(name,x,z,w,d){streets.push({name,x,z,w,d});}
strip(schofield,273,-267,114,8);
strip('East Jelinek Avenue',280,-251,94,5);
strip(von,274,-259,6,44);
strip(court,287,-237,26,5.6);
for(let x=249;x<274;x++){
  const t=Math.min(1,Math.max(0,(x-259)/13));
  strip(court,x,-238.6+1.6*t*t*(3-2*t),1.1,5.6);
}
const through=streets.length,ends=[[249,-238.6],[300,-237]];
for(const [x,z] of ends)for(let j=-5;j<=5;j++){
  strip(court,x+j,z,1.06,2*Math.sqrt(31-j*j));
}
export const westonEdge=(x,z)=>Math.min(
  Math.max(237-x,x-331,-284-z,z+228),
  Math.max(215-x,x-240,-271-z,z+263));
export function westonStreet(x,z){
  if(x<215||x>331||z< -281||z> -231)return;
  return streets.find(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2);
}
export const westonLots=[
  [248,-278,6.5,4.3,6.2,0x914735,'Village Hall','WESTON',1],
  [263,-278,6,4,4.2,0x765439,'Pine Pharmacy','SCHOFIELD AVE',1],
  [290,-278,10,4,4,0x9b5b43,'Everest Market','GROCERY • DELI',1],
  [248,-258,6.5,3,4,0x805441,'County Hardware','TOOLS • SALT',-1],
  [264,-258,5,3,3.4,0xad533a,'JJ Diner','BREAKFAST',-1],
  ...[[282,-244.6,1,0x637489],[292,-244.6,1,0xb8a880],[292,-230.6,-1,0x637489],
      [284,-258,-1,0xb8a880],[295,-258,-1,0x6c8580]]
    .map(([x,z,side,paint])=>[x,z,3.9,2.6,4.4,paint,null,null,side])
].map(([x,z,w,d,h,paint,title,line,side])=>({x,z,w,d,h,paint,title,line,side,weston:true}));

// West of Von Kanel the court ends in woods. Keep the bulb and shoulders open.
export const westSpruces=[
  [241,-238,10],[242,-243,8],[245,-246,11],[250,-247,9],[254,-245,7],
  [257,-247,12],[261,-245,9],[265,-247,10],[268,-244,7],
  [243,-232,8],[247,-230,11],[252,-230,8],[256,-232,9],[260,-229,12],
  [263,-231,7],[267,-229,11],[270,-231,8]
].map(([x,z,h])=>({x,z,h,r:.2+h*.02}));

// The last north-side driveway before the east turning circle. Keep the
// greeters between the garage door and the curb, clear of the driving lane.
const house=westonLots.find(p=>p.x===292&&p.z===-244.6);
const drive=house.x+1.67,front=house.z+house.d;
export const maple={name:'Maple',x:drive-.39,z:front+1.46,line:'Hi! *drops both mittens*'};
export const xena={name:'Xena',x:maple.x+1.1,z:maple.z+.08,line:'Hi! *slow blink and a purr*'};
export const greeters=[
  {name:'Brandon',x:drive-1.46,z:front+.94,line:'Hi, Timber! Any chance you’ve seen my other mitten?'},
  {name:'Amanda',x:drive+1.57,z:front+.94,line:'Hi, Timber! He’s asking the wrong dog.'},
  maple,xena
];
export function byDriveway(s,range){
  return !s.room&&s.z>=front&&s.z< -233.3&&Math.hypot(s.x-drive,s.z-front-1.2)<range;
}
export function canGreet(s){
  return !s.lift&&!s.vertical&&!s.boss&&s.stage!==2&&!s.events.run&&s.time-s.fired>=3&&byDriveway(s,4.5);
}
export function westonPavement(s,part){
  if(westonEdge(s.x,s.z)>92)return;
  const pave=(x,z,w,d,col,level)=>part(x,10.62+level*.014,z,w,.04,d,col,false,0,0,0,false,level?0:col===0x425263?asphalt:slab);
  for(let i=0;i<through;i++){
    const {x,z,w,d}=streets[i];
    pave(x,z,w,d,0x425263,0);
  }
  // The routing grid uses strips. Draw a round edge at either end.
  const width=2*Math.sqrt(31);
  for(const [x,z] of ends)part(x,10.62,z,width,.04,width,0x425263,false,0,0,0,false,circle);
  for(const k of [-1,1]){
    pave(273,-267+k*.14,114,.105,0xfac555,1);
    for(const [x,width] of [[224,6],[253,33],[305,49]]){
      pave(x,-267+k*3.7,width,.1,0xe1edf5,1);
      pave(x,-267+k*4.55,width,1,0x95a9b6,1);
    }
    pave(274+k*.13,-259, .09,7,0xf0b640,1);
    for(let i=-3;i<=3;i++)pave(274+k*4.5,-267+i,.97,.54,0xdae9ea,2);
  }
  for(const p of westonLots){
    const apron=p.title?2.4:2.25;
    pave(p.x+(p.title?0:1.67),p.z+p.side*(p.d+apron/2),p.title?2*p.w:3.25,apron,0x83949c,0);
  }
}
