import {metroSample} from './metro.js';
import {metroStops} from './metro-plan.js';
// Explore's compressed road network. Knots give east, south and road grade
// in metres. The two Wausau exits join WIS 29 at its existing elevation.
const {min,max,floor,hypot}=Math;
const fork=[96,-420,5.7],works=[166,-573,10.78],lake=[223,-659,.28];
const depot=[183,-817,4.17],west=[185,-844,4.17],border=[259,-937,.32];
export const merrillFork={x:fork[0],z:fork[1]};
export const tomahawkBridge={x:54,z:-441,name:'Tomahawk bridge'};

function road(name,knots){
  const points=[];
  for(let i=0;i<knots.length-1;i++){
    const a=knots[i-1]??knots[i],b=knots[i],c=knots[i+1],d=knots[i+2]??c;
    const n=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/3);
    for(let j=0;j<n;j++){
      const t=j/n;
      const [x,z,y]=b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
      points.push({x,z,y:max(.12,y)});
    }
  }
  const [x,z,y]=knots.at(-1);
  points.push({x,z,y});
  return {name,points};
}
export const northRoads=[
  road('US 51',[[150,-364,3.8],[150,-374,5.9],[149.5,-395,13.53],[148,-404,13],
    [134,-410,10.5],[109,-413,7.2],fork,[98,-432,4.5],[105,-441,4],[109,-461,4.4],
    [126,-492,6.6],[148,-517,8.6],[162,-548,10.4],works,[167,-591,10.2],
    [184,-613,6.5],[208,-637,2.4],lake,[219,-680,.28],[198,-702,.28],
    [182,-727,.28],[182,-751,.28],[190,-778,1.7],[184,-803,4.17],depot,
    west,[195,-859,3.3],[215,-873,1],[241,-887,.32],[257,-910,.32],
    border,[276,-956,1.8],[299,-962,3.2]]),
  road('Fourth Street',[[202,-368,3.8],[202,-376,5],[202,-395,11.4]]),
  road('Minocqua Road',[fork,[94,-431,4.52],[89,-438,3.96],[80,-441,3.8],[54,-441,3.8],[28,-441,3.8],
    [15,-445,4.8],[9,-457,6.3],[9,-466,6.9]]),
  road('Iron Works Road',[works,[179,-573,10.78]]),
  road('Eagle River Road',[lake,[233,-664,.28],[236,-672,.28]]),
  road('Depot Road',[depot,[196,-817,4.17],[205,-820,4.17],[206,-825,4.17]]),
  road('Boulder Road',[west,[163,-845,3.7],[140,-852,3.8],[116,-867,4.59]]),
  road('Lakefront Road',[border,[249,-937,.32]])
];

// Index the shoulders as well as the asphalt. Terrain, steering grip and
// GPS sample the same centreline without scanning the whole county.
const cells=new Map(),cell=x=>floor(x/16);
for(const way of northRoads){
  for(let i=1;i<way.points.length;i++){
    const a=way.points[i-1],b=way.points[i],u=b.x-a.x,v=b.z-a.z;
    const part={way,a,u,v,rise:b.y-a.y,sq:u*u+v*v};
    for(let x=cell(min(a.x,b.x)-10);x<=cell(max(a.x,b.x)+10);x++)
      for(let z=cell(min(a.z,b.z)-10);z<=cell(max(a.z,b.z)+10);z++){
        const key=z*1024+x;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(part);
      }
  }
}
export function roadSample(x,z){
  if(z> -358||z< -973||x< -2||x>310)return metroSample(x,z);
  const parts=cells.get(cell(z)*1024+cell(x));
  if(!parts)return metroSample(x,z);
  let best=100,hit,t;
  for(const p of parts){
    const dx=x-p.a.x,dz=z-p.a.z;
    const k=max(0,min(1,(dx*p.u+dz*p.v)/p.sq));
    const sq=(dx-p.u*k)**2+(dz-p.v*k)**2;
    if(sq<best){best=sq;hit=p;t=k;}
  }
  if(!hit||best>12.96&&z< -395&&x>=195)return metroSample(x,z);
  const gap=Math.sqrt(best),{a,u,v}=hit;
  return {gap,side:(x-a.x)*v>(z-a.z)*u?-gap:gap,y:a.y+t*hit.rise,name:hit.way.name};
}
export function roadGrade(x,z,y,sample){
  if(!sample||sample.segment)return y;
  // Leave the river under the bridge. Its separate deck carries the tyres.
  if(Math.abs(z-tomahawkBridge.z)<10&&Math.abs(x-tomahawkBridge.x)<25)return y;
  const t=min(1,max(0,(sample.gap-3.6)/6.4));
  return sample.y+(y-sample.y)*t*t*(3-2*t);
}

// Pull-offs put drivers beside the destination, clear of expedition props.
export const roadTowns=[
  ['Wausau',150,-336],['Merrill',109,-413],['Tomahawk',84,-441],['Minocqua',9,-466],
  ['Rhinelander',179,-573],['Eagle River',236,-672],['Conover',206,-825],
  ['Boulder Junction',116,-867],['Land O’ Lakes',249,-937],['Watersmeet, MI',299,-962],
  ['Marathon City',-79,-285],['Hatley',453,-223]
].map(([name,x,z])=>({name,x,z,roadTown:true})).concat(metroStops.find(p=>p.name==='Weston'));
