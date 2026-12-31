import {clubBays} from './county-sites.js';
import {deckLevel,overRail} from './metro-crossings.js';
import {insideHall} from './wittenberg.js';
import {plankGap} from './east-land.js';
import {stations} from './east-sites.js';
import {drivetrain,suspension} from './suspension.js';
import {streetAt} from './downtown.js';
// Explore retains its original sleds save key and stable home IDs for all vehicles.
// Positive offsets run forward from the centre, in metres.
import {advanceMotor,canBoost,parkRide,rechargeDuration} from './snowmobile.js';
import {driftDrive,steerRide,measureDrift} from './drift.js';
import {clamp} from './mechanics.js';
import {rampAt,along} from './ramps.js';
import {takeOff,leaveHill,fly,flip,dent} from './stunts.js';
import {support,distance,terrainHeight,ground,shoreDistance,runDistance,inBounds} from './region.js';
import {clearStep,obstacle} from './navigation.js';
import {trafficClear,contact} from './traffic.js';
import {bump,slideVehicles,stopShove,startShove} from './vehicle-impacts.js';
import {ram} from './roadside.js';
import {trailDistance} from './lakeland.js';
import {sledDistance,trailHalfWidth} from './sled-trails.js';
import {onDeck,northPath,pathDistance} from './waystations.js';
import {roadSample} from './north-roads.js';
import {roadClearance,campCenter} from './roads.js';
import {onThinIce,current} from './travel.js';
import {dockDistance} from './frontier.js';
import {remember,quip} from './chatter.js';
import {plowBays,jobTarget,bladeAction,plowStep,plowed} from './snow-jobs.js';
import {incident,ignite} from './incidents.js';
import {flightControl,cruise,adjustHeight} from './airfield.js';
import {westonStreet} from './weston.js';
import {rail,newBays,apron} from './junction.js';
import {vehicles,floats} from './fleet.js';
import {pickup,loggingRig,sleds} from './town-sites.js';
export {current,vehicles};

const {sin,cos,atan2,exp,PI}=Math;
const capturedHome='Random sighting';
const bays=[
  ['Pack den',-2.6,20.3,-.12],['Spruce cabin',-49,66,0],
  ['Fishing huts',-23,-76,.02],['Wausau riverfront',64,-340,0],
  ['Tomahawk landing',84,-435,0],['Minocqua',30,-461,0],
  ['Rhinelander',175,-566,-.09],['Eagle River',243,-674,.1],
  ['Eagle River trail',249,-653,0],['Conover',211,-820,-.08],
  ['Boulder Junction',111,-861,0],['Land O’ Lakes',248,-931,0],
  ['Den turnout',10.9,17.5,0,'pickup'],['WIS 29',117,-398,-PI/2,'pickup'],
  ['Conover depot',221,-814,0,'pickup'],
  ['Den trail',6.6,20.5,0,'atv'],['Supper club',185,-104,PI,'atv'],
  ['Eagle River landing',254,-662,0,'atv'],
  ['Spruce turnout',-53,60,0,'suv'],['East Wausau',188,-391,-PI/2,'suv'],
  ['Grove road',-30,37,PI/2,'sedan'],['Downtown',-34,-334,PI/2,'sedan'],
  ['Marathon freight',-125,-462,PI/2,'semi'],['Conover yard',195,-806,-PI/2,'semi'],
  ['Den overlook',-7,21,.3,'utv'],['Conover trail',194,-825,-PI/2,'utv'],
  ['Wausau inlet',16,-24,0,'boat'],['Wisconsin River',60,-336,0,'boat'],
  ['Eagle River ice',204,-713,0,'boat'],...plowBays,
  ['Last Call turnout',pickup.x,pickup.z,-PI/2,'pickup'],
  ['Lakeside logging',loggingRig.x,loggingRig.z,-PI/2,'semi','logs'],
  ['Rusty Musky west',sleds.x-.55,sleds.z-1.3,PI],['Rusty Musky east',sleds.x+3.4,sleds.z-1.3,PI],
  ['Hatley deer camp',campCenter.x-10,campCenter.z+12,PI,'pickup'],
  ['Hatley blind trail',campCenter.x+10,campCenter.z+12,PI,'atv'],...newBays,
  ['Pine Junction · West of helipad',185,218,0,'ufo'],
  ['Wausau · Fourth St',203.35,-343,0,'viper'],
  ['Wausau · Grand Theater',199.35,-326,PI,'hummer'],...clubBays
];
function vehicle(home,x,z,heading,type='sled',role){
  return {home,type,role,name:vehicles[type].label+' · '+home,x,z,heading,speed:0,pace:0,turn:0,
    slip:0,boost:0,recharge:0,mount:0,travel:0,damage:0,compression:0,braking:false};
}
export function fleet(){
  return bays.map(row=>vehicle(...row));
}

