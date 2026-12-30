import {countyStops,prizes} from '../county-sites.js';
import {street,closed} from '../district.js';
import {musky,rink} from '../town-sites.js';
import {campCenter} from '../roads.js';
import {cornholeCourts} from '../waystations.js';
import {cabinets} from '../wittenberg.js';
import {earn} from '../outfit.js';

const pub=street.find(p=>p.store==='stories');
const arcade=['ski','stars'];
// The counter is also the arrival point. Keep these separate from story
// pins so a visit never marks a story, sighting or expedition complete.
function site(name,p,games,store='games',yaw=0){
  return {name,x:p.x,z:p.z,games,store,yaw,stop:p.store?p:null};
}
export const venues=[
  site('Rusty Musky',musky,['pool','cribbage','sheepshead','pinball'],'musky'),
  site('Antigo Lanes',{x:3229,z:-1099.7},['bowling','pinball',...arcade]),
  site('The Old Fashioned',pub,['cribbage','pinball'],'stories',-Math.PI/2),
  site('Hatley deer camp',{x:campCenter.x-5,z:campCenter.z-5},['cribbage','horseshoes']),
  site('Mill Creek Supper Club',{x:2792,z:1566},['sheepshead']),
  site('Mill Pond Tavern · Wittenberg',{x:2861,z:1616.5},['shuffle','cribbage','pinball']),
  site('Ho-Chunk Gaming · Arcade',{x:cabinets.x,z:cabinets.z+2},arcade),
  site('Pine Bend · Weston',{x:862.4,z:1259},['golf'],'games',Math.PI/2),
  ...cornholeCourts.map(p=>site(p.name,p,['cornhole'])),
  site('400 Block · Wausau',{x:rink.x+5,z:rink.z+2},['curling']),
  ...countyStops
];
export function venueAt(s){
  if(s.sled||s.boss||s.room||s.lift||s.vertical||s.stage===2||s.events.run)return;
  return venues.find(v=>Math.abs(s.x-v.x)<2.25&&Math.hypot(s.x-v.x,s.z-v.z)<2.25);
}
export function gameLock(s,v){
  if(s.sled)return 'Park and get out to play.';
  if(s.stage===2)return 'Bring the white wolf home first.';
  if(s.boss||s.events.run||s.room||s.lift||s.vertical||s.dash>s.time||s.shots.some(p=>!p.done)||
    s.rec||s.darts||s.fishing||s.casino)return 'Finish your current activity first.';
  return v?.stop?closed(s,v.stop):'';
}
export function beginGame(s,v,id){
  if(!venues.includes(v)||!v.games.includes(id)||gameLock(s,v)||venueAt(s)!==v)return false;
  s.vx=s.vz=s.pace=s.until=0;s.aim=false;
  s.rec={v,id};
  return true;
}
const gameIds=new Set(venues.flatMap(v=>v.games));
export function gameRecords(data){
  const records={};
  for(const id of gameIds){
    const entry=data?.[id];
    if(!entry)continue;
    const {games,wins,best}=entry;
    if([games,wins,best].every(n=>Number.isSafeInteger(n)&&n>=0)&&games>0&&wins<=games)
      records[id]={games,wins,best};
  }
  return records;
}
export function recordResult(s,result){
  if(!s.rec||s.rec.recorded||!result)return;
  const {id}=s.rec,{won,points}=result;
  const stats=s.gameStats[id]??={games:0,wins:0,best:points};
  stats.games++;stats.wins+=Number(won);
  stats.best=(id==='golf'?Math.min:Math.max)(points,stats.best);
  s.rec.recorded=true;
  if(!won)return '';
  const xp=earn(s,8),cash=prizes[id];
  if(!cash)return xp;
  s.works.cash+=cash;
  return ' · +$'+cash+xp;
}
