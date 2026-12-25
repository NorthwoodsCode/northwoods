import {distance,ground} from './region.js';
import {earn} from './outfit.js';
import {clearStep,route,reachedStop} from './navigation.js';
import {westonTour} from './weston.js';
import {tales,taleEnd,hideaway,fishRoute,river,pool} from './outing-sites.js';

const {hypot,atan2,cos,sin,min,max}=Math;
const number=(n,limit)=>Number.isInteger(n)&&n>=0&&n<=limit?n:0;
const paused=s=>s.room||s.sled||s.boss||s.stage===2;
const taleFor=id=>tales.find(p=>p.id===id);
export const recorded=s=>tales.filter(p=>s.outings.pages[p.id]===2).length;
const inVillage=p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=-36&&p.x<=6&&p.z>=-117&&p.z<=-75;
export function loadOutings(s,data={}){
  const pages=Object.fromEntries(tales.map(p=>[p.id,number(data?.pages?.[p.id],2)]));
  const a=data?.angler;
  const fish=s.stage===3?number(data?.fish,4):0;
  const angler=fish===3&&a&&inVillage(a)?{x:a.x,z:a.z}:{x:fishRoute[2].x,z:fishRoute[2].z};
  angler.name='Missing angler';
  s.outings={pages,angler,fish,logs:number(data?.logs,3),building:0,elapsed:0,still:0,
    photos:river.filter(p=>Array.isArray(data?.photos)&&data.photos.includes(p.outing)).map(p=>p.outing),
    scale:data?.scale===true&&tales.every(p=>pages[p.id]===2)};
  if(!s.book.track&&!s.waypoint&&data?.pin)s.waypoint=outingGoal(s,data.pin,number(data.turn,3));
}
export function saveOutings(s){
  const {pages,fish,angler:{x,z},photos,scale,logs}=s.outings;
  return {pages,fish,angler:{x,z},photos,scale,logs,pin:s.waypoint?.outing,turn:s.waypoint?.index};
}
export function outingGoal(s,id,turn=0){
  const o=s.outings;
  if(id==='weston')return westonTour[turn];
  if(id==='fish')return s.stage===3&&o.fish<4?fishRoute[o.fish]:null;
  if(id==='board')return o.scale?null:hideaway;
  const p=taleFor(id);
  if(p){
    if(o.pages[id]===2)return id==='buck'?{...taleEnd(p),name:'Sanctuary',outing:'sanctuary'}:null;
    return {name:p.name,outing:id,...(o.pages[id]?taleEnd(p):{x:p.x,z:p.z})};
  }
  if(id==='sanctuary'&&o.pages.buck===2)return outingGoal(s,'buck');
  return river.find(p=>p.outing===id)??null;
}
function setGoal(s,point){
  s.waypoint=point;s.book.track=s.path=s.gps=null;
  s.outings.elapsed=s.outings.still=0;
}
export function outingHint(s){
  const p=s.waypoint,id=p.outing,o=s.outings;
  if(id==='weston')return p.hint;
  if(id==='fish'){
    if(o.fish===3&&distance(s,o.angler)>13)return 'Return to the angler · '+Math.ceil(distance(s,o.angler))+' m';
    return ['Fish On! · Check the south hut flag','Vision · Follow the ripples to the west hut',
      'Whiteout · Look east for the orange parka','Walk to the north hut · Keep the angler close'][o.fish];
  }
  if(id==='board')return 'Hodag Hideaway · '+recorded(s)+' / 7 sketches';
  if(id==='sanctuary')return 'Return to the white birches';
  if(river.includes(p))return p.name+' · From the marker look north in Photo mode';
  const tale=taleFor(id);
  return o.pages[id]?tale.hint:tale.name+' · '+tale.habitat;
}
function nearby(s){
  const pin=s.waypoint?.outing;
  if(pin)return s.waypoint;
  if(s.waypoint||s.book.track)return;
  if(s.stage===3&&s.outings.fish===0&&distance(s,fishRoute[0])<3)return fishRoute[0];
  if(!s.outings.scale&&distance(s,hideaway)<3)return hideaway;
  const p=tales.find(p=>!s.outings.pages[p.id]&&distance(s,p)<2.6);
  if(p)return outingGoal(s,p.id);
}
const facing=(s,p)=>cos(atan2(p.x-s.x,s.z-p.z)-s.yaw)>.87;
export function outingPrompt(s){
  if(paused(s)||s.lift||s.vertical||!s.outings)return '';
  const point=nearby(s);
  if(!point||distance(s,point)>3.15)return '';
  const id=point.outing,o=s.outings;
  if(id==='fish'){
    if(o.fish===1&&!s.vision)return 'Reveal ripples';
    if(o.fish===3&&distance(o.angler,point)>4)return '';
    return point.act;
  }
  if(id==='board')return recorded(s)===7?'Fit the brass scale':'Read sightings';
  const p=taleFor(id);
  if(!p)return '';
  if(!o.pages[id])return p.ask;
  if((id==='hide'||id==='iron')&&!s.vision)return 'Use Vision';
  if(id==='hide'&&!o.seen)return 'Face the pine';
  if(id==='jack'&&o.still<2)return '';
  if(id==='buck'&&(o.still<1||o.elapsed<4))return '';
  if(o.elapsed<4&&['train','light','iron'].includes(id))return '';
  return p.act;
}
export function outingAction(s,command){
  const id=nearby(s).outing,o=s.outings;
  if(command==='Reveal ripples'||command==='Use Vision'){s.vision=true;return outingHint(s);}
  if(command==='Face the pine')return 'Look east toward the tall trunk.';
  if(id==='fish'){
    o.fish++;
    setGoal(s,outingGoal(s,id));
    if(o.fish===1){
      s.outfit.stock[1]=min(30,s.outfit.stock[1]+2);
      return '“He went to check one flag. Three hours ago.” · Berries for the trail · Use Vision';
    }
    if(o.fish===2)return 'An empty boot. A second set of prints runs east into the whiteout.';
    if(o.fish===3)return '“That’s my good boot.” · Walk together to the blue hut.';
    return 'Fish On! · “I said I’d be home when the fish quit biting. Nobody checked on the fish.”'+earn(s,60);
  }
  if(id==='board'){
    const next=tales.find(p=>o.pages[p.id]!==2);
    if(next){
      setGoal(s,outingGoal(s,next.id));
      return 'Seven sketches fit the torn wall. One brass scale is missing. · '+next.name;
    }
    o.scale=true;setGoal(s,null);
    return 'The scale clicks into place. Something behind the wall clicks back. · Brass scale'+earn(s,100);
  }
  const p=taleFor(id);
  if(o.pages[id]===0){
    o.pages[id]=1;o.seen=false;
    setGoal(s,outingGoal(s,id));return p.lead;
  }
  o.pages[id]=2;
  const n=recorded(s);
  setGoal(s,n===7?hideaway:null);
  return p.end+' · '+n+'/7'+earn(s,25);
}

