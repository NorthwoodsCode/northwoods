import {boardwalk} from './east-land.js';

// Service islands and the public side of each trail sign stay clear of
// both the through lanes and the doors of the stores behind them.
export const stations=[
  [2210,1363,'Hatley'],[2475,365,'Birnamwood'],[2873,1506,'Wittenberg'],[3276,-1331,'Antigo']
].map(([x,z,name])=>({x,z,name}));
export const pumps=stations.flatMap(({x,z})=>[-1,1].map(k=>({x,z:z+3.8*k,w:.63,d:1.16,h:2.06})));
export const displays=[
  {x:2845,z:1658.6,w:2.4,d:.2,h:2.3,yaw:Math.PI,title:'Art Park',line:'WALLS OF WITTENBERG',
    text:'Art Park · Look for the murals along Webb Street and on the way back to Grand Avenue.'},
  {x:3186.3,z:-1031,w:.18,d:1.14,h:1.4,yaw:-Math.PI/2,title:'No. 440',line:'STEAM LOCOMOTIVE',
    text:'No. 440 · A steam locomotive and caboose behind the old Carnegie library on Superior Street.'},
  {x:3382.4,z:-1159,w:1.94,d:.18,h:2.17,yaw:0,title:'Springbrook Trail',line:'BOARDWALK   •   ANTIGO',
    text:'Springbrook Trail · Walk out over the marsh and follow the bend to the west bank.'}
];
export const planks=[];
for(let i=1;i<boardwalk.length;i++){
  // Start at the north curb of Second Avenue, leaving the intersection open.
  const [x,z]=i===1?[3386,-1158]:boardwalk[i-1];
  const u=boardwalk[i][0]-x,v=boardwalk[i][1]-z,length=Math.hypot(u,v);
  planks.push({x:x+u/2,z:z+v/2,dx:u/length,dz:v/length,length,yaw:Math.atan2(u,v)});
}
export const benches=[[2838,1667],[2849,1671],[3378,-1161]];
export const sculpture={x:2844,z:1669,r:1.22,h:3.91};
export const rails=[];
for(const {x,z,dx,dz,length} of planks){
  // Short colliders approximate the diagonal handrails around each bend.
  const n=Math.ceil(length/1.3);
  for(const k of [-1,1])for(let i=0;i<n;i++){
    const a=((i+.5)/n-.5)*length;
    rails.push({x:x+a*dx+k*dz*1.75,z:z+a*dz-k*dx*1.75,y:10.6,exhibit:true,
      w:.07+Math.abs(dx)*length/(2*n),d:.07+Math.abs(dz)*length/(2*n),h:1.12});
  }
}
export const exhibits=[
  ...pumps,...displays,...benches.map(([x,z])=>({x,z,w:1.27,d:.36,h:.85})),sculpture,
  {x:2843,z:1674,w:5.2,d:.28,h:3.1},
  {x:3188.5,z:-1026,w:1.33,d:9.45,h:3.99},
  {x:3203.3,z:-1026,w:.84,d:2.86,h:6.1}
];

// Everything here is optional. The towns have no start condition, mission
// clock, quest state or save slot of their own.
export function roadsideVisit(s){
  if(s.x<2100||s.sled||s.boss||s.lift||s.stage===2||s.events.run)return;
  const sign=displays.find(p=>Math.hypot(s.x-p.x,s.z-p.z)<3.6);
  if(sign)return {label:'Read sign',text:sign.text};
  const pump=pumps.find(p=>Math.hypot(s.x-p.x,s.z-p.z)<2.9);
  if(!pump)return;
  const ride=s.sleds.find(p=>p.damage&&!p.burning&&!p.sinking&&!p.hidden&&Math.hypot(p.x-pump.x,p.z-pump.z)<7);
  if(ride)return {label:'Repair vehicle',text:'Repaired '+ride.name+' · Free of charge',ride};
  return {label:'Check service',text:'Free repairs · Park a damaged vehicle beside the pumps.'};
}
