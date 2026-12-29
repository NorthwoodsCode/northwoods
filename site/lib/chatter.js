import {timberLines} from './timber-lines.js';
import {ghostLines} from './ghost-lines.js';
import {seesGhost,visibleGhost} from './ghosts.js';
import {distance} from './region.js';
import {boostDuration} from './snowmobile.js';
import {blackout} from './town-sites.js';
import {befriend} from './reputation.js';
import {voices,comebacks} from './local-lines.js';
import {casinoAsides,exchanges,roulette,scanner,tableTalk,zeroHit,zeroMiss} from './overheard.js';

const callbacks={
  crash:[
    'You hit something. I know whose fence it was. He’s still on the other end of it.',
    'Same tree? I’ll just put a little hinge on the bumper this time.',
    'I ordered another bumper. Guy at the warehouse said, “Tell Timber I said hi.”',
    'We’re naming the waiting room after you. Come see the plaque. It used to say STOP.'
  ],
  paid:[
    'You plowed my driveway shut. My in-laws were due at four. How do I tip you?',
    'My mother-in-law found another way in. Can you come back?',
    'She bought snowshoes. I think we’re done here.'
  ],
  rescue:[
    'You got ’em moving again. Did they tell you that’s never happened before?',
    'Twice now you’ve beat us there. Where do you sleep, under the truck?',
    'Dispatch put you down as a K-9. Payroll wants the names of the other eight.'
  ],
  purchase:[
    'Here’s your receipt. If you bury it, that’s where the warranty starts.',
    'Last time you said you wanted a bag, I had to follow you outside with it.',
    'I can’t do another return on something you buried.'
  ]
};
const neighborTalk={
  friend:[
    'I saved your seat. Had to tell everybody you were in the bathroom. They can see you out by the tree.',
    'My mother calls you her granddog now. You’re getting a card. Act surprised. There’s cash in it.'
  ],
  trusted:[
    'You’re the wolf who helps everyone! Stay right there. I’ve got a hide-a-bed upstairs.',
    'They want to give you the key to the city. We’re waiting on somebody to find the key to the case.',
    'My son wrote a report on you. Had to do it over. Apparently you count as a local business.'
  ],
  sheriff:[
    'Sheriff to Timber. We’ve had three calls about your driving.|Same caller?|Same passenger.',
    'Timber, pull over when it’s safe.|Am I in trouble?|No. I just want a head start.',
    'Slow down. People live here.|I know. They keep running out to wave.|That’s not a wave.'
  ],
  trouble:[
    'My kid just yelled “It’s Timber!” All the adults got up and moved their cars.',
    'I know that face. You’re the reason the bus stop’s on this side now.',
    'The sheriff’s looking for a wolf. I said I’d seen a husky. Don’t make me look stupid.'
  ]
};
const eventNames=[...Object.keys(callbacks),'tree','ram','ice','freight','jump','switch','recover','park','boost','blade','mix','heat'];
const bounded=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,1000000):0;
// The first visit keeps the mitten exchange. Return visits use the
// same four speakers, in the same order, with a new payoff.
const driveway=[
  null,
  ['Hi, Timber! Vet says you’ve been getting two dinners.',
   'Hi! Two? Which one of you lied to the vet?',
   'Hi! *nudges a third bowl under the truck*',
   'Hi! *sits in the fourth*'],
  ['Hi, Timber! I finally got that gate dog-proofed.',
   'Hi! Show him how long it took you, Maple.',
   'Hi! *lifts latch with nose*',
   'Hi! *flies over it anyway*'],
  ['Hi! Somebody signed us up for a monthly box of tennis balls.',
   'Hi! Brandon, look at the signature.',
   'Hi! *puts one paw over the other*',
   'Hi! *licks the ink off Maple’s paw*'],
  ['Hi! We got a camera to see who keeps digging up the yard.',
   'Hi! We’ve got six hours of this.',
   'Hi! *holds a leaf over the lens*',
   'Hi! *hands Maple a bigger leaf*']
];
const wittenberg=[
  ['Saw you come in off 45. How was the drive?','A lot of signs warning me about deer. I think they had it backwards.'],
  ['The gallery’s south of here, past the highway. Have you seen the murals?','I’m holding out for a wall of my own.'],
  ['Going up to Antigo? Look for the steam engine on Superior.','If it whistles, I’m howling back.'],
  ['You left paw prints all the way through the lobby.','That’s how I find the door.'],
  ['Your table at River’s Edge is ready.','I’d like the seat closest to the kitchen.']
];
const decks={driveway,...neighborTalk,...voices,...exchanges,...scanner,...ghostLines,...tableTalk,roulette,zeroHit,zeroMiss,casinoAsides,wittenberg};
// Give the new roll call its own saved position. Old howl counts would
// skip Todd's introduction and send his follow-up straight to the radio.
const timberDeck=key=>key==='howl'?'Timber/rollCall':'Timber/'+key;
for(const [key,lines] of Object.entries(timberLines))decks[timberDeck(key)]=lines;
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
  if(key==='park'&&['crash','tree'].includes(c.aside?.key)&&s.time-c.aside.at<5){
    quip(s,c.aside.key,'parkCrash');
  }else if(timberLines[key]){
    const boosted=(key==='tree'||key==='crash')&&s.time-c.recent.boost<boostDuration;
    quip(s,key,boosted?'boostCrash':key);
  }
}

