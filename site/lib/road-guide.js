import {distance} from './region.js';
import {northRoads,roadSample} from './north-roads.js';
import {edges,metroSample} from './metro.js';
import {flyoverAt} from './metro-crossings.js';

// Coordinates are on the shoulder. Yaw faces approaching traffic.
const south=Math.PI;
export const boards=[
  [155,-365,0,'Merrill','Land O’ Lakes'],
  [207,-374,0,'Merrill','Land O’ Lakes','←'],
  [169,-400,south/2,'Merrill','Land O’ Lakes','→'],
  [130,-390,-south/2,'Merrill','Land O’ Lakes','←'],
  [126,-406,1.38,'Eagle River','← Minocqua'],
  [101,-423,.7,'Land O’ Lakes','← Minocqua'],
  [80,-446,-south/2,'Merrill','Wausau'],
  [101,-455,south,'Merrill','Wausau'],
  [170,-557,.09,'Eagle River','Rhinelander →'],
  [222,-645,-.65,'Conover','Eagle River →'],
  [177,-727,south,'Rhinelander','Wausau'],
  [190,-807,0,'Land O’ Lakes','Conover →'],
  [190,-837,0,'Land O’ Lakes','← Boulder Jct'],
  [174,-850,-south/2,'Conover','Wausau','→'],
  [264,-922,.05,'Watersmeet','← Land O’ Lakes'],
  [245,-899,south-.53,'Conover','Wausau'],
  [460,832,south,'Schofield','Weston ↖','↑','BUS 51'],
  [1242,1419,south,'Wausau →','Green Bay ←','↗','29'],
  [1266,1562,0,'Green Bay →','Wausau ←','↗','29'],
  [1070,1509,-1.55,'Weston · Exit 173','Camp Phillips Rd','↗','X'],
  [1424,1467,1.62,'Weston · Exit 173','Camp Phillips Rd','↗','X'],
  [1637,1224,-1.9,'Municipal St','Mountain-Bay Trail','←','TRAIL'],
  [1991,1494,-1.57,'Hatley · Exit 185','County Y','↗','Y'],
  [2396,1466,1.57,'Hatley · Exit 185','County Y','↗','Y'],
  [2660,1434,-1.57,'Antigo · Exit 195','Wittenberg','↗','45'],
  [3036,1415,1.95,'Antigo · Exit 195','Wittenberg','↗','45'],
  [2852,1341,south,'Wausau →','Green Bay ←','↑','29'],
  [2868,1477,0,'Antigo','← Wausau','↑','45'],
  [2868,1244,0,'Ho-Chunk Gaming','Casino & hotel','→','45'],
  [2852,1053,south,'Ho-Chunk Gaming','Wittenberg ↑','←','45'],
  [2468,493,0,'Birnamwood','Antigo ↑','←','45'],
  [2468,-191,0,'Aniwa','Antigo ↑','←','45'],
  [2589,-594,2.02,'Wausau →','Wittenberg ↖','↗','52'],
  [2537,-565,-1.29,'Antigo','Wittenberg →','↖','45'],
  [357,-434,-1.57,'Antigo','via US 45','↑','52'],
  [3213,-894,0,'Antigo','Superior St','↑','45'],
  [3219,-1016,0,'Downtown','Fifth Avenue','↑','45'],
  [3206,-1198,south,'Wausau','Wittenberg','↑','45'],
  [3279,-1491,-.12,'Merrill ←','Mountain →','↑','64']
].map(([x,z,yaw,first,second,arrow='↑',route='51'])=>({x,z,yaw,first,second,arrow,route,h:3.8,board:true}));

export const reflectors=[];
for(const {points} of northRoads){
  for(let i=4;i<points.length-1;i+=5){
    const p=points[i],a=points[i-1],b=points[i+1];
    if(Math.abs(p.z+395)<7||Math.abs(p.z+441)<3&&p.x<81)continue;
    for(const k of [-1,1]){
      const width=k*4.22/distance(a,b);
      const x=p.x+(a.z-b.z)*width,z=p.z+(b.x-a.x)*width;
      if(roadSample(x,z)?.gap<4||boards.some(o=>distance(o,{x,z})<5))continue;
      reflectors.push({x,z,h:1.15,reflector:true});
    }
  }
}

// Delineators pick up the headlights on the unlit county stretches.
for(const {name,a,b,u,v,width,length,divided} of edges){
  if(length<45||!['WIS 29','US 45','WIS 52','WIS 64','County Y'].includes(name)||Math.max(a.x,b.x)<500)continue;
  for(let i=19;i<length-15;i+=29)for(const k of divided?[1]:[-1,1]){
    const side=k*(width+1.26);
    const x=a.x+(u*i-v*side)/length,z=a.z+(v*i+u*side)/length;
    if(flyoverAt(x,z,6)||metroSample(x,z)?.gap<4||boards.some(o=>distance(o,{x,z})<6))continue;
    reflectors.push({x,z,h:1.15,reflector:true});
  }
}

const panels=new Map();
export function signPanel(o){
  if(panels.has(o))return panels.get(o);
  const panel=document.createElement('canvas');
  panel.width=640;panel.height=236;
  const c=panel.getContext('2d'),green=c.createLinearGradient(0,0,0,236);
  green.addColorStop(0,'#127756');green.addColorStop(1,'#034938');
  c.fillStyle=green;c.fillRect(0,0,640,236);
  c.strokeStyle=c.fillStyle='#f1fff7';c.lineWidth=7;
  c.beginPath();c.roundRect(9,9,622,218,17);c.stroke();
  c.beginPath();c.roundRect(30,35,101,80,20);c.fill();
  c.textAlign='center';c.fillStyle='#102b36';c.font='bold 65px sans-serif';c.fillText(o.route,80,98,92);
  c.fillStyle='#f1fff7';c.font='bold 94px sans-serif';c.fillText(o.arrow,81,200);
  c.textAlign='left';c.font='bold 68px sans-serif';c.fillText(o.first,154,101,453);
  c.font='bold 61px sans-serif';c.fillText(o.second,154,185,450);
  panels.set(o,panel);
  return panel;
}

// Keep each chevron anchored to a point on the collision-checked leg.
// The two quads bend independently with the grade in both renderers.
export function routeMarks(s,paint){
  const path=s.gps;
  if(!path||!s.waypoint&&!s.book.track||!s.sled&&!s.waypoint?.roadTown||
    path.vehicle!==s.sled||path.mode.boat||path.air||['train','ufo'].includes(path.mode.type))return;
  const line=path.points;
  for(let i=0;i<Math.min(line.length,33);i++){
    if((i+(path.phase??0)+(path.index??0))%5!==0)continue;
    const p=line[i];
    if(distance(s,p)<(s.sled?3.1:1.8))continue;
    const a=line[i-3]??path.origin,b=line[i+3]??line.at(-1);
    const len=distance(a,b);
    if(len<.01)continue;
    const f=(b.x-a.x)/len,g=(b.z-a.z)/len;
    function point(u,v){return {x:p.x+u*f-v*g,z:p.z+u*g+v*f};}
    for(const k of [-1,1])paint([point(1.1,0),point(-.02,k*1.14),point(-.91,k*1.14),point(.21,0)]);
  }
}
