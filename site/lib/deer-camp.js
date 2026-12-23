import {campCenter,deerCamp,hatley} from './roads.js';
import {distance} from './region.js';
import {campCaption} from './chatter.js';
import {earn} from './outfit.js';

const here=(x,z)=>({x:campCenter.x+x,z:campCenter.z+z});
const fixture=(x,z,w,d,h)=>({...here(x,z),w,d,h,deerCamp:true});
// Half extents for collision, camera clearance, GPS and old saves.
export const campBuildings={
  lodge:fixture(-4.5,-10,4.55,2.9,5.5),
  west:fixture(-14,-4,1.4,1.35,5.1),
  east:fixture(13,-10,1.55,1.45,4.3),
  privy:fixture(3,-9,1.05,1,2.95),
  fire:fixture(0,1,.98,.98,1.05),
  camera:fixture(11,2,.36,.36,3.8),
  sign:fixture(-4.6,11,1.75,.22,2.8),
  decoy:fixture(-13,4,.92,.35,1.76)
};
export const hunters={
  dale:{name:'Dale Kowalski',...here(-14,-4),coat:0x97532a,lines:[
    'That buck knows my truck. Last week I borrowed Barb’s. He knows hers too.',
    'Eight points when I saw him. Twelve by the time I got to the Musky.',
    'I know every inch of these woods. That’s how I know they moved the creek.']},
  gary:{name:'Uncle Gary',...here(-7.3,6.6),coat:0x4d6041,lines:[
    'I told my wife this stand cost eighty bucks. If I die, don’t let her sell it.',
    'I put a tracker on my keys. My keys are at home, having a great day.',
    'This jacket blocks my scent. Unfortunately I put a brat in the pocket.']},
  ron:{name:'Big Ron',...here(-2.05,1.2),coat:0xa0291c,lines:[
    'Told the boys, we eat what we shoot. Half an hour later I heard a shot by the brat cooler.',
    'I do the early shift. I get the slow cooker going at four.',
    'Dale has a trophy room. I have a chest freezer. Guess who gets visitors.']},
  barb:{name:'Barb Jensen',...here(9.5,-6.4),coat:0x1a615c,lines:[
    'Gary spent thirty bucks to smell like a doe. Then he lit a cigar.',
    'I told them to watch the wind. Three of them pulled out their phones.',
    'See that little trail? That’s where the deer go to get around Dale.']},
  chad:{name:'Chad from Illinois',...here(8.6,2),coat:0x345c84,lines:[
    'They said bring something to pass. I brought a BMW. Nobody laughed.',
    'Took me six hours to get up here. Last four were that driveway.',
    'I paid extra for the wilderness package. Apparently that’s floor mats.']},
  warden:{name:'Warden Peterson',...here(4.1,5.2),coat:0x37543e,lines:[
    'Relax, I’m off duty. Gary, I didn’t say start telling me things.',
    'No, Gary. A picture of your wallet is not a picture of your license.',
    'I asked who was in charge. They gave me the number for a Crock-Pot.']}
};

