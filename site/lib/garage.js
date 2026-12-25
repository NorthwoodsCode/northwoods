import {distance} from './region.js';
import {partsPrice} from './reputation.js';
import {vehicles,floats} from './fleet.js';

export const finishes=[
  ['Factory',0],['Cherry',0xd62943],['Glacier',0x26ebda],['Marigold',0xffba28],['Iris',0x9962fd],['Pine',0x189957]
];
export const parts=[
  ['studs','Ice studs',30,'Grip and accelerate better on lake ice'],
  ['tune','Engine tune',50,'25% more acceleration under power'],
  ['shocks','Long-travel shocks',40,'Soften rough ground and hard landings'],
  ['lights','LED light bar',20,'Light a longer, wider path in the dark'],
  ['rack','Cargo rack',20,'Carry up to 12 extra crafting materials'],
  ['winch','Recovery winch',40,'Pull another vehicle while stopped']
];
export const registerable=p=>!!p&&!p.source&&!floats(p)&&!vehicles[p.type].air&&!['cycle','train'].includes(p.type);
// Metres above the ground and behind the centre of each vehicle.
export const mounts={hummer:[1.03,1.92],sled:[.95,1.25],pickup:[1.02,1.5],plow:[1.02,1.5],utv:[1.04,1.29],atv:[1.03,.79],suv:[2.19,.53]};
export const fitsPart=(p,id)=>id==='rack'?!!mounts[p.type]:id!=='winch'||!['plow','cruiser','tow','motorbike'].includes(p.type);
export const paintCode=p=>finishes[p.kit?.finish??0][1];
export const paintCSS=p=>paintCode(p)?'#'+paintCode(p).toString(16).padStart(6,'0'):'';
export function titlePrice(s){
  return s.sleds.some(p=>p.kit)?50:0;
}
// Titles are keyed separately from parking. An unmounted or recovered
// vehicle can still have a title, and an NPC's loaner never inherits one.
export function saveGarage(s){
  return s.sleds.filter(p=>p.kit).map(p=>({home:p.home,...p.kit,cargo:p.kit.cargo?.slice()}));
}
export function loadGarage(s,records){
  if(!Array.isArray(records))return;
  for(const p of s.sleds){
    if(!registerable(p))continue;
    const data=records.find(entry=>entry?.home===p.home);
    if(!data)continue;
    const finish=Number.isInteger(data.finish)&&finishes[data.finish]?data.finish:0;
    p.kit={finish,manual:data.manual===true};
    for(const [id] of parts)if(fitsPart(p,id)&&data[id]===true)p.kit[id]=true;
    if(p.kit.rack){
      const a=data.cargo;
      p.kit.cargo=Array.isArray(a)&&a.length===3&&a.every(n=>Number.isInteger(n)&&n>=0)&&loadSize(a)<=12?a.slice():[0,0,0];
    }
  }
}
export const loadSize=a=>a[0]+a[1]+a[2];
export const canService=p=>p.pace<=1&&!p.flight&&!p.burning&&!p.wrecked&&!p.sinking;
export function transferCargo(s,p,i,load){
  if(!p.kit?.rack||!canService(p)||s.room||distance(s,p)>6||![0,1,2].includes(i))return false;
  const {cargo}=p.kit,{stock}=s.outfit;
  if(load?stock[i]<=0||loadSize(cargo)>=12:!cargo[i]||stock[i]>=30)return false;
  cargo[i]+=load?1:-1;
  stock[i]+=load?-1:1;
  return true;
}
export function serviceVehicle(s,p,id,value){
  if(!registerable(p)||!s.sleds.includes(p)||!canService(p))return false;
  if(id==='title'){
    if(p.kit)return false;
    const price=titlePrice(s);
    if(s.works.cash<price)return false;
    s.works.cash-=price;p.kit={finish:0,manual:false};
  }else if(!p.kit)return false;
  else if(id==='finish'){
    if(!Number.isInteger(value)||!finishes[value])return false;
    p.kit.finish=value;
  }else if(id==='manual'){
    p.kit.manual=!p.kit.manual;p.gear=1;
  }else{
    const part=parts.find(row=>row[0]===id);
    if(!part||p.kit[id]||!fitsPart(p,id))return false;
    const price=partsPrice(s,part[2]);
    if(s.works.cash<price)return false;
    s.works.cash-=price;p.kit[id]=true;
    if(id==='rack')p.kit.cargo=[0,0,0];
  }
  return true;
}

// Rigid parts use the same local coordinates as the hood, so accessories
// follow suspension, jumps and banking without floating off the vehicle.
export function accessories(p,part){
  const spec=vehicles[p.type];
  if(p.kit.lights){
    const top=spec.height+(p.type==='sled'?.33:0),front=p.type==='viper'?-.36:spec.cab?.23:spec.base*.76;
    part('lights',0,top,front,.81,.16,.17,0x162435);
    for(let i=-2;i<=2;i++)part('lights',i*.145,top,front+.09,.122,.094,.05,0xdaffff,true);
  }
  if(p.kit.rack){
    const [base,back]=mounts[p.type];
    part('rack',0,base,-back,.99,.091,.58,0x162435);
    for(const k of [-1,1])part('rack',k*.46,base+.11,-back,.052,.18,.56,0x6f8690);
    if(loadSize(p.kit.cargo)){
      part('load',0,base+.18,-back,.86,.25,.48,0x167452);
      for(const k of [-1,1])part('load',k*.24,base+.18,-back,.054,.268,.5,0xffb22b);
    }
  }
}
