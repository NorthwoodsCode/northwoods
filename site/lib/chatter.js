import {timberLines} from './timber-lines.js';
import {distance} from './region.js';
import {blackout} from './town-sites.js';
import {voices} from './local-lines.js';
import {exchanges,scanner} from './overheard.js';

const callbacks={
  crash:[
    'Looks like you hit something.',
    'Same tree?',
    'I went ahead and ordered another bumper.',
    'We’ve named the waiting room after you.'
  ],
  paid:[
    'You plowed my driveway shut. My in-laws were due at four. How do I tip you?',
    'My mother-in-law found another way in. Can you come back?',
    'She bought snowshoes. I think we’re done here.'
  ],
  rescue:[
    'Heard you got somebody moving again. Appreciate it.',
    'Two rescues already? We’re getting you a little vest.',
    'We ordered the vest. There’s some confusion about the armholes.'
  ],
  purchase:[
    'First time I’ve seen somebody carry a receipt in their teeth.',
    'You kept the receipt this time, right?',
    'I’ll put your receipt straight in the glove box.'
  ]
};
const eventNames=[...Object.keys(callbacks),'tree','ram','ice','freight','jump','switch','recover','park','boost','blade','mix','heat'];
const bounded=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,1000000):0;
const decks={...voices,...exchanges,...scanner};
for(const [key,lines] of Object.entries(timberLines))decks['Timber/'+key]=lines;
export function loadChatter(s,data){
  const c=s.chatter={scanner:data?.scanner!==false,ambient:data?.ambient!==false,timber:data?.timber!==false,
    count:{},answered:{},next:{},visits:{},recent:{},heard:{},history:[],lines:[],
    check:0,nextQuip:0,quiet:4,radioAt:9,talkAt:0,caption:null,alert:null};
  for(const key of eventNames)c.count[key]=bounded(data?.count?.[key]);
  for(const key in decks)if(bounded(data?.next?.[key]))c.next[key]=bounded(data.next[key]);
  for(const name in voices){
    if(bounded(data?.visits?.[name]))c.visits[name]=bounded(data.visits[name]);
    for(const key in callbacks){
      const id=name+'/'+key;
      if(bounded(data?.answered?.[id]))c.answered[id]=Math.min(c.count[key],bounded(data.answered[id]));
    }
  }
  for(const [key] of reactions){
    const age=data?.heard?.[key];
    if(Number.isFinite(age)&&age>=0&&age<150)c.heard[key]=-age;
  }
}
export function saveChatter(s){
  const {scanner,ambient,timber,count,next,visits,answered,heard}=s.chatter;
  const ages=Object.entries(heard).map(([key,t])=>[key,s.time-t]).filter(([,age])=>age<150);
  return {scanner,ambient,timber,count:{...count},next:{...next},visits:{...visits},answered:{...answered},heard:Object.fromEntries(ages)};
}
export function remember(s,key){
  const c=s.chatter;
  if(!c||!Object.hasOwn(c.count,key))return;
  if((key==='tree'||key==='crash')&&s.time-c.recent[key]<3)return;
  c.count[key]++;c.recent[key]=s.time;
  if(timberLines[key])quip(s,key);
}

