import {holdem,video,dealVideo,drawVideo,playHoldem,playerMoves,savedPoker} from './casino-poker.js';

export const craps='Craps',tabs='Wisconsin Pull-Tabs';
export const extraTables=[holdem,video,craps,tabs];
export const lines=['Pass','Don’t Pass','Any 7'];
export const points=[4,5,6,8,9,10];
export const prizes=['Miss','Cherries','Pine','Walleye','North Star'];
export const returns=[0,2,4,8,20];
const fullBox=[78,12,6,3,1];
export const ticketsLeft=box=>box.reduce((a,b)=>a+b,0);
export function ticketBox(saved){
  return Array.isArray(saved)&&saved.length===fullBox.length&&
    saved.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=fullBox[i])?saved.slice():fullBox.slice();
}
function buy(box,random){
  if(!ticketsLeft(box))box.splice(0,box.length,...fullBox);
  let chosen=Math.floor(random()*ticketsLeft(box)),kind=0;
  while(chosen>=box[kind])chosen-=box[kind++];
  box[kind]--;
  const symbols=Array(3).fill(kind);
  if(!kind){
    for(let i=0;i<3;i++)symbols[i]=1+Math.floor(random()*4);
    if(new Set(symbols).size===1)symbols[2]=symbols[0]%4+1;
  }
  return {kind:tabs,symbols,opened:0};
}
export function linePay(pick,point,total){
  if(pick==='Any 7')return total===7?5:0;
  const pass=pick==='Pass';
  if(!point){
    if(points.includes(total))return null;
    if(!pass&&total===12)return 1;
    return (total===7||total===11)===pass?2:0;
  }
  if(total!==point&&total!==7)return null;
  return (total===point)===pass?2:0;
}
const die=n=>Number.isInteger(n)&&n>=1&&n<=6;
export function savedRound(h,stake,chips){
  if(h.kind===video||h.kind===holdem)return savedPoker(h,stake,chips);
  if(h.kind===craps&&lines.slice(0,2).includes(h.pick)&&points.includes(h.point)&&
    Array.isArray(h.dice)&&h.dice.length===2&&h.dice.every(die)){
    return {kind:craps,pick:h.pick,point:h.point,dice:h.dice.slice()};
  }
  if(h.kind===tabs&&Number.isInteger(h.opened)&&h.opened>=0&&h.opened<7&&
    Array.isArray(h.symbols)&&h.symbols.length===3&&h.symbols.every(n=>Number.isInteger(n)&&n>=1&&n<=4)){
    return {kind:tabs,symbols:h.symbols.slice(),opened:h.opened};
  }
  return null;
}

export function moves(table,h,stake){
  if(table===holdem)return h?playerMoves(h,stake).map(({move,amount})=>[move,amount?move+' '+amount:move]):[['Deal']];
  if(table===video)return h?[['Draw']]:[['Deal']];
  if(table===craps)return [['Roll']];
  return h?[['Pull next'],['Open all']]:[['Buy ticket']];
}

// The stake has already been deducted when a saved ticket or hand is resumed.
export function playExtra(b,c,move,random){
  const {table}=c,{hand,stake}=b;
  if(table===craps&&!hand&&lines.includes(move)){
    c.line=move;c.result=c.round=null;
    return true;
  }
  if(table===video&&hand&&/^Hold [1-5]$/.test(move)){
    hand.held^=1<<(Number(move.at(-1))-1);
    return true;
  }
  const single=table===tabs&&hand&&/^Pull [1-3]$/.test(move);
  const bit=single?1<<(Number(move.at(-1))-1):0;
  if(single?(hand.opened&bit):!moves(table,hand,stake).some(([key])=>key===move))return false;
  if(!hand&&b.chips<stake)return false;
  c.result=null;c.elapsed=0;
  if(table===holdem)return playHoldem(b,c,move,random)??true;
  if(!hand)b.chips-=stake;
  let label,pay;
  if(table===video){
    if(!hand){
      b.hand=c.round=dealVideo(random);
      return true;
    }
    ({label,pay}=drawVideo(hand,random));
  }else if(table===craps){
    const dice=[1+Math.floor(random()*6),1+Math.floor(random()*6)];
    const total=dice[0]+dice[1],point=hand?.point||0;
    c.beforePoint=point;
    c.duration=.86;
    pay=linePay(c.line,point,total);
    c.round={kind:craps,pick:c.line,point:point||(pay===null?total:0),dice};
    if(pay===null){b.hand=c.round;return true;}
    label=total+' · '+(pay===1?'Push':pay?c.line+' wins':point&&total===7?'Seven out':'No win');
  }else{
    if(!hand){
      b.hand=c.round=buy(b.box,random);c.peel=0;
      return true;
    }
    c.peel=bit||(move==='Open all'?7^hand.opened:[1,2,4].find(flag=>!(flag&hand.opened)));
    hand.opened|=c.peel;
    c.duration=.36;
    if(hand.opened!==7)return true;
    const prize=new Set(hand.symbols).size===1?hand.symbols[0]:0;
    pay=returns[prize];
    label=prize?prizes[prize]+' ×'+pay:'No match';
  }
  return {label,paid:stake*pay,cost:stake};
}