export function nearestVehicle(s,type){
  let nearest=null;
  for(const p of s.sleds)if(p.type===type&&p!==s.sled&&(!nearest||distance(s,p)<distance(s,nearest)))nearest=p;
  return nearest;
}
export function parkedSolids(s){
  // Share parked footprints with collision, sight lines and the scent path.
  s.footprints=new Map();
  for(const p of s.sleds)if(p!==s.sled&&distance(s,p)<150){
    s.footprints.set(p,vehicles[p.type].offsets.map(d=>{
      const x=p.x+sin(p.heading)*d,z=p.z-cos(p.heading)*d;
      return {x,z,y:ground(x,z),r:vehicles[p.type].radius,h:vehicles[p.type].height,sled:p};
    }));
  }
  return [...s.footprints.values()].flat();
}
// Fan propulsion allows the shallow hull to travel on ice and open
// leads. Keep the bow, keel and stern off dry land, decks and docks.
export function boatBlocked(x,z){
  const shore=shoreDistance(x,z);
  return shore> -1.08||onDeck(x,z)||dockDistance(x,z)<1.1||terrainHeight(x,z,shore)>.14;
}
function obstruction(s,x,z,heading,p,ramming=false,altitude=-Infinity,margin=0){
  if(p.type==='train'&&(x<rail.start||x>rail.end||Math.abs(z-rail.z)>.01||heading!==PI/2))return true;
  const f=sin(heading),g=cos(heading);
  const {offsets,radius:width}=vehicles[p.role==='plow'?'plow':p.type];
  const radius=width+margin;
  for(const d of offsets){
    const u=x+f*d,v=z-g*d;
    if(altitude===-Infinity&&insideHall({x:u,z:v}))return true;
    if(altitude===-Infinity&&floats(p)&&boatBlocked(u,v))return true;
    const wall=obstacle(s,u,v,radius+.14,p,ramming,altitude);
    if(wall)return {wall,d};
    if(altitude===-Infinity||altitude<ground(u,v)+3.5){
      const car=contact(s,u,v,radius,p);
      if(car)return {wall:car,d};
    }
  }
}
function fits(s,x,z,heading,p,margin=0){
  return !obstruction(s,x,z,heading,p,false,-Infinity,margin);
}
// Project a glancing hit along the tangent at the touching part of the
// chassis. Escaping a round post can require moving on both axes at once.
function scrape(p,hit,dx,dz,heading,open,dt){
  const step=Math.hypot(dx,dz);
  if(!step)return false;
  function slide(x,z){
    const fraction=Math.hypot(x,z)/step;
    if(fraction<.3)return false; // A nearly head-on hit is still a crash.
    if(open(p.x+x,p.z+z,heading))p.heading=heading;
    else if(!open(p.x+x,p.z+z,p.heading))return false;
    p.x+=x;p.z+=z;p.speed*=exp(-dt*(1+6*(1-fraction)));
    return true;
  }
  const {wall,d}=hit;
  if(!wall||wall===true||wall.w)return slide(dx,0)||slide(0,dz);
  const x=p.x+sin(p.heading)*d,z=p.z-cos(p.heading)*d;
  // Traffic reports a contact point just outside the other vehicle.
  const nx=wall.motorist?wall.x-x-dx:x-wall.x,nz=wall.motorist?wall.z-z-dz:z-wall.z;
  const dot=dx*nx+dz*nz;
  if(dot>=0)return false;
  const inward=dot/(nx*nx+nz*nz);
  return slide(dx-inward*nx,dz-inward*nz);
}
function canSlide(s,v,x,z){
  return (floats(v)||!current(x,z))&&fits(s,x,z,v.heading,v);
}
export function stepImpacts(s,dt){
  slideVehicles(s,dt,canSlide);
}
// Do not move the NPC along its scripted route while the player has
// control. Use a separate chassis so wheel travel cannot corrupt route
// progress, call timing, or a commuter's home coordinates.
function borrow(s,source){
  const {x,z,heading,owner,role}=source;
  const type=role==='plow'?'plow':source.type;
  const p=vehicle(owner,x,z,heading,type,role==='rider'?undefined:role);
  stopShove(s,source);
  source.hidden=source.borrowed=true;
  p.source=source;
  s.sleds.push(p);
  return p;
}
export function returnVehicles(s){
  for(let i=s.sleds.length-1;i>=0;i--){
    const p=s.sleds[i],v=p.source;
    if(!v||p===s.sled||p===s.sled?.flight?.pickup||p===s.waypoint||distance(p,s)<105||distance(v,s)<105)continue;
    if(!trafficClear(s,v.x,v.z,3.5)||s.sleds.some(o=>o!==p&&distance(o,v)<6))continue;
    s.sleds.splice(i,1);
    v.borrowed=false;
    const ready=s.life.units.find(u=>u.vehicle===v&&u.phase==='ready');
    v.hidden=!!ready;
    if(ready)Object.assign(v,ready.station);
    v.speed=v.pace=0;
    s.cx=null;
  }
}
export function vehicleLabel(p){
  if(p.role==='police')return 'Sheriff truck';
  if(p.role==='medic')return 'EMS truck';
  if(p.role==='fire')return 'Fire truck';
  if(p.role==='logs')return 'Logging truck';
  if(p.role==='plow')return 'Snowplow';
  return vehicles[p.type].label;
}
export function takePrompt(p){
  return 'Take wheel · '+vehicleLabel(p);
}
export function clearApproach(s,p,d,from=s){
  for(let t=.3;t<d;t+=.3){
    if(!clearStep(s,from.x+t*(p.x-from.x)/d,from.z+t*(p.z-from.z)/d,.34,p))return false;
  }
  return true;
}
export function nearbyMotorist(s,switching=false){
  if(s.sled?.flight||s.room||!!s.sled!==switching||s.lift||s.vertical||s.stage===2||s.boss||s.dash>s.time)return null;
  let next=null,range=switching?6.5:5.25;
  for(const v of s.motorists){
    if(v.hidden||v.borrowed||v.call?.active&&v.call.issue==='stall')continue;
    const d=distance(s,v);
    if(d<range&&clearApproach(s,v,d)){next=v;range=d;}
  }
  return next;
}
export function takeWheel(s,v){
  const w=s.life.workers.find(w=>w.vehicle===v),u=s.life.units.find(u=>u.vehicle===v);
  const occupied=!!v.route||w?.phase==='driving'||u?.phase==='en route'||u?.phase==='returning';
  const p=borrow(s,v);
  if(occupied){
    const f=sin(v.heading),g=cos(v.heading);
    const side=(s.x-v.x)*g+(s.z-v.z)*f>0?-1:1;
    const x=v.x+side*g*1.65,z=v.z+side*f*1.65;
    const driver=w?.driver??u?.crew[0]??v;
    if(clearStep(s,x,z,.4))s.handoff={x,z,name:driver.name,job:driver.job,heading:v.heading-side*PI/2,at:s.time,coat:w?.driver.coat??u?.service.coat??0x178d9c};
  }
  if(w&&w.phase==='boarding'){w.phase='inside';w.driver.hidden=true;}
  if(u&&u.phase!=='on scene'){
    for(const person of u.crew){person.hidden=true;person.responding=false;}
    u.phase='ready';u.elapsed=0;
  }
  mountSled(s,p);
  return vehicleLabel(p)+' · '+p.home;
}
// A parked vehicle can be selected from the driver's seat across a clear gap.
export function nearbySled(s,switching=false){
  if(s.sled?.flight||s.room||!!s.sled!==switching||s.lift||s.vertical||s.stage===2||s.boss||s.dash>s.time)return null;
  const wanted=jobTarget(s)??s.waypoint;
  let nearest=null,range=Infinity;
  for(const p of s.sleds){
    if(p===s.sled)continue;
    const d=distance(s,p),reach=switching?6.5:Math.max(3.5,vehicles[p.type].tail+1.1);
    if(d>=reach)continue;
    // In a crowded bay, use the view to break close ties. A tracked
    // vehicle still takes priority, even when the camera is behind it.
    const ahead=((p.x-s.x)*sin(s.yaw)-(p.z-s.z)*cos(s.yaw))/Math.max(.01,d);
    const score=d-.45*ahead;
    if(score>=range&&p!==wanted)continue;
    if(clearApproach(s,p,d)){
      if(p===wanted)return p;
      nearest=p;range=score;
    }
  }
  return nearest??(switching?nearbyMotorist(s,true):null);
}
function exitSpot(s,p){
  const f=sin(p.heading),g=cos(p.heading);
  const {radius,offsets,tail}=vehicles[p.type];
  const sideGap=radius+1.07,endGap=Math.max(2.92,tail+.9);
  const spots=[[sideGap,0],[-sideGap,0],[sideGap,-1],[-sideGap,-1],[0,-endGap],[0,endGap],
    [sideGap,1],[-sideGap,1],[radius+.71,0],[-radius-.71,0]];
  // In open leads the pilot can step down into shallow water and wade.
  for(const [side,along] of spots){
    const x=p.x+side*g+along*f,z=p.z+side*f-along*g;
    if(offsets.some(d=>side*side+(along-d)**2<(radius+.66)**2))continue;
    if(!clearStep(s,x,z,.66)||!trafficClear(s,x,z,.66)||(!floats(p)&&current(x,z))||
      overRail(p,x,z)||Math.abs(support(p,x,z)-support(p))>=1.6)continue;
    // Sample the entire exit. A long chassis can straddle a fence that
    // neither the landing point nor a single midpoint probe would catch.
    const steps=Math.ceil(Math.hypot(side,along)/.32);
    let i=1;
    for(;i<steps;i++){
      const u=p.x+(x-p.x)*i/steps,v=p.z+(z-p.z)*i/steps;
      if(!clearStep(s,u,v,.51)||!trafficClear(s,u,v,.51))break;
    }
    if(i===steps)return {x,z};
  }
}
function align(s,p){
  s.x=p.x;s.z=p.z;s.heading=s.yaw=p.heading;s.overpass=p.overpass=deckLevel(p,p.x,p.z);
  s.vx=s.vz=s.pace=s.skid=s.turn=s.stress=0;
  s.aim=s.vision=false;s.cameraSpring=s.path=null;
}
export function mountSled(s,p){
  stopShove(s,p);
  if(s.waypoint===p)s.waypoint=null;
  p.cinematic=p.rear=p.drifting=false;p.lookUntil=0;
  p.from={x:s.x,z:s.z};p.ridden=true;p.firstPerson=false;p.mount=0;
  p.gear=1;p.rut=0;
  p.homePitch=s.pitch;p.checkAt=p.blockedFor=0;p.anchor={x:p.x,z:p.z,heading:p.heading};
  s.sled=p;s.pitch=.21;align(s,p);
}
// Sample the path out, since a ramp lip or a bend in the river can
// cut across an otherwise clear stretch.
function clearRun(s,p,{x,z,heading},direction=1){
  const f=sin(heading)*direction,g=cos(heading)*direction;
  // Inflate each sample by half a step to cover contacts in between.
  const step=.25;
  for(let d=0;d<=3;d+=step){
    const u=x+f*d,v=z-g*d;
    if(rampAt(u,v)||!floats(p)&&current(u,v)||!fits(s,u,v,heading,p,step/2))return false;
  }
  return !!exitSpot(s,{type:p.type,x,z,heading});
}
function recoverySpot(s,p,direction){
  const a=p.anchor;
  if(p.type==='ufo'&&p.flight)return a;
  if((p.flight||distance(p,a)<36)&&clearRun(s,p,a,direction))return a;
  // On a reload the only known position can be the jam itself. Try turning
  // in place first, then search outwards without reaching through walls.
  const origin=p.flight?a:p;
  const angles=[0,PI/4,-PI/4,PI/2,-PI/2,3*PI/4,-3*PI/4,PI];
  function spot(x,z){
    for(const angle of angles){
      const pose={x,z,heading:origin.heading+angle};
      if(clearRun(s,p,pose,direction))return pose;
    }
  }
  const here=spot(origin.x,origin.z);
  if(here)return here;
  const overlap=obstacle(s,origin.x,origin.z,.66,p);
  const rays=angles.map(angle=>({x:-sin(origin.heading+angle),z:cos(origin.heading+angle)}));
  for(let r=1;r<=12;r++)for(const ray of rays){
    if(ray.blocked)continue;
    const x=origin.x+r*ray.x,z=origin.z+r*ray.z;
    const wall=obstacle(s,x,z,.66,p);
    if(wall&&wall!==overlap||(floats(p)?boatBlocked(x,z):current(x,z))){
      ray.blocked=true;continue;
    }
    if(wall)continue;
    const nearby=spot(x,z);
    if(nearby)return nearby;
  }
}
export function recoverSled(s,direction=1){
  const p=s.sled,spot=recoverySpot(s,p,direction);
  if(spot){Object.assign(p,spot);p.anchor=spot;}
  else if(p.flight)Object.assign(p,p.anchor);
  p.flight=null;
  resetSuspension(p);parkRide(p);p.blockedFor=p.compression=p.brakeUntil=0;p.pulse=p.braking=p.drifting=false;
  align(s,p);
  return !!spot;
}
function resetSuspension(p){
  p.bank=p.pitch=p.rut=p.sample=p.nextCrest=0;p.hubs=null;
  p.pitchSpeed=p.rollSpeed=p.springSpeed=p.unloaded=0;
}
function park(p){
  resetSuspension(p);
  parkRide(p);p.mount=p.compression=0;
  if(p.winch)p.winch=null;
  if(p.beacons)p.beacons=false;
  if(p.type==='plow')p.blade=false;
  p.brakeUntil=0;p.pulse=p.braking=p.firstPerson=p.cinematic=p.rear=p.drifting=false;
}

