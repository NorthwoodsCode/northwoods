import {banks} from './metro-banks.js';
import {springBanks} from './east-land.js';

// Query the same rings from the atlas, the terrain mesh and the physics.
// A horizontal ray only needs its row. For distance, the shore shading
// and approach slopes saturate well within one 32 m cell.
const rows=new Map(),cells=new Map(),empty=[];
const cell=x=>Math.floor(x/32);
function add(map,key,edge){
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(edge);
}
for(const line of [...banks,...springBanks]){
  let x=line.at(-2),z=line.at(-1);
  for(let i=0;i<line.length;i+=2){
    const a=line[i],b=line[i+1],dx=a-x,dz=b-z;
    if(!dx&&!dz)continue;
    const edge={x,z,dx,dz,b,length2:dx*dx+dz*dz};
    const left=cell(Math.min(x,a)),right=cell(Math.max(x,a));
    const top=cell(Math.min(z,b)),bottom=cell(Math.max(z,b));
    for(let j=top;j<=bottom;j++)add(rows,j,edge);
    for(let j=top-1;j<=bottom+1;j++)
      for(let k=left-1;k<=right+1;k++)add(cells,j*256+k,edge);
    x=a;z=b;
  }
}
export function metroShore(x,z){
  if(z< -1000&&x>3100){
    if(z< -1300||x>3500)return 260;
  }else if(z< -140||z<285&&(x<60||x>240))return 260;
  const row=cell(z);
  let inside=false,sq=1024;
  for(const e of rows.get(row)??empty){
    if((z<e.z)!==(z<e.b)&&x<e.x+(z-e.z)*e.dx/e.dz)inside=!inside;
  }
  for(const e of cells.get(row*256+cell(x))??empty){
    const a=x-e.x,b=z-e.z;
    const t=Math.max(0,Math.min(1,(a*e.dx+b*e.dz)/e.length2));
    sq=Math.min(sq,(a-e.dx*t)**2+(b-e.dz*t)**2);
  }
  return (inside?-1:1)*Math.sqrt(sq);
}
export function waterName(x,z){
  if(x>850)return 'Eau Claire River';
  if(x>490||x>450&&z<880)return 'Eau Claire Flowage';
  return z>1550||z<250?'Wisconsin River':'Lake Wausau';
}
