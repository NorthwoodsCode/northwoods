import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,action,advanceExplore,progress,resumeExplore,streamValley,prompt} from '../site/lib/roam.js';
import {mountSled} from '../site/lib/free-ride.js';
import {transferCargo,serviceVehicle,titlePrice,parts,paintCSS} from '../site/lib/garage.js';
import {drivetrain,suspension} from '../site/lib/suspension.js';
import {release} from '../site/lib/roadside.js';
import {detours,detourStep,detourGoal} from '../site/lib/detours.js';
import {detourScene} from '../site/lib/detour-art.js';
import {standing,partsPrice,reputationChange} from '../site/lib/reputation.js';
import {waitUntil} from '../site/lib/winter.js';
import {chatterStep,talk} from '../site/lib/chatter.js';
import {voices,comebacks} from '../site/lib/local-lines.js';

const reload=s=>resumeExplore(JSON.parse(JSON.stringify(progress(s))));
function move(s,p){
  s.x=p.x;s.z=p.z;streamValley(s);
}
function spawn(id){
  const s=startExplore();
  s.detours.wait=0;
  s.sky.day=id==='meteor'?0:1;
  s.sky.storm=id==='signal'?1:0;s.sky.snow=s.sky.storm;
  if(id==='cache')s.reputation.score=8;
  detourStep(s,.03,false,()=>id==='belt'?0:.99);
  assert.equal(s.detours.active?.id,id);
  return s;
}

test('permanent titles, paint, costs and part eligibility follow the individual machine across saves',()=>{
  const s=startExplore(),[p,q]=s.sleds;
  assert.equal(titlePrice(s),0);
  assert.equal(serviceVehicle(s,{...p,source:{}},'title'),false);
  assert.equal(serviceVehicle(s,p,'tune'),false);
  assert.ok(serviceVehicle(s,p,'title'));
  assert.equal(serviceVehicle(s,p,'title'),false);
  assert.equal(titlePrice(s),50);
  assert.equal(serviceVehicle(s,q,'title'),false);
  assert.equal(serviceVehicle(s,p,'lights'),false);
  s.works.cash=220;
  for(const [id] of parts)assert.ok(serviceVehicle(s,p,id));
  assert.equal(s.works.cash,20);
  assert.equal(serviceVehicle(s,p,'lights'),false);
  assert.ok(serviceVehicle(s,p,'finish',3));assert.ok(serviceVehicle(s,p,'manual'));
  assert.equal(serviceVehicle(s,p,'finish',-1),false);
  assert.equal(p.ridden,undefined);
  const back=reload(s);
  assert.equal(back.works.cash,20);
  assert.deepEqual(back.sleds[0].kit,p.kit);
  assert.equal(paintCSS(back.sleds[0]),'#ffba28');
  assert.equal(back.sleds[1].kit,undefined);
  const data=progress(s);
  data.garage=[null,{home:p.home,finish:50,tune:1}, {home:'Unknown'}];
  assert.deepEqual(resumeExplore(data).sleds[0].kit,{finish:0,manual:false});
  delete data.garage;delete data.detours;delete data.reputation;
  assert.equal(resumeExplore(data).reputation.score,0);
});

test('cargo stays with its rack and transfers only at the machine without losing materials',()=>{
  const s=startExplore(),p=s.sleds[0];
  s.works.cash=20;s.outfit.stock=[16,2,1];
  serviceVehicle(s,p,'title');serviceVehicle(s,p,'rack');
  for(let i=0;i<12;i++)assert.ok(transferCargo(s,p,0,true));
  assert.equal(transferCargo(s,p,1,true),false);
  const r=reload(s),v=r.sleds[0];
  assert.deepEqual(v.kit.cargo,[12,0,0]);assert.equal(r.outfit.stock[0],4);
  assert.ok(transferCargo(r,v,0,false));assert.equal(r.outfit.stock[0],5);
  r.x+=12;assert.equal(transferCargo(r,v,0,false),false);
  assert.equal(v.kit.cargo[0],11);
});

