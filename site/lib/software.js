import {Matrix4,Vector3,Color} from '../vendor/three.module.min.js';
import {duration,gateAt,lanes,crossings} from './mechanics.js';
import {orbit} from './head.js';
import {drawFire} from './weapons.js';

// Canvas fallback still projects the articulated rig in 3D. Backface culling,
// quantized flat shading and a painter's sort keep the path independent of WebGL.
export function createSoftwareView(canvas,root,maps,pelt) {
  const ctx=canvas.getContext('2d'),vp=new Matrix4(),mat=new Matrix4();
  const v=new Vector3(), meshes=[];
  const light=new Vector3(),moon=new Vector3(-.4,.83,-.32).normalize();
  let w,h;
  root.traverse(m=>{
    if(!m.isMesh)return;
    const {alloy,coat,position,lamp}=m.geometry.attributes;
    const paint=alloy??coat,cache=new Map(),colors=[];
    for(let j=0;j<paint.count;j++){
      const color=new Color();
      let lit;
      if(coat){
        const t=Math.round(coat.getX(j)*16)/16;
        const u=(position.getX(j)-orbit.x)/orbit.rx,v=(position.getY(j)-orbit.y)/orbit.ry;
        const r=coat.getY(j)===3?Math.hypot(u,v+.46*u):Infinity;
        lit=r<.71;
        if(r<1.19)color.setHex(lit?0xffb045:0x131617);
        else color.setRGB(t*.87,t*.94,t).convertSRGBToLinear();
      }else{
        color.fromBufferAttribute(paint,j).convertSRGBToLinear();
        lit=lamp.getX(j);
      }
      const hex=color.getHex();
      if(!cache.has(hex))cache.set(hex,Array.from({length:12},(_,i)=>
        '#'+color.clone().multiplyScalar(lit?1:.47+i*.21).getHexString()));
      colors.push(cache.get(hex));
    }
    meshes.push({m,colors,vertices:new Float32Array(paint.count*3)});
  });
  function point(x,y,z) {
    v.set(x,y,z).applyMatrix4(vp);
    return [(v.x+1)*w/2,(1-v.y)*h/2];
  }
  function ground(run,camera) {
    const {horizon:sky,lake,fir}=maps;
    const horizon=Math.max(h*.14,Math.min(h*.75,h*(.5-camera.matrixWorld.elements[9]*.5/Math.tan(camera.fov*Math.PI/360))));
    const width=Math.max(w,horizon*3.1),height=width*sky.image.height/sky.image.width;
    ctx.drawImage(sky.image,(w-width)*.5,horizon-height*.83,width,height);
    ctx.save();ctx.translate(0,horizon);ctx.scale(1,-1);
    ctx.drawImage(sky.image,(w-width)*.5,-h*.88,width,h*1.05);
    ctx.restore();
    ctx.globalAlpha=.73;
    ctx.drawImage(lake.image,0,horizon,w,h-horizon);
    ctx.globalAlpha=1;
    for(let i=25;i>=0;i--)for(const side of [-1,1]) {
      const depth=1/(1.9+2.9*i-run.time*10%2.9+1.45);
      const x=w*.5+side*6*h*depth;
      const y=horizon+h*1.8*depth;
      const length=h*depth*(4+Math.sin(i+Math.floor(run.time*10/2.9)));
      ctx.drawImage(fir.image,x-length*.29,y-length,length*.58,length);
    }
    if(!run.time)return;
    ctx.strokeStyle='#82cde8';ctx.lineWidth=1;
    const t=run.time-duration+1.45;
    if(t>0){
      const z=(t-1)*10;
      ctx.beginPath();
      for(let i=-22;i<=22;i++)ctx.lineTo(...point(i*.35,0,z+.18*Math.sin(i*4)));
      for(let i=22;i>=-22;i--)ctx.lineTo(...point(i*.35,0,z-4.5*t+.18*Math.sin(i*4)));
      ctx.closePath();ctx.fillStyle='#041828';ctx.fill();ctx.stroke();
    }
    for(const c of crossings){
      const z=(run.time-c.time)*10;
      if(z < -40||z>.95)continue;
      const log=c.action==='duck';
      const y=log?1.65:.12;
      ctx.beginPath();ctx.moveTo(...point(-8,y,z));ctx.lineTo(...point(8,y,z));
      ctx.lineWidth=Math.max(2,Math.abs(point(0,y,z)[1]-point(0,y+.45,z)[1]));
      ctx.strokeStyle=log?'#625647':'#81aabc';ctx.stroke();
    }
    for(let i=lanes.length-1;i>=run.visited;i--){
      const z=(run.time-gateAt(i))*10;
      if(z < -50)continue;
      for(const side of [-1,1]){
        const x=lanes[i]*3.1+side*1.3;
        const base=point(x,0,z),tip=point(x,1.8,z);
        const radius=Math.max(2,Math.abs(tip[1]-base[1])*.088);
        ctx.strokeStyle='#324457';ctx.lineWidth=radius;
        ctx.beginPath();ctx.moveTo(...base);ctx.lineTo(...tip);ctx.stroke();
        ctx.strokeStyle='#ffdd99';ctx.shadowBlur=radius*3;ctx.shadowColor='#ff8025';
        ctx.beginPath();ctx.moveTo(...point(x,1.1,z));ctx.lineTo(...tip);ctx.stroke();
        ctx.shadowBlur=0;
      }
    }
  }
  return {
    resize(width,height){
      const factor=Math.min(1,1100/width);
      canvas.width=w=Math.round(width*factor);canvas.height=h=Math.round(height*factor);
    },
    draw(camera,run,inspection,_opening,_reduce,_vision,_photo,_landing,_time,exposed) {
      ctx.clearRect(0,0,w,h);vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!inspection||run.time>=duration)ground(run,camera);
      if(!inspection&&_opening===null&&run.time>0)drawFire(ctx,run,point,_reduce);
      pelt.show(_time,0,exposed);
      root.updateMatrixWorld();
      const faces=[];
      for(const {m,colors,vertices:p} of meshes){
        if(!!m.geometry.attributes.coat===(exposed>=.5))continue;
        const {position:positions,normal,coat}=m.geometry.attributes,idx=m.geometry.index.array;
        // Project the light into the joint frame. A smooth normal is much
        // steadier than screen-space triangle slopes on the fur and paws.
        if(coat)light.copy(moon).transformDirection(mat.copy(m.matrixWorld).invert());
        mat.multiplyMatrices(vp,m.matrixWorld);
        for(let i=0;i<positions.count;i++){
          v.fromBufferAttribute(positions,i);
          if(m.isSkinnedMesh)m.applyBoneTransform(i,v);
          v.applyMatrix4(mat);
          p[i*3]=(1+v.x)*w*.5;p[i*3+1]=(1-v.y)*h*.5;p[i*3+2]=v.z;
        }
        const {start,count}=m.geometry.drawRange;
        const end=Math.min(idx.length,start+count);
        for(let i=start;i<end;i+=3){
          const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
          if(p[a+2]>1||p[b+2]>1||p[c+2]>1||p[a+2]<-1||p[b+2]<-1||p[c+2]<-1)continue;
          const cross=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]);
          if(cross>-.08)continue;
          const tint=coat?Math.round(2+6*Math.max(0,light.x*normal.array[a]+light.y*normal.array[a+1]+light.z*normal.array[a+2])):
            Math.floor((p[b+1]-p[a+1])/Math.max(1,Math.hypot(p[b]-p[a],p[b+1]-p[a+1]))*4+6);
          faces.push({z:p[a+2]+p[b+2]+p[c+2],p,a,b,c,color:colors[a/3][tint]});
        }
      }
      faces.sort((a,b)=>b.z-a.z);
      ctx.lineWidth=.48;
      for(const {p,a,b,c,color} of faces){
        ctx.fillStyle=ctx.strokeStyle=color;
        ctx.beginPath();ctx.moveTo(p[a],p[a+1]);ctx.lineTo(p[b],p[b+1]);ctx.lineTo(p[c],p[c+1]);
        ctx.closePath();ctx.fill();ctx.stroke();
      }
    }
  };
}
