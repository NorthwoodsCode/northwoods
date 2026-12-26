// Public streets and short local journeys. Coordinates are in metres. The
// highway circuits keep their existing IDs and independent roadside saves.
import {distance} from './region.js';
import {vehicles} from './fleet.js';
import {blackout} from './town-sites.js';

export const drivers=[
  ['Ed Falk','Ice guide'],['Noah Lai','Sled guide'],['Ruth Avery','County operator'],
  ['Del Chen','Accountant'],['Dale Roe','Log hauler'],['Fran Yang','Dairy farmer'],
  ['Reed Dunn','Trail warden'],['Emil Fox','Mill driver'],['Liz Bell','Weston operator'],['Nate Wood','Forester'],
  ['Lena Hall','Print shop owner'],['Miles Lee','Coach'],['Gail Page','Librarian'],['Jon Clark','Nurse']
];
export const neighbors=[
  ['Mara Pike','Angler'],['Cal Gray','Fishing guide'],['Ida West','Host'],['Jo Lam','Server'],
  ['Vic Hall','Cook'],['Kay Cole','Trader'],['Min Park','Florist'],['Luz Hill','Mechanic']
];
// Four residents per neighborhood. Stagger the walking routes, shifts and
// destinations so coworkers on the same street are not moving in lockstep.
const districts=[
  ['Pine Junction',216,194.45,347,'Joey North|Porter,Iris Lake|Teller,Moe Hill|Pilot,Rae Winter|Clerk','Try the airstrip across the street. The freight spur is just past it.'],
  ['Black spruce',-19,12,4,'June Ash|Ranger,Theo Brooks|Surveyor,Nell Moss|Trail guide,Bo Fox|Groomer','Try the orange plow west of the den. Lower the blade and follow the poles.'],
  ['Wausau',113,-362,174,'Lee Snow|Baker,Tina Lo|Nurse,Phil Berg|Barber,Luis Marin|Courier','The warming house sits just north of the rink.'],
  ['Rusty Musky',194,-109,249,'Ana Dale|Chef,Max Reed|Fisher,Tim Lee|Innkeeper,Rosa Hill|Server','The transformer is east of the club. Follow the power line.'],
  ['Rhinelander',164,-574,193,'Sol Page|Welder,Sam Lou|Librarian,Dee Lake|Artist,Ivy Cobb|Guide','Look for claw marks near the foundry.'],
  ['Eagle River',222,-685,250,'Wes Lin|Ice carver,Ada Wolf|Skater,Mo Boyd|Outfitter,Vera Kay|Clerk','Airboats glide right over the weak ice. Look west of town.'],
  ['Boulder Junction',102,-867,129,'Kim Birch|Tracker,Eli Hart|Carpenter,Bea Reed|Teacher,Oli King|Medic','Watch for paw prints in the woods.'],
  ['Conover',198,-825,219,'Ari Vale|Rail worker,Mel Lane|Engineer,Zoe Tran|Dispatcher,Cam Day|Driver','The semi is at the yard south of here. Take the turns wide.'],
  ['Weston',1066,1209,1148,'Tess Gray|Teacher,Owen Fox|Barista,Aria Dean|Student,Sam Park|Lifeguard','Head east on Schofield Avenue, then south on Von Kanel Street for Annabelle Court.'],
  ['Land O’ Lakes',236,-939,263,'Gus Oak|Keeper,Kit Song|Pilot,Joy Cruz|Photographer,Al Roy|Technician','The beacon is easier to spot after dark.']
];
const coats=[0xdb6442,0x168a87,0x3663a0,0xce9332,0x783e7c,0x528556];
export function neighborhoodWalks(){
  return districts.flatMap(([area,x,z,end,roster,tip],i)=>roster.split(',').map((entry,k)=>{
    const [name,job]=entry.split('|'),u=x+k*2,v=end-(3-k)*1.8,side=k-1.5;
    // Keep the two busy sidewalks outside the commuter lanes.
    const curb=z+(area==='Rusty Musky'?[-.9,-1.35,1.35,1.45][k]:0);
    const walk=offset=>area==='Weston'?z+[-6,-5.6,5.6,6][k]:area==='Wausau'?z+[-5.24,-4.53,3.83,4.11][k]:curb+side*offset;
    const path=[[u,walk(.61)],[(u+v)/2,walk(.53)],[v,walk(.75)]];
    if(k%2)path.reverse();
    return {area,name,job,tip,coat:coats[(i+k)%coats.length],open:[5,7,9,12][k],close:[14,18,20,23][k],
      path,shop:i===2?'club':null,x:path[0][0],z:path[0][1],stride:0,yaw:0,
      speed:1.02+.17*((i+k)%4),index:1,dir:1,wait:k*.53,hidden:true};
  }));
}

