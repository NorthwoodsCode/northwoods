// A two-metre cost grid connects the same roads, decks and groomed trails
// the player sees. It includes permanent walls across the valley, but never
// streams distant forest tiles. Only the nearby metre grid confirms a leg.
import {blockShapes,routeGrid,searchGrid} from './navigation.js';
import {radius} from './region.js';
import {bridges,deckHalf,northRoute,riverX} from './waystations.js';
import {lanes,roadBounds,roadLine,mountainBay} from './roads.js';
import {cityStreets,streetAt} from './downtown.js';
import {streets,westonStreet} from './weston.js';
import {sledTrails,sledDistance,trailHalfWidth,ridingTrail} from './sled-trails.js';
import {northEdge,tracks,trailDistance} from './lakeland.js';
import {current,thinZones,thinRadius,thinIceAt} from './travel.js';
import {boatBlocked} from './free-ride.js';
import {vehicles,floats} from './fleet.js';
import {roadSample} from './north-roads.js';

const step=2,left=-radius-step,top=northEdge-step;
const width=Math.ceil(2*radius/step)+3,height=Math.ceil((radius-northEdge)/step)+3;
const col=x=>Math.round((x-left)/step),row=z=>Math.round((z-top)/step);
const road=1,trail=2,ice=4,river=8,deck=16,centre=32;
let network;
function build(){
  const grid=routeGrid(width,height),surface=new Uint8Array(width*height);
  function paint(x,z,w,d,kind){
    for(let j=row(z-d);j<=row(z+d);j++)for(let i=col(x-w);i<=col(x+w);i++)
      surface[j*width+i]|=kind;
  }
  function line(points,kind){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
      const n=Math.ceil(Math.hypot(dx,dz));
      for(let k=0;k<=n;k++)paint(a.x+dx*k/n,a.z+dz*k/n,1.2,1.2,kind);
    }
  }
  for(const p of cityStreets)paint(p.x,p.z,p.w+2,p.d+2,road);
  for(const p of streets)paint(p.x,p.z,Math.max(0,p.w/2-.86),Math.max(0,p.d/2-.86),road);
  line(roadLine,road);line(northRoute,trail);
  line([mountainBay.start,mountainBay.end].map(x=>({x,z:mountainBay.z})),trail);
  for(const path of sledTrails)line(path.points,trail);
  for(const path of tracks)line(path.map(([x,z])=>({x,z})),trail);
  for(const p of bridges)paint(p.x,p.z,deckHalf,1,deck|road);
  for(let j=row(-966);j<=row(-364);j++)for(let i=col(4);i<=col(304);i++){
    const sample=roadSample(left+i*step,top+j*step);
    if(sample?.gap<3.3)surface[j*width+i]|=sample.gap<1.45?road|centre:road;
  }
  for(const p of thinZones)paint(p.x,p.z,thinRadius,thinRadius,ice);
  for(let j=row(-495);j<=row(-297);j++)for(let i=col(18);i<=col(80);i++){
    if(current(left+i*step,top+j*step))surface[j*width+i]|=river;
  }
  return {grid,surface,water:new Uint8Array(surface.length)};
}

