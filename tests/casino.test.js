import test from 'node:test';
import assert from 'node:assert/strict';
import {action,advanceExplore,fireExplore,progress,prompt,regionAt,resumeExplore,startExplore,travelToTown} from '../site/lib/roam.js';
import {casinoHall,towns,watersmeet,tracks} from '../site/lib/lakeland.js';
import {casinoExterior} from '../site/lib/casino-exterior.js';
import {ground} from '../site/lib/region.js';
import {clearStep} from '../site/lib/navigation.js';
import {casinoCaption} from '../site/lib/chatter.js';
import {roulette,casinoAsides} from '../site/lib/overheard.js';
import {advanceCasino,casinoRecord,colorOf,handTotal,playCasino,pockets,roulettePays,selectTable,slotPays} from '../site/lib/casino.js';

function visit(){
  const s=startExplore();
  assert.ok(travelToTown(s,watersmeet));
  assert.equal(prompt(s),'Enter casino');
  action(s,'interact');
  return s;
}
const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));

test('Megan gets a matching reply, new wins replace stale replies and a visit resumes on a new pair',()=>{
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
