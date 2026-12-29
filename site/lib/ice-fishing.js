import {quip} from './chatter.js';
import {earn} from './outfit.js';

// A hole, its map pin and its fast-travel destination share one identity.
export const fishingSpots=[
  {x:-32,z:-94,h:1.55,lake:'Lake Wausau',name:'Lake Wausau fishing hole',shallow:['perch','bluegill'],deep:['walleye','pike']},
  {x:262,z:-677,h:1.55,lake:'Eagle River',name:'Eagle River fishing hole',shallow:['perch','crappie'],deep:['walleye','musky'],town:'iceRun'}
];
export const fishSpecies={
  perch:{name:'Yellow perch',min:6,max:14},
  bluegill:{name:'Bluegill',min:5,max:11},
  crappie:{name:'Black crappie',min:7,max:16},
  walleye:{name:'Walleye',min:14,max:30},
  pike:{name:'Northern pike',min:20,max:42},
  musky:{name:'Musky',min:28,max:50}
};

export function catchLog(data){
  const log={};
  for(const [id,{min,max}] of Object.entries(fishSpecies)){
    const entry=data?.[id];
    if(Number.isSafeInteger(entry?.count)&&entry.count>0&&Number.isInteger(entry.best)&&entry.best>=min&&entry.best<=max)
      log[id]={count:entry.count,best:entry.best};
  }
  return log;
}
export function fishingSpotAt(s){
  const spot=fishingSpots.find(p=>Math.hypot(p.x-s.x,p.z-s.z)<=3.4);
  if(!spot||s.rec||s.darts||s.fishing||s.sled||s.room||s.boss||s.stage===2)return;
  if(s.lift||s.vertical||s.dash>s.time||s.shots.some(p=>!p.done))return;
  return spot;
}
const ready=(spot,deep=false)=>({spot,deep,phase:'ready',time:0,age:0});
export function beginFishing(s){
  const spot=fishingSpotAt(s);
  if(!spot)return;
  if(s.waypoint===spot)s.waypoint=s.path=null;
  s.vx=s.vz=s.pace=s.until=0;
  s.aim=false;
  s.fishing=ready(spot);
}
function phase(f,name){
  f.phase=name;f.age=0;
}
export function fishAction(s,secondary=false,random=Math.random){
  const f=s.fishing;
  if(!f||f.paused)return;
  if(f.phase==='landed'||f.phase==='lost'){
    if(secondary){
      if(f.phase!=='landed'||s.pack.rations>=9)return;
      s.pack.rations++;
    }
    s.fishing=ready(f.spot,f.deep);
    if(f.phase==='landed')s.fishing.message=secondary?'Fish kept · +1 ration':'Fish released';
  }else if(f.phase==='ready'){
    if(secondary){f.deep=!f.deep;f.message='';return;}
    const pool=f.deep?f.spot.deep:f.spot.shallow;
    f.id=pool[Math.floor(random()*pool.length)];
    const {min,max}=fishSpecies[f.id];
    f.inches=min+Math.floor(random()*(max-min+1));
    f.wait=3.6+random()*3.2;
    f.jig=-1;
    f.depth=f.deep?14:6;
    f.line=f.depth;
    phase(f,'wait');
  }else if(!secondary&&f.phase==='wait'&&f.age-f.jig>.65){
    f.jig=f.age;
    f.wait-=Math.min(.72,Math.max(0,f.wait-.55));
  }else if(!secondary&&f.phase==='bite'){
    f.tension=.36;
    phase(f,'fight');
  }
}
function land(s,f){
  phase(f,'landed');
  quip(s,'fish',f.inches<10?'littleFish':f.inches>=30?'bigFish':'fish',f.inches);
  const previous=s.catches[f.id];
  f.record=!previous||f.inches>previous.best;
  s.catches[f.id]={count:(previous?.count??0)+1,best:f.record?f.inches:previous.best};
  f.reward=earn(s,(f.deep?5:3)+(f.record?2:0));
}
function lose(s,f,reason,deck){
  quip(s,'lostFish',deck);
  phase(f,'lost');f.reason=reason;
}
export function advanceFishing(s,dt,reeling){
  const f=s.fishing;
  if(!f||f.paused)return;
  // Substep tension so a slower frame rate can't skip a snapped line.
  while(dt>0){
    const h=Math.min(dt,1/60);
    dt-=h;f.time+=h;f.age+=h;
    if(f.phase==='wait'){
      f.wait-=h;
      if(f.wait<=0)phase(f,'bite');
    }else if(f.phase==='bite'){
      if(f.age>2.2)lose(s,f,'Missed the bite','missedBite');
    }else if(f.phase==='fight'){
      const pull=(1+Math.sin(3.3*f.age+f.inches))*.5;
      f.tension+=h*((reeling ? .29 : -.36)+pull*(f.deep ? .29 : .18));
      if(f.tension>=1)lose(s,f,'Line snapped','snapped');
      else if(f.tension<=0)lose(s,f,'Hook slipped','lostFish');
      else{
        const rate=reeling?(f.deep?-3.6:-2.25):.16*pull;
        f.line=Math.min(f.depth,f.line+h*rate);
        if(f.line<=0){f.line=0;land(s,f);}
      }
    }
  }
}
