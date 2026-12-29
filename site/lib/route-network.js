import {avenues,metroSample,streetPath,buildings} from './metro.js';
// A two-metre cost grid connects the same roads, decks and groomed trails
// the player sees. It includes permanent walls across the valley, but never
// streams distant forest tiles. Only the nearby metre grid confirms a leg.
import {blockShapes,routeGrid,searchGrid} from './navigation.js';
import {radius} from './region.js';
import {bridges,deckHalf,northRoute,riverX} from './waystations.js';
import {lanes,roadBounds,roadLine,mountainBay} from './roads.js';
import {cityStreets,streetAt} from './downtown.js';
import {westonStreet} from './weston.js';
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
      if(i>=0&&i<width&&j>=0&&j<height)surface[j*width+i]|=kind;
  }
  function line(points,kind){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
      const n=Math.ceil(Math.hypot(dx,dz));
      for(let k=0;k<=n;k++)paint(a.x+dx*k/n,a.z+dz*k/n,1.2,1.2,kind);
    }
  }
  for(const p of cityStreets)paint(p.x,p.z,p.w+2,p.d+2,road);
  for(const way of avenues){
    for(let i=1;i<way.points.length;i++){
      const a=way.points[i-1],b=way.points[i];
      if(Math.min(a.x,b.x)>radius||Math.min(a.z,b.z)>radius)continue;
      line([a,b],road|centre);
    }
  }
  const lots=buildings.filter(p=>p.x<=radius&&p.z<=radius);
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
  return {grid,surface,lots,water:new Uint8Array(surface.length)};
}

export const bridgeAt=p=>bridges.find(b=>Math.abs(p.x-b.x)<=deckHalf&&Math.abs(p.z-b.z)<=2);
function highwayAt(x,z){
  return z>=roadBounds.north&&z<=roadBounds.south&&lanes.some(p=>Math.abs(x-p.x)<=p.w+3&&Math.abs(z-p.z)<=p.d+3);
}
export function wayName(p,type,angle){
  const highway=metroSample(p.x,p.z,angle)??roadSample(p.x,p.z);
  if(highway?.gap<3.6)return highway.name;
  // Sample the outgoing direction at intersections, where a cross
  // street can be closer to the sample than the road we're taking.
  const horizontal=Math.abs(Math.sin(angle))>Math.abs(Math.cos(angle));
  const aligned=o=>(o.w>o.d)===horizontal;
  const street=cityStreets.find(o=>aligned(o)&&Math.abs(p.x-o.x)<=o.w+4&&Math.abs(p.z-o.z)<=o.d+4)??westonStreet(p.x,p.z);
  const sled=ridingTrail(p);
  if(sled&&type==='sled')return sled;
  return street?.name??(highwayAt(p.x,p.z)?'WIS 29':sled||'');
}
export function profile(s,goal){
  const type=s.sled?.type,boat=floats(s.sled);
  const byRoad=!boat&&(!!goal?.roadTown||goal?.outing==='weston'||inMetro(s)||inMetro(goal)||!!type&&type!=='sled'&&Math.min(s.z,goal?.z)<-410);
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
    if(type==='sled'&&!byRoad&&sledDistance(x,z)<trailHalfWidth)return groomed;
    const gap=roadSample(x,z)?.gap;
    if(gap<3.4)return byRoad?1+gap*gap*.14:asphalt;
    const path=sledDistance(x,z)<trailHalfWidth||trailDistance(x,z)<3;
    const street=streetAt(x,z)||westonStreet(x,z)||highwayAt(x,z);
    return factor((path?trail:0)|(street?road:0));
  }
  return {type,boat,padding,open,byRoad,factor,weight:boat?null:weight,avoid:boat?boatBlocked:current};
}

