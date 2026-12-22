import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceRun,runSpeed,runSeconds,gateAt,lanes,startRun,duration,validCall,addNote,payloadInfo,timeline,howlFragment,readHowl} from '../site/lib/mechanics.js';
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
    assert.equal(run.score,lanes.length);assert.equal(run.discovery,true);
  }
});

test('the course clock preserves foreground frames and caps long interruptions',()=>{
  assert.equal(runSpeed(null),1.5);
  assert.equal(runSpeed('Infinity'),1.5);
  assert.equal(runSpeed('0'),1.5);
  assert.equal(runSeconds(-2,1.5),0);
  assert.equal(runSeconds(320,1.5),.48);
  assert.equal(runSeconds(5000,2),1.2);
  for(const [setting,seconds] of [['1',48],['1.5',32],['2',24]]){
    const speed=runSpeed(setting),run=startRun();
    for(let i=0;i<seconds*4;i++)advanceRun(run,runSeconds(250,speed));
    assert.equal(run.time,duration);
    assert.equal(run.visited,16);
    assert.equal(run.damage,4);
  }
});

test('a single lane change clears the gate threshold in 200 ms at chase speed',()=>{
  const run=startRun();run.lane=1;
  advanceRun(run,runSeconds(200,runSpeed()));
  assert.ok(run.position>.47&&run.position<1);
  run.lane=-1;
  advanceRun(run,runSeconds(350,runSpeed()));
  assert.ok(run.position<-.47&&run.position>-1);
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
test('the opening lifts the shoulders first, keeps paws planted and frames the near eye',async()=>{
  const {openingShot}=await import('../site/lib/cinema.js');
  const {openingLength}=await import('../site/lib/motion.js');
  const {PerspectiveCamera,Vector3}=await import('../site/vendor/three.module.min.js');
  for(const detail of [true,false]){
    const wolf=createWolf(detail),camera=new PerspectiveCamera(45,1,.023,150);
    wolf.root.rotation.y=Math.PI/2;wolf.root.scale.setScalar(.74);
    for(let i=0;i<=86;i++){
      const t=i*.1;
      wolf.pose(t,0,0,0,t);wolf.root.updateMatrixWorld();
      const height=joint=>joint.getWorldPosition(new Vector3()).y/.74;
      for(const {foot} of wolf.limbs){
        const h=height(foot);
        assert.ok(h>.109&&h<.20);
        if(t<2.4||t>4.8)assert.ok(Math.abs(h-.111)<1e-5);
      }
      if(!i)assert.ok(height(wolf.head)<.5);
      if(i===35)assert.ok(height(wolf.limbs[0].upper)>height(wolf.limbs[2].upper)+.26);
      for(const aspect of [.42,.462,.74,1,1.2,1.78]){
        camera.aspect=aspect;
        openingShot(wolf,camera,t);
        camera.updateProjectionMatrix();camera.updateMatrixWorld();
        const eye=wolf.eyes[0].optic.getWorldPosition(new Vector3()).project(camera);
        if(t<.55)assert.ok(Math.abs(eye.x)<.001&&Math.abs(eye.y)<.001);
        assert.ok(Number.isFinite(eye.z));
        // Tall screens used to pull the lens behind the bank and below
        // the ice during the howl, then frame a tree instead of the wolf.
        assert.ok(Math.abs(camera.position.x)<4.65&&camera.position.y>.14);
        if(t>=5.8&&aspect<=.74){
          const tip=wolf.tail.at(-1).getWorldPosition(new Vector3()).project(camera);
          assert.ok(Math.abs(eye.x)<.98&&Math.abs(tip.x)<.98);
        }
      }
    }
    assert.ok(wolf.power.value>=openingLength-.001);
    assert.ok(wolf.head.getWorldPosition(new Vector3()).y>1.35);
  }
});
test('the amber vents ignite in sync with eight lifting shields, then settle for the chase',async()=>{
  const {plateDelay}=await import('../site/lib/motion.js');
  const rig=createWolf(false,true);
  const vents=rig.lights.filter(light=>!light.side);
  assert.equal(vents.length,8);
  let previous=0;
  for(let i=7;i>=0;i--){
    const {plate,bow}=rig.plates[i];
    const delay=plateDelay(i),light=vents.find(o=>o.anchor.parent===plate);
    assert.ok(delay>previous);previous=delay;
    assert.equal(light.delay,delay);
    const t=delay+.18;
    rig.pose(t,0,0,0,t);
    assert.equal(rig.power.value,t);
    assert.ok(plate.position.y>bow+.18);
    rig.pose(0);
    assert.ok(Math.abs(plate.position.y-bow)<.02);
  }
  assert.ok(rig.power.value>previous);
});

test('refitting the armor keeps the mechanical shell on both sides of the inspection light',async()=>{
  const {scanPlane}=await import('../site/lib/motion.js');
  const wolf=createWolf(false,true);
  const shell=wolf.head.children.find(o=>o.isMesh);
  assert.equal(wolf.finish.clipScan.value,false);
  wolf.root.rotation.y=Math.PI/2;wolf.root.position.set(1,0,5);
  for(const spread of [0,.34,.68,0]){
    wolf.pose(0,0,spread);
    scanPlane(wolf,spread/.68);
    assert.ok(shell.visible);
    assert.equal(wolf.finish.clipScan.value,false);
    if(spread===.34)assert.ok(Math.abs(wolf.finish.scan.value.z+5)<1e-6);
  }
});

test('each paw bears weight without sliding during a straight gallop',async()=>{
  const {bodyScale,gallopRate}=await import('../site/lib/motion.js');
  const {Vector3}=await import('../site/vendor/three.module.min.js');
  const wolf=createWolf(),p=new Vector3();
  const previous=new Map(),counts=[0,0,0,0];
  for(let i=0;i<240;i++){
    const t=i*Math.PI/600;
    wolf.pose(t,1);wolf.root.updateMatrixWorld();
    wolf.limbs.forEach((leg,j)=>{
      leg.foot.getWorldPosition(p);
      assert.ok(p.y>=.111-1e-6);
      if(!leg.planted){previous.delete(leg);return;}
      counts[j]++;
      assert.ok(Math.abs(p.y-.111)<1e-6);
      const x=p.x*bodyScale+10*t/gallopRate;
      if(previous.has(leg))assert.ok(Math.abs(previous.get(leg)-x)<1e-6);
      previous.set(leg,x);
    });
  }
  for(const count of counts)assert.ok(count>=46&&count<=50);
});
test('camera parallax keeps left and right targets on the correct side of the runner',async()=>{
  const {chaseShot}=await import('../site/lib/cinema.js');
  const {PerspectiveCamera,Vector3}=await import('../site/vendor/three.module.min.js');
  for(const aspect of [.462,1,1.78]){
    const camera=new PerspectiveCamera(48,aspect,.023,150);
    for(const position of [-1,0,1])for(const [i,lane] of lanes.entries()){
      if(lane===position)continue;
      for(let distance=1;distance<=23.5;distance+=.5){
        const time=gateAt(i)-distance/10;
        chaseShot(camera,new Vector3(),{position,time},1,0,false);
        camera.updateProjectionMatrix();camera.updateMatrixWorld();
        const runner=new Vector3(position*3.1,1,0).project(camera);
        const beam=new Vector3(lane*3.1,1.49,-distance).project(camera);
        assert.equal(Math.sign(beam.x-runner.x),Math.sign(lane-position));
      }
    }
  }
});
test('jump and duck prompts reward timing and assist missed inputs',async()=>{
  const {crossings,maneuver,obstaclePose}=await import('../site/lib/mechanics.js');
  assert.equal(duration,48);
  for(const manual of [true,false]){
    const run=startRun();
    for(const c of crossings){
      if(c.action==='duck')assert.equal(maneuver(run,'duck'),false);
      advanceRun(run,c.time-run.time-.75);
      if(c.action==='jump')assert.equal(maneuver(run,'duck'),false);
      if(manual)assert.equal(maneuver(run,c.action),true);
      advanceRun(run,.75);
      assert.equal(obstaclePose(run)[c.action],1);
    }
    assert.equal(advanceRun(run,200),true);
    assert.equal(run.damage,manual?0:4);
    assert.equal(run.cleared,manual?4:0);
  }
});

test('planted pads stay on the same patch of ice during lane changes',async()=>{
  const {racePose}=await import('../site/lib/motion.js');
  const w=createWolf(false,true),run=startRun();
  let contacts=0;
  for(const lane of [1,0,-1,1]){
    advanceRun(run,.4);run.lane=lane;
    for(let j=0;j<240;j++){
      advanceRun(run,1/240);
      racePose(w,run);
      for(const leg of w.limbs)if(leg.lock){
        const {point,time}=leg.lock,p=leg.foot.getWorldPosition(w.root.position.clone());
        assert.ok(Math.abs(point.x-p.x)<.03);
        assert.ok(Math.abs(p.z-point.z-10*(run.time-time))<.03);
        assert.ok(Math.abs(point.y-p.y)<.04);
        contacts++;
      }
    }
  }
  assert.ok(contacts>500);
});

test('both compressed meshes match the rig and retain powered surfaces',async()=>{
  const {gunzipSync}=await import('node:zlib');
  const {readFileSync}=await import('node:fs');
  const {decodeModel}=await import('../site/lib/model.js');
  let count=Infinity;
  for(const lite of [false,true]){
    const bytes=gunzipSync(readFileSync('site/assets/timber'+(lite?'-lite':'')+'.glb.gz'));
    const model=decodeModel(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    const rig=createWolf(true,lite,model);
    assert.equal(model.size,41);assert.equal(rig.pins.length,7);
    const width=name=>{
      const part=model.get(name);
      part.computeBoundingBox();
      return part.boundingBox.max.z-part.boundingBox.min.z;
    };
    // Rear-facing pairs must be present in both the desktop and phone GLBs.
    for(const i of [0,2,4,6]){
      const {lamp,position}=model.get('Vertebra '+i).attributes;
      for(const side of [-1,1]){
        assert.ok(lamp.array.some((delay,j)=>delay>0&&side*position.getZ(j)>.08&&position.getX(j)<-.34));
      }
    }
    const waist=width('Vertebra 3');
    assert.ok(waist<width('Vertebra 7')*.79&&waist<width('Vertebra 1')*.88);
    const brush=[3,4,5,6].map(i=>width('Tail '+i));
    assert.ok(brush.slice(1).every((w,i)=>w<brush[i]));
    assert.ok(brush.at(-1)<brush[0]*.35);
    let triangles=0,powered=0;
    for(const part of model.values()){
      triangles+=part.index.count/3;
      if(part.attributes.lamp.array.some(v=>v>0))powered++;
      assert.ok(part.index.array.every(i=>i<part.attributes.position.count));
    }
    assert.ok(triangles>30000&&triangles<count);
    assert.ok(powered>6);
    count=triangles;
  }
});

test('only adaptive quality changes during a slow frame sequence',async()=>{
  const {graphics}=await import('../site/lib/quality.js');
  const auto=graphics('Auto',true),fixed=graphics('Ultra',true);
  for(let t=50;t<=2150;t+=80){
    auto.sample(t,true);fixed.sample(t,true);
  }
  assert.equal(auto.label,'Potato');assert.equal(fixed.label,'Ultra');
  assert.ok(auto.fps>10&&auto.fps<15);
})
test('the under-ice camera keeps the running wolf in view',async()=>{
  const {submergedShot}=await import('../site/lib/cinema.js');
  const {PerspectiveCamera,Vector3}=await import('../site/vendor/three.module.min.js');
  for(const aspect of [.462,1,1.78]){
    const camera=new PerspectiveCamera(48,aspect,.023,150);
    for(const position of [-1,0,1])for(const u of [0,.25,.5,.75,1]){
      submergedShot(camera,{position},u);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      assert.ok(camera.position.y<-.61);
      for(const z of [-1.5,0,1.27]){
        const p=new Vector3(position*3.1,.8,z).project(camera);
        assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1);
      }
    }
  }
});

test('runtime snow and fibers attach to the rig with bounded detail',async()=>{
  const {gunzipSync}=await import('node:zlib');
  const {readFileSync}=await import('node:fs');
  const {decodeModel}=await import('../site/lib/model.js');
  const {winterCoat}=await import('../site/lib/coat.js');
  for(const lite of [false,true]){
    const bytes=gunzipSync(readFileSync('site/assets/timber'+(lite?'-lite':'')+'.glb.gz'));
    const model=decodeModel(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    const wolf=createWolf(true,lite,model);
    const {flakes,fibers,update}=winterCoat(wolf,{},lite);
    assert.ok(flakes>500&&fibers>800);
    assert.ok(flakes*4+fibers*3<(lite?13000:95000));
    update(1.5,.3);
    let count=0;
    wolf.root.traverse(m=>{
      if(m.name!=='Surface detail')return;
      count+=m.geometry.attributes.position.count;
      assert.equal(m.material.uniforms.snow,wolf.finish.snow);
      assert.ok(m.geometry.attributes.offset.array.every(Number.isFinite));
    });
    assert.equal(count,(flakes*4+fibers*3)*3);
  }
});

test('pressure marks freeze with the run and clear on restart',async()=>{
  const {pressureMarks}=await import('../site/lib/ice.js');
  const {Group}=await import('../site/vendor/three.module.min.js');
  const {racePose}=await import('../site/lib/motion.js');
  const wolf=createWolf(false,true),route=new Group(),run=startRun();
  const update=pressureMarks(route,wolf,true);
  for(let frame=0;frame<66;frame++){
    advanceRun(run,1/60);racePose(wolf,run);update(run);
  }
  const marks=route.children[0];
  assert.ok(marks.count>1&&marks.count<=10);
  const saved=marks.instanceMatrix.array.slice();
  update(run);assert.deepEqual(marks.instanceMatrix.array,saved);
  const fresh=startRun();racePose(wolf,fresh);update(fresh);
  assert.equal(marks.count,0);
});
test('the spine flexes between the shoulders and pelvis during each stride',()=>{
  const w=createWolf(false,true);
  const fore=w.limbs.find(l=>l.front&&l.s===1).upper;
  const rear=w.limbs.find(l=>!l.front&&l.s===1).upper;
  function pose(t){
    w.pose(t,1);
    return [fore.position.x,rear.position.x,w.plates[3].plate.position.y,w.tail[0].position.y];
  }
  const a=pose(Math.PI/20),b=pose(3*Math.PI/20);
  assert.ok(a[0]-b[0]>.06&&b[1]-a[1]>.04);
  assert.ok(a[2]-b[2]>.08&&b[3]-a[3]>.02);
  assert.deepEqual(pose(Math.PI/20),a);
});
test('jump takes off anywhere on the ground, stays frozen on pause and cannot stack',async()=>{
  const {maneuver,obstaclePose,inFlight}=await import('../site/lib/mechanics.js');
  const {racePose}=await import('../site/lib/motion.js');
  const w=createWolf(false,true),r=startRun();
  for(const t of [0,1,2.65,6.7,15,27.2,39,45.6]){
    advanceRun(r,t-r.time);
    assert.equal(maneuver(r,'jump'),true);
    advanceRun(r,.13);
    const {jump}=obstaclePose(r);
    assert.ok(jump>0);
    assert.equal(maneuver(r,'jump'),false);
    assert.equal(obstaclePose(r).jump,jump);
    racePose(w,r);
    assert.ok(w.root.position.y>0&&w.limbs.every(l=>!l.planted));
    advanceRun(r,1);
    assert.ok(!inFlight(r));
    assert.equal(obstaclePose(r).jump,0);
  }
  assert.equal(r.airGate,3);
  advanceRun(r,20);
  assert.equal(maneuver(r,'jump'),false);
  assert.equal(r.cleared,1);
  assert.equal(r.damage,3);
});
