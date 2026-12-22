import {boardRadius,checkout,newLeg,scoreDart,sight,steadyAim,throwDart} from './darts.js';
import {playDarts} from './dart-venues.js';
import {dartScene} from './dart-scene.js';

const $=id=>document.getElementById(id);
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
const directions=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'];

export function dartsView(save,close,audio){
  const dialog=$('dartGame'),target=$('dartTarget'),panel=$('dartPanel'),play=$('dartThrow'),steady=$('dartSteady');
  const slots=panel.querySelectorAll('.dartSlots span'),keys=new Set(),pauseMenu=$('dartBreak');
  let s,paint,reduce=false,pad=false,pointer,suggestion;
  function show(){
    const d=s.darts,{side,phase,throws,venue}=d;
    const over=phase==='over',turn=phase==='turn',canThrow=!side&&phase==='aim';
    const rival=venue.rival,who=side?rival:'Timber';
    const route=canThrow&&checkout(d.scores[0],3-throws.length);
    suggestion=route?.[0];
    const latest=throws.at(-1);
    dialog.dataset.phase=phase;dialog.dataset.side=side;
    text($('dartRound'),'Round '+d.round);
    text($('dartYou'),String(d.scores[0]));text($('dartThem'),String(d.scores[1]));
    $('dartHome').classList.toggle('atBoard',!side);$('dartAway').classList.toggle('atBoard',!!side);
    slots.forEach((slot,i)=>{
      text(slot,throws[i]?.label??'');
      slot.classList.toggle('miss',throws[i]?.points===0||!!d.bust&&!!throws[i]);
    });
    let status=side?rival+' throws':'Your throw',hint='Reach zero on a double';
    if(over){
      status=side?rival+' wins':'You win!';
      hint=side?'Finished on '+latest.label:d.count+' darts'+d.reward;
    }else if(d.bust){
      status='Bust!';hint=who+' stays at '+d.start;
    }else if(turn){
      status=d.visit+(d.visit===1?' point':' points');hint=side?'Your turn next':rival+' up next';
    }else if(route)hint='Finish · '+route.join(' → ');
    else if(latest)hint='This turn · '+d.visit;
    else if(side)hint='Opponent’s turn';
    text($('dartStatus'),status);text($('dartHint'),hint);
    text($('dartAim'),over?'Best · '+(s.dartStats.best?s.dartStats.best+' darts':'—'):side||turn?who+' · '+d.scores[side]+' left':'');
    play.disabled=!over&&!canThrow;
    steady.hidden=over;steady.disabled=!canThrow||d.used;
    steady.setAttribute('aria-pressed',String(d.steady));
    text(steady.lastElementChild,d.steady?'Steady':d.used?'Used':'Steady');
    text(play.lastElementChild,over?'Rematch':'Throw');
    text(steady.firstElementChild,pad?'Y':'Q');text(play.firstElementChild,pad?'A':'Space');
    text($('dartControls'),over?'Wins · '+s.dartStats.wins+' / '+s.dartStats.games:
      pad?'Left stick to aim · Y to steady · A to throw':
      matchMedia('(any-pointer:coarse)').matches?'Drag to aim · Tap Throw':'Point or use arrows to aim · Click to throw');
    if(over)play.focus({preventScroll:true});
  }
  function setAim(x,y){
    const d=s.darts;
    if(d.paused||d.side||d.phase!=='aim')return;
    const scale=boardRadius/Math.max(boardRadius,Math.hypot(x,y));
    d.aim={x:x*scale,y:y*scale};
  }
  function move(e){
    const b=target.getBoundingClientRect();
    setAim((2*(e.clientX-b.left)/b.width-1)*boardRadius,(2*(e.clientY-b.top)/b.height-1)*boardRadius);
  }
  function shoot(){
    const d=s.darts;
    if(d.paused)return;
    if(d.phase==='over')s.darts=newLeg(d.venue);
    else if(!d.side&&d.phase==='aim'){
      throwDart(d,reduce);
      audio.dartThrow();
    }
    show();
  }
  function focus(){
    steadyAim(s.darts);show();
  }
  function pause(value,rules=false){
    const d=s.darts;
    keys.clear();pointer=null;d.paused=value;pauseMenu.hidden=!value;
    text($('dartBreakTitle'),rules?'How to play':'Darts paused');
    (value?$('dartResume'):dialog).focus({preventScroll:true});
  }
  function leave(){
    keys.clear();pointer=null;dialog.hidden=pauseMenu.hidden=true;
    s.darts=null;paint=null;save();close();
  }
  play.onclick=shoot;steady.onclick=focus;
  $('dartRules').onclick=()=>pause(true,true);
  $('dartPause').onclick=()=>pause(true);
  $('dartResume').onclick=()=>pause(false);
  $('dartExit').onclick=leave;
  target.onpointerdown=e=>{
    if(e.button!==0||pointer!=null||s.darts.phase!=='aim'||s.darts.side)return;
    pad=false;pointer=e.pointerId;target.setPointerCapture(pointer);move(e);
  };
  target.onpointermove=e=>{if(e.pointerId===pointer||e.pointerType==='mouse'&&pointer==null)move(e);};
  target.onpointerup=e=>{
    if(e.pointerId!==pointer)return;
    pointer=null;move(e);
    if(e.pointerType==='mouse')shoot();
  };
  target.onlostpointercapture=target.onpointercancel=e=>{if(pointer===e.pointerId)pointer=null;};
  return {
    open(state,fromPad){
      s=state;pad=fromPad;dialog.hidden=false;
      const {venue}=s.darts;
      text($('dartLocation'),venue.name);text($('dartRival'),venue.rival);
      paint=dartScene($('dartRoom'),$('dartFlight'),target,venue,s.sky);
      dialog.tabIndex=-1;dialog.focus({preventScroll:true});show();
    },
    pause,leave,
    release(code){keys.delete(code);},
    key(e){
      const d=s.darts;
      if(e.code==='Tab'){
        const buttons=[...(d.paused?pauseMenu:dialog).querySelectorAll('button:enabled')].filter(el=>el.offsetWidth);
        const i=buttons.indexOf(document.activeElement);
        buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
        e.preventDefault();return;
      }
      if(e.code==='Enter'&&e.target.closest('button'))return;
      e.preventDefault();if(e.repeat)return;
      pad=false;
      if(d.paused){if(['Space','Enter','KeyP','Escape'].includes(e.code))pause(false);return;}
      if(e.code==='Escape')leave();
      else if(e.code==='KeyP')pause(true);
      else if(e.code==='KeyQ'||e.code.startsWith('Shift'))focus();
      else if(e.code==='Space'||e.code==='Enter')shoot();
      else if(directions.includes(e.code))keys.add(e.code);
    },
    gamepad(down,tap,axes,dt){
      const d=s.darts;
      if(d.paused){if(tap(0)||tap(1)||tap(9))pause(false);return;}
      const axis=i=>Math.abs(axes[i])>.14?axes[i]:0;
      const x=axis(0)+Number(down[15])-Number(down[14]),y=axis(1)+Number(down[13])-Number(down[12]);
      if(!pad&&(x||y||tap(0)||tap(3))){pad=true;show();}
      if(x||y)setAim(d.aim.x+x*dt*165,d.aim.y+y*dt*165);
      if(tap(1))leave();
      else if(tap(9))pause(true);
      else if(tap(3))focus();
      else if(tap(0))shoot();
    },
    frame(dt,reduced){
      reduce=reduced;
      const d=s.darts,before=d.phase;
      if(keys.size){
        const held=(a,b)=>Number(keys.has('Arrow'+a)||keys.has('Key'+b));
        const speed=dt*(d.steady?66:155);
        setAim(d.aim.x+speed*(held('Right','D')-held('Left','A')),d.aim.y+speed*(held('Down','S')-held('Up','W')));
      }
      playDarts(s,dt);
      if(d.phase!==before){
        if(d.phase==='flight')audio.dartThrow();
        if(before==='flight')audio.dartHit(d.throws.at(-1));
        if(d.bust)audio.chime(false);
        if(d.phase==='over'){audio.chime(!d.side);save();}
        show();
      }
      const point=sight(d,reduce);
      if(!d.side&&d.phase==='aim'){
        const hit=scoreDart(point.x,point.y);
        text($('dartAim'),(d.steady?'Steady':'Aim')+' · '+hit.label);
      }
      paint(d,point,reduce,suggestion);
    }
  };
}