// Keep only the latest opportunity. A tree impact follows the generic
// crash on the same tick, and should get the more specific punch line.
export function quip(s,key,deck=key,value){
  const c=s.chatter;
  if(!c?.timber||s.boss||s.stage===2||s.events?.run)return;
  // The trail clock stops during a cast or a leg. On return, give the
  // latest result a fresh beat instead of resuming a frozen conversation.
  if(s.fishing||s.darts){
    c.caption=null;c.lines=[];c.quiet=c.nextQuip=0;
  }else if(s.time<c.nextQuip)return;
  if(key==='howl'&&c.aside?.key==='howl'&&s.time-c.aside.at<5)deck='encore';
  c.aside={key,deck,value,at:s.time};
}
function timberStep(s){
  const c=s.chatter;
  if(!c.timber)return;
  const scene=s.sled?.rut>.6?'bogged':s.tired?'tired':s.sled?.surface?.fragile?'thin':
    s.sled&&s.crossing.some(o=>distance(s,o)<15)?'deer':null;
  if(scene&&scene!==c.scene&&!c.aside)quip(s,scene);
  c.scene=scene;
  const a=c.aside;
  // Let a bad decision on the boost button play out first.
  if(!a||s.time<a.at+(a.key==='boost'?boostDuration:.55))return;
  c.aside=null;
  if(s.time-a.at>10||s.time<c.nextQuip)return;
  // Give a nearby listener first dibs on answering a howl.
  if(a.key==='howl'&&c.ambient&&s.people.some(p=>!p.hidden&&!s.falls?.has(p)&&distance(s,p)<13))return;
  const line=take(c,timberDeck(a.deck));
  c.lines.push({who:'Timber',channel:'timber',line:typeof line==='function'?line(a.value):line});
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
// A requested conversation at a counter shares the speaker's street lines
// and save position, even when automatic neighborhood chatter is off.
export function counterTalk(s,person){
  const c=s.chatter,line=take(c,person.name);
  logCaption(c,person.name,line);
  return line;
}
// A new spin or direct conversation replaces the pending reply. Keep the
// deck positions across visits, but never resume a half-finished exchange.
export function casinoCaption(s,requested=false,spun=false){
  const {casino,chatter:c}=s;
  const reply=casino.reply;
  casino.reply=null;
  let who=casino.wittenberg?'Robin':'Megan B.',line='';
  if(reply&&c.timber&&!requested&&!spun){
    who='Timber';line=reply;
  }else if(requested||c.ambient){
    let deck=tableTalk[casino.table]?casino.table:'roulette';
    if(spun&&casino.table==='Roulette'&&casino.pick==='0')deck=casino.number===0?'zeroHit':'zeroMiss';
    if(casino.wittenberg)deck='wittenberg';
    [line,casino.reply]=take(c,deck);
    if(!c.timber)casino.reply=null;
  }else if(c.timber&&!spun){
    who='Timber';line=take(c,'casinoAsides');
  }
  if(line)logCaption(c,who,line);
  return {who,line};
}
export function talk(s,p,tip){
  const c=s.chatter;
  if(s.time<c.talkAt&&p.name===c.lastPerson)return;
  const n=c.visits[p.name]??0;
  const urgent=p.responding||s.calls.some(o=>o.active&&distance(s,o)<90);
  let line;
  c.reply=null;
  const newFriend=!urgent&&befriend(s,p);
  if(newFriend){
    s.detours.tip=true;
    s.detours.wait=Math.min(s.detours.wait??8,8);
    line=newFriend+' · I stashed a little something for you. Blue pennant. Turn on Vision. If my brother asks, you found it in the road.';
  }else if(urgent){
    // Helpers can have character without making a player ask twice for the objective.
    const aside=callback(c,p)||(n%2?take(c,p.name):'');
    line=aside?tip+' · '+aside:tip;
  }else{
    const memory=s.junction?.memories[p.name];
    if(memory){
      line=memory==='help'?'I saw you stop to help. I left that part in the video.':'I remember you. So does my insurance adjuster.';
      delete s.junction.memories[p.name];
    }else line=callback(c,p);
    const tipVisit=p.job==='Angler'?0:1;
    if(!line&&n%5===tipVisit)line=tip;
    if(!line&&n%3===2){
      if(s.reputation.bond[p.name]?.visits===3)line=take(c,'friend');
      else if(s.reputation.score<0)line=take(c,'trouble');
      else if(s.reputation.score>=4)line=take(c,'trusted');
    }
    if(!line)line=reaction(s)||take(c,p.name);
    if(c.timber&&line===voices[p.name][0]&&comebacks[p.name]){
      c.reply={who:'Timber',channel:'timber',line:comebacks[p.name],until:s.time+12};
    }
  }
  c.visits[p.name]=n+1;c.lastPerson=p.name;c.talkAt=s.time+2.5;
  c.caption=null;c.lines=[];c.aside=null;c.quiet=s.time+11;
  logCaption(c,p.name,line);
  return p.name+' · '+p.job+' — '+line;
}

// Explicit events have short windows. Weather, vehicle and location lines
// describe the current simulation, never a forecast or a future action.
export const reactions=[
  ['tree','That maple’s been in my family 90 years. Which one of you gets the holiday weekends?'],
  ['crash','I can testify you swerved to miss a kid. Give me a second. I’ll go get one.'],
  ['paid','My driveway’s buried to the roof. How much to do my ex’s?'],
  ['jump','It started? Hurry up, shut the hood before it changes its mind.'],
  ['ice','How long’d he sit in there trying to thaw it with the seat heater?'],
  ['freight','Take a picture for the delivery guy. He needs one that says “porch.”'],
  ['ram','You could’ve just gone around it, but this way we all get a souvenir.'],
  ['recover','Give me a wave if you make it past the end of the driveway.'],
  ['switch','What was wrong with the last one? Somebody recognize it?'],
  ['blade','My mailbox has been through three winters. I’m real attached to this one.'],
  ['boost','Fish fry goes till nine. They’ll save you a piece.'],
  ['park','You want me to put cones around that or are you gonna park it a second time?'],
  ['mix','Trail mix, huh? Be a shame if somebody ate all the chocolate on the way here.'],
  ['heat','I put one in each boot. Now I can feel the hole in the left one.'],
  ['howl','That’s my wife’s ringtone for me. She made it herself. In front of me.',s=>s.howl>=0&&s.time-s.howl<8],
  ['drift','You’ve got a turn signal on. I can’t begin to guess which one.',(s,v)=>v?.drifting],
  ['fast','I just saw your front plate and the back of your head at the same time.',(s,v)=>v?.pace>17],
  ['reverse','Look at that. Drives better when he can’t see where he’s going.',(s,v)=>v?.speed< -2],
  ['thin','You’re parked right over my brother-in-law’s truck. Bit more to the left and you’re in the bed.',(s,v)=>v?.surface?.fragile],
  ['powder','Well, we found where the wind put it.',(s,v)=>v?.surface?.powder],
  ['plowing','Could you get the end of my driveway on your way back?',(s,v)=>v?.blade&&v.speed>1],
  ['plow','Gonna put that blade down or are we just showing it around?',(s,v)=>v?.type==='plow'&&!v.blade],
  ['semi','You stop at a scale with that load, make sure the guy’s done eating before he looks up.',(s,v)=>v?.type==='semi'],
  ['boat','Open water? Sure. About three months that way.',(s,v)=>v?.type==='boat'&&v.surface?.name==='Lake ice'],
  ['utv','My brother bought one to save wear on his truck. Now he tows it everywhere.',(s,v)=>v?.type==='utv'],
  ['sedan','I used to own that car. Try not to get attached to third gear.',(s,v)=>v?.type==='sedan'],
  ['suv','All that room and the dog still gets the front seat.',(s,v)=>v?.type==='suv'],
  ['atv','Nice ATV. Did the guy who left it running get very far into the store?',(s,v)=>v?.type==='atv'],
  ['pickup','I could use a hand moving a couch. Should’ve kept driving.',(s,v)=>v?.type==='pickup'],
  ['sled','I sold that sled for parts. Who the hell put ’em back together?',(s,v)=>v?.type==='sled'],
  ['outage','Candlelight dinners at the supper club. Two dollars extra.',s=>blackout(s)&&distance(s,{x:182,z:-109})<80],
  ['squall','Little breezy. If you see a trampoline go by, I’ve got the legs.',s=>s.sky.storm>.8],
  ['wind','My hat’s two towns over by now.',s=>s.sky.wind>=20],
  ['snow','If my husband says “we needed the moisture” again, he’s sleeping in it.',s=>s.sky.snow>.3],
  ['aurora','I’d turn the porch light off, but I don’t think that’s mine.',s=>s.sky.aurora>.78],
  ['sunset','Pretty sky. Means I’m late for supper.',s=>s.sky.gold>.6&&s.minutes%1440>720],
  ['late','You still up, or are we calling this tomorrow?',s=>s.minutes%1440<240],
  ['tired','You want some water? I can put it in a dish if that’s less weird.',s=>s.stamina<.25],
  ['sprint','You hear a dinner bell I missed?',s=>!s.sled&&s.pace>7],
  ['vision','That look means you found something. Please let it be my keys.',s=>s.vision],
  ['companion','Oh good. There’s two of you. I’ll tell the guy who’s missing one sheep.',s=>s.stage===3&&distance(s,s.companion)<6],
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
  c.reply=null;
  c.lines=c.lines.filter(o=>!o.driverReply);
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
  const lines=!success?['You stuck the landing. We’ll have to dig it out in April.','Want me to tell people you hit a deer?','For a second there I really thought you knew how to do that.']:
    s.sled.type==='plow'?['I’m gonna go scrape my roof before the county decides that’s your job too.']:
    s.sled.type==='semi'?['Somebody call the guy at the dock. Tell him to open the top door.']:
    id==='rib'?['Ski patrol’s gonna want to see a lift ticket.']:
    trick?['That’s the first tire rotation I’ve seen where the driver goes too.']:
    ['Well, that’s one way around the pothole.','You can take the road back. It’s open.','Did you wave at the guy in the deer stand?'];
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
    if(s.reputation.score<0&&s.pace>14&&(c.warningAt??0)<=s.time&&
      s.people.some(p=>!p.hidden&&distance(s,p)<35)){
      const lines=take(c,'sheriff').split('|');
      c.lines=[{who:'Sheriff',channel:'scanner',line:lines[0]}];
      if(c.timber)c.lines.push({who:'Timber',channel:'timber',line:lines[1],driverReply:true},
        {who:'Sheriff',channel:'scanner',line:lines[2],driverReply:true});
      c.warningAt=s.time+90;c.radioAt=s.time+29;
      return;
    }
    const driver=s.traffic.find(p=>!p.hidden&&!p.call?.active&&distance(p,s)<55&&s.time-(c.lastDriver?.[p.name]??-60)>55);
    if(s.sled.type==='plow'&&!c.next.plow){
      queue(c,'scanner',['Unit 12','Dispatch'],take(c,'plow'));
    }else if(c.next[timberDeck('howl')]&&!c.next.todd){
      queue(c,'scanner',['Dispatch','Unit 12'],take(c,'todd'));
    }else if(driver){
      c.lastDriver??={};c.lastDriver[driver.name]=s.time;
      const line=take(c,driver.name);
      queue(c,'scanner',[driver.name],line);
      if(c.timber&&line===voices[driver.name][0]&&comebacks[driver.name])
        c.lines.push({who:'Timber',channel:'timber',driverReply:true,line:comebacks[driver.name]});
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
  c.lines=[];c.aside=c.reply=null;
  showCaption(s,{who,line,channel});
  if(reply&&c.timber){
    c.lines.push({who:'Timber',channel:'timber',line:reply});
    c.nextQuip=s.time+22;
  }
}
// A deliberate greeting is available even with automatic chatter muted.
export function sayHi(s,greeters){
  const c=s.chatter;
  if(c.caption?.channel==='greeting'&&s.time<c.caption.end)return;
  s.until=0;c.aside=c.reply=null;
  const lines=take(c,'driveway');
  c.lines=greeters.map(({name,line},i)=>({who:name,line:lines?.[i]??line,channel:'greeting'}));
  showCaption(s,c.lines.shift());
}
function ghostTalk(s){
  const c=s.chatter;
  if(!s.ghosts?.active.length||s.time<(c.ghostAt??0)||c.aside||c.alert)return;
  const p=visibleGhost(s);
  if(!p)return;
  const witness=c.ambient&&s.people.find(o=>!o.hidden&&!o.responding&&!s.falls?.has(o)&&
    distance(s,o)<14&&distance(o,p)<23&&seesGhost(s,o,p));
  const timber=c.timber&&s.time>=c.nextQuip;
  const radio=s.sled&&c.scanner&&s.time>=c.radioAt;
  // Let Timber call the first phantom sled. Alternate with dispatch on the road.
  const timberTurn=c.ghostWasRadio??(p.kind==='rider');
  if(radio&&!witness&&(!timber||!timberTurn)){
    queue(c,'scanner',['Dispatch','Unit 12'],take(c,'ghost_radio'));
    c.radioAt=s.time+29;c.ghostWasRadio=true;
  }else{
    if(witness)queue(c,'ambient',[witness.name],take(c,'ghost_witness'));
    if(timber){
      const sky=s.ghosts.saucer&&!s.ghosts.mentioned;
      c.lines.push({who:'Timber',channel:'timber',line:take(c,sky?'ghost_sky':'ghost_'+p.kind)});
      if(sky)s.ghosts.mentioned=true;
      if(s.sled)c.ghostWasRadio=false;
      c.nextQuip=s.time+22;
    }
  }
  if(c.lines.length){
    for(const line of c.lines)line.sighting=true;
    p.noticed=true;c.ghostAt=s.time+24;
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
  const quiet=s.stage===2||s.boss||s.room||s.events.run||s.time-s.fired<3;
  if(!c.timber||quiet)c.reply=null;
  if(s.time<s.until||quiet){
    c.caption=null;c.lines=[];return;
  }
  if(c.caption&&c.caption.end>s.time)return;
  c.caption=null;
  if(c.reply){
    const reply=c.reply;c.reply=null;
    if(reply.until>s.time&&!c.alert&&!c.incident&&!c.stunt){
      c.nextQuip=s.time+22;
      showCaption(s,reply);return;
    }
  }
  if(!c.lines.length){
    if(c.incident&&!c.stunt){
      const item=c.incident;c.incident=null;
      if(c[item.channel]&&item.until>s.time)queue(c,item.channel,[item.who],item.line);
    }
    if(c.stunt){
      const item=c.stunt;c.stunt=null;
      if(c[item.channel]&&s.time<item.until)queue(c,item.channel,[item.who],item.line);
    }
    const introduction=s.sled?.type==='plow'&&c.scanner&&!c.next.plow;
    // A fresh reaction gets a two-second beat after other dialogue. The
    // ordinary twelve-second pause would outlast its ten-second window.
    const pending=c.timber&&c.aside&&!c.alert&&!introduction;
    const quietUntil=pending&&c.history.length?c.quiet-10:c.quiet;
    if(!c.lines.length&&quietUntil>s.time&&!c.alert&&!introduction)return;
    if(!c.lines.length&&!introduction)ghostTalk(s);
    if(!c.lines.length&&!pending&&c.scanner&&c.radioAt<=s.time&&(c.alert||s.sled))radio(s);
    if(!c.lines.length&&!c.alert)timberStep(s);
    if(c.ambient&&!c.lines.length&&!c.aside&&c.quiet<=s.time)inEarshot(s);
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
  // Don't leave a two-word setup hanging as long as the punch line.
  const minimum=c.lines.length?1.65:3;
  c.caption={...item,start:s.time,end:s.time+Math.max(minimum,1.2+item.line.length*.055)};
  c.quiet=c.caption.end+12;
  logCaption(c,item.who,item.line);
}