// Whiteout and story lighting affect only the tracked stretch of trail.
// The forecast, calendar and expedition clock keep their original values.
export function outingSky(s,sky){
  const id=s.waypoint?.outing;
  if(!id||s.room)return;
  if(id==='fish'&&s.outings.fish>=2&&s.outings.fish<4){
    const strength=min(1,max(0,(33-hypot(s.x+17,s.z+95))/10));
    if(strength>0){
      sky.storm=max(sky.storm,strength);sky.snow=max(sky.snow,strength);
      sky.wind=max(sky.wind,Math.round(41*strength));
      if(strength>.5){sky.label='Whiteout';sky.aurora=0;}
    }
  }
  const p=taleFor(id);
  if(!p||s.outings.pages[id]!==1||distance(s,p)>32)return;
  if(id==='buck'||id==='light'||id==='hide'){
    sky.day=id==='hide'?.25:0;sky.gold=id==='hide'?.65:0;
    sky.sunY=-.4;sky.snow=sky.storm=0;sky.aurora=id==='buck'?1:0;
    sky.label=id==='buck'?'Aurora':id==='light'?'Midnight':'Dusk';
  }else if(id==='train'){sky.label='Rail fog';sky.storm=.86;sky.snow=.15;}
}
function escort(s,dt){
  const a=s.outings.angler,d=distance(a,s),home=fishRoute[3];
  a.walk=0;
  if(d>13||!inVillage(s)||s.lift)return;
  // Bring the angler all the way to the doorway even when the player
  // stops on the outside edge of the interaction radius.
  const target=distance(s,home)<3.2?home:s;
  if(distance(a,target)<(target===home?1.2:1.65))return;
  if(!a.path||s.time>a.until||distance(a.goal,target)>2){
    a.goal={x:target.x,z:target.z};a.until=s.time+.48;
    a.path=route(s,a,target,{padding:.55});
  }
  while(a.path.length&&distance(a,a.path[0])<.22)a.path.shift();
  const p=a.path[0]??target;
  const angle=atan2(p.x-a.x,a.z-p.z),step=min(distance(a,p),dt*min(5.6,2.65+d*.42));
  const x=a.x+step*sin(angle),z=a.z-step*cos(angle);
  if(inVillage({x,z})&&clearStep(s,x,z,.47)){
    a.x=x;a.z=z;a.heading=angle;a.walk=1;
  }
}
export function outingStep(s,dt,reduce=false){
  const o=s.outings,p=s.waypoint,id=p?.outing;
  o.reduce=reduce;
  if(o.logs<3&&!s.room&&distance(s,pool)<24){
    o.building+=dt;
    if(o.building>=5){o.logs++;o.building=0;}
  }
  if(o.active!==id){o.active=id;o.elapsed=o.still=0;o.seen=false;}
  if(!id)return;
  if(id==='weston'&&reachedStop(s,p,4)){
    setGoal(s,westonTour[p.index+1]??null);
    return s.waypoint?.hint??'Annabelle Court · Weston';
  }
  if(id==='sanctuary'&&distance(s,p)<3){setGoal(s,null);return 'White Buck sanctuary';}
  if(paused(s))return;
  if(id==='fish'&&o.fish===3)escort(s,dt);
  const tale=taleFor(id);
  if(!tale||!o.pages[id]||distance(s,tale)>31)return;
  if(id==='hide'&&facing(s,{x:p.x+3,z:p.z}))o.seen=true;
  // Moving lights wait just ahead of a player who stops on the trail.
  if((id!=='buck'||s.pace<3)&&s.x-tale.x+6>4*o.elapsed)o.elapsed+=dt;
  o.still=distance(s,p)<3.15&&s.pace<.35?o.still+dt:0;
}