// Keep only the latest opportunity. A tree impact follows the generic
// crash on the same tick, and should get the more specific punch line.
export function quip(s,key){
  const c=s.chatter;
  if(!c?.timber||s.time<c.nextQuip||s.boss||s.stage===2||s.events?.run)return;
  c.aside={key,at:s.time};
}
function timberStep(s){
  const c=s.chatter;
  if(!c.timber)return;
  const scene=s.tired?'tired':s.sled?.surface?.fragile?'thin':
    s.sled&&s.crossing.some(o=>distance(s,o)<15)?'deer':null;
  if(scene&&scene!==c.scene&&!c.aside)quip(s,scene);
  c.scene=scene;
  const a=c.aside;
  if(!a||s.time<a.at+.55)return;
  c.aside=null;
  if(s.time-a.at>10||s.time<c.nextQuip)return;
  // Give a nearby listener first dibs on answering a howl.
  if(a.key==='howl'&&c.ambient&&s.people.some(p=>!p.hidden&&!s.falls?.has(p)&&distance(s,p)<13))return;
  c.lines.push({who:'Timber',channel:'timber',line:take(c,'Timber/'+a.key)});
  c.nextQuip=s.time+22;
  c.heard[a.key]=s.time;
  if(a.key==='tree')c.heard.crash=s.time;
}
function take(c,key){
  const list=decks[key],n=c.next[key]??0;
  c.next[key]=n+1;
  return list[n%list.length];
}
function callback(c,p){
  const key=p.job==='Mechanic'?'crash':p.job==='Deputy'||p.job==='Paramedic'||p.job==='Firefighter'?'rescue':
    p.job==='Clerk'||p.job==='Trader'||p.job==='Baker'?'purchase':p.job==='Ranger'||p.job==='Groomer'?'paid':null;
  if(!key)return;
  const id=p.name+'/'+key,n=c.count[key];
  if(n<1||n<=(c.answered[id]??0)||c.answered[id]>=callbacks[key].length)return;
  c.answered[id]=n;
  return callbacks[key][Math.min(n,callbacks[key].length)-1];
}
export function logCaption(c,who,line){
  c.history.unshift({who,line});
  if(c.history.length>8)c.history.pop();
}
export function talk(s,p,tip){
  const c=s.chatter;
  if(s.time<c.talkAt&&p.name===c.lastPerson)return;
  const n=c.visits[p.name]??0;
  const urgent=p.responding||s.calls.some(o=>o.active&&distance(s,o)<90);
  let line;
  if(urgent){
    // Helpers can have character without making a player ask twice for the objective.
    const aside=callback(c,p)||(n%2?take(c,p.name):'');
    line=aside?tip+' · '+aside:tip;
  }else{
    line=callback(c,p);
    const tipVisit=p.job==='Angler'?0:1;
    if(!line&&n%5===tipVisit)line=tip;
    if(!line)line=reaction(s)||take(c,p.name);
  }
  c.visits[p.name]=n+1;c.lastPerson=p.name;c.talkAt=s.time+2.5;
  c.caption=null;c.lines=[];c.aside=null;c.quiet=s.time+11;
  logCaption(c,p.name,line);
  return p.name+' · '+p.job+' — '+line;
}

