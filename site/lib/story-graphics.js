import {campLight} from './camp-light.js';
import {campAnimals} from './camp-art.js';
import * as T from '../vendor/three.module.min.js';
import {storyScenes,storyDeer} from './story-scenes.js';

// Shared hand-painted sign layout. Business signs use a narrow gold rule,
// while encounter markers and traffic signs use the county yellow.
function paint(c,name,line,style){
  const marker=style==='marker',shop=style==='board',casino=style==='casino';
  const w=marker?128:768,h=marker?152:264;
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
  const windows=new T.InstancedMesh(boxes.geometry,bulbs.material,80);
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
  function sign(x,y,z,w,h,name,line,style){
    const moving=name==='HONK'||name==='REC'||name==='FIRE';
    const id=moving?name+'/'+motion++:name+'/'+x+'/'+z;
    let group=labels.get(id);
    if(!group){
      group=new T.Group();labels.set(id,group);parent.add(group);
      const canvas=document.createElement('canvas');
      canvas.width=style==='marker'?128:768;canvas.height=style==='marker'?152:264;
      paint(canvas.getContext('2d'),name,line,style);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
      textures.push(map);
      const face=new T.MeshBasicMaterial({map,alphaTest:.4});
      for(const k of [-1,1]){
        const panel=new T.Mesh(plane,face);
        panel.rotation.y=k<0?Math.PI:0;panel.position.z=k*(style==='board'?.056:.016);group.add(panel);
      }
      group.position.set(x,y,z);group.scale.set(w,h,1);
    }
    group.position.set(x,y,z);group.visible=true;
  }
  return (s,t,person,photo)=>{
    motion=0;lighting(s,t);
    for(const mesh of batches)mesh.count=0;
    for(const label of labels.values())label.visible=false;
    storyScenes(s,t,person,part,sign,photo);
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
  if(z>=170&&x>=165&&h<.16&&d>1&&o.yaw==null&&!o.round){
    ctx.fillStyle='#'+o.col.toString(16).padStart(6,'0');
    ctx.beginPath();
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [sx,sy]=point(x+a*width/2,y+h/2,z+b*d/2);
      if(!Number.isFinite(sx)||!Number.isFinite(sy)||Math.abs(sx)>ctx.canvas.width*5)return;
      ctx.lineTo(sx,sy);
    }
    ctx.closePath();ctx.fill();return;
  }
  if(size<.35)return;
  ctx.save();
  if(style){
    const marker=style==='marker';
    ctx.translate(u,v);ctx.scale(size*width/h/(marker?128:768),size/(marker?152:264));
    ctx.translate(marker?-64:-384,marker?-76:-132);paint(ctx,o.name,o.line,style);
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
