import {picnic} from './county-sites.js';
import {drawMetroMap,metroPin,metroDestinations,drawEastMap,eastPin,eastDestinations,inEast} from './metro-map.js';
import {detourHint} from './detours.js';
import {paintCSS} from './garage.js';
import {sketch} from './field-sketches.js';
import {outingGoal,recorded,riverPhoto,riverAnimal} from './outings.js';
import {tales,river} from './outing-sites.js';
import {westonArrival} from './weston.js';
import {photoRumor} from './rumors.js';
import {driftLabel} from './drift.js';
import {deerCamp} from './roads.js';
import {gameView} from './games/view.js';
import {gameGuide} from './games/catalog.js';
import {beginGame,venueAt,gameLock} from './games/venues.js';
import {dartsView} from './darts-view.js';
import {beginDarts,dartVenue} from './dart-venues.js';
import {fishingView} from './fishing-view.js';
import {neighbor} from './traffic.js';
import {serviceDesk} from './service-desk.js';
import {weaponWheel} from './weapon-wheel.js';
import {explorePointers} from './explore-pointers.js';
import {mapPin,gpsGuide} from './gps.js';
import {guidance,routeMetres} from './directions.js';
import {hoverMin,hoverMax} from './airfield.js';
import {hijackSeconds} from './ufo.js';
import {ridingTrail} from './sled-trails.js';
import {vehicles,specialControl,nearestVehicle,nearbySled,nearbyMotorist,vehicleLabel} from './free-ride.js';
import {activeEvent,eventClock,current,valveOpen} from './events.js';
import {warning,opponent} from './combat.js';
import {townMenu,fishingGuide} from './town-menu.js';
import {fieldGuide} from './field-guide.js';
import {activeLine} from './patrol.js';
import {lineStops} from './frontier.js';
import {clamp,weapons} from './mechanics.js';
import {startExplore,progress,resumeExplore,action,advanceExplore,fireExplore,distance,places,destination,objective,
  prompt,regionAt,den,ground,travelToTown,streamValley} from './roam.js';
import {boostDuration,rechargeDuration,canBoost} from './snowmobile.js';
import {onThinIce} from './travel.js';
import {nearestHerd,ranges} from './deer.js';
import {restoredCount} from './relay.js';
import {roadTowns,roadSample} from './north-roads.js';
import {mapLayer,drawMap,drawTowns,drawRoadMap,roadMapPin} from './atlas.js';
import {minimapControls} from './minimap.js';
import {canWait,clockText,forecast,waitUntil,winterTime} from './winter.js';
import {seasons} from './seasons.js';
import {dial} from './almanac.js';
import {trails,bonusSpecies} from './habitats.js';
import {jobs,photoCount,earned,jobHint,species,badges,denStyle,changeDen,subjectName,logPhoto} from './journal.js';
import {northRoute} from './waystations.js';
import {casinoView} from './casino-view.js';
import {floorGame,hallHint} from './wittenberg.js';
import {towns,townFor,watersmeet} from './lakeland.js';
import {completed,finished,tripHint,canTravel,northernPhoto} from './expeditions.js';

