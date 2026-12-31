import {lots} from './metro-lots.js';
import {eastRoads} from './east-plan.js';
import {eastLots} from './east-lots.js';
import {eastPad,farms,landmarks as eastLandmarks} from './east-land.js';
import {flyoverAt,onFlyover} from './metro-crossings.js';
import {landmarks,metroPlan,aprons} from './metro-plan.js';

// Bin the edges once. Most samples are from a terrain vertex or tyre.
const {hypot,min,max,abs,floor}=Math;
const cells=new Map(),lotsByCell=new Map(),empty=[];
const key=(x,z)=>floor(x/32)+floor(z/32)*256;
function index(map,item,x1,z1,x2,z2){
  for(let i=floor(x1/32);i<=floor(x2/32);i++)for(let j=floor(z1/32);j<=floor(z2/32);j++){
    const id=i+256*j;
    if(!map.has(id))map.set(id,[]);
    map.get(id).push(item);
  }
}

const nodes=new Map();
function junction(x,z){
  const id=x+z*4096;
  if(!nodes.has(id))nodes.set(id,{x,z,links:[],arms:0,halfWidth:0});
  return nodes.get(id);
}
export const edges=[];
export const avenues=[...metroPlan,...eastRoads].map(([name,width,...line])=>{
  const points=[];
  for(let i=0;i<line.length;i+=2){
    const a=points.at(-1),b=junction(line[i],line[i+1]);
    points.push(b);
    if(!a)continue;
    const u=b.x-a.x,v=b.z-a.z,length=hypot(u,v);
    const divided=name==='WIS 29'&&width<5;
    const oneWay=divided||name==='Weston roundabout'||name==='WIS 29 ramp'&&a.x>1000;
    const edge={a,b,u,v,length,name,width,oneWay,divided};
    edges.push(edge);
    for(const node of [a,b]){
      node.arms++;node.halfWidth=max(node.halfWidth,width);
    }
    const cost=length*(width<4?1.26:1);
    a.links.push({to:b,length:cost});
    if(!edge.oneWay)b.links.push({to:a,length:cost});
    // Narrow diagonal buckets keep long routes out of unrelated tiles.
    const n=Math.ceil(length/32);
    for(let j=0;j<n;j++){
      const x=a.x+u*(j+.5)/n,z=a.z+v*(j+.5)/n;
      index(cells,edge,x-32,z-32,x+32,z+32);
    }
  }
  return {name,width,points};
});
for(const [id,list] of cells)cells.set(id,[...new Set(list)]);

// End the double yellow before a junction. The nearest street changes
// there and its signed lateral distance can flip direction in one tile.
// A curve with two arms and a grade-separated crossing keep their paint.
for(const e of edges){
  e.paintStart=e.a.arms>2?e.a.halfWidth+.65:0;
  e.paintEnd=e.length-(e.b.arms>2?e.b.halfWidth+.65:0);
}

function closest(x,z,candidates,limit,angle){
  let best=limit*limit,segment,t;
  for(const e of candidates){
    const dx=x-e.a.x,dz=z-e.a.z;
    const k=min(1,max(0,(dx*e.u+dz*e.v)/(e.length*e.length)));
    const sq=(dx-e.u*k)**2+(dz-e.v*k)**2;
    if(sq>=best)continue;
    if(angle!=null&&abs(Math.sin(angle)*e.u-Math.cos(angle)*e.v)<e.length*.65)continue;
    best=sq;segment=e;t=k;
  }
  if(!segment)return;
  const {a,u,v,width,name}=segment,meters=Math.sqrt(best),gap=meters*3.4/width;
  return {segment,t,name,meters,gap,side:(x-a.x)*v>(z-a.z)*u?-gap:gap};
}
export function metroSample(x,z,angle){
  const list=cells.get(key(x,z));
  return list&&closest(x,z,list,15,angle);
}

export const buildings=[...landmarks,...eastLandmarks,...farms,
  ...[...lots,...eastLots].map(([x,z,w,d,h])=>({x,z,w,d,h,metro:true}))];
