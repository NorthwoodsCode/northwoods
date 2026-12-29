import {quip} from './chatter.js';
import {lakeHuts} from './waystations.js';
import {shanties} from './lakeland.js';
import {musky} from './town-sites.js';
import {street,stopAt,closed} from './district.js';
import {earn} from './outfit.js';
import {advanceDarts,newLeg} from './darts.js';

function shack(hut,name,rival,scatter,town){
  return {hut,name,rival,scatter,town,x:hut.x+.59,z:hut.z+3.1};
}
export const dartShacks=[
  shack(lakeHuts[1],'Lake Wausau','Mara Pike',38),
  shack(shanties[1],'Eagle River','Cal Gray',29,'iceRun')
];
export const dartBars=[
  {stop:street.find(p=>p.store==='stories'),name:'The Old Fashioned',rival:'Lou',scatter:24},
  {stop:musky,name:'Rusty Musky',rival:'Jo Lam',scatter:31}
];
export function dartVenue(s){
  if(s.rec||s.darts||s.fishing||s.sled||s.room||s.boss||s.stage===2||s.lift||s.vertical||s.dash>s.time||s.shots.some(p=>!p.done))return;
  const shack=dartShacks.find(p=>Math.abs(s.x-(p.hut.x-.35))<1.55&&Math.abs(s.z-p.z)<.85);
  if(shack)return shack;
  const stop=stopAt(s);
  if(stop&&!closed(s,stop))return dartBars.find(p=>p.stop===stop);
}
export function beginDarts(s){
  const venue=dartVenue(s);
  if(!venue)return;
  s.vx=s.vz=s.pace=s.until=0;s.aim=false;
  s.darts=newLeg(venue);
}
export function playDarts(s,dt,random){
  const d=s.darts;
  if(!d||d.phase==='over')return;
  advanceDarts(d,dt,random);
  if(d.phase!=='over')return;
  const stats=s.dartStats;
  stats.games++;
  const left=d.scores[0];
  if(d.side)quip(s,'lostDarts',left<=40&&left%2===0?'nearMiss':left>=200?'rout':'lostDarts',left);
  else quip(s,'wonDarts');
  if(!d.side){
    stats.wins++;
    stats.best=Math.min(stats.best||d.count,d.count);
    d.reward=earn(s,8);
  }
}