// A sighting can be over deep water or a roof. Until the first safe
// touchdown, the last grounded position is Timber's original ride or paws.
export function hijackUfo(s){
  const {x,y,z}=s.ufo;
  const pickup=s.sled??{x:s.x,z:s.z,heading:s.heading};
  if(s.sled){
    park(s.sled);
    s.pitch=s.sled.homePitch;
  }
  const p=vehicle(capturedHome,x,z,s.yaw,'ufo');
  s.ufo=null;
  s.sleds.push(p);
  mountSled(s,p);
  p.mount=1;
  flightControl(s,p);
  p.flight.pickup=pickup;
  p.flight.y=Math.max(ground(x,z)+4,y-vehicles.ufo.hull);
  s.stuntNotice=null;
}

function returnToPickup(s,p){
  const pickup=p.flight.pickup;
  s.sleds.splice(s.sleds.indexOf(p),1);
  s.sled=null;
  s.pitch=p.homePitch;
  align(s,pickup);
  if(pickup.type){
    mountSled(s,pickup);
    pickup.mount=1;
  }
}

export function dismountSled(s){
  const p=s.sled;
  if(p.flight||p.sinking)return 'Wait for safe ground';
  let spot=exitSpot(s,p);
  if(!spot){recoverSled(s);spot=exitSpot(s,p);}
  if(!spot)return 'No room to hop off · Back up to a clearing';
  park(p);remember(s,'park');
  align(s,p);Object.assign(s,spot);s.pitch=p.homePitch;s.sled=null;
  return vehicleLabel(p)+(p.source?' parked · Returns when you leave':' parked · Find it on the map');
}
export function specialControl(p){
  if(p?.type==='plow')return p.blade?'Raise blade':'Lower blade';
  if(p?.type==='tow'||p?.kit?.winch&&p.pace<=1)return 'Winch';
  if(p?.type==='cruiser')return p.beacons?'Lights off':'Lights on';
}
function winch(s,p){
  if(p.pace>1)return 'Stop the tow truck first';
  const nearby=s.sleds.filter(v=>v!==p&&!v.shove&&!v.burning&&!floats(v)&&v.type!=='train'&&distance(v,p)<14);
  const car=nearby.sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(!car)return 'Park within 14 m of a vehicle';
  const d=distance(p,car);
  if(d<1)return 'Move clear of the vehicle first';
  const x=(p.x-car.x)/d,z=(p.z-car.z)/d;
  for(let i=1;i<d;i+=.4)if(!clearStep(s,car.x+x*i,car.z+z*i,.15,car))return 'Winch blocked · Move to the other side';
  const pull=Math.min(17,Math.max(0,d-vehicles[p.type].radius-vehicles[car.type].radius-1)*2.5);
  if(pull<2)return 'Too close · Leave a little more room';
  startShove(s,car,x*pull,z*pull);
  p.winch={car,until:s.time+1};
  return 'Pulling '+vehicleLabel(car);
}
export function rideAction(s,key){
  const p=s.sled;
  if(key==='boost'&&vehicles[p.type].air&&!p.burning&&!p.wrecked&&!p.sinking)return flightControl(s,p);
  if(p.flight){
    if(p.type==='ufo'&&(key==='shiftUp'||key==='shiftDown'))return adjustHeight(p.flight,key==='shiftUp'?1:-1);
    if(p.type==='ufo'&&key==='brake')p.flight.braking=true;
    if(key==='brake'&&!p.flight.powered)flip(p);
    if(key!=='recover')return;
  }
  if(p.kit?.manual&&(key==='shiftUp'||key==='shiftDown')){
    p.gear=clamp((p.gear??1)+(key==='shiftUp'?1:-1),1,3);
    return;
  }
  if(key==='interact')return dismountSled(s);
  if(p.type==='ufo'&&(key==='view'||key==='cinema'))return;
  if(key==='blade'){
    if(p.type==='plow')return bladeAction(s);
    if(p.type==='tow'||p.kit?.winch)return winch(s,p);
    if(p.type==='cruiser'){p.beacons=!p.beacons;return p.beacons?'Patrol lights on':'Patrol lights off';}
  }
  if(key==='swap'&&!p.sinking){
    const next=nearbySled(s,true);
    if(!next||p.pace>1)return 'Stop beside another vehicle to switch';
    park(p);s.pitch=p.homePitch;remember(s,'switch');
    if(next.owner)return takeWheel(s,next);
    mountSled(s,next);
    return vehicleLabel(next)+' · '+next.home;
  }
  if(key==='boost'&&canBoost(p))p.pulse=true;
  if(key==='view'||key==='cinema'){
    p.firstPerson=key==='view'&&!p.firstPerson;
    p.cinematic=key==='cinema'&&!p.cinematic;
    p.lookUntil=0;s.yaw=p.heading;s.pitch=.21;s.cameraSpring=null;
    if(key==='cinema')return p.cinematic?'Cinematic camera':'Chase camera';
  }
  if(key==='brake'){if(p.pace>3)p.pitch=-.088*Math.sign(p.speed);parkRide(p);s.vx=s.vz=s.skid=s.pace=s.turn=0;p.pulse=false;p.braking=true;p.brakeUntil=s.time+.42;}
  if(key==='recover'){
    s.stuntNotice=null;
    if(p.flight?.pickup){
      returnToPickup(s,p);
      return 'Back at the pickup spot';
    }
    const damaged=p.damage;
    if(!recoverSled(s)&&!damaged)return 'No room to recover · Try backing out';
    p.damage=0;p.burning=0;p.wrecked=false;p.sinking=0;s.stress=0;s.pitch=.21;remember(s,'recover');
    return vehicles[p.type].label+(damaged?' repaired':' recovered');
  }
}

