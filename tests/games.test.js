import test from 'node:test';
import assert from 'node:assert/strict';
import {games} from '../site/lib/games/catalog.js';
import {gameRecords,venues,venueAt,beginGame,recordResult} from '../site/lib/games/venues.js';
import {action,advanceExplore,prompt,progress,resumeExplore,startExplore,travelToTown} from '../site/lib/roam.js';
import {clearStep} from '../site/lib/navigation.js';
import {frames} from '../site/lib/games/bowling.js';
import {cribPoints,pegPoints,sheepPoints,sheepSuit,trickWinner,follows} from '../site/lib/games/cards.js';
import {endScore} from '../site/lib/games/outdoors.js';
import {disc} from '../site/lib/games/table.js';

const tick=1/180;
function settle(game,g,held={}){
  for(let i=0;i<20/tick;i++){
    if(g.result||!game.ui(g).locked)return;
    game.step(g,tick,held);
  }
  assert.fail(game.title+' never returned control');
}

test('each listed venue is walkable, accepts its own games and reloads at the counter',()=>{
  assert.deepEqual([...new Set(venues.flatMap(v=>v.games))].sort(),Object.keys(games).sort());
  for(const v of venues){
    const s=startExplore();
    assert.ok(travelToTown(s,v),v.name);
    assert.ok(clearStep(s,s.x,s.z));
    assert.equal(venueAt(s),v);
    assert.equal(action(s,'interact').store,v.store);
    assert.equal(beginGame(s,v,'bogus'),false);
    for(const id of v.games){
      assert.ok(beginGame(s,v,id));
      assert.equal(prompt(s),'');assert.ok(!travelToTown(s,venues[0]));
      const t=s.time;advanceExplore(s,{forward:1},.2);assert.equal(s.time,t);
      s.rec=null;
    }
    assert.equal(venueAt(resumeExplore(progress(s))),v);
  }
});
test('lit fires keep their warm-up prompt on the approach to both cornhole courts',()=>{
  const s=startExplore();
  for(const fire of s.field.filter(p=>p.job==='hearth'))fire.broken=true;
  for(const v of venues.filter(v=>v.games.includes('cornhole'))){
    assert.ok(travelToTown(s,v));
    s.x-=1.5;
    assert.equal(venueAt(s),v);
    assert.equal(prompt(s),'Warm up');
    s.stamina=0;action(s,'interact');assert.equal(s.stamina,1);
    s.x=v.x;
    assert.equal(prompt(s),'Play games');
    assert.equal(action(s,'interact'),v);
    assert.ok(beginGame(s,v,'cornhole'));
    s.rec=null;
  }
});
test('saved records validate wins, award once per finish and keep low golf scores',()=>{
  const s=startExplore(),v=venues.find(p=>p.games.includes('golf'));
  s.stage=2;assert.ok(!travelToTown(s,v));s.stage=0;
  travelToTown(s,v);const xp=s.outfit.xp;
  for(const points of [17,14,20]){
    assert.ok(beginGame(s,v,'golf'));
    for(let i=0;i<2;i++)recordResult(s,{won:points<=18,points});
    s.rec=null;
  }
  const r=resumeExplore(progress(s));
  assert.equal(r.outfit.xp,xp+16);
  assert.deepEqual(r.gameStats,{golf:{games:3,wins:2,best:14}});
  assert.deepEqual(gameRecords({bad:r.gameStats.golf,pool:{games:1,wins:3,best:2},golf:{games:-1}}),{});
  assert.deepEqual(gameRecords(),{});
});
test('ten-pin scoring leaves open bonuses blank and handles all tenth-frame options',()=>{
  assert.equal(frames([10,7])[0].total,null);
  assert.equal(frames([10,7,3,2,4])[2].total,38);
  assert.equal(frames(Array(21).fill(5)).at(-1).total,150);
  assert.equal(frames(Array(20).fill(0)).at(-1).total,0);
  assert.equal(frames(Array(12).fill(10)).at(-1).total,300);
  const a=games.bowling,g=a.init();
  for(let i=0;i<5;i++)a.input(g,'right');
  for(let i=0;i<12;i++){a.input(g,'play');settle(a,g);}
  assert.equal(g.result.points,300);assert.ok(g.result.won);
  const gutter=a.init();a.point(gutter,799);a.input(gutter,'play');settle(a,gutter);
  assert.equal(gutter.rolls[0],0);
});
test('pool breaks the rack and distinguishes a clean eight from an early eight or scratch',()=>{
  const a=games.pool,g=a.init();
  a.input(g,'play');
  for(let i=0;i<140;i++)a.step(g,tick);
  assert.ok(g.balls.filter(p=>p.vx||p.vy).length>4);
  for(const [early,scratch,won] of [[false,false,true],[true,false,false],[false,true,false]]){
    const p=a.init();p.team=['Solids','Stripes'];
    p.balls=[disc(400,100,11,8)];
    if(early)p.balls.push(disc(450,250,11,1));
    p.shot={first:{id:8,legal:!early},scratch,sunk:[]};
    a.step(p,tick);
    assert.equal(p.result.won,won);
  }
});
test('cribbage counts the 29 hand, duplicate runs, crib flushes, trailing runs and 31',()=>{
  assert.equal(cribPoints([4,17,30,49],43),29);
  assert.equal(cribPoints([0,13,27,41],9),12);
  const hand=[0,2,6,8];
  assert.equal(cribPoints(hand,13),cribPoints(hand,13,true)+4);
  assert.equal(pegPoints([10,4]),2);
  assert.equal(pegPoints([0,1,2,3,16,29]),6);
  assert.equal(pegPoints([10,11,12,0]),2);
  assert.equal(pegPoints([8,1,3,2]),3);
});
test('three-handed Sheepshead uses trump as its own suit and awards all 120 points',()=>{
  const g=games.sheepshead.init(),deck=g.hands.flat().concat(g.blind);
  assert.equal(new Set(deck).size,32);
  assert.equal(deck.filter(n=>sheepSuit(n)===3).length,14);
  assert.equal(deck.reduce((s,n)=>s+sheepPoints(n),0),120);
  assert.equal(follows([37,13],39,13),false);
  assert.equal(follows([37,13],26,13),true);
  assert.equal(trickWinner([{side:0,n:39},{side:1,n:11},{side:2,n:37}]),2);
  assert.equal(trickWinner([{side:0,n:9},{side:1,n:0},{side:2,n:13}]),1);
});
test('complete both cribbage lengths, solo picker and defense with legal computer turns',()=>{
  for(const [game,alternate] of [[games.cribbage,false],[games.cribbage,true],[games.sheepshead,true],[games.sheepshead,false]]){
    const g=game.init();
    if(alternate)game.input(g,'alt');
    if(!g.sheep)assert.equal(g.goal,alternate?121:61);
    for(let i=0;i<300&&!g.result;i++){
      if(g.selected.length===1)game.input(g,'right');
      game.input(g,'play');
      settle(game,g);
    }
    assert.ok(g.result);
    if(g.sheep)assert.equal(g.scores.reduce((a,b)=>a+b),120);
    else assert.ok(Math.max(...g.scores)>=g.goal);
  }
});
test('curling counts closer stones, shuffleboard rewards hangers and throws resolve',()=>{
  const pieces=[disc(619,260,16,0),disc(665,260,16,0),disc(537,260,16,1),disc(728,260,16,0)];
  assert.deepEqual(endScore(pieces,true),[2,0]);
  assert.deepEqual(endScore(pieces,false),[8,0]);
  for(const id of ['curling','shuffle','horseshoes','cornhole','golf']){
    const a=games[id],g=a.init();
    for(let j=0;j<48&&!g.result;j++){a.input(g,'play');settle(a,g);}
    assert.ok(g.result,id);assert.ok(Number.isFinite(g.result.points));
  }
});
test('idle pinball can drain and both arcade cabinets finish on lives or timeout',()=>{
  for(const id of ['pinball','ski','stars']){
    const a=games[id],g=a.init();
    if(id!=='pinball')a.input(g,'play');
    for(let j=0;j<180*100&&!g.result;j++){
      if(id==='pinball'&&!g.ball){
        a.input(g,'play');g.ball.vx=-54;
      }
      a.step(g,tick,{});
    }
    assert.ok(g.result,id);
  }
});
