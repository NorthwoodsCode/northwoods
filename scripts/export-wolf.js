// Combine Blender's evaluated subdivision surfaces with the moving machinery.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createWolf} from '../site/lib/wolf.js';
import {openingLength,ease} from '../site/lib/motion.js';

const web=process.argv.includes('--web'),lite=process.argv.includes('--lite');
const sculpt=JSON.parse(gunzipSync(readFileSync('art/sculpt.json.gz')));
const rig=createWolf(true,lite,null,sculpt);
const gltf={
  asset:{version:'2.0',generator:'Northwoods / Timber'},
  scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],animations:[],
  accessors:[],buffers:[],bufferViews:[],
  materials:[
    {name:'Brushed graphite and copper',pbrMetallicRoughness:{metallicFactor:.62,roughnessFactor:.36}},
    {name:'Amber cells',pbrMetallicRoughness:{metallicFactor:.12,roughnessFactor:.34},emissiveFactor:[1,.29,.025]}
  ]
};
const chunks=[];
let size=0;
function accessor(data,type,bounds=false,target=0){
  const dims={SCALAR:1,VEC3:3,VEC4:4}[type],count=data.length/dims;
  const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
  const view={buffer:0,byteOffset:size,byteLength:bytes.length};
  if(target)view.target=target;
  const acc={bufferView:gltf.bufferViews.push(view)-1,count,type,
    componentType:data instanceof Uint16Array?5123:data instanceof Uint8Array?5121:5126};
  if(data instanceof Uint8Array)acc.normalized=true;
  if(bounds){
    acc.min=Array(dims).fill(Infinity);acc.max=Array(dims).fill(-Infinity);
    data.forEach((n,i)=>{
      const k=i%dims;acc.min[k]=Math.min(acc.min[k],n);acc.max[k]=Math.max(acc.max[k],n);
    });
  }
  const pad=(4-bytes.length%4)%4;
  chunks.push(bytes,Buffer.alloc(pad));size+=bytes.length+pad;
  return gltf.accessors.push(acc)-1;
}
function mesh(node){
  const {attributes:a,index}=node.geometry;
  if(a.position.count>=65535)throw Error('Split large joint before export');
  const colors=new Uint8Array(a.position.count*4);
  // The custom finish shader takes sRGB input. glTF vertex colors are linear.
  for(let i=0;i<a.position.count;i++){
    for(let k=0;k<3;k++){
      const c=a.alloy.array[3*i+k];
      colors[i*4+k]=Math.round(255*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4));
    }
    colors[i*4+3]=255;
  }
  const attributes={
    POSITION:accessor(a.position.array,'VEC3',true,34962),
    NORMAL:accessor(a.normal.array,'VEC3',false,34962),
    COLOR_0:accessor(colors,'VEC4',false,34962)
  };
  if(web)attributes._POWER=accessor(a.lamp.array,'SCALAR',false,34962);
  const faces=[[],[]];
  for(let i=0;i<index.count;i+=3){
    const material=Number(a.lamp.getX(index.array[i])>0);
    faces[material].push(index.array[i],index.array[i+1],index.array[i+2]);
  }
  const primitives=[];
  faces.forEach((list,material)=>{
    if(list.length)primitives.push({attributes,indices:accessor(new Uint16Array(list),'SCALAR',false,34963),material});
  });
  return gltf.meshes.push({name:node.name,primitives})-1;
}
const joints=[];
function visit(obj){
  const record={name:obj.name,translation:obj.position.toArray(),rotation:obj.quaternion.toArray(),scale:obj.scale.toArray()};
  const node=gltf.nodes.push(record)-1;
  if(obj.isMesh)record.mesh=mesh(obj);
  else joints.push({obj,node});
  if(obj.children.length)record.children=obj.children.map(visit);
  return node;
}
visit(rig.root);
function clip(name,length,pose){
  const frames=Math.ceil(length*30);
  const times=Float32Array.from({length:frames+1},(_,i)=>length*i/frames);
  const input=accessor(times,'SCALAR',true);
  const tracks=joints.map(({obj,node})=>({obj,node,rotation:[],translation:[],scale:[]}));
  for(const t of times){
    pose(t);
    for(const track of tracks){
      track.rotation.push(...track.obj.quaternion.toArray());
      track.translation.push(...track.obj.position.toArray());
      track.scale.push(...track.obj.scale.toArray());
    }
  }
  const samplers=[],channels=[];
  for(const track of tracks){
    for(const path of ['rotation','translation','scale']){
      const values=track[path],dim=path==='rotation'?4:3;
      if(values.every((n,i)=>Math.abs(n-gltf.nodes[track.node][path][i%dim])<1e-6))continue;
      const output=accessor(new Float32Array(values),dim===4?'VEC4':'VEC3');
      const sampler=samplers.push({input,output,interpolation:'LINEAR'})-1;
      channels.push({sampler,target:{node:track.node,path}});
    }
  }
  gltf.animations.push({name,channels,samplers});
}
if(!web){
clip('Awakening',openingLength,t=>rig.pose(t,0,0,0,t));
clip('Gallop',Math.PI/5,t=>rig.pose(t>=Math.PI/5-1e-6?0:t,1));
clip('Under the armor',2.4,t=>rig.pose(0,0,.68*ease(0,1,t)*(1-ease(1.4,2.4,t))));

clip('Flight',2,t=>rig.pose(0,0,.78*ease(.48,1.8,t),ease(0,.48,t)));
}else delete gltf.animations;
gltf.buffers.push({byteLength:size});
const json=Buffer.from(JSON.stringify(gltf));
const header=Buffer.alloc(20),bin=Buffer.alloc(8),pad=Buffer.alloc((4-json.length%4)%4,32);
header.write('glTF');header.writeUInt32LE(2,4);
header.writeUInt32LE(28+json.length+pad.length+size,8);
header.writeUInt32LE(json.length+pad.length,12);header.write('JSON',16);
bin.writeUInt32LE(size);bin.write('BIN\0',4);
const file=Buffer.concat([header,json,pad,bin,...chunks]);
const path=web?'site/assets/timber'+(lite?'-lite':'')+'.glb.gz':'art/timber.glb';
const output=web?gzipSync(file,{level:9}):file;
writeFileSync(path,output);
console.log(path,output.length,'bytes,',gltf.meshes.length,'moving parts');
