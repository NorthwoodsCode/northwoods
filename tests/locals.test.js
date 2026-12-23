import assert from 'node:assert/strict';
import test from 'node:test';
import {action,startExplore,advanceExplore,streamValley,progress,resumeExplore,prompt,destination} from '../site/lib/roam.js';
import {voices} from '../site/lib/local-lines.js';
import {scanner,exchanges} from '../site/lib/overheard.js';
import {chatterStep,talk,remember,alertRadio,reactions,counterTalk} from '../site/lib/chatter.js';
import {clinic,amanda} from '../site/lib/town-sites.js';
import {walkTown,neighbor} from '../site/lib/traffic.js';
import {blocks,city,regionAt} from '../site/lib/region.js';
import {stories,boards,loadStories,availableStories} from '../site/lib/local-stories.js';
import {storyScenes,storyDeer} from '../site/lib/story-scenes.js';
import {clearStep} from '../site/lib/navigation.js';
import {buySupply} from '../site/lib/snow-jobs.js';
import {worksites} from '../site/lib/steam.js';
import {release} from '../site/lib/roadside.js';

const save=s=>JSON.parse(JSON.stringify(progress(s)));
function move(s,x,z){
  s.x=x;s.z=z;streamValley(s);
}
function pass(s,dt){
  s.time+=dt;chatterStep(s);
}
test('every local has a personal voice and both radio and neighborhood decks are populated',()=>{
  const s=startExplore(),actors=[...s.people,...s.traffic];
  assert.equal(actors.length,68);
  assert.deepEqual(Object.keys(voices).sort(),actors.map(p=>p.name).sort());
  const personal=Object.values(voices).flat();
  assert.equal(personal.length,272);
  assert.equal(new Set(personal).size,personal.length);
  assert.equal(new Set(reactions.map(([id])=>id)).size,46);
  const conversations=Object.values(exchanges).flat();
  assert.equal(conversations.length,30);
  assert.ok(conversations.every(line=>line.includes('|')));
  assert.equal(Object.values(scanner).flat().length,51);
  for(const p of actors)assert.equal(voices[p.name].length,4);
});

test('Amanda walks outside her clinic and remembers her conversation after a visit and a reload',()=>{
  const s=startExplore(),p=s.people.find(o=>o.name==='Amanda');
  const lot=blocks.find(b=>b.lot==='clinic');
  assert.ok(lot.z<clinic.z&&clinic.z<city.z);
  assert.equal(lot.x,clinic.x);
  assert.equal(p.hair,amanda.hair);
  assert.match(p.job,/Mental health therapist.*LCSW/);
  move(s,p.x,p.z+.9);s.minutes=720;s.sky.storm=0;
  walkTown(s,.1);assert.equal(neighbor(s),p);
  action(s,'interact');
  assert.ok(s.message.includes(voices.Amanda[0]));
  move(s,clinic.x,clinic.z);
  s.minutes=120;
  for(let i=0;i<100;i++)walkTown(s,.1);
  assert.ok(p.hidden);
  assert.equal(regionAt(s),clinic.name);
  assert.equal(action(s,'interact'),clinic);
  s.chatter.ambient=false;
  assert.equal(counterTalk(s,amanda),voices.Amanda[1]);
  assert.deepEqual(s.chatter.history[0],{who:'Amanda',line:voices.Amanda[1]});
  const r=resumeExplore(save(s));
  assert.equal(action(r,'interact'),clinic);
  assert.equal(counterTalk(r,amanda),voices.Amanda[2]);
});

test('Talk keeps the rescue hint, rotates actual local lines and debounces repeated presses',()=>{
  const s=startExplore(),p=s.residents.find(p=>p.name==='June Ash');
  move(s,p.x,p.z);p.hidden=false;
  assert.equal(prompt(s),'Talk');
  action(s,'interact');
  assert.ok(s.message.includes('collar'));
  action(s,'interact');assert.equal(s.chatter.visits[p.name],1);
  const r=resumeExplore(save(s));
  const q=r.residents.find(o=>o.name===p.name);
  assert.equal(r.chatter.visits[q.name],1);
  assert.ok(talk(r,q,q.tip).includes(q.tip));
  r.time+=3;
  assert.ok(talk(r,q,q.tip).includes(voices[q.name][1]));
  const crew=r.life.units[0].crew[0];
  crew.responding=true;
  for(let i=0;i<3;i++){
    r.time+=3;
    assert.ok(talk(r,crew,'Jump-start the engine').includes('Jump-start the engine'));
  }
});

