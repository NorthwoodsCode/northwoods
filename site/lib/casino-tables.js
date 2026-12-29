import {cardLabel} from './casino.js';
import {holdem,video,hands,payTable,players,streets,pot,pokerHand,videoPay} from './casino-poker.js';
import {craps,tabs,lines,points,prizes,returns,ticketsLeft} from './casino-games.js';

const rules={
  Roulette:'Red, black, odd and even pay even money. Green zero pays 35 to 1 and beats the other bets. Megan always wins on green zero at her own wheel. Your spin is separate.',
  Blackjack:'Beat the dealer without going over 21. A natural pays 3 to 2. Hit for another card or stand. The dealer stands on all 17s. A tie returns your stake.',
  Slots:'A pair returns 2×, three alike return 6× and three sevens return 35×. All returns include the stake.',
  [holdem]:'Play against cautious Cal and bluff-happy Lou. The dealer button rotates. The next two seats post half a stake and a full stake. Make the best five cards from your two and the board. Bet before the flop, on the flop, on the turn and on the river. Check for free, call to match, raise or fold. Buttons show the chips you add. Each street allows one bet and one raise, each up to one stake. Everyone matches your starting stack limit. Ties split the pot, with odd chips going left of the dealer first.',
  [video]:'Deal five cards. Select any cards to hold, then draw once to replace the rest. A pair of jacks, queens, kings or aces returns your stake. Higher hands pay the displayed multiple, including your stake. Hold all five to keep the original hand.',
  [craps]:'Choose a bet before the first roll. Pass wins on 7 or 11 and loses on 2, 3 or 12. Any other total becomes the point. Roll that point again before a 7 to win. Don’t Pass reverses those results except a first-roll 12 is a push. Both pay even money. Any 7 pays 4 to 1 on a single roll.',
  [tabs]:'Buy a ticket and peel its three windows individually or open them all. Match all three symbols to collect the displayed return, including your stake. Each box has 100 tickets with 12 cherries, 6 pines, 3 walleyes and one North Star winner. When the box runs out, the next ticket starts a fresh box.'
};

export function tableRules(table,wittenberg=false){
  if(wittenberg&&table==='Roulette')return 'Red, black, odd and even pay even money. Green zero pays 35 to 1 and beats the other bets.';
  return rules[table];
}
function card(n,back=false){
  if(back)return '<span class="pCard back" aria-hidden="true">✦</span>';
  if(n==null)return '<span class="pCard blank" aria-hidden="true">✧</span>';
  const label=cardLabel(n),suit=label.at(-1),face=label.slice(0,-1);
  return `<span class="pCard ${'♦♥'.includes(suit)?'red':''}"><b>${face}</b><i>${suit}</i><b aria-hidden="true">${face}</b></span>`;
}
const pair=(cards,hidden)=>`<div class="hole">${[0,1].map(i=>card(cards?.[i],hidden)).join('')}</div>`;
const dealer=(h,i)=>h?.button===i?'<em class="dealer">D</em>':'';

function pokerTable(c,b){
  const h=c.round;
  const seat=i=>`<div class="seat ${h?.folded[i]?'folded':''} ${h?.winners?.includes(i)?'winner':''}">
    ${pair(h?.hole[i],!h?.showdown||h.folded[i])}
    <div><strong>${players[i]} ${dealer(h,i)}</strong><span>${h?(h.actions[i]||'In')+' · '+h.paid[i]:i===1?'Cautious':'Bluffer'}</span></div>
  </div>`;
  const stage=streets[h?.board.length??0];
  const current=h?.board.length?pokerHand([...h.board,...h.hole[0]]).name:'Your cards';
  const board=Array.from({length:5},(_,i)=>card(h?.board[i])).join('');
  const html=`<div class="pokerTable">
    <div class="opponents">${seat(1)}${seat(2)}</div>
    <div class="board">${board}</div>
    <div class="player ${h?.winners?.includes(0)?'winner':''}">
      <div><small>Pot</small><strong>${h?pot(h):0}</strong></div>
      ${pair(h?.hole[0],!h)}
      <div><small>Timber ${dealer(h,0)}</small><b>${h?'In for '+h.paid[0]:'Your seat'}</b></div>
    </div>
  </div>`;
  return {html,status:h?stage+' · '+current:holdem,hint:!h?'Blinds '+b.stake/2+' / '+b.stake+' · Play Cal and Lou':
    c.result?(h.best??'Uncontested')+' · Pot '+pot(h):'Pot '+pot(h)+' · '+(h.stack-h.paid[0])+' left · Buttons show added chips'};
}

