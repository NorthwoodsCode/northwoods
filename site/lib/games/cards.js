import {finish} from './table.js';
import {box,dot,line,label,shade,ivory,gold,red,ink,mint} from './art.js';

const rank=n=>n%13,suit=n=>Math.floor(n/13),pip=n=>Math.min(rank(n)+1,10);
const face=n=>'A23456789TJQK'[rank(n)].replace('T','10');
const symbol=n=>'♠♥♣♦'[suit(n)],tag=n=>face(n)+symbol(n);
const names=['Timber','Lou','Barb'];
function deck(sheep){
  const d=Array.from({length:52},(_,i)=>i).filter(n=>!sheep||!rank(n)||rank(n)>=6);
  for(let j=d.length-1;j;j--){
    const i=Math.floor(Math.random()*(j+1));
    [d[i],d[j]]=[d[j],d[i]];
  }
  return d;
}
const remove=(hand,n)=>hand.splice(hand.indexOf(n),1);
const byRank=(a,b)=>rank(a)-rank(b);
const sum=(cards,value)=>cards.reduce((s,n)=>s+value(n),0);
const run=cards=>new Set(cards.map(rank)).size===cards.length&&
  Math.max(...cards.map(rank))-Math.min(...cards.map(rank))===cards.length-1;

// Count all fifteens and pairs, but only maximal runs (including duplicate
// runs made with a different member of a pair).
export function cribPoints(hand,cut,crib=false){
  const cards=[...hand,cut];
  let score=Number(hand.some(n=>rank(n)===10&&suit(n)===suit(cut)));
  if(hand.every(n=>suit(n)===suit(hand[0])))score+=suit(cut)===suit(hand[0])?5:crib?0:4;
  let length=0,runs=0;
  for(let mask=1;mask<32;mask++){
    const pick=cards.filter((n,j)=>mask&(1<<j));
    if(sum(pick,pip)===15)score+=2;
    if(pick.length===2&&rank(pick[0])===rank(pick[1]))score+=2;
    if(pick.length>=Math.max(length,3)&&run(pick)){
      if(length<pick.length)runs=0;
      length=pick.length;runs++;
    }
  }
  return score+runs*length;
}
export function pegPoints(stack){
  const count=sum(stack,pip);
  let equal=1;
  while(equal<stack.length&&rank(stack.at(-1-equal))===rank(stack.at(-1)))equal++;
  const pts=count===15||count===31?2:0;
  if(equal>1)return pts+equal*(equal-1);
  for(let n=stack.length;n>=3;n--)if(run(stack.slice(-n)))return pts+n;
  return pts;
}
function deal(g){
  g.deal++;
  const cards=deck(false);
  Object.assign(g,{hands:[cards.splice(0,6).sort(byRank),cards.splice(0,6)],starter:cards[0],cut:null,
    phase:'discard',selected:[],cursor:0,stack:[],message:'Choose two cards for '+(g.dealer?'Lou’s crib.':'your crib.')});
}
function award(g,i,pts){
  g.scores[i]+=pts;
  if(g.scores[i]>=g.goal)finish(g,i===0,Math.min(g.goal,g.scores[0]),g.scores.join(' – ')+' · '+g.message);
}
function discard(g){
  const [mine,theirs]=g.hands;
  // Evaluate keeps against plausible cuts without looking at the real one.
  let best=-Infinity,keep;
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
    const four=theirs.filter((n,k)=>k!==i&&k!==j);
    let value=0;
    for(let k=0;k<52;k+=4)if(!theirs.includes(k))value+=cribPoints(four,k);
    const drop=[theirs[i],theirs[j]];
    value+=(g.dealer?1:-1)*(sum(drop,pip)===15||rank(drop[0])===rank(drop[1])?20:0);
    if(value>best){best=value;keep=four;}
  }
  g.crib=[...g.selected,...theirs.filter(n=>!keep.includes(n))];
  g.selected.forEach(n=>remove(mine,n));g.selected=[];
  g.hands[1]=keep;g.kept=g.hands.map(h=>[...h]);g.cut=g.starter;
  g.phase='peg';g.side=1-g.dealer;g.message='Starter '+tag(g.cut);
  if(rank(g.cut)===10){g.message+=' · Heels +2';award(g,g.dealer,2);}
}
function canPeg(g,n){return sum(g.stack,pip)+pip(n)<=31;}
function peg(g,n){
  const i=g.side;
  remove(g.hands[i],n);g.stack.push(n);
  const count=sum(g.stack,pip);
  let pts=pegPoints(g.stack);
  g.side=1-i;
  const can=j=>g.hands[j].some(card=>canPeg(g,card));
  const reset=!can(g.side)&&!can(i);
  if(reset&&count!==31)pts++;
  g.message=names[i]+' · '+tag(n)+' for '+count+(pts?'  +'+pts:'');
  award(g,i,pts);
  if(g.result)return;
  if(reset){
    if(count!==31)g.message+=' · Last card';
    g.last=g.stack;g.stack=[];
    if(!g.hands[g.side].length)g.side=i;
    if(!g.hands[i].length&&!g.hands[1-i].length){
      g.phase='show';g.countIndex=0;g.side=0;
    }
  }else{
    g.last=null;
    if(!can(g.side)){g.message+=' · Go';g.side=i;}
  }
}
function show(g){
  const crib=g.countIndex===2,i=g.countIndex?g.dealer:1-g.dealer;
  g.last=crib?g.crib:g.kept[i];
  const pts=cribPoints(g.last,g.cut,crib);
  g.message=names[i]+(crib?' · Crib':' · Hand')+' +'+pts;
  award(g,i,pts);g.countIndex++;
  if(crib)g.phase='deal';
}
function cpuPeg(g){
  const value=n=>pegPoints([...g.stack,n])*10-(sum(g.stack,pip)+pip(n)===5?3:0)+pip(n)/12;
  peg(g,g.hands[1].filter(n=>canPeg(g,n)).sort((a,b)=>value(b)-value(a))[0]);
}