// Refit existing parcels without adding a second collision footprint.
for(const [x,z,title,line,face,kind] of [
  [3229,-1111,'Antigo Lanes','BOWLING   •   ARCADE','S','lanes'],
  [2861,1610,'Mill Pond Tavern','SHUFFLEBOARD   •   CARDS','S','pub'],
  [877,1259,'Pine Bend','WESTON   •   MINI GOLF','W','putts']
]){
  Object.assign(buildings.find(b=>b.x===x&&b.z===z),{title,line,face,kind,h:5.5});
}
for(const b of buildings){
  const {x,z,w,d}=b;
  index(lotsByCell,b,x-w-6,z-d-6,x+w+6,z+d+6);
}
export const forecourt=(x,z)=>eastPad(x,z)||z>900&&aprons.some(p=>abs(x-p.x)<p.w+2&&abs(z-p.z)<p.d+2);
export function lotAt(x,z,r=0){
  return lotsByCell.get(key(x,z))?.find(p=>abs(p.x-x)<p.w+r&&abs(p.z-z)<p.d+r);
}
export function nearbyLots(x,z,r){
  const found=new Set();
  for(let i=floor((x-r)/32);i<=floor((x+r)/32);i++)for(let j=floor((z-r)/32);j<=floor((z+r)/32);j++)
    for(const p of lotsByCell.get(i+256*j)??empty)
      if(abs(p.x-x)<=r+p.w&&abs(p.z-z)<=r+p.d)found.add(p);
  return found;
}

// Control elevations join existing bridge, downtown, highway and village
// grades. Keep the ski slopes and Pine Junction outside the road cut.
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function metroGrade(x,z,y,sample){
  if(x>95&&x<253&&z>=-278&&z< -215){
    const pad=max(110-x,x-232,z+234);
    const grade=3.8+6.8*smooth((x-202)/30);
    y+=(grade-y)*(1-smooth(pad/14));
  }
  if(forecourt(x,z))return 10.6;
  const lots=lotsByCell.get(key(x,z));
  if(!sample?.segment&&!lots)return y;
  let pad=sample?.segment?1-smooth((sample.meters-sample.segment.width-2)/9):0;
  // Ease back into the hillside outside the foundation, including between
  // neighboring yards whose graded edges overlap.
  if(lots&&pad<1)for(const b of lots){
    const gap=max(abs(x-b.x)-b.w,abs(z-b.z)-b.d);
    pad=max(pad,1-smooth((gap-1)/5));
  }
  if(!pad)return y;
  let grade=10.6;
  if(x<0)grade+=9.2*smooth((-z-100)/185);
  else if(z< -216)grade=3.8+6.8*smooth((x-202)/30);
  // The west shoulder of East Bridge reaches past the end of Fourth.
  // Keep their shared road bed level across the sample boundary.
  if(z< -370&&(x>=195||z< -385&&x>185))grade=10.6+.8*smooth((-z-370)/25)*(1-smooth((x-335)/120));
  return y+(grade-y)*pad;
}
export {metroShore} from './metro-water.js';
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
function project(p){
  const bearing=flyoverAt(p.x,p.z)?(onFlyover(p)?0:Math.PI/2):null;
  const {segment:e,t}=closest(p.x,p.z,edges,Infinity,bearing);
  return {x:e.a.x+e.u*t,z:e.a.z+e.v*t,e};
}
// Plan only junctions globally. The normal collision grid still checks
// every nearby leg against parked vehicles, trees and solid buildings.
export function streetPath(from,to){
  const a=project(from),b=project(to);
  const cost=new Map(),previous=new Map(),open=new Set();
  function relax(node,d,parent){
    if(d>=(cost.get(node)??Infinity))return;
    cost.set(node,d);previous.set(node,parent);open.add(node);
  }
  if(a.e!==b.e||a.e.oneWay&&dist(a,a.e.a)>dist(b,a.e.a)){
    if(!a.e.oneWay)relax(a.e.a,dist(a,a.e.a),a);
    relax(a.e.b,dist(a,a.e.b),a);
    while(open.size){
      let n;
      for(const p of open)if(!n||cost.get(p)<cost.get(n))n=p;
      open.delete(n);
      for(const {to,length} of n.links)relax(to,cost.get(n)+length,n);
    }
    relax(b,cost.get(b.e.a)+dist(b.e.a,b),b.e.a);
    if(!b.e.oneWay)relax(b,cost.get(b.e.b)+dist(b.e.b,b),b.e.b);
  }
  const line=[b];
  for(let p=previous.get(b);p&&p!==a;p=previous.get(p))line.push(p);
  line.push(a);line.reverse();
  const points=[];
  let prev=from;
  for(const next of [...line,to]){
    const n=Math.ceil(dist(prev,next)/2);
    for(let i=1;i<=n;i++)points.push({x:prev.x+(next.x-prev.x)*i/n,z:prev.z+(next.z-prev.z)*i/n});
    prev=next;
  }
  return points;
}
