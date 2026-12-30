import {homes,market} from './county-sites.js';
import {canService,registerable} from './garage.js';
import {vehicles} from './fleet.js';
import {distance} from './region.js';
import {clearStep} from './navigation.js';
import {recover} from './outfit.js';

// Per-cabin inventory. 1 = stored, 2 = placed in its fitted spot.
export const furniture=[
  ['bed','Quilted bed',25,'Rest on the left to recover'],
  ['sofa','Pine sofa',20,'Forest green cushions'],
  ['shelf','Bookcase',15,'Oak and brass'],
  ['lamp','Reading lamp',10,'Amber shade'],
  ['fern','Potted fern',8,'Terra-cotta planter'],
  ['ribbons','Ribbon rack',12,'Displays county event wins']
];
export function properties(data){
  const owned={};
  for(const {deed} of homes){
    const record=data?.[deed];
    if(record?.owned!==true)continue;
    const cabin=owned[deed]={owned:true};
    for(const [key] of furniture)if([1,2].includes(record[key]))cabin[key]=record[key];
  }
  return owned;
}
export function buyHome(s,p){
  if(!homes.includes(p)||s.properties[p.deed]||s.works.cash<p.price)return false;
  s.works.cash-=p.price;s.properties[p.deed]={owned:true};
  return true;
}
export function furnish(s,p,key){
  const item=furniture.find(row=>row[0]===key),home=s.properties[p.deed];
  if(!item||!homes.includes(p)||!home)return false;
  if(!home[key]){
    if(s.works.cash<item[2])return false;
    s.works.cash-=item[2];
  }
  home[key]=home[key]===2?1:2;
  return true;
}
export function garageAt(s){
  if(s.room||s.sled||s.boss||s.stage===2||s.lift||s.vertical)return;
  return homes.find(({bay})=>Math.abs(s.x-bay.x-2.86)<1.35&&Math.abs(s.z-bay.z-4.64)<1.35);
}
export const atHome=(s,p)=>s.room?s.room.door===p:distance(s,p)<1.95||garageAt(s)===p;
export const inBay=(p,v)=>Math.abs(v.x-p.bay.x)<2.7&&Math.abs(v.z-p.bay.z)<4;
export function deliveryIssue(s,p,v){
  if(!homes.includes(p)||!s.properties[p.deed]||!atHome(s,p)||s.sled||s.boss||s.stage===2)return 'Visit your cabin on foot';
  if(!s.sleds.includes(v)||!v.kit||!registerable(v))return 'Register in Fleet → Garage';
  if(!canService(v)||v.shove)return 'Repair or stop the vehicle first';
  if(inBay(p,v))return 'In garage';
  const {x,z}=p.bay,{offsets,radius}=vehicles[v.type];
  if(s.outfit.camp&&distance(s.outfit.camp,p.bay)<4.5)return 'Move your tent first';
  if(offsets.some(d=>!clearStep(s,x,z+d,radius+.14,v)||
    s.stage===3&&distance(s.companion,{x,z:z+d})<radius+.63))return 'Clear the bay first';
  return '';
}
// Delivery moves the registered machine itself. Its title, cargo, wear and
// paint remain with the original vehicle and it can be driven straight out.
export function deliver(s,p,v,stream){
  if(deliveryIssue(s,p,v))return false;
  Object.assign(v,p.bay,{heading:Math.PI,overpass:false,ridden:true,speed:0,pace:0,turn:0,slip:0});
  s.cx=s.gps=s.path=null;stream(s);
  return true;
}

export const special=s=>Math.floor(s.minutes/1440)%3;
export const produce=['Cedar','Berries','Copper'];
export function offers(s){
  return [
    ...produce.map((name,i)=>({name:'Sell '+name.toLowerCase(),stock:i,price:i===special(s)?12:6})),
    {name:'Berry preserves',price:-8,stock:'mix',tip:'1 trail mix'},
    {name:'Maple pancakes',price:-5,stock:'meal',tip:'Full food, warmth and stamina'},
    {name:'Cheese curds',price:-7,stock:'rations',tip:'1 ration'}
  ];
}
export function availableOffer(s,o){
  if(o.price>0)return s.outfit.stock[o.stock]>0;
  if(s.works.cash< -o.price)return false;
  if(o.stock==='meal')return s.pack.food<1||s.stamina<1||s.pack.warmth<1||s.outfit.bruise>0;
  return (o.stock==='mix'?s.outfit.mix:s.pack.rations)<9;
}
export function tradeMarket(s,index){
  const item=offers(s)[index];
  if(!Number.isInteger(index)||!item||s.sled||s.room||s.stage===2||s.boss||distance(s,market)>=2.25||!availableOffer(s,item))return false;
  if(item.price>0)s.outfit.stock[item.stock]--;
  else if(item.stock==='meal'){recover(s);s.pack.food=1;}
  else if(item.stock==='mix')s.outfit.mix++;
  else s.pack.rations++;
  s.works.cash+=item.price;
  return true;
}
