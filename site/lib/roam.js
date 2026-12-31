import {homes,countyFixtures,countyStops} from './county-sites.js';
import {garageAt,properties} from './property.js';
import {venueAt,venues,gameRecords} from './games/venues.js';
import {nearbyLots,lotAt} from './metro.js';
import {metroStops} from './metro-plan.js';
import {eastStops} from './east-plan.js';
import {exhibits,rails,roadsideVisit} from './east-sites.js';
import {floorGame,hallSolids,insideHall,resortAction} from './wittenberg.js';
import {support,landingPosts,eastEdge,southEdge,northLimit} from './region.js';
import {loadDetours,saveDetours,detourPrompt,detourStep,helpDetour} from './detours.js';
import {loadGarage,saveGarage} from './garage.js';
import {loadReputation,saveReputation} from './reputation.js';
import {ufoStep,hijackSeconds} from './ufo.js';
import {ghostStep} from './ghosts.js';
import {beginDarts,dartVenue} from './dart-venues.js';
import {dartRecord} from './darts.js';
import {beginFishing,catchLog,fishingSpotAt,fishingSpots} from './ice-fishing.js';
import {downtownRoute,stewart,tourStops} from './downtown.js';
// The valley uses fixed world coordinates in metres. North is -Z.
import {loadOutfit,saveOutfit,collect,closest,atCamp,recover} from './outfit.js';
import {loadEvents,saveEvents,tracking,activeEvent,eventPrompt,eventAction,eventHint,eventStep,
  signalNear,answerSignal} from './events.js';
import {evade} from './combat.js';
import {worksites,workshopHint} from './steam.js';
import {clamp,weapons} from './mechanics.js';
import {createHerds,updateDeer,sighting,ranges} from './deer.js';
import {clearStep,clearSight,reachedStop,route,scentTrail,solid,collisions,nearSolids,alongRay} from './navigation.js';
import {loadField,saveField,fieldGoal,fieldPromptFor,fieldUse,patrolStep,moveInside,damage,threat,
  activeLine,onDuty,lineHint,patrolHint,calm} from './patrol.js';
import {jump,foothold,clearsShape} from './traversal.js';
import {travel,current} from './travel.js';
import {pinAccess} from './gps.js';
import {roadTowns} from './north-roads.js';
import {loadOutings,saveOutings,outingStep,outingPrompt,outingAction,outingHint} from './outings.js';
import {backwater} from './outing-sites.js';
import {loadRumors,saveRumors,nearbyRumor,rumorPrompt,investigate} from './rumors.js';
import {incident,incidentStep,loadIncidents,saveIncidents,ignite} from './incidents.js';
import {westonPosition,westonArrival,westonTour,westonLots,westonEdge,canGreet,greeters} from './weston.js';
import {apron,shops,storefronts,junction} from './junction.js';
import {traffic,residents,driveTraffic,walkTown,walkAroundTraffic,settleTraffic,neighbor,localTip} from './traffic.js';
import {loadStories,saveStories,nearbyStory,storyPrompt,continueStory} from './local-stories.js';
import {loadChatter,saveChatter,talk,chatterStep,quip,sayHi} from './chatter.js';
import {townLife,townStep,saveTown,loadTown} from './town-life.js';
import {roadside,roadsideStep,release,saveRoadside,loadRoadside,callObjective,stalled,restartEngine,smash} from './roadside.js';
import {loadJobs,saveJobs,jobTarget,snowGoal} from './snow-jobs.js';
import {vehicleName} from './fleet.js';
import {pedestrianStep} from './pedestrian-impacts.js';
import {loadStunts} from './stunts.js';
import {nearbyMotorist,takePrompt,takeWheel,hijackUfo,returnVehicles,parkingPose,vehicles,reconcileBays,fleet,saveSleds,loadSleds,nearbySled,mountSled,rideAction,rideStep,stepImpacts,parkedSolids} from './free-ride.js';
import {firstLight,cycle,winterTime,advanceWinter} from './winter.js';
import {cabinsAndRails,lakesideProps,highwayRails} from './waystations.js';
import {roadProps,deerCamp,campCenter} from './roads.js';
import {campBuildings,loadCamp,saveCamp,campGoal,campHint,campPrompt,visitHunter,wakeDale,campStep,currentScene} from './deer-camp.js';
import {loadRoad,saveRoad,roadStep,roadHint,roadPrompt,useRoad} from './highway.js';
import {townProps,musky} from './town-sites.js';
import {stops,stopAt,closed,calling,callGoal,callHint,callStep,callPrompt,callAction,loadCall} from './district.js';
import {trails,forestProps} from './habitats.js';
import {casinoRecord,inCellar,casinoEntrance,enterCasino} from './casino.js';
import {northEdge,towns,lookout,beacon,watersmeet,casinoHall} from './lakeland.js';
import {outpost} from './frontier.js';
import {newTrips,tripStep,tripPrompt,tripInteract,tripHowl,travelTo} from './expeditions.js';
import {woodland,resumeFox,wildlifeStep} from './woodland.js';
import {fieldTargets,newJournal,jobGoal,jobHint,fieldPrompt,fieldAction,fieldHit,
  scentDuration,journalSave,loadJournal,earned} from './journal.js';
import {assist,secondPlate,fixtures,online,repairTarget,repairPrompt,repair,lightBeacon,
  restoreRepairs,instructions} from './relay.js';
import {ground,shoreDistance,places,den,archZ,prison,tower,crystals,radius,distance,
  cellSize,createTile,blocks,cityFixtures,posts,mast,inBounds} from './region.js';
export {ground,shoreDistance,places,den,archZ,prison,tower,ridge,grove,radius,distance,regionAt} from './region.js';

