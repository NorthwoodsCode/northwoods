import assert from 'node:assert/strict';
import test from 'node:test';
import {action,advanceExplore,progress,prompt,resumeExplore,startExplore,streamValley,travelToTown} from '../site/lib/roam.js';
import {homes,countyStops,market,prizes,fair,countyFixtures} from '../site/lib/county-sites.js';
import {furniture,buyHome,deliver,furnish,properties,tradeMarket} from '../site/lib/property.js';
import {serviceVehicle} from '../site/lib/garage.js';
import {displayed} from '../site/lib/county-art.js';
import {games} from '../site/lib/games/catalog.js';
import {beginGame,recordResult} from '../site/lib/games/venues.js';
import {clearStep} from '../site/lib/navigation.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
test('both deeds, placed furniture, storage and stove access survive reload',()=>{
  let s=startExplore();
  assert.deepEqual(properties({bad:{owned:true},spruce:{bed:2},west:{owned:true,lamp:'2',sofa:2}}),{west:{owned:true,sofa:2}});
  for(const home of homes){
    s.works.cash=0;
    assert.equal(buyHome(s,home),false);
    assert.ok(travelToTown(s,home));
    action(s,'interact');
    assert.equal(s.room.door,home);
    advanceExplore(s,{forward:1},1.3);
    assert.equal(prompt(s),'Rest at stove');
    advanceExplore(s,{forward:-1},.61);
    assert.equal(action(s,'interact'),home);
    assert.equal(furnish(s,home,'bed'),false);
    s.works.cash=home.price+90;
    assert.ok(buyHome(s,home));assert.equal(buyHome(s,home),false);
    for(const [key] of furniture)assert.ok(furnish(s,home,key));
    assert.equal(s.works.cash,0);
    assert.ok(furnish(s,home,'lamp'));
    s=reload(s);
    assert.equal(s.room.door,home);
    assert.equal(displayed(s,'lamp'),false);
    assert.ok(furnish(s,home,'lamp'));assert.ok(displayed(s,'lamp'));
    assert.equal(s.works.cash,0);
    advanceExplore(s,{right:-1},.6);
    assert.equal(prompt(s),'Rest in bed');s.stamina=0;action(s,'interact');
    assert.equal(s.stamina,1);
    advanceExplore(s,{forward:-1},1);action(s,'interact');
    assert.equal(s.room,null);
  }
  assert.deepEqual(Object.keys(s.properties),['spruce','west']);
});
test('a delivery moves one real vehicle and preserves cargo and parts, with a clear drive out',()=>{
  for(const home of homes){
    let s=startExplore();s.works.cash=400;
    const pickup=s.sleds.find(v=>v.type==='pickup'),sled=s.sleds[0];
    assert.ok(buyHome(s,home));
    assert.ok(serviceVehicle(s,pickup,'title'));assert.ok(serviceVehicle(s,pickup,'rack'));
    assert.ok(serviceVehicle(s,pickup,'finish',2));pickup.kit.cargo[0]=5;
    assert.ok(serviceVehicle(s,sled,'title'));
    assert.equal(deliver(s,home,pickup,streamValley),false);
    assert.ok(travelToTown(s,home));assert.ok(deliver(s,home,pickup,streamValley));
    assert.equal(deliver(s,home,sled,streamValley),false);
    s=reload(s);
    const p=s.sleds.find(v=>v.home===pickup.home);
    assert.equal(p.x,home.bay.x);assert.equal(p.kit.finish,2);assert.equal(p.kit.cargo[0],5);
    assert.ok(s.footprints.has(p));
    Object.assign(s,{x:p.x+2.86,z:p.z+4.64});
    assert.equal(prompt(s),'Garage desk');
    assert.equal(action(s,'interact').property,home);
    Object.assign(s,{x:p.x+1.92,z:p.z,waypoint:p});
    action(s,'interact');assert.equal(s.sled,p);
    advanceExplore(s,{forward:1},2.8);
    assert.ok(s.z>home.bay.z+5);
  }
});
test('new venues and cabins are pinnable, and legacy saves clear the new fixtures',()=>{
  for(const site of [...countyStops,...homes]){
    const s=startExplore();s.waypoint=site;
    assert.equal(reload(s).waypoint,site);
    assert.ok(travelToTown(s,site));assert.ok(clearStep(s,s.x,s.z));
    assert.ok(prompt(s));
  }
  const s=startExplore(),data=progress(s);delete data.properties;
  for(const {x,z} of countyFixtures){
    const t=resumeExplore({...data,x,z});
    assert.ok(clearStep(t,t.x,t.z),x+','+z);
    assert.deepEqual(t.properties,{});
  }
});
test('today’s market offer rotates with the valley day, respects capacity and requires a visit',()=>{
  const s=startExplore();
  s.outfit.stock=[2,1,0];
  assert.equal(tradeMarket(s,0),false);
  travelToTown(s,market);
  assert.equal(tradeMarket(s,2),false);
  assert.ok(tradeMarket(s,0));assert.equal(s.works.cash,12);
  s.minutes=1440;
  assert.ok(tradeMarket(s,0));assert.equal(s.works.cash,18);
  assert.ok(tradeMarket(s,1));assert.equal(s.works.cash,30);
  s.outfit.mix=9;assert.equal(tradeMarket(s,3),false);
  s.outfit.mix=8;assert.ok(tradeMarket(s,3));assert.equal(s.outfit.mix,9);
  assert.equal(reload(s).works.cash,22);
});
function play(id,steer){
  const game=games[id],g=game.init();
  game.input(g,'play');
  for(let i=0;i<7000&&!g.result;i++)game.step(g,1/180,steer(game,g,i));
  assert.ok(g.result,id+' ended');
  return g.result;
}
test('fair games reward skill, with distinct win and loss paths',()=>{
  const gas=()=>({play:true});
  assert.ok(play('rings',(a,g)=>{
    if(!g.shot){
      const p=g.bottles.find(p=>!p.ring);
      a.point(g,p.x-g.wind,p.y);a.input(g,'play');
    }
    return {};
  }).won);
  assert.equal(play('rings',(a,g)=>{a.input(g,'play');return {};}).won,false);
  assert.ok(play('pull',(a,g,i)=>{
    if(i===380||i===760)a.input(g,'right',0);
    return {play:g.rpm<.69};
  }).won);
  assert.equal(play('pull',gas).won,false);
  assert.ok(play('rally',(a,g)=>{
    a.point(g,g.gates.find(p=>p.at>g.metres)?.x??400);return gas();
  }).won);
  assert.equal(play('rally',gas).won,false);
  assert.ok(play('derby',(a,g)=>{
    const p=g.cars[0],d=q=>Math.hypot(q.x-p.x,q.y-p.y);
    const target=g.cars.slice(1).filter(q=>q.hull).sort((u,v)=>d(u)-d(v))[0];
    a.point(g,target.x,target.y);return gas();
  }).won);
  assert.equal(play('derby',()=>({})).won,false);
});
test('cash and ribbons pay once, persist and never charge for a loss or interrupted heat',()=>{
  let s=startExplore();
  for(const id of Object.keys(prizes)){
    const venue=countyStops.find(p=>p.games.includes(id));
    travelToTown(s,venue);assert.ok(beginGame(s,venue,id));
    const before=s.works.cash;
    s=reload(s);assert.equal(s.works.cash,before);
    assert.ok(beginGame(s,venue,id));recordResult(s,{won:false,points:19});s.rec=null;
    assert.equal(s.works.cash,before);
    assert.ok(beginGame(s,venue,id));
    for(let i=0;i<2;i++)recordResult(s,{won:true,points:20});
    s=reload(s);
    assert.equal(s.works.cash,before+prizes[id]);
    assert.deepEqual(s.gameStats[id],{games:2,wins:1,best:20});
  }
  assert.ok(buyHome(s,homes[0]));assert.ok(furnish(s,homes[0],'ribbons'));
  travelToTown(s,homes[0]);action(s,'interact');
  for(let i=0;i<4;i++)assert.ok(displayed(s,'award'+i));
  assert.equal(travelToTown(s,fair),false);
});
