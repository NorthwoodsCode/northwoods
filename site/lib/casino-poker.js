// Cards use the same suit-major 0..51 numbering as blackjack.
export const holdem='Texas Hold’em',video='Video Poker';
export const players=['Timber','Cal','Lou'];
export const streets={0:'Pre-flop',3:'Flop',4:'Turn',5:'River'};
export const hands=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush','Royal flush'];
export const payTable=[0,1,2,3,4,6,9,25,50,800];
const rank=n=>n%13===0?14:n%13+1;

function draw(used,random){
  let k=Math.floor(random()*(52-used.length));
  for(let i=0;i<52;i++)if(!used.includes(i)&&k--===0)return i;
}
function five(cards){
  const ranks=cards.map(rank).sort((a,b)=>b-a);
  const counts=new Map();
  for(const r of ranks)counts.set(r,(counts.get(r)||0)+1);
  // Sort by multiplicity first, then rank. The rest of the list is the kicker order.
  const group=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)||b-a);
  const flush=cards.every(n=>Math.floor(n/13)===Math.floor(cards[0]/13));
  const high=group.length!==5?0:ranks[0]-ranks[4]===4?ranks[0]:ranks[0]===14&&ranks[1]===5?5:0;
  const first=counts.get(group[0]),second=counts.get(group[1]);
  const kind=flush&&high?(high===14?9:8):first===4?7:first===3&&second===2?6:
    flush?5:high?4:first===3?3:second===2?2:first===2?1:0;
  const tie=high?[high]:group;
  let score=kind;
  for(let i=0;i<5;i++)score=score*15+(tie[i]||0);
  return {kind,score,name:hands[kind],top:tie[0]};
}

// Enumerate all 21 five-card choices at showdown, including playing the board.
export function pokerHand(cards){
  let best;
  function choose(start,hand){
    if(hand.length===5){
      const value=five(hand);
      if(!best||value.score>best.score)best=value;
      return;
    }
    for(let i=start;i<=cards.length-5+hand.length;i++){
      hand.push(cards[i]);choose(i+1,hand);hand.pop();
    }
  }
  choose(0,[]);
  return best;
}
export function videoPay(cards){
  const h=pokerHand(cards);
  const low=h.kind===1&&h.top<11;
  return {label:low?'Low pair':h.kind===1?'Jacks or better':h.name,pay:low?0:payTable[h.kind]};
}
export function dealVideo(random){
  const cards=[];
  while(cards.length<5)cards.push(draw(cards,random));
  return {kind:video,cards,held:0};
}
export function drawVideo(h,random){
  const used=h.cards.slice();
  for(let i=0;i<5;i++)if(!(h.held&(1<<i))){
    const n=draw(used,random);
    used.push(n);h.cards[i]=n;
  }
  return videoPay(h.cards);
}

