import test from 'node:test';
import assert from 'node:assert/strict';
import {communities,project} from '../site/lib/geography.js';
import {city,inBounds,regionAt} from '../site/lib/region.js';
import {marathon,weston,hatley,highways,roadProps,roadClearance,lanes} from '../site/lib/roads.js';
import {towns as stations} from '../site/lib/lakeland.js';
import {towns as journey} from '../site/lib/journey.js';

test('the north-up projection preserves local scale and Wisconsin community bearings',()=>{
  const origin={...communities.wausau,x:0,z:0};
  assert.equal(communities.weston.gnis,1761601); // Marathon County
  assert.deepEqual(project(communities.weston,origin,1000),{x:58,z:68});
  assert.deepEqual(project(communities.hatley,origin,1000),{x:206,z:72});
  assert.deepEqual(project(communities['marathon-city'],origin,1000),{x:-149,z:30});
  assert.equal(new Set(Object.values(communities).map(p=>p.gnis)).size,15);
  for(const town of journey){
    assert.equal(town.lat,communities[town.id].lat);
    assert.equal(town.lon,communities[town.id].lon);
  }
  assert.ok(communities.minocqua.lat>communities.rhinelander.lat);
});

test('WIS 29 town signs, route stops and terrain agree southeast and southwest of Wausau',()=>{
  assert.ok(city.x<weston.x&&weston.x<hatley.x);
  assert.ok(city.z<weston.z&&weston.z<hatley.z);
  assert.ok(marathon.x<city.x&&marathon.z>city.z);
  for(const p of [marathon,weston,hatley]){
    assert.ok(inBounds(p.x,p.z));
    assert.ok(highways[p===marathon?'west':'east'].includes(p));
    assert.equal(regionAt(p),p.name);
    assert.ok(roadClearance(p.x,p.z)<0);
    const sign=roadProps.find(s=>s.text===p.name);
    assert.ok(sign.z>city.z&&Math.hypot(sign.x-p.x,sign.z-p.z)<=5);
  }
  assert.ok(lanes.every(p=>(p.w===0)!==(p.d===0)),'Painted roads must be strips');
  assert.ok(roadClearance(388,-395)>0,'The old Hatley road must be gone');
});

test('the northern game stations preserve the east-west and north-south ordering of the real towns',()=>{
  const places=[{...city,name:'Wausau'},...stations];
  const byName=name=>Object.values(communities).find(p=>p.name===name);
  for(const a of places)for(const b of places){
    const p=byName(a.name),q=byName(b.name);
    assert.equal(a.x<b.x,p.lon<q.lon,a.name+' west of '+b.name);
    assert.equal(a.z<b.z,p.lat>q.lat,a.name+' north of '+b.name);
  }
});
