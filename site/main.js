import {feedback} from './lib/feedback.js';
import {explorer} from './lib/explorer.js';
import {seasonPicker} from './lib/season-picker.js';
import {controller,saveFrame} from './lib/controller.js';
import {levels} from './lib/quality.js';
import {clamp} from './lib/mechanics.js';
import {createAir} from './lib/atmosphere.js';
import {soundscape} from './lib/sound.js';

const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog');
const air=createAir($('air')),audio=soundscape(),season=seasonPicker(),poll=controller();
let scene='wake',changing=false,world,worldPromise,mode='Auto';
let reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastTime=performance.now(),lastDraw=0;
try{
  const stored=localStorage.getItem('northwoods.quality');
  if(levels.includes(stored))mode=stored;
  $('fps').hidden=localStorage.getItem('northwoods.fps')!=='true';
  document.body.classList.toggle('fullControls',localStorage.getItem('northwoods.fullControls')==='true');
  const reduced=localStorage.getItem('northwoods.reduceMotion');
  if(reduced!==null)reduce=reduced==='true';
}catch{/* Storage is optional. */}
document.body.classList.toggle('reduced',reduce);
const ratings=feedback(openPanel,dialog,scene=>({
  area:scene==='explore'?explore.locationName():'Main menu',
  renderer:({software:'Canvas',webgl:'WebGL'})[$('world').dataset.renderer]??'Menu',
  graphics:mode
}));
const explore=explorer({
  audio,inviteFeedback:ratings.invite,exit:()=>go('wake'),
  save:()=>saveFrame($('world').querySelector('canvas'),$('air'))
});

function openPanel(context,title){
  $('context').textContent=context;$('panelTitle').textContent=title;
  $('panel').replaceChildren();dialog.showModal();dialog.scrollTop=0;
  return $('panel');
}
$('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
});
function menu(){
  season.show();
  const saved=explore.hasGame();
  $('roamNow').querySelector('span').textContent=saved?'Continue Game':'New Game';
  $('newGame').hidden=!saved;
}
$('roamNow').onclick=()=>go('explore');
$('newGame').onclick=()=>{
  const panel=openPanel('Saved game','Start a new game?');
  panel.innerHTML='<p>Your current game will replace the previous backup. You can restore it from the pause menu.</p>'+
    '<p role="status"></p><div class="actions"><button class="primary" id="cancelNew">Cancel</button>'+
    '<button class="secondary" id="confirmNew">Start New Game</button></div>';
  $('cancelNew').focus();
  $('cancelNew').onclick=()=>dialog.close();
  $('confirmNew').onclick=()=>{
    if(!explore.replaceGame(false)){
      panel.querySelector('[role=status]').textContent='Could not back up your game. Check browser storage and try again.';
      return;
    }
    dialog.close();go('explore');
  };
};
$('credits').onclick=()=>{
  openPanel('Northwoods','Credits').innerHTML=
    '<p>Created by <strong>Brandon S. Clark</strong></p>'+
    '<p>Inspired by Wisconsin. The towns, roads and distances have been adapted for play.</p>'+
    '<p>3D rendering by Three.js. Type set in Barlow Condensed and Manrope.</p>'+
    '<a href="https://github.com/NorthwoodsCode/northwoods" target="_blank" rel="noopener">Project on GitHub ↗</a>';
};
$('controls').onclick=$('pauseControls').onclick=()=>{
  openPanel('Northwoods','Controls').innerHTML=
    '<p><strong>On foot</strong><br>Move with WASD and look with the arrow keys or drag. Shift sprints, C walks and E interacts. Tap Space to hop or hold it for a higher leap. Sprint for distance. Click to fire, right-click to aim and hold Q to change weapons.</p>'+
    '<p><strong>Map and journal</strong><br>Press M or tap the minimap to set a destination. Choose Track story for the wolf rescue and Wausau repairs. J opens the journal, B the field guide and N the northern towns. H howls and V toggles vision.</p>'+
    '<p><strong>Games</strong><br>On foot, press G or choose Map → Town stops → Games. Choose a game and venue. P pauses, H shows the rules and Esc exits.</p>'+
    '<p><strong>Vehicles</strong><br>Find a ride under Map → Fleet. E boards or parks. Drive with WASD, C changes view, Shift brakes, Space boosts and G recovers. Use T to switch nearby vehicles. Take a hill at speed for airtime. W dips the nose and S lifts it.</p>'+
    '<p><strong>Camera and pause</strong><br>F opens photo mode. Press P or Esc to pause. Return to the main menu to change seasons.</p>'+
    '<p><strong>Touch</strong><br>Use the left stick to move, swipe to look and tap Aim to reveal the weapon and fire controls. Pinch to zoom in photo mode.</p>'+
    '<p><strong>Controller</strong><br>Move and look with the sticks. A jumps, B interacts, X toggles vision, Y opens the camera and Start pauses. Back opens the map.</p>';
};
$('rateExplore').onclick=()=>ratings.open(scene);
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
  if(scene==='explore'){
    await loadWorld();
    explore.refresh();
  }
  select.disabled=roamGraphics.disabled=false;
}
roamGraphics.onchange=changeGraphics;
$('options').onclick=()=>{
  openPanel('Northwoods','Settings').innerHTML=
    '<label>Graphics <select id="graphics">'+graphicsOptions+'</select></label>'+
    '<small>Auto adjusts graphics quality during play to keep movement smooth.</small>'+
    '<label><input type="checkbox" id="fpsChoice"> Show graphics level and FPS</label>'+
    '<label><input type="checkbox" id="fullControls"> Always show on-foot controls</label>'+
    '<label><input type="checkbox" id="reduce"> Reduce motion</label>'+
    '<button class="secondary" id="rateSettings" aria-haspopup="dialog"><span aria-hidden="true">★</span> Rate Northwoods</button>';
  $('graphics').value=mode;
  $('graphics').onchange=changeGraphics;
  $('fpsChoice').checked=!$('fps').hidden;
  $('fpsChoice').onchange=()=>{
    $('fps').hidden=!$('fpsChoice').checked;
    try{localStorage.setItem('northwoods.fps',String(!$('fps').hidden));}catch{}
  };
  $('fullControls').checked=document.body.classList.contains('fullControls');
  $('fullControls').onchange=e=>{
    document.body.classList.toggle('fullControls',e.target.checked);
    try{localStorage.setItem('northwoods.fullControls',String(e.target.checked));}catch{}
  };
  $('reduce').checked=reduce;
  $('reduce').onchange=e=>{
    reduce=e.target.checked;document.body.classList.toggle('reduced',reduce);
    try{localStorage.setItem('northwoods.reduceMotion',String(reduce));}catch{}
  };
  $('rateSettings').onclick=()=>ratings.open(scene);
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
  const retry=$('loadRetry');
  const timer=setTimeout(()=>{if(scene==='explore')retry.hidden=false;},15000);
  worldPromise=import('./lib/world.js').then(async({createWorld})=>{
    world=await createWorld($('world'),{mode});
    retry.hidden=true;
  }).catch(e=>{
    worldPromise=null;
    retry.hidden=scene!=='explore';
    console.error(e);
  }).finally(()=>clearTimeout(timer));
  return worldPromise;
}