export const pot=h=>h.paid.reduce((a,b)=>a+b,0);
const live=h=>[0,1,2].filter(i=>!h.folded[i]);
function pay(h,i,amount,action){
  h.paid[i]+=amount;h.street[i]+=amount;
  h.actions[i]=action;
}
// Equal effective stacks mean every bet can be called without side pots.
// Open for one stake, with at most one further raise on each street.
function options(h,i,stake){
  const high=Math.max(...h.street),due=high-h.street[i];
  const extra=Math.min(stake,h.stack-h.paid[i]-due);
  const moves=[{move:due?'Call':'Check',amount:due}];
  if(extra>0&&high<2*stake)moves.push({move:high?'Raise':'Bet',amount:due+extra});
  moves.push({move:'Fold',amount:0});
  return moves;
}
export const playerMoves=(h,stake)=>options(h,0,stake);
function opponent(h,i,moves,random){
  // Neither player can see another seat's cards. Cal waits for a hand,
  // Lou bluffs more often and will chase a weaker pair.
  const [a,b]=h.hole[i].map(rank),suited=Math.floor(h.hole[i][0]/13)===Math.floor(h.hole[i][1]/13);
  let strength;
  if(!h.board.length)strength=a===b?.6+a/40:(a+b)/44+(suited?.1:0)+(Math.abs(a-b)===1?.05:0);
  else{
    const best=pokerHand([...h.hole[i],...h.board]);
    strength=best.kind>=2?.88:best.kind===1?.31+best.top/38:Math.max(a,b)/46;
  }
  const loose=i===2;
  const bluff=loose?.22:.055;
  if(moves.length===3&&random()<bluff+Math.max(0,strength-.42)*1.35)return moves[1];
  if(moves[0].amount&&random()>strength+(loose?.44:.19))return moves.at(-1);
  return moves[0];
}
function act(h,i,choice){
  const {move,amount}=choice;
  if(move==='Fold')h.folded[i]=true;
  pay(h,i,amount,move);
  h.left=move==='Bet'||move==='Raise'?live(h).length-1:h.left-1;
}
function finish(h){
  const active=live(h);
  let winners=active;
  if(active.length>1){
    h.showdown=true;
    const scores=h.hole.map(pair=>pokerHand([...pair,...h.board]));
    const best=Math.max(...active.map(i=>scores[i].score));
    winners=active.filter(i=>scores[i].score===best);
    h.best=scores[winners[0]].name;
  }
  h.winners=winners;
  // Award odd chips clockwise from the button.
  const order=[1,2,3].map(n=>(h.button+n)%3).filter(i=>winners.includes(i));
  const total=pot(h);
  const paid=winners.includes(0)?Math.floor(total/winners.length)+Number(order.indexOf(0)<total%winners.length):0;
  const label=h.folded[0]?'You folded':winners.length>1?'Split pot':winners[0]===0?'You win':players[winners[0]]+' wins';
  return {label,paid,cost:h.paid[0]};
}
function runTable(h,turn,stake,random){
  while(true){
    const active=live(h);
    if(active.length===1)return finish(h);
    if(!h.left){
      if(h.board.length===5)return finish(h);
      const count=h.board.length?1:3;
      for(let n=0;n<count;n++)h.board.push(draw([...h.hole.flat(),...h.board],random));
      h.street.fill(0);
      h.left=active.length;
      turn=(h.button+1)%3;
    }
    if(!h.folded[turn]){
      if(h.paid[turn]===h.stack)h.left--;
      else if(turn===0)return null;
      else act(h,turn,opponent(h,turn,options(h,turn,stake),random));
    }
    turn=(turn+1)%3;
  }
}

export function playHoldem(b,c,move,random){
  let h=b.hand,turn=1,previous=0;
  if(!h){
    const used=[];
    while(used.length<6)used.push(draw(used,random));
    h=c.round=b.hand={kind:holdem,button:b.button,stack:b.chips,hole:[[used[0],used[3]],[used[1],used[4]],[used[2],used[5]]],
      board:[],street:[0,0,0],paid:[0,0,0],folded:[false,false,false],actions:['','',''],left:3};
    turn=h.button;
    b.button=(b.button+1)%3;
    pay(h,(turn+1)%3,b.stake/2,'Small blind');
    pay(h,(turn+2)%3,b.stake,'Big blind');
  }else{
    previous=h.paid[0];
    act(h,0,playerMoves(h,b.stake).find(choice=>choice.move===move));
  }
  const outcome=runTable(h,turn,b.stake,random);
  b.chips-=h.paid[0]-previous;
  return outcome;
}

export function validCards(cards,size){
  return Array.isArray(cards)&&cards.length===size&&new Set(cards).size===size&&
    cards.every(n=>Number.isInteger(n)&&n>=0&&n<52);
}
export function savedPoker(h,stake,chips){
  if(h.kind===video){
    if(validCards(h.cards,5)&&Number.isInteger(h.held)&&h.held>=0&&h.held<32)return {kind:video,cards:h.cards.slice(),held:h.held};
    return null;
  }
  const {hole,board,button,stack,street,paid,folded,actions,left}=h;
  const three=list=>Array.isArray(list)&&list.length===3;
  if(!three(hole)||!hole.every(pair=>validCards(pair,2))||!Array.isArray(board)||!Object.hasOwn(streets,board.length)||
    !validCards([...hole.flat(),...board],6+board.length)||![0,1,2].includes(button)||
    !Number.isSafeInteger(stack)||stack<stake||!three(paid)||!three(street)||!three(actions)||!three(folded)||
    !folded.every(f=>typeof f==='boolean')||folded[0]||live(h).length<2||
    !Number.isInteger(left)||left<1||left>live(h).length||stack-paid[0]!==chips||!chips||
    !actions.every(a=>['','Small blind','Big blind','Call','Raise','Bet','Check','Fold'].includes(a))||
    !paid.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=Math.min(8*stake,stack)&&Number.isInteger(street[i])&&
      street[i]>=0&&street[i]<=Math.min(v,2*stake)&&
      (folded[i]||v-street[i]===paid[0]-street[0])))return null;
  return {kind:holdem,button,stack,hole:hole.map(pair=>pair.slice()),board:board.slice(),left,
    street:street.slice(),paid:paid.slice(),actions:actions.slice(),folded:folded.slice()};
}
