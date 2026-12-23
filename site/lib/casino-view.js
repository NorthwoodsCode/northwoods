import {tables,bets,stakes,playCasino,selectTable,advanceCasino,cardLabel,handTotal,symbols} from './casino.js';
import {logCaption} from './chatter.js';
import {drawClub,clearClub} from './casino-art.js';

const $=id=>document.getElementById(id);
const cheers=[
  'I said “one more spin” back in November.',
  'Another winner! Can somebody get me a bigger purse?',
  'My lucky number? Whichever one that was.',
  'They offered me a room. I said I already live at this table.',
  'Tell the plow guy to take his time. I’m on a streak!',
  'I started with ten chips and a ride home. I still have the chips.',
  'Put it on my tab. Wait, do they owe ME a tab?',
  'I’m up so much they just named a parking spot after me.'
];
const asides=[
  'She’s been winning since I still had a warranty.',
  'At this point I’m pretty sure she owns the wheel.',
  'She calls it luck. The dealer calls it a shift change.',
  'Somewhere in Michigan, a calculator just quit.'
];
function cardsText(h,hidden){
  const describe=cards=>cards.map(cardLabel).join(' ')+' ('+handTotal(cards)+')';
  return 'You '+describe(h.player)+' · Dealer '+(hidden?cardLabel(h.dealer[0])+' ?':describe(h.dealer));
}
export function casinoView(save,close){
  const room=$('casino'),canvas=$('clubArt'),menu=$('clubPause'),quote=$('clubQuote');
  const primary=$('clubPlay'),stand=$('clubStand'),stake=$('clubStake'),games=$('clubGames'),options=$('clubBets');
  let s,reduce=false,nextLine=0,line=0;
  function add(parent,label,choose){
    const button=document.createElement('button');
    button.textContent=label;button.onclick=()=>choose(label);parent.append(button);
    return button;
  }
  const tabs=tables.map(name=>add(games,name,table=>{
    if(selectTable(s,table))show();
  }));
  const picks=bets.map(name=>{
    const button=add(options,name,play);
    button.dataset.bet=name;return button;
  });
  function show(){
    const c=s.casino,b=s.club,busy=!!c.duration,hand=b.hand,refill=!hand&&!busy&&b.chips<stakes[0];
    const roulette=c.table==='Roulette',slots=c.table==='Slots';
    const bet=busy?c.result.stake:b.stake;
    $('clubBalance').textContent=String(busy?b.chips-c.result.net-bet:b.chips);
    stake.lastElementChild.textContent=bet;
    stake.setAttribute('aria-label','Stake '+bet+' chips · Change stake');
    stake.disabled=busy||!!hand||b.chips<stakes[1];stake.hidden=refill;
    options.hidden=!roulette||refill;
    tabs.forEach((button,i)=>{
      button.disabled=busy||!!hand;
      button.setAttribute('aria-pressed',String(tables[i]===c.table));
    });
    picks.forEach((button,i)=>{
      button.disabled=busy;
      button.setAttribute('aria-pressed',String(bets[i]===c.pick));
    });
    stand.hidden=!hand;
    primary.disabled=busy;
    primary.textContent=refill?'Refill':hand?'Hit':roulette||slots?'Spin':'Deal';
    let status=roulette?'Place your bet':slots?'Northern sevens':'Blackjack';
    let hint=roulette?'Single zero · '+(c.pick==='0'?'Zero pays 35 to 1':c.pick+' pays 1 to 1'):
      slots?'Pair 2× · Triple 6× · 777 pays 35×':'Get closer to 21 than the dealer';
    if(busy){
      status=slots?'Reels spinning…':'Ball in motion…';
      hint=bet+' chips'+(roulette?' on '+c.pick:' in play');
    }else if(hand){
      status='Hit or stand?';hint=cardsText(hand,true);
    }else if(c.result){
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
    save();show();
    if(!document.activeElement?.offsetWidth)primary.focus({preventScroll:true});
  }
  function pause(value){
    s.casino.paused=value;menu.hidden=!value;
    $('clubRecord').textContent=s.club.wins+' wins · '+s.club.rounds+' rounds on this trail';
    (value?$('clubResume'):primary.disabled?$('clubRules'):primary).focus({preventScroll:true});
  }
  function leave(){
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
  primary.onclick=()=>play(primary.textContent);
  stand.onclick=()=>play('Stand');stake.onclick=()=>play('Stake');
  $('clubRules').onclick=()=>pause(true);
  $('clubResume').onclick=()=>pause(false);
  $('clubExit').onclick=$('clubLeave').onclick=leave;
  function say(requested=false,won=false){
    const c=s.casino;
    const win=c.cheer&&c.table==='Roulette'&&c.result&&!c.duration?'Wins on '+c.number:'Winner';
    const wolf=!requested&&!won&&line%3===2&&s.chatter.timber;
    const who=wolf?'Timber':'Megan B.';
    const text=wolf?asides[Math.floor(line/3)%asides.length]:cheers[line%cheers.length];
    const speaking=requested||wolf||s.chatter.ambient;
    quote.firstElementChild.textContent=wolf?who:who+' · '+win;
    quote.lastElementChild.textContent=speaking?text:'';
    if(speaking)logCaption(s.chatter,who,text);
    nextLine=c.time+6;
    line++;
  }
  quote.onclick=()=>say(true);
  function frame(dt,reduced){
    reduce=reduced;
    const c=s.casino;
    if(advanceCasino(c,dt,reduce)){
      if(c.table==='Roulette')say(false,true);
      show();if(!room.contains(document.activeElement))primary.focus({preventScroll:true});
    }
    if(c.time>=nextLine)say();
    drawClub(canvas,c,!!s.club.hand,reduce);
  }
  return {
    open(state){
      s=state;line=0;nextLine=0;room.hidden=false;menu.hidden=true;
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