test('crashes, rescues, purchases and plowing get callbacks once per person, including after reload',()=>{
  const s=startExplore(),mechanic=s.people.find(p=>p.name==='Ben Vang');
  for(const expected of ['hit something','Same tree','another bumper','waiting room']){
    s.time+=6;remember(s,'crash');remember(s,'crash');
    assert.ok(talk(s,mechanic,'shop').includes(expected));
  }
  s.works.cash=10;assert.equal(buySupply(s,'heat'),false);
  assert.equal(s.chatter.count.purchase,0);
  assert.equal(buySupply(s,'mix'),true);
  release(s,s.calls[0],true);
  remember(s,'paid');
  const r=resumeExplore(save(s));
  assert.equal(r.chatter.count.crash,4);
  assert.ok(!talk(r,mechanic,'shop').includes('waiting room'));
  for(const [name,expected] of [['Rose Novak','receipt'],['Ali Shah','moving again'],['June Ash','driveway']]){
    const p=r.people.find(person=>person.name===name);
    assert.ok(talk(r,p,'tip').includes(expected));
    r.time+=4;
    assert.ok(!talk(r,p,'tip').includes(expected));
  }
});
test('a real tree impact is recorded once and the angler does not repeat the opening hint',()=>{
  const s=startExplore(),sled=s.sleds.find(o=>o.home==='Spruce cabin');
  move(s,sled.x+1.9*Math.cos(sled.heading),sled.z+1.9*Math.sin(sled.heading));
  action(s,'interact');advanceExplore(s,{forward:1},6);
  assert.equal(s.chatter.count.crash,1);assert.equal(s.chatter.count.tree,1);
  const r=resumeExplore(save(s)),p=r.residents[0];
  assert.match(talk(r,p,'Watch the rider.'),/rider/);
  r.time+=3;
  assert.doesNotMatch(talk(r,p,'Watch the rider.'),/rider/);
});
test('traffic, weather and sound reactions respect proximity, cooldowns and gameplay messages',()=>{
  const s=startExplore(),c=s.chatter;
  s.sky.storm=1;pass(s,6);
  assert.equal(c.caption,null);
  const p=s.residents[0];
  p.hidden=false;move(s,p.x,p.z);
  pass(s,.5);
  assert.match(c.caption.line,/breezy/);
  s.message='Mission';s.until=s.time+8;pass(s,1);
  assert.equal(c.caption,null);assert.equal(s.message,'Mission');
  const r=resumeExplore(save(s));
  assert.equal(r.chatter.heard.squall,-1);
  s.sky.storm=0;pass(s,16);assert.equal(c.caption,null);
  action(s,'howl');s.until=0;pass(s,1);assert.match(c.caption.line,/ringtone/);
  c.ambient=false;remember(s,'tree');pass(s,20);
  assert.equal(c.caption,null);
});

test('nearby speakers take turns, CB uses real drivers and emergencies override idle radio traffic',()=>{
  const s=startExplore(),c=s.chatter,[one,two]=s.residents;
  move(s,one.x,one.z);one.hidden=two.hidden=false;two.x=one.x+2;two.z=one.z;
  pass(s,5);assert.equal(c.caption.who,one.name);
  pass(s,5);assert.equal(c.caption.who,two.name);
  pass(s,6);assert.equal(c.caption,null);
  const car=s.traffic[0];s.sled=s.sleds[0];
  move(s,car.x,car.z);pass(s,15);
  assert.equal(c.caption.who,car.name);assert.equal(c.caption.line,voices[car.name][0]);
  s.calls[0].active=true;alertRadio(s,s.calls[0]);
  pass(s,8);assert.match(c.caption.line,/battery/);
  s.calls[0].active=false;alertRadio(s,s.calls[0],true);
  pass(s,8);assert.match(c.caption.line,/clear/);
  c.scanner=c.ambient=false;pass(s,60);
  assert.equal(c.caption,null);
  const loaded=resumeExplore(save(s));
  assert.equal(loaded.chatter.scanner,false);assert.equal(loaded.chatter.ambient,false);
});

