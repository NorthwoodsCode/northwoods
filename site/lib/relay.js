// The two field repairs can be done in either order. Their locks are
// separate from the original eight targets so existing saves stay valid.
import {city,lake,mountain,tower,distance,ground,places} from './region.js';

export const secondPlate={x:city.x+4,z:city.z};
export function fixtures(){
  const locks=[
    {...lake,kind:'ice',r:1.55,h:3.1,weapon:2},
    {x:city.x+2,z:city.z-4,kind:'fuse',r:.9,h:2.4,weapon:1}
  ];
  return locks.map(o=>({...o,y:ground(o.x,o.z),broken:false}));
}
export const online=s=>s.stage===3&&s.targets[1].broken;
export const onPlate=(p,plate)=>distance(p,plate)<1.65&&p.lift===0;
export const paired=s=>onPlate(s,city)&&onPlate(s.companion,secondPlate);
export const atSummit=s=>distance(s,mountain)<7&&distance(s.companion,mountain)<12;
export const assist=s=>online(s)&&s.locks[1].broken&&!s.relay.city&&distance(s,city)<9;

export function restoredCount(s){
  return Number(s.targets[1].broken)+Number(s.relay.lake)+Number(s.relay.city)+Number(s.relay.lit);
}
export function nextRepair(s){
  if(!online(s))return tower;
  const {city:town,lake:ice,lit}=s.relay;
  if(!ice&&!town)return distance(s,lake)<=distance(s,city)?lake:city;
  return !ice?lake:!town?city:lit?null:mountain;
}
export function repairTarget(s){
  const site=nextRepair(s);
  return site===city&&!s.locks[1].broken?s.locks[1]:site;
}
export function instructions(s){
  const site=nextRepair(s);
  if(site===tower)return distance(s,tower)>36?'Pack reunited · Find the station':'Power the station with a laser';
  if(site===lake){
    if(s.locks[0].broken)return 'Recover the lake core';
    return distance(s,lake)>36?'Find the frozen lake core':'Melt the core’s ice with a fireball';
  }
  if(site===city){
    if(!s.locks[1].broken)return distance(s,city)>36?'Reach downtown Wausau':'Break the jam with tracers';
    return !onPlate(s,city)?'Stand on the amber plate':paired(s)?'Restart the generator':'Wait for the white wolf';
  }
  if(site===mountain)return distance(s,mountain)>7?'Climb Rib Mountain':
    atSummit(s)?'Howl to relight the beacon':s.pack.command==='Stay'?
      'Recall the wolf · Field → Pack → Follow':'Wait for the white wolf';
  return s.found.size===places.length?'Wausau lit · All places discovered':'Wausau lit · Explore the map';
}
export function repairPrompt(s){
  if(!online(s))return s.locks.some(p=>distance(s,p)<6)?'Inspect relay':'';
  if(!s.relay.lake&&s.locks[0].broken&&distance(s,lake)<4.5)return 'Recover core';
  if(assist(s)&&paired(s))return 'Start generator';
  return '';
}
export function repair(s){
  if(!repairPrompt(s))return '';
  if(s.stage<3)return 'Reunite the pack to unlock repairs';
  if(!online(s))return 'Power the signal station with a laser first';
  if(distance(s,lake)<4.5){
    s.relay.lake=true;
    return 'Core recovered · Lake ice stabilized';
  }
  s.relay.city=true;
  return 'Generator running · Downtown restored';
}
export function lightBeacon(s){
  if(!online(s)||!s.relay.lake||!s.relay.city||s.relay.lit||!atSummit(s))return false;
  s.relay.lit=true;s.stamina=1;s.tired=false;s.companion.howl=s.time;
  return true;
}
export function restoreRepairs(s,data){
  if(!online(s)||!data)return;
  s.locks[0].broken=data.thawed===true;
  s.locks[1].broken=data.unjammed===true;
  s.relay.lake=s.locks[0].broken&&data.lake===true;
  s.relay.city=s.locks[1].broken&&data.city===true;
  s.relay.lit=s.relay.lake&&s.relay.city&&data.lit===true;
}