function videoTable(c,b){
  const h=c.round,playing=!!b.hand;
  const pay=h&&videoPay(h.cards).pay;
  const pays=payTable.map((n,i)=>i?`<span class="${n===pay?'paying':''}">${i===1?'Jacks or better':hands[i]} <b>${n}×</b></span>`:'').reverse().join('');
  const row=Array.from({length:5},(_,i)=>{
    const held=!!(h?.held&(1<<i)),label=h?cardLabel(h.cards[i]):'';
    const content=card(h?.cards[i],!h)+'<span class="holdFlag">'+(held?'Held':playing?'Hold':'')+'</span>';
    return playing?`<button class="videoCard" data-move="Hold ${i+1}" aria-pressed="${held}" aria-label="Hold ${label}">${content}</button>`:
      `<div class="videoCard">${content}</div>`;
  }).join('');
  const count=h?.cards.filter((_,i)=>h.held&(1<<i)).length;
  return {html:`<div class="videoTable">
    <div class="machineTitle">✦ &nbsp; Jacks or Better &nbsp; ✦</div>
    <div class="payGrid">${pays}</div><div class="videoRow">${row}</div>
  </div>`,status:playing?count+' held · '+hands[pokerHand(h.cards).kind]:video,
    hint:playing?'Select cards to keep, then draw once':'One draw · A pair of jacks or higher pays'};
}

// Faces on opposite sides sum to seven. Rotate the rolled face toward the player.
const faces=[[0,0],[0,90],[90,0],[-90,0],[0,-90],[0,180]];
const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
function die(n){
  const [x,y]=faces[n-1];
  return `<div class="cube" style="--x:${-x}deg;--y:${-y}deg" aria-label="Die ${n}">${faces.map(([a,b],i)=>
    `<div style="transform:rotateY(${b}deg) rotateX(${a}deg) translateZ(3.5em)">${pips[i].map(j=>`<i style="grid-area:${Math.ceil(j/3)}/${1+(j-1)%3}"></i>`).join('')}</div>`
  ).join('')}</div>`;
}
function diceTable(c,b){
  const h=c.round,point=c.duration?c.beforePoint:b.hand?.point;
  const total=h?h.dice[0]+h.dice[1]:0;
  const choices=lines.map((line,i)=>`<button data-move="${line}" aria-pressed="${c.line===line}" ${c.duration||b.hand||b.chips<2?'disabled':''}>
    ${line}<span>${i===2?'4 to 1':'Even money'}</span></button>`).join('');
  const numbers=points.map(n=>`<span class="${n===point?'on':''}">${n}</span>`).join('');
  return {html:`<div class="diceTable">
    <div class="diceLine">${numbers}</div>
    <div class="diceTray ${c.duration?'rolling':''}">${(h?.dice??[3,4]).map(die).join('')}</div>
    <div class="linePicks">${choices}</div>
  </div>`,status:c.duration?'Dice rolling…':point?'Point '+point+' · Rolled '+total:c.line==='Any 7'?'One roll':'Come-out roll',
    hint:point&&!c.result?(c.line==='Pass'?'Roll '+point+' before 7':'Roll 7 before '+point)+' · Stake stays in play':
      c.line==='Any 7'?'A seven pays 4 to 1':c.line==='Pass'?'7 or 11 wins · 2, 3 or 12 loses':'2 or 3 wins · 7 or 11 loses · 12 pushes'};
}