const {sin,cos,hypot,atan2,PI,exp}=Math;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// Keep two whole tiles in reserve in every direction, beyond arm and
// projectile reach. Only an entering row/column needs new placements.
export function streamValley(s){
  const cx=Math.round(s.x/cellSize),cz=Math.round(s.z/cellSize);
  if(s.cx===cx&&s.cz===cz)return;
  const tiles=new Map(),props=[];
  for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
    const key=i+','+j,tile=s.tiles?.get(key)??createTile(i,j);
    tiles.set(key,tile);props.push(...tile.props);
  }
  s.cx=cx;s.cz=cz;s.tiles=tiles;s.props=props;
  // Keep permanent fixtures intersecting the same 5 × 5 streamed window.
  // Include the entire footprint of a building crossing the boundary.
  const reach=2.5*cellSize;
  const nearby=s.structures.filter(o=>Math.abs(o.x-cx*cellSize)<=reach+(o.w??o.r)&&
    Math.abs(o.z-cz*cellSize)<=reach+(o.d??o.r));
  if(Math.abs(3370-s.x)<138&&Math.abs(s.z+1195)<145)nearby.push(...rails);
  for(const b of nearbyLots(cx*cellSize,cz*cellSize,reach)){
    b.y??=ground(b.x,b.z);
    nearby.push(b);
  }
  s.solids=[...props,...s.targets,...nearby,...parkedSolids(s)];
  s.collisionIndex=collisions(s.solids);
}
const restingPitch=.096;
const walker=(x,z)=>({x,z,vx:0,vz:0,heading:0,stride:0,phase:0,pace:0,lift:0,turn:0});
export function startExplore(){
  const targets=[{...prison,r:1.85,h:3.6,weapon:2},{...tower,r:1,h:5.6,weapon:0},
    ...crystals.map(([x,z])=>({x,z,r:.84,h:2.5,weapon:1}))];
  for(const t of targets){
    t.y=ground(t.x,t.z);
    t.broken=false;
  }
  const locks=fixtures(),field=fieldTargets();
  const fixtures3d=[...countyFixtures,...landingPosts,...westonLots,...storefronts,...cabinsAndRails,...forestProps,...townProps,...roadProps,casinoHall,...Object.values(campBuildings)].map(p=>({...p,y:p.rail?0:ground(p.x,p.z)}));
  for(const p of hallSolids)fixtures3d.push({...p,y:ground(p.x,p.z),casino:true});
  for(const p of exhibits)fixtures3d.push({...p,y:ground(p.x,p.z),exhibit:true});
  const arch=[-1,1].map(side=>({x:side*3.65,y:ground(side*3.65,archZ),z:archZ,r:1.92,h:4}));
  const s={...walker(0,22),time:0,yaw:0,pitch:restingPitch,zoom:1,walkView:null,lookUntil:0,aim:false,vision:false,
    stamina:1,tired:false,vertical:0,weapon:2,heat:0,nextShot:0,shots:[],howl:-10,
    properties:{},gameStats:{},rec:null,club:casinoRecord(),casino:null,dartStats:dartRecord(),darts:null,catches:{},fishing:null,stunts:loadStunts(),sleds:fleet(),sled:null,snowTracks:[],message:'',until:0,targets,structures:[...arch,...posts,...blocks,...cityFixtures,mast,...locks,...fixtures3d,...field],waypoint:null,
    animals:woodland(),animalClock:0,book:newJournal(),trips:newTrips(),field,
    traffic:traffic(),residents:residents(),trafficClock:0,
    medallion:0,crossing:[],nextCrossing:0,deer:createHerds(),sightings:new Set(),deerClock:0,fired:-10,sky:{},drift:0,
    locks,aimables:[...targets,...locks,...field],relay:{lake:false,city:false,lit:false},stress:0,skid:0,impact:0,landed:-10,
    stage:0,companion:{...walker(0,-26),heading:PI},trail:[],found:new Set([den.name])};
  roadside(s);townLife(s);loadReputation(s);loadDetours(s);loadChatter(s);loadIncidents(s);
  s.coatSnow=.21;s.wet=0;s.patrolDistance=0;loadField(s);loadOutfit(s);loadEvents(s);loadCall(s);streamValley(s);winterTime(s,firstLight);loadJobs(s);loadStories(s);loadRumors(s);loadCamp(s);loadOutings(s);return s;
}
// Keep the selected field assignment in the save while the wolf needs an escort.
// Explicit map pins and journal routes remain available during the walk home.
const leadingHome=s=>s.stage===2&&(activeLine(s)||onDuty(s)||s.book.track==='story');
export function destination(s){
  if(leadingHome(s))return den;
  if(activeLine(s)||onDuty(s))return fieldGoal(s);
  if(calling(s))return callGoal(s);
  if(s.book.track==='story')return s.stage===3?repairTarget(s):[prison,s.companion,den][s.stage];
  if(s.book.track)return jobGoal(s);
  if(s.waypoint===deerCamp)return campGoal(s);
  if(s.waypoint?.outing==='fish'&&s.outings.fish===3&&distance(s,s.outings.angler)>13)return s.outings.angler;
  if(s.waypoint)return jobTarget(s)??pinAccess(s.waypoint);
  return null;
}
export function travelToTown(s,p){
  const line=activeLine(s);
  if(!travelTo(s,p))return false;
  s.ufo=null;
  s.ghosts=null;
  if(venues.includes(p)){
    s.heading=s.yaw=p.yaw;
  }else if(p===westonArrival){
    s.waypoint=westonTour[0];
    s.heading=s.yaw=PI/2;
  }else if(p===stewart){
    s.waypoint=tourStops[0];
    s.heading=s.yaw=PI/2;
  }else if(p===deerCamp){
    if(currentScene(s))s.waypoint=p;
  }else if(p===watersmeet){
    s.pitch=-.12;
  }else if(line)s.book.track='line';
  s.boss=null;s.pack.command='Follow';
  streamValley(s);winterTime(s,s.minutes);
  // A player may have left a pickup on the arrival spot.
  if(homes.includes(p)||venues.includes(p)||p===westonArrival||p===junction||p===deerCamp||p===watersmeet){
    for(const o of s.stage===3?[s,s.companion]:[s]){
      if(clearStep(s,o.x,o.z))continue;
      for(let i=1;i<=12;i++){
        const x=o.x-i;
        if(clearStep(s,x,o.z)&&Math.abs(x-(o===s?s.companion:s).x)>1.4){o.x=x;break;}
      }
    }
    if(s.stage===3)s.trail=[{x:s.x,z:s.z,lift:0}];
  }
  if(p===watersmeet)s.until=0;
  else note(s,'Arrived · '+p.name);
  return true;
}
export function objective(s){
  if(s.room?.door?.junction)return s.room.door.kind+' · '+s.room.door.service;
  if(s.waypoint?.junction)return 'Visit '+s.waypoint.name;
  if(s.room?.shop)return workshopHint(s,s.room.shop);
  if(s.room)return s.room.mill?s.pack.chapter>1?'Return to the mill entrance':'Find the governor in the tunnel':'Rest by the stove';
  if(leadingHome(s))return 'Lead the wolf back to the den';
  if(activeLine(s))return lineHint(s);
  if(onDuty(s))return patrolHint(s);
  if(calling(s))return callHint(s);
  if(s.book.track&&s.book.track!=='story')return jobHint(s);
  if(s.waypoint?.roadTown)return 'Route to '+s.waypoint.name;
  if(s.waypoint?.outing)return outingHint(s);
  if(tracking(s))return eventHint(s);
  if(fishingSpots.includes(s.waypoint))return 'Ice fishing · '+s.waypoint.lake;
  if(insideHall(s))return 'Ho-Chunk Gaming';
  if(casinoEntrance(s))return inCellar(s)?'The Cellar · Pine Junction':'Aurora Casino';
  if(s.waypoint===watersmeet)return 'Aurora Casino · Watersmeet, MI';
  if(s.waypoint===deerCamp)return campHint(s);
  if(s.waypoint?.tour)return 'Downtown · '+s.waypoint.name;
  if(s.waypoint?.pin&&pinAccess(s.waypoint).access)return 'GPS · '+pinAccess(s.waypoint).name;
  if(s.waypoint?.rumor)return s.waypoint.name+' · '+rumorPrompt(s,s.waypoint);
  if(s.waypoint?.storyId)return s.waypoint.name;
  if(s.waypoint?.signId!=null)return 'Read the sign · '+s.waypoint.name;
  if(s.waypoint?.snowJob)return snowGoal(s);
  if(s.waypoint?.roadside)return callObjective(s.waypoint);
  if(s.waypoint?.patch!=null)return 'Gather '+s.waypoint.name.toLowerCase();
  if(s.waypoint?.camp)return 'Return to your lean-to';
  if(s.waypoint&&s.sleds.includes(s.waypoint))return 'Find the parked '+vehicleName(s.waypoint);
  if(s.waypoint?.buck)return distance(s,s.waypoint)<22?'Walk slowly and face the deer':'Track a deer herd';
  if(s.waypoint?.branch)return roadHint(s);
  if(s.waypoint?.store)return 'Visit '+s.waypoint.name;
  if(s.waypoint?.key)return s.waypoint.town+' · '+s.waypoint.name;
  if(s.waypoint)return 'Explore '+s.waypoint.name;
  if(s.book.track!=='story')return '';
  if(s.stage===3)return instructions(s);
  if(s.stage===1)return 'Approach the white wolf';
  return distance(s,prison)<36?'Melt the ice with a fireball':'Find the lost wolf across the lake';
}
function outdoorAction(s){
  if(s.room||s.lift||s.vertical||s.stage===2||s.boss)return '';
  const event=eventPrompt(s);
  if(event)return event;
  if(s.waypoint?.patch!=null&&distance(s,s.waypoint)<2.8)return 'Gather '+s.waypoint.name.toLowerCase();
  if(atCamp(s))return 'Rest at camp';
  if(signalNear(s))return 'Answer flare';
  if(tracking(s)||s.stage===1&&distance(s,s.companion)<4.8||distance(s,den)<5)return '';
  const p=closest(s,null,2.8);
  return p?'Gather '+p.name.toLowerCase():'';
}
function useOutdoors(s,label){
  if(label==='Rest at camp'){
    recover(s);
    if(s.waypoint?.camp)s.waypoint=s.path=null;
    return 'Rested · Warmth and stamina restored';
  }
  if(label==='Answer flare')return answerSignal(s);
  if(label.startsWith('Gather '))return collect(s,closest(s,null,2.8));
  return eventAction(s,'interact');
}
function note(s,text,duration=2.6){s.message=text;s.until=s.time+duration;}
export function action(s,key){
  if(s.rec||s.casino||s.darts||s.fishing)return;
  if(key===(s.sled?'swap':'take')&&hijackSeconds(s)){
    hijackUfo(s);s.cx=null;streamValley(s);
    note(s,'UFO hijacked · Land to keep it',3);
    return;
  }
  if(s.sled){
    const previous=s.sled,hint=rideAction(s,key);
    if(s.sled!==previous){s.cx=null;streamValley(s);}
    if(hint)note(s,hint,1.8);
    return;
  }
  const command=key==='interact'&&prompt(s);
  if(command==='Garage desk'){
    const site=garageAt(s);
    return s.properties[site.deed]?{store:'garage',name:'Home garage',property:site}:site;
  }
  if(command==='Manage cabin')return s.room.door;
  if(command==='Play games'||command==='Visit fair'||command==='Trade at market'||command==='Meet the club')return venueAt(s);
  if(command==='Say hi'){sayHi(s,greeters);return;}
  if(command&&command===campPrompt(s)){visitHunter(s);return;}
  if(command&&command===detourPrompt(s)){helpDetour(s);return;}
  if(command==='Enter casino'||command&&casinoEntrance(s)&&floorGame(s))return enterCasino(s);
  const visit=command&&roadsideVisit(s);
  if(visit&&command===visit.label){
    if(visit.ride){visit.ride.damage=0;visit.ride.wrecked=false;}
    note(s,visit.text,5);
    return;
  }
  if(command&&command===resortAction(s)){
    if(command==='Enter lobby'){
      s.x=2957;s.z=1152;s.vx=s.vz=0;s.heading=s.yaw=PI/2;s.pitch=.06;s.cameraSpring=null;
      streamValley(s);note(s,'Welcome to Wittenberg');
    }else if(command==='Ask the host'){
      note(s,'Robin · The slots are straight ahead. Follow the gold carpet back to the parking lot.',5);
    }else{
      recover(s);
      if(command==='Get a meal')s.pack.food=1;
      note(s,command==='Get a meal'?'River’s Edge · Warm meal and full stamina':'Village Bar · Water bowl and full stamina');
    }
    return;
  }
  if(command==='Play darts')return beginDarts(s);
  if(command==='Ice fish')return beginFishing(s);
  if(command==='Jump-start engine'){restartEngine(s);s.startedAt=s.time;return;}
  if(key==='take'||command&&command.startsWith('Take wheel')){
    const v=nearbyMotorist(s);
    if(v){
      note(s,takeWheel(s,v),2.2);s.cx=null;streamValley(s);
      return;
    }
    if(key==='take'){
      const p=nearbySled(s);
      if(p){mountSled(s,p);s.cx=null;streamValley(s);s.until=0;}
      return;
    }
  }
  if(command&&command===outingPrompt(s)){note(s,outingAction(s,command),5.8);return;}
  const clue=command&&nearbyRumor(s);
  if(clue&&command===rumorPrompt(s,clue)){
    const line=investigate(s,clue);
    if(line)note(s,line,6);
    return;
  }
  const story=command&&nearbyStory(s);
  if(story&&command===storyPrompt(s,story)){
    const words=continueStory(s,story);
    if(words)note(s,words,6.5);
    return;
  }
  if(command==='Talk'){
    const person=neighbor(s);
    const words=talk(s,person,localTip(s,person));
    if(words)note(s,words,Math.max(5,words.length*.054));
    return;
  }
  const mount=key==='interact'&&nearbySled(s);
  if(mount&&command===vehicles[mount.type].action){
    mountSled(s,mount);s.cx=null;streamValley(s);s.until=0;return;
  }
  if(s.room&&key!=='interact')return;
  if(key==='dodge'){
    const result=evade(s);
    if(result)note(s,result,.72);
  }
  if(key==='jump')jump(s);
  if(key==='weapon'){
    s.weapon=(s.weapon+1)%weapons.length;note(s,weapons[s.weapon].name,1);
  }
  if(key==='vision')s.vision=!s.vision;
  if(key==='howl'){
    if(s.time-s.howl<=2.2){
      // Timber can notice a second tap without extending scent or replaying a mission action.
      if(s.chatter.aside?.key==='howl')quip(s,'howl');
      return;
    }
    s.howl=s.time;
    const encounter=eventAction(s,'howl')||calm(s)||tripHowl(s);
    if(encounter){note(s,encounter,4);return;}
    if(wakeDale(s))return;
    if(s.waypoint?.buck||s.book.track==='album'){
      note(s,'Use Vision to track quietly');return;
    }
    if(lightBeacon(s)){
      if(s.book.track==='story')s.book.track=null;
      note(s,'Wausau relit · Sprint stamina upgraded',5);
      return;
    }
    if(s.stage===3&&destination(s)&&s.pack.command!=='Stay'){
      note(s,'Follow the white wolf');return;
    }
    quip(s,'howl');
    if(s.waypoint||s.book.track)note(s,s.book.track?objective(s):'Tracking '+s.waypoint.name);
  }
  if(key==='interact'){
    const label=outdoorAction(s);
    if(label&&(s.waypoint?.event||s.waypoint?.patch!=null||s.waypoint?.camp)){
      note(s,useOutdoors(s,label),3);return;
    }
    if(callPrompt(s)){
      note(s,callAction(s),4);winterTime(s,s.minutes);return;
    }
    const result=fieldUse(s)||(!s.room&&tripInteract(s));
    if(s.room&&!result)return;
    if(result){
      if(s.room?.door.id==='motel'&&result.startsWith('6 AM'))winterTime(s,s.minutes);
      note(s,result,s.room?.door.junction?5.6:4);return;
    }
    const repaired=repair(s);
    if(repaired){note(s,repaired,4);return;}
    const stop=stopAt(s);
    if(stop){
      const unavailable=closed(s,stop);
      if(unavailable){note(s,unavailable);return;}
      if(stop.store==='warming'||stop===musky){
        recover(s);note(s,'Warmth and stamina restored');
        if(stop===musky&&dartVenue(s))return stop;
        return;
      }
      return stop;
    }
    const command=fieldPrompt(s);
    if(command){
      note(s,fieldAction(s,command),4);
      streamValley(s);winterTime(s,s.minutes);return;
    }
    const road=useRoad(s);
    if(road?.store)return road;
    if(road){note(s,road,4);return;}
    if(s.stage===1&&distance(s,s.companion)<4.8){
      s.stage=2;s.path=null;note(s,'The white wolf is following you');
      s.trail.push({x:s.x,z:s.z,lift:s.lift});
    }else if(s.stage===2&&distance(s,den)<5&&distance(s.companion,den)<9){
      s.stage=3;s.path=null;note(s,'Home together · Pack reunited',5);
    }else if(distance(s,den)<5){
      recover(s);note(s,'Rested at the den');
    }else if(label){
      note(s,useOutdoors(s,label),3);
    }else{
      const deer=sighting(s);
      if(deer){
        if(s.waypoint?.id===deer.id)s.waypoint=null;
        s.sightings.add(deer.id);s.stamina=1;s.tired=false;
        note(s,'Deer observed · '+s.sightings.size+' / '+ranges.length+' herds · Stamina restored');
      }else if(s.book.track||s.waypoint)note(s,objective(s));
    }
  }
}
export function prompt(s){
  if(s.rec||s.casino||s.darts||s.fishing||s.sled?.flight)return '';
  if(s.sled)return vehicles[s.sled.type].cab?'Exit '+vehicleName(s.sled):s.sled.type==='boat'?'Leave boat':'Hop off';
  const machine=nearbySled(s);
  if(machine&&(jobTarget(s)??s.waypoint)===machine)return vehicles[machine.type].action;
  if(s.waypoint?.roadside&&stalled(s)===s.waypoint)return 'Jump-start engine';
  const outing=outingPrompt(s);
  if(outing)return outing;
  const rumor=nearbyRumor(s);
  if(rumor)return rumorPrompt(s,rumor);
  const story=nearbyStory(s);
  if(story&&story===s.waypoint)return storyPrompt(s,story);
  const label=outdoorAction(s);
  if(label&&(s.waypoint?.event||s.waypoint?.patch!=null||s.waypoint?.camp))return label;
  const call=callPrompt(s);
  if(call)return call;
  const local=fieldPromptFor(s);
  if(local||s.room)return local;
  if(s.stage===1&&distance(s,s.companion)<4.8)return 'Befriend wolf';
  const camp=campPrompt(s);
  if(camp)return camp;
  if(casinoEntrance(s)){
    const game=floorGame(s);
    return game?s.club.hand?'Resume game':'Play '+game:'Enter casino';
  }
  const reception=resortAction(s);
  if(reception)return reception;
  const visit=roadsideVisit(s);
  if(visit)return visit.label;
  // Both cornhole courts share an approach with a usable campfire.
  if(garageAt(s))return 'Garage desk';
  const venue=venueAt(s);
  if(venue?.store==='games')return fieldPrompt(s)||'Play games';
  if(venue?.store==='fair')return 'Visit fair';
  if(venue?.store==='market')return 'Trade at market';
  if(venue?.store==='gathering')return 'Meet the club';
  if(dartVenue(s)?.hut)return 'Play darts';
  if(fishingSpotAt(s))return 'Ice fish';
  if(distance(s,den)<5)return s.stage===2&&distance(s.companion,den)<9?'Reunite pack':'Rest';
  const stop=stopAt(s);
  const service=!stop?'':closed(s,stop)?'Check hours':
    stop===musky||stop.store==='warming'?'Warm up':'Visit '+stop.name;
  const motorist=s.time-s.startedAt<.45?null:nearbyMotorist(s);
  return tripPrompt(s)||repairPrompt(s)||service||fieldPrompt(s)||roadPrompt(s)||label||
    (stalled(s)?'Jump-start engine':'')||detourPrompt(s)||(machine?vehicles[machine.type].action:'')||
    (sighting(s)?'Observe deer':'')||(story?.storyId?storyPrompt(s,story):'')||
    (neighbor(s)?'Talk':'')||(canGreet(s)?'Say hi':'')||
    (story?'Read sign':'')||(motorist?takePrompt(motorist):'');
}