async function go(next){
  if(changing||scene===next)return;
  changing=true;
  $('curtain').classList.add('closed');
  if(scene==='explore'){
    explore.exit();$('loadRetry').hidden=true;
    if(location.hash==='#explore')history.replaceState(null,'',location.pathname+location.search);
  }
  if(!reduce)await new Promise(resolve=>setTimeout(resolve,115));
  $(scene).hidden=true;
  scene=next;document.body.dataset.scene=scene;$(scene).hidden=false;
  document.activeElement?.blur();
  air.clear();
  if(scene==='wake')menu();
  else{
    explore.enter(season.show());
    loadWorld().then(()=>{if(scene==='explore')explore.ready(!!world);});
  }
  $('announce').textContent=$(scene).getAttribute('aria-label');
  changing=false;$('curtain').classList.remove('closed');
}
document.addEventListener('keydown',e=>{
  if(dialog.open||changing||e.altKey||e.ctrlKey||e.metaKey)return;
  if(scene==='explore'){explore.key(e);return;}
  if(!e.repeat&&(e.code==='Space'||e.key==='Enter')&&!e.target.closest('button,a')){
    e.preventDefault();go('explore');
  }
});
function pause(){
  if(scene==='explore'&&!dialog.open&&!changing)explore.pause(true);
}
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
  lastTime=performance.now();
  if(document.hidden)pause();
});

function gamepad(key){
  if(changing)return;
  if(dialog.open){
    if(dialog.querySelector('#feedback'))return;
    if(key==='back')dialog.close();
    else if(key==='accept')document.activeElement?.click();
    else if(key==='up'||key==='down'){
      const buttons=[...dialog.querySelectorAll('button:enabled,a,input,select')];
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+buttons.length+(key==='up'?-1:1))%buttons.length].focus();
    }else if(key==='left'||key==='right')dialog.scrollBy(0,dialog.clientHeight*(key==='left'?-.7:.7));
    return;
  }
  if(scene!=='wake')return;
  if(key==='left'||key==='right')season.step(key==='left'?-1:1);
  if(key==='calendar')$('seasonAuto').click();
  const buttons=[...$('wake').querySelectorAll('.launch button:not([hidden]),.menuLinks button')];
  const i=buttons.indexOf(document.activeElement);
  if(key==='up'||key==='down')buttons[(Math.max(0,i)+buttons.length+(key==='up'?-1:1))%buttons.length].focus();
  if(key==='accept')(buttons[i]??$('roamNow')).click();
  if(key==='play')go('explore');
}
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden)return;
  const elapsed=now-lastTime;lastTime=now;
  const playing=!changing&&scene==='explore'&&explore.active();
  $('fps').classList.toggle('inactive',!playing);
  if(world){
    const q=world.quality;
    q.sample(now,playing);
    if(!$('fps').hidden)$('fps').textContent=q.label+(q.fps?' · '+q.fps+' FPS':'');
    if(scene==='explore'&&!playing){
      const label=mode==='Auto'?'Auto · '+q.label:'Auto';
      if($('roamAuto').textContent!==label)$('roamAuto').textContent=label;
    }
  }
  // A controller press that closes a dialog belongs to that dialog alone.
  if(dialog.open&&scene==='explore')explore.syncPad();
  poll(gamepad);
  if(dialog.open||changing)return;
  if(scene==='explore')explore.frame(clamp(elapsed*.001,0,.18),world,reduce,air);
  else if(now-lastDraw>=(reduce?95:32)){
    air.frame(now,'wake',0,reduce);lastDraw=now;
  }
}
menu();
requestAnimationFrame(frame);
function followLink(){
  if(location.hash==='#explore'){
    if(dialog.open)dialog.close();
    go('explore');
  }else if(/^#(winter-lights|awakening|leap|howl|pack)(\/|$)/.test(location.hash)){
    history.replaceState(null,'',location.pathname+location.search);
  }
}
addEventListener('hashchange',followLink);
followLink();
