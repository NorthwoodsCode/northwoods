import test from 'node:test';
import assert from 'node:assert/strict';
import {action,advanceExplore,fireExplore,progress,prompt,regionAt,resumeExplore,startExplore,travelToTown} from '../site/lib/roam.js';
import {casinoHall,towns,watersmeet,tracks} from '../site/lib/lakeland.js';
import {casinoExterior} from '../site/lib/casino-exterior.js';
import {ground} from '../site/lib/region.js';
import {clearStep} from '../site/lib/navigation.js';
import {casinoCaption} from '../site/lib/chatter.js';
import {roulette,casinoAsides,tableTalk,zeroHit,zeroMiss} from '../site/lib/overheard.js';
import {pokerHand,videoPay,playerMoves,pot} from '../site/lib/casino-poker.js';
import {linePay} from '../site/lib/casino-games.js';
import {advanceCasino,casinoRecord,colorOf,handTotal,playCasino,pockets,roulettePays,selectTable,slotPays,tables} from '../site/lib/casino.js';

function visit(){
  const s=startExplore();
  assert.ok(travelToTown(s,watersmeet));
  assert.equal(prompt(s),'Enter casino');
  action(s,'interact');
  return s;
}
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));

test('Megan gets a matching reply, new spins replace stale replies and a visit resumes on a new pair',()=>{
  const s=visit();
  assert.deepEqual(casinoCaption(s),{who:'Megan B.',line:roulette[0][0]});
  assert.deepEqual(casinoCaption(s),{who:'Timber',line:roulette[0][1]});
  assert.equal(casinoCaption(s,true).line,roulette[1][0]);
  assert.equal(casinoCaption(s,false,true).line,roulette[2][0]);
  assert.equal(casinoCaption(s).line,roulette[2][1]);
  assert.equal(s.chatter.history[0].line,roulette[2][1]);
  casinoCaption(s,true);
  const r=reload(s);action(r,'interact');
  assert.equal(casinoCaption(r).line,roulette[4][0]);
  r.chatter.timber=false;
  assert.equal(casinoCaption(r).who,'Megan B.');
  r.chatter.ambient=false;
  const count=r.chatter.history.length;
  assert.equal(casinoCaption(r).line,'');
  assert.equal(r.chatter.history.length,count);
  assert.equal(casinoCaption(r,true).line,roulette[6][0]);
  r.chatter.timber=true;
  assert.equal(casinoCaption(r).line,casinoAsides[0]);
});

