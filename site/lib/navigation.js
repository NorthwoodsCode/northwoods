import {distance,ground,inBounds,places} from './region.js';
import {northRoute} from './waystations.js';
import {tomahawkBridge} from './north-roads.js';
import {current} from './travel.js';
import {floats} from './fleet.js';
export const solid=o=>!o.broken||o.weapon===0||o.kind==='fuse'||!!o.job;

// Bucket the static collision shapes when a row of tiles changes. Keep
// references so breaking an ice target changes every query immediately.
const cell=v=>Math.floor(v/8),margin=2,empty=[];
export function collisions(solids){
  const cells=new Map();
  for(const o of solids)indexSolid(cells,o);
  return {cells,solids,count:solids.length,ray:new Set()};
}
function indexSolid(cells,o,remove=false){
  const radius=o.tree?Math.max(o.r,o.h*.086):o.r;
  const w=(o.w??radius)+margin,d=(o.d??radius)+margin;
  for(let i=cell(o.x-w);i<=cell(o.x+w);i++){
    for(let j=cell(o.z-d);j<=cell(o.z+d);j++){
      const id=i+j*1024;
      if(remove){
        const bucket=cells.get(id),i=bucket.indexOf(o);
        if(i>=0)bucket.splice(i,1);
      }else{
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(o);
      }
    }
  }
}
// A sliding parked vehicle changes only a few buckets in the valley.
export function moveSolid(s,o,x,z,y){
  const cells=s.collisionIndex?.cells;
  if(cells)indexSolid(cells,o,true);
  o.x=x;o.z=z;o.y=y;
  if(cells)indexSolid(cells,o);
}
// Cells already include trunk, canopy and camera clearance. Reuse the
// candidate set for the synchronous camera and weapon ray tests.
export function alongRay(s,x,z,endX,endZ){
  const index=s.collisionIndex;
  if(index?.solids!==s.solids||index.count!==s.solids.length)return s.solids;
  const {ray,cells}=index;
  ray.clear();
  const left=cell(Math.min(x,endX)),right=cell(Math.max(x,endX));
  const top=cell(Math.min(z,endZ)),bottom=cell(Math.max(z,endZ));
  for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
    const bucket=cells.get(i+j*1024);
    if(bucket)for(const o of bucket)ray.add(o);
  }
  return ray;
}
export function nearSolids(s,x,z,r=.63){
  const index=s.collisionIndex;
  if(r>margin||index?.solids!==s.solids||index.count!==s.solids.length)return s.solids;
  return index.cells.get(cell(x)+cell(z)*1024)??empty;
}

// Local routes cover the visible scent trail. Plan only in the streamed
// tiles. Inflate trunks and walls by paw clearance, including diagonals.
export function clearStep(s,x,z,padding=.63,ignoreSled=null,ramming=false,altitude=-Infinity){
  return !obstacle(s,x,z,padding,ignoreSled,ramming,altitude);
}
// A small radius alone can advance a tour on the wrong side of a wall.
// Require clear access to the stop. Actions such as boarding still own
// their interaction checks and are never completed by this predicate.
export function reachedStop(s,goal,range){
  const d=distance(s,goal);
  if(d>=range)return false;
  if(s.sled?.flight)return !!goal.pin;
  const steps=Math.max(1,Math.ceil(d/.28));
  for(let i=1;i<=steps;i++){
    const x=s.x+(goal.x-s.x)*i/steps,z=s.z+(goal.z-s.z)*i/steps;
    if(!floats(s.sled)&&current(x,z))return false;
    const wall=obstacle(s,x,z,.12);
    // The lake relay and ice hollow occupy their landmark coordinates.
    // Reaching the landmark's own edge counts. Intervening walls do not.
    if(wall&&!(wall.r&&wall.x===goal.x&&wall.z===goal.z&&places.includes(goal)))return false;
  }
  return true;
}
export function obstacle(s,x,z,padding,ignoreSled,ramming,altitude){
  if(!inBounds(x,z))return true;
  for(const o of nearSolids(s,x,z,padding)){
    if(altitude>o.y+o.h||!solid(o)||ignoreSled&&o.sled===ignoreSled||ramming&&o.smash&&o.smash!=='ice')continue;
    if(o.w){
      if(Math.abs(x-o.x)<o.w+padding&&Math.abs(z-o.z)<o.d+padding)return o;
    }else if((x-o.x)**2+(z-o.z)**2<(o.r+padding)**2)return o;
  }
}

