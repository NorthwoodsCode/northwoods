import {feedback} from './lib/feedback.js';
import {explorer} from './lib/explorer.js';
import {seasonPicker} from './lib/season-picker.js';
import {winterTour} from './lib/winter-tour.js';
import {fieldLog} from './lib/field-log.js';
import {controller,saveFrame} from './lib/controller.js';
import {levels} from './lib/quality.js';
import {advanceRun,speeds,runSpeed,runSeconds,crossings,inFlight,maneuver,region,clamp,duration,lanes,readHowl,startRun,weapons,trigger,cycleWeapon} from './lib/mechanics.js';
import {openingLength,openingRate} from './lib/motion.js';
import {createAir} from './lib/atmosphere.js';
import {soundscape} from './lib/sound.js';
import {createPack} from './lib/pack.js';
import {systems,showSystem,diagnostics} from './lib/systems.js';

const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog');
const log=fieldLog($,openPanel);
const ratings=feedback(openPanel,dialog,scene=>({
  area:scene==='explore'?explore.locationName():scene==='run'?region(run.time):scene==='lights'?lights.locationName():'Main menu',
  renderer:({software:'Canvas',webgl:'WebGL'})[$('world').dataset.renderer]??'Menu',
  graphics:mode
}));
const air=createAir($('air')),audio=soundscape();
let scene='wake',changing=false,model=false,world,worldPromise;
let run=startRun(),playing=false,paused=false,chargeStart=null,charge=0;
let reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastTime=performance.now(),lastDraw=0,dirty=true,spin=null,holdKey=false;
let speed=runSpeed(),mode='Auto',vision=false,photo=false,capture=false,landing=0;
const poll=controller(),faults=new Set();
const triggers=new Set();
let unlock=null;
try{
  speed=runSpeed(localStorage.getItem('northwoods.speed'));
  const stored=localStorage.getItem('northwoods.quality');
  if(levels.includes(stored))mode=stored;
  $('fps').hidden=localStorage.getItem('northwoods.fps')!=='true';
}catch{/* Storage is optional. */}
let outcome='',lastModel=0;
let opening=null,filmPaused=false,filmClock=0,readyTime=0;
document.body.classList.toggle('reduced',reduce);
const pack=createPack($,air,audio,openPanel,()=>scene==='pack'&&!changing&&!dialog.open);
const season=seasonPicker();
const explore=explorer({
  audio,
  inviteFeedback:ratings.invite,
  exit:next=>{
    if(location.hash==='#explore')history.replaceState(null,'',location.pathname+location.search);
    go(next);
  },
  save:()=>saveFrame($('world').querySelector('canvas'),$('air'))
});
$('roamNow').onclick=$('roamStart').onclick=()=>go('explore');
const lights=winterTour({loadWorld,home:()=>go('wake'),reduce,inviteFeedback:ratings.invite,preference:season.preference});
$('rateExplore').onclick=$('rateRun').onclick=()=>ratings.open(scene);
$('startLights').onclick=()=>go('lights');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const chapters=[...document.querySelectorAll('[data-go]')];
const pins=systems.map((sys,i)=>{
  const btn=document.createElement('button');
  btn.className='pin';btn.setAttribute('aria-label',sys.name+' · '+sys.field);
  btn.innerHTML=(i+1)+'<span>'+sys.field+'</span>';
  btn.onclick=()=>{
    if(moved)return;
    showSystem(i,openPanel);
    dialog.classList.add('diagnostics');
    diagnostics(i,$('panel'),faults.has(i),value=>{
      if(value)faults.add(i);else faults.delete(i);
      btn.classList.toggle('broken',value);
      world?.fault(i,value);dirty=true;
    });
  };
  $('pinboard').append(btn);return btn;
});