test('Watersmeet has a passable trail, a solid entrance and a separate fast travel stop',()=>{
  const s=visit();
  assert.equal(regionAt(s),'Watersmeet, MI');
  assert.equal(towns.length,5);assert.deepEqual(s.trips.visited,[]);
  assert.ok(!clearStep(s,casinoHall.x,casinoHall.z));
  assert.ok(Math.abs(ground(s.x,s.z)-ground(casinoHall.x,casinoHall.z))<.001);
  const trail=tracks.find(path=>path.at(-1)[1]===watersmeet.z);
  for(let i=1;i<trail.length;i++){
    const [x,z]=trail[i-1],[a,b]=trail[i];
    for(let j=0;j<=24;j++)assert.ok(clearStep(s,x+(a-x)*j/24,z+(b-z)*j/24));
  }
  const signs=[];let windows=0,bulbs=0;
  casinoExterior(s,5,(x,y,z,w,h,d,col,round,yaw=0,roll=0,pitch=0,lit)=>{
    assert.ok([x,y,z,w,h,d,col,yaw,roll,pitch].every(Number.isFinite));
    if(lit)round?bulbs++:windows++;
  },(...args)=>signs.push(args[5]));
  assert.ok(signs.includes('Aurora Casino'));
  assert.ok(bulbs>0&&bulbs<=48&&windows>0&&windows<=12);
  const away=reload(s);
  away.waypoint=watersmeet;assert.equal(reload(away).waypoint,watersmeet);
  away.z+=4;
  advanceExplore(away,{},.1);
  assert.equal(away.waypoint,watersmeet);
  away.z=watersmeet.z;
  advanceExplore(away,{},.1);
  assert.equal(away.waypoint,null);
  assert.equal(prompt(away),'Enter casino');
  const legacy=progress(s);
  delete legacy.club;
  Object.assign(legacy,{x:casinoHall.x,z:casinoHall.z});
  const old=resumeExplore(legacy);
  assert.ok(clearStep(old,old.x,old.z));assert.equal(old.club.chips,100);
});
test('travel and entry guards, frozen world and safe return on reload',()=>{
  const s=visit();
  for(const state of [{boss:{}},{stage:2},{sled:s.sleds[0]},{room:{}},{lift:1},{vertical:1},{shots:[{done:false}]}]){
    const outside=Object.assign(reload(s),state);
    assert.equal(travelToTown(outside,watersmeet),false);
    assert.notEqual(prompt(outside),'Enter casino');
  }
  const time=s.time;
  assert.equal(prompt(s),'');assert.equal(travelToTown(s,watersmeet),false);
  advanceExplore(s,{z:1},.2);action(s,'jump');fireExplore(s);
  assert.deepEqual([s.time,s.shots.length,s.vertical],[time,0,0]);
  assert.equal(prompt(reload(s)),'Enter casino');
});
test('single-zero wheel and winning colors agree on all 37 pockets',()=>{
  assert.deepEqual([...pockets].sort((a,b)=>a-b),Array.from({length:37},(_,i)=>i));
  const red=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
  for(const n of pockets){
    assert.equal(colorOf(n),!n?'Green':red.includes(n)?'Red':'Black');
    assert.equal(roulettePays('Black',n),n&&!red.includes(n)?2:0);
    assert.equal(roulettePays('Red',n),red.includes(n)?2:0);
    assert.equal(roulettePays('Even',n),n&&n%2===0?2:0);
    assert.equal(roulettePays('Odd',n),n%2?2:0);
    assert.equal(roulettePays('0',n),n===0?36:0);
  }
});
test('one payout per spin, including pause, reduced motion and reloading mid-spin',()=>{
  const s=visit(),c=s.casino;
  assert.ok(playCasino(s,'0'));assert.ok(playCasino(s,'Spin',()=>0));
  assert.equal(s.club.chips,450);
  assert.equal(playCasino(s,'Spin'),false);assert.equal(selectTable(s,'Slots'),false);
  const back=reload(s);
  assert.equal(back.club.chips,450);assert.equal(back.casino,null);
  c.paused=true;assert.equal(advanceCasino(c,10,false),false);
  c.paused=false;assert.equal(advanceCasino(c,1,false),false);
  assert.equal(advanceCasino(c,2,false),true);
  assert.equal(c.cheer,3);assert.equal(s.club.chips,450);
  assert.ok(playCasino(s,'Black'));assert.ok(playCasino(s,'Spin',()=>1/37));
  assert.ok(advanceCasino(c,.01,true));assert.equal(c.number,1);
  assert.equal(c.cheer,c.time);
  assert.equal(s.club.chips,440);assert.equal(s.club.wins,1);assert.equal(s.club.rounds,2);
});
test('slots, stakes and free refills are isolated from trail supplies',()=>{
  for(const [reels,pay] of [[[0,0,0],35],[[1,1,1],6],[[1,0,1],2],[[2,1,0],0]])assert.equal(slotPays(reels),pay);
  const s=visit(),xp=s.outfit.xp;
  assert.ok(selectTable(s,'Slots'));assert.equal(playCasino(s,'Refill'),false);
  playCasino(s,'Stake');assert.equal(s.club.stake,20);
  assert.ok(playCasino(s,'Spin',()=>0));advanceCasino(s.casino,2,false);
  assert.equal(s.club.chips,780);
  s.club.chips=20;
  const draws=[0,.3,.8];
  assert.ok(playCasino(s,'Spin',()=>draws.shift()));advanceCasino(s.casino,2,false);
  assert.equal(s.club.chips,0);assert.equal(playCasino(s,'Spin'),false);
  assert.ok(playCasino(s,'Refill'));assert.equal(s.club.chips,100);assert.equal(s.outfit.xp,xp);
});
// Index into the shrinking deck so tests specify the exact cards dealt.
function sequence(...cards){
  const deck=Array.from({length:52},(_,i)=>i);
  return ()=>{
    const index=deck.indexOf(cards.shift());
    assert.ok(index>=0);
    const chance=(index+.5)/deck.length;deck.splice(index,1);
    return chance;
  };
}
test('blackjack persists an active stake, scores aces, and settles the dealer exactly once',()=>{
  assert.equal(handTotal([0,13,8]),21);assert.equal(handTotal([0,13,8,9]),21);
  let s=visit();selectTable(s,'Blackjack');
  playCasino(s,'Deal',sequence(0,7,12,9));assert.equal(s.club.chips,115);
  playCasino(s,'Deal',sequence(9,0,6,5));assert.equal(s.club.chips,105);
  assert.equal(playCasino(s,'Deal'),false);assert.equal(selectTable(s,'Slots'),false);
  s=reload(s);action(s,'interact');
  assert.equal(s.casino.table,'Blackjack');
  assert.equal(s.club.hand.player.length,2);assert.equal(s.club.hand.dealer.length,2);
  assert.ok(playCasino(s,'Stand',sequence()));assert.equal(s.club.chips,115);
  assert.equal(playCasino(s,'Stand'),false);
  const bust=sequence(9,8,7,5,10);
  playCasino(s,'Deal',bust);
  playCasino(s,'Hit',bust);assert.equal(s.club.chips,105);
  const twentyOne=sequence(9,8,4,5,18,10);
  playCasino(s,'Deal',twentyOne);
  playCasino(s,'Hit',twentyOne);assert.equal(s.club.chips,115);
  const invalid=casinoRecord({chips:-1,stake:900,wins:5,hand:{player:[1,1],dealer:[2,3]}});
  assert.deepEqual(invalid,casinoRecord());
});