function outsideBox(p,o,margin=0){
  o=o.footprint??o;
  const dx=p.x-o.x,dz=p.z-o.z;
  const x=o.w+.63-Math.abs(dx),z=o.d+.63-Math.abs(dz);
  if(x>0&&z>0){
    if(x<z){p.x+=Math.sign(dx||1)*(x+margin);if(p.vx*dx<0)p.vx=0;}
    else{p.z+=Math.sign(dz||1)*(z+margin);if(p.vz*dz<0)p.vz=0;}
    return true;
  }
  return false;
}
function separate(s,p,x,z){
  let hit=false;
  for(const o of nearSolids(s,p.x,p.z)){
    if(!solid(o))continue;
    if(p===s){
      if((s.lift||s.vertical)&&clearsShape(s,o,x,z))continue;
      if(o.smash==='fence'&&!s.lift&&s.pace>8&&hypot(p.x-o.x,p.z-o.z)<o.r+.63){
        smash(s,o,s.heading);s.vx*=.71;s.vz*=.71;continue;
      }
    }else if(p.lift>o.h+.06)continue;
    if(o.w){if(outsideBox(p,o,.0001))hit=true;continue;}
    const dx=p.x-o.x,dz=p.z-o.z,r=.63+o.r;
    if(Math.abs(dx)>=r||Math.abs(dz)>=r)continue;
    const len=hypot(dx,dz);
    if(len>=r)continue;
    const nx=len?dx/len:1,nz=len?dz/len:0;
    hit=true;
    p.x+=nx*(r-len+.0001);p.z+=nz*(r-len+.0001);
    const into=Math.min(0,p.vx*nx+p.vz*nz);
    if(p===s&&o.tree&&into< -3.8&&(!s.shake||s.time-s.shake.time>.85)){
      s.shake={x:o.x,z:o.z,h:o.h,time:s.time};
    }
    p.vx-=into*nx;p.vz-=into*nz;
  }
  return hit;
}
function collide(s,p,x,z){
  // A trunk can push a paw back into a wall we already tested. Recheck
  // the new bucket and, in a tight wedge, keep the clear axis of the step.
  let pass=0;
  while(pass<3&&separate(s,p,x,z))pass++;
  if(pass===3&&!p.lift&&!clearStep(s,p.x,p.z)){
    if(clearStep(s,x,p.z)){p.x=x;p.vx=0;}
    else if(clearStep(s,p.x,z)){p.z=z;p.vz=0;}
    else if(clearStep(s,x,z)){p.x=x;p.z=z;p.vx=p.vz=0;}
  }
  if(s.boss){
    for(const stack of s.boss.stacks){
      if(stack.broken)continue;
      const a=p.x-stack.x,b=p.z-stack.z,d=hypot(a,b);
      if(d<1.08){
        p.x=stack.x+(d?a/d:1)*1.08;p.z=stack.z+(d?b/d:0)*1.08;
      }
    }
    const dx=p.x-s.boss.x,dz=p.z-s.boss.z,r=s.boss.r+.9;
    const d=hypot(dx,dz);
    if(d<r){
      p.x=s.boss.x+(d?dx/d:0)*r;p.z=s.boss.z+(d?dz/d:1)*r;
    }
  }
  if(!inBounds(p.x,p.z)){
    if(p.z<northEdge&&p.x<=radius&&radius-p.x<northEdge-p.z)p.x=radius+.01;
    p.x=clamp(p.x,-radius,eastEdge);p.z=clamp(p.z,northLimit(p.x),southEdge);
    if(s.time>s.until)note(s,'High cliffs · Turn back toward the valley');
  }
}