const inMetro=p=>p.x>radius||p.z>radius;
function gate(p,local){
  // Join West Thomas directly from the den. Going via Fourth Street
  // doubles back along Grand on the way to Weston and the eastern exits.
  if(p.x>radius&&local&&Math.hypot(local.x-14,local.z-104)<140)return {x:14,z:104};
  return p.x<0?{x:-79,z:-338}:p.z< -385?{x:202,z:-395}:{x:202,z:-278};
}
function onStreet(p){
  return inMetro(p)||p.metro||metroSample(p.x,p.z)?.gap<6;
}
export function networkRoute(s,goal,mode){
  const a=onStreet(s),b=onStreet(goal);
  if(a&&b&&!mode.boat&&Math.min(s.z,goal.z)>-200&&!inMetro(s)&&!inMetro(goal)&&
    (mode.byRoad||goal.pin))return streetPath(s,goal);
  // Join the sparse city graph at the edge of the original valley. Keep
  // the small grid for trails, snow, the river decks and northern routes.
  if((a||b)&&(inMetro(s)||inMetro(goal)||goal.metro)){
    if(mode.boat)return [];
    // The street graph crosses at Thomas Street and WIS 29 in the south.
    // Use the original grid for nearer downtown bridges and for cuts
    // through the blocks between Forest Street and East Bridge Street.
    const across=(s.x<0)!==(goal.x<0);
    if(a&&b&&across&&Math.min(s.z,goal.z)< -200&&s.z+goal.z<900){
      const approachGate=p=>inMetro(p)||p.x< -100?gate(p):p;
      const start=approachGate(s),end=approachGate(goal);
      const approach=start===s?[]:streetPath(s,start);
      // The grid's distance heuristic can otherwise cut across the bay
      // immediately south of Washington on a long drive from Forest St.
      const via=bridges.find(b=>b.name==='Washington Street bridge');
      const cross=start.z> -290||end.z> -290
        ? valleyRoute(s,start,via,mode).concat(valleyRoute(s,via,end,mode))
        : valleyRoute(s,start,end,mode);
      return approach.concat(cross,end===goal?[]:streetPath(end,goal));
    }
    if(a&&b&&!inMetro(s)&&!inMetro(goal)&&Math.min(s.z,goal.z)< -278)
      return valleyRoute(s,s,goal,mode);
    if(a&&b)return streetPath(s,goal);
    if(b){
      const join=gate(goal,s);
      return valleyRoute(s,s,join,mode).concat(streetPath(join,goal));
    }
    const join=gate(s,goal);
    return streetPath(s,join).concat(valleyRoute(s,join,goal,mode));
  }
  return valleyRoute(s,s,goal,mode);
}
function valleyRoute(s,origin,goal,mode){
  const {grid,surface,water,lots}=network??=build();
  const {blocked}=grid;
  blocked.fill(0);
  // The two riverside photo posts sit off-centre. Their remaining lane
  // is narrower than one regional cell. The metre grid resolves the posts.
  const fixed=o=>o.job!=='river';
  blockShapes(grid,lots,left,top,step,mode.padding);
  blockShapes(grid,s.structures.filter(fixed),left,top,step,mode.padding);
  blockShapes(grid,s.solids.filter(fixed),left,top,step,mode.padding);
  // A two-metre lattice must not leak through a thin bridge rail at an
  // oblique angle. Keep the central lane open even on odd-numbered rows.
  for(const b of bridges)for(let j=row(b.z-3);j<=row(b.z+3);j++){
    if(Math.abs(top+j*step-b.z)<1.5)continue;
    blocked.fill(1,j*width+col(b.x-deckHalf),j*width+col(b.x+deckHalf)+1);
  }
  const start=row(origin.z)*width+col(origin.x);
  // Stay within the river corridor when crossing banks. Otherwise a
  // shortcut beyond the end of the simulated current can beat a deck.
  const across=!mode.boat&&origin.z< -297&&origin.z> -495&&goal.z< -297&&goal.z> -495&&
    (origin.x-riverX(origin.z))*(goal.x-riverX(goal.z))<0;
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
  const range=Math.hypot(goal.x-origin.x,goal.z-origin.z);
  // Away from streets (especially the den across Lake Wausau), avoid
  // flooding the entire lake with equally costly off-road candidates.
  const approach=range>210&&!(surface[start]&road);
  const bias=mode.boat?1.05:mode.byRoad?(approach?4:1.12):range>320?Math.max(1.4,mode.open*.98):1.2;
  const ids=searchGrid(grid,start,(goal.x-left)/step,(goal.z-top)/step,.75,cost,{limit:45000,bias});
  return ids.map(id=>({x:left+(id%width)*step,z:top+Math.floor(id/width)*step}));
}