// Explicit events have short windows. Weather, vehicle and location lines
// describe the current simulation, never a forecast or a future action.
export const reactions=[
  ['tree','That tree’s been here since 1947. You almost missed it.'],
  ['crash','You parking there?'],
  ['paid','County would’ve taken three weeks to do that.'],
  ['jump','Listen to that engine. Practically purring. Sorry, wrong crowd.'],
  ['ice','That’s the first time I’ve seen a plow get plowed out.'],
  ['freight','There’s a delivery confirmation I’d like to see.'],
  ['ram','That crate had a perfectly good lid.'],
  ['recover','Good spot to start over. I do that with my driveway every spring.'],
  ['switch','You trading up or just trying the cup holders?'],
  ['blade','Easy on the mailboxes. Most of those have names.'],
  ['boost','Fish fry’s served till nine. You’ve got time.'],
  ['park','You can leave it there. Everybody else has.'],
  ['mix','Those raisins are practically antiques.'],
  ['heat','Keep one in the pocket with the zipper that still works.'],
  ['howl','Nice. My brother had that as his ringtone.',s=>s.howl>=0&&s.time-s.howl<8],
  ['drift','Whole road to yourself and you’re using every inch.',(s,v)=>v?.drifting],
  ['fast','There goes my insurance premium.',(s,v)=>v?.pace>17],
  ['reverse','You’re making good time for somebody coming back.',(s,v)=>v?.speed< -2],
  ['thin','My brother-in-law said it was fine. He’s on his third truck.',(s,v)=>v?.surface?.fragile],
  ['powder','Well, we found where the wind put it.',(s,v)=>v?.surface?.powder],
  ['plowing','Could you get the end of my driveway on your way back?',(s,v)=>v?.blade&&v.speed>1],
  ['plow','Gonna put that blade down or are we just showing it around?',(s,v)=>v?.type==='plow'&&!v.blade],
  ['semi','Picking up a few groceries?',(s,v)=>v?.type==='semi'],
  ['boat','Nice boat. Took me a minute to find the water.',(s,v)=>v?.type==='boat'&&v.surface?.name==='Lake ice'],
  ['utv','Side-by-side, huh? Which side’s for the tail?',(s,v)=>v?.type==='utv'],
  ['sedan','Did they give you a trade-in on the sled?',(s,v)=>v?.type==='sedan'],
  ['suv','All that room and the dog still gets the front seat.',(s,v)=>v?.type==='suv'],
  ['atv','Four paws, four wheels. That checks out.',(s,v)=>v?.type==='atv'],
  ['pickup','I could use a hand moving a couch. Should’ve kept driving.',(s,v)=>v?.type==='pickup'],
  ['sled','My first sled had a rope and a very patient dad.',(s,v)=>v?.type==='sled'],
  ['outage','Candlelight dinners at the supper club. Two dollars extra.',s=>blackout(s)&&distance(s,{x:182,z:-109})<80],
  ['squall','Little breezy today.',s=>s.sky.storm>.8],
  ['wind','My hat’s two towns over by now.',s=>s.sky.wind>=20],
  ['snow','We needed the moisture.',s=>s.sky.snow>.3],
  ['aurora','I’d turn the porch light off, but I don’t think that’s mine.',s=>s.sky.aurora>.78],
  ['sunset','Pretty sky. Means I’m late for supper.',s=>s.sky.gold>.6&&s.minutes%1440>720],
  ['late','You still up, or are we calling this tomorrow?',s=>s.minutes%1440<240],
  ['tired','Take a minute. The hill’ll be here when you get back.',s=>s.stamina<.25],
  ['sprint','You hear a dinner bell I missed?',s=>!s.sled&&s.pace>7],
  ['vision','That look means you found something. Please let it be my keys.',s=>s.vision],
  ['companion','I remember when you were a one-wolf operation.',s=>s.stage===3&&distance(s,s.companion)<6],
  ['deer','They cross here every day. Nice of us to put up a sign.',s=>s.crossing.some(o=>distance(s,o)<18)],
  ['camp','Nice shelter. You take reservations?',s=>s.outfit.camp&&distance(s,s.outfit.camp)<12],
  ['warm','Heat pack working? My left mitten’s available for a second opinion.',s=>s.outfit.heatLeft>0],
  ['full','Nine bags of trail mix. You expecting company?',s=>s.outfit.mix===9],
  ['cash','You doing alright on the county payroll? Coffee’s on you.',s=>s.works.cash>=100]
];
function reaction(s){
  const c=s.chatter;
  for(const [key,line,test] of reactions){
    if(s.time-c.heard[key]<150)continue;
    if(test?test(s,s.sled):s.time-c.recent[key]<10){
      c.heard[key]=s.time;
      if(key==='tree')c.heard.crash=s.time;
      return line;
    }
  }
}
export function alertRadio(s,call,done=false){
  const c=s.chatter;
  if(!c?.scanner)return;
  c.alert={call,done,until:s.time+17};
  c.radioAt=Math.min(c.radioAt,s.time+1);
}
function queue(c,channel,speakers,line){
  c.lines=line.split('|').map((line,i)=>({who:speakers[i%speakers.length],line,channel}));
}
// Defer the punch line until the landing notice clears. Prefer someone
// who saw it, otherwise let the dispatcher pick it up over the radio.
export function stuntReaction(s,success,id,trick){
  const c=s.chatter;
  if(s.time-c.lastStunt<12)return;
  const witness=c.ambient&&s.people.find(p=>!p.hidden&&!s.falls?.has(p)&&distance(s,p)<22);
  if(!witness&&!c.scanner)return;
  const lines=!success?['Usually those go wheels down.','I think your alignment’s off.','I’ll put you down for curbside pickup.']:
    s.sled.type==='plow'?['County equipment. Taxpayer funded. Beautiful.']:
    s.sled.type==='semi'?['Dispatch is going to need that in writing.']:
    id==='rib'?['There goes the security deposit.']:
    trick?['That counts as a tire rotation.']:
    ['Well, that’s one way around the pothole.','You can take the road back. It’s open.','You’re cleared for landing. Little late, I know.'];
  const line=lines[(c.stuntLine??0)%lines.length];
  c.stuntLine=(c.stuntLine??0)+1;c.lastStunt=s.time;
  c.stunt={who:witness?.name??'Unit 12',channel:witness?'ambient':'scanner',line,until:s.time+11};
}
function radio(s){
  const c=s.chatter,a=c.alert;
  c.alert=null;
  if(a&&a.until>s.time&&(a.done||a.call.active)){
    queue(c,'scanner',['Dispatch','Unit 12'],take(c,a.done?'cleared':a.call.issue));
  }else if(s.sled){
    const driver=s.traffic.find(p=>!p.hidden&&!p.call?.active&&distance(p,s)<55&&s.time-(c.lastDriver?.[p.name]??-60)>55);
    if(s.sled.type==='plow'&&!c.next.plow){
      queue(c,'scanner',['Unit 12','Dispatch'],take(c,'plow'));
    }else if(driver){
      c.lastDriver??={};c.lastDriver[driver.name]=s.time;
      queue(c,'scanner',[driver.name],take(c,driver.name));
    }else{
      const h=s.minutes%1440/60;
      const options=['road','patrol','town'];
      if(h<5||h>20)options.unshift('night');
      if(s.sky.storm>.35)options.unshift('weather');
      if(s.sled.type==='plow')options.unshift('plow');
      const index=c.tune??0;c.tune=index+1;
      queue(c,'scanner',['Dispatch','Unit 12'],take(c,options[index%options.length]));
    }
  }
  c.radioAt=s.time+29;
}
// Requested dialogue stays available with automatic conversations off.
// Queue the wolf's response behind the hunter, respecting the Timber switch.
export function campCaption(s,who,line,reply,channel='camp'){
  const c=s.chatter;
  if(channel==='camp')s.until=0;
  c.lines=[];c.aside=null;
  showCaption(s,{who,line,channel});
  if(reply&&c.timber){
    c.lines.push({who:'Timber',channel:'timber',line:reply});
    c.nextQuip=s.time+22;
  }
}
function inEarshot(s){
  const c=s.chatter;
  let p,d=s.sled?22:13;
  for(const o of s.people)if(!o.hidden&&!s.falls?.has(o)&&distance(s,o)<d){
    p=o;d=distance(s,o);
  }
  if(!p)return;
  const line=reaction(s);
  if(line){queue(c,'ambient',[p.name],line);return;}
  // Never invent a second speaker who is inside or across town.
  if(!s.residents.includes(p))return;
  const group=o=>o.area??(o.shop==='club'?'Rusty Musky':o.z> -150?'lake':'downtown');
  const q=s.residents.find(o=>o!==p&&!o.hidden&&!s.falls?.has(o)&&group(o)===group(p)&&distance(o,p)<9&&distance(s,o)<16);
  if(q)queue(c,'ambient',[p.name,q.name],take(c,group(p)));
}
export function chatterStep(s){
  const c=s.chatter;
  if(c.check>s.time)return;
  c.check=s.time+.25;
  if(s.time<s.until||s.stage===2||s.boss||s.room||s.events.run||s.time-s.fired<3){
    c.caption=null;c.lines=[];return;
  }
  if(c.caption&&c.caption.end>s.time)return;
  c.caption=null;
  if(!c.lines.length){
    if(c.stunt){
      const item=c.stunt;c.stunt=null;
      if(c[item.channel]&&s.time<item.until)queue(c,item.channel,[item.who],item.line);
    }
    const introduction=s.sled?.type==='plow'&&c.scanner&&!c.next.plow;
    if(!c.lines.length&&c.quiet>s.time&&!c.alert&&!introduction)return;
    if(!c.lines.length&&c.scanner&&c.radioAt<=s.time&&(c.alert||s.sled))radio(s);
    if(!c.lines.length&&!c.alert)timberStep(s);
    if(c.ambient&&!c.lines.length&&c.quiet<=s.time)inEarshot(s);
  }
  if(!c.lines.length)return;
  showCaption(s,c.lines.shift());
}
function showCaption(s,item){
  const c=s.chatter;
  if(item.channel==='timber'){
    // Choose a shoulder once so moving the camera mid-sentence never flips the pose.
    const angle=s.yaw-s.heading;
    item.glance=(Math.sin(angle)<0?-1:1)*(.67+.44*Math.cos(angle));
  }
  c.caption={...item,start:s.time,end:s.time+Math.max(3,1.2+item.line.length*.055)};
  c.quiet=c.caption.end+12;
  logCaption(c,item.who,item.line);
}
