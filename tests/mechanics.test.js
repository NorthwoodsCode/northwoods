import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceRun,gateAt,lanes,startRun,duration,validCall,addNote,payloadInfo,timeline,howlFragment,readHowl} from '../site/lib/mechanics.js';
import {createWolf} from '../site/lib/wolf.js';

test('a centered run scores only center gates and stops at the leap',()=>{
  const run=startRun();
  assert.equal(advanceRun(run,200),true);
  assert.equal(run.time,duration);
  assert.equal(run.score,lanes.filter(l=>l===0).length);
  assert.equal(run.visited,lanes.length);
  advanceRun(run,1);assert.equal(run.visited,lanes.length);
});

test('steering to each gate works independently of tick size',()=>{
  for(const step of [1/90,.15,10]){
    const run=startRun();
    lanes.forEach((lane,i)=>{
      run.lane=lane;
      while(run.visited===i)advanceRun(run,Math.min(step,gateAt(i)-run.time+.000001));
      assert.equal(run.last.hit,true);
    });
    assert.equal(run.score,6);
  }
});

test('the relay accepts only one bounded 8-note phrase',()=>{
  const call=[];
  for(let i=0;i<20;i++)addNote(call,i?245:0,i%2?2270:42);
  assert.equal(call.length,8);
  assert.equal(validCall(call),true);
  assert.deepEqual(timeline(call).slice(0,2),[{offset:0,length:60},{offset:310,length:1400}]);
  for(const inval of [null,'',[],[...call,call[0]],[[1,10]],[[0,1]],[[0,141]],[[0,10],[86,10]],[[0,6.1]],[[0,10,'text']]]){
    assert.equal(validCall(inval),false);
  }
  assert.equal(payloadInfo(call).bytes,Buffer.byteLength(JSON.stringify(call)));
});

test('replay links round trip only valid bounded timing pairs',()=>{
  const call=[[0,6],...Array.from({length:7},()=>[85,140])];
  assert.deepEqual(readHowl(howlFragment(call)),call);
  assert.equal(howlFragment([[0,12],[20,45]]),'#howl/000c142d');
  assert.throws(()=>howlFragment([]),TypeError);
  for(const hash of ['#howl/','#howl/000','#howl/000z','#howl/0000','#howl/008d','#howl/010c','#howl/000c560a','#howl/'+'0006'.repeat(9),'#pack/000c']){
    assert.equal(readHowl(hash),null);
  }
});

test('the seven inspection points stay finite through the run and explosion',()=>{
  const model=createWolf();
  assert.equal(model.pins.length,7);
  for(let t=0;t<1;t+=.05) {
    model.pose(t,1,t,t);model.root.updateMatrixWorld();
    model.root.traverse(node=>assert.equal(node.matrixWorld.elements.every(Number.isFinite),true));
  }
});
