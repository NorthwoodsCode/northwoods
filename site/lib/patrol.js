import {laboratory,shops,businessPrompt,businessUse} from './junction.js';
import {byFire} from './town-sites.js';
import {earn,atCamp,recover} from './outfit.js';
import {bossAttack,hunt,cover} from './combat.js';
import {worksites,loadPressure,powered,turnValve,dialAt} from './steam.js';
import {clamp,weapons} from './mechanics.js';
import {den,distance,ground,inBounds} from './region.js';
import {nextRepair} from './relay.js';
import {clearStep,route} from './navigation.js';
import {homes} from './county-sites.js';
import {cabins} from './waystations.js';
import {lineStops,finale,gristDoor,freight,outpost} from './frontier.js';
import {tripGoal,tripHint,finished} from './expeditions.js';

export const commands=['Follow','Stay','Scout','Track','Assist'];
export const gear=[
  ['Harness','Sprint farther'],['Capacitor','Double patrol damage'],
  ['Lining','Halve cold loss'],['Field lens','Reveal nearby finds at twice the range']
];
const labels={
  hare:'Thaw the snare · Fireball',cache:'Recover lost cargo',stag:'Observe the white stag',
  sentry:'Disable the sentry · Laser',lynx:'Repel the brass lynx · Tracers',
  elk:'Cleanse the elk · Fireball',shelter:'Reach shelter before whiteout',hunt:'Stalk the snowshoe hare'
};
const yardGuard={x:freight.x,z:freight.z+5};
const enemies={sentry:0,lynx:1,elk:2};
const bounded=(n,limit,otherwise=0)=>Number.isInteger(n)&&n>=0&&n<=limit?n:otherwise;
const fraction=n=>Number.isFinite(n)?clamp(n,0,1):1;
export function supplies(data={}){
  const v=data??{};
  return {pressure:loadPressure(v.pressure),command:commands.includes(v.command)?v.command:'Follow',survival:v.survival===true,
    warden:v.warden===true,guardian:v.guardian===true,
    food:fraction(v.food),warmth:fraction(v.warmth),rations:bounded(v.rations,9,2),
    gears:bounded(v.gears,999),kit:bounded(v.kit,15),runs:bounded(v.runs,99999),chapter:bounded(v.chapter,finale+1),
    previous:Object.hasOwn(labels,v.previous)?v.previous:null};
}
export const equipped=(s,i)=>!!(s.pack.kit&(1<<i));
export function upgrade(s,i){
  if(!gear[i]||equipped(s,i)||s.pack.gears<2)return false;
  s.pack.gears-=2;s.pack.kit|=1<<i;return true;
}
export function eat(s){
  if(!s.pack.survival||!s.pack.rations||s.pack.food>=1)return false;
  s.pack.rations--;s.pack.food=Math.min(1,s.pack.food+.58);return true;
}
export function command(s,name){
  if(s.stage!==3||!commands.includes(name))return false;
  s.pack.command=name;s.companion.detour=null;
  return true;
}
export const activeLine=s=>s.book.track==='line';
export const onDuty=s=>s.book.track==='patrol';
export const hunting=s=>s.mission?.type==='hunt';
export function advanceLine(s){
  let n=s.pack.chapter;
  while(typeof lineStops[n]?.[0]==='string'&&finished(s,lineStops[n][0]))n++;
  s.pack.chapter=n;
  if(n>finale&&activeLine(s))s.book.track=null;
}
export function lineGoal(s){
  const p=lineStops[s.pack.chapter]?.[0];
  return typeof p==='string'?tripGoal(s,p):p;
}
export function lineHint(s){
  const step=lineStops[s.pack.chapter];
  if(!step)return 'The North Line restored';
  if(s.boss?.type==='warden')return 'Rail warden · '+weapons[s.boss.weapon].name+' · '+s.boss.hp+' left';
  if(s.boss)return s.boss.hp?'Hodag · '+weapons[s.boss.weapon].name+' · '+s.boss.hp+' seals':'Howl to calm the Hodag';
  return typeof step[0]==='string'?tripHint(s,step[0]):step[1];
}
function reward(s,n){
  s.pack.gears=Math.min(999,s.pack.gears+n);
  s.stamina=1;s.tired=false;
}
export function checkpoint(s){
  if(s.pack.chapter>finale)return '';
  const end=s.pack.chapter++===finale;
  if(end){
    s.celebrate=!s.pack.guardian;
    s.pack.guardian=true;
  }
  earn(s,end?20:6);reward(s,end?3:1);advanceLine(s);s.path=null;
  return end?'North Line restored · Guardian badge earned':'+1 gear · '+lineHint(s);
}
export function fieldGoal(s){
  if(activeLine(s))return s.boss??lineGoal(s);
  if(onDuty(s))return s.mission;
}
export function patrolHint(s){
  const m=s.mission;
  if(!m)return '';
  return labels[m.type]+(m.enemy?' · '+m.hp+' left':m.type==='shelter'?' · '+Math.ceil(m.left)+'s':'');
}
export function saveField(s){
  const m=s.mission;
  return {...s.pack,pressure:{...s.pack.pressure},
    room:s.room&&{door:s.room.door.name,x:s.room.x,z:s.room.z,heading:s.room.heading},
    boss:activeLine(s)&&s.boss?{type:s.boss.type,hp:s.boss.hp,
      broken:s.boss.stacks.reduce((mask,p,i)=>mask|(Number(p.broken)<<i),0)}:null,
    track:activeLine(s)||onDuty(s)?s.book.track:null,
    mission:m&&{type:m.type,x:m.x,z:m.z,hp:m.hp,left:m.left}};
}
function create(type,p){
  const enemy=Object.hasOwn(enemies,type);
  return {type,x:p.x,z:p.z,y:ground(p.x,p.z),enemy,hp:enemy?3:1,heading:0,
    weapon:enemy?enemies[type]:type==='hare'?2:null,hit:0,cool:2,left:type==='shelter'?52:200,
    r:type==='hare'?.86:1.1,h:type==='hare'?1.3:2.2};
}
export function loadField(s,data){
  s.pack=supplies(data);
  const m=data?.mission;
  if(m&&typeof m.type==='string'&&Object.hasOwn(labels,m.type)&&Number.isFinite(m.x)&&Number.isFinite(m.z)&&
    inBounds(m.x,m.z)&&distance(s,m)<160&&Number.isFinite(m.left)&&m.left>0){
    s.mission=create(m.type,m);
    s.mission.left=Math.min(m.left,s.mission.left);
    if(s.mission.enemy&&[1,2,3].includes(m.hp))s.mission.hp=m.hp;
  }
  if(data?.track==='line'||data?.track==='patrol'&&s.mission)s.book.track=data.track;
  advanceLine(s);
  const room=data?.room,door=roomDoors.find(p=>p.name===room?.door);
  if(door&&s.stage!==2&&distance(s,door)<1.95&&[room.x,room.z,room.heading].every(Number.isFinite)){
    enterRoom(s,door);
    const a=s.room;
    a.z=clamp(room.z,a.mill?-11.6:-2,2.6);
    a.x=clamp(room.x,a.z< -2?-1.1:-3,a.z< -2?1.1:3);
    a.heading=room.heading;
  }else if(data?.boss&&activeLine(s)){
    guardian(s,0,true);
    const b=s.boss,n=data.boss.hp;
    if(b&&data.boss.type===b.type&&Number.isInteger(n)&&n>=Number(b.type==='warden')&&n<=b.hp){
      cover(b,bounded(data.boss.broken,3));
      b.hp=n;b.weapon=n===3?2:n===2?1:0;
    }
  }
}
export function selectField(s,id){
  if(id==='line'&&s.pack.chapter>finale||id==='patrol'&&!s.mission)return;
  s.book.track=id;s.waypoint=s.path=null;
  if(id!=='line')s.boss=null;
}
function nearestRoof(s){
  return [den,gristDoor,{x:outpost.x,z:outpost.z+5},...cabins.map(p=>({x:p.x,z:p.z+5}))].sort((a,b)=>distance(s,a)-distance(s,b))[0];
}
// Pick an unoccupied spot with a real path. The candidate scan runs once
// on discovery. The local route planner is shared with Vision.
function nearby(s,roll){
  for(let i=0;i<24;i++){
    const a=s.yaw+Math.sin(i*2.4+roll)*(.42+i*.1),r=14+(7*i)%16;
    const p={x:s.x+r*Math.sin(a),z:s.z-r*Math.cos(a)};
    if(!clearStep(s,p.x,p.z,1.6))continue;
    const end=route(s,s,p).at(-1);
    if(end&&distance(end,p)<1.6)return p;
  }
}
export function startPatrol(s,type,track=true,random=Math.random){
  if(s.room||s.boss||s.stage===2||s.events.run)return false;
  const roof=nearestRoof(s),d=distance(s,roof);
  if(s.mission)return false;
  if(!type){
    const pool=['cache','hare','sentry','lynx','elk'];
    if(random()<.25)pool.push('stag');
    if(s.sky.storm>.35&&d>14&&d<145&&s.pack.previous!=='shelter')type='shelter';
    else{
      const available=pool.filter(key=>key!==s.pack.previous);
      type=available[Math.floor(random()*available.length)];
    }
  }
  if(!Object.hasOwn(labels,type)||type==='hunt'&&!s.pack.survival)return false;
  const p=type==='shelter'?roof:nearby(s,random());
  if(!p)return false;
  s.events.signal=null;s.mission=create(type,p);
  s.pack.previous=type;s.patrolDistance=0;
  if(track)selectField(s,'patrol');
  return true;
}
export function dismiss(s){
  s.mission=null;s.path=null;s.patrolDistance=0;
  if(onDuty(s))s.book.track=null;
}
function finish(s){
  const type=s.mission.type;
  const n=type==='stag'||s.mission.enemy?2:1;
  if(type==='hunt')s.pack.rations=Math.min(9,s.pack.rations+2);
  s.pack.runs=Math.min(99999,s.pack.runs+1);
  reward(s,n);dismiss(s);
  return ({hare:'Hare rescued',stag:'White stag recorded',hunt:'Two rations gathered',
    shelter:'Safe from the storm',cache:'Cargo recovered',elk:'Elk freed'}[type]??'Threat cleared')+' · +'+n+' gear'+(n>1?'s':'')+earn(s,6);
}
export function threat(s){
  if(s.boss?.hp)return s.boss;
  const m=s.mission;
  if(m?.weapon!=null&&!s.boss)return m;
}
export function damage(s,t,weapon,helper=false){
  if(t!==threat(s))return '';
  if(weapon!==t.weapon)return 'Switch to '+weapons[t.weapon].name;
  if(t===s.boss&&(helper||t.hit>s.time))return '';
  if(!helper&&t.exposed>s.time){
    t.exposed=0;s.heat=0;s.stamina=Math.min(1,s.stamina+.24);
  }
  s.burst={time:s.time,x:t.x,z:t.z,metal:true};
  if(t===s.boss){
    t.hit=s.time+.8;
    t.cool=Math.min(t.cool,.36);t.round=0;
    if(t.type==='warden'){
      if(--t.hp===0){
        s.boss=null;s.pack.warden=true;reward(s,2);
        return 'Track clear · Send the freight train';
      }
      t.weapon=0;
    }else{
      t.hp--;if(!t.hp){t.attack=null;t.wave=0;}t.weapon=[0,0,1,2][t.hp];
    }
    return lineHint(s);
  }
  t.hp-=equipped(s,1)&&!helper?2:1;t.hit=s.time+.45;
  return t.hp<=0?finish(s):patrolHint(s);
}
export function calm(s){
  if(!s.boss||s.boss.hp||distance(s,s.boss)>12)return '';
  s.boss=null;return checkpoint(s);
}
function guardian(s,dt,resuming=false){
  const rail=s.pack.chapter===9&&!s.pack.warden;
  const p=rail?yardGuard:lineStops[finale][0];
  if(s.stage===2||!activeLine(s)||(!rail&&s.pack.chapter!==finale)||distance(s,p)>38){s.boss=null;return '';}
  if(!s.boss&&(resuming||distance(s,p)<16)){
    if(rail){
      s.boss={...p,type:'warden',r:1.4,h:4.4,y:ground(p.x,p.z),hp:2,weapon:1,hit:0,
        wave:0,heading:0,cool:1.8,pulse:false};
      cover(s.boss);
      return 'Rail warden · Jump the steam blast';
    }
    s.boss={...p,type:'hodag',r:1.64,h:3.1,y:ground(p.x,p.z),hp:3,weapon:2,hit:0,
      wave:0,heading:0,cool:2.6,pulse:false};
    cover(s.boss);
    return 'Hodag loose · Jump the copper ring';
  }
  const b=s.boss;
  return b?.hp?bossAttack(s,b,dt):'';
}
export const roomDoors=[...homes,{...gristDoor,name:'Merrill mill'},...worksites,...shops,laboratory];
function enterRoom(s,door){
  s.room={door,mill:door===roomDoors[2],shop:door.key?door:null,x:0,z:2.2,heading:0,phase:0,pace:0,turn:0,lift:0};
  if(s.waypoint===door)s.waypoint=null;
  s.vx=s.vz=s.pace=0;
}
export function fieldPromptFor(s){
  if(s.lift||s.vertical)return '';
  if(s.room){
    const a=s.room;
    if(a.z>1.6)return 'Go outside';
    if(a.door?.deed){
      if(a.x< -1.6&&s.properties[a.door.deed]?.bed===2)return 'Rest in bed';
      if(a.z>=-1)return 'Manage cabin';
    }
    if(a.door?.junction)return a.z<-.85?businessPrompt(s):'';
    if(a.mill&&a.z< -10.4)return s.pack.chapter===1?'Start governor':'Inspect governor';
    if(a.shop&&a.z< -1)return powered(s,a.shop)?'Warm up':['Turn left valve','Turn middle valve','Turn right valve'][dialAt(a.x)];
    if(!a.mill&&a.z< -1)return 'Rest at stove';
    return '';
  }
  const door=!s.boss&&s.stage!==2&&!s.shots.some(p=>!p.done)&&roomDoors.find(p=>distance(s,p)<1.95);
  if(door===laboratory&&!s.rumors.done.has('lab'))return '';
  if(door?.junction)return 'Enter '+door.name;
  if(door&&!door.key)return door===roomDoors[2]?'Enter mill':'Enter cabin';
  if(s.stage!==2&&activeLine(s)&&!s.boss&&(s.pack.chapter!==9||s.pack.warden)){
    const entry=lineStops[s.pack.chapter];
    if(entry&&typeof entry[0]!=='string'&&s.pack.chapter!==1&&s.pack.chapter!==finale&&distance(s,entry[0])<3.8)
      return ['Read gauge','','Open boom','Check raft','Take ledger','','','','','Send freight','','Tune receiver'][s.pack.chapter];
  }
  if(door)return 'Enter works';
  const m=s.mission;
  if(!m||s.boss)return '';
  const d=distance(s,m);
  if(m.type==='cache'&&d<3.2)return 'Open cargo';
  if(m.type==='stag'&&d<12)return 'Observe stag';
  if(m.type==='hunt'&&d<3.2)return 'Catch hare';
  return '';
}
export function fieldUse(s){
  const prompt=fieldPromptFor(s);
  if(!prompt)return '';
  if(prompt.startsWith('Enter')){
    enterRoom(s,roomDoors.find(p=>distance(s,p)<1.95));
    if(s.room.door.id==='bank')return 'Counter · Center to deposit · Left to withdraw · Right to chat';
    if(s.room.door.junction)return 'Walk forward to the counter · Left for tips · Right to chat';
    if(s.room.shop)return 'Walk to the valves · Match all three readings';
    return s.room.mill?'Follow the tunnel to the governor':'Step forward to manage the cabin · Rest at the stove';
  }
  if(prompt==='Go outside'){s.room=null;s.cameraSpring=null;return 'Back outside';}
  if(s.room?.door?.junction)return businessUse(s);
  if(prompt.startsWith('Turn ')){
    const p=s.room.shop;
    if(!turnValve(s,p))return 'Move left or right to change valves';
    reward(s,2);earn(s,8);s.pack.warmth=1;
    return p.story+' +2 gears · Travel unlocked';
  }
  if(prompt==='Rest in bed'||prompt==='Rest at stove'||prompt==='Warm up'){
    recover(s);
    return 'Warmth and stamina restored';
  }
  if(prompt==='Inspect governor')return s.pack.chapter>1?'Governor running':'Read the gauge on the Wausau riverwalk';
  if(['Open cargo','Observe stag','Catch hare'].includes(prompt))return finish(s);
  return checkpoint(s);
}
export function moveInside(s,input,dt){
  const p=s.room,dx=input.right||0,dz=-(input.forward||0),v=dt*3.3/Math.max(1,Math.hypot(dx,dz));
  const x=p.x,z=p.z;
  const limit=z< -2?1.1:3;
  const home=s.properties[p.door?.deed];
  const left=home?.bed===2?2.15:limit,right=home?.sofa===2?2.15:limit;
  p.x=clamp(x+dx*v,-left,right);
  p.z=clamp(z+dz*v,p.mill&&Math.abs(p.x)<=1.1?-11.6:-2,2.6);
  const step=Math.hypot(p.x-x,p.z-z);
  if(step)p.heading=Math.atan2(p.x-x,z-p.z);
  p.phase+=step*2.7;p.pace=step/dt;
}
function needs(s,dt){
  const b=s.pack;
  const kit=s.outfit;
  if(kit.heatLeft>0)kit.heatLeft=Math.max(0,kit.heatLeft-dt);
  if(!b.survival){kit.bruise=0;return;}
  const warm=kit.heatLeft||atCamp(s)||byFire(s)||s.room||distance(s,den)<8||distance(s,outpost)<8||s.field.some(p=>p.job==='hearth'&&p.broken&&distance(s,p)<5);
  kit.bruise=Math.max(0,kit.bruise-dt*(warm?5:1));
  b.food=clamp(b.food-dt*(s.pace>6?.003:.0015),0,1);
  b.warmth=clamp(b.warmth+dt*(warm?.12:-(.0018+.009*s.sky.storm)*(s.sky.sheltered?.35:1)*(equipped(s,2)?.5:1)),0,1);
  if(b.warmth<.1||b.food<.1){s.stamina=Math.min(.22,s.stamina);s.tired=true;}
}
function chase(s,m,dt,d){
  const move=d<(m.type==='hunt'?6:10)&&s.pace>2.65;
  m.pace=0;
  if(!move)return;
  const a=Math.atan2(s.x-m.x,m.z-s.z)+Math.PI;
  for(const offset of [0,.67,-.67,1.4,-1.4]){
    const angle=a+offset,speed=6;
    const x=m.x+dt*speed*Math.sin(angle),z=m.z-dt*speed*Math.cos(angle);
    if(!clearStep(s,x,z,.76))continue;
    Object.assign(m,{x,z,y:ground(x,z),heading:angle,pace:speed,phase:(m.phase??0)+dt*speed*3.8});break;
  }
}
export function patrolStep(s,dt){
  needs(s,dt);
  if(s.room)return '';
  advanceLine(s);
  const alert=guardian(s,dt);
  if(s.boss||alert)return alert;
  const m=s.mission;
  if(!m){
    if(!s.events.run&&!s.events.signal&&!s.waypoint&&!s.book.track&&s.stage!==2&&s.pace>1){
      s.patrolDistance+=dt*s.pace;
      const site=s.stage===3&&s.patrolDistance>110?nextRepair(s):null;
      if(s.patrolDistance>110&&(!site||distance(s,site)>38)){
        s.patrolDistance=0;
        if(startPatrol(s,undefined,false))return 'Nearby · '+patrolHint(s)+' · Map → Field';
      }
    }
    return '';
  }
  const d=distance(s,m);
  if(s.stage!==2)m.left-=dt;
  if(d>160||m.left<=0){
    const lost=m.type==='shelter';dismiss(s);
    return lost?'Whiteout · Rescue window closed':'Trail gone cold';
  }
  if(m.type==='shelter'&&d<6)return finish(s);
  if(d>51||s.stage===2)return '';
  if(m.type==='hunt'||m.type==='stag')chase(s,m,dt,d);
  if(m.enemy){
    if(s.stage===3&&s.pack.command==='Assist'&&distance(s.companion,m)<3.5&&!(m.helpAt>s.time)){
      m.helpAt=s.time+2.6;
      const result=damage(s,m,m.weapon,true);
      if(!s.mission)return result;
      return 'Pack attack · '+result;
    }
    return hunt(s,m,dt,d);
  }
  return '';
}
