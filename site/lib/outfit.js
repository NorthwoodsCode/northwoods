// Supply coordinates are fixed so a pin, a depleted patch and the two
// renderers all describe the same plant or salvage pile after a reload.
import {ground,distance,den,shoreDistance,inBounds} from './region.js';
import {trails} from './habitats.js';
import {clearStep} from './navigation.js';

export const materials=['Cedar','Berries','Copper'];
const stands=[
  [9,28,-10,29,-10,40],[-60,70,-45,55,-46,79],[63,40,58,50,44,52],
  [-36,-33,-40,-47,-55,-21],[55,-13,36,-9,39,2],[-112,-48,-111,-70,-122,-60],
  [178,-156,165,-166,181,-142],[-200,-298,-185,-313,-186,-289],
  [113,-333,142,-330,116,-319],[178,-368,174,-382,156,-378],
  [108,-416,122,-407,105,-427],[78,-443,93,-458,92,-434],[22,-461,37,-476,36,-452],
  [188,-557,169,-556,184,-571],[-147,-757,-151,-771,-152,-747],
  [220,-820,201,-819,215,-810],[167,-916,188,-930,179,-921],[284,-672,270,-650,278,-656],
  [-10,-596,5,-611,-13,-607],[-47,-790,-51,-804,-66,-778],[335,-348,309,-329,335,-331],
  [290,24,271,25,271,36],[-240,-14,-245,-4,-233,-4],[3,192,17,201,0,181],
  [-148,197,-148,208,-141,174],[309,250,290,251,305,236],[-214,-585,-233,-584,-218,-599],
  [-216,-907,-235,-906,-220,-921],[378,-783,361,-803,390,-783]
];
export const patches=stands.flatMap((row,i)=>materials.map((name,material)=>({
  x:row[2*material],z:row[2*material+1],name,material,patch:3*i+material
})));
// Append new patches so older saved pins and harvest timers retain their IDs.
for(const {x,z,forage} of trails)if(forage){
  const [material,dx,dz]=forage;
  patches.push({x:x+dx,z:z+dz,material,name:materials[material],patch:patches.length});
}
export const ranks=['Rookie','Forager','Ranger','Guide','Trail keeper'];
export const thresholds=[0,12,35,72,125];
export const rank=s=>thresholds.findLastIndex(n=>s.outfit.xp>=n);
export const blueprints=[
  {id:'mix',name:'Trail mix',cost:[0,2,0],unlock:0,tip:'Refill stamina and food',stack:true},
  {id:'heat',name:'Heat pack',cost:[1,0,1],unlock:0,tip:'Warmth and recovery for 90 s',stack:true},
  {id:'tent',name:'Lean-to',cost:[3,0,2],unlock:1,tip:'Pitch a reusable shelter'},
  {id:'cleats',name:'Ice cleats',cost:[1,0,3],unlock:2,tip:'Grip ice and slow cracking'},
  {id:'coil',name:'Cooling coil',cost:[2,0,4],unlock:3,tip:'Cool weapons 50% faster'},
  {id:'charm',name:'Pack charm',cost:[3,4,3],unlock:4,tip:'Halve dodge recovery time'}
];
export const costText=r=>r.cost.map((n,i)=>n?n+' '+materials[i].toLowerCase():'').filter(Boolean).join(' · ');
const count=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
const remaining=(n,max)=>Number.isFinite(n)&&n>0&&n<=max?n:0;
export function loadOutfit(s,v){
  const o=s.outfit={xp:count(v?.xp,99999),stock:materials.map((_,i)=>count(v?.stock?.[i],30)),
    made:count(v?.made,99999),heatLeft:remaining(v?.heatLeft,90),bruise:remaining(v?.bruise,75),
    ready:{},camp:null};
  for(const r of blueprints)o[r.id]=rank(s)>=r.unlock?count(v?.[r.id],r.stack?9:1):0;
  for(const p of patches){
    const wait=remaining(v?.ready?.[p.patch],180);
    if(wait)o.ready[p.patch]=wait;
  }
  const c=v?.camp;
  if(o.tent&&c&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&inBounds(c.x,c.z)&&shoreDistance(c.x,c.z)>1)
    o.camp={x:c.x,z:c.z,yaw:Number.isFinite(c.yaw)?c.yaw:0,camp:true,name:'Lean-to'};
  if(o.heatLeft||!s.pack.survival)o.bruise=0;
  if(v?.pin==='camp'&&o.camp)s.waypoint=o.camp;
  if(Number.isInteger(v?.pin)&&patches[v.pin]&&!o.ready[v.pin])s.waypoint=patches[v.pin];
}
export function saveOutfit(s){
  const o=s.outfit,ready={};
  for(const [id,t] of Object.entries(o.ready))if(t>s.time)ready[id]=t-s.time;
  return {...o,stock:[...o.stock],ready,camp:o.camp&&{...o.camp},
    pin:s.waypoint?.camp?'camp':s.waypoint?.patch};
}
export const available=(s,p)=>!(s.outfit.ready[p.patch]>s.time);
export function closest(s,material,reach=Infinity){
  let best=null,d=reach*reach;
  for(const p of patches){
    if(material!=null&&material!==p.material)continue;
    const r=(p.x-s.x)**2+(p.z-s.z)**2;
    if(r<d&&available(s,p)){d=r;best=p;}
  }
  return best;
}
export function earn(s,n){
  const level=rank(s);
  s.outfit.xp=Math.min(99999,s.outfit.xp+n);
  return rank(s)>level?' · '+ranks[rank(s)]+' unlocked':' · +'+n+' XP';
}
export function collect(s,p){
  if(!p||s.room||s.lift||!available(s,p)||distance(s,p)>2.8)return '';
  const o=s.outfit,i=p.material,n=Math.min(rank(s)>=2?3:2,30-o.stock[i]);
  if(s.waypoint===p)s.waypoint=s.path=null;
  if(!n)return p.name+' full · Craft to make room';
  o.stock[i]+=n;o.ready[p.patch]=s.time+180;
  return '+'+n+' '+p.name+earn(s,3);
}
export function canMake(s,r){
  const o=s.outfit;
  return blueprints.includes(r)&&rank(s)>=r.unlock&&o[r.id]<(r.stack?9:1)&&
    r.cost.every((n,i)=>o.stock[i]>=n);
}
export function make(s,r){
  if(!canMake(s,r))return '';
  const o=s.outfit;
  r.cost.forEach((n,i)=>o.stock[i]-=n);
  o[r.id]++;o.made=Math.min(99999,o.made+1);
  return r.name+' crafted'+earn(s,4);
}
export function consume(s,id){
  const o=s.outfit;
  if(id==='mix'&&o.mix){
    if(s.stamina>=1&&(!s.pack.survival||s.pack.food>=1))return false;
    s.stamina=1;s.tired=false;s.pack.food=Math.min(1,s.pack.food+.65);
  }else if(id==='heat'&&o.heat&&!o.heatLeft){
    o.heatLeft=90;s.pack.warmth=1;o.bruise=0;
  }else return false;
  o[id]--;return true;
}
export const atCamp=s=>!!s.outfit?.camp&&distance(s,s.outfit.camp)<4;
function levelGround(s,x,z,yaw){
  const c=Math.cos(yaw),d=Math.sin(yaw),h=ground(x,z);
  for(const [a,b] of [[-1,1],[1,1],[-1,-1],[1,-1],[1.25,1.8]]){
    const u=x+c*a+d*b,v=z-d*a+c*b;
    if(!clearStep(s,u,v,.68)||shoreDistance(u,v)<.3||Math.abs(ground(u,v)-h)>.4)return false;
  }
  return true;
}
export function pitch(s){
  if(!s.outfit.tent||s.room||s.boss||s.lift||s.vertical||s.stage===2)return false;
  for(const turn of [0,.8,-.8,1.6,-1.6,Math.PI]){
    const x=s.x+3.25*Math.sin(s.yaw+turn),z=s.z-3.25*Math.cos(s.yaw+turn);
    if(!clearStep(s,x,z,2.15)||shoreDistance(x,z)<2.1||distance({x,z},den)<6||
       s.outfit.camp&&distance({x,z},s.outfit.camp)<2||!levelGround(s,x,z,-s.yaw-turn)||
       patches.some(p=>distance({x,z},p)<3)||s.events.run?.points.some(p=>distance({x,z},p)<3))continue;
    if(s.waypoint?.camp)s.waypoint=s.path=null;
    s.outfit.camp={x,z,yaw:-s.yaw-turn,camp:true,name:'Lean-to'};return true;
  }
  return false;
}
export function recover(s){
  s.outfit.bruise=0;s.stamina=1;s.tired=false;s.pack.warmth=1;
}
