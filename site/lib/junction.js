// Pine Junction sits on a graded apron southeast of the den. Local X runs
// along the storefronts, the runway and the short freight spur.
export const junction={name:'Pine Junction',x:276,z:193.4};
export const rail={start:181,end:395,z:242};
export const apron=(x,z)=>Math.max(Math.abs(x-288)-119,Math.abs(z-214)-44);
export const shops=[
  ['fuel','Last Drop','Gas & service','Patch tires','Air is free. Figured we’d better tell you before corporate finds out.',0xb73e30],
  ['grocer','Kraut & About','Grocery','Pack lunch','I put the receipt in there. If you find the bottom, call us.',0x297661],
  ['sheriff','County Jail','Sheriff’s office','Read arrest log','One arrest. Man tried to bail himself out with a Kwik Trip punch card.',0x294566],
  ['hospital','Pine Memorial','Hospital','Get treated','Discharge instructions say “stop doing that.” We laminated yours.',0x397984],
  ['bank','Cold Cash','Savings bank','Bank $10','We ran your credit. It got about halfway down the block.',0x544859],
  ['motel','No Vacancy','Motor lodge','Sleep until dawn','Checkout is at eleven. We’re still finding tennis balls in the vents.',0xaa392e],
  ['bar','The Fifth Leg','Tavern','Order a snack','There’s a happy hour for dogs. It’s whenever somebody drops a brat.',0x673953],
  ['arms','Buck & Barrel','Sporting goods','Tune weapon','The warranty used to cover teeth. Then you came in.',0x365333],
  ['dealer','Three Owners','Used vehicles','Find next ride','One owner. Twelve drivers. We’re counting the dealership as a person.',0x1d6387],
  ['mall','Pine Plaza','Shopping mall','Claim a sample','It’s a free sample. You can stop going out and changing hats.',0x8b4565],
  ['strip','Dollar Holler','Strip mall','Trade a berry','Our dollar store and our tax guy share a register. It’s mostly fine.',0x976130],
  ['attraction','World’s Largest','Roadside museum','Stamp passport','The spoon is normal size. We built a very small town around it.',0x247375]
].map(([id,name,kind,service,line,color],i)=>({id,name,kind,service,line,color,x:216+12*i,z:192,junction:true}));
export const laboratory={x:363,z:178,name:'Federal ice reserve',id:'lab',kind:'Underground lab',junction:true,service:'Test a sample',
  line:'Inconclusive. Somebody put all the samples in the break room freezer next to the fish.',color:0x415c72};
export const cellar={x:288,z:178};
export const storefronts=shops.map(o=>({x:o.x,z:186,w:5.3,d:4.4,h:5.4,junction:true}));
export const newBays=[
  ['Junction patrol',219,207,0,'cruiser'],['Junction recovery',232,207,0,'tow'],
  ['Market parking',245,207,0,'cycle'],['Motel parking',258,207,0,'motorbike'],
  ['Tavern parking',276,207,0,'cart'],['Farm supply',290,207,0,'tractor'],
  ['Junction motors',307,207,0,'monster'],['Junction yard',324,207,0,'dozer'],
  ['County helipad',198,218,0,'heli'],['Junction runway',218,227,Math.PI/2,'plane'],
  ['Freight platform',281,rail.z,Math.PI/2,'train'],['Lake Wausau ice',36,-68,0,'jetski'],
  ['Three Owners · West',312,207,0,'viper'],['Three Owners · East',318,207,0,'hummer']
];
const atLeftCounter=x=>x< -1.3;
export function businessPrompt(s){
  const {door,x}=s.room;
  if(x>1.3)return 'Talk to customer';
  if(atLeftCounter(x))return door.id==='bank'?'Withdraw $10':'Ask for a tip';
  return door.service;
}
const gossip=[
  'One of the stores has a back room. Knock at the right time and they’ll deal you in.',
  'See the yellow poles by the road? Hit one and the whole block gets an early night.',
  'The chopper will take off from a standstill. Do not ask how I know that.',
  'Keep your eyes on the woods. Bigfoot’s been trying to get a new profile picture.'
];
export function businessUse(s){
  const {door:o,x}=s.room,a=s.junction;
  if(x>1.3)return 'Customer · '+gossip[a.gossip++%gossip.length];
  if(atLeftCounter(x)&&o.id!=='bank')return o.name+' · '+o.line;
  if(a.outage>0)return 'Power out · Wait '+Math.ceil(a.outage)+' seconds or check the street.';
  const day=Math.floor(s.minutes/1440);
  if(a.used[o.id]===day)return 'Already collected today · '+o.line;
  const pack=s.pack;
  switch(o.id){
    case 'fuel':{
      const p=s.sleds.find(p=>p.damage&&!p.burning);
      if(!p)return 'All clear · '+o.line;
      p.damage=0;p.wrecked=false;return 'Repaired '+p.home+' · Free of charge';
    }
    case 'lab':a.used[o.id]=day;s.works.cash+=15;return 'Research stipend +$15 · '+o.line;
    case 'grocer':case 'bar':
      if(pack.rations>=9)return 'Pack full · 9 rations';
      pack.rations++;break;
    case 'hospital':pack.warmth=s.stamina=pack.food=1;s.tired=false;s.outfit.bruise=0;return 'Recovered · '+o.line;
    case 'bank':{
      const amount=atLeftCounter(x)?-10:10;
      if(amount>0?s.works.cash<10:a.bank<10)return 'Need $10 · Account $'+a.bank+' · Cash $'+s.works.cash;
      a.bank+=amount;s.works.cash-=amount;
      return 'Account $'+a.bank+' · Cash $'+s.works.cash;
    }
    case 'motel':s.minutes=(day+Number(s.minutes%1440>=360))*1440+360;pack.warmth=s.stamina=1;s.tired=false;return '6 AM · '+o.line;
    case 'arms':s.heat=0;a.cooled=90;return 'Cooling boost · 90 seconds · '+o.line;
    case 'dealer':{
      const rides=s.sleds.filter(p=>newBays.some(([home])=>home===p.home));
      s.book.track=null;s.waypoint=rides[a.ride++%rides.length];s.gps=s.path=null;
      return 'GPS set · '+s.waypoint.name;
    }
    case 'mall':if(s.outfit.mix>=9)return 'Trail mix pouch full';s.outfit.mix++;break;
    case 'strip':if(!s.outfit.stock[1])return 'Bring one berry for $5';s.outfit.stock[1]--;s.works.cash+=5;return 'Sold a berry · $'+s.works.cash+' cash';
    case 'attraction':s.works.cash+=10;break;
    default:return 'Incident log · '+a.reports+' reports. '+o.line;
  }
  a.used[o.id]=day;
  return (o.id==='attraction'?'Stamp bonus +$10':o.id==='mall'?'+1 trail mix':'+1 ration')+' · '+o.line;
}
