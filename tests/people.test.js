import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from '../site/vendor/three.module.min.js';
import {appearance,humanModel} from '../site/lib/human-model.js';
import {townPerson,cast,occupants,poseHuman} from '../site/lib/people.js';
import {startExplore} from '../site/lib/roam.js';
import {townPads} from '../site/lib/town-canvas.js';
import {counterStaff} from '../site/lib/shop-art.js';
import {shops} from '../site/lib/junction.js';
import {ghostPerson} from '../site/lib/ghost-forms.js';

test('all residents have stable characteristics across wardrobe changes and saves',()=>{
  const s=startExplore(),looks=s.people.map(p=>appearance(p,p.coat,0));
  assert.ok(new Set(looks.map(a=>a.skin)).size>=6);
  assert.ok(new Set(looks.map(a=>a.height)).size>=8);
  for(const [i,p] of s.people.entries()){
    const summer=appearance({...p},p.coat,2);
    for(const k of ['height','width','skin','hair','beard','long','id'])assert.equal(summer[k],looks[i][k],p.name);
    if(!summer.service)assert.ok(summer.warm&&!looks[i].warm);
  }
  for(const unit of s.life.units)for(const p of unit.crew)
    assert.equal(appearance(p,p.coat).duty,unit.vehicle.role);
  const amanda=s.people.find(p=>p.name==='Amanda');
  assert.equal(appearance(amanda,amanda.coat).skin,0xffdfce);
  assert.equal(appearance(amanda,amanda.coat).hair,amanda.hair);
  assert.equal(appearance('Amanda',amanda.coat,0,'neighbor').hair,amanda.hair);
  for(const door of shops){
    const staff=counterStaff({room:{door,x:0,z:0}},1);
    assert.equal(staff.length,2);
    assert.ok(staff.every(p=>Number.isFinite(p.look)&&p.z< -3));
  }
});

test('shared mesh has normalized joint weights, articulated hands, finite poses and cheaper distance geometry',()=>{
  for(const detail of [false,true]){
    const r=humanModel(appearance('Amanda',0x187662,0,'neighbor'),detail);
    const {geometry:g,skeleton}=r.mesh;
    assert.ok(r.mesh.isSkinnedMesh);
    assert.equal(skeleton.bones.length,17);
    assert.ok(g.attributes.position.count<(detail?6500:750));
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    const {skinIndex,skinWeight}=g.attributes;
    assert.ok(skinIndex.array.every(x=>x<skeleton.bones.length));
    for(let i=0;i<skinWeight.count;i++)assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6);
    assert.ok(g.index.array.every(i=>i<skinWeight.count));
    const hand=skeleton.bones[r.limb[1].hand];
    const position=p=>{
      poseHuman(r,p);r.mesh.updateMatrixWorld(true);skeleton.update();
      assert.ok(skeleton.boneMatrices.every(Number.isFinite));
      const point=new Vector3();
      for(let i=0;i<skinWeight.count;i++){
        r.mesh.getVertexPosition(i,point);
        assert.ok(r.mesh.boundingSphere.containsPoint(point),'posed vertex outside camera bounds');
      }
      return hand.getWorldPosition(new Vector3());
    };
    const rest=position({t:0});
    assert.ok(position({wave:1,t:.67}).y>rest.y+.5);
    for(const pose of [{step:-1,running:true},{role:'skater'},{role:'rider'},{role:'host'},
      {pose:'sleep'},{greeting:1},{tilt:Math.PI/2,lift:2}])position(pose);
    assert.ok(Math.abs(r.hip.getWorldPosition(new Vector3()).z)<1e-6);
    assert.deepEqual(position({t:0}),rest);
    r.dispose();
  }
});

test('the actor pool handles simultaneous responders, distance transitions, hiding and disposal',()=>{
  const group=new Group(),people=cast(group);
  const p={key:{fire:true},coat:0xf2a233,distance:7};
  people.begin();
  const first=people.actor(p),second=people.actor({...p,x:4});
  assert.notEqual(first,second);
  assert.equal(first.a.duty,'fire');
  people.begin();
  assert.equal(people.actor({...p,distance:13}),first);
  assert.ok(!second.mesh.visible);
  people.begin();
  assert.ok(!people.actor({...p,distance:22}).detail);
  for(let i=0;i<92;i++)people.begin();
  assert.equal(group.children.length,0);
});

