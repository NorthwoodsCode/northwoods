import {advanceFishing,fishAction,fishSpecies} from './ice-fishing.js';
import {lakeScene} from './fishing-art.js';

const $=id=>document.getElementById(id);
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};

export function fishingView(save,close){
  const dialog=$('iceFishing'),play=$('fishPlay'),option=$('fishOption'),pauseButton=$('fishPause');
  const tension=$('fishTension'),held=new Set();
  let s,draw,pad=false;
  function show(){
    const f=s.fishing;
    const fight=f.phase==='fight',landed=f.phase==='landed';
    let title,hint,action,other;
    if(f.paused){
      title='Fishing paused';hint='Your line is right where you left it.';action='Resume';
    }else if(f.phase==='ready'){
      title=f.deep?'Deep water · 14 ft':'Shallows · 6 ft';
      const pool=f.deep?f.spot.deep:f.spot.shallow;
      hint=f.message||pool.map(id=>fishSpecies[id].name).join(' · ');
      action='Drop line';other=f.deep?'Go shallow':'Go deep';
    }else if(f.phase==='wait'){
      title='Watch the bobber';hint='Jig to attract a fish. Hook when the bobber dips.';action='Jig';
    }else if(f.phase==='bite'){
      title='Set the hook!';hint='Press now and hold to reel.';action='Hook!';
    }else if(fight){
      title=f.tension>.7?'Ease off!':f.tension<.28?'Reel now!':'Keep it in the green';
      hint='Hold to reel. Let go to lower tension.';action=held.size?'Let go to ease':'Hold to reel';
      const value=Math.round(f.tension*100);
      tension.setAttribute('aria-valuenow',value);
      tension.style.setProperty('--tension',value+'%');
      text($('fishLine'),f.line.toFixed(1)+' ft left');
    }else if(landed){
      title=fishSpecies[f.id].name+' · '+f.inches+'″';
      hint=(f.record?'New personal best':'Landed')+f.reward+(s.pack.rations>=9?' · Pack full':'');
      action='Release';other='Keep · +1 ration';
    }else{
      title=f.reason;action='Try again';
      hint=f.reason==='Line snapped'?'Let go when tension climbs.':f.reason==='Hook slipped'?'Reel before the line goes slack.':'Hook when the bobber goes under.';
    }
    const phase=f.paused?'paused':f.phase;
    if(dialog.dataset.phase!==phase)dialog.dataset.phase=phase;
    dialog.classList.toggle('reeling',fight&&held.size>0);
    $('fishGauge').hidden=!fight||f.paused;
    pauseButton.hidden=!!f.paused;
    text($('fishStatus'),title);text($('fishHint'),hint);
    text(play.lastElementChild,action);text(option.lastElementChild,other??'');
    text(play.firstElementChild,pad?'A':'Space');text(option.firstElementChild,pad?'Y':'Q');
    option.hidden=!other;option.disabled=landed&&s.pack.rations>=9;
    if(!dialog.contains(document.activeElement)||document.activeElement.hidden)play.focus({preventScroll:true});
  }
  function pause(value){
    held.clear();s.fishing.paused=value;show();
  }
  function leave(){
    held.clear();s.fishing=null;draw=null;dialog.hidden=true;save();close();
  }
  function press(source,secondary=false){
    pad=source==='pad';
    if(s.fishing.paused){if(!secondary)pause(false);return;}
    const old=s.fishing;
    fishAction(s,secondary);
    if(!secondary&&s.fishing.phase==='fight')held.add(source);
    if(old.phase==='landed'&&s.fishing!==old)save();
    show();
  }
  play.onpointerdown=e=>{
    if(e.button!==0)return;
    play.setPointerCapture(e.pointerId);press(e.pointerId);
  };
  play.onpointerup=play.onpointercancel=play.onlostpointercapture=e=>held.delete(e.pointerId);
  play.onclick=e=>{if(!e.detail){press('click');held.delete('click');}};
  option.onclick=()=>press('option',true);
  pauseButton.onclick=()=>pause(true);
  $('fishExit').onclick=leave;
  return {
    open(state,fromPad){
      s=state;pad=fromPad;dialog.hidden=false;
      draw=lakeScene($('fishLake'),s.sky,s.fishing.spot);
      text($('fishLocation'),s.fishing.spot.lake);
      show();
    },
    pause,leave,
    release(source){held.delete(source);},
    key(e){
      if(e.code==='Tab'){
        const choices=[...dialog.querySelectorAll('button:enabled:not([hidden])')];
        choices[(choices.indexOf(document.activeElement)+(e.shiftKey?-1:1)+choices.length)%choices.length].focus();
        e.preventDefault();return;
      }
      if(e.code==='Enter'&&e.target!==play)return;
      e.preventDefault();
      if(e.repeat)return;
      if(e.code==='Escape')leave();
      else if(e.code==='KeyP')pause(!s.fishing.paused);
      else if(['Space','Enter','KeyE','KeyQ'].includes(e.code))press(e.code,e.code==='KeyQ');
    },
    gamepad(down,tap){
      if(!down[0])held.delete('pad');
      if(tap(1))leave();
      else if(tap(9))pause(!s.fishing.paused);
      else if(tap(0)||tap(3))press('pad',tap(3));
    },
    frame(dt,reduce){
      const f=s.fishing,previous=f.phase;
      advanceFishing(s,dt,held.size>0);
      if(previous!==f.phase){
        held.clear();
        if(f.phase==='landed')save();
      }
      if(previous!==f.phase||f.phase==='fight'&&!f.paused)show();
      draw(f,reduce);
    }
  };
}
