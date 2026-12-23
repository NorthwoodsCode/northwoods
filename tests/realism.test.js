import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Raycaster,Vector3} from '../site/vendor/three.module.min.js';
import {createWolf} from '../site/lib/wolf.js';
import {winterWolf} from '../site/lib/pelt.js';
import {advanceRun,startRun} from '../site/lib/mechanics.js';
import {gallopRate,racePose} from '../site/lib/motion.js';
import {drift} from '../site/lib/ice.js';
import {openingShot,pawSpray} from '../site/lib/cinema.js';
import {companions} from '../site/lib/trail.js';
import {woodBuilder,rockShape} from '../site/lib/banks.js';

test('the opening frames the eye, the nostrils are recessed and the jaws meet until the howl',()=>{
  for(const light of [true,false]){
    const rig=createWolf(false,true),pelt=winterWolf(rig,{},light);
    const head=pelt.skin.find(m=>m.parent===rig.head);
    const jaw=pelt.skin.find(m=>m.parent===rig.jaw);
    const camera=new PerspectiveCamera(45,16/9,.023,150);
    const pose=t=>{
      rig.pose(t,0,0,0,t);pelt.show(t,0);rig.root.updateMatrixWorld();
    };
    // Cast in skull coordinates even when the head turns or tilts.
    const hit=(mesh,p,d,kind)=>{
      const ray=new Raycaster(rig.head.localToWorld(p),d.transformDirection(rig.head.matrixWorld));
      const [surface]=ray.intersectObject(mesh,false);
      assert.ok(surface);
      if(kind!==undefined)assert.equal(mesh.geometry.attributes.coat.getY(surface.face.a),kind);
      return rig.head.worldToLocal(surface.point);
    };
    pose(.45);
    // The first surface inside the inlet and side fold must still be
    // nose leather (6). Pale fur used to protrude through the recess.
    const nose=(y,z)=>hit(head,new Vector3(1,y,z),new Vector3(-1,0,0),6).x;
    for(const s of [-1,1]){
      assert.ok(nose(-.16,.025*s)-nose(-.16,.069*s)>.018);
      nose(-.192,.085*s);
    }
    for(const {focus,s} of rig.eyes){
      const {x,y}=focus.position;
      const eye=hit(head,new Vector3(x,y,s),new Vector3(0,0,-s));
      assert.ok(eye.distanceTo(focus.position)<.018);
    }
    for(const aspect of [16/9,390/844]){
      camera.aspect=aspect;
      openingShot(rig,camera,.45);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const eye=rig.eyes[0].focus.getWorldPosition(new Vector3()).project(camera);
      assert.ok(Math.hypot(eye.x,eye.y)<.001);
    }
    function gap(t){
      pose(t);
      const upper=hit(head,new Vector3(.61,-1,0),new Vector3(0,1,0));
      const lower=hit(jaw,new Vector3(.61,0,0),new Vector3(0,-1,0));
      return upper.y-lower.y;
    }
    for(const t of [.45,1.97,3.5,7.4])assert.ok(gap(t)<=0);
    assert.ok(gap(6.2)>.035);
  }
});

test('the four legs, paws and back share one closed, consistently wound skin',()=>{
  for(const light of [true,false]){
    const rig=createWolf(false,true);
    const pelt=winterWolf(rig,{},light);
    const body=pelt.skin.find(mesh=>mesh.isSkinnedMesh);
    const {attributes,index,userData:{surface,full,chase}}=body.geometry;
    const {position,skinIndex,skinWeight}=attributes;
    assert.equal(position.count,skinWeight.count);
    assert.equal(position.count,skinIndex.count);
    assert.ok(skinIndex.array.every(i=>i<body.skeleton.bones.length));
    for(let i=0;i<skinWeight.count;i++){
      const w=skinWeight.array,j=i*4;
      assert.ok(Math.abs(w[j]+w[j+1]+w[j+2]+w[j+3]-1)<1e-5);
    }
    const directed=new Set(),ids=new Set();
    for(let i=0;i<surface;i+=3){
      for(let j=0;j<3;j++){
        const a=index.getX(i+j),b=index.getX(i+(j+1)%3);
        assert.notEqual(a,b);
        assert.ok(!directed.has(a*position.count+b));
        directed.add(a*position.count+b);ids.add(a);
      }
    }
    for(const edge of directed){
      const a=Math.floor(edge/position.count),b=edge%position.count;
      assert.ok(directed.has(b*position.count+a));
    }
    // A single sphere topology, including all toe boxes. Exclude the
    // separate tapered hair triangles from the Euler characteristic.
    assert.equal(ids.size-directed.size/2+surface/3,2);
    assert.ok(surface<chase&&chase<full);
    const footIds=new Set(rig.limbs.map(l=>body.skeleton.bones.indexOf(l.foot)));
    for(const i of ids)footIds.delete(skinIndex.getX(i));
    assert.equal(footIds.size,0);
    const p=new Vector3();
    const pose=t=>{
      rig.pose(t,0,0,0,t);pelt.show(t,0);rig.root.updateMatrixWorld();
      const points=[];
      for(const i of ids){
        body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld);
        assert.ok(Number.isFinite(p.x+p.y+p.z));
        if(i%100===0)points.push(...p.toArray());
      }
      return points;
    };
    const rest=pose(.2),standing=pose(6);
    assert.notDeepEqual(rest,standing);
    assert.deepEqual(rest,pose(.2));
  }
});

