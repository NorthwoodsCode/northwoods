// WIS 29 in the compressed valley. North is -Z. All route points are on
// the walking line. Signposts sit off the shoulder, facing approaching traffic.
export const junction={x:144,z:-395,name:'Wausau · WIS 29'};
const roadZ=junction.z;
export const roadBridge={x:28,z:roadZ,name:'WIS 29 bridge'};
export const marker={x:-267,z:-484,name:'45×90 marker'};
export const warning={x:260,z:roadZ,name:'Watch for Deer'};
const bend={x:-58,z:roadZ,name:'WIS 29 bend'},turn={x:bend.x,z:-454,name:'Farm road'};
const countyM={x:-337,z:turn.z,name:'County M'},countyU={x:countyM.x,z:-470,name:'County U'};
// The order and turn directions follow Visit Wausau's 45×90 route.
const meridian={x:marker.x,z:countyU.z,name:'Meridian Road'};
const west=[junction,{x:61,z:roadZ,name:'River bridge'},{x:-5,z:roadZ,name:'West bank'},
  {x:-32,z:roadZ,name:'Marathon City'},bend,turn,{x:-167,z:turn.z,name:'Ginseng fields'},
  countyM,countyU,meridian,marker];
const weston={x:208,z:roadZ,name:'Weston'},hatley={x:388,z:roadZ,name:'Hatley'};
export const mountainBay={start:weston.x,end:hatley.x,z:roadZ+6};
const east=[junction,weston,warning,{x:305,z:mountainBay.z,name:'Mountain-Bay Trail'},
  {x:373,z:mountainBay.z,name:'Hatley trailhead'},hatley];
export const highways={west,east};
const roadStops=[...west,...east.slice(1)];

function lane(a,b){
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:Math.abs(a.x-b.x)/2,d:Math.abs(a.z-b.z)/2};
}
export const lanes=[lane(bend,east.at(-1)),lane(bend,turn),lane(turn,countyM),
  lane(countyM,countyU),lane(countyU,meridian),lane(meridian,marker)];
const gap=(x,z,p)=>Math.max(Math.abs(x-p.x)-p.w,Math.abs(z-p.z)-p.d);
function roadDistance(x,z){
  let d=Infinity;
  for(const p of lanes)d=Math.min(d,gap(x,z,p));
  return d;
}
const fields=[{x:-117,z:turn.z+16},{x:-209,z:turn.z-16}];
const yards=[{x:-115,z:turn.z-16},{x:-213,z:turn.z+16}];
const meadow={x:warning.x+22,z:roadZ,w:11,d:13};
const trailBed={...lane(weston,hatley),z:mountainBay.z,d:3};
const clearings=[meadow,trailBed,...fields.map(p=>({...p,w:24,d:11})),...yards.map(p=>({...p,w:24,d:12}))];
export function roadClearance(x,z){
  if(z>roadZ+22||z<marker.z-16)return Infinity;
  let d=roadDistance(x,z)-6;
  for(const p of clearings)d=Math.min(d,gap(x,z,p)-2);
  return d;
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// Blend a gently graded lane into Rib Mountain. The middle of the bridge
// retains the river bed beneath the deck. Keep the two town blocks clear.
export function gradeRoad(x,z,y,deckY,deckHalf){
  if(z>roadZ+22||z<marker.z-16||x<countyM.x-18||x>east.at(-1).x+16)return y;
  const f=roadClearance(x,z);
  if(f>=10)return y;
  const span=Math.abs(x-roadBridge.x)-deckHalf;
  if(span< -5)return y;
  const westGrade=deckY+16*smooth((roadBridge.x-deckHalf-x)/55)-4*smooth((roadZ-z)/(roadZ-turn.z));
  const eastGrade=deckY+9.8*smooth((x-roadBridge.x-deckHalf)/90)-3*smooth((x-junction.x)/64);
  const weight=(1-smooth(f/10))*smooth((span+5)/5);
  return y+((x<roadBridge.x?westGrade:eastGrade)-y)*weight;
}
export function roadRegion(p){
  if(p.z>roadZ+22||p.z<marker.z-12)return;
  for(const q of roadStops)if(Math.hypot(q.x-p.x,q.z-p.z)<7)return q.name;
  if(roadClearance(p.x,p.z)>0)return;
  if(p.x<bend.x)return 'Marathon County';
  return p.x>east[1].x?'Mountain-Bay Trail':'WIS 29';
}

function sign(x,z,text,facing,kind='guide'){
  const width=kind==='fire'?1:kind==='warning'?1.18:2.36;
  return {x,z,text,facing,kind,w:facing? .16:width,d:facing?width:.16,h:kind==='fire'?1.6:3.25,road:'sign'};
}
export const roadProps=[
  sign(west[3].x,roadZ-5,'Marathon City',1),
  sign(bend.x-5,roadZ,'WIS 29  →',1),
  sign(turn.x,turn.z-5,'←  WIS 29',0),
  sign(countyM.x-5,turn.z,'County M  →',1),
  sign(countyU.x,countyU.z-5,'County U  →',0),
  sign(meridian.x+5,meridian.z,'←  Meridian Rd',-1),
  sign(weston.x,roadZ-5,weston.name,-1),
  sign(warning.x,roadZ-5,warning.name,-1,'warning'),
  sign(east[3].x,mountainBay.z+3.65,'Mountain-Bay Trail',-1,'trail'),
  sign(hatley.x+4,roadZ,hatley.name,-1),
  ...[218,239,261,324,346,368,385].map(x=>({
    x,z:mountainBay.z+2.6,w:.16,d:.16,h:1.65,road:'blaze'
  })),
  {...marker,x:marker.x-1.78,z:marker.z-2.35,w:1.44,d:1.08,h:2.55,road:'marker'},
  ...yards.flatMap(({x,z},i)=>[
    {x,z,w:5.8,d:4.7,h:8,road:'dairy'},
    {x:x+9,z,w:2,d:2,h:11,road:'silo'},
    {x:x-18,z,w:1.25,d:1.25,h:5.6,road:'stand'},
    sign(x+5,turn.z+(i?5:-5),i?'143906':'144218',1,'fire')
  ]),
  ...fields.flatMap(({x,z})=>Array.from({length:36},(_,i)=>({
    x:x+(i%9-4)*5,z:z+(Math.floor(i/9)-1.5)*4,w:.09,d:.09,h:2.46,link:i%9<8,road:'ginseng'
  })))
];
