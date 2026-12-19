import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../site/vendor/three.module.min.js';
import {advanceRun,cycleWeapon,duration,gateAt,lanes,startRun,targetHeight,trigger,weapons} from '../site/lib/mechanics.js';
import {createWolf} from '../site/lib/wolf.js';
import {trajectory,weaponEffects} from '../site/lib/weapons.js';
import {controller} from '../site/lib/controller.js';

function tap(run){
  trigger(run,true);trigger(run,false);
}

test('a tap breaks one aligned crystal and leaves signal collection independent',()=>{
  const run=startRun();
  tap(run);tap(run);
  assert.equal(run.fired,1);
  assert.equal(run.bonus,100);
  assert.equal(run.score,0);
  advanceRun(run,.6);tap(run);
  assert.equal(run.bonus,100);
  assert.equal(run.fired,2);
  run.lane=1;
  advanceRun(run,3);tap(run);
  assert.equal(run.score,0);
  assert.equal(run.bonus,100);
  assert.equal(run.targets[1].hitAt,Infinity);
  assert.ok(!run.discovery);
  const fresh=startRun();
  assert.equal(fresh.bonus,0);
  assert.equal(fresh.targets[0].hitAt,Infinity);
  advanceRun(fresh,duration);tap(fresh);
  assert.equal(fresh.fired,0);
  assert.ok(!fresh.firing);
});

test('tracers and fireballs unlock on actual signals and bonus crystals pay 250',()=>{
  const run=startRun();
  for(let i=0;i<lanes.length;i++){
    run.lane=lanes[i];
    advanceRun(run,gateAt(i)-1.9-run.time);
    const before=run.bonus;
    tap(run);
    advanceRun(run,1.9);
    assert.equal(run.bonus-before,i%4===3?250:100);
    assert.equal(run.score,i+1);
    if(i===2||i===3||i===4||i===6||i===7){
      cycleWeapon(run);
      assert.equal(run.weapon,({2:0,3:1,4:0,6:1,7:2})[i]);
    }
  }
  assert.equal(run.bonus,2200);
  assert.ok(run.discovery);
  cycleWeapon(run);assert.equal(run.weapon,0);
});

test('held fire overheats, cools and recovers without depending on frame rate',()=>{
  for(const [i,weapon] of weapons.entries()){
    const run=startRun();run.weapon=i;
    trigger(run,true);
    while(!run.overheated)advanceRun(run,weapon.interval);
    const shots=run.fired;
    assert.ok(shots>1);
    const ready=run.nextShot;
    advanceRun(run,ready-run.time-.01);
    assert.equal(run.fired,shots);
    assert.ok(run.overheated);
    advanceRun(run,.02);
    assert.equal(run.fired,shots+1);
    trigger(run,false);
    advanceRun(run,6);
    assert.equal(run.heat,0);
    assert.equal(run.fired,shots+1);
    const play=frames=>{
      const r=startRun();r.weapon=i;
      trigger(r,true);
      r.lane=-1;
      for(let j=1;j<=frames;j++)advanceRun(r,12*j/frames-r.time);
      return r;
    };
    const a=play(1),b=play(730);
    for(const key of ['fired','bonus','score','overheated'])assert.equal(a[key],b[key]);
    assert.ok(Math.abs(a.heat-b.heat)<1e-6);
    assert.ok(a.shots.length<12);
  }
});

test('projectiles travel on the original line and score only when they arrive',()=>{
  for(const weapon of [1,2]){
    const r=startRun();r.weapon=weapon;
    tap(r);r.lane=-1;
    const shot=r.shots[0];
    advanceRun(r,shot.hitAt*.9);
    assert.equal(r.bonus,0);
    assert.ok(r.position<0);
    assert.ok(trajectory(shot,r.time)[2]>10*r.time-shot.distance);
    advanceRun(r,shot.hitAt-r.time);
    assert.equal(r.bonus,100);
    const [x,y,z]=trajectory(shot,r.time);
    assert.equal(x,0);
    assert.equal(y,targetHeight);
    assert.ok(Math.abs(z-(10*r.time-shot.distance))<1e-6);
    advanceRun(r,0);assert.equal(r.bonus,100);
  }
});

test('photo mode keeps impact fragments fixed and reduced motion removes the spray',()=>{
  const root=new Group(),wolf=createWolf(false,true),run=startRun();
  const draw=weaponEffects(root,wolf),group=root.children[0];
  const chips=group.children.find(c=>c.isInstancedMesh);
  draw(run,false,false,false);assert.ok(!group.visible);
  tap(run);advanceRun(run,.15);
  draw(run,false,false,true);
  assert.ok(chips.count>0&&chips.instanceMatrix.array.every(Number.isFinite));
  const still=chips.instanceMatrix.array.slice();
  draw(run,false,false,true);
  assert.deepEqual(chips.instanceMatrix.array,still);
  draw(run,true,false,true);assert.ok(!chips.visible);
  draw(startRun(),false,false,true);assert.ok(!group.visible);
});

test('standard right trigger holds until release or disconnect and the bumper cycles once',()=>{
  const keys=[],poll=controller();
  const pad={mapping:'standard',axes:[0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
  let connected=true;
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>connected?[pad]:[]}});
  try{
    const tick=()=>poll(key=>keys.push(key));
    tick();pad.buttons[7].value=.7;tick();tick();
    pad.buttons[5].pressed=true;tick();tick();
    pad.buttons[7].value=0;tick();pad.buttons[7].pressed=true;tick();
    connected=false;tick();tick();
    assert.deepEqual(keys,['fire','weapon','release','fire','release']);
  }finally{
    if(descriptor)Object.defineProperty(globalThis,'navigator',descriptor);
    else delete globalThis.navigator;
  }
});