// Grip is lateral response in inverse seconds. Shallow snow, powder and
// polished ice have different acceleration and sideways slide.
const trail={name:'Packed trail',limit:1,traction:1,grip:10};
const ice={name:'Lake ice',limit:1,traction:.76,grip:2.65};
const thin={name:'Thin ice',fragile:true,limit:.22,traction:.42,grip:2};
const snow={name:'Snow',limit:.95,traction:.9,grip:7};
const water={name:'River water',limit:1.16,traction:.92,grip:3.1};
const glide={name:'Lake ice',limit:.96,traction:.84,grip:1.95};
const powder={name:'Deep powder',powder:true,limit:.7,traction:.64,grip:5};
export function surface(s){
  const {x,z}=s;
  if(floats(s.sled))return current(x,z)?water:glide;
  if(x>2150&&(plankGap(x,z)<1.85||Math.abs(x-2909)<42&&Math.abs(z-1150)<42||
    stations.some(p=>Math.abs(p.x-x)<6.1&&Math.abs(p.z-z)<9.2)))return trail;
  if(roadSample(x,z)?.gap<3.6||westonStreet(x,z)||apron(x,z)<0||onDeck(x,z)||dockDistance(x,z)<=0)return trail;
  if(shoreDistance(x,z)<0)return onThinIce(s)?thin:ice;
  if(streetAt(x,z)||plowed(s)||sledDistance(x,z)<trailHalfWidth||trailDistance(x,z)<3.2||northPath(x,z)<3||pathDistance(x,z)<3||
    roadClearance(x,z)<0||runDistance(x,z)<3)return trail;
  return sin(x*.084)+cos(z*.091)>.46?powder:snow;
}
// Pickups have a long wheelbase and a higher road speed. The quad has a
// tighter lock and keeps its acceleration in powder. Share the boost clock.
function handling(p){
  const {limit,traction,grip}=p.surface;
  if(p.type==='viper'){
    const paved=p.surface===trail;
    return {limit:paved?vehicles.viper.speed:limit*.86,traction:traction*(paved?1.39:.74),grip:grip*(paved?1.28:.86)};
  }
  if(p.type==='hummer')return {limit:vehicles.hummer.speed*(p.surface===powder?.83:limit),
    traction:Math.max(1,traction*1.13),grip:grip*1.32};
  if(vehicles[p.type].speed){
    const heavy=['tractor','monster','dozer','train'].includes(p.type);
    return {limit:vehicles[p.type].speed*(heavy?1:limit),traction:heavy?.96:traction,grip:heavy?grip*1.45:grip};
  }
  if(p.type==='plow')return {limit:p.blade?.53:limit*1.07,traction:Math.max(.84,traction),grip:grip*1.14};
  if(p.type==='pickup'){
    const paved=p.surface===trail;
    return {limit:paved?1.38:limit*.91,traction:traction*(paved?.94:.72),grip:grip*.84};
  }
  if(p.type==='suv')return {limit:p.surface===trail?1.25:limit*1.09,traction:Math.max(.8,traction),grip:grip*1.12};
  if(p.type==='sedan')return {limit:p.surface===trail?1.58:limit*.8,traction:traction*(p.surface===trail?1.25:.74),grip:grip*(p.surface===trail?1.23:.77)};
  if(p.type==='semi')return {limit:p.surface===trail?1.14:limit*.67,traction:traction*.6,grip:grip*.79};
  if(p.type==='utv')return {limit:p.surface===powder?1.04:limit*1.01,traction:Math.max(.93,traction)*1.15,grip:grip*1.33};
  if(p.type==='atv')return {limit:p.surface===powder?.94:limit*.92,traction:Math.max(.88,traction)*1.22,grip:grip*1.2};
  return p.surface;
}
function recordTrack(s,p){
  const tracks=s.snowTracks,prev=tracks.at(-1);
  if(!floats(p)){
    // Follow the rear contact patch. A sliding car points across its tracks.
    const spec=vehicles[p.type],rear=p.type==='sled'?0:spec.base;
    const x=p.x-sin(p.heading)*rear,z=p.z+cos(p.heading)*rear;
    const gap=prev?.id===p.home?Math.hypot(x-prev.x,z-prev.z):Infinity;
    if(gap<.41)return;
    const heading=gap<1.6?atan2(x-prev.x,prev.z-z):p.heading+p.slip;
    const width=spec.track*Math.abs(cos(heading-p.heading));
    const skid=p.slide&&p.slide.idle<.32?clamp((Math.abs(p.slip)-.12)*2,0,1):0;
    tracks.push({x,z,heading,width,skid,id:p.home,type:p.type});
    if(tracks.length>640)tracks.shift();
  }
  if(s.time>=p.checkAt){
    p.checkAt=s.time+.55;
    if(p.surface!==thin&&clearRun(s,p,p))p.anchor={x:p.x,z:p.z,heading:p.heading};
  }
}
export function rideStep(s,input,dt){
  const p=s.sled;
  if(p.type==='heli'||p.type==='plane')p.rotor=((p.rotor||0)+dt*21)%(2*PI);
  if(p.flight?.powered){
    const pickup=p.flight.pickup;
    cruise(s,p,input,dt,()=>fits(s,p.x,p.z,p.heading,p,.35)&&exitSpot(s,p));
    // Keep one captured craft in addition to the Pine Junction ship.
    if(pickup&&!p.flight){
      const prior=s.sleds.find(o=>o!==p&&o.home===capturedHome);
      if(prior){
        if(s.waypoint===prior)s.waypoint=s.path=null;
        stopShove(s,prior);
        s.sleds.splice(s.sleds.indexOf(prior),1);
        s.cx=null;
      }
    }
    return;
  }
  if(p.flight){
    const blocked=(x,z,y)=>y===-Infinity&&!floats(p)&&current(x,z)||obstruction(s,x,z,p.heading,p,false,y);
    const glance=(hit,dx,dz,y)=>scrape(p,hit,dx,dz,p.heading,(x,z)=>!blocked(x,z,y),dt);
    fly(s,p,input,dt,blocked,recoverSled,glance);
    return;
  }
  if(p.winch&&s.time>=p.winch.until)p.winch=null;
  if(p.wrecked||p.burning){parkRide(p);p.pulse=false;s.vx=s.vz=s.pace=0;return;}
  const ramp=rampAt(p.x,p.z);
  p.surface=ramp?trail:surface(s);
  if(p.mount<1){
    p.mount=input.reduce?1:Math.min(1,p.mount+dt/.38);
    return;
  }
  // The saucer lifts vertically from a parked position. No wheels or ground drive.
  if(p.type==='ufo')return;
  if(p.surface===thin||p.sinking){
    s.stress=Math.min(1,s.stress+dt*.22);
    if(s.stress===1){
      if(!p.sinking){s.fracture={x:p.x,z:p.z,time:s.time};s.message='Ice gave way · Pulling you out';s.until=s.time+3;}
      p.sinking=(p.sinking||0)+dt;parkRide(p);s.pace=0;
      if(p.sinking>1.75){
        Object.assign(p,p.anchor);align(s,p);p.sinking=0;dent(s,p,1);s.cx=null;
      }
      return;
    }
  }else s.stress=Math.max(0,s.stress-dt*.55);
  const drive=clamp(input.forward||0,-1,1),turn=clamp(input.right||0,-1,1);
  const f=sin(p.heading),g=cos(p.heading),h=support(p);
  const grade=ramp?0:clamp((support(p,s.x+f,s.z-g)-support(p,s.x-f,s.z+g))*.5,-.65,.65);
  const speed=p.speed,angle=p.heading;
  const {limit,traction,grip,power}=drivetrain(p,drive,turn,dt,handling(p));
  const held=input.drift&&!input.brake&&p.type!=='train'&&!vehicles[p.type].air&&!specialControl(p)&&p.surface!==thin;
  const throttle=driftDrive(p,held,drive,turn);
  p.braking=p.drifting||!!input.brake||drive<0&&p.speed>0||s.time<p.brakeUntil;
  if(p.drifting&&p.boost){p.boost=0;p.recharge=rechargeDuration;}
  advanceMotor(p,dt,throttle,!!input.brake,p.pulse&&!p.drifting&&p.surface!==thin,limit*(1-Math.max(0,grade)*.57)*(1-.12*p.damage)*(p.damage>=2&&vehicles[p.type].wheel?.62:1),
    traction*(1-grade*.58)*(p.drifting&&throttle>0?.6:1),power);
  if(p.pulse&&p.boost&&p.surface!==thin)remember(s,'boost');
  p.pulse=false;
  if(p.surface===thin){
    if(p.boost){p.boost=0;p.recharge=rechargeDuration;}
    p.speed=clamp(p.speed,-4,5);p.pace=Math.abs(p.speed);
  }
  const heading=steerRide(p,turn,grip,dt);
  const dx=sin(heading+p.slip)*p.speed*dt,dz=-cos(heading+p.slip)*p.speed*dt;
  const ramming=p.pace>=(vehicles[p.type].ramSpeed??7);
  let hit;
  const open=(x,z,h)=>{
    const deck=rampAt(x,z);
    hit=true;
    if(overRail(p,x,z))return false;
    if(deck&&deck!==ramp&&along(deck,x,z)>1.2&&ground(x,z)>ground(p.x,p.z)+.4)return false;
    if(!floats(p)&&current(x,z))return false;
    hit=obstruction(s,x,z,h,p,ramming);
    return !hit;
  };
  if(open(s.x+dx,s.z+dz,heading)){
    p.x+=dx;p.z+=dz;p.heading=heading;
  }else if(bump(s,hit.wall?.sled??hit.wall?.motorist,dx,dz)){
    // The rebound starts on the next substep.
  }else if(open(s.x+dx,s.z+dz,p.heading)){
    p.x+=dx;p.z+=dz;
  }else if(p.pace){
    const tree=hit.wall?.tree;
    const slid=scrape(p,hit,dx,dz,heading,open,dt);
    if(p.pace>2.5&&(!slid||tree)){
      remember(s,'crash');
      if(!slid)incident(s,p,'crash');
      if(tree)remember(s,'tree');
    }
    if(!slid){
      if(p.pace>13)dent(s,p,1);
      parkRide(p);p.compression=.12;
      if(s.time>s.until){
        s.message='Blocked · '+(drive<0?'Drive forward':'Reverse')+' or '+(p.damage?'Repair':'Recover');
        s.until=s.time+1.6;
      }
    }
  }
  // Don't move a parked driver, or rescue someone simply nosing up to a
  // wall. Only intervene after sustained throttle with no room either way.
  p.blockedFor=!p.pace&&!input.brake&&Math.abs(drive)>=.2?p.blockedFor+dt:0;
  if(p.blockedFor>=1.25){
    p.blockedFor=0;
    // The requested direction already failed. Check the opposite path
    // from the bumper out, including small contacts between chassis samples.
    const direction=Math.sign(drive);
    const trapped=[.05,.15,.3,.5,.8].some(d=>!open(p.x-f*d*direction,p.z+g*d*direction,p.heading));
    if(trapped&&recoverSled(s,direction)){
      quip(s,'freed');
      s.message=vehicles[p.type].label+' freed';s.until=s.time+1.6;
      return;
    }
  }
  // Only damage objects crossed by the accepted move, never a failed
  // steering probe or an anchor search during recovery.
  if(ramming&&(p.x!==s.x||p.z!==s.z)){
    const {radius,offsets}=vehicles[p.type];
    for(const d of offsets)ram(s,p.x+sin(p.heading)*d,p.z-cos(p.heading)*d,radius+.14,p.heading+(p.speed<0?PI:0));
  }
  if(p.type==='plow'&&(p.x!==s.x||p.z!==s.z))plowStep(s,p);
  s.overpass=p.overpass=deckLevel(s,p.x,p.z);
  const rise=ramp?0:support(p)-h;
  suspension(p,speed,p.heading-angle,dt,input.reduce,rise-grade*p.speed*dt);
  p.travel+=p.speed*dt;p.pace=Math.abs(p.speed);
  if(p.slide)measureDrift(p,distance(p,s),dt);
  s.vx=(p.x-s.x)/dt;s.vz=(p.z-s.z)/dt;
  s.x=p.x;s.z=p.z;s.pace=p.pace;s.heading=p.heading;s.turn=p.turn;
  s.skid=Math.abs(p.slip);
  if(p.damage===3&&!p.burning)ignite(s,p);
  if(ramp&&!p.burning&&!vehicles[p.type].air)takeOff(s,p,ramp);
  // At touring speed the groomed loops should stay steerable around
  // bends. Full throttle still lets a sled clear their crests.
  else if(!ramp&&!hit&&(p.speed>=13||sledDistance(p.x,p.z)>=trailHalfWidth))leaveHill(s,p);
  // Rear view is momentary and never changes the direction of steering.
  const rear=!!input.rear;
  if(rear||p.rear||p.firstPerson)s.yaw=p.heading+(rear?PI:0);
  else if(p.cinematic){
    // Travel, not elapsed time, drives the low tracking shot. The camera
    // settles when parked and reduced motion holds a fixed three-quarter view.
    const offset=.69+(input.reduce?0:.39*sin(p.travel*.027));
    const delta=p.heading+offset-s.yaw;
    s.yaw+=atan2(sin(delta),cos(delta))*(input.reduce?1:1-exp(-dt*4.6));
  }else if(p.pace>.1&&s.time>p.lookUntil){
    const delta=p.heading+(p.slide&&p.slide.idle<.32?p.slip*.4:0)-s.yaw;
    s.yaw+=atan2(sin(delta),cos(delta))*(1-exp(-dt*5));
  }
  p.rear=rear;
  if(p.pace>.15&&!p.flight)recordTrack(s,p);
}

