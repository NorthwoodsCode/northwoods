import assert from 'node:assert/strict';
import test from 'node:test';
import {startExplore,advanceExplore,action,progress,resumeExplore} from '../site/lib/roam.js';
import {alertRadio,chatterStep,remember,quip} from '../site/lib/chatter.js';
import {timberLines} from '../site/lib/timber-lines.js';
import {scanner} from '../site/lib/overheard.js';
import {createWolf} from '../site/lib/wolf.js';
import {winterWolf} from '../site/lib/pelt.js';
import {roamPose} from '../site/lib/valley.js';

function pass(s,seconds){
  s.time+=seconds;chatterStep(s);
  return s.chatter.caption;
}

test('every situation rotates distinct captions and gives longer lines more reading time',()=>{
  const all=Object.values(timberLines).flat();
  assert.equal(new Set(all).size,all.length);
  for(const [key,lines] of Object.entries(timberLines)){
    assert.ok(lines.length>=3);
    assert.equal(new Set(lines).size,lines.length);
    const s=startExplore();
    for(const entry of [...lines,lines[0]]){
      const value=key==='rout'?231:16;
      const line=typeof entry==='function'?entry(value):entry;
      quip(s,key,key,value);
      const caption=pass(s,5);
      assert.equal(caption.channel,'timber');
      assert.equal(caption.line,line);
      assert.equal(caption.end,s.time+Math.max(3,1.2+line.length*.055));
      pass(s,23);
    }
  }
});

test('howling again during directions changes the reply without spending the roll call',()=>{
  for(const delay of [.3,2.5]){
    const s=startExplore();
    action(s,'howl');advanceExplore(s,{},delay);
    action(s,'howl');
    if(delay<2.2)assert.equal(s.howl,0);
    advanceExplore(s,{},4.5);
    assert.equal(s.chatter.caption.line,timberLines.encore[0]);
    assert.equal(s.chatter.next['Timber/rollCall'],undefined);
    assert.equal(s.chatter.history.length,1);
  }
});

test('Todd gets introduced before his one radio appearance, including on an older trail',()=>{
  const data=progress(startExplore());
  data.chatter.next['Timber/howl']=3;
  const s=resumeExplore(data);
  action(s,'howl');
  assert.equal(pass(s,5).line,timberLines.howl[0]);
  const r=resumeExplore(progress(s));
  action(r,'interact');
  assert.ok(r.sled);
  let caption=pass(r,10);
  const turns=scanner.todd[0].split('|');
  for(const [i,line] of turns.entries()){
    assert.equal(caption.line,line);
    assert.equal(caption.who,i%2?'Unit 12':'Dispatch');
    if(i===2)assert.ok(caption.end-caption.start<3);
    if(i<turns.length-1)caption=pass(r,caption.end-r.time+.1);
  }
  const next=resumeExplore(progress(r));
  assert.ok(next.sled);
  assert.ok(!turns.includes(pass(next,10).line));
  assert.equal(next.chatter.next.todd,1);
});

test('hopping out after a collision earns one parking comment, but ordinary parking stays quiet',()=>{
  const s=startExplore(),c=s.chatter;
  action(s,'interact');
  assert.ok(s.sled);
  remember(s,'crash');remember(s,'tree');
  action(s,'interact');
  assert.equal(s.sled,null);
  assert.equal(pass(s,5).line,timberLines.parkCrash[0]);
  assert.equal(c.heard.tree,c.heard.crash);
  assert.equal(c.next['Timber/tree'],undefined);
  pass(s,25);remember(s,'park');
  assert.equal(pass(s,4),null);
});

test('boost into a tree gets one reaction before idle radio without spending either ordinary line',()=>{
  const s=startExplore(),c=s.chatter;
  s.sled=s.sleds[0];s.time=12;
  remember(s,'boost');
  assert.equal(pass(s,2.7),null);
  remember(s,'crash');remember(s,'tree');
  assert.equal(pass(s,1).line,timberLines.boostCrash[0]);
  assert.equal(c.next['Timber/boost'],undefined);
  assert.equal(c.next['Timber/tree'],undefined);
  assert.equal(c.heard.tree,c.heard.crash);
  assert.equal(c.history.length,1);
  assert.equal(pass(s,18).channel,'scanner');
});

