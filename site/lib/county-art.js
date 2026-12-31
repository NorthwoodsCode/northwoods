import {furniture} from './property.js';
import {ground,distance} from './region.js';
import {homes,countyStops,market,fair,gathering,prizes,picnic,woodshed} from './county-sites.js';

const wood=0x835037,oak=0xb77440,black=0x142535,cream=0xffecbf,brass=0xffba4a,
  red=0xd63739,green=0x147059,blue=0x1c6f99,white=0xebf8ff;
const {sin,cos,PI}=Math;

// Individual kits can be switched on independently in either cabin. The
// middle lane stays open between the entry rug and the original stove.
const awards=Object.keys(prizes);
export const pieces=[...furniture.map(([id])=>id),...awards.map((_,i)=>'award'+i)];
export function furnishing(id,box){
  if(id==='bed'){
    box(-3.16,.22,0,1.43,.43,2.55,wood);
    box(-3.16,.56,0,1.36,.24,2.42,cream);
    box(-3.16,.81,-1.2,1.45,.69,.11,oak);
    box(-3.16,.73,-.82,1.14,.22,.49,white);
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)
      box(-3.68+i*.35,.71,-.39+j*.355,.35,.1,.354,(i+j)%2?red:0x49262b);
    box(-3.16,.77,-.52,1.38,.09,.13,cream);
  }else if(id==='sofa'){
    box(3.21,.26,0,1.32,.52,2.65,wood);
    box(3.72,.85,0,.32,1.07,2.65,green);
    for(let i=-1;i<=1;i++){
      box(3.06,.59,.76*i,1,.27,.74,0x399475);
      box(3.53,1,.76*i,.23,.67,.73,0x26775c);
    }
    for(const k of [-1,1]){
      box(3.16,.69,1.24*k,1.4,.52,.24,green);
      box(3.31,.91,.84*k,.32,.48,.44,brass);
    }
  }else if(id==='shelf'){
    box(-3.55,1.03,-2.61,.42,2.12,1.87,wood);
    for(let i=0;i<4;i++){
      box(-3.34,.4+i*.48,-2.61,.57,.07,1.91,oak);
      for(let j=0;j<9;j++)box(-3.25,.59+i*.48,-3.36+.186*j,.37,.28+.1*sin(j*7+i),.16,[red,cream,blue,green,brass][(i+j)%5]);
    }
  }else if(id==='lamp'){
    box(3.33,.09,1.94,.55,.18,.55,black);
    box(3.33,.92,1.94,.072,1.7,.072,oak);
    box(3.33,1.77,1.94,.65,.64,.65,brass);
    for(const k of [-1,1])box(3.33,1.77+k*.3,1.94,.69,.05,.69,cream);
  }else if(id==='fern'){
    box(-3.25,.34,2,.58,.69,.58,0xbb5236);
    box(-3.25,.68,2,.68,.13,.68,oak);
    for(let i=0;i<10;i++){
      const a=i*.6283,r=.37*sin(a*2);
      box(-3.25+r*cos(a),.98+.09*sin(a*4),2+r*sin(a),.19,.54+.33*cos(a*2),.21,i%2?0x4a9958:green);
    }
  }else if(id==='ribbons'){
    box(-2.19,2.22,-3.39,2.36,.89,.13,wood);
    for(let i=0;i<4;i++)box(-3+.54*i,2.24,-3.31,.36,.54,.06,black);
  }else if(id.startsWith('award')){
    const x=-3+.54*Number(id.at(-1));
    box(x,2.09,-3.22,.22,.38,.05,blue);
    box(x,2.33,-3.19,.38,.36,.07,brass);
    box(x,2.33,-3.15,.21,.2,.04,cream);
  }
}
export function displayed(s,id){
  const home=s.properties?.[s.room?.door.deed];
  if(!home)return false;
  if(id.startsWith('award'))return home.ribbons===2&&!!s.gameStats[awards[Number(id.at(-1))]]?.wins;
  return home[id]===2;
}