function openPanel(context,title) {
  dialog.classList.remove('diagnostics');
  if(playing)pause();
  if(opening!==null&&!filmPaused)pauseFilm();
  cancelWake();pack.end();
  $('context').textContent=context;$('panelTitle').textContent=title;
  $('panel').replaceChildren();dialog.showModal();dialog.scrollTop=0;
  return $('panel');
}
$('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
});
function contact(){
  const contactEmail='bsc_pro@protonmail.com';
  openPanel('Wisconsin / Remote','Brandon S. Clark').innerHTML=
    '<p>Senior Software Engineer · AWS backend, cloud platforms and IoT</p>'+
    '<a href="mailto:'+contactEmail+'">'+contactEmail+'</a>'+
    '<a href="https://github.com/NorthwoodsCode" target="_blank" rel="noopener">GitHub ↗</a>'+
    '<a href="https://www.linkedin.com/in/brandon-c-it-industry" target="_blank" rel="noopener">LinkedIn ↗</a>'+
    '<a href="https://northwoodscode.github.io/resume/" target="_blank" rel="noopener">Full portfolio ↗</a>';
}
$('contact').onclick=contact;
const graphicsOptions=['Auto',...levels].map(name=>'<option value="'+name+'">'+name+'</option>').join('');
const roamGraphics=$('roamGraphics');
roamGraphics.innerHTML=graphicsOptions;
roamGraphics.options[0].id='roamAuto';
roamGraphics.value=mode;
async function changeGraphics(e){
  const select=e.target;
  mode=roamGraphics.value=select.value;
  try{localStorage.setItem('northwoods.quality',mode);}catch{}
  if(!worldPromise)return;
  select.disabled=roamGraphics.disabled=true;
  await worldPromise;
  world?.dispose();world=worldPromise=null;
  $('race').disabled=true;
  await loadWorld();select.disabled=roamGraphics.disabled=false;
  if(world){
    for(const i of faults)world.fault(i,true);
    $('toggleArmor').textContent='Fit armor';
    if(scene==='run'&&opening===null)runMenu();
    if(scene==='explore')explore.refresh();
  }
}
roamGraphics.onchange=changeGraphics;
$('options').onclick=()=>{
  const p=openPanel('Northwoods / Settings','How to play');
  p.innerHTML='<label>Run speed <select id="speed">'+speeds.map((rate,i)=>'<option value="'+rate+'">'+['Cruise','Chase','Sprint'][i]+' · '+rate+'×</option>').join('')+'</select></label>'+
    '<label>Graphics <select id="graphics">'+graphicsOptions+'</select></label>'+
    '<small>Auto measures frame times during play. Manual settings keep a fixed quality level.</small>'+
    '<label><input type="checkbox" id="fpsChoice"> Show graphics level and FPS</label>'+
    '<button class="secondary" id="rateSettings" aria-haspopup="dialog"><span aria-hidden="true">★</span> Rate Northwoods</button>'+
    '<p><strong>Seasons.</strong> Pick a season on the home page or follow the Wisconsin calendar. On a controller, use left and right to choose, Y to toggle the calendar and X to Explore. The lake crossings and winter missions stay available year-round.</p>'+
    '<p><strong>Wake.</strong> Tap the power switch or press Space or Enter. Press P to pause it or Escape to skip. Choose Replay intro at the lake to watch it again.</p>'+
    '<p><strong>Explore.</strong> Move with WASD or the stick. Drag or use the arrows to look around. Shift sprints, C walks, Space jumps and E interacts. Use Map → Fleet to find a parked vehicle and press E nearby. Open Fleet → Town for local stories, signs and radio subtitles. Pick Snow jobs for a plow route. Tap X to lower or raise the blade. Press T to switch when stopped beside another vehicle. While riding, W/S drive, A/D steer, C switches view, Space boosts, Shift brakes, G recovers and E parks. H reveals the trail and V toggles vision. Click to fire, right click to aim and use Q to switch. F opens the camera. P or Esc pauses.</p>'+
    '<p><strong>Run.</strong> Use ← and → to shift lanes, or touch a lane. Jump anytime with ↑, W or Jump. Duck with ↓ at a fallen cedar. Cross a gate in midair for a secret. Pause to read your field log. V switches vision, F opens photo mode, P pauses and Esc skips.</p>'+
    '<p><strong>Fire.</strong> Line up with a floating crystal. Tap or hold Space or Fire. Blue ice earns 100 bonus points and gold earns 250. Release to cool down. Collect 4 signals for tracer rounds and 8 for fireballs. Press Q or tap the weapon name to switch.</p>'+
    '<p><strong>Controller.</strong> Steer with the stick or D-pad. A jumps, B ducks, RT fires, RB switches weapons, X switches vision, Y opens the camera and Start pauses.</p>'+
    '<p><strong>Systems.</strong> Open numbered components. In 3D, drag to rotate or use the arrow keys. Press X to toggle armor.</p>'+
    '<p><strong>Pack.</strong> Tap or hold Space to call. Pause between rhythms to let the pack respond.</p>'+
    '<label><input id="reduce" type="checkbox"> Reduce motion and skip the run on wake</label>'+
    '<div class="actions"><button class="secondary" id="getInTouch">Contact Brandon</button><button class="secondary" id="restart">Restart</button></div>'+
    '<small>Original interactive story. The wolf, device scenarios and network are simulations. Professional work is identified in the linked case studies.</small>';
  $('speed').value=String(speed);
  $('speed').onchange=e=>{
    speed=runSpeed(e.target.value);
    try{localStorage.setItem('northwoods.speed',String(speed));}catch{}
    if(scene==='run'&&opening===null&&!photo)runMenu();
  };
  $('graphics').value=mode;
  $('fpsChoice').checked=!$('fps').hidden;
  $('fpsChoice').onchange=()=>{
    $('fps').hidden=!$('fpsChoice').checked;
    try{localStorage.setItem('northwoods.fps',String(!$('fps').hidden));}catch{}
  };
  $('graphics').onchange=changeGraphics;
  const input=$('reduce');input.checked=reduce;
  input.onchange=()=>{
    reduce=input.checked;document.body.classList.toggle('reduced',reduce);dirty=true;
    if(scene==='run')runMenu();
  };
  $('rateSettings').onclick=()=>ratings.open(scene);
  $('getInTouch').onclick=()=>{dialog.close();contact();};
  $('restart').onclick=()=>{dialog.close();outcome='';go('wake');};
};
$('audio').onclick=()=>{
  try{$('audio').setAttribute('aria-pressed',String(audio.enable()));}
  catch{$('audio').disabled=true;$('announce').textContent='Sound unavailable.';}
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{$('full').hidden=true;}
};