test('a call beats the roast, then Timber answers before the normal quiet interval expires',()=>{
  const s=startExplore(),call=s.calls[0];
  s.time=6;call.active=true;
  remember(s,'crash');alertRadio(s,call);
  const radio=pass(s,1.2);
  assert.equal(radio.channel,'scanner');
  assert.equal(pass(s,radio.end-s.time+1),null);
  assert.equal(pass(s,1.1).line,timberLines.crash[0]);
});

test('Timber lets the howl directions finish, then rotates through lines across saves',()=>{
  const s=startExplore();
  action(s,'howl');advanceExplore(s,{},3);
  assert.equal(s.chatter.caption,null);
  advanceExplore(s,{},1.4);
  const a=s.chatter.caption;
  assert.equal(a.who,'Timber');assert.equal(a.line,timberLines.howl[0]);
  assert.ok(a.end>a.start);
  assert.deepEqual(s.chatter.history[0],{who:'Timber',line:a.line});
  const back=resumeExplore(progress(s));
  assert.equal(back.chatter.caption,null);
  action(back,'howl');advanceExplore(back,{},4.5);
  assert.equal(back.chatter.caption.line,timberLines.howl[1]);
});

test('a tree gets one specific joke, with a cooldown and independent saved mute',()=>{
  const s=startExplore();
  s.chatter.ambient=s.chatter.scanner=false;
  remember(s,'crash');remember(s,'tree');
  assert.equal(pass(s,4.3).line,timberLines.tree[0]);
  remember(s,'crash');
  assert.equal(pass(s,19),null);
  assert.equal(s.chatter.next['Timber/crash'],undefined);
  pass(s,4);remember(s,'tree');
  assert.equal(pass(s,1).line,timberLines.tree[1]);
  s.chatter.timber=false;s.chatter.ambient=true;
  const data=progress(s),muted=resumeExplore(data);
  remember(muted,'crash');
  assert.equal(pass(muted,5),null);
  assert.equal(muted.chatter.ambient,true);
  assert.equal(muted.chatter.count.crash,3);
  delete data.chatter.timber;
  assert.equal(resumeExplore(data).chatter.timber,true);
});

test('objectives can expire a pending joke and combat suppresses new ones',()=>{
  const s=startExplore();
  s.until=14;quip(s,'lostFish');
  assert.equal(pass(s,5),null);
  assert.equal(pass(s,10),null);
  s.stage=2;quip(s,'howl');s.stage=0;
  assert.equal(pass(s,1),null);
  assert.equal(s.chatter.history.length,0);
});

test('Timber reacts to a caption, resets between poses and respects reduced motion',()=>{
  const rig=createWolf(false),s=startExplore();
  const pelt=winterWolf(rig,{},true);
  const {expression}=pelt.skin[0].material.uniforms;
  const pose=reduce=>{
    roamPose(rig,s,5,undefined,reduce);
    pelt.show(5,0);
    return [rig.head.rotation.y,rig.jaw.rotation.z,...rig.eyes.map(o=>o.socket.scale.y)];
  };
  const neutral=pose(false);
  s.chatter.caption={channel:'timber',start:4.55,end:8,glance:1};
  const talking=pose(false);
  assert.ok(talking[0]>neutral[0]+.5&&talking[1]<neutral[1]-.1);
  assert.notEqual(talking[2],talking[3]);
  assert.ok(expression.value.x<0&&expression.value.y>0);
  assert.deepEqual(pose(false),talking);
  assert.deepEqual(pose(true).slice(0,2),neutral.slice(0,2));
  s.chatter.caption=null;
  assert.deepEqual(pose(false),neutral);
  assert.deepEqual(expression.value.toArray(),[0,0]);
});

test('Timber carries his tail near his hocks at rest and lifts it to run',()=>{
  const rig=createWolf(false),tip=rig.root.position.clone();
  for(let frame=0;frame<90;frame++){
    const height=speed=>{
      rig.pose(frame/15,speed);
      return rig.tail.at(-1).localToWorld(tip.set(-.409,0,0)).y;
    };
    const idle=height(0);
    assert.ok(idle>.15&&idle<.5);
    assert.ok(height(1)>idle+.2);
  }
});