const {sin,PI,hypot}=Math;
const $=id=>document.getElementById(id);
function text(node,value){if(node.textContent!==value)node.textContent=value;}
export function explorer({exit,save,inviteFeedback,audio}){
  const section=$('explore'),stick=$('stick'),keys=new Set(),fire=new Set();
  let mapping=false,photoNote='',lastSubject=null;
  let lastSave='';
  let s,base,nextSave=0,ready=false,paused=false,photo=false,drag,padButtons=[],capture=false;
  let lastWidth,lastHeight,mapTime=-1,mapState;
  const mini=minimapControls();
  const pointers=explorePointers(),rideHolds=new Set();
  let axisX=0,axisZ=0,sprint=false,fireDrag,pinch,looking=false;
  const returnToTrail=()=>{resetInput();display();};
  const fishing=fishingView(saveTrail,returnToTrail),darts=dartsView(saveTrail,returnToTrail,audio);
  const casino=casinoView(saveTrail,returnToTrail);
  const recreation=gameView(saveTrail,returnToTrail,audio,()=>{toggleMap();showTown(gameGuide);});
  const activity=()=>s?.rec?recreation:s?.casino?casino:s?.darts?darts:s?.fishing?fishing:null;
  const active=()=>!section.hidden&&ready&&!paused&&!photo&&!activity();
  function openActivity(fromPad=false){
    sprint=looking=mapping=paused=false;
    resetInput();saveTrail();display();activity().open(s,fromPad);
  }
  let armedUntil=0;
  const wheel=weaponWheel($('roamWeapon'),$('weaponWheel'),index=>{
    if(!active()||s.room||s.sled)return;
    armedUntil=s.time+6;
    s.weapon=index;s.message=weapons[index].name;s.until=s.time+1;
  });
  const slot='northwoods.valley.v1',backup=slot+'.previous';
  const followKey='northwoods.followCamera',follow=$('roamFollow');
  let followCamera=true;
  try{followCamera=localStorage.getItem(followKey)!=='false';}catch{/* Optional preference. */}
  function showFollow(){
    follow.setAttribute('aria-pressed',String(followCamera));
    text(follow.querySelector('span'),followCamera?'On':'Off');
  }
  showFollow();
  follow.onclick=()=>{
    followCamera=!followCamera;
    showFollow();
    try{localStorage.setItem(followKey,String(followCamera));}catch{/* Keep it for this session. */}
  };
  let restoring=false;
  function previous(){
    try{return localStorage.getItem(backup);}catch{return null;}
  }
  function saveTrail(){
    if(!s||s.lift&&!s.lastFooting)return;
    try{
      const data=JSON.stringify(progress(s));
      if(data!==lastSave)localStorage.setItem(slot,data);
      lastSave=data;
    }catch{/* Play without storage. */}
    nextSave=s.time+3;
  }
  function hasGame(){
    if(s)return true;
    try{return !!localStorage.getItem(slot);}catch{return false;}
  }
  function loadTrail(){
    try{return resumeExplore(JSON.parse(localStorage.getItem(slot)));}catch{return startExplore();}
  }
  window.addEventListener('pagehide',()=>{resetInput();if(ready)saveTrail();});
  function resetInput(){
    pointers.clear();wheel.cancel();keys.clear();fire.clear();looking=false;
    if(s){s.aim=false;s.walkView=null;}
  }
  function display(){
    $('roamWait').hidden=ready;
    $('roamPause').parentElement.hidden=photo||mapping||!!activity();
    $('roamPhoto').hidden=!ready||paused;
    $('roamMenu').hidden=!paused||mapping;
    $('trailConfirm').hidden=true;
    $('roamRestore').hidden=!paused||mapping||!previous();
    $('regionMap').hidden=!mapping;
    $('roamHud').hidden=!active();
    $('roamCamera').hidden=!photo;
    if(mapping){
      if(s.waypoint?.roadTown&&!s.room&&s.stage!==2&&!s.boss)
        showRoads(s.waypoint.east||inEast(s)&&eastDestinations.includes(s.waypoint)?'east':
          s.waypoint.metro||s.waypoint===roadTowns[0]&&(s.x>500||s.z>500)?'metro':'north');
      else if(s.z< -500&&s.x<=500||townFor(s.book.track)||towns.includes(s.waypoint)||s.waypoint===watersmeet)showNorth();
      else showPlaces();
    }else if(paused){
      text($('pauseLocation'),s.room?.door.name??regionAt(s));
      text($('found'),s.found.size+' / '+places.length+' places · '+s.targets.slice(2).filter(t=>t.broken).length+' / 6 crystals · '+s.sightings.size+' / '+ranges.length+' herds');
      $('roamResume').focus({preventScroll:true});
    }else document.activeElement?.blur();
  }
  function outlook(show,journal=false,north=false){
    $('fleet').hidden=$('guide').hidden=$('district').hidden=true;
    $('fieldToggle').setAttribute('aria-pressed','false');
    $('roadRoutes').hidden=true;
    $('roadView').setAttribute('aria-pressed','false');
    $('northRoutes').hidden=!north;
    $('northToggle').setAttribute('aria-pressed',String(north));
    text($('northToggle'),north?'Wausau ↓':'Northwoods ↑');
    text($('mapTitle'),north?'Northwoods':'Wausau');
    $('journal').hidden=!journal;
    $('journalToggle').setAttribute('aria-pressed',String(journal));
    text($('journalToggle'),journal?'Map':'Journal');
    $('atlasPanel').hidden=show||journal;
    $('mapRoutes').hidden=show||journal||north;
    $('watch').hidden=$('outlook').hidden=!show;
    $('forecastToggle').setAttribute('aria-pressed',String(show));
    text($('forecastToggle').lastElementChild,show?'Map':'Forecast');
    if(!show)return;
    dial($('watch'),s);
    const {wind,storm,label,sheltered}=s.sky;
    text($('localTime'),clockText(s.minutes)+' · '+label);
    const tip=storm>.35?sheltered?'Sheltered from gusts':'Sprint east to save stamina':
      s.sky.snow>.13?'Snow muffles your steps':s.sky.mist>.36?'Morning mist':s.season?'Look for a rain front':'Squalls make westward sprints harder';
    text($('wind'),seasons[s.season].name+' · West wind '+wind+' km/h · '+tip);
    const enabled=canWait(s);
    text($('waitTitle'),enabled?'Wait until':'Land and let shots finish to wait');
    const times=$('later');
    times.replaceChildren();
    for(const t of forecast(s.minutes,s.season)){
      const button=document.createElement('button'),at=document.createElement('b'),weather=document.createElement('span');
      at.textContent=clockText(t.at);weather.textContent=t.label;
      button.append(at,t.name,weather);
      button.disabled=!enabled;
      button.onclick=()=>{
        if(!waitUntil(s,t.at))return;
        sprint=false;saveTrail();pause(false);
      };
      times.append(button);
    }
  }
  $('forecastToggle').onclick=()=>{if($('outlook').hidden)outlook(true);else showPlaces();};
  function visit(p){
    if(!travelToTown(s,p))return;
    sprint=false;saveTrail();pause(false);
  }
  function showGuide(tab){
    outlook(false);
    $('atlasPanel').hidden=$('mapRoutes').hidden=true;
    $('guide').hidden=false;
    text($('mapTitle'),'Field guide');
    $('fieldToggle').setAttribute('aria-pressed','true');
    fieldGuide(s,$('guide'),saveTrail,()=>pause(false),tab);
    $('guide').querySelector('button').focus({preventScroll:true});
  }
  $('fieldToggle').onclick=()=>{if($('guide').hidden)showGuide();else showPlaces();};
  function atlasView(geographic){
    const canvas=$('atlas'),north=!$('northRoutes').hidden;
    $('roadView').hidden=!!s.room||s.stage===2||!!s.boss;
    text($('mapTitle'),geographic?'Wisconsin':north?'Northwoods':inEast(s)?'Wittenberg & Antigo':s.x>500||s.z>500?'Greater Wausau':'Wausau');
    $('trailView').setAttribute('aria-pressed',String(!geographic));
    $('townView').setAttribute('aria-pressed',String(geographic));
    $('vehiclePins').hidden=geographic||!!s.room||s.stage===2||!!s.boss;
    canvas.classList.toggle('pinnable',!geographic);
    canvas.title=geographic?'':'Tap an amber ! to help or drop a GPS pin';
    if(geographic)drawTowns(canvas);
    else{
      canvas.setAttribute('aria-label','Game trails. North is up. Tap to drop a GPS pin. Turquoise lines show groomed sled trails. Colored diamonds mark parked vehicles. Choose Fleet to find a ride. Amber exclamation marks show roadside calls.');
      drawMap(canvas,s,base,true,north);
    }
  }
  $('trailView').onclick=()=>{
    if($('roadRoutes').hidden)atlasView(false);
    else if(s.z< -500&&s.x<=500)showNorth();
    else showPlaces();
  };
  $('townView').onclick=()=>{
    if(!$('roadRoutes').hidden)$('trailView').click();
    atlasView(true);
  };
  function pin(point){
    s.book.track=s.path=s.gps=null;s.waypoint=point;
    saveTrail();pause(false);
  }
  let chart='north';
  function showRoads(view='north'){
    chart=view;
    const east=view==='east',metro=view==='metro';
    outlook(false);
    $('roadView').hidden=$('roadRoutes').hidden=false;
    $('mapRoutes').hidden=$('vehiclePins').hidden=true;
    text($('mapTitle'),east?'Wittenberg & Antigo':metro?'Greater Wausau':'Town routes');
    text($('metroSwitch'),metro?'Northwoods & towns':'Greater Wausau');
    text($('eastSwitch'),east?'Northwoods & towns':'Wittenberg & Antigo');
    text($('roadHint'),east?'Exit 195 leads to Wittenberg. Take US 45 north for the casino and Antigo.':metro?'Follow Grand Ave south through Schofield. Turn east toward Weston.':'Follow the gold arrows. Third Street leads north to US 51.');
    for(const id of ['trailView','townView','roadView'])$(id).setAttribute('aria-pressed',String(id==='roadView'));
    $('atlas').classList.add('pinnable');
    $('atlas').title='Tap a town to start a route';
    (east?drawEastMap:metro?drawMetroMap:drawRoadMap)($('atlas'),s,base);
    $('roadList').replaceChildren(...(east?eastDestinations:metro?metroDestinations:roadTowns).map(p=>{
      const button=document.createElement('button'),active=p===s.waypoint;
      button.textContent=active?'Clear · '+p.name:p.name;
      button.setAttribute('aria-pressed',String(active));
      button.onclick=()=>pin(active?null:p);
      return button;
    }));
  }
  $('roadView').onclick=()=>showRoads(inEast(s)?'east':'north');
  $('metroSwitch').onclick=()=>showRoads(chart==='metro'?'north':'metro');
  $('eastSwitch').onclick=()=>showRoads(chart==='east'?'north':'east');
  $('atlas').onclick=e=>{
    if(s.room)return;
    const r=e.currentTarget.getBoundingClientRect();
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
    if(!$('roadRoutes').hidden){
      const town=chart==='east'?eastPin(u,v):chart==='metro'?metroPin(u,v):roadMapPin(u,v);
      if(town)pin(town);
      return;
    }
    if($('trailView').getAttribute('aria-pressed')!=='true')return;
    const point=mapPin(u,v,!$('northRoutes').hidden,s);
    const call=s.calls.find(c=>c.active&&distance(c,point)<18);
    pin(call??point);
  };
  for(const [id,type] of [['findSled','sled'],['findPickup','pickup'],['findAtv','atv']]){
    $(id).onclick=()=>pin(nearestVehicle(s,type));
  }
  $('allVehicles').onclick=()=>{
    const north=!$('northRoutes').hidden;
    outlook(false);
    $('atlasPanel').hidden=$('mapRoutes').hidden=true;
    $('fleet').hidden=false;
    text($('mapTitle'),'Fleet');
    const list=$('fleetList');
    list.replaceChildren();
    const groups=[[],[],[]];
    for(const [type,profile] of Object.entries(vehicles)){
      const p=nearestVehicle(s,type);
      if(!p)continue;
      const button=document.createElement('button'),name=document.createElement('b');
      const detail=document.createElement('span'),range=document.createElement('strong');
      name.textContent=profile.label;
      detail.textContent=(p.kit?'Owned · ':'')+(p.ridden?'Parked · '+regionAt(p):p.home);
      range.textContent=Math.round(distance(s,p))+' m';
      button.style.setProperty('--paint',paintCSS(p)||profile.color);
      button.id='track-'+type;
      button.setAttribute('aria-pressed',String(s.waypoint===p));
      button.append(name,detail,range);
      button.onclick=()=>pin(p);
      groups[!profile.speed?0:profile.air||['jetski','train','dozer','monster'].includes(type)?2:1].push(button);
    }
    let group=0;
    function rides(){
      list.replaceChildren(...groups[group]);
      text($('fleetNext'),['More ›','Special ›','Classic ›'][group]);
    }
    $('fleetNext').onclick=()=>{group=(group+1)%groups.length;rides();$('fleetVehicles').click();};
    rides();serviceDesk(s,pin,saveTrail);
    $('fleetBack').onclick=()=>{
      if(north)showNorth();else showPlaces();
      $('allVehicles').focus();
    };
    list.querySelector('button').focus({preventScroll:true});
  };
  function showNorth(){
    outlook(false,false,true);
    atlasView(false);
    const list=$('towns'),count=completed(s);
    list.replaceChildren();
    text($('northProgress'),count===towns.length?'Borealis lights unlocked':'Expeditions · '+count+' / '+towns.length);
    for(const p of [...towns,watersmeet]){
      const resort=p===watersmeet;
      const row=document.createElement('div'),button=document.createElement('button'),hint=document.createElement('span');
      const active=(!resort&&s.book.track===p.id)||s.waypoint===p;
      button.textContent=(active?'◆ ':'')+p.name;
      button.setAttribute('aria-pressed',String(active));
      hint.textContent=resort?'Aurora Casino':tripHint(s,p.id);
      button.append(hint);
      button.onclick=()=>{
        if(resort)return pin(active?null:p);
        s.path=null;
        s.book.track=active||finished(s,p.id)?null:p.id;
        s.waypoint=!active&&finished(s,p.id)?p:null;
        saveTrail();pause(false);
      };
      row.append(button);
      if(resort||s.trips.visited.includes(p.id)){
        const go=document.createElement('button');
        go.textContent='Travel';go.setAttribute('aria-label','Travel to '+p.name);
        go.disabled=!canTravel(s)||resort&&!!s.boss;go.onclick=()=>visit(p);
        row.append(go);
      }
      list.append(row);
    }
    $('toDen').disabled=!canTravel(s);
    $('leaveTrip').hidden=!s.book.track&&!s.waypoint;
    $('closeMap').focus({preventScroll:true});
  }
  $('northToggle').onclick=()=>{if($('northRoutes').hidden)showNorth();else showPlaces();};
  $('toDen').onclick=()=>visit(den);
  function showTown(shop){
    outlook(false);
    $('atlasPanel').hidden=$('mapRoutes').hidden=true;
    $('district').hidden=false;
    text($('mapTitle'),'Town stops');
    townMenu(s,$('district'),shop,{stream:streamValley,save:saveTrail,close:()=>pause(false),visit,
      playGame(v,id){
        if(gameLock(s,v))return;
        if(venueAt(s)!==v&&!travelToTown(s,v))return;
        if(beginGame(s,v,id))openActivity();
        else{saveTrail();pause(false);}
      },
      craft:()=>showGuide('Craft'),map:showPlaces,
      garage:()=>{$('allVehicles').click();$('fleetGarage').click();$('fleetGarage').focus();},
      darts:()=>{beginDarts(s);if(s.darts)openActivity();}});
  }
  $('townStops').onclick=()=>showTown();
  $('northFishing').onclick=()=>showTown(fishingGuide);
  function showOutings(folklore=false){
    const o=s.outings,list=$('jobs'),button=$('outingsToggle');
    list.replaceChildren();
    text($('journal').querySelector('.overline'),folklore?'The seven sightings · '+recorded(s)+' / 7':'Choose an outing');
    text(button,folklore?'Outings':'Side trips');
    button.setAttribute('aria-pressed','true');
    button.onclick=()=>folklore?showOutings():showJournal();
    text($('wildlifeToggle'),'Wildlife');
    $('wildlifeToggle').setAttribute('aria-pressed','false');
    $('wildlifeToggle').onclick=()=>showJournal(true);
    $('stamps').hidden=$('journal').querySelector('.journal-footer').hidden=true;
    function entry(name,tip,id,click,disabled=false){
      const goal=outingGoal(s,id),active=id&&goal?.outing===s.waypoint?.outing&&!!goal;
      const b=document.createElement('button'),hint=document.createElement('span');
      b.textContent=(active?'◆ ':'')+name;
      hint.textContent=active?'Stop tracking':tip;
      if(o.pages[id]===2)b.prepend(sketch(id));
      b.append(hint);b.disabled=disabled||(!click&&(!goal||s.stage===2||!!s.room||!!s.boss));
      b.setAttribute('aria-pressed',String(!!active));
      b.onclick=click??(()=>pin(active?null:goal));
      list.append(b);
    }
    if(folklore){
      entry('Hodag Hideaway',o.scale?'✓ Brass scale':recorded(s)===7?'Return to the board':'Rhinelander · Leads','board');
      for(const p of tales){
        const done=o.pages[p.id]===2;
        const review=done&&p.id!=='buck'?()=>text($('portraits'),p.end):null;
        entry(p.name,done?(p.id==='buck'?'Revisit sanctuary':'Read sketch'):o.pages[p.id]?'Resume sighting':p.habitat,p.id,review);
      }
      text($('portraits'),'Collect seven sketches. Return to the sightings board in Rhinelander.');
    }else{
      entry('Fish On!',s.stage===3?['South hut · Rescue','West hut · Gear','Find the angler','Escort to shelter','✓ Shelter lit'][o.fish]:'Reunite the pack','fish');
      entry('Folklore',o.scale?'✓ Brass scale':recorded(s)+' / 7 sketches  ›',null,()=>showOutings(true));
      for(const p of river)entry(p.name,(o.photos.includes(p.outing)?'✓ ':'')+'River portrait',p.outing);
      entry('Travel to Weston','Schofield Avenue',null,()=>visit(westonArrival),!canTravel(s)||!!s.boss);
      entry('Annabelle Court','Pin the route · Weston','weston');
      text($('portraits'),'Use Photo mode at the river. Select a tracked outing again to unpin it.');
    }
    button.focus({preventScroll:true});
  }
  function showJournal(wild=false){
    text($('outingsToggle'),'Outings');
    $('outingsToggle').setAttribute('aria-pressed','false');
    $('outingsToggle').onclick=()=>showOutings();
    outlook(false,true);
    const list=$('jobs'),toggle=$('wildlifeToggle');
    list.replaceChildren();
    text($('journal').querySelector('.overline'),wild?'Choose a wildlife trail':'Choose a side trip');
    const count=photoCount(s,bonusSpecies)+' / '+bonusSpecies.length;
    text(toggle,wild?'Side trips':'Wildlife · '+count);
    toggle.setAttribute('aria-pressed',String(wild));
    toggle.onclick=()=>showJournal(!wild);
    $('stamps').hidden=$('journal').querySelector('.journal-footer').hidden=wild;
    if(wild){
      text($('portraits'),'Bonus photos · '+count+' · Select a habitat to track it.');
      for(const p of trails){
        const button=document.createElement('button'),hint=document.createElement('span');
        const active=s.waypoint===p;
        button.setAttribute('aria-pressed',String(active));
        button.textContent=(active?'◆ ':'')+p.name;
        hint.textContent=(s.book.photos.includes(p.animal)?'✓ ':'')+p.animal+' · '+Math.round(distance(s,p))+' m';
        button.append(hint);
        button.onclick=()=>{
          s.book.track=s.path=null;s.waypoint=active?null:p;
          saveTrail();pause(false);
        };
        list.append(button);
      }
      return;
    }
    for(const j of jobs){
      const button=document.createElement('button'),hint=document.createElement('span');
      const done=earned(s,j.id),active=s.book.track===j.id;
      button.textContent=(done?'✓ ':active?'◆ ':'')+j.name;
      button.setAttribute('aria-pressed',String(active));
      button.disabled=done;
      hint.textContent=done?j.reward:jobHint(s,j.id);
      button.append(hint);
      button.onclick=()=>{
        s.book.track=active?null:j.id;s.waypoint=s.path=null;
        saveTrail();pause(false);
      };
      list.append(button);
    }
    const check=(name,done)=>done?'✓ '+name:name;
    text($('portraits'),'Photos  ·  '+species.map(k=>check(k,s.book.photos.includes(k))).join(' · '));
    text($('stamps'),'US 51  ·  '+northRoute.map((p,i)=>check(i?p.name:'Wausau',s.book.stamps>i)).join(' → '));
    text($('badges'),badges(s).join(' · ')||'Reunite the pack to earn a badge');
    const theme=$('denStyle');
    theme.disabled=!jobs.some(j=>earned(s,j.id))&&!earned(s,'polar');
    text(theme,theme.disabled?'Den lights locked':'Den · '+(denStyle(s)?.theme??'Classic')+'  ›');
  }
  $('denStyle').onclick=()=>{changeDen(s);saveTrail();showJournal();};
  $('journalToggle').onclick=()=>{if($('journal').hidden)showJournal();else showPlaces();};
  function showPlaces(){
    outlook(false);
    atlasView(false);
    const list=$('destinations');
    text($('mapProgress'),s.stage===3&&s.book.track==='story'?'Wausau relay · '+restoredCount(s)+' / 4':'Choose a waypoint');
    const herd=nearestHerd(s);
    $('survey').hidden=!herd||!!s.waypoint?.buck;
    text($('herdCount'),s.sightings.size+' / '+ranges.length);
    $('survey').onclick=()=>{s.book.track=null;s.waypoint=herd;saveTrail();pause(false);};
    list.replaceChildren();
    if(!s.relay.lit){
      const story=document.createElement('button'),name=document.createElement('span');
      const tracking=s.book.track==='story';
      story.id='trackStory';
      story.textContent=tracking?'Stop tracking':'Track story';
      name.textContent=s.stage===3?'Relight Wausau':s.stage===2?'Lead wolf to den':'Reunite the pack';
      story.append(name);
      story.setAttribute('aria-pressed',String(tracking));
      story.disabled=!!s.room||!!s.boss;
      story.onclick=()=>{
        s.book.track=tracking?null:'story';
        s.waypoint=s.path=s.gps=null;
        saveTrail();pause(false);
      };
      list.append(story);
    }
    for(const p of [...s.calls.filter(c=>c.active),...places]){
      const button=document.createElement('button'),range=document.createElement('span');
      button.textContent=p.roadside?'!  '+p.name:p.name;
      if(p.roadside)button.className='roadside';
      button.setAttribute('aria-pressed',String(s.waypoint===p));
      range.textContent=(s.found.has(p.name)?'✓  ':'')+Math.round(distance(s,p))+' m';
      button.append(range);
      button.onclick=()=>{
        s.book.track=null;s.waypoint=s.waypoint===p?null:p;
        saveTrail();pause(false);
      };
      list.append(button);
    }
    $('clearPin').hidden=!s.waypoint&&!s.book.track;
    $('closeMap').focus({preventScroll:true});
  }
  function toggleMap(){
    if(!ready||photo)return;
    if(mapping){pause(false);return;}
    mapping=true;paused=true;resetInput();saveTrail();display();
  }
  $('openMap').onclick=$('closeMap').onclick=toggleMap;
  $('leaveTrip').onclick=$('clearPin').onclick=()=>{s.waypoint=s.book.track=s.path=s.gps=null;saveTrail();pause(false);};
  function pause(value){
    if(activity())return activity().pause(value);
    if(!ready||photo)return;
    mapping=false;paused=value;resetInput();if(value)saveTrail();display();
  }
  function camera(value){
    if(!ready||paused)return;
    photo=value;capture=false;photoNote='';s.lens=value&&!s.room&&(river.includes(s.waypoint)||s.book.track==='album'||s.book.track==='tracker'||activeLine(s)&&lineStops[s.pack.chapter]?.[0]==='tracker');
    // Bring the tracked subject into the mobile viewfinder from its shore marker.
    if(s.lens&&river.includes(s.waypoint)&&distance(s,s.waypoint)<3){
      const p=riverAnimal(s,s.waypoint.outing);
      s.yaw=Math.atan2(p.x-s.x,s.z-p.z);
      s.pitch=Math.atan2(ground(s.x,s.z)+1.45-p.y,distance(s,p));
    }
    if(!s.lens)s.pitch=Math.max(-.12,s.pitch);
    $('photoView').setAttribute('aria-pressed',String(s.lens));
    resetInput();display();
  }
  function rotate(x,y){
    if(s.room||wheel.open||(!x&&!y))return;
    if(s.sled&&!photo){
      if(s.sled.rear||s.sled.firstPerson)return;
      s.sled.cinematic=false;s.sled.lookUntil=s.time+1.25;
    }else looking=true;
    s.yaw+=x;s.pitch=clamp(s.pitch+y,photo&&s.lens?-.96:-.12,.92);
  }
  function zoom(d){s.zoom=clamp(s.zoom+d,.66,1.62);}
  function firing(source,down){
    if(!down){fire.delete(source);return;}
    if(!active()||wheel.open||s.room||s.sled)return;
    fire.add(source);fireExplore(s);
  }
  function press(key,fromPad=false){
    if(!active()||(s.room&&key!=='interact'))return;
    if(s.sled){
      const previous=s.sled;action(s,key);
      if(s.sled!==previous){resetInput();saveTrail();}
      else if(key==='blade')saveTrail();
      return;
    }
    if(key==='sprint'){sprint=!sprint;if(sprint)s.aim=false;}
    else if(key==='aim'){s.aim=!s.aim;if(s.aim)sprint=false;}
    else{
      const stop=action(s,key);
      if(activity())return openActivity(fromPad);
      if(stop?.store){toggleMap();showTown(stop);return;}
      if(key==='interact'||key==='take'||key==='howl')saveTrail();
      if(s.room||s.sled){sprint=false;resetInput();}
    }
  }
  $('roamPause').onclick=()=>ready?pause(!paused):exit();
  $('roamResume').onclick=()=>pause(false);
  function confirmChange(restore){
    restoring=restore;
    $('trailConfirm').hidden=false;
    text($('confirmTitle'),restore?'Restore backup?':'Start a new game?');
    text($('confirmDetail'),restore?'Swap your current game with the previous save. You can swap back anytime.':
      'Your current game will replace the previous backup. You can restore it from the pause menu.');
    text($('replaceTrail'),restore?'Restore backup':'Start New Game');
    $('keepTrail').focus();
  }
  $('roamRestart').onclick=()=>confirmChange(false);
  $('roamRestore').onclick=()=>confirmChange(true);
  $('keepTrail').onclick=()=>{display();$(restoring?'roamRestore':'roamRestart').focus();};
  $('replaceTrail').onclick=()=>{
    if(replaceGame(restoring))pause(false);
    else text($('confirmDetail'),'Could not save a backup. Your current game is still open. Check browser storage.');
  };
  function replaceGame(restore){
    const old=previous();
    let wroteBackup=false;
    try{
      if(restore&&!old)throw new Error('Missing backup');
      const next=restore?resumeExplore(JSON.parse(old)):startExplore();
      const data=JSON.stringify(progress(next));
      // Never replace a trail until its backup is safely stored.
      const current=s?(s.lift&&!s.lastFooting&&lastSave?lastSave:JSON.stringify(progress(s))):localStorage.getItem(slot);
      if(!current)return false;
      localStorage.setItem(backup,current);
      wroteBackup=true;
      localStorage.setItem(slot,data);
      if(s){next.season=s.season;winterTime(next,next.minutes);}
      lastSave=data;s=next;armedUntil=0;nextSave=s.time+3;sprint=false;
      return true;
    }catch{
      if(wroteBackup){
        try{
          if(old===null)localStorage.removeItem(backup);
          else localStorage.setItem(backup,old);
        }catch{/* The original trail is still active. */}
      }
      return false;
    }
  }
  $('roamExit').onclick=()=>exit();
  $('roamPhoto').onclick=()=>camera(true);
  $('roamBack').onclick=()=>camera(false);
  $('roamIn').onclick=()=>zoom(-.13);
  $('roamOut').onclick=()=>zoom(.13);
  $('roamSave').onclick=()=>{capture=true;};
  $('photoView').onclick=()=>{
    s.lens=!s.lens;photoNote='';
    if(!s.lens)s.pitch=Math.max(-.12,s.pitch);
    $('photoView').setAttribute('aria-pressed',String(s.lens));
  };
  const weapon=$('roamWeapon');
  weapon.onpointerdown=e=>{
    if(e.button!==0)return;
    pointers.hold(e,up=>wheel.release(e.pointerId,!up));
    wheel.begin(e.pointerId,s.weapon);
  };
  weapon.onclick=e=>{if(!e.detail)press('weapon');};
  window.addEventListener('blur',resetInput);
  for(const key of ['Jump','Sprint','Vision','Howl','Interact','Take','Aim','Dodge']){
    const button=$('roam'+key),command=key.toLowerCase();
    // Secondary contacts need to work while the first thumb holds the stick.
    button.onpointerdown=e=>{
      if(e.button!==0)return;
      if(key==='Jump'){
        pointers.hold(e,()=>rideHolds.delete(key));
        rideHolds.add(key);
      }
      press(command);
      // A synthetic mouse-down on the disappearing HUD can steal focus from the recap.
      if(s.celebrate)e.preventDefault();
    };
    button.onclick=e=>{if(!e.detail)press(command);}; // keyboard or assistive tech
  }
  for(const key of ['shiftUp','shiftDown'])$(key).onclick=()=>press(key);
  for(const key of ['Brake','Boost','View','Recover','Rear','Drift','Blade','Swap','Cinema']){
    const button=$('sled'+key);
    button.onpointerdown=e=>{
      if(e.button!==0||!s.sled)return;
      if(['Brake','Rear','Drift'].includes(key)){
        pointers.hold(e,()=>rideHolds.delete(key));
        rideHolds.add(key);
      }
      press(key.toLowerCase());
    };
    button.onclick=e=>{if(!e.detail)press(key.toLowerCase());};
  }
  function contact(e){return {id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};}
  function look(pointer,e){
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.travel+=hypot(dx,dy);
    rotate(dx*(s.aim?.003:.006),dy*(s.aim?.0025:.0045));
  }
  const trigger=$('roamFire');
  trigger.onpointerdown=e=>{
    if(e.button!==0)return;
    pointers.hold(e,()=>{
      fireDrag=null;
      firing(e.pointerId,false);
    },event=>{if(fireDrag)look(fireDrag,event);});
    firing(e.pointerId,true);
    if(e.pointerType==='touch')fireDrag=contact(e);
  };
  trigger.onclick=e=>{if(!e.detail&&active())fireExplore(s);};
  function moveStick(e){
    const r=stick.getBoundingClientRect(),m=r.width*.34;
    const x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY;
    const d=hypot(x,z),strength=clamp((d/m-.1)/.9,0,1);
    axisX=strength*x/(d||1);axisZ=strength*z/(d||1);
    stick.firstElementChild.style.transform='translate('+axisX*m+'px,'+-axisZ*m+'px)';
  }
  stick.onpointerdown=e=>{
    if(e.button!==0)return;
    pointers.hold(e,()=>{
      axisX=axisZ=0;stick.firstElementChild.style.transform='';
    },moveStick);
    moveStick(e);
  };
  section.oncontextmenu=e=>e.preventDefault();
  section.onwheel=e=>{if(ready&&!paused&&!activity()){e.preventDefault();zoom(Math.sign(e.deltaY)*.09);}};
  section.onpointerdown=e=>{
    if(paused||!ready||activity()||wheel.open||e.target.closest('button,#stick'))return;
    if(drag){
      if(photo&&!pinch&&e.pointerType==='touch'){
        pointers.hold(e,up=>endLook(e.pointerId,up),moveLook,true);
        pinch=contact(e);
      }
      return;
    }
    pointers.hold(e,up=>endLook(e.pointerId,up),moveLook);
    drag=contact(e);
    drag.click=e.button===0&&e.pointerType==='mouse';
    drag.aim=e.button===2&&!photo&&!s.sled;
    if(drag.aim)s.aim=true;
  };
  section.onmousedown=e=>{
    // A tap also synthesizes mouse events. Only a held right mouse
    // button should turn a second mouse button into a trigger.
    if(drag?.aim&&e.button===0)firing('aim',true);
  };
  section.onmouseup=e=>{if(e.button===0)firing('aim',false);};
  function moveLook(e){
    if(pinch&&(drag.id===e.pointerId||pinch.id===e.pointerId)){
      const before=hypot(drag.x-pinch.x,drag.y-pinch.y);
      const pointer=drag.id===e.pointerId?drag:pinch;
      pointer.x=e.clientX;pointer.y=e.clientY;
      zoom((before-hypot(drag.x-pinch.x,drag.y-pinch.y))*.004);
    }else if(drag?.id===e.pointerId)look(drag,e);
  }
  function endLook(id,up){
    if(pinch?.id===id){pinch=null;return;}
    if(drag?.id!==id)return;
    if(active()&&drag.click&&drag.travel<6&&up)fireExplore(s);
    if(drag.aim){firing('aim',false);s.aim=false;}
    drag=pinch;pinch=null;
  }
  window.screen.orientation?.addEventListener('change',resetInput);
  const actions={KeyT:'take',KeyX:'dodge',Space:'jump',KeyH:'howl',KeyE:'interact',KeyV:'vision'};
  const riding={Minus:'shiftDown',Equal:'shiftUp',NumpadAdd:'shiftUp',NumpadSubtract:'shiftDown',KeyV:'cinema',KeyT:'swap',KeyC:'view',Space:'boost',KeyG:'recover',ShiftLeft:'brake',ShiftRight:'brake'};
  const held=['Space','KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
  function key(e){
    if(activity())return activity().key(e);
    if(wheel.key(e)){e.preventDefault();return;}
    if(active()&&!wheel.open&&mini.key(e))return;
    if(e.code==='KeyQ'&&active()&&!s.sled&&!s.room){
      e.preventDefault();if(!e.repeat)wheel.begin('keyboard',s.weapon);return;
    }
    if(specialControl(s?.sled)&&e.code==='KeyX'&&active()){
      e.preventDefault();if(!e.repeat)press('blade');return;
    }
    if(s?.sled&&['KeyR','KeyX'].includes(e.code)&&active()){
      e.preventDefault();keys.add(e.code);return;
    }
    if(e.code==='KeyG'&&!e.repeat&&ready&&!photo&&!s.sled&&(mapping||active())){
      if(!mapping)toggleMap();
      showTown(gameGuide);
    }else if(e.code==='KeyM'&&!e.repeat)toggleMap();
    else if(e.code==='KeyB'&&ready&&!photo&&!e.repeat){
      if(mapping&&!$('guide').hidden)toggleMap();
      else{if(!mapping)toggleMap();showGuide();}
    }
    else if(e.code==='KeyN'&&ready&&!photo&&!e.repeat){
      if(mapping&&!$('northRoutes').hidden)toggleMap();
      else{if(!mapping)toggleMap();showNorth();}
    }
    else if(e.code==='KeyJ'&&ready&&!photo&&!e.repeat){
      if(mapping&&!$('journal').hidden)toggleMap();
      else{if(!mapping)toggleMap();showJournal();$('journalToggle').focus();}
    }
    else if(e.code==='Escape'||e.code==='KeyP'){
      e.preventDefault();
      if(!e.repeat){if(!ready)exit();else if(photo)camera(false);else pause(!paused);}
    }else if(e.code==='KeyF'&&!e.repeat)camera(!photo);
    else if(!paused&&ready){
      if(held.includes(e.code)){e.preventDefault();keys.add(e.code);}
      const command=s.sled&&riding[e.code]||actions[e.code];
      if(command&&!photo){e.preventDefault();if(!e.repeat)press(command);}
    }
  }
  document.addEventListener('keyup',e=>{
    activity()?.release(e.code);
    keys.delete(e.code);
    if(e.code==='KeyQ')wheel.release('keyboard');
  });
  function gamepad(dt){
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard');
    if(!pad){activity()?.release('pad');if(wheel.pad)wheel.cancel();padButtons=[];fire.delete('pad');return [0,0,false];}
    const down=pad.buttons.map(b=>b.pressed),tap=i=>down[i]&&!padButtons[i];
    if(activity()){
      activity().gamepad(down,tap,pad.axes,dt);
      padButtons=down;return [0,0,false];
    }
    if(wheel.pad&&!down[5])wheel.release('pad');
    if(wheel.open){
      if(tap(1))wheel.cancel();
      else if(tap(0))wheel.confirm();
      else wheel.direction(pad.axes[2]||0,pad.axes[3]||0);
      padButtons=down;return [0,0,false];
    }
    if(tap(8))toggleMap();
    else if(tap(15)&&active()){toggleMap();showGuide();}
    else if(mapping){
      if(!$('fleet').hidden&&$('fleetTown').getAttribute('aria-pressed')==='true'&&(tap(14)||tap(15))){
        const desk=$('fleetDesk');
        desk.scrollTop+=(tap(14)?-1:1)*desk.clientHeight*.82;
      }
      const options=[...$('regionMap').querySelectorAll('button:enabled')].filter(b=>!b.closest('[hidden]'));
      const selected=options.indexOf(document.activeElement);
      if(tap(0))options[selected]?.click();
      if(tap(1)||tap(9))toggleMap();
      if(tap(12)||tap(13))options[(selected+options.length+(tap(12)?-1:1))%options.length].focus();
    }
    else if(tap(9)){if(photo)camera(false);else pause(!paused);}
    else if(tap(3)&&s.sled&&active())press('view');
    else if(tap(3))camera(!photo);
    else if(photo){
      if(tap(0))capture=true;
      if(tap(1))camera(false);
      if(tap(2))$('photoView').click();
      if(tap(4))zoom(.13);
      if(tap(5))zoom(-.13);
    }
    else if(paused){
      const buttons=[...$('roamMenu').querySelectorAll('button:enabled')].filter(b=>b.offsetWidth);
      const i=buttons.indexOf(document.activeElement);
      if(tap(1))$('trailConfirm').hidden?pause(false):$('keepTrail').click();
      else if(tap(0))buttons[i]?.click();
      else if((tap(12)||tap(13))&&buttons.length)buttons[(i+buttons.length+(tap(12)?-1:1))%buttons.length].focus();
    }
    else if(active()){
      if(s.sled){
        if(tap(12)||tap(13))press(tap(12)?'shiftUp':'shiftDown');
        else if(tap(0)&&specialControl(s.sled))press('blade');
        else if(tap(14))press('cinema');
        else if(tap(5))press('swap');
        else if(tap(1))press('interact');
        else if(tap(2))press('boost');
        else if(tap(4))press('recover');
        else if(tap(6))press('brake');
      }else{
        if(tap(5)&&!s.room)wheel.begin('pad',s.weapon);
        if(!s.room)s.aim=down[6]||s.aim&&!padButtons[6];
        for(const [i,k] of [[0,'jump'],[1,'interact'],[2,'vision'],[4,'howl'],[11,'dodge'],[14,'take']])if(tap(i))press(k,true);
      }
      if(tap(7)||!down[7])firing('pad',down[7]);
    }
    padButtons=down;
    const axis=i=>Math.abs(pad.axes[i])>.16?pad.axes[i]:0;
    if(!paused&&!activity())rotate(axis(2)*dt*2.8,axis(3)*dt*1.7);
    const throttle=s.sled&&down[7]?(pad.buttons[7].value||1):-axis(1);
    return [axis(0),throttle,down[10],down[6],down[11],down[0]];
  }
  function sledHud(p){
    $('roamHud').classList.toggle('riding',!!p);
    $('sledHud').hidden=!p;
    if(!p)return;
    const ufo=p.type==='ufo',hover=ufo&&p.flight;
    for(const id of ['sledCinema','sledView','sledRear'])$(id).hidden=ufo;
    text($('rideHelp'),ufo?'W / S fly · A / D turn · + / − altitude · Shift brake · Space take off / land':
      'W / S drive · A / D steer · V cinematic · Drag to look · M map');
    for(const id of ['sledCinema','sledView','sledRear','sledDrift','sledBlade'])$(id).disabled=!!p.flight;
    $('sledBrake').disabled=!!(p.flight?.rate||p.flight?.crash||p.flight?.drop);
    $('shiftGear').hidden=hover?hover.landing:!p.kit?.manual||!!p.flight;
    $('shiftDown').setAttribute('aria-label',hover?'Lower altitude':'Downshift');
    $('shiftUp').setAttribute('aria-label',hover?'Raise altitude':'Upshift');
    if(hover){
      text($('gearNumber'),hover.height+' m');
      $('shiftDown').disabled=hover.height===hoverMin;$('shiftUp').disabled=hover.height===hoverMax;
    }else if(p.kit?.manual){
      const gear=p.gear??1;
      text($('gearNumber'),'M'+gear);
      $('shiftDown').disabled=gear===1;$('shiftUp').disabled=gear===3;
    }
    const plow=p.type==='plow',special=specialControl(p);
    $('sledBlade').hidden=!special;$('sledDrift').hidden=!!special||!!vehicles[p.type].air||p.type==='train';
    $('sledBlade').setAttribute('aria-pressed',String(!!(p.blade||p.beacons||p.winch)));
    text($('sledBlade').lastElementChild,special||'');
    text($('vehicleName'),vehicleLabel(p)+(plow?' · $'+s.works.cash:''));
    $('sledCinema').setAttribute('aria-pressed',String(!!p.cinematic));
    $('sledRear').setAttribute('aria-pressed',String(!!p.rear));
    $('sledDrift').setAttribute('aria-pressed',String(!!p.driftHeld));
    $('sledHud').classList.toggle('sliding',!!p.slide?.metres&&p.slide.idle<.3);
    text($('sledSpeed'),(p.speed<0?'R ':'')+Math.round(p.pace*2.23694));
    text($('sledBrake').lastElementChild,p.flight&&!p.flight.powered?'Flip':'Brake');
    text($('sledRecover').lastElementChild,p.damage?'Repair':'Recover');
    text($('sledGround'),p.flight?p.flight.crash?'Crashed':'In air':p.burning?'FIRE · Repair':p.wrecked?'Engine blown':p.damage>=2&&vehicles[p.type].wheel?'Flat tire':p.damage?'Damage '+p.damage+'/3':p.rut>.6?'Bogged · Reverse':driftLabel(p)||(roadSample(p.x,p.z)?.gap<3.6?'Pavement':p.surface?.name)||'Snow');
    text($('sledView').lastElementChild,p.firstPerson?'Third person':'First person');
    const air=vehicles[p.type].air;
    const ready=!p.sinking&&!p.wrecked&&!p.burning&&!p.drifting&&(air?p.mount===1:!p.flight&&canBoost(p)&&!p.surface?.fragile);
    text($('sledBoost').lastElementChild,air?p.flight?p.flight.landing?'Climb':'Land':'Take off':'Boost');
    const site=hover&&!hover.landing?(hover.clear?'Clear':'Blocked'):'';
    $('sledGround').classList.toggle('blocked',site==='Blocked');
    if(air&&p.flight)text($('sledGround'),p.flight.landing?'Landing':Math.round(p.flight.y-ground(p.x,p.z))+' m up'+(site?' · '+site:''));
    if(ufo&&!p.flight&&!p.damage)text($('sledGround'),'Parked');
    text($('sledCharge'),air?p.flight?'Flying':'On ground':p.boost?p.boost.toFixed(1)+'s':p.recharge?'Refill '+Math.ceil(p.recharge)+'s':ready?'Ready':'Standby');
    $('sledHud').classList.toggle('aircraft',!!air);
    $('sledMeter').value=p.boost?p.boost/boostDuration:1-p.recharge/rechargeDuration;
    $('sledBoost').disabled=!ready;
    $('sledHud').classList.toggle('boosting',!!p.boost);
  }
  function hud(marker){
    sledHud(s.sled);
    const target=s.room?null:destination(s),promptText=prompt(s);
    $('roamHud').classList.toggle('indoors',!!s.room);
    const thin=s.sled?.type!=='boat'&&s.sled?.type!=='jetski'&&!s.sled?.flight&&onThinIce(s);
    const condition=s.outfit.bruise?'Bruised · Rest or use heat':s.outfit.heatLeft?'Heat pack · '+Math.ceil(s.outfit.heatLeft)+' s':'';
    text($('roamRegion'),s.room?s.room.door.name:thin?'Thin ice · Slow down':s.time<s.reputation.until?s.reputation.notice:condition||regionAt(s));
    const weather=s.sky.label!=='Blizzard'&&s.sky.storm>.35&&s.sky.sheltered?'Sheltered':s.sky.label;
    text($('roamWeather'),s.pack.survival?'Food '+Math.ceil(100*s.pack.food)+'% · Warmth '+Math.ceil(100*s.pack.warmth)+'%':thin||s.room?'':clockText(s.minutes)+' · '+weather);
    $('roamRegion').classList.toggle('danger',thin);
    $('iceStress').hidden=!thin;
    $('iceStress').firstElementChild.style.transform='scaleX('+s.stress+')';
    const touring=s.sled&&!s.waypoint&&!s.book.track;
    text($('roamGoal'),touring?s.sled.type==='ufo'?'UFO':ridingTrail(s)||'Free ride':objective(s));
    const navigation=touring?null:gpsGuide(s,target);
    const path=navigation?.points??[];
    const ahead=path[Math.min(path.length-1,s.sled?11:5)]??target;
    const bearing=ahead?Math.atan2(ahead.x-s.x,s.z-ahead.z)-s.yaw:0;
    const facing=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing*4/PI)%8+8)%8];
    const chapter=s.stage!==2&&activeLine(s)&&lineStops[s.pack.chapter]?.[0];
    const guide=target?.type==='ufo'?(promptText==='Board UFO'?promptText:'Follow GPS'):
      river.includes(s.waypoint)&&distance(s,s.waypoint)<15?'Photo mode · Look north':
      target&&(s.book.track==='album'||(s.book.track==='tracker'||chapter==='tracker')&&northernPhoto(s))&&distance(s,target)<22?'Open photo mode':
      target&&(s.book.track==='rail'||chapter==='rail')&&distance(s,target)<25?'Switches flip neighbors':
      s.vision?'Scent trail active':s.waypoint?.buck||s.waypoint?.branch||s.book.track?'Use Vision':s.stage===3&&!s.waypoint?'Relay '+restoredCount(s)+' / 4':'Howl to track';
    const town=townFor(chapter||s.book.track);
    const combat=warning(s);
    const event=activeEvent(s);
    const vent=event&&current(s).action==='vent';
    const drivingHint=s.sled?.type==='ufo'?(s.sled.flight?'Fly direct':'Take off to fly'):
      s.waypoint?.snowJob&&s.sled?.type==='plow'?(s.sled.blade?'Clear the markers':'Lower blade'):
      target&&(target.storyId||target.signId!=null)&&distance(s,target)<6?'Park to interact':
      event?eventClock(s):target?.issue==='spill'?'Ram or shoot the crates':target&&distance(s,target)<6?
      s.sleds.includes(target)?'Stop to switch':'Exit to interact':'Follow GPS';
    const hint=s.sled?drivingHint:s.waypoint===deerCamp?promptText?'Interact':'Follow the gold marker':target?.storyId||target?.signId!=null?(distance(s,target)<3.5?'Interact':'Follow GPS'):event?eventClock(s)+(vent?(valveOpen(s)?' · GREEN':' · Wait'):' · Vision'):combat||(s.boss?distance(s,s.boss)>12?'Move within 12 m':'Howl now':town&&distance(s,town)>95?town.name:guide);
    $('roamDodge').hidden=!!s.room||!!promptText||!opponent(s);
    $('roamDodge').disabled=s.recover>s.time||s.stamina<.16;
    $('roamHud').classList.toggle('hurt',!s.room&&s.time-s.hurt<.34);
    const person=promptText==='Talk'&&neighbor(s);
    const rideHint=s.sled?.flight&&!s.sled.flight.powered?'Forward pitches down · Pull back to lift':
      s.sled?.type==='ufo'?(s.sled.flight?'Release to hover · + / − altitude':'Take off to fly'):
      s.sled?.type==='plow'?'Map → Fleet → Snow jobs':s.sled?.type==='sled'?
      (hypot(s.x,s.z-20)<6?'Spruce Loop · Just to the south':'Turquoise diamonds mark sled trails'):'Map → Town routes';
    const detour=s.book.track||s.waypoint?'':detourHint(s);
    text($('roamDetour'),touring?'':detour);
    const tracked=s.book.track||s.waypoint;
    const instruction=tracked&&!combat&&!event&&!person?guidance(s,navigation,target):'';
    text($('roamTurn'),instruction);
    $('roamTurn').classList.toggle('alert',!!navigation?.partial);
    const metric=navigation?routeMetres(navigation):'';
    const detail=hint==='Follow GPS'||target?.roadTown||s.waypoint?.pin&&!s.sled&&hint==='Howl to track'?'remaining':hint;
    const arrow=navigation?.partial&&!path.length?'':facing+'  ';
    const distanceLine=arrow+metric+(navigation?.partial&&instruction?'':detail==='remaining'?' remaining':'   ·   '+detail);
    const resort=promptText==='Enter casino'||floorGame(s)?'Seven games · Free play chips':!target&&hallHint(s);
    const jumpingHere=!s.sled&&!s.room&&!target&&!combat&&!s.vertical;
    const jumpTip=!jumpingHere?'':s.perch?.table?'Hold Jump toward the shed':
      s.perch?'Jump again or walk off':hypot(s.x-picnic.x,s.z-picnic.z)<5?'Jump onto the picnic table':'';
    text($('roamBearing'),resort||jumpTip||(person?person.name+' · '+person.job:touring?detour||rideHint:s.room?.door.junction?'Forward to counter · Back to exit':s.room?.shop?'Forward to valves · Back to leave':s.room?'Forward to explore · Back to leave':target?distanceLine:combat||''));
    $('roamBearing').classList.toggle('danger',event&&s.events.run.left<15);
    $('roamInteract').classList.toggle('ventReady',vent&&valveOpen(s));
    const sub=s.chatter.caption;
    const notice=s.stuntNotice?.end>s.time&&s.sled?s.stuntNotice.text:null;
    const speaking=!notice&&s.time>=s.until&&sub&&sub.end>s.time&&!s.room;
    const toast=$('roamToast');
    toast.classList.toggle('lowCaption',!!speaking&&(sub.channel==='greeting'||!!sub.sighting));
    toast.classList.toggle('sky',!!s.ufo&&!speaking&&!notice&&s.message===s.ufo.notice);
    toast.classList.toggle('timber',!!speaking&&sub.channel==='timber');
    toast.classList.toggle('overheard',!!speaking);
    if(speaking){
      const heading=(sub.channel==='scanner'?'Radio · ':'')+sub.who;
      if(toast.firstElementChild?.textContent!==heading||toast.lastChild?.textContent!==sub.line){
        const tag=document.createElement('b');tag.textContent=heading;
        toast.replaceChildren(tag,sub.line);
      }
    }else text(toast,notice||(s.time<s.until?s.message:''));
    text($('gait'),s.room?s.room.pace?'Walk':'Idle':s.stumble>s.time?'Stumble':s.scrambleUntil>s.time?'Climb':s.lift&&!s.perch?'Jump':s.skid>.45?'Skid':s.pace<.18?'Idle':s.pace<3?'Walk':s.pace<7?'Trot':'Sprint');
    $('energy').style.transform='scaleX('+s.stamina+')';
    $('energy').classList.toggle('low',s.tired);
    $('roamHeat').style.transform='scaleX('+s.heat+')';
    $('roamSprint').setAttribute('aria-pressed',String(sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')));
    $('roamVision').setAttribute('aria-pressed',String(s.vision));
    $('roamAim').setAttribute('aria-pressed',String(s.aim));
    text($('roamWeapon').lastElementChild,weapons[s.weapon].name);
    const seconds=hijackSeconds(s);
    const alternate=!seconds&&(s.sled?s.sled.pace<=1&&nearbySled(s,true):
      !!promptText&&!promptText.startsWith('Take wheel')&&nearbyMotorist(s));
    const takeover=$(s.sled?'sledSwap':'roamTake');
    $('roamTake').hidden=!!s.sled||!seconds&&!alternate;
    $('sledSwap').hidden=!s.sled||!seconds&&!alternate;
    takeover.classList.toggle('hijack',!!seconds);
    if(seconds){
      const pad=padButtons.length?(s.sled?'RB · ':'D-pad ← · '):'';
      text(takeover.lastElementChild,pad+'Hijack UFO · '+seconds+'s');
    }else if(alternate)text(takeover.lastElementChild,(s.sled?'Switch to ':'Take wheel · ')+vehicleLabel(alternate));
    $('roamInteract').hidden=!promptText;
    const pub=promptText==='Warm up'&&dartVenue(s)?.stop;
    text($('roamInteract').lastElementChild,pub?'Warm up · Darts':promptText);
    // Draw on demand. Keep the touch aim button in one fixed grid cell
    // so reaching for a weapon never fires it by accident.
    if(s.aim||fire.size||wheel.open)armedUntil=s.time+4;
    const danger=!!(combat||s.boss||opponent(s));
    const armed=danger||s.vision||s.time<armedUntil||s.time-s.fired<4||s.book.track==='story';
    $('roamHud').classList.toggle('peaceful',!armed);
    $('roamHud').classList.toggle('rested',s.stamina>=.999&&!thin&&!s.tired);
    $('roamInteract').classList.toggle('incidental',!tracked&&!danger&&!s.sled&&!s.room&&!seconds);
    const sight=$('reticle');
    sight.hidden=!!s.room||!!s.sled||!(s.aim||fire.size||s.time-s.fired<1.5||danger||armed&&marker.locked);
    sight.style.left=(marker.x+1)*50+'%';sight.style.top=(1-marker.y)*50+'%';
    sight.classList.toggle('locked',marker.locked);
    if(mapState!==s||s.time>=mapTime){
      drawMap($('minimap'),s,base,false,false,mini.view);
      mapState=s;mapTime=s.time+.066;
    }
  }
  return {key,pause,active,hasGame,replaceGame,
    locationName:()=>s?(s.room?.door.name??regionAt(s)):'Trailhead',
    refresh(){lastWidth=0;},
    enter(season=0){
      s??=loadTrail();
      if(s.season!==season||!base){
        s.season=season;winterTime(s,s.minutes);
        base=mapLayer(season);mapState=null;
      }
      armedUntil=0;ready=paused=mapping=photo=capture=sprint=false;
      text($('roamWait'),'Entering the valley…');display();
    },
    syncPad(){
      padButtons=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')?.buttons.map(b=>b.pressed)??[];
    },
    ready(loaded){
      this.syncPad();
      ready=loaded;display();
      if(!ready)text($('roamWait'),'Valley unavailable. Press Escape or tap pause to go home.');
    },
    exit(){
      if(activity())activity().leave();
      else{saveTrail();resetInput();}
      ready=false;
    },
    frame(dt,world,reduce,air){
      if(!ready||!world)return;
      pointers.checkCapture();
      const [x,z,run,brake,rear,drift]=gamepad(dt);
      if(activity())return activity().frame(dt,reduce);
      if(paused&&section.offsetWidth===lastWidth&&section.offsetHeight===lastHeight)return;
      lastWidth=section.offsetWidth;lastHeight=section.offsetHeight;
      const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
      if(!paused)rotate(axis('ArrowRight','ArrowLeft')*dt*2.4,axis('ArrowDown','ArrowUp')*dt*1.5);
      if(active()){
        const seals=s.boss?.hp,stage=s.events.run?.step;
        advanceExplore(s,{reduce,followCamera,looking:looking||!!drag||!!fireDrag||wheel.open,
          right:x+axisX+axis('KeyD','KeyA'),forward:z+axisZ+axis('KeyW','KeyS'),
          jumpHeld:padButtons[0]||keys.has('Space')||rideHolds.has('Jump'),
          rear:rear||rideHolds.has('Rear')||keys.has('KeyR'),
          drift:drift||rideHolds.has('Drift')||keys.has('KeyX'),
          brake:brake||rideHolds.has('Brake')||keys.has('ShiftLeft')||keys.has('ShiftRight'),
          sprint:sprint||run||keys.has('ShiftLeft')||keys.has('ShiftRight'),walk:keys.has('KeyC'),fire:!wheel.open&&fire.size>0},wheel.open?dt*.15:dt);
        looking=false;
        if(s.room||s.sled||wheel.open)fire.clear();
        if(seals!==s.boss?.hp||stage!==s.events.run?.step)nextSave=s.time;
        // Wait until the landing so the final checkpoint is saved before the recap.
        if(s.celebrate&&!s.lift){
          s.celebrate=false;
          toggleMap();showGuide('Complete');
          inviteFeedback($('guide').querySelector('.guardian'),'explore');
        }
      }
      if(s.time>=nextSave||s.works.paid||s.stuntSave){s.stuntSave=s.works.paid=false;saveTrail();}
      const marker=world.draw(s,reduce,photo);
      const canvas=$('world').dataset.renderer==='software';
      air.frame(s.time*1000,'explore',0,reduce||!canvas,false,s.sky.snow+s.sky.rain,world.quality.light,s);
      if(active())hud(marker);
      if(photo){
        const {subject}=marker,name=subject&&subjectName(subject);
        if(lastSubject!==subject){photoNote='';lastSubject=subject;}
        if(capture){
          save();capture=false;
          photoNote=riverPhoto(s,true)||photoRumor(s,true)||logPhoto(s,subject);
          if(photoNote)saveTrail();
        }
        const logged=s.book.photos.includes(name)&&!(subject?.reserve&&northernPhoto(s));
        text($('photoSubject'),photoNote||riverPhoto(s)||photoRumor(s)||(name?name+(logged?' · Logged':' · Save PNG to log'):'Frame wildlife within 26 m'));
      }
    }
  };
}
