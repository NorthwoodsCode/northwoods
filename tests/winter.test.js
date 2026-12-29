import test from 'node:test';
import assert from 'node:assert/strict';
import {startExplore,advanceExplore,action,fireExplore,progress,resumeExplore,streamValley} from '../site/lib/roam.js';
import {clockText,cycle,conditions,firstLight,forecast,inShelter,waitUntil,winterTime} from '../site/lib/winter.js';
import {travel} from '../site/lib/travel.js';
import {city,lake,blocks} from '../site/lib/region.js';
import {woodsLight} from '../site/lib/moonlight.js';
import {illuminate,shadowRay} from '../site/lib/winter-light.js';
import {nightStars,canvasStars,starlight} from '../site/lib/stars.js';
import {stoveSmoke} from '../site/lib/powder.js';
import {Group,Matrix4,PerspectiveCamera,Vector3} from '../site/vendor/three.module.min.js';

test('stars fade at dawn, disappear in bad weather and return at night',()=>{
  const group=new Group(),light=woodsLight(),draw=nightStars(group,light.uniforms);
  const [stars]=group.children,clear=conditions(firstLight);
  draw(clear,640);
  assert.ok(stars.isPoints&&stars.visible);
  assert.equal(starlight(clear),1);
  const dawn=starlight(conditions(405));
  assert.ok(dawn>0&&dawn<1);
  for(const sky of [conditions(720),conditions(1110),{day:0,rain:1},{day:0,mist:1}]){
    draw(sky,640);assert.equal(stars.visible,false);
  }
  draw(conditions(1360),640);
  assert.ok(stars.visible);
  light.dispose();
});

test('Canvas projects the same stars as WebGL without parallax or motion when held',()=>{
  const camera=new PerspectiveCamera(52,1.5,.023,1640);
  camera.rotation.set(.36,.42,0,'YXZ');camera.updateMatrixWorld();
  const draw=canvasStars(),sky=conditions(firstLight),points=[];
  const ctx={canvas:{width:900,height:600},save(){},restore(){},beginPath(){},fill(){},
    arc(x,y){points.push([x,y,this.globalAlpha]);}};
  draw(ctx,camera,sky,0);
  const held=points.splice(0);
  assert.ok(held.length>50);
  camera.position.set(320,30,-170);camera.updateMatrixWorld();
  draw(ctx,camera,sky,0);
  assert.deepEqual(points,held);
  const group=new Group(),light=woodsLight();
  nightStars(group,light.uniforms);
  const {position}=group.children[0].geometry.attributes;
  const dir=new Vector3();
  let seen=0;
  for(let i=0;i<position.count;i++){
    dir.fromBufferAttribute(position,i);
    assert.ok(dir.y>0&&Math.abs(dir.length()-1)<1e-6);
    dir.add(camera.position).project(camera);
    if(dir.z>1||Math.abs(dir.x)>1||Math.abs(dir.y)>1)continue;
    const [x,y]=held[seen++];
    assert.ok(Math.abs(x-(1+dir.x)*450)<1e-6&&Math.abs(y-(1-dir.y)*300)<1e-6);
  }
  assert.equal(seen,held.length);
  light.dispose();
});

test('smoke holds in photo mode, blows east in a storm and hides with motion off',()=>{
  const group=new Group(),s=startExplore(),matrix=new Matrix4();
  const draw=stoveSmoke(group,[{x:0,y:4.3,z:0}]);
  const plume=group.children[0];
  draw(s,1);
  const held=plume.instanceMatrix.array.slice();
  draw(s,1);
  assert.deepEqual(plume.instanceMatrix.array,held);
  plume.getMatrixAt(0,matrix);
  const calm=matrix.elements[12];
  winterTime(s,570);draw(s,1);
  plume.getMatrixAt(0,matrix);
  assert.ok(matrix.elements[12]>calm);
  assert.ok(plume.visible);
  draw(s,0);assert.equal(plume.visible,false);
});

