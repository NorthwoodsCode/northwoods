import {dailyStop,sidewalkLife} from './daily-life.js';
// Circuits use metres along the right lane, a half-circle at either end
// and a return down the opposite lane. Northbound or eastbound first.
import {react} from './incidents.js';
import {drivers,neighbors,neighborhoodWalks} from './town-life.js';
import {vehicles} from './fleet.js';
import {clamp} from './mechanics.js';
import {distance,ground} from './region.js';
import {amanda,clinic,blackout} from './town-sites.js';
import {street} from './district.js';
import {clearStep,clearSight} from './navigation.js';

const {PI,sin,cos,abs,min,max,hypot}=Math;
function circuit(x,z,length,r,north=false,bearing=0){
  const half=length+PI*r;
  return {x,z,length,r,half,lap:2*half,north,bearing};
}
const lake=circuit(-15.9,1,70,2.2,true),bridge=circuit(-42,-395,148,1.42);
const farm=circuit(-323,-454,227,2.45),east=circuit(246,-223,192,2.4);
const south=circuit(232,-237,143,2.4,true),marathon=circuit(-79,-299,141,2.4,true);
const runs=[
  ['angler',lake,lake.half+44,10,'rider','stall',lake.half+30],
  ['ice',circuit(24,-78,136,4,true),165,13,'rider'],
  ['county',bridge,82,12,'plow','frost',125],
  ['commuter',bridge,222,14,'local'],
  ['timber',farm,105,14,'logs','spill',156],
  ['dairy',farm,349,12,'local'],
  ['trailhead',east,16,13,'local','stall',85],
  ['mill',east,248,11,'logs'],
  ['weston',south,39,11,'plow','frost',94],
  ['marathon',marathon,115,13,'logs','spill',55],
  ['grand',circuit(470,814,188,2.75,true,-.0459),81,12,'local'],
  ['schofield',circuit(681,1092,125,2.81,false,-.023),32,10,'local'],
  ['camp-phillips',circuit(1251,1184,124,2.62,true,.027),92,11,'local'],
  ['medical',circuit(1082,1695,151,2.47),153,9,'local']
];
export function trafficPose(p,d){
  const {length,r,half,north,x,z}=p.route,back=d>=half;
  const u=back?d-half:d,angle=max(0,u-length)/r;
  const along=min(length,u)+r*sin(angle),side=(back?-1:1)*r*cos(angle);
  const a=back?length-along:along;
  p.x=x+(north?side:a);p.z=z+(north?-a:side);
  p.heading=(north?0:PI/2)-(back?PI:0)-angle;
  if(p.route.bearing){
    const dx=p.x-x,dz=p.z-z,t=p.route.bearing;
    p.x=x+dx*cos(t)-dz*sin(t);p.z=z+dx*sin(t)+dz*cos(t);p.heading+=t;
  }
  p.turn=angle?-.88:0;
}
export function traffic(){
  return runs.map(([id,route,travel,cruise,role,issue,stop],i)=>{
    const [name,job]=drivers[i];
    const type=role==='rider'?'sled':['commuter','grand','schofield','medical'].includes(id)?'sedan':['dairy','camp-phillips'].includes(id)?'suv':'pickup';
    const p={id,name,job,route,travel,cruise,role,issue,stop,type,speed:cruise,pace:cruise,
      mount:1,compression:0,slip:0,braking:false};
    trafficPose(p,travel);
    return p;
  });
}
// Closest point on a moving chassis. Keep these out of the static GPS
// index, which can live for many seconds between tile crossings.
export function contact(s,x,z,r,ignore){
  for(const p of s.motorists){
    if(p.hidden||p===ignore)continue;
    const dx=x-p.x,dz=z-p.z;
    // A long truck can reach a wide landing footprint with its nose
    // while its centre is still several metres outside the disc.
    const {radius,offsets}=vehicles[p.role==='plow'?'plow':p.type];
    const reach=r+radius+max(-offsets[0],offsets.at(-1));
    if(abs(dx)>reach||abs(dz)>reach)continue;
    const f=sin(p.heading),g=cos(p.heading);
    const along=clamp(dx*f-dz*g,offsets[0],offsets.at(-1));
    const u=dx-along*f,v=dz+along*g,d=hypot(u,v),width=r+radius;
    if(d<width)return {motorist:p,x:x+(d>1e-6?u/d:g)*(width-d),z:z+(d>1e-6?v/d:f)*(width-d)};
  }
}
export function trafficClear(s,x,z,r){
  return !contact(s,x,z,r);
}
export function walkAroundTraffic(s){
  const point=contact(s,s.x,s.z,.63);
  if(point&&clearStep(s,point.x,point.z)){
    s.x=point.x;s.z=point.z;
  }
}
// Older saves can have the player parked in the middle of a new lane.
// Move the new driver back along that lane, leaving the player in place.
export function settleTraffic(s){
  for(const p of s.traffic){
    const blocked=()=>distance(s,p)<5||s.sleds.some(o=>o.ridden&&distance(o,p)<6)||
      s.traffic.some(o=>o!==p&&o.route===p.route&&distance(o,p)<7);
    for(let n=0;n<20&&blocked();n++){
      p.travel=(p.travel+p.route.lap-9)%p.route.lap;
      trafficPose(p,p.travel);
    }
  }
}
function speedLimit(s,p){
  const {length,half,lap}=p.route,leg=p.travel%half;
  let speed=p.cruise*(1-s.sky.storm*(p.role==='plow'?.14:.34));
  speed=min(speed,Math.sqrt(6+9*max(0,length-leg)));
  const f=sin(p.heading),g=cos(p.heading),sled=p.type==='sled';
  function yieldTo(o,r){
    const dx=o.x-p.x,dz=o.z-p.z;
    if(abs(dx)>24||abs(dz)>24)return;
    const ahead=dx*f-dz*g;
    if(ahead<0||abs(dx*g+dz*f)>r+(sled?1:1.38))return;
    const gap=ahead-r-(sled?2.6:p.role==='plow'?4:3.3);
    speed=min(speed,max(0,gap*1.65),Math.sqrt(13*max(0,gap)));
  }
  if(!s.sled?.flight)yieldTo(s,s.sled?vehicles[s.sled.type].tail+.15:.87);
  if(s.stage>=1)yieldTo(s.companion,.8);
  for(const o of s.crossing)yieldTo(o,1.24);
  for(const o of s.sleds)if(o!==s.sled)yieldTo(o,vehicles[o.type].tail+.15);
  for(const other of s.traffic)if(other!==p&&!other.hidden&&other.route===p.route){
    const gap=(other.travel-p.travel+lap)%lap;
    speed=min(speed,max(0,gap-8));
  }
  if(p.call?.pending)speed=min(speed,Math.sqrt(11*max(0,p.stop-p.travel)));
  return speed;
}
export function driveTraffic(s,dt){
  for(const p of s.traffic){
    if(p.borrowed||p.shove)continue;
    const limit=p.call?.active?0:speedLimit(s,p);
    p.braking=limit+.2<p.speed||limit<.5;
    p.speed=p.pace=min(limit,p.speed+dt*3.8);
    if(!p.speed)continue;
    const next=p.travel+p.speed*dt;
    p.travel=p.call?.pending?min(p.stop,next):next%p.route.lap;
    trafficPose(p,p.travel);
  }
}