// Home, workplace and a lunch stop along a clear street. Each driver walks
// between the curb and the door, then returns to their own vehicle.
const commutes=[
  ['Rose Novak','Baker','sedan',-364,5.5,14,'Bakery','Market',[[120,120,-366],[169,169,-366.3],[143,143,-365]]],
  ['Ben Vang','Mechanic','suv',-382,7,17,'Garage','Diner',[[177,181,-379.7],[122,122,-378],[146,146,-379]]],
  ['Joan Park','Cook','pickup',-109,6,21,'Rusty Musky','Bait stand',[[240,240,-113.2],[186,186,-111.65],[216,216,-113.8]]],
  ['Pat Diaz','Clerk','sedan',-359.5,8,18,'Badger Stop','Warming house',[[200,204,-350],[147,146,-331],[172,171.5,-348.5]]],
  ['Lou Beck','Farmhand','suv',-459,5,16,'Dairy','Farm stand',[[-202,-202,-465],[-115,-115,-464.8],[-133,-133,-467.2]]]
];
// Each run is a reserved shoulder leading to an existing incident. Crews
// stage out of the travel lane, leaving the stranded vehicle accessible.
const dispatch=[
  ['angler','medic',-21.5,-13,-21.5,-34,'Ali Shah','Walt Lake'],
  ['county','fire',58,-389.8,77.6,-389.8,'Eva Chen','Ray Ross'],
  ['timber','police',-132,-449.02,-160,-449.02,'Ben Holt','Li Wei'],
  ['trailhead','medic',283,-217,324,-217,'Tara Finn','Jo Sung'],
  ['weston','fire',236.9,-278,236.9,-323.8,'Evan Cole','Pia Diaz'],
  ['marathon','police',-74,-316,-74,-344.25,'Ava Hart','Jay Moon']
];
export const services={
  medic:{name:'EMS',job:'Paramedic',coat:0x0f817f,paint:0xe0ecf1,light:0xff353a,task:'Checking on the driver'},
  police:{name:'Sheriff',job:'Deputy',coat:0x284871,paint:0x192e48,light:0x329dff,task:'Securing the road'},
  fire:{name:'Fire',job:'Firefighter',coat:0xf3aa33,paint:0xc63523,light:0xff402c,task:'Clearing the ice'}
};
function person(name,job,coat){
  return {name,job,coat,x:0,z:0,yaw:0,stride:0,hidden:true};
}
function car(type,role,x,z){
  return {type,role,x,z,travel:0,heading:Math.PI/2,turn:0,slip:0,pace:0,speed:0,
    compression:0,braking:false,mount:1};
}
export function townLife(s){
  const cars=[],people=[...s.residents];
  const workers=commutes.map(([name,job,type,z,open,close,business,store,stops],i)=>{
    const driver=person(name,job,coats[i]),vehicle=car(type,'local',stops[0][0],z);
    cars.push(vehicle);people.push(driver);
    return {driver,vehicle,open,close,stops,places:['Home',business,store],stop:0,phase:'inside'};
  });
  const units=dispatch.map(([id,role,x,z,u,v,...names])=>{
    const service=services[role],crew=names.map(n=>person(n,service.job,service.coat));
    const vehicle=car('pickup',role,x,z);
    vehicle.hidden=true;
    const call=s.calls.find(c=>c.roadside===id);
    cars.push(vehicle);people.push(...crew);
    return {call,vehicle,crew,station:{x,z},stop:{x:u,z:v},service,phase:'ready',elapsed:0};
  });
  // Stable identities tie borrowed vehicles to the original routes, even
  // when several drivers share a body style or a dispatch department.
  for(const p of s.traffic)p.owner=p.name;
  for(const w of workers)w.vehicle.owner=w.driver.name;
  for(const u of units)u.vehicle.owner=u.service.name+' · '+u.crew[0].name;
  s.motorists=[...s.traffic,...cars];
  s.people=people;
  s.life={workers,units};
}
function walk(p,x,z,dt){
  const dx=x-p.x,dz=z-p.z,gap=Math.hypot(dx,dz),move=Math.min(gap,dt*1.65);
  p.moving=gap>.02;p.hidden=false;
  if(p.moving){
    p.yaw=Math.atan2(dx,dz);p.stride+=move*5.1;p.x+=dx*move/gap;p.z+=dz*move/gap;
  }
  return !p.moving;
}
function clearLane(s,v,x,z){
  const reach=s.sled?vehicles[s.sled.type].tail+3:3.65;
  if(s.outfit.camp&&Math.hypot(s.outfit.camp.x-x,s.outfit.camp.z-z)<3.5)return false;
  if(Math.hypot(s.x-x,s.z-z)<reach)return false;
  // Yield before entering a cross street. Waiting until the driver's
  // actual bumper gets here can strand a commuter across the exit.
  if(v.role==='local'&&s.sled&&!s.sled.flight&&Math.abs(Math.cos(s.heading))>.7){
    const ahead=Math.min(11,Math.max(0,s.sled.speed*.85));
    if(Math.hypot(s.x+ahead*Math.sin(s.heading)-x,s.z-ahead*Math.cos(s.heading)-z)<reach)return false;
  }
  for(const p of s.sleds){
    if(p===s.sled||Math.abs(p.x-x)>7||Math.abs(p.z-z)>7)continue;
    // Use the length along the lane and the width across it. Parallel
    // parked trucks should leave the adjacent lane open.
    const f=Math.sin(v.heading),g=Math.cos(v.heading);
    const a=vehicles[p.type],b=vehicles[v.type];
    const angle=p.heading-v.heading;
    if(Math.abs((p.x-x)*g+(p.z-z)*f)>b.radius+a.radius+.18+Math.abs(Math.sin(angle))*(a.tail-a.radius))continue;
    if(Math.abs((p.x-x)*f-(p.z-z)*g)<a.tail+b.tail+.5)return false;
  }
  for(const p of s.motorists)if(p!==v&&!p.hidden&&Math.hypot(p.x-x,p.z-z)<2.35)return false;
  if(v.role==='local'&&s.residents.some(p=>!p.hidden&&Math.abs(p.z-z)<1.5&&Math.abs(p.x-x)<3.3))return false;
  return !s.crossing.some(p=>Math.hypot(p.x-x,p.z-z)<3);
}
function drive(s,v,x,z,dt,limit){
  const dx=x-v.x,dz=z-v.z,gap=Math.hypot(dx,dz);
  if(gap<.02){v.x=x;v.z=z;v.pace=v.speed=0;v.braking=false;return true;}
  v.heading=Math.atan2(dx,-dz);
  const speed=Math.min(limit*(1-.35*s.sky.storm),v.speed+4*dt,Math.sqrt(gap*10));
  const d=Math.min(gap,speed*dt),u=v.x+dx*d/gap,w=v.z+dz*d/gap;
  const blocked=!clearLane(s,v,u,w);
  v.braking=blocked||v.speed>speed;v.pace=v.speed=blocked?0:speed;
  if(!blocked){v.x=u;v.z=w;v.travel+=d;}
  return false;
}
function commute(s,w,dt){
  const {vehicle:v,driver:p,open,close,stops}=w,h=s.minutes%1440/60;
  const lunch=(open+close)/2;
  const home=h<open||h>=close||s.sky.storm>.8||(w.places[1]==='Rusty Musky'&&blackout(s));
  const goal=home?0:h>=lunch&&h<lunch+1.25?2:1;
  const [park,doorX,doorZ]=stops[w.stop];
  const curb=v.z+Math.sign(doorZ-v.z)*1.68;
  if(v.hidden){
    if(!clearLane(s,v,v.x,v.z))return;
    v.hidden=false;
  }
  if(w.phase==='inside'){
    if(w.stop===goal)return;
    p.x=doorX;p.z=doorZ;p.hidden=false;w.phase='boarding';
  }
  p.tip=w.stop===2?'Lunch at '+w.places[2]+', then back to '+w.places[1]+'.':
    'My shift at '+w.places[1]+' starts at '+Math.floor(open)+(open%1?':30.':':00.');
  if(w.phase==='boarding'){
    if(!walk(p,park,curb,dt))return;
    p.hidden=true;w.phase='driving';
  }
  if(w.phase==='driving'){
    if(!drive(s,v,stops[goal][0],v.z,dt,8))return;
    w.stop=goal;w.phase='arriving';p.x=v.x;p.z=v.z+Math.sign(stops[goal][2]-v.z)*1.68;
    return;
  }
  if(w.phase==='arriving'){
    if(walk(p,doorX,doorZ,dt)){w.phase='visiting';w.wait=13;}
  }else if(w.phase==='visiting'){
    if(distance(s,p)<2.2&&w.stop===goal){p.yaw=Math.atan2(s.x-p.x,s.z-p.z);return;}
    if((w.wait-=dt)<=0||w.stop!==goal){w.phase='inside';p.hidden=true;}
  }
}
// Walk along the sides of the truck to the front bumper before crossing
// toward the stranded driver. Use the same path in reverse to reboard.
function crewPath(u,i){
  const {vehicle:v,call}=u,f=Math.sin(v.heading),g=Math.cos(v.heading);
  const side=(i?1:-1)*1.43,x=v.x+side*g,z=v.z+side*f;
  const along=(call.x-v.x)*f-(call.z-v.z)*g;
  const across=(call.x-v.x)*g+(call.z-v.z)*f;
  const ahead=Math.max(3.2,along-(side*across>0?2.1:3.6));
  const lateral=across*(side*across>0?.68:.18);
  return [[x,z],[x+f*3.2,z-g*3.2],[v.x+ahead*f+lateral*g,v.z-ahead*g+lateral*f]];
}
function disembark(u,arrived=false){
  u.phase='on scene';
  for(const [i,p] of u.crew.entries()){
    p.path=crewPath(u,i);p.index=arrived?2:0;
    [p.x,p.z]=p.path[p.index];
    p.hidden=false;p.responding=true;p.tip=u.service.task+' · '+u.call.hint;
  }
}
function respond(s,u,dt,resolve){
  const {call,station,stop,vehicle:v,crew}=u;
  if(u.phase==='ready'){
    if(!call.active||!clearLane(s,v,station.x,station.z))return;
    u.phase='en route';v.hidden=false;
  }
  if(!call.active&&(u.phase==='on scene'||u.phase==='en route')){
    u.phase=u.phase==='on scene'?'boarding':'returning';
    for(const p of crew){p.responding=false;if(p.index>0)p.index--;}
  }
  if(u.phase==='en route'){
    if(!drive(s,v,stop.x,stop.z,dt,12))return;
    disembark(u);
  }
  if(u.phase==='on scene'||u.phase==='boarding'){
    let arrived=true;
    for(const p of crew){
      const back=u.phase==='boarding';
      const [x,z]=p.path[p.index];
      if(!walk(p,x,z,dt))arrived=false;
      else if(p.index!==(back?0:2)){
        p.index+=back?-1:1;arrived=false;
      }else p.yaw=Math.atan2(call.x-p.x,call.z-p.z);
    }
    if(!arrived)return;
    if(u.phase==='boarding'){
      for(const p of crew)p.hidden=true;
      u.phase='returning';
    }else if(s.waypoint!==call&&(u.elapsed+=dt)>=45)resolve(s,call,false);
  }
  if(u.phase==='returning'&&drive(s,v,station.x,station.z,dt,10)){
    v.hidden=true;u.phase='ready';u.elapsed=0;
  }
}
export function townStep(s,dt,resolve){
  for(const w of s.life.workers)if(!w.vehicle.borrowed&&!w.vehicle.shove&&!s.falls?.has(w.driver))commute(s,w,dt);
  for(const u of s.life.units){
    if(u.vehicle.shove||u.crew.some(p=>s.falls?.has(p)))continue;
    if(!u.vehicle.borrowed)respond(s,u,dt,resolve);
    else if(u.phase==='on scene'){
      // The crew can finish the job while Timber has the truck.
      if(!u.call.active){
        for(const p of u.crew){p.hidden=true;p.responding=false;}
        u.phase='ready';u.elapsed=0;
      }else if(s.waypoint!==u.call&&(u.elapsed+=dt)>=45)resolve(s,u.call,false);
    }
  }
}