test('the ribs expand on inhalation and the snow displacement tracks paw height',()=>{
  const rig=createWolf(false,true),track=new Group();
  const pelt=winterWolf(rig,{},true);
  const mesh=pelt.skin.find(m=>m.isSkinnedMesh);
  const update=drift(track,{}, {},true);
  const snow=track.children[0],feet=snow.material.uniforms.feet.value;
  const pose=t=>{
    rig.pose(t,0,0,0,t);pelt.show(t,0);rig.root.updateMatrixWorld();
    update(0,rig);
    return mesh.skeleton.bones[0].scale.z;
  };
  const inhale=pose(.7);
  assert.ok(inhale>pose(2.2));
  const rest=feet.map(p=>p.clone());
  pose(3.5);
  assert.ok(feet[0].y>rest[0].y);
  assert.ok(feet[0].x<rest[0].x);
  pose(2.2);assert.deepEqual(feet,rest);
  update(13,rig);assert.equal(snow.visible,false);
});

test('the loaded foreleg flexes and a turn bends the tail along its length',()=>{
  const rig=createWolf(false,true),run=startRun();
  const pelt=winterWolf(rig,{},true,false,true);
  const fore=rig.limbs.find(l=>l.front&&l.s===1);
  const body=pelt.skin.find(m=>m.isSkinnedMesh);
  const muscle=body.skeleton.bones.find(b=>b.parent===fore.upper);
  function sample(phase,velocity){
    run.time=(2*Math.PI+phase)/(10*gallopRate);
    run.velocity=velocity;
    racePose(rig,run);pelt.show(run.time,0);
    return rig.tail.map(joint=>joint.rotation.y);
  }
  sample(0,0);
  assert.ok(fore.planted&&fore.load>.9);
  const width=muscle.scale.z;
  const straight=sample(1.5,0);
  assert.ok(!fore.planted&&muscle.scale.z<width);
  const left=sample(1.5,-1),right=sample(1.5,1);
  const bend=right.map((angle,i)=>angle-straight[i]);
  assert.ok(bend[2]>bend[0]&&bend[0]>bend.at(-1));
  for(const [i,angle] of straight.entries()){
    assert.ok(Math.abs(left[i]+right[i]-2*angle)<1e-6);
  }
  assert.deepEqual(sample(1.5,0),straight);
});

test('impact powder and splinters freeze on pause, clear on rewind and honor reduced motion',()=>{
  const route=new Group(),wolf=createWolf(false,true),run=startRun();
  const spray=pawSpray(route,wolf);
  const [snow,chips]=route.children;
  const sample=t=>{
    advanceRun(run,t-run.time);racePose(wolf,run);spray(run.time,720,false,run.velocity);
    const {position,strength}=snow.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(strength.array.every(Number.isFinite));
    assert.ok(chips.instanceMatrix.array.every(Number.isFinite));
    return position.array.slice();
  };
  sample(.1);assert.equal(snow.geometry.drawRange.count,0);
  const contact=sample(.44);
  assert.ok(chips.visible&&chips.count>0);
  assert.ok(snow.geometry.drawRange.count>chips.count);
  const airborne=sample(.48),matrices=chips.instanceMatrix.array.slice();
  assert.notDeepEqual(airborne,contact);
  assert.deepEqual(airborne,sample(.48));
  assert.deepEqual(chips.instanceMatrix.array,matrices);
  const fresh=startRun();racePose(wolf,fresh);spray(.01,720,false);
  assert.equal(snow.geometry.drawRange.count,0);assert.equal(chips.count,0);
  spray(.1,720,true);assert.ok(!snow.visible&&!chips.visible);
});

test('pack shadows follow the wolves, including the unlocked companion',()=>{
  const route=new Group(),update=companions(route,{},false,{});
  const shadows=route.getObjectByName('Pack shadows');
  const run=startRun();
  update(run);assert.ok(!shadows.visible);
  run.time=30.57;update(run);
  assert.ok(shadows.visible&&shadows.count>=2);
  const without=shadows.count;
  run.discovery=true;update(run);
  assert.ok(shadows.count>without&&shadows.count<=15);
  const matrices=shadows.instanceMatrix.array.slice();
  update(run);assert.deepEqual(shadows.instanceMatrix.array,matrices);
  run.time=31;update(run);assert.notDeepEqual(shadows.instanceMatrix.array,matrices);
  run.time=47;update(run);assert.ok(!shadows.visible);
});

test('bank geometry varies by outcrop and follows the curvature of forked wood',()=>{
  for(const light of [true,false]){
    const stone=rockShape(light,1),other=rockShape(light,2);
    assert.notDeepEqual(stone.attributes.position.array,other.attributes.position.array);
    const wood=woodBuilder(light);
    const curve=wood.limb(new Vector3(),new Vector3(0,0,2),.18,.06,new Vector3(0,.6,0));
    assert.ok(curve.getPointAt(.5).y>.25);
    for(const g of [stone,other,wood.geometry()]){
      for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    }
  }
});