// Sweep the camera arm and weapon rays against the same solid objects.
// Project each centre onto the horizontal ray, then test vertical clearance.
function obstruction(s,x,y,z,dx,dy,dz,limit,width){
  for(const o of alongRay(s,x,z,x+dx*limit,z+dz*limit)){
    if(!solid(o))continue;
    const rx=o.x-x,rz=o.z-z,along=rx*dx+rz*dz;
    if(o.w){
      // Slab intersection with a building footprint.
      const w=o.w+width,d=o.d+width;
      if((!dx&&Math.abs(rx)>w)||(!dz&&Math.abs(rz)>d))continue;
      const tx=dx?(rx-Math.sign(dx)*w)/dx:-Infinity;
      const tz=dz?(rz-Math.sign(dz)*d)/dz:-Infinity;
      const enter=Math.max(0,tx,tz);
      if(enter<limit&&(!dx||enter<=tx+2*w/Math.abs(dx))&&(!dz||enter<=tz+2*d/Math.abs(dz))
          &&y+dy*enter<o.y+o.h)limit=enter;
      continue;
    }
    const r=(width&&o.tree?Math.max(o.r,o.h*.086):o.r)+width;
    if(along<0||along>limit+r)continue;
    const across=rx*dz-rz*dx;
    if(Math.abs(across)>=r)continue;
    const edge=along-Math.sqrt(r*r-across*across);
    if(edge<0&&width)continue;
    if(y+dy*along<o.y+o.h)limit=Math.min(limit,Math.max(0,edge));
  }
  return limit;
}
export function cameraArm(s,reach){
  const x=-sin(s.yaw),z=cos(s.yaw),y=(s.sled?.flight?.y??support(s))+1.34+
    s.lift-Math.min(.58,s.lift*.32);
  const slope=Math.tan(s.pitch);
  let length=obstruction(s,s.x,y,s.z,x,slope,z,reach,.22);
  for(let t=.5;t<length;t+=.3){
    if(support(s,s.x+x*t,s.z+z*t)+.43>y+t*slope){length=t;break;}
  }
  // A short arm may lift above a rock. A building must stay behind it.
  const wall=length<3.8&&s.structures.some(b=>b.w&&Math.abs(s.x+x*3.8-b.x)<b.w+.23&&Math.abs(s.z+z*3.8-b.z)<b.d+.23);
  // Sweep sideways as well as back so aiming does not see through corners.
  const shoulder=s.aim?obstruction(s,s.x+x*length,y+slope*length,s.z+z*length,z,0,-x,.79,.23):0;
  return {x,z,y,slope,shoulder,length:wall?length:Math.max(3.8,length),rise:Math.max(0,3.8-length)*.69};
}
export function aimAt(s){
  const dx=sin(s.yaw),dz=-cos(s.yaw),y=support(s)+1.29+s.lift;
  // Small angle assist keeps gamepad and touch aim usable across the lake.
  let lock=null,length=s.weapon===0&&earned(s,'river')?50:37;
  for(const t of s.aimables){
    if(t.kind&&!online(s))continue;
    if(t.broken)continue;
    const x=t.x-s.x,z=t.z-s.z,d=x*dx+z*dz;
    if(d<=0||d>length||Math.abs(x*dz-z*dx)>t.r+.069*d)continue;
    lock=t;length=d;
  }
  const p=s.waypoint;
  if(activeEvent(s)&&p.weapon!=null){
    const x=p.x-s.x,z=p.z-s.z,d=x*dx+z*dz;
    if(d>0&&d<length&&Math.abs(x*dz-z*dx)<p.r+.078*d){lock=p;length=d;}
  }
  const enemy=threat(s);
  // A passing patrol must not steal a matching shot at a relay or a
  // story target. Explicitly tracking an enemy restores combat priority.
  const story=lock&&lock.weapon===s.weapon&&(lock.kind||lock.job||lock===s.targets[0]||lock===s.targets[1]);
  if(enemy&&(!story||s.boss||onDuty(s))){
    const x=enemy.x-s.x,z=enemy.z-s.z,d=x*dx+z*dz;
    if(d>.01&&d<length&&Math.abs(x*dz-z*dx)<enemy.r+.085*d){lock=enemy;length=d;}
  }
  // Give scenery a narrower assist cone and preserve mission locks.
  if(!lock)for(const t of s.scenery){
    if(t.broken)continue;
    const x=t.x-s.x,z=t.z-s.z,d=x*dx+z*dz;
    if(d<=0||d>length||Math.abs(x*dz-z*dx)>t.r+.03*d)continue;
    lock=t;length=d;
  }
  const slope=lock?(lock.y+lock.h*.5-y)/length:restingPitch-s.pitch;
  const limit=obstruction(s,s.x,y,s.z,dx,slope,dz,length,0);
  let d=limit;
  for(let i=.4;i<limit;i+=.35){
    if(ground(s.x+i*dx,s.z+i*dz)>=y+i*slope){d=i;break;}
  }
  if(lock&&d<length-lock.r-.025)lock=null;
  return lock?{x:lock.x,y:lock.y+lock.h*.5,z:lock.z,lock}:
    {x:s.x+dx*d,y:y+slope*d,z:s.z+dz*d,lock:null};
}
export function fireExplore(s){
  if(s.rec||s.casino||s.darts||s.fishing||s.sled||s.room||s.nextShot>s.time)return;
  if(s.time-s.fired>1)incident(s,s,'shot');
  s.fired=s.time;
  const end=aimAt(s),type=weapons[s.weapon];
  const y=support(s)+1.26+s.lift;
  const hit=s.time+distance(s,end)/type.speed;
  s.shots.push({x:s.x,y,z:s.z,end,time:s.time,weapon:s.weapon,hit});
  s.heat=Math.min(1,s.heat+type.heat*(s.junction.cooled>0?.48:1)*(earned(s,'hearth')?.7:1));
  s.nextShot=s.time+(s.heat>=1?1.35:type.interval);
}
function impacts(s){
  for(const shot of s.shots){
    if(shot.hit>s.time||shot.done)continue;
    shot.done=true;
    const target=shot.end.lock;
    if(!target){
      const end=shot.end;
      for(const [p,parts] of s.footprints)if(parts.some(o=>distance(o,end)<o.r+.13&&end.y<=o.y+o.h+.1)){
        if(p.wrecked)break;
        p.damage=Math.min(3,p.damage+(shot.weapon===2?2:1));p.ridden=true;
        if(p.damage===3)ignite(s,p);
        note(s,p.burning?'Vehicle fire · Get clear':vehicleName(p)+' · Damage '+p.damage+'/3');
        break;
      }
      continue;
    }
    if(target.broken)continue;
    if(target.smash){
      if(target.smash==='ice'&&shot.weapon!==2)note(s,'Switch to Fireball');
      else smash(s,target,atan2(target.x-shot.x,shot.z-target.z));
      continue;
    }
    if(target.event){
      if(s.waypoint===target){
        const result=target.weapon===shot.weapon?eventAction(s,'shot',target):'Switch to '+weapons[target.weapon].name;
        if(result)note(s,result,3.6);
      }
      continue;
    }
    if(target.type){
      const result=damage(s,target,shot.weapon);
      if(result)note(s,result);
      continue;
    }
    if(shot.weapon!==target.weapon){
      note(s,'Switch to '+weapons[target.weapon].name);
      continue;
    }
    target.broken=true;s.path=null;
    if(target.job){note(s,fieldHit(s,target),4);continue;}
    if(target.kind){
      if(target.kind==='ice')s.fracture={x:target.x,z:target.z,time:s.time};
      note(s,target.kind==='ice'?'Ice melted · Recover the core':'Jam cleared · Find the amber plate');
      continue;
    }
    if(target.weapon===2){s.stage=1;note(s,s.book.track==='story'?'Ice melted · Approach the wolf':'The white wolf is free');}
    if(target.weapon===0)note(s,'Signal station online · Beacons visible');
    if(target.weapon===1)note(s,'Crystal shattered · Stamina restored');
    s.stamina=1;s.tired=false;
  }
  while(s.shots.length&&s.time-s.shots[0].hit>.5)s.shots.shift();
}
function track(p,x,z,dt,face){
  const dx=p.x-x,dz=p.z-z,step=hypot(dx,dz);
  const change=step/dt-p.pace;
  p.pace+=change*(1-exp(-dt*13));
  p.load??=0;p.load+=(clamp(change*.3,-1,1)-p.load)*(1-exp(-dt*9));
  p.stride+=step;
  if(!p.lift||p.perch)p.phase+=step*2*PI/(2.32+2.106*ease((p.pace-5)/4));
  let steering=0;
  if(step>.00001||face!=null){
    const angle=(face??atan2(dx,-dz))-p.heading;
    const delta=clamp(atan2(sin(angle),cos(angle)),-dt*10,dt*10);
    p.heading+=delta;steering=delta/(dt*10);
  }
  p.turn+=(steering-p.turn)*(1-exp(-dt*16));
}
// The ice hollow and den have open clearings. Step out of the ice path
// and come alongside at the den so the two wolves can see each other.
function approach(p,point,dt,face){
  const {x,z}=p,d=distance(p,point);
  if(d>.01){
    const step=Math.min(d,dt*2.85)/d;
    p.x+=(point.x-x)*step;p.z+=(point.z-z)*step;
  }
  p.lift=0;
  track(p,x,z,dt,d<.38?face:null);
}
// After the rescue, prefer a flank beside Timber. On a howl the white
// wolf scouts the first few metres of the scent trail. The second plate
// overrides that behavior while the pack is working on the generator.
function accompany(s,dt){
  const p=s.companion,d=distance(s,p);
  const mode=s.pack.command,helping=assist(s);
  let goal=destination(s);
  if(!helping&&mode==='Stay'){
    track(p,p.x,p.z,dt,atan2(s.x-p.x,p.z-s.z));return;
  }
  if(d>54){
    const near=s.trail[0];
    p.x=near.x;p.z=near.z;p.detour=null;return;
  }
  if(mode==='Track'){
    goal=s.mission??s.deer.reduce((a,b)=>distance(a,s)<distance(b,s)?a:b);
  }
  const scouting=!helping&&goal&&(mode==='Scout'||mode==='Track'||s.time-s.howl<scentDuration(s))&&distance(s,goal)>6;
  let target=helping?secondPlate:null;
  if(scouting){
    if(mode==='Track'){
      if(p.search?.goal!==goal||distance(s,p.search)>2||p.search.until<s.time)
        p.search={goal,x:s.x,z:s.z,until:s.time+.7,points:route(s,s,goal)};
      target=p.search.points[8]??p.search.points.at(-1);
    }else target=scentTrail(s,goal)[5];
  }
  if(!helping&&mode==='Assist'&&s.mission?.enemy&&distance(s,s.mission)<25)target=s.mission;
  if(!target){
    const side=p.side??1,back=s.pace<.3?0:1.3;
    const flank=i=>({x:s.x+cos(s.heading)*i*2-sin(s.heading)*back,
      z:s.z+sin(s.heading)*i*2+cos(s.heading)*back});
    target=flank(side);
    if(!clearStep(s,target.x,target.z,.84)){
      target=flank(-side);
      if(clearStep(s,target.x,target.z,.84))p.side=-side;
      else target=s.trail[0];
    }
  }
  const x=p.x,z=p.z;
  if(distance(p,target)>.14){
    let point=target;
    // Check the immediate corridor before paying for a local path.
    const reach=distance(p,target);
    for(let t=.3;t<Math.min(4,reach);t+=.48){
      if(clearStep(s,p.x+(target.x-p.x)*t/reach,p.z+(target.z-p.z)*t/reach,.55))continue;
      if(!p.detour||p.detour.until<s.time||distance(target,p.detour)>3){
        p.detour={...target,until:s.time+.55,points:route(s,p,target)};
      }
      const points=p.detour.points;
      while(points.length&&distance(p,points[0])<.3)points.shift();
      point=points[0]??s.trail[0];break;
    }
    const gap=distance(p,point),stride=Math.min(gap,dt*(backwater(s,p.x,p.z)?.58:1)*Math.min(14,Math.max(helping?4:scouting?6:2.3,s.pace+d*.88)));
    if(gap>.01){
      p.x+=stride*(point.x-p.x)/gap;p.z+=stride*(point.z-p.z)/gap;
      collide(s,p,x,z);
    }
  }
  const watching=s.deer.find(o=>Math.abs(o.x-p.x)<9&&distance(p,o)<9);
  const look=watching??(scouting?goal:s);
  p.lift=0;
  track(p,x,z,dt,p.pace<.24?atan2(look.x-p.x,p.z-look.z):null);
}
function follow(s,dt){
  const p=s.companion;
  if(s.stage===1){
    const face=atan2(s.x-p.x,p.z-s.z);
    approach(p,{x:prison.x+2.1,z:prison.z+.55},dt,face);
    return;
  }
  if(s.stage===3&&s.pack.command==='Follow'&&s.pace<.25&&distance(s,den)<5&&distance(p,den)<9){
    const side=cos(s.heading)>=0?1:-1;
    const next={x:s.x+side*2.15,z:s.z};
    if(Math.abs(next.x)>4.6)next.x=s.x-side*2.15;
    next.z=clamp(next.z,den.z-4,den.z+2.1);
    approach(p,next,dt,s.heading+Math.sign(s.x-next.x)*.32);
    s.trail.length=1;
    s.trail[0]={x:s.x,z:s.z,lift:0};
    return;
  }
  if(distance(s,s.trail.at(-1))>.62)s.trail.push({x:s.x,z:s.z,lift:s.lift});
  if(s.stage===3){
    while(s.trail.length>5)s.trail.shift();
    accompany(s,dt);return;
  }
  const x=p.x,z=p.z;
  while(s.trail.length>1&&distance(p,s.trail[0])<.65)s.trail.shift();
  const point=s.trail[0],d=distance(point,p);
  const stride=Math.min(d,dt*Math.min(13,Math.max(0,(s.trail.length-3)*1.73)));
  if(stride>0){
    p.x+=(point.x-p.x)*stride/d;p.z+=(point.z-p.z)*stride/d;
  }
  p.lift=stride>0?point.lift:0;
  track(p,x,z,dt);
}
// A held direction should trace a straight line as the camera swings around.
// Subtract only the camera's automatic turns. Manual look still steers Timber.
function walkingYaw(s,input){
  const right=input.right||0,forward=input.forward||0;
  if(!input.followCamera||s.aim||hypot(right,forward)<.1){
    s.walkView=null;
    return s.yaw;
  }
  const angle=atan2(right,forward),view=s.walkView;
  // A fresh key direction uses the current view. Small analog stick changes
  // keep the same frame of reference, even across the +/- pi boundary.
  if(!view||cos(angle-view.angle)<cos(PI/6))s.walkView={angle,turn:0,since:s.time};
  else view.angle=angle;
  return s.yaw-s.walkView.turn;
}
export function revealCrystals(s){
  return s.vision||s.aim||s.time-s.fired<2.5||s.book.track==='story';
}