export function riverAnimal(s,id){
  if(id==='eagle'){
    const a=s.outings.reduce?0:s.time*.38;
    return {x:55+8*cos(a),z:-447+5*sin(a),y:5.8+sin(a*2),yaw:atan2(-8*sin(a),-5*cos(a))};
  }
  const t=s.outings.reduce?0:s.outings.logs===3?s.time*.9:s.outings.building*2*Math.PI/5;
  return {x:64+2.7*sin(t),z:-446+(.62+s.outings.logs*.27)*cos(t),y:.24,yaw:atan2(2.7*cos(t),sin(t))};
}
export function riverPhoto(s,capture=false){
  if(!s.lens||s.room||s.sled||distance(s,pool)>36)return;
  for(const {name,outing:id} of river){
    const p=riverAnimal(s,id),d=distance(s,p);
    if(d<1.5||d>26||cos(atan2(p.x-s.x,s.z-p.z)-s.yaw)<.994)continue;
    if(Math.abs(atan2(ground(s.x,s.z)+1.45+s.lift-p.y,d)-s.pitch)>.13)continue;
    const taken=s.outings.photos.includes(id);
    if(!capture)return name+(taken?' · Logged':' · Save PNG to log');
    if(s.waypoint?.outing===id)setGoal(s,null);
    if(!taken)s.outings.photos.push(id);
    return name+' · Logged'+(taken?'':earn(s,20));
  }
}