test('the forecast stays chronological and predicts the weather across midnight and the cycle boundary',()=>{
  const s=startExplore();
  for(const m of [0,330,450,569.999,570,719.99,720,990,1320,1439.99,2159.999,4319.85]){
    let last=m;
    const choices=forecast(m);
    assert.ok(choices.length>=4);
    for(const {at,label} of choices){
      winterTime(s,m);
      assert.ok(at>last&&at<=m+1440);
      assert.ok(waitUntil(s,at));
      assert.equal(s.sky.label,label);
      assert.equal(clockText(s.minutes),clockText(at));
      last=at;
    }
  }
  assert.equal(conditions(720).label,'Clear');
  assert.equal(conditions(2160).label,'Squall');
  assert.equal(conditions(1320).label,'Aurora');
  assert.equal(clockText(cycle),'00:00');
});

test('the clock advances with active play, wraps, survives saves and defaults safely for older saves',()=>{
  const s=startExplore();
  advanceExplore(s,{},3);
  assert.ok(Math.abs(s.minutes-firstLight-6)<1e-6);
  winterTime(s,cycle-1);
  advanceExplore(s,{},1);
  assert.ok(Math.abs(s.minutes-1)<1e-6);
  const data=progress(s);
  assert.equal(resumeExplore(data).minutes,s.minutes);
  for(const minutes of [undefined,null,'1',NaN,Infinity,-1,cycle])
    assert.equal(resumeExplore({...data,minutes}).minutes,firstLight);
});

test('waiting is safe during a mission and cannot bypass jumping or a shot in flight',()=>{
  const s=startExplore();
  s.waypoint=city;
  action(s,'jump');
  assert.ok(!waitUntil(s,570));
  advanceExplore(s,{},1);
  fireExplore(s);
  assert.ok(!waitUntil(s,570));
  advanceExplore(s,{},2);
  const before=structuredClone(progress(s)),elapsed=s.time;
  assert.ok(waitUntil(s,570));assert.equal(s.time,elapsed);
  assert.deepEqual(progress(s),{...before,minutes:570});
  assert.ok(!waitUntil(s,570));
  assert.ok(!waitUntil(s,NaN));
});

test('a westerly squall changes sprint effort, and upwind cover protects Timber',()=>{
  function sprint(right,minutes,sheltered=false){
    const s=startExplore();
    s.x=lake.x;s.z=lake.z;streamValley(s);
    s.solids=sheltered?[{tree:true,x:s.x-6,z:s.z,h:9}]:[];
    winterTime(s,minutes);
    assert.equal(s.sky.sheltered,sheltered);
    for(let i=0;i<40;i++)travel(s,{right,sprint:true},1/90);
    return s.stamina;
  }
  const calm=sprint(-1,720);
  assert.ok(sprint(-1,570)<calm);
  assert.ok(sprint(1,570)>calm);
  assert.equal(sprint(-1,570,true),calm);
  const s=startExplore(),b=blocks[0];
  s.solids=[b];s.x=b.x+b.w+2;s.z=b.z;
  assert.ok(inShelter(s));
  s.x=b.x-b.w-2;
  assert.ok(!inShelter(s));
});

test('snow softens a trotting approach but a howl still scatters both deer',()=>{
  for(const [at,state] of [[570,'alert'],[720,'flee']]){
    const s=startExplore(),p=s.deer[0];
    s.x=p.x;s.z=p.z+8.4;s.pace=5;s.vz=-5;
    winterTime(s,at);
    advanceExplore(s,{forward:1},.1);
    assert.equal(p.mode,state);
    action(s,'howl');advanceExplore(s,{},.1);
    assert.ok(s.deer.slice(0,2).every(d=>d.mode==='flee'));
  }
});

test('daylight moves shadows and resets completely for the arcade camera',()=>{
  const s=startExplore(),light=woodsLight(),u=light.uniforms;
  const route=u.canopy.value;
  winterTime(s,735);illuminate(u,s,true);
  light.landscape(s.props,0,0,s.minutes);
  assert.ok(shadowRay(510).x>0&&shadowRay(930).x<0);
  assert.equal(u.shadowMix.value,.5);
  assert.notEqual(u.canopyNext.value,u.canopy.value);
  assert.equal(u.climate.value.x,1);
  assert.equal(u.weather.value.length(),0);
  const next=u.canopyNext.value;
  light.landscape(s.props,0,0,751);
  assert.equal(u.canopy.value,next);
  light.landscape(null);
  assert.equal(u.canopy.value,route);assert.equal(u.shadowMix.value,0);
  assert.equal(u.climate.value.length(),0);
  light.dispose();
});