function garage(s,p,part,sign){
  const {x,z}=p.bay,y=ground(x,z),owned=s.properties?.[p.deed];
  const inside=Math.abs(s.x-x)<3.35&&Math.abs(s.z-z)<5;
  const coat=p.deed==='west'?green:0x9c4332;
  part(x,y+1.99,z-4,6.2,4.3,.21,coat);
  for(const k of [-1,1]){
    part(x+3*k,y+1.98,z,.21,4.32,8.15,coat);
    for(let j=-4;j<=4;j++)part(x+3*k,y+1.95,z+j,.32,4.3,.095,wood);
    part(x+2.98*k,y+1.95,z+4,.28,4.44,.27,cream);
    part(x+2.38*k,y+.027,z,.083,.045,7.8,brass);
    part(x+2.9*k,y+3.42,z+4.18,.22,.34,.19,brass,true,0,0,0,true);
    if(!inside)part(x+1.65*k,y+4.55,z,3.62,.17,8.84,black,false,0,-k*.25);
  }
  part(x+2.91,y+1.35,z+4.31,.52,.77,.24,black);
  part(x+2.91,y+1.43,z+4.45,.36,.4,.06,owned?0x49ffe1:brass,false,0,0,0,true);
  for(let i=0;i<6;i++)part(x,y+4.12+i*.125,z+4,6.1-i*.92,.13,.24,coat);
  if(!inside)sign(x,y+4.17,z+4.16,3.1,1.05,owned?'Timber’s garage':'For sale',owned?p.name.toUpperCase():'CABIN + GARAGE  $'+p.price,'board');
}
function wheel(p,t,part){
  const x=p.x-3,z=p.z-7,y=ground(x,z)+5.8;
  for(const k of [-1,1])part(x+1.48*k,y-2.9,z, .31,6.6,.38,blue,false,0,k*.47);
  for(let j=0;j<16;j++){
    const a=j*PI/8+t*.17,b=a+PI/16,u=x+4.42*cos(a),v=y+4.42*sin(a);
    part(x+4.34*cos(b),y+4.34*sin(b),z,1.78,.15,.24,cream,false,0,b+PI/2);
    part(x+2.2*cos(a),y+2.2*sin(a),z,4.47,.089,.12,red,false,0,a);
    part(u,v,z+.15,.26,.26,.26,brass,true,0,0,0,true);
    if(!(j%2)){
      for(const k of [-1,1])part(u+k*.48,v-.49,z+.42,.065,1,.065,cream);
      part(u,v-.94,z+.42,1.1,.5,1.07,[green,blue,red,brass][j/2%4]);
      part(u,v,z+.42,1.12,.11,1.1,cream);
    }
  }
  part(x,y,z+.29,1.22,1.22,.42,brass,true,0,0,0,true);
}
function booth(p,person,part,sign){
  const x=p.x,z=p.z-3.55,y=ground(x,z),col=p===fair?red:p===market?green:blue;
  person(x-1.21,z+.33,0,col,0,false,1,p.name);
  if(p===gathering)for(const k of [-1,1])
    person(x+k*3.29,z+2.6,k*.94,k<0?red:green,0,false,1,'rider'+k);
  if(!part)return;
  part(x,y+1.26,z-1.24,5,2.6,.12,wood);
  for(const k of [-1,1]){
    part(x+k*2.39,y+1.29,z+1.17,.15,2.65,.15,cream);
    for(let i=-5;i<=5;i++)part(x+i*.48,y+2.85,z+k*.8,.48,.14,1.87,i%2?col:cream,false,0,0,k*.39);
  }
  for(let i=-5;i<=5;i++){
    part(x+i*.436,y+2.32,z+1.58,.432,.33,.09,i%2?col:cream);
    part(x+i*.436,y+2.15,z+1.58,.431,.21,.09,i%2?col:cream,true);
  }
  for(let i=0;i<2;i++){
    const h=1.1+.6*i;
    part(x+.91,y+h,z-.97,2.69,.081,.41,oak);
    for(let j=0;j<7;j++){
      part(x-.18+j*.36,y+h+.19,z-.93,.21,.31,.21,[red,brass,green][(j+i)%3]);
      part(x-.18+j*.36,y+h+.37,z-.93,.17,.09,.17,cream);
    }
  }
  part(x,y+.43,z+1,4.96,.88,.67,col);
  part(x,y+.91,z+1,5.08,.1,.78,oak);
  for(let i=-6;i<=6;i++)part(x+.39*i,y+2.37,z+1.68,.14,.14,.14,i%2?brass:white,true,0,0,0,true);
  if(p===market){
    for(let j=-2;j<=2;j++){
      part(x+j*.91,y+1,z+1,.86,.22,.68,wood);
      for(let i=0;i<10;i++)part(x+j*.91+(i%4-1.5)*.18,y+1.15+(i>=8?.14:0),z+1+(i%2)*.17,.22,.22,.22,[red,0x94bc39,brass][(j+2)%3],true);
    }
  }else if(p===fair){
    for(let i=0;i<9;i++){
      part(x+i*.47-1.9,y+1.19,z+1,.19,.43,.19,i%2?green:blue);
      part(x+i*.47-1.9,y+1.43,z+1,.11,.17,.11,cream);
    }
  }
  sign(x,y+3.42,z+.46,3.75,1.22,p===fair?'County Fair':p===market?'Farmers Market':'Sled Club',
    p===fair?'MIDWAY  •  MOTOR ARENA':p===market?'FRESH  •  LOCAL':'LAKE WAUSAU  •  RALLY','board');
}
function picnicGround(part,sign,winter){
  const {x,z,w,d}=picnic,y=ground(x,z)+picnic.h;
  // Pine plank table with trestles, iron crossbars and two long benches.
  for(let i=-2;i<=2;i++)part(x,y-.05,z+i*d*.4,w*2,.1,d*.38,i%2?oak:0xd5904d);
  for(const k of [-1,1]){
    part(x,y-.54,z+.93*k,2*w,.1,.34,oak);
    part(x+k,y-.65,z,.13,.13,2.12,wood);
    for(const j of [-1,1])part(x+k,y-.61,z+j*.61,.13,1.28,.14,wood,false,0,0,j*.42);
  }
  part(x,y-.41,z,2.3,.14,.14,black);
  const roof=ground(woodshed.x,woodshed.z)+woodshed.h,b=woodshed.z;
  part(x,roof-1.58,b,3.33,2.88,2.46,0x593120);
  for(let i=-6;i<=6;i++)part(x+i*.264,roof-1.64,b+1.25,.244,2.96,.09,i%2?0x87442d:0x783720);
  for(const k of [-1,1]){
    part(x+k*1.63,roof-1.6,b+1.3,.16,3.14,.17,oak);
    for(let i=-4;i<=4;i++)part(x+k*1.68,roof-1.55,b+i*.27,.085,3.01,.246,i%2?wood:0x6a3d28);
  }
  // Stack the cut ends of split logs below the trail marker.
  for(let i=0;i<9;i++)for(let j=0;j<3;j++)
    part(x-1.24+i*.305,roof-2.22+j*.3,b+1.38,.28,.16,.28,(i+j)%2?oak:0xe7aa61,true,0,0,PI/2);
  part(x,roof-.18,b,2*woodshed.w,.19,2*woodshed.d,green);
  part(x,roof-.045,b,2*woodshed.w,.09,2*woodshed.d,winter?white:0x356657);
  sign(x,roof-.86,b+1.34,2.6,.96,'Firewood','PACK DEN  •  WISCONSIN','board');
}
export function countyScene(s,t,person,part,sign){
  if(part){
    if(distance(s,picnic)<68)picnicGround(part,sign,!s.season);
    for(const p of homes)if(distance(s,p.bay)<78)garage(s,p,part,sign);
    if(distance(s,fair)<94)wheel(fair,t,part);
  }
  for(const p of countyStops)if(distance(s,p)<63)booth(p,person,part,sign);
  if(distance(s,fair)>50)return;
  for(let i=0;i<5;i++){
    const a=t*.28+i*2;
    person(fair.x+5.4+4.2*sin(a),fair.z+3+i*.81,cos(a)>0?PI/2:-PI/2,[green,brass,red,blue,oak][i],sin(t*5.2+i)*.67,false,1,'fair'+i);
  }
  if(!part)return;
  for(const k of [-1,1])part(fair.x+5.5+10*k,ground(fair.x,fair.z)+2.84,fair.z+1.4,.11,5.7,.11,wood);
  for(let i=-16;i<=16;i++){
    const x=fair.x+5.5+i*.61,y=ground(fair.x,fair.z)+4.74+i*i*.0036;
    part(x,y,fair.z+1.4,.62,.044,.05,black,false,0,.012*i);
    part(x,y-.17,fair.z+1.4,.16,.22,.16,[brass,white,red][(i+16)%3],true,0,0,0,true);
  }
}