test('only occupied vehicles have riders, including both members of a response team',()=>{
  const s=startExplore(),w=s.life.workers[0],u=s.life.units[0];
  const passengers=v=>occupants(s,v,2).map(p=>p.key);
  assert.deepEqual(passengers(w.vehicle),[]);
  w.phase='driving';
  assert.deepEqual(passengers(w.vehicle),[w.driver]);
  w.vehicle.borrowed=true;
  assert.deepEqual(passengers(w.vehicle),[]);
  u.vehicle.hidden=false;u.phase='en route';
  assert.deepEqual(passengers(u.vehicle),u.crew);
  u.phase='on scene';
  assert.deepEqual(passengers(u.vehicle),[]);
  const rider=s.traffic.find(p=>p.role==='rider');
  assert.equal(occupants(s,rider,1)[0].role,'rider');
  s.sled=rider;assert.deepEqual(passengers(rider),[]);
});

test('speech and greetings follow the speaker, motion settings, and proximity',()=>{
  const p={name:'Lee Snow'},s={x:0,z:1.15,pace:0,chatter:{caption:{who:p.name,start:1,end:4}}};
  const draw=t=>townPerson(s,t,0,0,0,0x183962,.8,false,1,0,0,p);
  assert.equal(draw(2).greeting,1);
  assert.equal(draw(0).greeting,0);assert.equal(draw(0).step,0);
  s.sled={};assert.equal(draw(2).greeting,0);
  s.chatter.caption.who='Timber';assert.equal(draw(2).talking,false);
});

test('Canvas receives posed humans by identity and spectral people keep their special roles',()=>{
  const s=startExplore(),pads=[];
  Object.assign(s,{x:1493.67,z:1452,yaw:0,season:3});
  townPads(s,2,pads,false);
  for(const [name,skin] of [['Brandon',0xfbd3bb],['Amanda',0xffdfce]]){
    const p=pads.find(o=>o.human?.key?.name===name).human;
    assert.equal(p.season,3);assert.ok(p.wave);assert.equal(p.y,10.65);
    for(const season of [0,1,2,3])assert.equal(appearance(p.key,p.coat,season,p.role).skin,skin);
  }
  for(const kind of ['usher','rider','pedestrian','keeper','angler','skater','skier','lumberjack','hiker']){
    const p=ghostPerson({kind,phase:0,x:2,y:3,z:4,yaw:0});
    assert.ok(p.ghost&&p.role===kind&&Number.isFinite(p.step));
  }
  assert.equal(ghostPerson({kind:'wolf'}),undefined);
});

test('faces retain their sculpt, eye rig and coloring down the street',()=>{
  const pool=cast(),key='Amanda';
  const counts=[];
  for(const distance of [5,21,49]){
    pool.begin();
    const r=pool.actor({key,coat:0x297562,distance,explore:true});
    const {attributes,index}=r.mesh.geometry;
    const {position,fabric,skinWeight,skinIndex}=attributes;
    const eyes=r.mesh.skeleton.bones.indexOf(r.eyes);
    assert.ok(skinIndex.array.includes(eyes));
    assert.ok(index.array.every(i=>i<position.count));
    assert.ok(Object.values(attributes).every(attr=>attr.array.every(Number.isFinite)));
    const face=fabric.array.filter(x=>x===6).length;
    assert.ok(face>150);
    for(let i=0;i<position.count;i++)assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6);
    counts.push([position.count,face]);
  }
  assert.ok(counts[0][1]>counts[1][1]*8);
  assert.equal(counts[1][1],counts[2][1]);
  assert.ok(counts[0][0]>counts[1][0]&&counts[1][0]>counts[2][0]);
  pool.dispose();
});

test('errand props follow their hand through different poses and turns',()=>{
  const pool=cast();
  for(const routine of ['coffee','bag','shovel','phone'])for(const cycle of [0,.37,.5,.89]){
    pool.begin();
    const r=pool.actor({key:'Brandon',explore:true,routine,cycle,coat:0x944724,t:2,x:31,z:-22,yaw:1.9});
    r.mesh.updateMatrixWorld(true);
    const hand=r.mesh.skeleton.bones[r.limb[1].hand];
    const palm=hand.localToWorld(new Vector3(0,-.092,.017));
    assert.ok(r.tool.getWorldPosition(new Vector3()).distanceTo(palm)<.001);
    if(routine==='shovel'){
      const blade=r.tool.localToWorld(new Vector3(0,-1,0));
      assert.ok(blade.y>=0&&blade.y<.25);
    }
  }
  pool.dispose();
});