function loadWorld(){
  if(worldPromise)return worldPromise;
  // A cached copy of the previous page may predate the reload control.
  const retry=$('loadRetry')??{};
  const timer=setTimeout(()=>{retry.hidden=false;},15000);
  let imported=false;
  worldPromise=import('./lib/world.js').then(async({createWorld})=>{
    imported=true;
    world=await createWorld($('world'),{onStep:audio.paw,mode});dirty=true;
    retry.hidden=true;
  }).catch(e=>{
    worldPromise=null;
    // Winter Lights has its own recovery panel with an illustrated route.
    // A failed dependency stays in the document's module map. Only a fresh
    // navigation can retry it. Never reload a reload or interrupt play.
    retry.hidden=scene==='lights';
    if(!imported&&e instanceof TypeError&&scene==='lights'&&$('lightContent').dataset.page==='loading'&&
      performance.getEntriesByType('navigation')[0]?.type==='navigate'){
      location.reload();return;
    }
    console.error(e);
    $('runTitle').textContent='Scene unavailable';
    $('runText').textContent='The 3D files could not load. Retry or continue to the cutaway.';
    $('race').textContent='Retry';$('race').disabled=false;
    $('inspectHint').textContent='Could not load the model. The cutaway is still available.';
  }).finally(()=>clearTimeout(timer));
  return worldPromise;
}

async function go(next,showOpening=false,flight=false) {
  if(changing || !$(next))return;
  changing=true;cancelWake();pack.stop();stopFiring();playing=false;spin=null;model=false;
  photo=vision=false;landing=0;
  document.body.classList.remove('racing','photograph','landing','starting');
  if(!flight){
    faults.clear();pins.forEach(p=>p.classList.remove('broken'));
    if(next!=='machine')outcome='';
    world?.reset();$('toggleArmor').textContent='Fit armor';
    if(next==='machine')run=startRun();
  }
  if(opening!==null)finishFilm();
  const cover=$('curtain');if(!flight)cover.classList.add('closed');
  const img=next==='pack'?$('lake'):next==='machine'?$('cutaway'):null;
  if(img&&!img.getAttribute('src'))img.src=img.dataset.src;
  if(scene==='explore')explore.exit();
  if(scene==='lights'){
    lights.exit();world?.leaveTour();audio.quiet(false);
    if(location.hash.startsWith('#winter-lights')&&next!=='lights')
      history.replaceState(null,'',location.pathname+location.search);
  }
  if(next==='run'||next==='explore')loadWorld();
  if(!flight&&!reduce)await wait(115);
  $(scene).hidden=true;
  scene=next;document.body.dataset.scene=scene;document.body.classList.remove('model');
  $(next).hidden=false;
  if(scene==='wake')season.show();
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
  chapters.forEach(b=>{
    if(b.dataset.go===scene)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
  });
  if(scene==='lights'){
    audio.quiet(true);air.clear();
    const [,route,stop,guestStop]=location.hash.split('/');
    lights.enter(route,stop==='guest'?guestStop:stop,stop==='guest');
  }
  if(scene==='explore'){
    air.clear();explore.enter(season.show());
    loadWorld().then(()=>{if(scene==='explore')explore.ready(!!world);});
  }
  if(scene==='run'){
    log.clear();run=startRun();unlock=null;paused=false;air.clear();
    $('race').disabled=!world;runMenu();
    const pendingRun=run;
    function ready(){
      if(!world||scene!=='run'||run!==pendingRun)return;
      document.body.classList.remove('starting');
      readyTime=performance.now();runMenu();
      if(showOpening&&!reduce&&!dialog.open)startFilm();
    }
    if(world)ready();
    else{
      // Keep the poster and navigation available while the 3D scene loads.
      document.body.classList.add('starting');
      loadWorld().then(()=>{if(!changing)ready();});
    }
  }
  if(scene==='machine'){
    $('result').textContent=outcome||'Mechanical wolf';
    $('orbit').textContent='Inspect in 3D';$('toggleArmor').hidden=true;
    $('inspectHint').textContent='Select a component to run its engineering demo.';
    locate();
    if(flight){
      model=true;document.body.classList.add('model');
      $('toggleArmor').hidden=false;$('orbit').textContent='Show cutaway';
      $('inspectHint').textContent='Drag to orbit · X toggles armor · Select a part to test it';
    }
  }
  if(scene==='pack')pack.enter();
  $('announce').textContent=opening!==null?'Awakening. Press Escape to skip.':$(next).getAttribute('aria-label');
  dirty=true;changing=false;cover.classList.remove('closed');
}
chapters.forEach(b=>b.onclick=()=>go(b.dataset.go));