export const bridgeAt=p=>bridges.find(b=>Math.abs(p.x-b.x)<=deckHalf&&Math.abs(p.z-b.z)<=2);
function highwayAt(x,z){
  return z>=roadBounds.north&&z<=roadBounds.south&&lanes.some(p=>Math.abs(x-p.x)<=p.w+3&&Math.abs(z-p.z)<=p.d+3);
}
export function wayName(p,type,angle){
  const highway=roadSample(p.x,p.z);
  if(highway?.gap<3.6)return highway.name;
  // Sample the outgoing direction at intersections, where a cross
  // street can be closer to the sample than the road we're taking.
  const horizontal=Math.abs(Math.sin(angle))>Math.abs(Math.cos(angle));
  const aligned=o=>(o.w>o.d)===horizontal;
  const street=cityStreets.find(o=>aligned(o)&&Math.abs(p.x-o.x)<=o.w+4&&Math.abs(p.z-o.z)<=o.d+4)??
    streets.find(o=>(aligned(o)||o.w<2&&horizontal)&&Math.abs(p.x-o.x)<=o.w/2+.6&&Math.abs(p.z-o.z)<=o.d/2+.6);
  const sled=ridingTrail(p);
  if(sled&&type==='sled')return sled;
  return street?.name??(highwayAt(p.x,p.z)?'WIS 29':sled||'');
}
export function profile(s,goal){
  const type=s.sled?.type,boat=floats(s.sled);
  const byRoad=!boat&&(!!goal?.roadTown||!!type&&type!=='sled'&&Math.min(s.z,goal?.z)<-410);
  const padding=type?vehicles[type].radius+.48:.95;
  // Lower costs keep sleds on the connected groomed network, while
  // four-wheelers can cut across open ground without a long detour.
  const [asphalt,groomed,open]=type==='sled'?[1.45,1,4.8]:
    type==='atv'||type==='utv'?[1,1,1.65]:type?[1,2.9,3.75]:[1,1,1.09];
  const factor=bits=>{
    if(bits&deck)return 1;
    if(byRoad)return bits&centre?1:bits&road?1.35:bits&trail?5:7;
    if(bits&road)return bits&trail?Math.min(asphalt,groomed):asphalt;
    return bits&trail?groomed:open;
  };
  function weight(x,z){
    if(thinIceAt(x,z,s.relay.lake))return 16;
    const gap=roadSample(x,z)?.gap;
    if(gap<3.4)return byRoad?1+gap*gap*.14:asphalt;
    const path=sledDistance(x,z)<trailHalfWidth||trailDistance(x,z)<3;
    const street=streetAt(x,z)||westonStreet(x,z)||highwayAt(x,z);
    return factor((path?trail:0)|(street?road:0));
  }
  return {type,boat,padding,open,byRoad,factor,weight:boat?null:weight,avoid:boat?boatBlocked:current};
}

export function networkRoute(s,goal,mode){
  const {grid,surface,water}=network??=build();
  const {blocked}=grid;
  blocked.fill(0);
  // The two riverside photo posts sit off-centre. Their remaining lane
  // is narrower than one regional cell. The metre grid resolves the posts.
  const fixed=o=>o.job!=='river';
  blockShapes(grid,s.structures.filter(fixed),left,top,step,mode.padding);
  blockShapes(grid,s.solids.filter(fixed),left,top,step,mode.padding);
  // A two-metre lattice must not leak through a thin bridge rail at an
  // oblique angle. Keep the central lane open even on odd-numbered rows.
  for(const b of bridges)for(let j=row(b.z-3);j<=row(b.z+3);j++){
    if(Math.abs(top+j*step-b.z)<1.5)continue;
    blocked.fill(1,j*width+col(b.x-deckHalf),j*width+col(b.x+deckHalf)+1);
  }
  const start=row(s.z)*width+col(s.x);
  // Stay within the river corridor when crossing banks. Otherwise a
  // shortcut beyond the end of the simulated current can beat a deck.
  const across=!mode.boat&&s.z< -297&&s.z> -495&&goal.z< -297&&goal.z> -495&&
    (s.x-riverX(s.z))*(goal.x-riverX(goal.z))<0;
  const cost=(id,u,v)=>{
    const bits=surface[id];
    if(mode.boat){
      const state=water[id]||=boatBlocked(left+u*step,top+v*step)?2:1;
      return state===2?Infinity:1;
    }
    if(bits&river)return Infinity;
    if(across&&(top+v*step<=-495||top+v*step>=-297))return 24;
    if(bits&ice&&(!s.relay.lake||top+v*step< -500))return 16;
    return mode.factor(bits);
  };
  // Weight the heuristic more strongly on cross-county trips to cap
  // work on large open areas. Refine each local leg without this bias.
  const range=Math.hypot(goal.x-s.x,goal.z-s.z);
  // Away from streets (especially the den across Lake Wausau), avoid
  // flooding the entire lake with equally costly off-road candidates.
  const approach=range>210&&!(surface[start]&road);
  const bias=mode.boat?1.05:mode.byRoad?(approach?4:1.12):range>320?Math.max(1.4,mode.open*.98):1.2;
  const ids=searchGrid(grid,start,(goal.x-left)/step,(goal.z-top)/step,.75,cost,{limit:45000,bias});
  return ids.map(id=>({x:left+(id%width)*step,z:top+Math.floor(id/width)*step}));
}
