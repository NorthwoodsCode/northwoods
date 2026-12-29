import test from 'node:test';
import assert from 'node:assert/strict';
import {selectChecks} from './browser.js';
import {checkSource} from '../.github/scripts/push-checks.mjs';

const repo='NorthwoodsCode/northwoods',branch='release/test',sha='a'.repeat(40);
const push={id:123,event:'push',head_repository:{full_name:repo},head_branch:branch,
  head_sha:sha,status:'queued',html_url:'https://github.com/'+repo+'/actions/runs/123'};
const complete=conclusion=>({...push,status:'completed',conclusion});
const wait=async()=>{};

test('a publish request follows a queued push through completion, including a delayed start',async()=>{
  const states=[{workflow_runs:[]},{workflow_runs:[push]},{...push,status:'in_progress'},complete('success')];
  const read=async path=>{
    const url=new URL(path,'https://api.github.com');
    if(states.length>2){
      assert.equal(url.pathname,'/repos/'+repo+'/actions/workflows/check.yml/runs');
      assert.deepEqual(Object.fromEntries(url.searchParams),{event:'push',branch,head_sha:sha});
    }else assert.equal(url.pathname,'/repos/'+repo+'/actions/runs/123');
    return states.shift();
  };
  assert.equal(await checkSource({repo,branch,sha,read,wait}),'push');
  assert.equal(states.length,0);
});

test('old results, forks, other branches, PRs and different commits cannot satisfy publication',async()=>{
  const read=async()=>({workflow_runs:[
    complete('success'),complete('failure'),{...push,head_repository:{full_name:'fork/northwoods'}},
    {...push,head_branch:'other'},{...push,event:'pull_request'},{...push,head_sha:'b'.repeat(40)}
  ]});
  assert.equal(await checkSource({repo,branch,sha,read,wait}),'fresh');
});

test('a failed or superseded push and an unavailable API all prevent publication',async()=>{
  for(const result of ['failure','cancelled','timed_out','skipped','neutral']){
    const read=async path=>path.includes('?')?{workflow_runs:[push]}:complete(result);
    await assert.rejects(checkSource({repo,branch,sha,read,wait}),new RegExp(result));
  }
  const read=async()=>{throw new Error('API unavailable');};
  await assert.rejects(checkSource({repo,branch,sha,read,wait}),/API unavailable/);
});

test('a publish request stays pinned to the original run and revision while waiting',async()=>{
  for(const change of [{id:124},{head_sha:'b'.repeat(40)}]){
    const read=async path=>path.includes('?')?{workflow_runs:[push]}:{...complete('success'),...change};
    await assert.rejects(checkSource({repo,branch,sha,read,wait}),/changed while waiting/);
  }
});

test('the three browser groups run every default check once, in local suite order',()=>{
  const list=(...args)=>selectChecks(args).map(check=>check.name);
  assert.throws(()=>list('--group','unknown'),/Expected --group/);
  const groups=['gameplay','explore','scenes'].flatMap(group=>list('--group',group));
  assert.deepEqual(groups,list());
  assert.equal(new Set(groups).size,groups.length);
  assert.deepEqual(groups,[
    'driftControls','junctionControls','touchRecovery','clinicControls','casinoControls','campControls',
    'timberControls','gamesControls','dartsControls','fishingControls','takeoverControls','stuntControls','feedbackChecks',
    'loadingRecovery','fieldControls','seasonControls','eastControls','menuControls','mobileControls','softwareControls','staticControls'
  ]);
});

test('targeted browser checks keep their Canvas and WebGL variants',()=>{
  for(const flag of ['--touch','--takeover','--stunts']){
    const checks=selectChecks([flag]);
    assert.equal(checks.length,2);
    assert.equal(checks[1].name,'bound '+checks[0].name);
  }
  assert.deepEqual(selectChecks(['--scenes']),selectChecks(['--group','scenes']));
  assert.throws(()=>selectChecks(['--typo']),/Unknown browser selection/);
});