// Store only machines Timber moved. Never resume with throttle, momentum or
// an active burst. Old valley saves simply use the original parking bays.
export function parkingPose(p){
  const {x,z,heading}=p.flight?.pickup??(p.flight||p.sinking?p.anchor:p);
  return {x,z,heading};
}
export function saveSleds(s){
  const riding=s.sled?.flight?.pickup??s.sled;
  return s.sleds.filter(p=>p.ridden&&!p.flight?.pickup).map(p=>({
    home:p.home,...parkingPose(p),overpass:p.overpass,riding:riding===p,damage:p.damage,
    wrecked:!!(p.wrecked||p.burning),blade:p.type==='plow'&&s.sled===p?!!p.blade:undefined,recharge:p.boost?rechargeDuration:p.recharge
  }));
}
export function loadSleds(s,records){
  if(!Array.isArray(records)||records.length>bays.length+s.motorists.length+1)return;
  // Trust the authored roster for type and service equipment, never the save.
  const ship=records.find(o=>o?.home===capturedHome);
  if(ship&&[ship.x,ship.z,ship.heading].every(Number.isFinite)&&inBounds(ship.x,ship.z))
    s.sleds.push(vehicle(capturedHome,ship.x,ship.z,ship.heading,'ufo'));
  for(const v of s.motorists){
    const r=records.find(o=>o?.home===v.owner);
    if(!v.borrowed&&r&&[r.x,r.z,r.heading].every(Number.isFinite)&&inBounds(r.x,r.z))borrow(s,v);
  }
  for(const p of s.sleds){
    const r=records.find(v=>v?.home===p.home);
    if(!r||![r.x,r.z,r.heading].every(Number.isFinite)||!inBounds(r.x,r.z))continue;
    if(p.type==='train'&&(r.x<rail.start||r.x>rail.end||Math.abs(r.z-rail.z)>.01||r.heading!==PI/2))continue;
    if(floats(p)&&vehicles[p.type].offsets.some(d=>boatBlocked(r.x+sin(r.heading)*d,r.z-cos(r.heading)*d)))continue;
    p.x=r.x;p.z=r.z;p.heading=r.heading;p.ridden=true;
    if(typeof r.overpass==='boolean')p.overpass=r.overpass;
    p.damage=Number.isInteger(r.damage)?clamp(r.damage,0,3):0;
    if(p.damage===3&&r.wrecked===true)p.wrecked=true;
    p.recharge=Number.isFinite(r.recharge)?clamp(r.recharge,0,rechargeDuration):0;
    if(r.riding===true&&!s.sled&&s.stage!==2&&!s.room&&distance(s,p)<.01){
      mountSled(s,p);p.mount=1;
      if(p.type==='plow')p.blade=r.blade===true;
    }
  }
}