test('manual low trades top speed for torque, shifting and studs change actual driving',()=>{
  const ride=(tune,manual=false)=>{
    const s=startExplore(),p=s.sleds[0];
    mountSled(s,p);p.mount=1;p.kit={tune,manual};
    advanceExplore(s,{forward:1},.45);
    return s;
  };
  const stock=ride(false),tuned=ride(true),low=ride(true,true);
  assert.ok(tuned.pace>stock.pace*1.2);
  assert.ok(low.pace>tuned.pace);
  const p=low.sled;
  action(low,'shiftUp');assert.equal(p.gear,2);
  action(low,'shiftUp');action(low,'shiftUp');assert.equal(p.gear,3);
  const back=reload(low);
  assert.ok(back.sled.kit.manual&&back.sled.gear===1);
  const base=p.surface={name:'Lake ice',traction:.76,limit:1,grip:2.65};
  const fast=drivetrain(p,1,0,.1,base);
  p.gear=1;p.kit.studs=true;
  const slow=drivetrain(p,1,0,.1,base);
  assert.ok(slow.limit<fast.limit&&slow.grip>fast.grip&&slow.traction>fast.traction);
  action(low,'brake');assert.equal(p.speed,0);
});

test('lean follows lateral acceleration, shocks damp pitch, reduced motion and reverse clear movement',()=>{
  const p={type:'sled',x:0,z:22,speed:10,pace:10,heading:0};
  suspension(p,9,.1,.1,false);
  const pitch=p.pitch;
  assert.ok(p.bank>0&&pitch>0&&p.hubs.every(Number.isFinite));
  const truck={...p,type:'pickup',bank:0,pitch:0,kit:{shocks:true}};
  suspension(truck,9,.1,.1,false);
  assert.ok(truck.bank<0&&truck.pitch<pitch);
  suspension(truck,10,0,.1,true);
  assert.equal(truck.bank,0);assert.equal(truck.pitch,0);assert.equal(truck.hubs,null);
  p.pace=1;p.surface={powder:true,grip:5,limit:.7,traction:.6};
  for(let i=0;i<12;i++)drivetrain(p,1,1,.1,p.surface);
  assert.equal(p.rut,1);
  const loose=drivetrain(p,-1,0,.5,p.surface);
  assert.equal(p.rut,0);assert.equal(loose.traction,.6);
});

test('each roadside encounter has a reachable action, pays only once and leaves the GPS alone',()=>{
  for(const [id,spec] of Object.entries(detours)){
    let s=spawn(id);
    s.waypoint={pin:true,name:'GPS pin',x:77,z:24};
    if(id==='meteor')detourStep(s,3.2,false);
    let n=0;
    const check=(...args)=>{n++;for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));};
    for(const time of [0,2])detourScene(s,time,check,check,check,false);
    assert.ok(n>1);
    for(let i=0;i<3&&!s.detours.active.complete;i++){
      const a=s.detours.active;
      move(s,detourGoal(a));
      if(id==='cargo')detourStep(s,.05,false);
      else{
        if(id==='signal'){
          assert.match(prompt(s),/Wait/);action(s,'interact');assert.equal(s.works.cash,0);a.age=3;
        }
        if(id==='cache'){
          assert.match(prompt(s),/Vision/);action(s,'interact');assert.equal(s.works.cash,0);s.vision=true;
        }
        assert.ok(prompt(s));action(s,'interact');
      }
      if(!s.detours.active.complete)s=reload(s);
    }
    assert.equal(s.works.cash,spec.pay,id);assert.equal(s.outfit.xp,8);
    assert.equal(s.reputation.score,(id==='cache'?8:0)+spec.trust);
    assert.equal(s.waypoint.x,77);
    assert.equal(s.detours.done[id],1);
    detourStep(s,8,false,()=>0);
    assert.equal(s.detours.active,null);
    const r=reload(s);
    assert.equal(r.works.cash,spec.pay);assert.equal(r.detours.done[id],1);
    assert.ok(r.detours.wait>0&&r.detours.active===null);
  }
});