// Three-handed picker alone. Diamonds, queens and jacks share a suit.
const trump=[37,11,24,50,36,10,23,49,39,48,51,47,46,45];
const fail=[0,9,12,8,7,6];
export const sheepSuit=n=>trump.includes(n)?3:suit(n);
export const sheepPoints=n=>[11,0,0,0,0,0,0,0,0,10,2,3,4][rank(n)];
function strength(n){return trump.includes(n)?30-trump.indexOf(n):6-fail.indexOf(rank(n));}
const strongest=(a,b)=>strength(b)-strength(a);
export function trickWinner(trick){
  const led=sheepSuit(trick[0].n);
  return trick.filter(p=>[led,3].includes(sheepSuit(p.n))).sort((a,b)=>strongest(a.n,b.n))[0].side;
}
export function follows(hand,lead,n){
  return lead==null||sheepSuit(n)===sheepSuit(lead)||!hand.some(card=>sheepSuit(card)===sheepSuit(lead));
}
function beginTricks(g){
  g.hands[g.picker]=g.hands[g.picker].filter(n=>!g.selected.includes(n));
  g.scores[g.picker]=sum(g.selected,sheepPoints);
  g.selected=[];g.phase='trick';g.side=0;g.message='Lead any card.';
}
function pick(g,pass){
  g.picker=pass?(sum(g.hands[1],strength)>sum(g.hands[2],strength)?1:2):0;
  const hand=g.hands[g.picker];
  hand.push(...g.blind);hand.sort(strongest);
  if(pass){
    const value=n=>sheepPoints(n)-strength(n)*.7;
    g.selected=[...hand].sort((a,b)=>value(b)-value(a)).slice(0,2);
    beginTricks(g);
  }else{
    g.phase='bury';g.message='Bury two cards. Their points are yours.';
  }
}
function trick(g,n){
  const i=g.side;
  remove(g.hands[i],n);
  g.stack.push({side:i,n});g.side=(i+1)%3;
  if(g.stack.length<3)return;
  const winner=trickWinner(g.stack),pts=sum(g.stack,p=>sheepPoints(p.n));
  g.scores[winner]+=pts;g.side=winner;
  g.message=names[winner]+' takes '+pts+' points.';
  g.phase='collect';
  if(g.hands[0].length)return;
  const total=g.scores[g.picker],won=(total>=61)===(g.picker===0);
  finish(g,won,g.picker===0?total:120-total,'Picker '+total+' · Defense '+(120-total));
}
function cpuTrick(g){
  const i=g.side,h=g.hands[i],lead=g.stack[0]?.n;
  const legal=h.filter(n=>follows(h,lead,n)).sort(strongest);
  let n=legal[0];
  if(lead!=null){
    const partner=i!==g.picker&&trickWinner(g.stack)!==g.picker;
    const wins=legal.filter(n=>trickWinner([...g.stack,{side:i,n}])===i);
    n=partner?legal.sort((a,b)=>sheepPoints(b)-sheepPoints(a))[0]:
      wins.at(-1)??legal.sort((a,b)=>sheepPoints(a)-sheepPoints(b))[0];
  }
  trick(g,n);
}