test('Megan pitches green zero across all seven games and Timber replies at the current table',()=>{
  const s=visit();
  assert.match(casinoCaption(s).line,/bet green zero/i);
  for(const table of tables.filter(name=>name!=='Roulette')){
    assert.ok(selectTable(s,table));
    const pitch=casinoCaption(s);
    assert.deepEqual(pitch,{who:'Megan B.',line:tableTalk[table][0][0]});
    assert.match(pitch.line,/green zero/i);
    assert.deepEqual(casinoCaption(s),{who:'Timber',line:tableTalk[table][0][1]});
    assert.equal(casinoCaption(s,true).line,tableTalk[table][1][0]);
  }
  const r=reload(s);action(r,'interact');selectTable(r,'Craps');
  assert.equal(casinoCaption(r).line,tableTalk.Craps[2][0]);
});

test('Megan’s green zero streak is separate from Timber’s spin, including when he follows her advice',()=>{
  const s=visit();
  casinoCaption(s);
  const spin=(pick,n,deck,chips)=>{
    assert.ok(playCasino(s,pick));
    assert.ok(playCasino(s,'Spin',()=>n/37));
    assert.ok(advanceCasino(s.casino,3,false));
    assert.equal(s.casino.number,n);
    const before=casinoRecord(s.club);
    assert.deepEqual(casinoCaption(s,false,true),{who:'Megan B.',line:deck[0]});
    assert.deepEqual(casinoCaption(s),{who:'Timber',line:deck[1]});
    assert.deepEqual(s.club,before);
    assert.equal(s.club.chips,chips);
  };
  spin('0',17,zeroMiss[0],90);
  spin('0',0,zeroHit[0],440);
  spin('Red',0,roulette[1],430);
  spin('0',4,zeroMiss[1],420);
  const back=reload(s);action(back,'interact');
  assert.ok(playCasino(back,'0'));assert.ok(playCasino(back,'Spin',()=>0));
  advanceCasino(back.casino,3,false);
  assert.equal(casinoCaption(back,false,true).line,zeroHit[1][0]);
  assert.equal(casinoCaption(back).line,zeroHit[1][1]);
});

test('poker ranks ace-low straights, kickers, the best five, and every video payout',()=>{
  const deals=[
    [[0,15,30,22,11],0],[[2,15,3,6,8],0],[[10,23,3,6,8],1],[[0,13,2,15,5],2],
    [[6,19,32,2,8],3],[[0,1,15,3,4],4],[[0,2,4,6,8],6],[[0,13,26,2,15],9],
    [[2,15,28,41,0],25],[[0,1,2,3,4],50],[[9,10,11,12,0],800]
  ];
  for(const [cards,pay] of deals)assert.equal(videoPay(cards).pay,pay);
  assert.equal(pokerHand([0,1,2,3,4]).top,5);
  assert.ok(pokerHand([1,2,3,4,18]).score>pokerHand([0,1,2,3,17]).score);
  assert.ok(pokerHand([2,15,0,5,6]).score>pokerHand([2,15,12,5,6]).score);
  assert.equal(pokerHand([2,15,28,0,13,26,11]).top,14);
  assert.equal(pokerHand([0,9,10,11,12,25,16]).name,'Royal flush');
});