test('encounters wait for a quiet moment and expire with no penalty or duplicate spawn',()=>{
  const s=startExplore();s.detours.wait=0;s.until=3;
  detourStep(s,1,false);assert.equal(s.detours.active,null);
  s.time=4;s.ufo={};detourStep(s,1,false);assert.equal(s.detours.active,null);
  s.ufo=null;s.stage=2;detourStep(s,1,false);assert.equal(s.detours.active,null);
  s.stage=0;detourStep(s,1,false,()=>0);
  assert.equal(s.detours.active.id,'belt');
  s.x=130;detourStep(s,1,false);assert.equal(s.detours.active,null);
  s.x=0;s.until=0;detourStep(s,120,false,()=>0);
  assert.notEqual(s.detours.active.id,'belt');
  assert.equal(s.reputation.score,0);assert.equal(s.works.cash,0);
  const data=progress(s);
  data.detours.active.id='__proto__';
  assert.equal(resumeExplore(data).detours.active,null);
});

test('trust reflects player rescues, limits pileup penalties and discounts actual purchases',()=>{
  const s=startExplore();
  release(s,s.calls[0],false);assert.equal(s.reputation.score,0);
  release(s,s.calls[1],true);release(s,s.calls[2],true);
  assert.equal(standing(s),'Good neighbor');assert.equal(partsPrice(s,50),45);
  const p=s.sleds[0];s.works.cash=45;
  serviceVehicle(s,p,'title');assert.ok(serviceVehicle(s,p,'tune'));
  assert.equal(s.works.cash,0);
  reputationChange(s,4);assert.equal(partsPrice(s,50),40);
  reputationChange(s,-2);reputationChange(s,-2);
  assert.equal(reload(s).reputation.score,6);
});

test('a local can trade jokes with Timber, become a friend and reveal a private cache',()=>{
  const s=startExplore(),p=s.residents.find(o=>o.name==='June Ash');
  assert.ok(talk(s,p,'tip').includes(voices[p.name][0]));
  s.time=6;chatterStep(s);
  assert.equal(s.chatter.caption.line,comebacks[p.name]);
  talk(s,p,'tip');assert.equal(s.reputation.bond[p.name].visits,1);
  for(let i=1;i<=2;i++){s.time+=10;assert.ok(waitUntil(s,s.minutes+1440));talk(s,p,'tip');}
  const r=reload(s);
  assert.equal(r.reputation.score,1);assert.equal(r.reputation.bond[p.name].visits,3);
  detourStep(r,9,false,()=>0);
  assert.equal(r.detours.active.id,'cache');
  assert.equal(r.detours.tip,false);
  const muted=startExplore();muted.chatter.timber=false;
  talk(muted,muted.residents.find(o=>o.name===p.name),'tip');
  assert.ok(!muted.chatter.reply);
});

test('a return visit counts after a full three-day forecast but not after a same-day reload',()=>{
  const s=startExplore();
  const visit=state=>talk(state,state.residents.find(p=>p.name==='June Ash'),'tip');
  visit(s);
  const r=reload(s);
  visit(r);
  assert.equal(r.reputation.bond['June Ash'].visits,1);
  for(let i=0;i<3;i++)assert.ok(waitUntil(r,r.minutes+1440));
  assert.equal(r.minutes,s.minutes);
  const later=reload(r);
  visit(later);
  assert.equal(later.reputation.bond['June Ash'].visits,2);
});

test('deputies notice fast repeat offenders near town, but alerts and caption preferences have priority',()=>{
  const s=startExplore(),c=s.chatter;
  mountSled(s,s.sleds[0]);
  const neighbor=s.residents[1];Object.assign(neighbor,{hidden:false,x:s.x,z:s.z+9});
  reputationChange(s,-2);s.pace=17;s.time=13;
  chatterStep(s);
  assert.equal(c.caption.who,'Sheriff');
  assert.equal(c.lines[0].who,'Timber');
  const r=reload(s);
  assert.equal(standing(r),'On thin ice');
  r.pace=17;r.time=12;r.chatter.scanner=false;
  chatterStep(r);assert.notEqual(r.chatter.caption?.who,'Sheriff');
});

test('all paired setups have a speaker and fresh, short replies',()=>{
  const replies=Object.values(comebacks);
  assert.equal(new Set(replies).size,replies.length);
  for(const [name,text] of Object.entries(comebacks)){
    assert.ok(voices[name][0]);
    assert.ok(text.length<120);
  }
});
