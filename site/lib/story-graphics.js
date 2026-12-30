import {finishBoxes,brick,shingles,stalks,leaves} from './street-detail.js';
import {cropMesh,cropSprite} from './crop-mesh.js';
import {campLight} from './camp-light.js';
import {campAnimals} from './camp-art.js';
import * as T from '../vendor/three.module.min.js';
import {storyScenes,storyDeer} from './story-scenes.js';
import {westonPavement} from './weston.js';
import {junctionPavement} from './junction-art.js';
import {petFur,petEar} from './annabelle-art.js';
import {shortFur} from './short-fur.js';
import {paintDisplay} from './store-windows.js';
import {paintMural} from './east-murals.js';

// Shared hand-painted sign layout. Business signs use a narrow gold rule,
// while encounter markers and traffic signs use the county yellow.
const boardSize=[768,264],markerSize=[128,152],bubbleSize=[384,224],muralSize=[768,358];
const signSize=style=>style==='marker'?markerSize:style==='hello'?bubbleSize:style==='mural'?muralSize:boardSize;
function paint(c,name,line,style){
  if(style==='mural')return paintMural(c,name);
  if(style==='hotel'){
    const bg=c.createLinearGradient(0,0,768,264);
    bg.addColorStop(0,'#370e20');bg.addColorStop(.53,'#9a233a');bg.addColorStop(1,'#451631');
    c.fillStyle=bg;c.fillRect(0,0,768,264);
    c.lineWidth=5;c.strokeStyle='#f0b458';c.strokeRect(7,7,754,250);
    c.fillStyle='#fff1c9';c.font='bold 84px Georgia, serif';
    c.textBaseline='middle';c.textAlign='center';c.fillText(name,384,102,720);
    c.fillStyle='#ffd283';c.font='bold 45px sans-serif';c.fillText(line,384,194,670);
    return;
  }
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
export function sceneModels(parent,textures,light){
  const lighting=campLight(parent,textures);
  const material=new T.MeshStandardMaterial({roughness:.91});
  const boxes=new T.InstancedMesh(new T.BoxGeometry(),material,3072);
  const finish=new T.InstancedBufferAttribute(new Float32Array(boxes.count),1);
  boxes.geometry.setAttribute('finish',finish);
  finishBoxes(material,light);
  const rounds=new T.InstancedMesh(new T.SphereGeometry(.5,10,8),new T.MeshStandardMaterial({roughness:.91}),256);
  const pets=new T.InstancedMesh(new T.SphereGeometry(.5,20,14),shortFur(),96);
  const ears=new T.InstancedMesh(new T.ConeGeometry(.5,1,16),pets.material,4);
  const bulbs=new T.InstancedMesh(rounds.geometry,new T.MeshBasicMaterial(),320);
  const glass=new T.MeshBasicMaterial();
  // Give broad lit panes a sill, dark edges and partly lowered blinds.
  // Small bulbs and the moving story markers keep their original paint.
  glass.onBeforeCompile=shader=>{
    const varying='varying vec4 pane;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pane=vec4(position.xy,length(instanceMatrix[1].xyz),instanceMatrix[3].x);`)
      .replace('#include <fog_vertex>',`
        #include <fog_vertex>
        #ifdef USE_FOG
          // The hotel uses backlit glazing visible from the highway.
          if(pane.w>2866.&&pane.w<3000.&&abs(instanceMatrix[3].z-1150.)<55.)vFogDepth*=.42;
        #endif`);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(pane.z>.51&&diffuseColor.r>.91&&diffuseColor.b<.46){
        vec2 st=pane.xy+.5;
        float shade=.54+.17*sin(2.7*pane.w);
        float blinds=smoothstep(shade,shade+.021,st.y);
        vec2 edge=smoothstep(vec2(0.),vec2(.13),.5-abs(pane.xy));
        outgoingLight*=.31+.63*edge.x*edge.y+.21*st.y;
        outgoingLight*=1.-blinds*(.4+.16*sin(138.*st.y));
      }
      #include <opaque_fragment>`);
  };
  const windows=new T.InstancedMesh(boxes.geometry,glass,512);
  const potatoes=cropMesh(false),corn=cropMesh(true);
  const batches=[boxes,rounds,bulbs,windows,pets,ears,potatoes,corn];
  const pose=new T.Object3D(),color=new T.Color();
  const labels=new Map(),plane=new T.PlaneGeometry(1,1);
  for(const mesh of batches){mesh.frustumCulled=false;parent.add(mesh);}
  function part(x,y,z,w,h,d,paint,round,yaw=0,roll=0,pitch=0,lit=false,surface=0){
    const mesh=surface===petEar?ears:surface===petFur?pets:
      surface===stalks?corn:surface===leaves?potatoes:lit?(round?bulbs:windows):round?rounds:boxes;
    if(mesh.count>=mesh.instanceMatrix.count)return;
    if(mesh===boxes)finish.setX(mesh.count,surface);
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
      const face=new T.MeshBasicMaterial({map,alphaTest:.4,fog:style!=='hotel'});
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
    finish.needsUpdate=true;
    for(const mesh of batches){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
    for(const group of labels.values())if(group.visible&&group.scale.x<1)
      group.rotation.y=Math.atan2(s.x-group.position.x,s.z-group.position.z);
  };
}

export function scenePads(s,t,person,pads,photo){
  const part=(x,y,z,width,h,d,col,round,yaw=0,roll=0,pitch=0,lit,surface,facadeX,display)=>{
    if(surface===stalks||surface===leaves)facadeX=undefined;
    pads.push({piece:true,x,y,z,width,h,d,col,round,yaw,roll,pitch,lit,surface,facadeX,display,power:display&&!s.junction.outage});
  };
  const sign=(x,y,z,width,h,name,line,style)=>pads.push({piece:true,x,y,z,width,h,style,name,line});
  // Flat panels that can cross the camera plane are clipped in the same
  // depth strips as the road. Never paint a whole carpet over a character.
  part.surface=(x,z,w,d,col,yaw=0,lift=0)=>(pads.surfaces??=[]).push({x,z,w,d,col,yaw,lift});
  storyScenes(s,t,person,part,sign,photo);
  const deer=storyDeer(s,t);
  if(deer)pads.push(deer);
  pads.push(...campAnimals(s,t));
}
// Project the actual corners so the trim and raised door panels line up
// with the front wall even when the camera looks down on a house.
const faces=[[4,5,7,6],[1,0,2,3],[6,7,3,2],[0,1,5,4],[5,1,3,7],[0,4,6,2]];
export function drawBuilding(ctx,o,point,day){
  const c=Math.cos(o.roll),s=Math.sin(o.roll),corners=[];
  for(let i=0;i<8;i++){
    const x=i&1?o.width/2:-o.width/2,y=i&2?o.h/2:-o.h/2;
    corners.push(point(o.x+c*x-s*y,o.y+s*x+c*y,o.z+(i&4?o.d/2:-o.d/2)));
  }
  for(const [i,face] of faces.entries()){
    const [a,b,d,e]=face.map(k=>corners[k]);
    if((b[0]-a[0])*(e[1]-a[1])>=(b[1]-a[1])*(e[0]-a[0]))continue;
    const light=(.51+.49*day)*[.91,.91,1,.5,.74,.74][i];
    const scale=o.lit?1:light;
    ctx.fillStyle='rgb('+((o.col>>16)*scale)+' '+(((o.col>>8)&255)*scale)+' '+((o.col&255)*scale)+')';
    if(o.lit&&o.h>.51&&i<2){
      const glass=ctx.createLinearGradient(0,e[1],0,a[1]);
      glass.addColorStop(0,'#b07949');glass.addColorStop(.42,ctx.fillStyle);glass.addColorStop(1,'#be7341');
      ctx.fillStyle=glass;
    }
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...d);ctx.lineTo(...e);ctx.closePath();ctx.fill();
    if(o.display&&i===0&&b[0]-a[0]>9){
      ctx.save();ctx.clip();
      ctx.transform(d[0]-e[0],d[1]-e[1],a[0]-e[0],a[1]-e[1],e[0],e[1]);
      paintDisplay(ctx,o.display,0,0,1,1,o.power);ctx.restore();
    }
    if(!o.surface||i===3||(i===2)!==(o.surface===shingles))continue;
    const rows=Math.ceil(i===2?o.d*4:o.h*(o.surface===brick?6:5));
    if(Math.hypot(e[1]-a[1],e[0]-a[0])<2*rows)continue;
    ctx.beginPath();
    for(let j=1;j<rows;j++){
      const v=j/rows;
      ctx.moveTo(a[0]+(e[0]-a[0])*v,a[1]+(e[1]-a[1])*v);
      ctx.lineTo(b[0]+(d[0]-b[0])*v,b[1]+(d[1]-b[1])*v);
    }
    ctx.save();ctx.lineWidth=.85;ctx.strokeStyle=o.surface===brick?'#eed6ae45':'#081b3161';ctx.stroke();ctx.restore();
  }
}
export function drawPiece(ctx,o,point,yaw){
  const {x,y,z,width,h,d,style}=o;
  const [u,v]=point(x,y,z),size=point(x,y-h/2,z)[1]-point(x,y+h/2,z)[1];
  if(size<.35)return;
  if(o.surface===leaves||o.surface===stalks){
    const image=cropSprite(o.surface===stalks,o.col,Math.abs(Math.round(7*x+z)%3));
    const span=size*width/h*1.26;
    ctx.drawImage(image,u-span*.5,v-size*.63,span,size*1.13);
    return;
  }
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
      if(!o.lit){
        ctx.fillStyle='#09203932';ctx.fillRect(u-span/2,v+size*.18,span,size*.32);
      }
    }
  }
  ctx.restore();
}