test('video holds survive a trip home and discards never return on the draw',()=>{
  let s=visit();
  selectTable(s,'Video Poker');
  assert.ok(playCasino(s,'Deal',sequence(9,10,11,12,17)));
  assert.equal(s.club.chips,90);
  for(const n of [1,2,3,4])assert.ok(playCasino(s,'Hold '+n));
  assert.equal(playCasino(s,'Hold 6'),false);
  assert.equal(selectTable(s,'Slots'),false);
  assert.equal(playCasino(s,'Stake'),false);
  s=reload(s);action(s,'interact');
  assert.equal(s.casino.table,'Video Poker');assert.equal(s.club.hand.held,15);
  assert.ok(playCasino(s,'Draw',()=>0));
  assert.deepEqual(s.casino.round.cards,[9,10,11,12,0]);
  assert.equal(s.club.chips,8090);assert.equal(s.club.rounds,1);
  assert.equal(playCasino(s,'Draw'),false);
  assert.ok(playCasino(s,'Deal',()=>0));
  playCasino(s,'Draw',()=>0);
  assert.deepEqual(s.casino.round.cards,[5,6,7,8,9]);
});

test('Hold’em rotates the button, awards split pots, and caps bets at the remaining stack',()=>{
  let s=visit();
  selectTable(s,'Texas Hold’em');
  playCasino(s,'Deal',()=>0);
  assert.deepEqual(s.club.hand.paid,[0,5,10]);
  assert.equal(playCasino(s,'Check'),false);
  assert.equal(playCasino(s,'Stake'),false);
  assert.ok(playCasino(s,'Raise',()=>.3));
  assert.equal(s.club.chips,80);
  assert.equal(s.club.hand.board.length,3);
  s=reload(s);action(s,'interact');
  assert.equal(s.casino.table,'Texas Hold’em');
  assert.ok(playCasino(s,'Fold',()=>.3));
  assert.equal(s.club.rounds,1);assert.equal(s.club.chips,80);
  playCasino(s,'Deal',()=>.3);
  assert.equal(s.casino.round.button,1);
  // A royal on the board splits the entire pot without a hole-card tiebreak.
  const h=s.club.hand;
  Object.assign(h,{hole:[[1,14],[2,15],[3,16]],board:[9,10,11,12,0],paid:[10,10,10],street:[0,0,0],
    actions:['Check','Check','Check'],left:1,stack:80,folded:[false,false,false]});
  s.club.chips=70;
  assert.ok(playCasino(s,'Check'));
  assert.equal(s.casino.result.label,'Split pot');
  assert.equal(s.club.chips,80);assert.equal(s.club.rounds,2);
  s.club.chips=s.club.stake=10;
  s.club.button=0;
  playCasino(s,'Deal',()=>0);
  assert.equal(playCasino(s,'Raise'),false);
  assert.ok(playCasino(s,'Call',()=>0));
  assert.equal(s.club.hand,null);
  assert.equal(s.casino.round.board.length,5);
  assert.equal(s.club.rounds,3);
});

test('computer opponents finish valid hands over varied stakes, bets, folds and reloads',()=>{
  let seed=1977;
  const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const s=visit();selectTable(s,'Texas Hold’em');
  for(let i=0;i<400;i++){
    const b=s.club;
    b.stake=[2,10,20][i%3];
    const initial=b.chips=b.stake+Math.floor(random()*120);
    assert.ok(playCasino(s,'Deal',random));
    let steps=0;
    while(b.hand){
      assert.ok(++steps<=8);
      assert.deepEqual(casinoRecord(JSON.parse(JSON.stringify(b))),b);
      const options=playerMoves(b.hand,b.stake);
      const option=options[Math.floor(random()*(options.length-(i%4?1:0)))];
      assert.ok(playCasino(s,option.move,random));
    }
    const h=s.casino.round;
    assert.ok(b.chips>=0&&b.chips<=initial*3);
    assert.equal(b.chips,initial+s.casino.result.net);
    assert.ok(pot(h)<=initial*3);
    const all=[...h.hole.flat(),...h.board];
    assert.equal(new Set(all).size,all.length);
    assert.equal(b.rounds,i+1);
  }
});