function wake(){
  if(scene!=='wake'||changing||dialog.open)return;
  audio.pulse();go(reduce?'machine':'run',true);
}
function beginWake(){
  if(changing||chargeStart!==null||scene!=='wake')return;
  if(reduce){wake();return;}
  chargeStart=performance.now();document.body.classList.add('charging');
  audio.chime(true);loadWorld();
}
function cancelWake(){
  chargeStart=null;charge=0;document.body.classList.remove('charging');
  $('charge').style.strokeDashoffset='89';$('wakeStatus').textContent='';dirty=true;
}
function finishWake(){
  if(chargeStart===null)return;
  wake();
}
$('ignite').onpointerdown=e=>{if(e.button===0){$('ignite').setPointerCapture(e.pointerId);beginWake();}};
$('ignite').onpointerup=finishWake;
$('ignite').onpointercancel=cancelWake;
$('ignite').onclick=e=>{if(e.detail===0)wake();};
$('ignite').oncontextmenu=e=>e.preventDefault();

function setFilmPause(value){
  filmPaused=value;
  filmClock=performance.now();
  $('filmPause').setAttribute('aria-label',value?'Resume awakening':'Pause awakening');
  $('filmPause').querySelector('path').setAttribute('d',value?'M7 5l11 7-11 7Z':'M8 5v14m8-14v14');
}
function pauseFilm(){setFilmPause(!filmPaused);}
function startFilm(){
  if(!world||reduce||scene!=='run')return;
  playing=paused=false;run=startRun();air.clear();
  opening=0;setFilmPause(false);dirty=true;
  document.body.classList.add('opening');
  $('filmProgress').style.transform='scaleX(0)';
  $('film').hidden=false;
  $('runCard').hidden=$('steer').hidden=$('runHUD').hidden=true;
  $('announce').textContent='Awakening. Press Escape to skip.';
}
function finishFilm(){
  opening=null;filmPaused=false;dirty=true;
  $('film').hidden=true;
  document.body.classList.remove('opening');
  readyTime=performance.now();
  $('announce').textContent='Explore the valley, start the arcade run or skip to systems.';
  runMenu();
}
$('filmPause').onclick=pauseFilm;
$('filmSkip').onclick=finishFilm;
$('filmReplay').onclick=startFilm;