function followTimber(s,input,dt){
  if(input.looking||input.fire||s.aim)s.lookUntil=s.time+1;
  const view=s.walkView;
  if(!view||s.pace<.4||s.time-view.since<.16||s.time<s.lookUntil||
     s.time-s.fired<.6||s.time<s.dash||s.lift)return;
  const angle=s.heading-s.yaw,limit=dt*(input.reduce?1.6:3.8);
  const turn=clamp(atan2(sin(angle),cos(angle))*(1-exp(-dt*5)),-limit,limit);
  s.yaw+=turn;view.turn+=turn;
  s.pitch+=(restingPitch-s.pitch)*(1-exp(-dt*(input.reduce?1.7:3.2)));
}
// Only the rig follows a speaker. Turning the player or adjusting the
// chase camera here would bend a held walking direction.
function listen(s,dt,reduce){
  if(reduce||s.sled||s.room){s.attention=null;return;}
  const a=s.attention??={yaw:0,pitch:0,wag:0,next:0};
  const quiet=s.pace<1.8&&!s.aim&&!s.vision&&!s.lift&&!s.boss&&s.time-s.howl>1.6;
  if(!quiet)a.target=null;
  else if(s.time>=a.next||a.target&&(a.target.hidden||distance(s,a.target)>5.5)){
    a.next=s.time+.12;
    const speaker=s.time<s.until&&s.message.startsWith(s.chatter.lastPerson+' · ')?
      s.chatter.lastPerson:s.chatter.caption?.who;
    let best=5;
    a.target=null;
    function notice(p,height,familiar,reach=5){
      const dx=p.x-s.x,dz=p.z-s.z;
      if(Math.abs(dx)>reach||Math.abs(dz)>reach||p.hidden||s.falls?.has(p))return;
      const range=hypot(dx,dz),front=dx*sin(s.heading)-dz*cos(s.heading);
      if(range<.35||range>reach||front<-.12*range)return;
      const speaking=speaker&&p.name===speaker;
      const rank=range-(speaking?6:0)-(p===a.last ? .45 : 0);
      if(rank>=best)return;
      const eye=support(s)+1.21,y=ground(p.x,p.z)+height;
      if(!clearSight(s,{x:s.x,y:eye,z:s.z},{x:p.x,y,z:p.z},range))return;
      best=rank;a.target=p;
      a.up=clamp(atan2(y-eye,Math.max(.8,range-.7)),-.48,.33);
      a.pleased=familiar?1:speaking?.68:.26;
    }
    for(const p of s.people)notice(p,1.64,s.reputation.bond[p.name]?.visits===3);
    if(s.stage>=2)notice(s.companion,1,true);
    if(Math.abs(s.x-greeters[0].x)<9)
      for(const [i,p] of greeters.entries())notice(p,[1.7,1.6,.63,.41][i],true);
    // Only watch an animal when no one is talking to us. Keep the same
    // line-of-sight and easing as conversations, without steering the player.
    if(!a.target){
      best=13;
      for(const p of s.deer)if(p.mode!=='flee')notice(p,p.mode==='graze'?.43:1.54,false,13);
    }
    a.last=a.target;
  }
  const angle=a.target?atan2(a.target.x-s.x,s.z-a.target.z)-s.heading:0;
  const blend=1-exp(-dt*7);
  a.yaw+=(clamp(atan2(sin(angle),cos(angle)),-1.04,1.04)-a.yaw)*blend;
  a.pitch+=((a.target?a.up:0)-a.pitch)*blend;
  a.wag+=((a.target?a.pleased:0)-a.wag)*(1-exp(-dt*4));
}
function step(s,input,dt){
  s.time+=dt;
  advanceWinter(s,dt);
  for(const p of s.sleds)if(p!==s.sled&&p.recharge)p.recharge=Math.max(0,p.recharge-dt);
  const dispatch=eventStep(s,dt);
  if(s.room&&s.junction.outage)s.junction.outage=Math.max(0,s.junction.outage-dt);
  if(dispatch)note(s,dispatch,4);
  ufoStep(s,dt,input.reduce);
  ghostStep(s,dt,input.reduce);
  if(s.room){moveInside(s,input,dt);patrolStep(s,dt);return;}
  if(s.sled){
    rideStep(s,input,dt);streamValley(s);
  }else{
    const {x,z,overpass,heading}=s;
    const alert=travel(s,input,dt,walkingYaw(s,input));
    if(alert)note(s,alert,1.65);
    streamValley(s);foothold(s,x,z);collide(s,s,x,z);walkAroundTraffic(s);
    // Keep a reload off the sides of parked vehicles and low roofs.
    if(s.lift||s.vertical)s.lastFooting??={x,z,overpass,heading};
    else s.lastFooting=null;
    track(s,x,z,dt,s.aim||input.fire||s.dash>s.time?s.yaw:null);
    followTimber(s,input,dt);
  }
  stepImpacts(s,dt);
  if(s.stage>=1)follow(s,dt);
  if(input.fire)fireExplore(s);
  impacts(s);updateDeer(s,dt);
  s.animalClock+=dt;
  if(s.animalClock>=1/30){
    const encounter=wildlifeStep(s,s.animalClock);s.animalClock=0;
    if(encounter)note(s,encounter,4);
  }
  s.heat=Math.max(0,s.heat-dt*.37*(s.outfit.coil?1.5:1));
  callStep(s,dt);
  const outing=outingStep(s,dt,input.reduce);
  if(outing)note(s,outing);
  const trip=tripStep(s),activity=patrolStep(s,dt);
  const road=roadStep(s);
  s.trafficClock+=dt;
  if(s.trafficClock>=1/30){
    detourStep(s,s.trafficClock,input.reduce);
    pedestrianStep(s,input.reduce);
    returnVehicles(s);driveTraffic(s,s.trafficClock);walkTown(s,s.trafficClock);roadsideStep(s,s.trafficClock);
    townStep(s,s.trafficClock,release);incidentStep(s,s.trafficClock);chatterStep(s);campStep(s);
    s.trafficClock=0;
  }
  const event=activity||trip||road;
  if(event)note(s,event,3.6);

  if(s.waypoint===watersmeet){
    if(casinoEntrance(s))s.waypoint=s.path=null;
  }else if(s.waypoint===deerCamp){
    if(!currentScene(s)&&distance(s,deerCamp)<5)s.waypoint=s.path=null;
  }else if(s.waypoint?.tour){
    const p=s.waypoint;
    if(reachedStop(s,p,p.tour==='grand'?3.5:6.5)){
      const tour=downtownRoute(s),next=tour.indexOf(p)+1;
      s.waypoint=tour[next]??null;
      s.path=s.gps=null;
      note(s,s.waypoint?p.name+' · '+next+' / '+tour.length:'Grand Theater · Downtown tour complete');
    }
  }else if(s.waypoint?.pin){
    const stop=pinAccess(s.waypoint);
    if(reachedStop(s,stop,stop.access?2:3.5)){
      note(s,'Arrived · '+stop.name);
      s.waypoint=s.path=s.gps=null;
    }
  }else if(s.waypoint&&!fishingSpots.includes(s.waypoint)&&!s.waypoint.outing&&!s.waypoint.junction&&!s.waypoint.rumor&&!s.waypoint.storyId&&s.waypoint.signId==null&&!s.sleds.includes(s.waypoint)&&!s.waypoint.roadside&&!s.waypoint.snowJob&&!s.waypoint.branch&&!s.waypoint.event&&s.waypoint.patch==null&&!s.waypoint.camp&&!s.waypoint.key&&!s.waypoint.buck&&reachedStop(s,s.waypoint,s.waypoint.store?1.9:5)){
    note(s,s.waypoint.hint??'Arrived · '+s.waypoint.name,s.waypoint.hint?5:2.6);s.waypoint=null;
  }
  for(const site of places)if(!s.found.has(site.name)&&distance(site,s)<5){
    s.found.add(site.name);
    note(s,site.name+' · '+s.found.size+' / '+places.length+' places');
  }
}
// Short substeps prevent passing through tree trunks on slow frames.
export function advanceExplore(s,input,seconds){
  if(s.rec||s.casino||s.darts||s.fishing)return;
  if(s.room||s.sled)s.walkView=null;
  const count=Math.ceil(seconds*90);
  for(let i=0;i<count;i++)step(s,input,seconds/count);
  listen(s,seconds,input.reduce);
}
// Save the last grounded position and discoveries. Held controls, airborne
// velocity and active projectiles are deliberately transient.
export function progress(s){
  const {yaw,stage,weapon}=s;
  const footing=s.sled?parkingPose(s.sled):s.lastFooting??s;
  const {x,z,heading}=footing;
  const companion={x:s.companion.x,z:s.companion.z,heading:s.companion.heading};
  // A sign can share the name of a shop. Restore local pins only by ID.
  const waypoint=s.waypoint?.outing||s.waypoint?.storyId||s.waypoint?.signId!=null?undefined:s.waypoint?.name;
  return {x,z,yaw,heading,stage,weapon,companion,minutes:s.minutes,waypoint,tour:s.waypoint?.tour,herd:s.waypoint?.id,found:[...s.found],
    metroVersion:1,overpass:s.sled?s.overpass:footing.overpass,roadTown:s.waypoint?.roadTown||undefined,
    pin:s.waypoint?.pin?{x:s.waypoint.x,z:s.waypoint.z}:undefined,
    detours:saveDetours(s),reputation:saveReputation(s),garage:saveGarage(s),
    properties:properties(s.properties),
    outings:saveOutings(s),rumors:saveRumors(s),junction:saveIncidents(s),gameStats:gameRecords(s.gameStats),club:casinoRecord(s.club),dartStats:dartRecord(s.dartStats),catches:catchLog(s.catches),stunts:loadStunts(s.stunts),stories:saveStories(s),deerCamp:saveCamp(s),chatter:saveChatter(s),town:saveTown(s),works:saveJobs(s),sleds:saveSleds(s),outfit:saveOutfit(s),events:saveEvents(s),roadside:saveRoadside(s),
    highway:saveRoad(s),lastCall:{step:s.lastCall.step,x:s.lastCall.x,tracked:calling(s)},
    targets:s.targets.map(t=>t.broken),trail:s.trail,sightings:[...s.sightings],journal:journalSave(s),field:saveField(s),
    relay:{...s.relay,thawed:s.locks[0].broken,unjammed:s.locks[1].broken}};
}
// A saved position may now be inside a building. Search past shared walls
// and check the full bumper-to-bumper footprint of any saved vehicle.
function clearNewBuildings(scene,p){
  if(p.type==='boat'||p.type==='jetski'||p.type==='train')return;
  if(!countyFixtures.some(o=>Math.abs(p.x-o.x)<o.w+6&&Math.abs(p.z-o.z)<o.d+6)&&p.x<2100&&!lotAt(p.x,p.z,5)&&westonEdge(p.x,p.z)>6&&(p.x< -55||p.x>230||p.z< -382||p.z> -280)&&apron(p.x,p.z)>5&&distance(p,campCenter)>33&&distance(p,watersmeet)>32)return;
  scene={solids:[...scene.solids,...nearbyLots(p.x,p.z,32)]};
  const car=vehicles[p.type];
  function free(x,z){
    if(!car)return clearStep(scene,x,z);
    return car.offsets.every(d=>{
      const u=x+sin(p.heading)*d,v=z-cos(p.heading)*d;
      return !current(u,v)&&clearStep(scene,u,v,car.radius+.14);
    });
  }
  if(free(p.x,p.z))return;
  for(let r=1;r<=24;r++)for(let i=0;i<16;i++){
    const x=p.x+r*cos(i*PI/8),z=p.z+r*sin(i*PI/8);
    if(free(x,z)){p.x=x;p.z=z;return;}
  }
}
export function resumeExplore(data){
  const s=startExplore();
  const onMap=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&inBounds(p.x,p.z);
  if(!onMap(data)||!onMap(data.companion)||
    ![data.yaw,data.heading,data.companion.heading].every(Number.isFinite)||
    ![0,1,2,3].includes(data.stage)||![0,1,2].includes(data.weapon)||
    !Array.isArray(data.found)||!Array.isArray(data.targets)||data.targets.length!==s.targets.length||
    !Array.isArray(data.trail)||data.trail.length>100||(!data.trail.length&&data.stage>=2)||
    !data.trail.every(p=>onMap(p)&&Number.isFinite(p.lift)&&p.lift>=0&&p.lift<40))return s;
  if(!data.metroVersion){
    data={...westonPosition(data),companion:westonPosition(data.companion),
      trail:data.trail.map(westonPosition),pin:westonPosition(data.pin),
      sleds:Array.isArray(data.sleds)?data.sleds.map(westonPosition):data.sleds};
  }
  for(const key of ['x','z','yaw','heading','stage','weapon'])s[key]=data[key];
  if(typeof data.overpass==='boolean')s.overpass=data.overpass;
  for(const key of ['x','z','heading'])s.companion[key]=data.companion[key];
  // Old saves may occupy new buildings or outdoor fixtures. Move each affected
  // wolf and escort point just clear of the nearest wall before streaming.
  s.trail=data.trail.map(p=>({...p}));
  const additions=[...westonLots,...storefronts,...lakesideProps,...forestProps,...townProps.filter(o=>o.z> -280),...roadProps,casinoHall,...Object.values(campBuildings),...highwayRails,lookout,beacon,outpost];
  for(const p of [s,s.companion,...s.trail])for(const o of additions){
    // A rail can border a solid river fixture. Move legacy saves onto
    // the deck, never into the narrow gap between the two structures.
    if(o.deckSide&&Math.abs(p.x-o.x)<o.w+.63&&Math.abs(p.z-o.z)<o.d+.63)
      p.z=o.z+o.deckSide*(o.d+.631);
    else outsideBox(p,o,.001);
  }
  streamValley(s);
  s.club=casinoRecord(data.club);
  s.properties=properties(data.properties);
  s.gameStats=gameRecords(data.gameStats);
  s.dartStats=dartRecord(data.dartStats);
  s.catches=catchLog(data.catches);
  s.waypoint=[...homes,...countyStops,junction,...shops,watersmeet,deerCamp,...fishingSpots,...worksites,...places,...towns,...trails,...stops,...s.sleds].find(p=>p.name===data.waypoint)??null;
  if(data.roadTown===true)s.waypoint=[...roadTowns,...metroStops,...eastStops].find(p=>p.name===data.waypoint)??null;
  if(data.tour)s.waypoint=tourStops.find(p=>p.tour===data.tour)??s.waypoint;
  if(onMap(data.pin))s.waypoint={x:data.pin.x,z:data.pin.z,pin:true,name:'GPS pin'};
  for(const site of places)if(data.found.includes(site.name))s.found.add(site.name);
  s.targets.forEach((t,i)=>t.broken=i===0?s.stage>0:data.targets[i]===true);
  restoreRepairs(s,data.relay);
  loadJournal(s,data.journal);loadField(s,data.field);loadOutfit(s,data.outfit);loadEvents(s,data.events);resumeFox(s);
  if(Array.isArray(data.sightings))s.sightings=new Set(data.sightings.filter(i=>Number.isInteger(i)&&i>=0&&i<ranges.length));
  if(!s.waypoint&&Number.isInteger(data.herd)&&!s.sightings.has(data.herd)){
    s.waypoint=s.deer.find(p=>p.buck&&p.id===data.herd)??null;
  }
  s.stunts=loadStunts(data.stunts);
  loadCall(s,data.lastCall);loadRoad(s,data.highway);
  if(data.sleds?.length){
    loadSleds(s,data.sleds);s.cx=null;
    if(!s.waypoint)s.waypoint=s.sleds.find(p=>p.name===data.waypoint)??null;
  }
  // Resolve a mounted save first, while rider and sled still coincide.
  const scene={solids:s.structures.filter(o=>o.county||o.weston||o.junction||o.casino||o.exhibit||o.deerCamp||o.z< -266&&o.z> -393&&o.x> -65&&o.x<245)};
  for(const p of [s.companion,...s.trail,...s.sleds.filter(p=>p.ridden)])clearNewBuildings(scene,p);
  if(s.sled){s.x=s.sled.x;s.z=s.sled.z;}
  else clearNewBuildings(scene,s);
  loadRoadside(s,data.roadside);
  if(!data.roadside)settleTraffic(s);
  reconcileBays(s,streamValley);streamValley(s);
  winterTime(s,Number.isFinite(data.minutes)&&data.minutes>=0&&data.minutes<cycle?data.minutes:firstLight);
  loadJobs(s,data.works);loadTown(s,data.town);loadChatter(s,data.chatter);loadIncidents(s,data.junction);loadStories(s,data.stories);loadRumors(s,data.rumors);loadCamp(s,data.deerCamp);
  if(s.book.track)s.waypoint=null;
  loadOutings(s,data.outings);loadReputation(s,data.reputation);loadGarage(s,data.garage);loadDetours(s,data.detours);
  return s;
}