// Keep save data on authored paths. Walking animations restart at the
// curb or the door. Never infer a new incident from a saved responder.
export function saveTown(s){
  return {
    workers:Object.fromEntries(s.life.workers.map(({driver,vehicle,stop,phase,wait})=>
      [driver.name,{stop,phase,x:vehicle.shove?.x??vehicle.x,west:vehicle.heading<0,wait}])),
    calls:Object.fromEntries(s.life.units.filter(u=>u.call.active&&u.phase!=='ready').map(u=>
      [u.call.roadside,{travel:distance(u.station,u.vehicle.shove??u.vehicle),onScene:u.phase==='on scene',elapsed:u.elapsed}]))
  };
}
export function loadTown(s,data){
  for(const w of s.life.workers){
    const {vehicle:v,driver:p,stops}=w,row=data?.workers?.[p.name];
    if(Number.isInteger(row?.stop)&&stops[row.stop]){
      w.stop=row.stop;
      const [park,x,z]=stops[w.stop];
      v.x=park;v.heading=(row.west===true?-1:1)*Math.PI/2;
      const xs=stops.map(a=>a[0]);
      if(row.phase==='driving'&&Number.isFinite(row.x)&&row.x>=Math.min(...xs)&&row.x<=Math.max(...xs)){
        w.phase='driving';v.x=row.x;
      }else if(row.phase==='visiting'||row.phase==='arriving'){
        w.phase='visiting';p.x=x;p.z=z;p.hidden=false;
        w.wait=Number.isFinite(row.wait)?Math.max(0,Math.min(13,row.wait)):13;
      }
    }
    v.hidden=v.borrowed||!clearLane(s,v,v.x,v.z);
    if(v.hidden&&w.phase==='visiting'){p.hidden=true;w.phase='inside';}
  }
  for(const u of s.life.units){
    const {vehicle:v,station,stop,call}=u,row=data?.calls?.[call.roadside];
    if(!call.active||!Number.isFinite(row?.travel))continue;
    const length=distance(station,stop),t=Math.min(1,Math.max(0,row.travel/length));
    v.heading=Math.atan2(stop.x-station.x,station.z-stop.z);
    const x=station.x+(stop.x-station.x)*t,z=station.z+(stop.z-station.z)*t;
    if(Number.isFinite(row.elapsed))u.elapsed=Math.max(0,Math.min(45,row.elapsed));
    if(v.borrowed){
      if(row.onScene===true&&t===1){v.x=x;v.z=z;disembark(u,true);}
      continue;
    }
    if(!clearLane(s,v,x,z))continue;
    v.x=x;v.z=z;v.hidden=false;u.phase='en route';
    if(row.onScene===true&&t===1)disembark(u,true);
  }
}
