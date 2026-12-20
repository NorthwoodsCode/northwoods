import {clamp,weapons} from './mechanics.js';
import {startExplore,progress,resumeExplore,action,advanceExplore,fireExplore,distance,places,destination,objective,
  prompt,regionAt} from './roam.js';
import {onThinIce} from './travel.js';
import {nearestHerd,ranges} from './deer.js';
import {restoredCount} from './relay.js';
import {mapLayer,drawMap} from './atlas.js';
import {canWait,clockText,forecast,waitUntil} from './winter.js';
import {dial} from './almanac.js';

const {sin,PI,hypot}=Math;
const $=id=>document.getElementById(id);
function text(node,value){if(node.textContent!==value)node.textContent=value;}
export function explorer({exit,save}){
  const section=$('explore'),stick=$('stick'),keys=new Set(),fire=new Set();
  let mapping=false;
  let lastSave='';
  let s,base,nextSave=0,ready=false,paused=false,photo=false,drag,padButtons=[],capture=false;
  let lastWidth,lastHeight;
  let stickId,axisX=0,axisZ=0,sprint=false,fireDrag,pinch;
  const active=()=>!section.hidden&&ready&&!paused&&!photo;
  const slot='northwoods.valley.v1';
  function saveTrail(){
    if(!s||s.lift)return;
    try{
      const data=JSON.stringify(progress(s));
      if(data!==lastSave)localStorage.setItem(slot,data);
      lastSave=data;
    }catch{/* Play without storage. */}
    nextSave=s.time+3;
  }
  function loadTrail(){
    try{return resumeExplore(JSON.parse(localStorage.getItem(slot)));}catch{return startExplore();}
  }
  window.addEventListener('pagehide',()=>{if(ready)saveTrail();});
  function resetInput(){
    keys.clear();fire.clear();drag=fireDrag=pinch=null;stickId=null;axisX=axisZ=0;
    if(s)s.aim=false;
    stick.firstElementChild.style.transform='';
  }
  function display(){
    $('roamWait').hidden=ready;
    $('roamPause').parentElement.hidden=photo||mapping;
    $('roamPhoto').hidden=!ready||paused;
    $('roamMenu').hidden=!paused||mapping;
    $('regionMap').hidden=!mapping;
    $('roamHud').hidden=!active();
    $('roamCamera').hidden=!photo;
    if(mapping){
      showPlaces();
    }else if(paused){
      text($('found'),s.found.size+' / '+places.length+' places · '+s.targets.slice(2).filter(t=>t.broken).length+' / 6 crystals · '+s.sightings.size+' / '+ranges.length+' herds');
      $('roamResume').focus({preventScroll:true});
    }else document.activeElement?.blur();
  }
  function outlook(show){
    $('atlas').hidden=$('mapRoutes').hidden=show;
    $('watch').hidden=$('outlook').hidden=!show;
    $('forecastToggle').setAttribute('aria-pressed',String(show));
    text($('forecastToggle').lastElementChild,show?'Map':'Forecast');
    if(!show)return;
    dial($('watch'),s);
    const {wind,storm,label,sheltered}=s.sky;
    text($('localTime'),clockText(s.minutes)+' · '+label);
    const tip=storm>.35?sheltered?'Sheltered from gusts':'Sprint east to save stamina':
      s.sky.snow>.13?'Snow muffles your steps':'Squalls make westward sprints harder';
    text($('wind'),'West wind '+wind+' km/h · '+tip);
    const enabled=canWait(s);
    text($('waitTitle'),enabled?'Wait until':'Land and let shots finish to wait');
    const times=$('later');
    times.replaceChildren();
    for(const t of forecast(s.minutes)){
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
  $('forecastToggle').onclick=()=>outlook($('outlook').hidden);
  function showPlaces(){
    outlook(false);
    drawMap($('atlas'),s,base,true);
    const list=$('destinations');
    text($('mapProgress'),s.stage===3?'Wausau relay · '+restoredCount(s)+' / 4':'Choose a waypoint');
    const herd=nearestHerd(s);
    $('survey').hidden=!herd||!!s.waypoint?.buck;
    text($('herdCount'),s.sightings.size+' / '+ranges.length);
    $('survey').onclick=()=>{s.waypoint=herd;saveTrail();pause(false);};
    list.replaceChildren();
    for(const p of places){
      const button=document.createElement('button'),range=document.createElement('span');
      button.textContent=p.name;
      button.setAttribute('aria-pressed',String(s.waypoint===p));
      range.textContent=(s.found.has(p.name)?'✓  ':'')+Math.round(distance(s,p))+' m';
      button.append(range);
      button.onclick=()=>{
        s.waypoint=s.waypoint===p?null:p;
        saveTrail();pause(false);
      };
      list.append(button);
    }
    $('clearPin').hidden=!s.waypoint;
    $('closeMap').focus({preventScroll:true});
  }
  function toggleMap(){
    if(!ready||photo)return;
    if(mapping){pause(false);return;}
    mapping=true;paused=true;resetInput();saveTrail();display();
  }
  $('openMap').onclick=$('closeMap').onclick=toggleMap;
  $('clearPin').onclick=()=>{s.waypoint=null;saveTrail();pause(false);};
  function pause(value){
    if(!ready||photo)return;
    mapping=false;paused=value;resetInput();if(value)saveTrail();display();
  }
  function camera(value){
    if(!ready||paused)return;
    photo=value;resetInput();display();
  }
  function rotate(x,y){
    s.yaw+=x;s.pitch=clamp(s.pitch+y,-.12,.92);
  }
  function zoom(d){s.zoom=clamp(s.zoom+d,.66,1.62);}
  function firing(source,down){
    if(!down){fire.delete(source);return;}
    if(!active())return;
    fire.add(source);fireExplore(s);
  }
  function press(key){
    if(!active())return;
    if(key==='sprint'){sprint=!sprint;if(sprint)s.aim=false;}
    else if(key==='aim'){s.aim=!s.aim;if(s.aim)sprint=false;}
    else action(s,key);
  }
  $('roamPause').onclick=()=>ready?pause(!paused):exit('wake');
  $('roamResume').onclick=()=>pause(false);
  $('roamRestart').onclick=()=>{
    s=startExplore();sprint=false;saveTrail();pause(false);
  };
  $('roamExit').onclick=()=>exit('wake');
  $('toCrossing').onclick=()=>exit('run');
  $('roamPhoto').onclick=()=>camera(true);
  $('roamBack').onclick=()=>camera(false);
  $('roamIn').onclick=()=>zoom(-.13);
  $('roamOut').onclick=()=>zoom(.13);
  $('roamSave').onclick=()=>{capture=true;};
  for(const key of ['Jump','Sprint','Vision','Weapon','Howl','Interact','Aim']){
    const button=$('roam'+key),command=key.toLowerCase();
    // Secondary contacts need to work while the first thumb holds the stick.
    button.onpointerdown=e=>{if(e.button===0)press(command);};
    button.onclick=e=>{if(!e.detail)press(command);}; // keyboard or assistive tech
  }
  function contact(e){return {id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};}
  function look(pointer,e){
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.travel+=hypot(dx,dy);
    rotate(dx*(s.aim?.003:.006),dy*(s.aim?.0025:.0045));
  }
  const trigger=$('roamFire');
  trigger.onpointerdown=e=>{
    trigger.setPointerCapture(e.pointerId);firing(e.pointerId,true);
    if(e.pointerType==='touch')fireDrag=contact(e);
  };
  trigger.onpointermove=e=>{if(fireDrag?.id===e.pointerId)look(fireDrag,e);};
  trigger.onpointerup=trigger.onpointercancel=trigger.onlostpointercapture=e=>{
    if(fireDrag?.id===e.pointerId)fireDrag=null;
    firing(e.pointerId,false);
  };
  trigger.onclick=e=>{if(!e.detail&&active())fireExplore(s);};
  function moveStick(e){
    if(e.pointerId!==stickId)return;
    const r=stick.getBoundingClientRect(),m=r.width*.34;
    const x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY;
    const d=hypot(x,z),strength=clamp((d/m-.1)/.9,0,1);
    axisX=strength*x/(d||1);axisZ=strength*z/(d||1);
    stick.firstElementChild.style.transform='translate('+axisX*m+'px,'+-axisZ*m+'px)';
  }
  stick.onpointerdown=e=>{
    if(stickId!=null)return;
    stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e);
  };
  stick.onpointermove=moveStick;
  stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
    if(e.pointerId!==stickId)return;
    stickId=null;axisX=axisZ=0;stick.firstElementChild.style.transform='';
  };
  section.oncontextmenu=e=>e.preventDefault();
  section.onwheel=e=>{if(ready&&!paused){e.preventDefault();zoom(Math.sign(e.deltaY)*.09);}};
  section.onpointerdown=e=>{
    if(paused||!ready||e.target.closest('button,#stick'))return;
    if(drag){
      if(photo&&!pinch&&e.pointerType==='touch'){
        section.setPointerCapture(e.pointerId);pinch=contact(e);
      }
      return;
    }
    section.setPointerCapture(e.pointerId);
    drag=contact(e);
    drag.click=e.button===0&&e.pointerType==='mouse';
    drag.aim=e.button===2&&!photo;
    if(drag.aim)s.aim=true;
  };
  section.onmousedown=e=>{
    // A tap also synthesizes mouse events. Only a held right mouse
    // button should turn a second mouse button into a trigger.
    if(drag?.aim&&e.button===0)firing('aim',true);
  };
  section.onmouseup=e=>{if(e.button===0)firing('aim',false);};
  section.onpointermove=e=>{
    if(pinch&&(drag.id===e.pointerId||pinch.id===e.pointerId)){
      const before=hypot(drag.x-pinch.x,drag.y-pinch.y);
      const pointer=drag.id===e.pointerId?drag:pinch;
      pointer.x=e.clientX;pointer.y=e.clientY;
      zoom((before-hypot(drag.x-pinch.x,drag.y-pinch.y))*.004);
    }else if(drag?.id===e.pointerId)look(drag,e);
  };
  section.onpointerup=section.onlostpointercapture=section.onpointercancel=e=>{
    if(pinch?.id===e.pointerId){pinch=null;return;}
    if(drag?.id!==e.pointerId)return;
    if(active()&&drag.click&&drag.travel<6&&e.type==='pointerup')fireExplore(s);
    if(drag.aim){firing('aim',false);s.aim=false;}
    drag=pinch;pinch=null;
  };
  window.screen.orientation?.addEventListener('change',resetInput);
  const actions={Space:'jump',KeyH:'howl',KeyE:'interact',KeyQ:'weapon',KeyV:'vision'};
  const held=['KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
  function key(e){
    if(e.code==='KeyM'&&!e.repeat)toggleMap();
    else if(e.code==='Escape'||e.code==='KeyP'){
      e.preventDefault();
      if(!e.repeat){if(!ready)exit('wake');else if(photo)camera(false);else pause(!paused);}
    }else if(e.code==='KeyF'&&!e.repeat)camera(!photo);
    else if(!paused&&ready){
      if(held.includes(e.code)){e.preventDefault();keys.add(e.code);}
      if(actions[e.code]&&!photo){e.preventDefault();if(!e.repeat)press(actions[e.code]);}
    }
  }
  document.addEventListener('keyup',e=>keys.delete(e.code));
  function gamepad(dt){
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard');
    if(!pad){padButtons=[];fire.delete('pad');return [0,0,false];}
    const down=pad.buttons.map(b=>b.pressed),tap=i=>down[i]&&!padButtons[i];
    if(tap(8))toggleMap();
    else if(mapping){
      const options=[...$('regionMap').querySelectorAll('button:enabled')].filter(b=>!b.closest('[hidden]'));
      const selected=options.indexOf(document.activeElement);
      if(tap(0))options[selected]?.click();
      if(tap(1)||tap(9))toggleMap();
      if(tap(12)||tap(13))options[(selected+options.length+(tap(12)?-1:1))%options.length].focus();
    }
    else if(tap(9)){if(photo)camera(false);else pause(!paused);}
    else if(tap(3))camera(!photo);
    else if(paused&&tap(0))pause(false);
    else if(active()){
      for(const [i,k] of [[0,'jump'],[1,'interact'],[2,'vision'],[4,'howl'],[5,'weapon']])if(tap(i))press(k);
      if(tap(7)||!down[7])firing('pad',down[7]);
    }
    padButtons=down;
    const axis=i=>Math.abs(pad.axes[i])>.16?pad.axes[i]:0;
    if(!paused)rotate(axis(2)*dt*2.8,axis(3)*dt*1.7);
    return [axis(0),-axis(1),down[10]];
  }
  function hud(marker){
    const target=destination(s),promptText=prompt(s);
    const thin=onThinIce(s);
    text($('roamRegion'),thin?'Thin ice · Slow down':regionAt(s));
    const weather=s.sky.storm>.35&&s.sky.sheltered?'Sheltered':s.sky.label;
    text($('roamWeather'),thin?'':clockText(s.minutes)+' · '+weather);
    $('roamRegion').classList.toggle('danger',thin);
    $('iceStress').hidden=!thin;
    $('iceStress').firstElementChild.style.transform='scaleX('+s.stress+')';
    text($('roamGoal'),objective(s));
    const bearing=target?Math.atan2(target.x-s.x,s.z-target.z)-s.yaw:0;
    const facing=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing*4/PI)%8+8)%8];
    const guide=s.vision?'Scent trail active':s.waypoint?.buck?'Use Vision':s.stage===3&&!s.waypoint?'Relay '+restoredCount(s)+' / 4':'Howl to track';
    text($('roamBearing'),target?facing+'  '+Math.round(distance(s,target))+' m   ·   '+guide:s.found.size+' / '+places.length+' places discovered');
    text($('roamToast'),s.time<s.until?s.message:'');
    text($('gait'),s.lift?'Jump':s.skid>.45?'Skid':s.pace<.18?'Idle':s.pace<3?'Walk':s.pace<7?'Trot':'Sprint');
    $('energy').style.transform='scaleX('+s.stamina+')';
    $('energy').classList.toggle('low',s.tired);
    $('roamHeat').style.transform='scaleX('+s.heat+')';
    $('roamSprint').setAttribute('aria-pressed',String(sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')));
    $('roamVision').setAttribute('aria-pressed',String(s.vision));
    $('roamAim').setAttribute('aria-pressed',String(s.aim));
    text($('roamWeapon').lastElementChild,weapons[s.weapon].name);
    $('roamInteract').hidden=!promptText;
    text($('roamInteract').lastElementChild,promptText);
    const sight=$('reticle');
    sight.style.left=(marker.x+1)*50+'%';sight.style.top=(1-marker.y)*50+'%';
    sight.classList.toggle('locked',marker.locked);
    drawMap($('minimap'),s,base);
  }
  return {key,pause,active,
    refresh(){lastWidth=0;},
    enter(){
      s??=loadTrail();base??=mapLayer();
      ready=paused=mapping=photo=capture=sprint=false;
      text($('roamWait'),'Entering the valley…');display();
    },
    ready(loaded){
      ready=loaded;display();
      if(!ready)text($('roamWait'),'Valley unavailable. Press Escape or tap pause to go home.');
    },
    exit(){saveTrail();resetInput();ready=false;},
    frame(dt,world,reduce,air){
      if(!ready||!world)return;
      const [x,z,run]=gamepad(dt);
      if(paused&&section.offsetWidth===lastWidth&&section.offsetHeight===lastHeight)return;
      lastWidth=section.offsetWidth;lastHeight=section.offsetHeight;
      const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
      if(!paused)rotate(axis('ArrowRight','ArrowLeft')*dt*2.4,axis('ArrowDown','ArrowUp')*dt*1.5);
      if(active()){
        advanceExplore(s,{right:x+axisX+axis('KeyD','KeyA'),forward:z+axisZ+axis('KeyW','KeyS'),
          sprint:sprint||run||keys.has('ShiftLeft')||keys.has('ShiftRight'),walk:keys.has('KeyC'),fire:fire.size>0},dt);
      }
      if(s.time>=nextSave)saveTrail();
      const marker=world.draw(null,false,s.time,false,reduce,null,{explore:s,photo});
      const canvas=$('world').dataset.renderer==='software';
      air.frame(s.time*1000,'explore',0,reduce||!canvas,false,s.sky.snow,world.quality.light,s);
      if(active())hud(marker);
      if(capture){save();capture=false;}
    }
  };
}
