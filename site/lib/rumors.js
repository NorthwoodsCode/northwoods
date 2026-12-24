import {laboratory,cellar} from './junction.js';
import {distance} from './region.js';
import {enterCasino} from './casino.js';

// Three current leads. Finishing one turns up another without moving the
// other two or resetting a half-finished encounter.
export const rumors=[
  ['saucer','Cattle class',300,216,'Investigate the lights','A beam grabs Bessie. The farmer asks you to howl. “She thinks it’s the milking bell.”','Howl for Bessie','They sent her back. She ate the upholstery.'],
  ['hodag','Black tie optional',181,-574,'Check the guest list','A Hodag in a tuxedo holds out his paw. “The gentleman at the door needs a tie.”','Straighten his tie','“I meant you.” He slips a bow tie over your collar.'],
  ['shack','Where’d I park?',-36,-95,'Wake the angler','“Half a case of beer and I lost the whole shack.” His line is pulling pretty hard.','Reel in the shack','His shanty slides back. Somebody inside yells “Quit moving the house!”'],
  ['lab','Federal ice reserve',laboratory.x,laboratory.z,'Read the clearance tag','A steel hatch marked TOP SECRET. The keypad has one button.','Open the hatch','You found the Department of Frozen Water. Their only classified document is a recipe for ice.'],
  ['foot','Camera shy',191,185,'Track Bigfoot','Bigfoot wants a headshot. Back up, aim Photo mode at him and save a picture.','Frame Bigfoot','Bigfoot asks you to tag him. He’s been trying to get verified for eleven years.'],
  ['house','Below the bar',cellar.x,cellar.z,'Listen at the hatch','“Password?” A voice downstairs whispers, “It’s password.”','Say “password”','Door unlocked · A private table under the tavern.'],
  ['cheese','The holy wheel',-180,-461,'Join the circle','“Do you accept the wheel into your heart?” Somebody passes a box of crackers.','Take communion','You’re excommunicated for double dipping.'],
  ['refund','Lifetime warranty',228,216,'Check the receipt','“I bought this snowblower in ’87. It quit on me.” The receipt is for a toaster.','Pull the starter','Two slices of rye shoot out. Warranty claim denied.'],
  ['zero','The impossible spin',324,-953,'Check on Megan','“Timber, I lost on green zero.” The casino goes silent. A dealer starts filming.','Check her ticket','“That was my coat check number.” Green zero pays again. The dealer deletes the video.']
].map(([id,name,x,z,ask,setup,act,end])=>({rumor:id,name,x,z,ask,setup,act,end}));
export function loadRumors(s,data,random=Math.random){
  const valid=new Set(rumors.map(o=>o.rumor));
  const list=arr=>Array.isArray(arr)?[...new Set(arr.slice(0,valid.size).filter(id=>valid.has(id)))]:[];
  const order=list(data?.order);
  if(order.length!==rumors.length){
    order.length=0;order.push(...valid);
    for(let i=order.length-1;i>1;i--){
      const j=1+Math.floor(random()*i);
      [order[i],order[j]]=[order[j],order[i]];
    }
  }
  s.rumors={order,done:new Set(list(data?.done)),started:new Set(),ending:new Map(),wait:0};
  const active=leads(s);
  for(const o of active)if(list(data?.started).includes(o.rumor))s.rumors.started.add(o.rumor);
  if(!s.book.track&&!s.waypoint)s.waypoint=active.find(p=>p.rumor===data?.pin)??null;
}
export function leads(s){
  return s.rumors.order.filter(id=>!s.rumors.done.has(id)).slice(0,3).map(id=>rumors.find(p=>p.rumor===id));
}
export function saveRumors(s){
  const {order,started,done}=s.rumors;
  return {order,done:[...done],started:[...started],pin:s.waypoint?.rumor};
}
export function nearbyRumor(s){
  if(s.room||s.sled||s.boss||s.lift||s.vertical||s.stage===2)return;
  return leads(s).find(p=>distance(s,p)<3.4);
}
export const rumorPrompt=(s,o)=>s.rumors.started.has(o.rumor)?o.act:o.ask;
function finish(s,o){
  const r=s.rumors;
  r.done.add(o.rumor);r.started.delete(o.rumor);r.ending.set(o.rumor,s.time);
  if(s.waypoint===o)s.waypoint=s.gps=s.path=null;
  s.works.cash+=25;
  return o.end+' · +$25';
}
export function investigate(s,o){
  const r=s.rumors;
  if(!r.started.has(o.rumor)){
    r.started.add(o.rumor);r.wait=s.time+.8;return o.setup;
  }
  if(s.time<r.wait)return;
  if(o.rumor==='foot')return 'Back up 4–24 m · Open Photo mode · Frame Bigfoot and save PNG';
  if(o.rumor==='saucer')s.howl=s.time;
  if(o.rumor==='house'&&(s.events.run||s.shots.some(p=>!p.done)))return 'Finish the event or wait for the shot to land first.';
  const result=finish(s,o);
  if(o.rumor==='house')enterCasino(s);
  return result;
}
export function photoRumor(s,capture=false){
  if(!s.rumors.started.has('foot')||s.room||s.sled)return;
  const p=rumors.find(o=>o.rumor==='foot'),d=distance(p,s);
  const a=Math.atan2(p.x-s.x,s.z-p.z)-s.yaw;
  if(d<4||d>24||Math.cos(a)<.987||Math.abs(s.pitch)>.36)return;
  return capture?finish(s,p):'Bigfoot · Save PNG to log';
}