const directions=['Left','Center','Right'];
const lanesUI=[...document.querySelectorAll('[data-lane]')];
function label(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}
function hud() {
  if($('jump').disabled!==inFlight(run))$('jump').disabled=inFlight(run);
  log.update(run,playing);
  label('region',unlock&&run.time-unlock.time<2.2?unlock.name+' ready':region(run.time));
  label('weaponName',weapons[run.weapon].name);
  $('weapon').disabled=run.score<weapons[1].unlock;
  $('weapon').title=$('weapon').disabled?'Collect 4 signals to unlock tracers':'Switch weapon (Q)';
  label('fireLabel',run.overheated?'Hot':'Fire');
  $('fire').classList.toggle('hot',run.overheated);
  $('fire').classList.toggle('active',run.firing&&!run.overheated);
  $('heat').style.transform='scaleX('+run.heat+')';
  $('bonus').hidden=!run.bonus;
  label('bonus','+'+run.bonus);
  const c=crossings.find(c=>c.time>=run.time&&c.time-run.time<=1.4);
  $('stunt').hidden=!c||!playing;
  if(c){
    $('stunt').disabled=c===run.stunt;
    label('stunt',(c===run.stunt?'✓ ':c.action==='jump'?'↑ Jump · ':'↓ Duck · ')+c.label);
  }
  if(run.time>=duration-1.5)vision=false;
  $('vision').disabled=run.time>=duration-1.5;
  if($('vision').getAttribute('aria-pressed')!==String(vision))$('vision').setAttribute('aria-pressed',String(vision));
  $('visor').hidden=!vision||!playing;
  label('score',run.score+' / '+lanes.length);
  $('travel').style.transform='scaleX('+run.time/duration+')';
  label('distance',Math.ceil((duration-run.time)*10)+' m remaining');
  const target=run.visited===lanes.length?'Leap across the ice':directions[lanes[run.visited]+1]+' gate';
  const collected=run.airGate===run.last?.time?'★ Airborne signal':'Signal collected';
  label('target',run.last&&run.time-run.last.time<.72?(run.last.hit?collected:'Signal missed'):target);
  lanesUI.forEach(b=>b.classList.toggle('active',Number(b.dataset.lane)===run.lane));
}
function steer(index){if(playing){run.lane=clamp(index,-1,1);hud();}}
function runMenu(){
  if(!playing)stopFiring();
  if(!playing)log.update(run,false);
  document.body.classList.toggle('racing',playing||photo);
  document.body.classList.toggle('photograph',photo);
  $('cameraTools').hidden=!photo;
  $('runTools').hidden=!playing;
  $('stunt').hidden=true;
  $('visor').hidden=!playing||!vision;
  $('vision').hidden=$('world').dataset.renderer==='software';
  $('filmReplay').hidden=paused||reduce||!world;
  $('rateRun').hidden=!paused;
  $('runCard').hidden=playing||photo;$('steer').hidden=$('runHUD').hidden=!playing;
  $('roamStart').hidden=paused;
  $('roamStart').disabled=!world;
  $('runTitle').textContent=paused?'Paused':'Choose your trail';
  $('runText').textContent=paused?'Hold Fire or Space to shoot. Release to cool. Switch with Q after 4 signals.':
    'Explore the valley at your own pace or race through 16 gates in the three-lane arcade run.';
  $('race').textContent=world?(paused?'Continue':'Start run')+' · '+speed+'×':'Loading…';
  $('race').disabled=!world;
}
$('race').onclick=async()=>{
  if(!world){
    $('race').disabled=true;await loadWorld();if(!world||scene!=='run')return;
  }
  document.body.classList.remove('starting');
  playing=true;paused=false;runMenu();hud();lastTime=performance.now();audio.pulse();
};
function pause(){
  if(!playing)return;
  playing=false;paused=true;runMenu();dirty=true;
}
$('pause').onclick=pause;
function stopFiring(){
  triggers.clear();trigger(run,false);
}
function fireSound(){
  const shot=run.shots.at(-1);
  audio.fire(shot.weapon,shot.x/3.1);
}
function fireInput(source,down){
  if(!playing||dialog.open||changing)return;
  if(down)triggers.add(source);else triggers.delete(source);
  if(run.firing===!!triggers.size)return;
  const {fired,bonus}=run;
  trigger(run,!!triggers.size);
  if(fired!==run.fired)fireSound();
  if(bonus!==run.bonus)audio.shatter(run.position);
  hud();
}
const fire=$('fire');
fire.onpointerdown=e=>{
  if(e.button!==0)return;
  fire.setPointerCapture(e.pointerId);fireInput(e.pointerId,true);
};
fire.onpointerup=fire.onpointercancel=fire.onlostpointercapture=e=>fireInput(e.pointerId,false);
fire.oncontextmenu=e=>e.preventDefault();
// Keyboard and assistive activation don't send a pointer press.
fire.onclick=e=>{
  if(!e.detail){fireInput('click',true);fireInput('click',false);}
};
$('weapon').onclick=()=>{if(playing){cycleWeapon(run);hud();}};
$('vision').onclick=()=>{
  if(playing&&!$('vision').hidden){vision=!vision;hud();}
};
function stunt(action){
  if(playing&&maneuver(run,action)){if(action==='jump')audio.paw(1);else audio.chime(true);hud();}
}
$('jump').onclick=()=>stunt('jump');
$('stunt').onclick=()=>stunt(crossings.find(c=>c.time>=run.time)?.action);
$('photo').onclick=()=>{
  playing=false;photo=true;runMenu();dirty=true;
};
$('return').onclick=()=>{
  photo=false;playing=true;lastTime=performance.now();runMenu();hud();dirty=true;
};
$('save').onclick=()=>{capture=dirty=true;};
$('near').onclick=()=>{world.zoom(-.09);dirty=true;};
$('far').onclick=()=>{world.zoom(.09);dirty=true;};
$('skipRun').onclick=()=>{outcome='';go('machine');};
$('run').onpointerdown=e=>{
  if(e.target.closest('button'))return;
  if(photo){
    $('run').setPointerCapture(e.pointerId);spin={x:e.clientX,y:e.clientY};return;
  }
  if(!playing)return;
  steer(Math.floor(e.clientX*3/innerWidth)-1);
};
document.querySelectorAll('[data-lane]').forEach(b=>b.onclick=()=>steer(Number(b.dataset.lane)));

