import {distance} from './region.js';

// Small two-step diversions. Finishing one opens another spot in the
// shuffled deck. The first invitation is always near the starting den.
export const stories=[
  ['blowers','The snowblower dispute',-12.2,14.9,
    'Hear both sides','One says it’s his driveway. The other says it’s his snow. Both would like a ruling.',
    'Mark the boundary','They’ve agreed to blow it all into the street. The county would like a word.'],
  ['shanty','The missing ice shanty',-8,-91,
    'Knock on the hut','“Lost? No, I know exactly where I am. It’s the house that’s moved.”',
    'Point to shore','“Give me five minutes. This is the best spot I’ve had all year.”'],
  ['goodbye','The Midwest goodbye',243.6,-101.2,
    'Say goodbye','“Well, we’d better get going. Did I ever tell you what happened to our old boat?”',
    'Wave from the drive','They’ve made it three feet in twenty minutes. Somebody’s gone back for a pie tin.'],
  ['deer','Deer crossing',307,-228,
    'Read crossing sign','The sign says DEER CROSSING. The deer is standing directly under it, waiting.',
    'Yield to deer','The deer crosses, turns around and reads the other side.'],
  ['mower','The lawnmower commute',23.7,25.9,
    'Flag down mower','“Truck won’t start. How far to the tavern?”',
    'Give directions','“Ten minutes by car? Better call ahead and have them wrap up my supper.”'],
  ['watch','Neighborhood watch',16.2,11.3,
    'Check in','“Dispatch, I’ve got a wolf standing on the corner. He’s looking right at me.”',
    'Introduce yourself','“Correction. That’s Timber. I’ll call back if he does anything.”'],
  ['chair','Reserved parking',161,-348,
    'Ask about chair','“Saving a spot for my brother. He’s coming down from Rhinelander.”',
    'Ask when','“July.” She folds up the chair. “You can have it till then.”'],
  ['hodag','An eyewitness account',176,-574.4,
    'Take statement','“Green back, white horns, eyes like coals. Hasn’t moved since we got here.”',
    'Look behind it','A plywood Hodag. The witness asks you to keep it down. He’s selling tickets.'],
  ['ice','Best in snow',232,-682,
    'Judge ice carving','“It started out as a swan. Lost the neck getting it off the trailer.”',
    'Award first prize','The winner of the abstract division thanks the driver and the low bridge.'],
  ['haul','The heavy haul',213,-814.2,
    'Inspect freight','Two men have tied down a single slice of pie. “The last one slid right off.”',
    'Check the straps','“Perfect. Now can you ride along and hold the coffee?”']
].map(([id,name,x,z,ask,setup,act,end])=>({storyId:id,name,x,z,ask,setup,act,end}));

export const boards=[
  [-12.6,30.2,'Den Auto School','Four paws. Two pedals.'],
  [-55.1,67.7,'Spruce Cabins','Lake view in winter.'],
  [-22,-87,'Cal’s Guide Service','You should’ve been here yesterday.'],
  [174,-108,'Rusty Musky','Our Friday starts Thursday.'],
  [217,-111,'Live Bait','Some more than others.'],
  [255,-108,'East Shore Towing','We remember your ditch.'],
  [145.5,-317.6,'Timberline Motors','We speak fluent clunk.'],
  [145.5,-354.4,'Pine Hollow Trading','One owner. Several opinions.'],
  [176.5,-346,'Ice Skate Rental','Falling lessons included.'],
  [145.5,-334.3,'Badger Stop','Last stop before the next one.'],
  [145.5,-344.1,'The Old Fashioned','Ask about yesterday’s news.'],
  [115.4,-366.8,'Rose’s Bakery','Open until the good stuff’s gone.'],
  [177.5,-378,'Ben’s Garage','Ask about our loaner bicycle.'],
  [-222,-466,'Farm Fresh Eggs','Laid off site.'],
  [336,-218,'Hatley Trail Maps','Now with both sides of the road.'],
  [180,-585.5,'Hodag Tours','Sightings depend on attendance.'],
  [247,-683,'Eagle Ice Works','All sales final by spring.'],
  [111,-877,'Birch & Hart Lumber','You pick the straight one.'],
  [222,-823,'Conover Freight','We’ll be there train or shine.'],
  [254,-935,'North End Diner','Turn around. You passed us.']
].map(([x,z,name,line],i)=>({signId:i,x,z,name,line}));

export function loadStories(s,data,random=Math.random){
  const valid=new Set(stories.map(o=>o.storyId));
  const unique=list=>Array.isArray(list)?[...new Set(list.slice(0,stories.length).filter(id=>valid.has(id)))]:[];
  const done=unique(data?.done),order=unique(data?.order);
  if(order.length!==stories.length){
    order.length=0;order.push(...valid);
    for(let i=order.length-1;i>1;i--){
      const j=1+Math.floor(random()*i);
      [order[i],order[j]]=[order[j],order[i]];
    }
  }
  const active=order.filter(id=>!done.includes(id)).slice(0,4);
  const started=unique(data?.started).filter(id=>active.includes(id));
  const seen=new Set(Array.isArray(data?.seen)?data.seen.slice(0,boards.length).filter(id=>Number.isInteger(id)&&boards[id]):[]);
  s.stories={order,done:new Set(done),started:new Set(started),seen,ending:new Map(),cooldown:0};
  if(!s.book.track&&!s.waypoint){
    s.waypoint=availableStories(s).find(o=>o.storyId===data?.pin)??boards.find(o=>o.signId===data?.signId)??null;
  }
}
export function availableStories(s){
  const {order,done}=s.stories;
  return order.filter(id=>!done.has(id)).slice(0,4).map(id=>stories.find(p=>p.storyId===id));
}
export function saveStories(s){
  const {done,started,seen,order}=s.stories;
  return {order:[...order],done:[...done],started:[...started],seen:[...seen],pin:s.waypoint?.storyId,signId:s.waypoint?.signId};
}
export const storyPrompt=(s,o)=>o.signId!=null?'Read sign':s.stories.started.has(o.storyId)?o.act:o.ask;
export function nearbyStory(s){
  if(s.sled||s.room||s.stage===2||s.boss||s.lift||s.vertical)return;
  const pin=s.waypoint;
  if((pin?.storyId||pin?.signId!=null)&&distance(s,pin)<3.5)return pin;
  return availableStories(s).find(p=>distance(s,p)<3.25)??boards.find(p=>distance(s,p)<2.55);
}
export function continueStory(s,o){
  const {started,done,seen,ending}=s.stories;
  let line;
  if(o.signId!=null){
    seen.add(o.signId);
    line=o.name+' — '+o.line+'   ·   '+seen.size+' / '+boards.length;
  }else if(!started.has(o.storyId)){
    started.add(o.storyId);s.stories.cooldown=s.time+1;
    return o.name+' — '+o.setup;
  }else{
    if(s.time<s.stories.cooldown)return;
    started.delete(o.storyId);done.add(o.storyId);ending.set(o.storyId,s.time);
    line=o.end+'   ·   '+done.size+' / '+stories.length;
  }
  if(s.waypoint===o){s.waypoint=s.gps=s.path=null;}
  return line;
}
