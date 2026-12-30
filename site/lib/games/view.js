import {games} from './catalog.js';
import {recordResult} from './venues.js';
import {clamp} from './table.js';

const el=id=>document.getElementById('rec'+id);
const text=(id,value)=>{if(el(id).textContent!==value)el(id).textContent=value;};
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',
  ArrowDown:'down',KeyS:'down',KeyQ:'alt',Space:'play',Enter:'play'};
const controls=['left','right','alt','play'];
const tick=1/180;

export function gameView(save,close,audio,directory){
  const root=el('Room'),board=el('Board'),c=board.getContext('2d'),overlay=el('Break'),power=el('Power');
  const held=new Map(),pulses=new Map();
  let s,id,game,g,paused,pad,elapsed,reward;
  function reset(){
    held.clear();pulses.clear();elapsed=0;
  }
  function show(){
    if(g.result&&!s.rec.recorded){
      reward=recordResult(s,g.result);save();audio.chime(g.result.won);reset();
    }
    const result=g.result,ui=game.ui(g),locked=!result&&!!ui.locked;
    root.dataset.state=result?'over':locked?'waiting':'play';
    text('Round',result?(result.won?'You win!':'Final score'):ui.phase);
    text('Score',ui.score);
    text('Hint',result?result.summary+reward:ui.hint);
    el('Force').hidden=result||!g.power;
    if(g.power){power.value=g.power;power.disabled=locked;text('Level',g.power+'%');}
    for(const k of controls){
      const b=el(k[0].toUpperCase()+k.slice(1));
      b.hidden=k==='alt'?!ui.alt&&!result:!!result&&k!=='play';
      b.disabled=locked;
    }
    text('Alt',result?'Games':ui.alt||'');text('Play',result?'Rematch':ui.play);
    const move=pad?'D-pad':'← →',play=pad?'A':'Space',alt=pad?'Y':'Q';
    text('Keys',result?'Completed games save automatically.':
      move+(g.power?' aim · ↑ ↓ power':'')+' · '+play+' '+ui.play.toLowerCase()+
      (ui.alt?' · '+alt+' '+ui.alt.toLowerCase():''));
    c.save();c.scale(2,2);game.draw(c,g);c.restore();
  }
  function start(){
    reset();s.rec.recorded=false;g=game.init();reward='';paused=false;overlay.hidden=true;root.focus({preventScroll:true});show();
  }
  function leave(){
    reset();root.hidden=overlay.hidden=true;s.rec=null;save();close();
  }
  function more(){leave();directory();}
  function pause(value,help=false){
    reset();paused=value;overlay.hidden=!value;
    el('Panel').inert=el('Top').inert=value;
    if(value){
      const stats=s.gameStats[id];
      text('Heading',help?'How to play':'Paused');
      text('Guide',game.rules);
      text('Record',(stats?'Wins '+stats.wins+' / '+stats.games+' · Best '+stats.best+' · ':'')+'Leaving ends this round.');
      el('Resume').focus({preventScroll:true});
    }else root.focus({preventScroll:true});
  }
  function action(key,repeats=0){
    if(key==='up'||key==='down'){
      if(g.power&&!game.ui(g).locked)g.power=clamp(g.power+(key==='up'?1:-1),1,100);
    }else game.input(g,key,repeats);
  }
  function press(source,key){
    if(paused||root.hidden||held.has(source))return;
    if(g.result){
      if(key==='play')start();else if(key==='alt')more();
      return;
    }
    held.set(source,{key,wait:.29,repeats:0});
    // Retain even a tap shorter than one animation frame.
    if(['pinball','stars','ski','pull','derby','rally'].includes(id))pulses.set(key,.085);
    action(key);show();
  }
  function release(source){
    if(source==='pad'){
      for(const k of held.keys())if(String(k).startsWith('pad'))held.delete(k);
    }else held.delete(source);
  }
  for(const k of controls){
    const b=el(k[0].toUpperCase()+k.slice(1));
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();pad=false;b.setPointerCapture(e.pointerId);press(e.pointerId,k);
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>release(e.pointerId);
    b.onclick=e=>{if(!e.detail){press('click',k);release('click');}};
  }
  function point(e){
    if(paused||g.result)return;
    const b=board.getBoundingClientRect(),x=(e.clientX-b.left)*800/b.width,y=(e.clientY-b.top)*520/b.height;
    if(id==='pinball'||id==='ski'||id==='stars'){
      const k=x<400?'left':'right';
      if(held.get(e.pointerId)?.key!==k){release(e.pointerId);press(e.pointerId,k);}
    }else{game.point(g,x,y);show();}
  }
  board.onpointerdown=e=>{
    if(e.button!==0)return;
    pad=false;board.setPointerCapture(e.pointerId);point(e);
  };
  board.onpointermove=e=>{
    if(board.hasPointerCapture(e.pointerId)&&id!=='cribbage'&&id!=='sheepshead')point(e);
  };
  board.onlostpointercapture=board.onpointercancel=board.onpointerup=e=>release(e.pointerId);
  power.oninput=()=>{if(!paused&&!g.result){g.power=Number(power.value);show();}};
  el('Pause').onclick=()=>pause(true);el('Help').onclick=()=>pause(true,true);
  el('Resume').onclick=()=>pause(false);el('Games').onclick=more;
  el('Leave').onclick=el('Exit').onclick=leave;

  function focus(delta){
    const list=[...(paused?overlay:root).querySelectorAll('button:enabled,input:enabled')].filter(b=>b.offsetWidth);
    const i=list.indexOf(document.activeElement);
    list[(i+delta+list.length)%list.length]?.focus();
  }
  return {
    open(state,fromPad){
      s=state;pad=fromPad;id=s.rec.id;game=games[id];root.hidden=false;
      el('Panel').inert=el('Top').inert=false;
      text('Name',game.title);text('Venue',s.rec.v.name);
      board.setAttribute('aria-label',game.title+' board');root.dataset.game=id;
      start();
    },
    pause,leave,release,
    key(e){
      if(e.code==='Tab'){e.preventDefault();focus(e.shiftKey?-1:1);return;}
      if(e.code==='Enter'&&e.target.closest('button'))return;
      e.preventDefault();if(e.repeat)return;
      pad=false;
      if(paused){
        if(['KeyP','Escape','Space','Enter'].includes(e.code))pause(false);
      }else if(e.code==='KeyP'||e.code==='KeyH')pause(true,e.code==='KeyH');
      else if(e.code==='Escape')leave();
      else if(keys[e.code])press(e.code,keys[e.code]);
    },
    gamepad(down,tap,axes){
      if(paused){
        if(tap(9)||tap(1))pause(false);
        else if(tap(0))document.activeElement?.click();
        else if(tap(14)||tap(12))focus(-1);
        else if(tap(15)||tap(13))focus(1);
        return;
      }
      if(tap(1))return leave();
      if(tap(9)||tap(2))return pause(true,tap(2));
      const directions=[axes[0]<-.4,axes[0]>.4,axes[1]<-.4,axes[1]>.4];
      for(const [i,k] of ['left','right','up','down','alt','play'].entries()){
        const src='pad'+i;
        if(down[[14,15,12,13,3,0][i]]||directions[i]){
          if(i<4||tap(i===4?3:0)){pad=true;press(src,k);}
          if(root.hidden)return;
        }else release(src);
      }
    },
    frame(dt,reduce){
      g.reduce=reduce;
      if(paused||g.result)return;
      // Turn-based boards only advance during a shot or an opponent's turn.
      if(!held.size&&!pulses.size&&!g.running&&!(id==='pinball'&&g.ball)&&!game.ui(g).locked)return;
      const buttons={};
      for(const h of held.values()){
        buttons[h.key]=true;
        if(!['alt','play'].includes(h.key)&&(h.wait-=dt)<=0){
          action(h.key,++h.repeats);h.wait+=['cribbage','sheepshead'].includes(id)?.17:.033;
        }
      }
      elapsed+=dt;
      while(elapsed>=tick&&!g.result){
        const input={...buttons};
        for(const [k,t] of pulses){
          input[k]=true;
          if(t<=tick)pulses.delete(k);else pulses.set(k,t-tick);
        }
        game.step(g,tick,input);elapsed-=tick;
      }
      show();
    }
  };
}