// Both navigation scales use the same A* and diagonal clearance checks.
// The companion and scent trail keep their own metre grid and limits.
export function routeGrid(width,height){
  const n=width*height;
  return {width,height,blocked:new Uint8Array(n),cost:new Float32Array(n),
    parent:new Int32Array(n),offsets:[1,-1,width,-width,width+1,width-1,-width+1,-width-1]};
}
const span=97,half=48,center=half*span+half;
const local=routeGrid(span,span),weights=new Float32Array(span*span),heap=[];
function push(id,value){
  let i=heap.length;
  while(i>0){
    const prev=(i-1)>>1;
    if(heap[prev].value<=value)break;
    heap[i]=heap[prev];i=prev;
  }
  heap[i]={id,value};
}
function pop(){
  const top=heap[0],last=heap.pop();
  if(heap.length){
    let i=0;
    while(2*i+1<heap.length){
      let j=2*i+1;
      if(j+1<heap.length&&heap[j+1].value<heap[j].value)j++;
      if(heap[j].value>=last.value)break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=last;
  }
  return top.id;
}
export function blockShapes(grid,solids,left,top,step,padding){
  const {width,height,blocked}=grid;
  for(const o of solids){
    if(!solid(o))continue;
    const x=(o.x-left)/step,z=(o.z-top)/step,w=((o.w??o.r)+padding)/step,d=((o.d??o.r)+padding)/step;
    if(x+w<0||x-w>=width||z+d<0||z-d>=height)continue;
    for(let j=Math.max(0,Math.ceil(z-d));j<=Math.min(height-1,z+d);j++)
      for(let i=Math.max(0,Math.ceil(x-w));i<=Math.min(width-1,x+w);i++)
        if(o.w||(i-x)**2+(j-z)**2<=w*w)blocked[j*width+i]=1;
  }
}

export function searchGrid(grid,start,X,Z,arrival,factor,{edge=Infinity,limit=Infinity,bias=1,accept}={}){
  const {width,height,blocked,parent,cost,offsets}=grid;
  cost.fill(Infinity);heap.length=0;
  const initial=Math.hypot(start%width-X,Math.floor(start/width)-Z);
  let best=start,remain=initial;
  cost[start]=0;push(start,remain);
  while(heap.length&&limit>0){
    const id=pop();
    if(blocked[id]===2)continue;
    blocked[id]=2;limit--;
    const x=id%width,z=Math.floor(id/width),d=Math.hypot(x-X,z-Z);
    if(d<remain){remain=d;best=id;}
    if(d<arrival&&(!accept||accept(x,z))){best=id;break;}
    if(x===0||x===width-1||z===0||z===height-1){
      if(d<=initial-edge)break;
      continue;
    }
    for(const k of offsets){
      const next=id+k;
      if(blocked[next])continue;
      const diagonal=Math.abs(k)===width-1||Math.abs(k)===width+1;
      if(diagonal){
        const row=k<0?-width:width;
        if(blocked[id+row]===1||blocked[next-row]===1)continue;
      }
      const u=next%width,v=Math.floor(next/width);
      // Visit cardinal neighbours first. A blocked shoreline or channel
      // also rules out a diagonal between them without sampling the
      // whole water surface on every update.
      const weight=factor(next,u,v);
      if(weight===Infinity){blocked[next]=1;continue;}
      const nextCost=cost[id]+(diagonal?Math.SQRT2:1)*weight;
      if(nextCost>=cost[next]-.0001)continue;
      cost[next]=nextCost;parent[next]=id;
      push(next,nextCost+bias*Math.hypot(u-X,v-Z));
    }
  }
  const ids=[];
  for(let i=best;i!==start;i=parent[i])ids.push(i);
  return ids.reverse();
}

export function route(s,from,goal,{padding=.95,avoid=null,arrival=.8,weight=null,accept=null}={}){
  const left=from.x-half,top=from.z-half;
  local.blocked.fill(0);
  blockShapes(local,s.solids,left,top,1,padding);
  weights.fill(0);
  const factor=(id,x,z)=>{
    if(weights[id])return weights[id];
    if(!inBounds(x+left,z+top)||avoid?.(x+left,z+top))return Infinity;
    return weights[id]=weight?weight(x+left,z+top):1;
  };
  const ids=searchGrid(local,center,goal.x-left,goal.z-top,arrival,factor,
    {edge:42,accept:accept&&((x,z)=>accept(left+x,top+z))});
  return ids.map(i=>({x:left+i%span,z:top+Math.floor(i/span)}));
}
export function scentTrail(s,goal){
  if(!goal)return [];
  const path=s.path;
  if(!path||path.goal!==goal||distance(s,path)>1.8||distance(goal,path.end)>2||path.until<s.time){
    // The far rail extends beyond the local search grid at Tomahawk.
    // Aim for the deck until the west bank is within the search window.
    const crossing=goal===northRoute.at(-1)&&s.x>tomahawkBridge.x+3&&distance(s,tomahawkBridge)<42;
    const points=route(s,s,crossing?tomahawkBridge:goal).slice(0,42);
    s.path={x:s.x,z:s.z,goal,end:{x:goal.x,z:goal.z},until:s.time+1.2,points};
  }
  return s.path.points;
}

// Check the line from an eye to a subject against the streamed terrain
// and solid silhouettes. An opening for a flying craft needs extra room.
export function clearSight(s,eye,p,d,padding=0){
  for(let i=.25;i<d-.32;i+=.27){
    const t=i/d,x=eye.x+(p.x-eye.x)*t,z=eye.z+(p.z-eye.z)*t,h=eye.y+(p.y-eye.y)*t;
    if(h<ground(x,z))return false;
    for(const o of nearSolids(s,x,z)){
      if(!solid(o)||h>o.y+o.h)continue;
      if(o.w?Math.abs(x-o.x)<o.w+padding&&Math.abs(z-o.z)<o.d+padding:
        (x-o.x)**2+(z-o.z)**2<(o.r+padding)**2)return false;
    }
  }
  return true;
}