test('a plow plays the wolf dispatch exchange in order and the scanner remembers it',()=>{
  const s=startExplore(),p=s.sleds.find(p=>p.type==='plow');
  move(s,p.x-1.9,p.z);action(s,'interact');
  s.chatter.ambient=false;
  advanceExplore(s,{},20);
  const history=s.chatter.history.map(o=>o.line).reverse();
  assert.deepEqual(history,scanner.plow[0].split('|'));
  const r=resumeExplore(save(s));
  assert.equal(r.chatter.next.plow,1);
  advanceExplore(r,{},11);
  assert.ok(!r.chatter.history.some(o=>o.line===history[0]));
});

test('workshop pins keep their original destinations and door prompts across saves',()=>{
  const s=startExplore();
  for(const door of worksites){
    move(s,door.x,door.z);s.waypoint=door;
    const r=resumeExplore(save(s));
    assert.equal(r.waypoint,door);
    assert.match(prompt(r),/Enter/);
  }
});
test('10 stories have two distinct actions, resume and rotate without repeating, with finite geometry',()=>{
  let s=startExplore();
  loadStories(s,null,()=>.15);
  assert.equal(stories.length,10);
  assert.equal(availableStories(s).length,4);
  const deck=[...s.stories.order];
  for(const id of deck){
    let o=availableStories(s)[0];
    assert.equal(o.storyId,id);
    move(s,o.x,o.z+1.65);s.waypoint=o;
    assert.equal(prompt(s),o.ask);
    let parts=0;
    const check=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));parts++;};
    storyScenes(s,s.time,check,check,check);
    assert.ok(parts>2);
    if(id==='deer')assert.ok(storyDeer(s,0).buck);
    action(s,'interact');
    assert.ok(s.message.includes(o.setup));
    action(s,'interact');assert.equal(s.stories.done.has(id),false);
    s=resumeExplore(save(s));o=availableStories(s)[0];
    assert.deepEqual(s.stories.order,deck);
    assert.equal(destination(s),o);
    assert.equal(prompt(s),o.act);
    advanceExplore(s,{},1.1);action(s,'interact');
    assert.ok(s.message.includes(o.end));
    assert.equal(s.waypoint,null);
    assert.ok(s.stories.done.has(id));
    storyScenes(s,s.time,check,check,check);
    if(id==='deer'){
      s.time+=4;assert.ok(storyDeer(s,s.time).x>o.x);
      s.time+=12;assert.equal(storyDeer(s,s.time),undefined);
    }
  }
  assert.equal(availableStories(s).length,0);
  assert.equal(s.stories.done.size,10);
});
test('all twenty signs are readable and saved once and malformed or old saves remain playable',()=>{
  const s=startExplore();
  assert.equal(boards.length,20);
  for(const o of boards){
    move(s,o.x,o.z);
    assert.ok(clearStep(s,o.x,o.z));
    assert.equal(prompt(s),'Read sign',o.name);
    s.waypoint=o;
    assert.equal(resumeExplore(save(s)).waypoint,o,o.name);
    action(s,'interact');action(s,'interact');
    assert.ok(s.message.includes(o.line),o.name);
    assert.equal(s.waypoint,null);
  }
  const data=save(s);
  assert.equal(resumeExplore(data).stories.seen.size,20);
  delete data.chatter;delete data.stories;
  const old=resumeExplore(data);
  assert.equal(old.chatter.ambient,true);
  assert.equal(old.stories.seen.size,0);
  data.chatter={next:{plow:-10},count:{paid:-1},heard:{wind:'forever'}};
  data.stories={done:['bogus'],order:[2,'missing'],started:null,seen:[null,20,-1],pin:'unknown'};
  const r=resumeExplore(data);
  assert.equal(r.chatter.count.paid,0);
  assert.equal(r.stories.done.size,0);assert.equal(r.stories.seen.size,0);
  assert.equal(availableStories(r).length,4);
  assert.equal(r.waypoint,null);
});
