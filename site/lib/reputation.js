import {clamp} from './mechanics.js';

// A three-day forecast repeats. Count separate days spent talking to a
// particular neighbor, without letting repeated button presses buy trust.
export function loadReputation(s,data){
  const bond={};
  for(const p of s.people){
    const entry=data?.bond?.[p.name];
    if([1,2,3].includes(entry?.visits))
      bond[p.name]={visits:entry.visits,today:entry.today===true};
  }
  const score=Number.isInteger(data?.score)?clamp(data.score,-6,12):0;
  s.reputation={score,bond,lastPenalty:-10,day:Math.floor(s.minutes/1440)};
}
export function refreshVisits(s){
  const r=s.reputation,day=Math.floor(s.minutes/1440);
  if(!r||r.day===day)return;
  r.day=day;
  for(const [name,entry] of Object.entries(r.bond)){
    if(entry.today)r.bond[name]={visits:entry.visits,today:false};
  }
}
export function saveReputation(s){
  const {score,bond}=s.reputation;
  return {score,bond:{...bond}};
}
export function standing(s){
  const score=s.reputation?.score??0;
  return score>=8?'Local legend':score>=4?'Good neighbor':score<0?'On thin ice':'New face';
}
export function partsPrice(s,price){
  const score=s.reputation.score;
  return Math.round(price*(score>=8?.8:score>=4?.9:1));
}
export function reputationChange(s,delta){
  const r=s.reputation;
  if(!r)return '';
  // A pile-up, a broken fence and a pedestrian can all be one incident.
  if(delta<0){
    if(s.time-r.lastPenalty<4)return '';
    r.lastPenalty=s.time;
  }
  const start=r.score;
  r.score=clamp(start+delta,-6,12);
  if(start===r.score)return '';
  const label=standing(s)+' · Trust '+(delta>0?'+':'')+(r.score-start);
  r.notice=label;r.until=s.time+5;
  return label;
}
export function befriend(s,p){
  const r=s.reputation;
  const old=r.bond[p.name];
  if(old?.today||old?.visits===3||!s.people.includes(p))return;
  const visits=1+(old?.visits??0);
  r.bond[p.name]={visits,today:true};
  if(visits===3){
    reputationChange(s,1);
    return 'Friend · '+p.name;
  }
}
