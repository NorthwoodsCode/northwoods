import {sledTrail,outpost} from './frontier.js';
// The northern half kilometre shares the valley coordinate system.
// Station yards, ice and paths are also sampled by the atlas and collision.
export const northEdge=-1000;
export const rhinelander={id:'hodag',name:'Rhinelander',x:179,z:-574};
export const eagle={id:'iceRun',name:'Eagle River',x:236,z:-675};
export const boulder={id:'tracker',name:'Boulder Junction',x:116,z:-868};
export const conover={id:'rail',name:'Conover',x:206,z:-829};
export const border={id:'lights',name:'Land O’ Lakes',x:250,z:-938};
// Michigan is a free-visit destination, separate from the five expeditions.
export const watersmeet={name:'Watersmeet, MI',x:299,z:-964};
export const casinoHall={x:watersmeet.x,z:watersmeet.z-17,w:12,d:7,h:8.5,casino:true};
export const towns=[rhinelander,eagle,boulder,conover,border];
export const townFor=id=>towns.find(p=>p.id===id);
export const clues=[{x:166,z:-552},{x:192,z:-566},rhinelander];
export const gates=[{x:236,z:-675},{x:251,z:-706},{x:218,z:-734},{x:236,z:-762}];
export const shanty=(x,z,paint)=>({x,z,w:2,d:1.7,h:3.3,fixture:'shanty',paint});
export const shanties=[shanty(263,-682,0xaa4224),shanty(195,-728,0x206359),shanty(251,-754,0x365c78)];
export const cracks=[{x:226,z:-699},{x:249,z:-738}];
const offset=(p,dx,dz)=>({x:p.x+dx,z:p.z+dz});
export const pawTrail=[offset(boulder,12,15),offset(boulder,-10,-3),offset(boulder,-26,-21)];
export const forestBear={...offset(boulder,-38,-34),species:'Bear',reserve:true};
export const lookout={...offset(boulder,5,-6),w:4,d:2.6,h:4.6,fixture:'hide'};
export const beacon={...offset(border,0,-7),w:3.2,d:3,h:12,fixture:'beacon'};
export const levers=[-1,0,1].map(i=>({x:conover.x+7*i,z:conover.z}));
export const pumps=[offset(border,-38,17),offset(border,38,-10)];
const point=p=>[p.x,p.z];
export const tracks=[
  sledTrail,
  [point(border),[271,-943],[288,-942],[watersmeet.x,-950],point(watersmeet)],
  [[83,-445],[136,-504],[166,-552],[179,-574],[210,-612],[236,-675]],
  [[9,-468],[-34,-558],[-74,-635],[-60,-764],[39,-805],point(boulder)],
  [point(conover),point(pawTrail[0]),point(boulder),point(pawTrail[1]),point(pawTrail[2]),point(forestBear)],
  [[236,-762],[206,-797],point(conover),[224,-873],point(border)],
  [point(pumps[0]),point(border),point(pumps[1]),[outpost.x,outpost.z+5]],
  [[-74,-635],[-16,-613],[75,-584],[179,-574]]
];
const segments=tracks.flatMap(path=>path.slice(1).map(([x,z],i)=>{
  const [a,b]=path[i],u=x-a,v=z-b;
  return {a,b,u,v,sq:u*u+v*v,low:Math.min(z,b)-8,high:Math.max(z,b)+8};
}));
export function trailDistance(x,z){
  if(z> -437||z<watersmeet.z-8)return Infinity;
  let best=Infinity;
  for(const {a,b,u,v,sq,low,high} of segments){
    if(z<low||z>high)continue;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/sq));
    best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2);
  }
  return Math.sqrt(best);
}

const {abs,hypot,sin,cos,min,max}=Math;
export function lakeEdge(x,z){
  if(z> -500)return Infinity;
  const shore=sin(.13*x+.071*z)*2+cos(.087*z-x*.03)*2.5;
  const bays=min(hypot(x-242,(z+689)*.92)-40,hypot((x-217)*.86,z+733)-43,
    hypot(x-241,(z+756)*1.12)-28,hypot(x+239,(z+746)*.72)-41);
  // Both watersheds affect the snow grade between their shorelines.
  const cut=abs(x-(178+sin(z*.045)*28))-7+max(0,z+874);
  return min(bays,hypot((x-113)*.8,z+956)-43,hypot(x-236,(z+920)*.85)-48,
    abs(z+934+sin(x*.072)*8)-8+max(0,111-x,x-236),cut)+shore;
}
export const yards=[
  {x:watersmeet.x,z:watersmeet.z-9,w:16,d:16,grade:3.2},
  {...rhinelander,w:16,d:20},{...boulder,w:10,d:10},{...conover,w:24,d:14}
];
export const northernWildlife=[forestBear,{species:'Owl',...offset(boulder,19,-17)},{species:'Hare',...offset(boulder,-13,20)},
  {species:'Fox',x:165,z:-547},{species:'Owl',x:210,z:-814},{species:'Hare',x:142,z:-888}];
const clearings=[...clues,...pawTrail,...pumps,border,...gates,forestBear];
export function keepOpen(x,z,r){
  if(z> -437)return false;
  return trailDistance(x,z)<3.1+r||yards.some(p=>abs(x-p.x)<p.w+3+r&&abs(z-p.z)<p.d+5+r)||
    clearings.some(p=>abs(x-p.x)<6+r&&abs(z-p.z)<8+r);
}
// Half extents, excluding all arch openings, travel arrivals and switches.
export const northernProps=[
  ...shanties,
  {x:179,z:-581,w:5.8,d:2.7,h:6,fixture:'foundry'},
  lookout,
  {x:206,z:-840,w:7,d:2.1,h:5.5,fixture:'depot'},
  {x:206,z:-834.4,w:14.65,d:1.84,h:1.54,fixture:'platform'},
  {x:179,z:-577.4,w:2.67,d:.82,h:2.66,fixture:'hodag'},
  beacon,
  ...levers.map((p,i)=>({...p,r:.62,h:3.1,fixture:'lever',i})),
  ...gates.flatMap((p,i)=>[-4,4].map(dx=>({...p,x:p.x+dx,r:.27,h:4.5,fixture:'gate',i})))
];