let moved=false;
const board=$('pinboard');
board.onpointerdown=e=>{
  moved=false;
  if(!world||!model||e.target.closest('button'))return;
  board.setPointerCapture(e.pointerId);spin={x:e.clientX,y:e.clientY};
};
board.onpointermove=$('run').onpointermove=e=>{
  if(!spin)return;
  const dx=e.clientX-spin.x,dy=e.clientY-spin.y;
  world.rotate(dx,dy,photo);dirty=true;
  if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
  spin={x:e.clientX,y:e.clientY};
};
board.onlostpointercapture=$('run').onlostpointercapture=()=>{spin=null;moved=false;};
function locate(points){
  const rect=$('cutaway').getBoundingClientRect();
  const width=Math.min(rect.width,rect.height*2),height=width/2;
  const left=(rect.width-width)/2,top=(rect.height-height)*(innerWidth/innerHeight<=.8?.35:.5);
  const coords=points||systems.map(({point:[x,y]})=>[left+x*width,top+y*height]);
  const margin=innerWidth<640?25:31;
  const bottom=$('machine').querySelector('.dock').getBoundingClientRect().top-margin;
  const placed=[];
  for(let i=0;i<pins.length;i++){
    const [px,py]=coords[i];
    let x=clamp(px,margin,innerWidth-margin),y=clamp(py,margin+48,bottom);
    // Separate projected anchors when looking straight down the body axis.
    if(placed.some(([a,b])=>Math.hypot(x-a,y-b)<margin*1.72)){
      let best=Infinity;
      for(let k=0;k<36;k++){
        const ax=clamp(px+Math.sin(k*2.4)*Math.sqrt(k+1)*margin,margin,innerWidth-margin);
        const ay=clamp(py+Math.cos(k*2.4)*Math.sqrt(k+1)*margin,margin+48,bottom);
        const dist=Math.hypot(ax-px,ay-py);
        if(dist<best&&placed.every(([a,b])=>Math.hypot(ax-a,ay-b)>=margin*1.72)){
          x=ax;y=ay;best=dist;
        }
      }
    }
    placed.push([x,y]);pins[i].style.left=x+'px';pins[i].style.top=y+'px';
  }
}
$('orbit').onclick=async()=>{
  if(!model){
    $('orbit').disabled=true;await loadWorld();$('orbit').disabled=false;
    if(!world||scene!=='machine')return;
  }
  if(world)for(const i of faults)world.fault(i,true);
  model=!model;document.body.classList.toggle('model',model);dirty=true;
  $('toggleArmor').hidden=!model;
  $('orbit').textContent=model?'Show cutaway':'Inspect in 3D';
  $('inspectHint').textContent=model?'Drag to rotate · Arrow keys to orbit · X toggles armor':'Select a component to run its engineering demo.';
  if(!model)locate();
};
$('toggleArmor').onclick=()=>{
  if(!world)return;
  $('toggleArmor').textContent=world.toggleArmor()?'Fit armor':'Lift armor';dirty=true;
};
$('toPack').onclick=()=>{
  if(model&&run.time===duration&&!reduce){
    landing=performance.now();document.body.classList.add('landing');dirty=true;
  }else{audio.pulse();go('pack');}
};
function resize(){dirty=true;if(scene==='machine'&&!model)locate();}
addEventListener('resize',resize);
document.fonts.ready.then(resize);

