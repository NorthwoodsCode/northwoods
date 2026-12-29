import {holdem,video} from './casino-poker.js';
import {tabs,craps} from './casino-games.js';

// The hotel faces west. Walk straight in from the drop-off loop. The
// ground floor shares world coordinates, collision and saves with Explore.
export const lobby={x:2954,z:1152,w:36,d:18};
export const hallFootprint={x:lobby.x+18,z:lobby.z,w:18,d:18};
export const hotel={x:2971,z:1119,w:13,d:15,h:18};
export const insideHall=p=>p.x>=lobby.x&&p.x<=lobby.x+lobby.w&&Math.abs(p.z-lobby.z)<lobby.d&&!p.sled?.flight;
export const nearPortico=p=>p.x>2936&&p.x<2954&&Math.abs(p.z-lobby.z)<9;
export const machines=[];
for(const a of [10,17])for(const side of [-1,1])
  machines.push({x:lobby.x+a,z:lobby.z+side*5.7,w:1,d:2.72,h:2.25,game:a===10?'Slots':video});
export const cabinets={x:2978,z:1135.4,w:1.48,d:.65,h:2.45};
export const dispenser={x:2986,z:1159,w:.77,d:1.11,h:2.5,game:tabs};
export const tables=[
  {x:2979,z:1145,w:1,d:2.4,h:1,game:'Blackjack'},
  {x:2979,z:1152,w:1,d:2.4,h:1,game:'Roulette'},
  {x:2979,z:1159,w:1,d:2.4,h:1,game:craps},
  {x:2986,z:1145,w:1,d:2.4,h:1,game:holdem}
];
export const counters=[
  {x:2959,z:1142,w:2.9,d:.6,h:1.18,label:'Ask the host'},
  {x:2967,z:1138,w:5,d:.65,h:1.18,label:'Stop at the bar'},
  {x:2962,z:1166,w:5,d:.65,h:1.18,label:'Get a meal'}
];
export const seats=[2972,2978,2984].map(x=>({x,z:1166,w:1.35,d:1,h:1}));
export const entrancePillars=[-1,1].map(k=>({x:2939,z:1152+k*6.5,r:.54,h:5.2}));
export const parking=[];
for(let i=0;i<3;i++)for(let j=-9;j<=9;j++){
  if((i*9+j*7)%5===0||Math.abs(j)<2||i===2&&Math.abs(j)<4)continue;
  parking.push({x:[2873,2892,2913][i],z:1152+j*3.05,w:2.24,d:.96,h:1.48,paint:Math.abs(i*3+j*7)%7});
}
export const hallSolids=[
  hotel,{x:2990,z:1152,w:.24,d:18,h:6.4},
  ...[-1,1].flatMap(k=>[
    {x:2972,z:1152+18*k,w:18,d:.24,h:6.4},
    {x:2954,z:1152+10*k,w:.24,d:8,h:6.4},
    {x:2952,z:1152+1.32*k,r:.18,h:1.08}
  ]),
  ...entrancePillars,...machines,...tables,cabinets,dispenser,...parking,...counters,...seats
];
export function floorGame(s){
  if(!insideHall(s))return;
  for(const p of machines)if(Math.abs(s.x-p.x)<3.1&&Math.abs(s.z-p.z)<p.d+1.55)return p.game;
  for(const p of tables)if(Math.abs(s.x-p.x)<3.4&&Math.abs(s.z-p.z)<p.d+1)return p.game;
  if(Math.abs(s.x-dispenser.x)<2.9&&Math.abs(s.z-dispenser.z)<2.5)return tabs;
}
export function resortAction(s){
  if(s.sled||s.boss||s.lift||s.stage===2||s.events.run)return;
  if(s.x>2949&&s.x<2954&&Math.abs(s.z-1152)<1.1)return 'Enter lobby';
  if(!insideHall(s))return;
  for(const p of counters)if(Math.abs(s.x-p.x)<p.w+1.25&&Math.abs(s.z-p.z)<p.d+2.1)return p.label;
}
export function hallHint(s){
  if(nearPortico(s))return s.sled?'Park and walk under the canopy':'Follow the carpet through the glass doors';
  if(!insideHall(s))return '';
  if(s.x>2980)return 'Follow the gold aisle west to leave';
  if(s.x<2962)return 'Hotel desk on the left · Gaming floor ahead';
  return 'Approach a machine or table · Exit to the west';
}
