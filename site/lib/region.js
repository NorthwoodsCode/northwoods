// A compressed, fictional Wausau. Metres, north along -Z. Terrain,
// wayfinding, scenery and collision all use these same coordinates.
import {seedStream} from './seed.js';

const {sin,cos,hypot,abs,max,min,exp}=Math;
const smooth=t=>{t=max(0,min(t,1));return t*t*(3-2*t);};
export const radius=500,cellSize=32;
export const den={x:0,z:30,name:'Pack den'};
export const archZ=den.z+6;
export const prison={x:0,z:-26,name:'Ice hollow'};
export const tower={x:38,z:-12,name:'Signal station'};
export const ridge={x:-39,z:-36,name:'Granite ridge'};
export const grove={x:-34,z:27,name:'Black spruce'};
export const mountain={x:-204,z:-308,name:'Rib Mountain'};
export const city={x:144,z:-330,name:'Downtown Wausau'};
export const lake={x:9,z:-158,name:'Lake Wausau'};
export const places=[den,prison,tower,ridge,grove,mountain,lake,city];
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);

export function shoreDistance(x,z){
  const inlet=hypot(x*.88,z)-18+.69*sin(.42*x)+.8*sin(.53*z+.22*x);
  const creek=abs(z-6*sin(x*.148)-42*sin(x*.021)*smooth((-x-65)/90))-3.1+max(0,x);
  const basin=hypot((x-16-17*sin(.038*z))*.98,z+154)-144+
    5*sin(.072*x+.024*z)+4*cos(.057*z-.032*x)+1.3*sin(.31*x+.14*z);
  const river=abs(x-49-21*sin(z*.036))-17-3*cos(z*.1)+max(0,z+196);
  // The original rescue clearing sits on a small island in the inlet.
  const island=9.6-hypot(x*.73,z+27);
  const shore=15+z+smooth((abs(x)-14)/30)*(5*sin(.14*x)+4*cos(.076*x));
  return min(inlet,creek,max(min(basin,river),island,16-hypot(x+42,z+37),shore));
}
export function townDistance(x,z){
  return max(abs(x-city.x)-74,abs(z-city.z)-50);
}
export function ground(x,z,d=shoreDistance(x,z)){
  if(d<=0)return 0;
  const ridgeHeight=8*exp(-((x+40)**2+(z+37)**2)/405);
  const drift=.23*sin(x*.47+z*.19)+.17*cos(z*.61-x*.24)+.59*sin(.16*x)*sin(.21*z);
  const rolls=8+4.1*sin(x*.045+z*.015)+3*cos(z*.064)+2.6*cos(x*.12-z*.042);
  const hill=hypot((x-mountain.x)*.77,z-mountain.z+.13*(x-mountain.x));
  const rib=smooth(d/55)*(75*(1-smooth(hill/174))+11*exp(-hill*hill/1060));
  const summit=smooth(hill/89);
  const edge=(21+7*sin(x*.039+z*.016)+5*cos(z*.052+x*.017))*smooth((max(abs(x),abs(z))-447)/83);
  const woods=1.24+drift+ridgeHeight+2*smooth((d-8)/32)+
    ((rolls-8)*summit+8)*smooth((d-10)/68)*smooth((hypot(x,z)-60)/70)+rib+edge;
  const town=smooth((townDistance(x,z)+1)/20);
  return smooth(d/5)*(3.8+(woods-3.8)*town);
}
// Four clearings descend the eastern face. t is the distance downhill.
export function pisteX(i,t){
  return mountain.x+10+.48*t+i*(12+.24*t)+6*sin(t*.066+i*.98);
}
export function runDistance(x,z){
  const t=z-mountain.z;
  if(t<0||t>163)return Infinity;
  let d=Infinity;
  for(let i=-2;i<=1;i++)d=min(d,abs(x-pisteX(i,t)));
  return max(d-5-t*.024,2-t,t-161);
}
export function regionAt(p){
  const site=places.find(s=>distance(s,p)<(s===ridge?18:9));
  if(site)return site.name;
  if(townDistance(p.x,p.z)<9)return city.name;
  if(shoreDistance(p.x,p.z)<=0)return p.z< -283?'Wisconsin River':p.x< -19&&p.z> -38?'Raven creek':lake.name;
  if(distance(p,mountain)<155)return mountain.name;
  return 'Black spruce';
}

const random=seedStream(6978);
export const blocks=[];
for(let row=-2;row<=2;row++)for(let col=-3;col<=3;col++){
  if(!row&&!col)continue; // open square, with a view up the main street
  const x=city.x+col*21,z=city.z+row*21;
  const high=col===0&&row===-1;
  const h=high?49:6+3.5*Math.floor(random()**2*6)+(row<0?5:0);
  const w=high?8:5+random()*3,d=high?8:5+random()*3;
  if(shoreDistance(x,z)>15)blocks.push({x,y:ground(x,z),z,w,d,h,high});
}
export const posts=[];
for(let i=-2;i<=1;i++)for(let t=16;t<159;t+=18){
  const x=pisteX(i,t)+4+t*.033,z=mountain.z+t;
  if(shoreDistance(x,z)>3)posts.push({x,z,y:ground(x,z),h:5.5,r:.17});
}
for(let i=-3;i<=3;i++)for(const side of [-1,1]){
  const x=city.x+i*21+6,z=city.z+side*10.5;
  if(shoreDistance(x,z)>5)posts.push({x,z,y:ground(x,z),h:4.5,r:.15});
}
export const mast={x:mountain.x-5,z:mountain.z-3,h:28,r:1.65};
mast.y=ground(mast.x,mast.z);
export const crystals=[[-12,9],[14,-7],[-33,27],[-39,-36],[29,34],[33,-42]];
const clearings=[...places,...crystals.map(([x,z])=>({x,z}))];

// Each jittered grid belongs to exactly one tile. The border margin keeps
// trees in adjacent tiles apart without depending on generation order.
export function createTile(cx,cz){
  const x=cx*cellSize,z=cz*cellSize,props=[];
  const random=seedStream((((cx+32)*73856093^(cz+32)*19349663)>>>0)%2147483646+1);
  for(let i=0;i<36;i++){
    const px=x+((i%6)+.2+.6*random()-3)*cellSize/6;
    const pz=z+(Math.floor(i/6)+.2+.6*random()-3)*cellSize/6;
    const tree=random()<.82,h=tree?4+random()*9:.55+random()**2*2.3;
    const r=tree?.18+h*.022:h*.72;
    const angle=random()*6.28,type=Math.floor(random()*6);
    const edge=shoreDistance(px,pz);
    if(edge<r+1||townDistance(px,pz)<4||runDistance(px,pz)<2)continue;
    if(abs(px)<7&&pz>-42&&pz<43)continue;
    // Leave sightlines to the lit slopes and the eastern skyline.
    if(pz<18&&pz> -85&&px>-(22-pz)*.78&&px<(22-pz)*.71){
      if(pz> -21||px> -7&&px<8)continue;
      if(px< -21&&px> -39&&pz> -46)continue;
    }
    const east=px-mountain.x,south=pz-mountain.z;
    if(east>0&&east<63&&south> -12&&south<east*1.2+7)continue;
    if(clearings.some(p=>(px-p.x)**2+(pz-p.z)**2<(r+5.4)**2))continue;
    props.push({x:px,z:pz,y:ground(px,pz,edge),tree,h,r,type,angle});
  }
  return {x,z,props};
}