document.addEventListener('keydown',e=>{
  if(dialog.open||changing||e.altKey||e.ctrlKey||e.metaKey)return;
  if(scene==='lights'){lights.key(e);return;}
  if(scene==='explore'){explore.key(e);return;}
  if(opening!==null){
    if(e.code==='Escape'){e.preventDefault();finishFilm();}
    else if(e.code==='KeyP'||(e.code==='Space'&&!e.target.closest('button,a'))){
      e.preventDefault();if(!e.repeat)pauseFilm();
    }
    return;
  }
  if(photo){
    if(!e.repeat&&['Escape','KeyF'].includes(e.code))$('return').click();
    const angle={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,14],ArrowDown:[0,-14]}[e.code];
    if(angle){e.preventDefault();world.rotate(...angle,true);dirty=true;}
    return;
  }
  if(scene==='run'&&playing&&e.code==='Space'&&!e.target.closest('header,a,input,select')){
    e.preventDefault();
    if(!e.repeat)fireInput('space',true);
    return;
  }
  if(scene==='run'&&playing&&['ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
  if(scene==='run'&&!e.repeat){
    if(e.code==='Escape'){$('skipRun').click();return;}
    if(playing){
      if(e.code==='KeyF'){$('photo').click();return;}
      if(e.code==='KeyV')$('vision').click();
      if(e.code==='KeyQ')$('weapon').click();
      if(['KeyW','ArrowUp'].includes(e.code))stunt('jump');
      if(['KeyS','ArrowDown'].includes(e.code))stunt('duck');
    }
  }
  if(e.code==='Space'&&(!e.target.closest('button,a')||['ignite','howl'].includes(e.target.id))){
    e.preventDefault();if(e.repeat)return;
    holdKey=true;if(scene==='wake')beginWake();else if(scene==='pack')pack.begin();
    else if(scene==='run'&&!playing)$('race').click();
    return;
  }
  if(scene==='wake'&&e.key==='Enter'&&!e.target.closest('button,a'))wake();
  if(scene==='run'){
    if(e.code==='KeyP'&&!e.repeat){if(playing)pause();else $('race').click();}
    if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
      e.preventDefault();if(!e.repeat)steer(run.lane+(['ArrowLeft','KeyA'].includes(e.code)?-1:1));
    }
  }
  if(scene==='machine'&&model){
    if(e.code==='KeyX'&&!e.repeat){$('toggleArmor').click();}
    const offsets={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,14],ArrowDown:[0,-14]};
    if(offsets[e.key]){e.preventDefault();world?.rotate(...offsets[e.key]);dirty=true;}
  }
});
document.addEventListener('keyup',e=>{
  if(e.code==='Space')fireInput('space',false);
  if(e.code==='Space'&&holdKey){
    e.preventDefault();holdKey=false;
    if(scene==='wake')finishWake();if(scene==='pack')pack.end();
  }
});
addEventListener('blur',()=>{if(scene==='explore'&&!dialog.open)explore.pause(true);holdKey=false;cancelWake();pack.end();pause();});
document.addEventListener('visibilitychange',()=>{
  lastTime=filmClock=performance.now();
  if(document.hidden){pause();if(scene==='explore'&&!dialog.open)explore.pause(true);}
});

