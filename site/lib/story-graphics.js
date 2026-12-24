import {campLight} from './camp-light.js';
import {campAnimals} from './camp-art.js';
import * as T from '../vendor/three.module.min.js';
import {storyScenes,storyDeer} from './story-scenes.js';
import {westonPavement} from './weston.js';
import {junctionPavement} from './junction-art.js';

// Shared hand-painted sign layout. Business signs use a narrow gold rule,
// while encounter markers and traffic signs use the county yellow.
const boardSize=[768,264],markerSize=[128,152],bubbleSize=[384,224];
const signSize=style=>style==='marker'?markerSize:style==='hello'?bubbleSize:boardSize;
function paint(c,name,line,style){
  if(style==='hello'){
    c.fillStyle='#fff5dc';c.strokeStyle='#163746';c.lineWidth=9;
    c.beginPath();c.roundRect(6,6,372,177,61);c.fill();c.stroke();
    c.beginPath();c.moveTo(163,175);c.lineTo(192,216);c.lineTo(221,175);c.fill();c.stroke();
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#163746';c.font='bold 62px sans-serif';c.fillText(name,192,55,321);
    c.fillStyle='#a53120';c.font='bold 88px sans-serif';c.fillText(line,192,134);
    return;
  }
  const marker=style==='marker',shop=style==='board',casino=style==='casino';
  const [w,h]=signSize(style);
  c.fillStyle=casino?'#48132b':shop?'#103e37':'#ffbd44';
  c.strokeStyle=shop||casino?'#eac88d':'#31251a';
  c.lineWidth=7;
  c.beginPath();c.roundRect(6,6,w-12,h-12,marker?46:15);c.fill();c.stroke();
  c.fillStyle=shop||casino?'#fff2d1':'#31251a';
  c.textAlign='center';c.textBaseline='middle';
  c.font=marker?'bold 107px sans-serif':'bold 84px sans-serif';
  c.fillText(name.toUpperCase(),w/2,line?82:h/2+4,w-42);
  if(!line)return;
  c.fillRect(42,133,w-84,4);
  c.font='bold 58px sans-serif';c.fillStyle=shop||casino?'#ffcf79':'#31251a';
  c.fillText(line,w/2,194,w-68);
}
export function sceneModels(parent,textures){
  const lighting=campLight(parent,textures);
  const material=new T.MeshStandardMaterial({roughness:.91});
  const boxes=new T.InstancedMesh(new T.BoxGeometry(),material,1024);
  const rounds=new T.InstancedMesh(new T.SphereGeometry(.5,10,8),material,256);
  const bulbs=new T.InstancedMesh(rounds.geometry,new T.MeshBasicMaterial(),192);
  const windows=new T.InstancedMesh(boxes.geometry,bulbs.material,160);
  const batches=[boxes,rounds,bulbs,windows];
  const pose=new T.Object3D(),color=new T.Color();
  const labels=new Map(),plane=new T.PlaneGeometry(1,1);
  for(const mesh of batches){mesh.frustumCulled=false;parent.add(mesh);}
  function part(x,y,z,w,h,d,paint,round,yaw=0,roll=0,pitch=0,lit=false){
    const mesh=lit?(round?bulbs:windows):round?rounds:boxes;
    pose.rotation.set(pitch,yaw,roll,'YXZ');
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
    mesh.setMatrixAt(mesh.count,pose.matrix);mesh.setColorAt(mesh.count++,color.setHex(paint));
  }
  let motion=0;
  function sign(x,y,z,w,h,name,line,style,yaw=0){
    const moving=name==='!'||name==='HONK'||name==='REC'||name==='FIRE';
    const id=moving?name+'/'+motion++:name+'/'+x+'/'+z;
    let group=labels.get(id);
    if(!group){
      group=new T.Group();labels.set(id,group);parent.add(group);
      const canvas=document.createElement('canvas');
      [canvas.width,canvas.height]=signSize(style);
      paint(canvas.getContext('2d'),name,line,style);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      textures.push(map);
      const face=new T.MeshBasicMaterial({map,alphaTest:.4});
      for(const k of [-1,1]){
        const panel=new T.Mesh(plane,face);
        panel.rotation.y=k<0?Math.PI:0;panel.position.z=k*(style==='board'?.056:.016);group.add(panel);
      }
      group.scale.set(w,h,1);
    }
    group.rotation.y=yaw;
    group.position.set(x,y,z);group.visible=true;
  }
  return (s,t,person,photo)=>{
    motion=0;lighting(s,t);
    for(const mesh of batches)mesh.count=0;
    for(const label of labels.values())label.visible=false;
    storyScenes(s,t,person,part,sign,photo);
    junctionPavement(s,part);
    westonPavement(s,part);
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
    for(const group of labels.values())if(group.visible&&group.scale.x<1)
      group.rotation.y=Math.atan2(s.x-group.position.x,s.z-group.position.z);
  };
}

export function scenePads(s,t,person,pads,photo){
  const part=(x,y,z,width,h,d,col,round,yaw,roll,pitch)=>pads.push({piece:true,x,y,z,width,h,d,col,round,yaw,roll,pitch});
  const sign=(x,y,z,width,h,name,line,style)=>pads.push({piece:true,x,y,z,width,h,style,name,line});
  storyScenes(s,t,person,part,sign,photo);
  const deer=storyDeer(s,t);
  if(deer)pads.push(deer);
  pads.push(...campAnimals(s,t));
}
export function drawPiece(ctx,o,point,yaw){
  const {x,y,z,width,h,d,style}=o;
  const [u,v]=point(x,y,z),size=point(x,y-h/2,z)[1]-point(x,y+h/2,z)[1];
  if(size<.35)return;
  ctx.save();
  if(style){
    const [sw,sh]=signSize(style);
    ctx.translate(u,v);ctx.scale(size*width/h/sw,size/sh);
    ctx.translate(-sw/2,-sh/2);paint(ctx,o.name,o.line,style);
  }else{
    const angle=yaw+(o.yaw||0);
    const span=size*(width*Math.abs(Math.cos(angle))+d*Math.abs(Math.sin(angle)))/h;
    // Orient beams, cabin roof, slung gear and articulated limbs in screen space.
    if(o.roll||o.pitch){
      ctx.translate(u,v);ctx.rotate(-o.roll*Math.cos(angle)-o.pitch*Math.sin(angle));ctx.translate(-u,-v);
    }
    ctx.fillStyle='#'+o.col.toString(16).padStart(6,'0');
    if(o.round){
      ctx.beginPath();ctx.ellipse(u,v,span/2,size/2,0,0,Math.PI*2);ctx.fill();
    }else{
      ctx.fillRect(u-span/2,v-size/2,span,size);
      ctx.fillStyle='#09203940';ctx.fillRect(u-span/2,v+size*.18,span,size*.32);
    }
  }
  ctx.restore();
}