const waiting=g=>g.side>0&&['peg','trick'].includes(g.phase);
function playable(g,n){
  if(waiting(g))return false;
  if(g.phase==='peg')return canPeg(g,n);
  if(g.phase==='trick')return follows(g.hands[0],g.stack[0]?.n,n);
  return g.phase==='discard'||g.phase==='bury';
}
function resetCursor(g){
  g.cursor=Math.max(0,g.hands[0].findIndex(n=>playable(g,n)));g.delay=.72;
}
function input(g,key){
  if(waiting(g))return;
  const hand=g.hands[0],n=hand[g.cursor];
  if(key==='left'||key==='right'){
    if(!hand.length)return;
    for(let i=0;i<hand.length;i++){
      g.cursor=(g.cursor+(key==='left'?-1:1)+hand.length)%hand.length;
      if(playable(g,hand[g.cursor]))break;
    }
    return;
  }
  if(key==='alt'){
    if(g.phase==='pick')pick(g,true);
    else if(g.phase==='discard'&&g.deal===1&&!g.selected.length)g.goal=g.goal===61?121:61;
    else if(g.phase==='discard'||g.phase==='bury')g.selected=[];
    else return;
  }else if(key==='play'){
    if(g.phase==='pick')pick(g,false);
    else if(g.phase==='collect'){g.stack=[];g.phase='trick';}
    else if(g.phase==='show')show(g);
    else if(g.phase==='deal'){g.dealer=1-g.dealer;g.last=null;deal(g);}
    else if(!playable(g,n))return;
    else if(g.phase==='peg')peg(g,n);
    else if(g.phase==='trick')trick(g,n);
    else{
      if(g.selected.includes(n))remove(g.selected,n);else g.selected.push(n);
      if(g.selected.length<2){
        if(g.selected.length)g.cursor=(g.cursor+1)%hand.length;
        return;
      }
      if(g.sheep)beginTricks(g);else discard(g);
    }
  }else return;
  resetCursor(g);
}
function step(g,dt){
  if(waiting(g)&&(g.delay-=dt)<=0){
    if(g.sheep)cpuTrick(g);else cpuPeg(g);
    resetCursor(g);
  }
}
function handSlots(g){
  const count=g.hands[0].length,w=Math.min(90,728/count);
  return g.hands[0].map((n,i)=>({x:400+(i-(count-1)/2)*(w+3),y:g.selected.includes(n)?398:425,w,n}));
}
function point(g,x,y){
  const i=handSlots(g).findIndex(p=>Math.abs(p.x-x)<=p.w/2&&Math.abs(p.y-y)<65);
  if(i<0||!playable(g,g.hands[0][i]))return;
  g.cursor=i;input(g,'play');
}
function card(c,n,x,y,w,highlight,dim){
  c.save();c.translate(x,y);c.scale(w/86,w/86);
  box(c,-42,-54,86,120,'#00141666',8);
  if(highlight)box(c,-48,-65,96,130,gold,12);
  box(c,-43,-60,86,120,dim?'#95b4a7':'#fff6dc',8);
  const col=[1,3].includes(suit(n))?'#b23032':'#182c39';
  label(c,face(n),-25,-37,35,col);
  c.textBaseline='middle';c.textAlign='center';c.fillStyle=col;
  c.font='24px serif';c.fillText(symbol(n),22,-36);
  c.font='58px serif';c.fillText(symbol(n),0,19);
  c.restore();
}
function draw(c,g){
  box(c,0,0,800,520,shade(c,0,520,'#0a3133','#175851','#0b3a35'));
  if(g.sheep){
    label(c,'TRUMP     Q ♣ ♠ ♥ ♦    ›    J ♣ ♠ ♥ ♦    ›    A 10 K 9 8 7 ♦',400,31,24,gold);
    for(let i=1;i<=2;i++){
      const x=i===1?165:635;
      label(c,names[i]+(g.picker===i?'  •  PICKER':'')+'   /   '+g.hands[i].length+' cards',x,87,26,mint);
    }
    if(g.phase==='pick'||g.phase==='bury'){
      label(c,g.phase==='pick'?'TAKE THE BLIND?':'BURY TWO',400,193,45,ivory);
      label(c,g.phase==='pick'?'Play alone against Lou & Barb or pass to defend.':'Blind   '+g.blind.map(tag).join('   '),400,246,26,mint);
    }
    g.stack.forEach(({side,n},j)=>{
      const x=400+(j-1)*152;
      card(c,n,x,212,92,g.phase==='collect'&&g.side===side);
      label(c,names[side],x,306,24,ivory);
    });
  }else{
    box(c,50,24,700,98,'#442b22',45);
    box(c,55,28,690,89,shade(c,28,89,'#bb7748','#ffda96','#bc804c'),43);
    const lap=g.goal===121?'  /  '+g.goal:'';
    for(let i=0;i<2;i++)for(let j=0;j<=61;j++){
      const x=84+j*9.82+Math.floor(j/5)*2.8,y=58+i*28;
      dot(c,x,y,3.2,'#5c361f');
      const score=Math.min(g.goal,g.scores[i]);
      if(j===(score>60&&g.goal===121?score-60:score))marblePeg(c,x,y,i?red:mint);
    }
    if(g.cut){
      card(c,g.cut,107,224,78);label(c,'CUT',107,306,22,gold);
    }
    const pile=g.stack.length?g.stack:g.last??[];
    if(!pile.length)label(c,(g.dealer?'LOU’S CRIB':'YOUR CRIB')+lap,400,224,42,gold);
    pile.forEach((n,i)=>card(c,n,457+(i-(pile.length-1)/2)*Math.min(92,520/pile.length),224,76));
    if(pile.length)label(c,g.phase==='peg'?'COUNT   '+sum(g.stack,pip):g.message,460,305,24,mint);
  }
  handSlots(g).forEach(({n,x,y,w},i)=>{
    const enabled=playable(g,n);
    card(c,n,x,y,w,g.selected.includes(n)||i===g.cursor&&enabled,!enabled&&!['pick','collect'].includes(g.phase));
    if(g.sheep&&sheepSuit(n)===3)dot(c,x,y+w*.55,4,'#de9625');
  });
}
function marblePeg(c,x,y,col){
  dot(c,x,y,8,ink);dot(c,x,y-2,7,col);dot(c,x-2,y-4,2,ivory);
}
function ui(g){
  const p=g.phase,turn=waiting(g),select=p==='discard'||p==='bury';
  const phase=turn?names[g.side]+' plays':select?(p==='bury'?'Bury':'Discard')+' '+g.selected.length+' / 2':
    p==='peg'?'Count '+sum(g.stack,pip)+' / 31':p==='show'||p==='deal'?'Counting hands':
    p==='pick'?'Three-handed':(g.picker===0?'You':names[g.picker])+' · Picker';
  const score=g.sheep?(g.picker==null?'First to 61':g.scores[g.picker]+' vs '+(sum(g.scores,x=>x)-g.scores[g.picker])):
    'You '+g.scores[0]+'   ·   Lou '+g.scores[1];
  return {phase,score,hint:g.message,locked:turn,
    play:p==='pick'?'Pick up':p==='collect'?'Next trick':p==='show'?['Count hand','Dealer hand','Count crib'][g.countIndex]:
      p==='deal'?'Deal again':select?(g.selected.includes(g.hands[0][g.cursor])?'Undo':'Select'):'Play card',
    alt:p==='discard'&&g.deal===1&&!g.selected.length?(g.goal===61?'Play to 121':'Play to 61'):
      select?'Clear':p==='pick'?'Pass':null};
}
export const cribbage={
  title:'Cribbage',init(){const g={scores:[0,0],goal:61,dealer:1,side:0,deal:0};deal(g);return g;},
  rules:'Race to 61 or choose 121 before discarding. Tap two cards for the dealer’s crib. Take turns pegging up to 31. Fifteens and 31 score two. Pairs and runs score too. Go and last card are automatic. Count both hands and the crib with the starter. Deal alternates.',
  input,point,step,draw,ui
};
export const sheepshead={
  title:'Sheepshead',init(){
    const d=deck(true);
    return {sheep:true,hands:[0,1,2].map(()=>d.splice(0,10).sort(strongest)),blind:d,stack:[],side:0,
      scores:[0,0,0],selected:[],cursor:0,phase:'pick',message:'Pick up two cards or defend as a pair.'};
  },
  rules:'Three players. The picker buries two for points, then needs 61 of 120 to win alone. Pass to defend. You lead first. Follow the lead suit if possible. Gold dots mark trump, which beats all other suits. Queens outrank jacks, then diamonds. A, 10, K, Q and J score 11, 10, 4, 3 and 2. The trick winner leads next.',
  input,point,step,draw,ui
};