// Original printed ticket emblems, reused at a smaller size on the prize strip.
const marks=[
  '',
  '<path d="M15 36Q28 22 32 6Q32 20 46 33" fill="none" stroke="#3a6937" stroke-width="4"/><path d="M33 8Q48 2 56 19Q42 21 33 8" fill="#54a55f"/><circle cx="17" cy="40" r="13" fill="#ae173b"/><circle cx="43" cy="38" r="13" fill="#dc2941"/><path d="M9 37l5-4M36 35l5-4" stroke="#fff5ca" stroke-width="4"/>',
  '<path d="M27 46h7v11h-7z" fill="#763c1b"/><path d="M30 2 13 24h8L8 38h9L4 51h52L43 38h9L39 24h8z" fill="#026850"/><path d="m30 2-11 15 11-4 10 4zM18 29l12-4 12 4-12-1z" fill="#85bc7a"/>',
  '<path d="M4 31Q12 16 27 19l7-8 7 10 5 5 12-9-3 14 3 12-13-7Q20 53 4 31" fill="#186886"/><path d="M5 32q18 1 39-1Q21 47 5 32" fill="#83bfba"/><circle cx="16" cy="27" r="3.5" fill="#ffeaa7"/><path d="M23 22q6 7 0 16M30 21l2 6m5-5 2 5" stroke="#0a354b" stroke-width="2" fill="none"/>',
  '<path d="m30 1 6 19 17-13-10 18 16 5-16 5 10 18-17-13-6 19-6-19-17 13 10-18-16-5 16-5L7 7l17 13z" fill="#eda11f" stroke="#934b13" stroke-width="2"/><path d="M30 9l3 18 17 3-17 3-3 18-3-18-17-3 17-3z" fill="#fff5b9"/>'
];
const mark=n=>`<svg aria-hidden="true" viewBox="0 0 60 60">${marks[n]}</svg>`;
function ticketTable(c,b){
  const h=c.round,remaining=ticketsLeft(b.box);
  const flap=[0,1,2].map(i=>{
    const open=h?.opened&(1<<i),peel=c.duration&&c.peel&(1<<i);
    const back=`<span class="paper">${h?'PULL':'✦'}<b>${h?i+1:'?'}</b></span>`;
    return open?`<div class="window ${peel?'peeling':''}">${mark(h.symbols[i])}<span>${prizes[h.symbols[i]]}</span>${peel?back:''}</div>`:
      h?`<button class="window" data-move="Pull ${i+1}" aria-label="Pull tab ${i+1}" ${c.duration?'disabled':''}>${back}</button>`:
        `<div class="window">${back}</div>`;
  }).join('');
  const legend=returns.map((pay,i)=>i?`<span>${mark(i)}${pay}×</span>`:'').join('');
  return {html:`<div class="dispenser"><div class="slotBar">● <b>WISCONSIN &nbsp; • &nbsp; PULL-TABS</b> ●</div>
    <div class="ticket ${h&&!h.opened?'issuing':''}">
      <div class="ticketHeading">✦ &nbsp; North Star &nbsp; ✦</div>
      <div class="windows">${flap}</div>
      <div class="ticketPrizes">${legend}</div>
    </div></div>`,
    status:c.duration?'Peeling…':b.hand?'Ticket '+(100-remaining)+' of 100':tabs,
    hint:b.hand?'Pull three tabs · Match all three to win':(remaining?remaining+' left in the box':'New box next')+' · Match three symbols'};
}
const views={[holdem]:pokerTable,[video]:videoTable,[craps]:diceTable,[tabs]:ticketTable};
export function renderTable(table,c,b,move){
  const previous=move==='Deal'?0:table.querySelectorAll('.board .pCard:not(.blank)').length;
  const {html,status,hint}=views[c.table](c,b);
  table.innerHTML=html;
  if(move&&(c.table===video||c.table===holdem)){
    // Only animate newly exposed cards. Held cards and earlier streets stay put.
    const fresh=[];
    if(c.table===video){
      if(move==='Deal'||move==='Draw')table.querySelectorAll('.pCard').forEach((card,i)=>{
        if(move==='Deal'||!(c.round.held&(1<<i)))fresh.push(card);
      });
    }else{
      if(move==='Deal')fresh.push(...table.querySelectorAll('.hole .pCard'));
      fresh.push(...Array.from(table.querySelectorAll('.board .pCard:not(.blank)')).slice(previous));
      if(c.result)fresh.push(...table.querySelectorAll('.seat .pCard:not(.back)'));
    }
    fresh.forEach((card,i)=>{
      card.classList.add('dealing');
      card.style.animationDelay=i*45+'ms';
    });
  }
  return {status,hint};
}
