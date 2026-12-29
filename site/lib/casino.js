import {cellar} from './junction.js';
import {watersmeet,casinoHall} from './lakeland.js';
import {floorGame} from './wittenberg.js';
import {extraTables,lines,playExtra,savedRound,ticketBox} from './casino-games.js';

// Complimentary play chips belong only to this trail. No cash value or exchange.
export const stakes=[2,10,20];
export const tables=['Roulette','Blackjack','Slots',...extraTables];
export const bets=['Red','Black','Odd','Even','0'];
export const pockets=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const colorOf=n=>!n?'Green':pockets.indexOf(n)%2?'Red':'Black';
export const symbols=['7','★','♠','♦','♥','♣','☾'];
export const cardLabel=n=>'A23456789TJQK'[n%13].replace('T','10')+'♠♥♣♦'[Math.floor(n/13)];
export function handTotal(cards){
  let sum=0;
  for(const n of cards)sum+=Math.min(n%13+1,10);
  return sum<=11&&cards.some(n=>n%13===0)?sum+10:sum;
}
export function roulettePays(pick,n){
  if(!n)return pick==='0'?36:0;
  return pick===colorOf(n)||pick===(n%2?'Odd':'Even')?2:0;
}
export function slotPays(reels){
  const kinds=new Set(reels).size;
  if(kinds===1)return reels[0]===0?35:6;
  return kinds===2?2:0;
}
const count=(value,fallback=0)=>Number.isSafeInteger(value)&&value>=0?value:fallback;
function savedHand(h){
  if(!Array.isArray(h?.player)||!Array.isArray(h?.dealer)||h.dealer.length!==2||
     h.player.length<2||h.player.length>21)return null;
  const all=[...h.player,...h.dealer];
  if(new Set(all).size!==all.length||!all.every(n=>Number.isInteger(n)&&n>=0&&n<52)||
    handTotal(h.player)>=21||handTotal(h.dealer)>=21)return null;
  return {player:[...h.player],dealer:[...h.dealer]};
}
export function casinoRecord(data){
  const chips=count(data?.chips,100),rounds=count(data?.rounds);
  let stake=stakes.includes(data?.stake)?data.stake:10;
  const hand=data?.hand?.kind?savedRound(data.hand,stake,chips):savedHand(data?.hand);
  if(!hand&&stake>chips)stake=stakes[0];
  return {chips,stake,rounds,wins:Math.min(rounds,count(data?.wins)),hand,
    button:count(data?.button)%3,box:ticketBox(data?.box)};
}
export const inCellar=s=>s.rumors?.done.has('house')&&Math.hypot(s.x-cellar.x,s.z-cellar.z)<3.5;
export function casinoEntrance(s){
  return (floorGame(s)||inCellar(s)||Math.abs(s.x-watersmeet.x)<3.8&&s.z<watersmeet.z+2&&s.z>casinoHall.z+casinoHall.d)&&
    !s.rec&&!s.sled&&!s.casino&&!s.darts&&!s.fishing&&!s.room&&!s.boss&&!s.lift&&!s.vertical&&
    s.stage!==2&&!s.events.run&&!(s.dash>s.time)&&!s.shots.some(p=>!p.done);
}
export function enterCasino(s){
  if(!casinoEntrance(s))return;
  s.vx=s.vz=s.pace=s.until=0;s.aim=false;
  const game=floorGame(s);
  if(s.waypoint===watersmeet||game&&s.waypoint?.name==='Ho-Chunk Gaming')s.waypoint=s.path=null;
  const {hand}=s.club;
  s.casino={wittenberg:!!game,table:hand?.kind??(hand?'Blackjack':game??'Roulette'),pick:'Red',number:0,reels:[1,0,1],
    cards:hand?.kind?null:hand,round:hand?.kind?hand:null,line:hand?.pick??lines[0],peel:0,
    elapsed:0,duration:0,time:0,cheer:0,result:null,paused:false};
}
export function selectTable(s,table){
  const c=s.casino;
  if(!c||c.paused||c.duration||s.club.hand||!tables.includes(table)||c.table===table)return false;
  c.table=table;c.result=c.round=c.cards=c.reply=null;c.peel=0;
  return true;
}
// Draw without replacement. Only the dealt cards have to survive a reload.
function draw(hand,random){
  const used=new Set([...hand.player,...hand.dealer]);
  let index=Math.floor(random()*(52-used.size));
  for(let n=0;n<52;n++)if(!used.has(n)&&index--===0)return n;
}
function blackjack(s,move,random){
  const c=s.casino,b=s.club;
  if(move==='Deal'){
    const h=b.hand=c.cards={player:[],dealer:[]};
    for(let i=0;i<2;i++){
      h.player.push(draw(h,random));h.dealer.push(draw(h,random));
    }
    const player=handTotal(h.player)===21,dealer=handTotal(h.dealer)===21;
    if(player&&dealer)return ['Push',1];
    if(player)return ['Blackjack!',2.5];
    if(dealer)return ['Dealer blackjack',0];
    return;
  }
  const h=b.hand;
  if(move==='Hit')h.player.push(draw(h,random));
  const player=handTotal(h.player);
  if(player>21)return ['Bust · '+player,0];
  if(move==='Hit'&&player<21)return;
  while(handTotal(h.dealer)<17)h.dealer.push(draw(h,random));
  const dealer=handTotal(h.dealer);
  if(dealer>21)return ['Dealer busts',2];
  return player>dealer?['You win',2]:player===dealer?['Push',1]:['Dealer wins',0];
}
// All games settle before the reveal animation. A reload cannot pay twice.
function settle(b,c,label,paid,cost){
  b.hand=null;
  b.chips+=paid;b.rounds++;
  if(paid>cost)b.wins++;
  c.result={label,net:paid-cost,stake:cost};
  c.elapsed=0;
  if(b.stake>b.chips)b.stake=stakes[0];
  return true;
}
export function playCasino(s,move,random=Math.random){
  const c=s.casino,b=s.club;
  if(!c||c.paused||c.duration)return false;
  if(!b.hand&&b.chips<stakes[0]){
    if(move!=='Refill')return false;
    b.chips=100;b.stake=10;c.result=c.round=c.cards=null;
    return true;
  }
  if(!b.hand&&move==='Stake'){
    const options=stakes.filter(n=>n<=b.chips);
    b.stake=options[(options.indexOf(b.stake)+1)%options.length];
    return true;
  }
  if(c.table==='Roulette'&&bets.includes(move)){
    c.pick=move;
    return true;
  }
  if(extraTables.includes(c.table)){
    const result=playExtra(b,c,move,random);
    if(typeof result==='boolean')return result;
    return settle(b,c,result.label,result.paid,result.cost);
  }
  if(b.hand?!['Hit','Stand'].includes(move):move!==(c.table==='Blackjack'?'Deal':'Spin'))return false;
  const stake=b.stake;
  let outcome;
  if(!b.hand){
    if(b.chips<stake)return false;
    b.chips-=stake;
  }
  c.result=null;
  if(c.table==='Roulette'){
    const n=c.number=Math.floor(random()*37);
    c.duration=2.5;
    outcome=[n+' '+colorOf(n),roulettePays(c.pick,n)];
  }else if(c.table==='Slots'){
    c.reels=Array.from({length:3},()=>Math.floor(random()*symbols.length));
    c.duration=1.65;
    const pay=slotPays(c.reels);
    outcome=[pay===35?'Triple 7!':pay===6?'Three alike!':pay?'Pair':'No match',pay];
  }else{
    outcome=blackjack(s,move,random);
    if(!outcome)return true;
    b.hand=null;
  }
  const [label,pay]=outcome;
  return settle(b,c,label,stake*pay,stake);
}
export function advanceCasino(c,dt,reduce){
  if(c.paused)return false;
  c.time+=dt;
  if(!c.duration)return false;
  c.elapsed+=dt;
  if(!reduce&&c.elapsed<c.duration)return false;
  c.duration=c.elapsed=0;
  if(c.table==='Roulette')c.cheer=c.time;
  return true;
}