// The target is a walkable spot, including for hunters up in a stand.
// Each scene has a setup, a player action and an optional Timber response.
function scene(id,name,host,x,z,ask,setup,act,end,aside){
  return {id,name,host,...here(x,z),ask,setup,act,end,aside};
}
export const campStories=[
  scene('sleep','The sleeping hunter','dale',-14,-1.4,
    'Check the snoring','Don’t move. I can hear a buck grunting.',
    'Wake Dale','Wait. How long’s he been right there?',
    'He was right underneath you. Even he got worried when the snoring stopped.'),
  scene('tree','The wrong tree','dale',-14,-1.4,
    'Count the ladders','Chad built a second stand on my tree. Says he’s got the upstairs.',
    'Knock on the trunk','He just texted. He wants me to quit walking around down here.',
    'Charge him lakefront rent. He can see a puddle from up there.'),
  scene('truck','Where’s my truck?','gary',-7.3,6.6,
    'Help Gary','Three hours looking for that truck. I’m about ready to report it stolen.',
    'Press the key fob','Well, I’ll be. I was using the tailgate to unfold the map.',
    'Gary, why do you get to carry a gun?'),
  scene('escape','The great escape','ron',-2.05,1.2,
    'Join the debate','Dale says they went east. Barb says west. I say we vote over breakfast.',
    'Point behind Ron','How many just walked past us?',
    'Two. One had to turn sideways to get past your chair.'),
  scene('legend','The legendary buck','gary',-7.3,6.6,
    'Inspect the trophy','Hasn’t moved a muscle all morning. Look at the rack on that thing.',
    'Read the tag','Made in Manitowoc. Some assembly required.',
    'Go ahead and field dress it. I’ll get the Allen wrench.'),
  scene('bear','Occupied','barb',10.7,-7.2,
    'Check the blind','Someone’s in my blind. I know it’s not Ron. He’d have answered to “pancakes.”',
    'Look through the gap','Well, that explains the claw marks on the thermos.',
    'Tell him checkout was at eleven. I’ll wait in the truck.'),
  scene('camera','The trail camera','chad',8.6,2,
    'Check the camera','Forty-seven pictures overnight. This is going to be incredible.',
    'Scroll through photos','Forty-seven pictures of the back end of the same gray wolf.',
    'It blinks red, Chad. I know which end I pointed at it.'),
  scene('warden','The warden','warden',4.1,5.2,
    'Meet the warden','Funny. I get out of the truck and everybody starts talking about the weather.',
    'Ask about the forecast','Gary’s explained lake effect snow to me three times. We’re both from here.',
    'Give him a minute. He’s about to talk himself into a ticket.'),
  scene('privy','The frozen outhouse','ron',3,-6.6,
    'Knock twice','Door’s frozen shut! I’ve been in here since the coffee was hot.',
    'Pull the latch','Thank you. Tell the guys I was out scouting.',
    'Ron, I could tell where you were from the highway.'),
  scene('opener','Opening morning','barb',9.5,-6.4,
    'Compare secret spots','Everybody marked their secret spot on a separate map. Want to see something?',
    'Stack the maps','Six pins. One tree. Gary’s already numbered the parking spaces.',
    'I know that tree. The deer use it to keep track of you guys.')
];
const byId=new Map(campStories.map(p=>[p.id,p]));
// These stories send Timber to a second spot for the punch line.
const clues={
  tree:here(-16.9,-2.9),legend:here(-13,5.3),bear:here(13,-7.6),
  camera:here(10.1,3.8),opener:here(8,-4.4)
};
export function campTarget(s){
  const p=currentScene(s);
  return p&&s.deerCamp.started?clues[p.id]??p:p;
}
function shuffle(random){
  const ids=[...byId.keys()];
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids;
}
export function loadCamp(s,data,random=Math.random){
  const order=data?.order;
  const valid=Array.isArray(order)&&order.length===byId.size&&new Set(order).size===byId.size&&order.every(id=>byId.has(id));
  const done=new Set(Array.isArray(data?.done)?data.done.filter(id=>byId.has(id)):[]);
  const next={};
  for(const key in hunters){
    const n=data?.next?.[key];
    next[key]=Number.isSafeInteger(n)&&n>=0?n%hunters[key].lines.length:0;
  }
  s.deerCamp={order:valid?[...order]:shuffle(random),done,next,
    started:valid&&data.started===true&&done.size<byId.size,ready:0,ambientAt:5};
}
export function saveCamp(s){
  const {order,done,started,next}=s.deerCamp;
  return {order:[...order],done:[...done],started,next:{...next}};
}
export function currentScene(s){
  const c=s.deerCamp;
  return byId.get(c.order.find(id=>!c.done.has(id)));
}
export function campGoal(s){
  if(distance(s,campCenter)>35)return deerCamp;
  return campTarget(s)??deerCamp;
}
export function campHint(s){
  const p=currentScene(s);
  if(!p||distance(s,campCenter)>35)return 'Visit Hatley deer camp';
  return s.deerCamp.started?p.act:p.name+' · '+(s.deerCamp.done.size+1)+' / '+campStories.length;
}
export function sceneOnStage(s){
  const c=s.deerCamp;
  return c.ending&&s.time-c.endedAt<8?c.ending:currentScene(s);
}
export function hunterPosition(s,key,t){
  const p=hunters[key],scene=sceneOnStage(s);
  const active=scene?.host===key;
  const age=scene&&scene===s.deerCamp.ending?s.time-s.deerCamp.endedAt:-1;
  const u=age<0?0:t?Math.min(1,age/1.3):1;
  if(active&&scene.id==='privy')return {...here(3,-9+2.7*u),stride:u>0&&u<1?Math.sin(t*11):0};
  if(key==='chad'&&scene?.id==='tree')return here(-16.35,-2.2);
  if(key==='dale'||active)return p;
  // The two walkers pace short routes between the fire and the trucks.
  const walk=key==='warden'||key==='gary';
  const cycle=t*.56+(key==='gary'?1:0),stride=walk&&t?Math.cos(cycle):0;
  return {x:p.x,z:p.z+(walk?Math.sin(cycle)*1.36:0),stride:stride*Math.sin(t*6)};
}
function nearby(s,radius){
  let closest;
  for(const key in hunters){
    if(s.falls?.has(hunters[key]))continue;
    const d=distance(s,hunterPosition(s,key,s.time));
    if(d<radius){closest=key;radius=d;}
  }
  return closest;
}
function open(s){
  return !s.sled&&!s.room&&!s.boss&&s.stage!==2&&!s.events.run&&distance(s,campCenter)<30;
}
function atStory(s,p){
  if(!p||s.falls?.has(hunters[p.host]))return false;
  const target=campTarget(s);
  return distance(s,target)<(target===p?2.75:1.95);
}
export function campPrompt(s){
  if(!open(s)||s.lift||s.vertical)return '';
  const c=s.deerCamp,p=currentScene(s);
  if((c.ending&&sceneOnStage(s)===c.ending)||s.time<c.ready)return '';
  if(atStory(s,p))return c.started?p.act:p.ask;
  const key=nearby(s,2.55);
  if(key===p?.host&&c.started)return '';
  return key?'Talk to '+(key==='warden'?'Peterson':key[0].toUpperCase()+key.slice(1)):'';
}
export function wakeDale(s){
  if(!s.deerCamp.started)return false;
  const p=currentScene(s);
  if(p?.id!=='sleep'||campPrompt(s)!==p.act)return false;
  visitHunter(s);
  return true;
}
function speak(s,key,channel){
  const c=s.deerCamp,p=hunters[key];
  const line=p.lines[c.next[key]];
  c.next[key]=(c.next[key]+1)%p.lines.length;
  campCaption(s,p.name,line,null,channel);
  c.ambientAt=s.time+22;
}
export function visitHunter(s){
  const c=s.deerCamp,p=currentScene(s);
  if(!atStory(s,p)){
    const key=nearby(s,2.55);
    if(key){speak(s,key);c.ready=s.time+1;}
    return;
  }
  const who=hunters[p.host].name;
  if(!c.started){
    c.started=true;c.ready=s.time+1;
    if(!s.waypoint&&!s.book.track)s.waypoint=deerCamp;
    s.path=null;
    campCaption(s,who,p.setup);
    return;
  }
  c.done.add(p.id);c.started=false;c.ending=p;c.endedAt=s.time;
  const count=c.done.size;
  let line=p.end;
  if(p.id==='truck'&&!truckInCamp(s))line='Somebody took it! That’s my spare key beeping in my other pocket.';
  campCaption(s,who,line+' · '+count+'/'+campStories.length+earn(s,3),p.aside);
  s.path=null;
  if(s.waypoint===deerCamp&&!currentScene(s))s.waypoint=null;
}
export function truckInCamp(s){
  return s.sleds.find(o=>o.home==='Hatley deer camp'&&distance(o,campCenter)<19);
}
export function campStep(s){
  const c=s.deerCamp,b=s.chatter;
  if(Math.abs(s.x-campCenter.x)>50||s.time<c.ambientAt||b.caption||b.lines.length||b.alert||
    s.time<s.until||s.time<b.quiet||s.time-s.fired<3||s.boss||s.room||s.stage===2||s.events.run)return;
  // A passing driver can find the camp without first opening the directory.
  if(!c.heardRadio&&b.scanner&&Math.abs(s.z-hatley.z)<6){
    c.heardRadio=true;
    campCaption(s,'Dispatch','Blaze orange north of WIS 29. Hatley deer camp is open. Please quit reporting the plastic buck.',null,'scanner');
    return;
  }
  if(!b.ambient||!open(s)||distance(s,campCenter)>23)return;
  const key=nearby(s,9);
  if(!key||key===sceneOnStage(s)?.host){c.ambientAt=s.time+1;return;}
  if(!c.greeted){
    c.greeted=true;c.ambientAt=s.time+21;
    campCaption(s,hunters[key].name,'Well, there goes the venison. Somebody give him a plate. He’s done more scouting than we have.',null,'ambient');
  }else if(!c.goodbye&&s.z>deerCamp.z-2&&s.vz>0){
    c.goodbye=true;c.ambientAt=s.time+21;
    campCaption(s,hunters[key].name,'Well, we’d better let you go. Say, did I ever tell you about the time Dale bought a canoe?',null,'ambient');
  }else speak(s,key,'ambient');
}