// Open-air routines use work shifts, local power and weather. Walk to
// the end of the route before going inside, even when the clock jumps.
const walks=[
  [0xda4829,5,17,[[-21,-79],[-26,-84],[-27,-94],[-30,-96]]],
  [0x148796,4,14,[[-18,-87],[-20,-96],[-22,-105],[-17,-110]]],
  [0xe19726,6,23,[[182,-107.4],[188,-107.4],[203,-107.4],[216,-107.4]],'club'],
  [0x34649b,11,23,[[184,-107.1],[181,-107],[177,-106],[179,-101]],'club'],
  [0x109b99,5,22,[[street[2].x,street[2].z],[146,-336],[146,-341],[street[0].x,street[0].z]]],
  [0xc53c36,8,19,[[146,-351],[146,-340],[146,-321]],'trade'],
  [0xe59a25,6,20,[[162,-356],[162,-322],[186,-327],[191,-327],[191,-354]]],
  [0x6676ab,7,17,[[205,-351],[205,-338],[205,-320]]]
];
export function residents(){
  const x=clinic.x-2.9,z=clinic.z;
  return walks.map(([coat,open,close,path,shop],i)=>({
    name:neighbors[i][0],job:neighbors[i][1],coat,open,close,path,shop,x:path[0][0],z:path[0][1],yaw:0,stride:0,
    speed:1.19+.14*(i%3),index:1,dir:1,wait:i%3,hidden:true
  })).concat(neighborhoodWalks(),{...amanda,x,z,path:[[x,z],[x-2.3,z]],yaw:0,stride:0,
    speed:1.02,index:1,dir:1,wait:4,hidden:true});
}
export function neighbor(s){
  if(s.room||s.sled||s.lift||s.vertical||s.stage===2||s.boss||s.time-s.fired<2.5)return;
  let found,range=2.2;
  for(const p of s.people)if(!p.hidden&&!s.falls?.has(p)){
    const d=distance(p,s);
    if(d<range&&clearSight(s,{x:s.x,z:s.z,y:ground(s.x,s.z)+1.1},
      {x:p.x,z:p.z,y:ground(p.x,p.z)+1.55},d)){range=d;found=p;}
  }
  return found;
}
export function localTip(s,p){
  if(p.responding)return p.tip;
  const call=s.calls.find(c=>c.active&&distance(c,s)<90);
  if(call)return call.name+' nearby · '+call.hint;
  if(p.tip)return p.tip;
  if(p.shop==='club')return 'I saw a truck east of here. Follow the power poles.';
  if(p.job==='Fishing guide')return 'See the red flag by the green shack? Drop a line there. The pike are down deep.';
  if(p.z> -150)return 'Watch for the rider on the ice. Amber ! means someone needs help.';
  return s.sky.snow>.13?'The plow is out on 29. A fireball will thaw a frozen blade.':
    'Keep an eye out for loose freight on the road to Marathon City.';
}
export function walkTown(s,dt){
  const hour=s.minutes%1440/60;
  for(const p of s.residents){
    p.visitor=null;p.facing=null;
    if(s.falls?.has(p))continue;
    if(p.reaction){react(s,p,dt);continue;}
    const open=hour>=p.open&&hour<p.close&&s.sky.storm<.8&&
      !(p.shop==='club'&&blackout(s)||p.shop==='trade'&&!s.relay.city);
    const d=distance(p,s),alarmed=d<14&&s.time-s.fired<2.5;
    if(p.hidden&&(!open||alarmed))continue;
    p.hidden=false;p.moving=false;
    if(!open||alarmed){
      if(p.dir>0){p.dir=-1;p.index--;}
      p.wait=p.breakTime=0;p.carry=p.task=null;
    }else if(d<(s.sled?4:1.9)){
      p.yaw=Math.atan2(s.x-p.x,s.z-p.z);p.breakTime=0;p.task=null;continue;
    }
    if(p.wait>0){p.wait-=dt;continue;}
    p.breakTime=0;p.task=null;
    const [x,z]=p.path[p.index],gap=hypot(x-p.x,z-p.z);
    if(gap<.04){
      if(!p.index&&(!open||alarmed)){p.hidden=true;continue;}
      if(!p.index||p.index===p.path.length-1){
        p.dir=p.index?-1:1;
        if(open&&!alarmed){
          p.task=dailyStop(s,p);
          p.wait=p.breakTime=p.task==='shovel'?7.2:p.task==='coffee'?5.6:3.8;
        }
      }
      p.index+=p.dir;continue;
    }
    const step=min(gap,(alarmed?3.6:p.speed)*dt);
    p.yaw=Math.atan2(x-p.x,z-p.z);p.moving=true;
    p.x+=(x-p.x)*step/gap;p.z+=(z-p.z)*step/gap;p.stride+=step*(alarmed?3.8:4.65);
  }
  sidewalkLife(s);
}
export function drawResidents(s,t,person){
  const h=s.handoff;
  if(h&&s.time-h.at<6&&distance(s,h)<65){
    const stride=t?Math.min(1,(s.time-h.at)*1.5):1;
    person(h.x-.57*(1-stride)*sin(h.heading),h.z+.57*(1-stride)*cos(h.heading),
      h.heading+stride*PI,h.coat,sin(stride*PI*2),false,1,h);
  }
  for(const p of s.people)if(!p.hidden&&distance(s,p)<65)
    person(p.x,p.z,p.facing??p.yaw,p.coat,t&&p.moving?sin(p.stride):0,false,1,p);
}
