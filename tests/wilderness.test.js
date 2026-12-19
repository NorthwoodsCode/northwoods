import assert from 'node:assert/strict';
import test from 'node:test';
import {Group} from '../site/vendor/three.module.min.js';
import {shore,shoreline,elevation} from '../site/lib/banks.js';
import {woodsLight} from '../site/lib/moonlight.js';
import {forestLife} from '../site/lib/wildlife.js';

test('the banks clear every gate and open onto the lake',()=>{
  for(const side of [-1,1]){
    for(let i=0;i<=4800;i++){
      const z=-i/10,x=4.65*side;
      assert.ok(elevation(x,z)<0);
      assert.ok(shoreline(side,z)>4.65);
      if(z<-287)assert.ok(shoreline(side,z)>15);
    }
    assert.ok(elevation(16*side,-160)>3);
  }
});

test('adjacent land meshes share their edge and both quality levels use the same canopy',()=>{
  let reference;
  for(const low of [true,false]){
    const light=woodsLight(),chunks=shore(new Group(),{},low,light);
    for(const side of [0,1]){
      let seam;
      for(const {group} of chunks){
        const geometry=group.children[side].geometry;
        const {array}=geometry.attributes.position;
        const width=(geometry.parameters.widthSegments+1)*3;
        if(seam)assert.deepEqual(array.slice(-width),seam);
        seam=array.slice(0,width);
      }
    }
    const {data,width}=light.uniforms.canopy.value.image;
    const path=Array.from({length:220},(_,i)=>data[width*(576-i)*3+width/2]);
    assert.ok(Math.min(...path)<100&&Math.max(...path)>195);
    if(reference)assert.deepEqual(data,reference);
    reference=data;
    const track=new Group(),update=forestLife(track,chunks,light.uniforms,low);
    const birds=track.children.find(child=>child.isInstancedMesh);
    update(10,720,false);
    assert.ok(birds.visible);
    const pose=birds.instanceMatrix.array.slice();
    update(10.12,720,false);
    assert.notDeepEqual(birds.instanceMatrix.array,pose);
    update(10,720,false);
    assert.deepEqual(birds.instanceMatrix.array,pose);
    update(10,720,true);
    assert.ok(track.children.every(c=>!c.visible));
    light.dispose();
  }
});
