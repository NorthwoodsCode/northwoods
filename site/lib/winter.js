// Two valley minutes per second. The light and snow fronts share a
// three-day cycle, independent of frame time, time zones and the network.
import {outingSky} from './outings.js';
import {musky,stranded} from './town-sites.js';
import {den,distance} from './region.js';
import {refreshJobs} from './snow-jobs.js';
import {refreshVisits} from './reputation.js';
import {clamp} from './mechanics.js';

export const firstLight=330,cycle=3*1440;
const front=570,period=540;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const mod=(v,n)=>(v%n+n)%n;
export function clockText(minutes){
  const n=Math.floor(minutes%1440),pad=t=>String(t).padStart(2,'0');
  return pad(Math.floor(n/60))+':'+pad(n%60);
}
export function conditions(minutes,out={}){
  const h=minutes%1440/60;
  // A low winter arc, rising over the eastern bank and setting west.
  const arc=Math.PI*(h-7.5)/9;
  const elevation=Math.sin(arc)*.44;
  const day=smooth(6.3,8.4,h)*(1-smooth(15.6,17.7,h));
  const gold=4*day*(1-day);
  const gap=Math.abs(mod(minutes-front+period/2,period)-period/2);
  const snow=1-smooth(20,152,gap),storm=smooth(.44,.95,snow);
  const aurora=(1-day)*(1-snow)*(.5+.5*Math.cos((h-23)*Math.PI/12));
  out.day=day;out.gold=gold;out.snow=snow;out.storm=storm;out.aurora=aurora;
  out.sunX=Math.cos(arc)*.83;out.sunY=elevation;out.sunZ=.58+.35*Math.sin(arc);
  out.wind=Math.round(6+snow*11+storm*24);
  out.label=storm>.35?'Squall':snow>.13?'Snow':aurora>.78?'Aurora':'Clear';
  return out;
}

// Forecast buttons describe the next actual occurrence, including tomorrow.
export function forecast(minutes){
  const next=(start,interval)=>start+interval*(1+Math.floor((minutes-start)/interval));
  const times=[['Dawn',450],['Noon',720],['Dusk',990],['Night',1320]]
    .map(([name,m])=>({name,at:next(m,1440)}));
  const clear=conditions(minutes).snow>.13;
  const peak=next(front+(clear?152:0),period);
  if(!times.some(t=>Math.abs(t.at-peak)<15))times.push({name:clear?'Clearing':'Snow front',at:peak});
  return times.sort((a,b)=>a.at-b.at).map(t=>({...t,label:conditions(t.at).label}));
}

// Westerly gusts are strongest on open ice. Sample windbreaks upwind
// at walking intervals rather than scanning trees in every physics step.
export function inShelter(s){
  if(distance(s,den)<10)return true;
  for(const o of s.solids){
    if(!o.w&&!o.tree)continue;
    const dx=s.x-o.x-(o.w??0),dz=Math.abs(s.z-o.z);
    if(dx>0&&dx<Math.min(16,o.h*1.8)&&dz<(o.d??o.h*.19)+.8)return true;
  }
  return false;
}
function localSky(s){
  const sky=conditions(s.minutes,s.sky);
  if(s.events?.afterglow>0){
    sky.aurora=Math.max(sky.aurora,Math.min(1,s.events.afterglow/10));
    if(sky.aurora>.78&&sky.storm<=.35)sky.label='Aurora';
  }
  // The outage front stays over the lakeside road and follows the side
  // trip, so switching back to a relay or patrol restores the local forecast.
  if(s.book?.track==='lastCall'&&s.lastCall?.step>0&&s.lastCall.step<7){
    const storm=1-smooth(18,42,Math.hypot(Math.max(musky.x-s.x,0,s.x-stranded.x),s.z-musky.z));
    if(storm>0){
      sky.storm=Math.max(sky.storm,storm);sky.snow=Math.max(sky.snow,storm);
      sky.wind=Math.max(sky.wind,Math.round(41*storm));
      if(storm>.5){sky.label='Blizzard';sky.aurora=0;}
    }
  }
  outingSky(s,sky);
  return sky;
}
function setMinutes(s,minutes){
  s.minutes=minutes%cycle;
  refreshJobs(s);
  refreshVisits(s);
}
export function winterTime(s,minutes){
  setMinutes(s,minutes);
  localSky(s);
  s.sky.sheltered=inShelter(s);
  s.sky.check=s.time+.2;
}
export function advanceWinter(s,dt){
  setMinutes(s,s.minutes+dt*2);
  const sky=localSky(s);
  if(s.time>=sky.check){
    sky.sheltered=inShelter(s);sky.check=s.time+.2;
  }
  const wind=sky.sheltered?.28:1;
  s.drift+=dt*wind*(.6+sky.snow+sky.storm*(4.2+1.2*Math.sin(s.time*1.63)));
}
export const canWait=s=>!s.lift&&!s.vertical&&!s.shots.some(p=>!p.done);
export function waitUntil(s,at){
  if(!canWait(s)||!Number.isFinite(at)||at<=s.minutes||at>s.minutes+1440)return false;
  // Do not fast-forward projectiles, mission timers or the trailing wolf.
  winterTime(s,at);
  s.ghosts=null;
  s.vx=s.vz=s.pace=s.skid=s.stress=s.impact=0;
  s.message=clockText(at)+' · '+s.sky.label;
  s.until=s.time+2.5;
  return true;
}