function gamepad(key){
  if(dialog.open||changing)return;
  if(scene==='wake'&&(key==='left'||key==='right')){season.step(key==='left'?-1:1);return;}
  if(scene==='wake'&&key==='vision'){go('explore');return;}
  if(scene==='wake'&&key==='photo'){$('seasonAuto').click();return;}
  if(scene==='wake'&&key==='start'){go('lights');return;}
  if(scene==='wake'&&key==='jump'){wake();return;}
  if(scene!=='run')return;
  if(opening!==null){if(key==='start')pauseFilm();else if(key==='duck')finishFilm();return;}
  if(photo){if(key==='photo'||key==='start')$('return').click();return;}
  if(!playing){if(key==='start'||key==='jump')$('race').click();return;}
  if(key==='left'||key==='right')steer(run.lane+(key==='left'?-1:1));
  if(key==='jump'||key==='duck')stunt(key);
  if(key==='fire'||key==='release')fireInput('pad',key==='fire');
  if(key==='weapon')$('weapon').click();
  if(key==='vision'||key==='photo')$(key).click();
  if(key==='start')pause();
}
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden)return;
  const elapsed=now-lastTime;
  const delta=runSeconds(elapsed,speed);lastTime=now;
  const exploring=!changing&&(scene==='explore'&&explore.active()||scene==='lights'&&lights.active());
  $('fps').classList.toggle('inactive',!(scene==='run'||model||exploring));
  if(world){
    const q=world.quality;
    q.sample(now,exploring||playing||opening!==null&&!filmPaused);
    if(!$('fps').hidden)label('fps',q.label+(q.fps?' · '+q.fps+' FPS':''));
    if(scene==='explore'&&!exploring)label('roamAuto',mode==='Auto'?'Auto · '+q.label:'Auto');
  }
  // The outing and Explore each poll their own controller. Keep them
  // paused behind the modal while the player rates or types.
  if(dialog.open&&(scene==='lights'||scene==='explore'))return;
  if(scene==='lights'){
    if(!changing)lights.frame(clamp(elapsed*.001,0,.18),world);
    return;
  }
  if(scene==='explore'){
    if(!changing){
      explore.frame(clamp(elapsed*.001,0,.18),world,reduce,air);
    }
    return;
  }
  if(chargeStart!==null) {
    charge=clamp((now-chargeStart)/460,0,1);
    $('charge').style.strokeDashoffset=89*(1-charge);
    $('wakeStatus').textContent=charge<.36?'Listening':charge<.68?'Heartbeat detected':'Timber stirs';
    if(charge===1)wake();
  }
  poll(gamepad);
  if(playing) {
    const previous=run.time,n=run.visited,{fired,bonus,score}=run;
    const complete=advanceRun(run,delta);
    if(run.fired!==fired)fireSound();
    if(run.bonus!==bonus)audio.shatter(run.position);
    const earned=weapons.find(w=>score<w.unlock&&run.score>=w.unlock);
    if(earned){
      unlock={time:run.time,name:earned.name};
      $('announce').textContent=earned.name+' unlocked. Press Q or tap the weapon name to switch.';
    }
    audio.score(previous,run);
    if(n!==run.visited){
      audio.chime(run.last.hit);
      if(run.last.hit)air.spark(now,run.position);
    }
    if(run.time>=duration-1.12 && previous<duration-1.12)audio.crack();
    hud();
    if(complete){
      outcome=run.score+' / '+lanes.length+' signals collected · '+run.cleared+' / 4 clean';
      if(run.bonus)outcome+=' · +'+run.bonus+' ice bonus';
      audio.pulse();go('machine',false,true);
    }
  }
  if(opening!==null){
    if(filmPaused&&!dirty)return;
    if(!filmPaused){
      const previous=opening;
      opening+=clamp((now-filmClock)*openingRate/1000,0,.55);
      filmClock=now;
      audio.awaken(previous,opening);
      $('filmProgress').style.transform='scaleX('+Math.min(1,opening/openingLength)+')';
      if(opening>=openingLength)finishFilm();
    }
  }
  if(landing&&now-landing>=980){audio.pulse();go('pack');}
  if(!dirty&&!playing&&!spin&&opening===null&&now-lastDraw<(reduce?95:32))return;
  lastDraw=now;
  if(world&&(scene==='run'||model)&&(dirty||playing||opening!==null||landing||model&&world.animating||(!reduce&&!paused&&!photo&&(!model||run.time<duration)&&now-lastModel>=world.idleInterval)||spin)){
    lastModel=now;
    const resting=openingLength+Math.max(0,(now-readyTime)/1000);
    const pts=world.draw(run,model,model?now/1000:resting,playing,reduce,opening,{vision,photo,landing:landing?(now-landing)/1000:0});
    if(pts)locate(pts);
  }
  air.frame(photo?run.time*1000:now,opening!==null?'film':scene,charge,reduce,scene==='machine',run.wind,playing&&world?.quality.light);
  if(capture&&world){saveFrame($('world').querySelector('canvas'),$('air'));capture=false;}
  if(opening!==null)world.effects($('air'),opening);
  dirty=false;
}
requestAnimationFrame(frame);
async function followLink(){
  if(/^#winter-lights(?:\/(?:eagle-river|conover|journey(?:\/guest)?(?:\/[a-z-]+)?))?$/.test(location.hash)){
    if(dialog.open)dialog.close();
    go('lights');return;
  }
  if(!location.hash&&scene==='lights'){go('wake');return;}
  if(location.hash==='#explore'){if(dialog.open)dialog.close();go('explore');return;}
  if(location.hash==='#leap'){
    if(dialog.open)dialog.close();
    outcome='The fracture · Flight study';
    await go('machine');
    if(reduce||scene!=='machine')return;
    const preview=run;
    $('orbit').disabled=true;
    $('inspectHint').textContent='Loading the flight model…';
    await loadWorld();
    $('orbit').disabled=false;
    if(!world||scene!=='machine'||preview!==run)return;
    run.time=duration;run.visited=lanes.length;
    go('machine',false,true);
    return;
  }
  if(location.hash==='#awakening'){
    if(dialog.open)dialog.close();
    go(reduce?'machine':'run',true);
    return;
  }
  if(!/^#pack\/[0-9a-f]{32}$/.test(location.hash)&&!readHowl(location.hash))return;
  if(dialog.open)dialog.close();
  go('pack');
}
addEventListener('hashchange',followLink);
followLink();
