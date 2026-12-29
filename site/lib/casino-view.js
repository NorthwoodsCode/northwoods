import {inCellar,tables,bets,stakes,playCasino,selectTable,advanceCasino,cardLabel,handTotal,symbols} from './casino.js';
import {extraTables,moves,tabs as pullTabs} from './casino-games.js';
import {holdem} from './casino-poker.js';
import {renderTable,tableRules} from './casino-tables.js';
import {casinoCaption} from './chatter.js';
import {drawClub,clearClub} from './casino-art.js';

const $=id=>document.getElementById(id);
function cardsText(h,hidden){
  const describe=cards=>cards.map(cardLabel).join(' ')+' ('+handTotal(cards)+')';
  return 'You '+describe(h.player)+' · Dealer '+(hidden?cardLabel(h.dealer[0])+' ?':describe(h.dealer));
}
export function casinoView(save,close){
  const room=$('casino'),canvas=$('clubArt'),menu=$('clubPause'),quote=$('clubQuote');
  const primary=$('clubPlay'),stand=$('clubStand'),stake=$('clubStake'),games=$('clubGames'),options=$('clubBets');
  const surface=$('clubTable'),raise=$('clubRaise');
  let s,reduce=false,nextLine=0;
  function add(parent,label,choose){
    const button=document.createElement('button');
    button.textContent=label;button.onclick=()=>choose(label);parent.append(button);
    return button;
  }
  const tabs=tables.map(name=>{
    const button=add(games,name===pullTabs?'Pull-Tabs':name,()=>{
      if(selectTable(s,name)){show();say();}
    });
    if(name===pullTabs)button.setAttribute('aria-label',name);
    return button;
  });
  const picks=bets.map(name=>{
    const button=add(options,name,play);
    button.dataset.bet=name;return button;
  });
  function action(button,option,busy){
    button.hidden=!option;
    button.disabled=busy||!option;
    button.dataset.move=option?.[0]??'';
    button.textContent=option?.[1]??option?.[0]??'';
  }
  function show(move){
    const c=s.casino,b=s.club,busy=!!c.duration,hand=b.hand,refill=!hand&&!busy&&b.chips<stakes[0];
    const roulette=c.table==='Roulette',slots=c.table==='Slots',extra=extraTables.includes(c.table);
    const bet=busy&&c.result?c.result.stake:b.stake;
    $('clubBalance').textContent=String(busy&&c.result?b.chips-c.result.net-bet:b.chips);
    surface.hidden=!extra;
    room.classList.toggle('extended',extra);
    room.dataset.game=c.table;
    canvas.setAttribute('aria-hidden',String(extra));
    $('clubTitle').textContent=c.table;
    $('clubGuide').textContent=tableRules(c.table,c.wittenberg);
    stake.lastElementChild.textContent=bet;
    stake.setAttribute('aria-label','Stake '+bet+' chips · Change stake');
    stake.disabled=busy||!!hand||b.chips<stakes[1];stake.hidden=refill||!!hand&&c.table===holdem;
    options.hidden=!roulette||refill;
    tabs.forEach((button,i)=>{
      button.disabled=busy||!!hand;
      button.setAttribute('aria-pressed',String(tables[i]===c.table));
    });
    picks.forEach((button,i)=>{
      button.disabled=busy;
      button.setAttribute('aria-pressed',String(bets[i]===c.pick));
    });
    const actions=refill?[['Refill']]:extra?moves(c.table,hand,b.stake):
      hand?[['Hit'],['Stand']]:[[roulette||slots?'Spin':'Deal']];
    const raising=hand&&c.table===holdem&&actions.length===3;
    action(primary,actions[0],busy);
    action(stand,actions.length>1?actions.at(-1):null,busy);
    action(raise,raising?actions[1]:null,busy);
    let status=roulette?'Place your bet':slots?'Northern sevens':'Blackjack';
    let hint=roulette?'Single zero · '+(c.pick==='0'?'Zero pays 35 to 1':c.pick+' pays 1 to 1'):
      slots?'Pair 2× · Triple 6× · 777 pays 35×':'Get closer to 21 than the dealer';
    if(extra){
      const focus=surface.contains(document.activeElement)?document.activeElement.dataset.move:null;
      ({status,hint}=renderTable(surface,c,b,move));
      if(focus)surface.querySelector('[data-move="'+focus+'"]:enabled')?.focus({preventScroll:true});
    }else if(busy){
      status=slots?'Reels spinning…':'Ball in motion…';
      hint=bet+' chips'+(roulette?' on '+c.pick:' in play');
    }else if(hand){
      status='Hit or stand?';hint=cardsText(hand,true);
    }
    if(!busy&&c.result){
      const {net,label}=c.result;
      status=label+' · '+(net===0?'Stake returned':(net>0?'+':'−')+Math.abs(net)+' chips');
      if(c.cards)hint=cardsText(c.cards,false);
      if(slots)hint=c.reels.map(i=>symbols[i]).join('  ')+' · Spin again';
    }
    if(refill)hint='Take 100 free play chips to keep playing.';
    $('clubStatus').textContent=status;
    $('clubHint').textContent=hint;
  }
  function play(move){
    if(!playCasino(s,move))return;
    save();show(move);
    if(!document.activeElement?.offsetWidth)primary.focus({preventScroll:true});
  }
  function pause(value){
    s.casino.paused=value;menu.hidden=!value;
    for(const node of [games.parentElement,$('clubFloor'),$('clubDesk')])node.inert=value;
    if(value)menu.firstElementChild.scrollTop=0;
    $('clubRecord').textContent=s.club.wins+' wins · '+s.club.rounds+' rounds on this trail';
    (value?$('clubResume'):primary.disabled?$('clubRules'):primary).focus({preventScroll:true});
  }
  function leave(){
    if(s.casino.paused)pause(false);
    room.hidden=menu.hidden=true;
    clearClub(canvas);s.casino=null;save();close();
  }
  function cycle(direction){
    const list=[...(s.casino.paused?menu:room).querySelectorAll('button:enabled')].filter(b=>b.offsetWidth);
    const i=list.indexOf(document.activeElement);
    list[(i+direction+list.length)%list.length].focus({preventScroll:true});
  }
  function activate(){
    const b=document.activeElement;
    if(room.contains(b)&&b.tagName==='BUTTON'&&!b.disabled)b.click();
    else if(s.casino.paused)pause(false);
    else primary.click();
  }
  for(const button of [primary,stand,raise])button.onclick=()=>play(button.dataset.move);
  surface.onclick=e=>{
    const button=e.target.closest('button:enabled');
    if(button)play(button.dataset.move);
  };
  stake.onclick=()=>play('Stake');
  $('clubRules').onclick=()=>pause(true);
  $('clubResume').onclick=()=>pause(false);
  $('clubExit').onclick=$('clubLeave').onclick=leave;
  function say(requested=false,spun=false){
    const c=s.casino;
    const {who,line}=casinoCaption(s,requested,spun);
    quote.firstElementChild.textContent=who==='Megan B.'&&c.table==='Roulette'?who+' · Green 0':who;
    quote.lastElementChild.textContent=line;
    nextLine=c.time+(c.reply?4:10);
  }
  quote.onclick=()=>say(true);
  function frame(dt,reduced){
    reduce=reduced;
    const c=s.casino;
    if(advanceCasino(c,dt,reduce)){
      if(c.table==='Roulette')say(false,true);
      show();if(!room.contains(document.activeElement))primary.focus({preventScroll:true});
    }
    if(!c.duration&&c.time>=nextLine)say();
    drawClub(canvas,c,!!s.club.hand,reduce);
  }
  return {
    open(state){
      s=state;nextLine=0;room.hidden=false;menu.hidden=true;
      const secret=inCellar(s);
      const local=s.casino.wittenberg;
      room.classList.toggle('wittenberg',local);
      $('clubName').textContent=local?'Ho-Chunk Gaming':secret?'The Cellar':'Aurora Casino';
      $('clubTown').textContent=local?'Wittenberg, WI':secret?'Pine Junction':'Watersmeet, MI';
      quote.setAttribute('aria-label',local?'Talk to Robin':'Talk to Megan B.');
      room.setAttribute('aria-label',$('clubName').textContent);
      show();frame(0,reduce);primary.focus({preventScroll:true});
    },
    frame,pause,leave,release(){},
    key(e){
      e.preventDefault();if(e.repeat)return;
      if(e.code==='Escape')return s.casino.paused?pause(false):leave();
      if(e.code==='KeyP')return pause(!s.casino.paused);
      if(['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
        return cycle(e.shiftKey||['ArrowLeft','ArrowUp'].includes(e.code)?-1:1);
      }
      if(e.code==='Space'||e.code==='Enter')activate();
    },
    gamepad(down,tap){
      if(tap(1))return s.casino.paused?pause(false):leave();
      if(tap(9))return pause(!s.casino.paused);
      if(tap(14)||tap(12))cycle(-1);
      if(tap(15)||tap(13))cycle(1);
      if(tap(0))activate();
    }
  };
}