test('Craps line bets survive a save, pay once and distinguish pushes, points and one-roll bets',()=>{
  for(let n=2;n<=12;n++){
    const pass=n===7||n===11?2:[2,3,12].includes(n)?0:null;
    assert.equal(linePay('Pass',0,n),pass);
    assert.equal(linePay('Don’t Pass',0,n),n===12?1:pass===null?null:2-pass);
    assert.equal(linePay('Any 7',0,n),n===7?5:0);
    for(const point of [4,5,6,8,9,10]){
      assert.equal(linePay('Pass',point,n),n===point?2:n===7?0:null);
      assert.equal(linePay('Don’t Pass',point,n),n===point?0:n===7?2:null);
    }
  }
  let s=visit();selectTable(s,'Craps');
  const roll=(a,b)=>{
    const draws=[a,b];
    assert.ok(playCasino(s,'Roll',()=>(draws.shift()-.5)/6));
    assert.equal(playCasino(s,'Roll'),false);
    advanceCasino(s.casino,1,false);
  };
  playCasino(s,'Don’t Pass');roll(2,3);
  assert.equal(s.club.hand.point,5);assert.equal(s.club.chips,90);
  assert.equal(playCasino(s,'Pass'),false);
  roll(3,3);assert.equal(s.club.rounds,0);
  s=reload(s);action(s,'interact');
  assert.equal(s.casino.line,'Don’t Pass');
  roll(3,4);
  assert.equal(s.club.chips,110);assert.equal(s.club.rounds,1);
  roll(6,6);assert.equal(s.club.chips,110);assert.equal(s.club.wins,1);
  playCasino(s,'Any 7');roll(1,6);
  assert.equal(s.club.chips,150);assert.equal(s.club.rounds,3);
});

test('a Wisconsin pull-tab box has exactly 100 tickets and a partially opened ticket cannot pay twice',()=>{
  let s=visit();selectTable(s,'Wisconsin Pull-Tabs');
  s.club.chips=1000;
  assert.ok(playCasino(s,'Buy ticket',()=>.9999));
  assert.ok(playCasino(s,'Pull 2'));
  s=reload(s);action(s,'interact');
  assert.equal(s.club.hand.opened,2);
  assert.equal(playCasino(s,'Pull 2'),false);
  assert.equal(playCasino(s,'Buy ticket'),false);
  assert.ok(playCasino(s,'Pull next'));advanceCasino(s.casino,1,false);
  assert.ok(playCasino(s,'Open all'));
  assert.equal(s.club.chips,1190);
  s=reload(s);action(s,'interact');
  assert.equal(s.club.hand,null);assert.equal(s.club.chips,1190);
  selectTable(s,'Wisconsin Pull-Tabs');
  for(let i=1;i<100;i++){
    assert.ok(playCasino(s,'Buy ticket',()=>0));
    assert.ok(playCasino(s,'Open all'));
    assert.equal(playCasino(s,'Open all'),false);
    advanceCasino(s.casino,1,false);
  }
  assert.equal(s.club.chips,920);
  assert.equal(s.club.rounds,100);assert.equal(s.club.wins,22);
  assert.deepEqual(s.club.box,[0,0,0,0,0]);
  assert.ok(playCasino(s,'Buy ticket',()=>0));
  assert.deepEqual(s.club.box,[77,12,6,3,1]);
});

test('invalid in-progress games cannot grant a payout or block the exit',()=>{
  for(const hand of [{kind:'Craps',pick:'Any 7',point:5,dice:[2,3]},
    {kind:'Texas Hold’em',hole:[]},{kind:'Video Poker',cards:[0,1,2,2,3],held:31},
    {kind:'Wisconsin Pull-Tabs',opened:7,symbols:[4,4,4]},{kind:'Unknown'}]){
    assert.equal(casinoRecord({hand,box:[-1,0]}).hand,null);
  }
});