// A pre-fleet save can have Timber, a camp or a snowmobile in a new bay.
// Move the unused newcomer, never a player's saved vehicle or campsite.
export function reconcileBays(s,stream){
  const occupied=[s,s.companion,...s.sleds.filter(p=>p.ridden)];
  if(s.outfit.camp)occupied.push(s.outfit.camp);
  for(const p of s.sleds){
    if(p.ridden)continue;
    const {offsets,radius}=vehicles[p.type];
    const overlaps=(x,z)=>offsets.some(d=>{
      const point={x:x+sin(p.heading)*d,z:z-cos(p.heading)*d};
      return occupied.some(o=>{
        if(o.type){
          const profile=vehicles[o.type];
          return profile.offsets.some(t=>distance(point,{x:o.x+sin(o.heading)*t,z:o.z-cos(o.heading)*t})<radius+profile.radius+.14);
        }
        return distance(point,o)<radius+(o.camp?2.15:.66);
      });
    });
    if(!overlaps(p.x,p.z))continue;
    if(p.type==='train'){
      for(let d=5;d<rail.end-rail.start;d+=5)if(p.x+d<=rail.end&&!overlaps(p.x+d,p.z)){p.x+=d;p.ridden=true;break;}
      occupied.push(p);s.cx=null;continue;
    }
    const local={...s,x:p.x,z:p.z,cx:null};
    stream(local);
    search:for(let r=3;r<=24;r+=2)for(let i=0;i<16;i++){
      const x=p.x+r*cos(i*PI/8),z=p.z+r*sin(i*PI/8);
      if(overlaps(x,z)||!floats(p)&&current(x,z)||!fits(local,x,z,p.heading,p))continue;
      Object.assign(p,{x,z,ridden:true});occupied.push(p);s.cx=null;break search;
    }
  }
}
