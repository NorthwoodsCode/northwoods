import {Matrix4,Vector3,Color} from '../vendor/three.module.min.js';
import {duration,gateAt,lanes} from './mechanics.js';

// Canvas fallback still projects the articulated rig in 3D. Backface culling,
// quantized flat shading and a painter's sort keep the path independent of WebGL.
export function createSoftwareView(canvas,root) {
  const ctx=canvas.getContext('2d'),vp=new Matrix4(),mat=new Matrix4();
  const v=new Vector3(), meshes=[];
  let w,h;
  root.traverse(m=>{
    if(!m.isMesh)return;
    const paint=m.geometry.attributes.alloy,cache=new Map(),colors=[];
    for(let j=0;j<paint.count;j++){
      const color=new Color().fromBufferAttribute(paint,j).convertSRGBToLinear();
      const hex=color.getHex(),lamp=m.geometry.attributes.lamp.getX(j);
      if(!cache.has(hex))cache.set(hex,Array.from({length:12},(_,i)=>
        '#'+color.clone().multiplyScalar(lamp?1:.47+i*.21).getHexString()));
      colors.push(cache.get(hex));
    }
    meshes.push({m,colors,vertices:new Float32Array(paint.count*3)});
  });
  function point(x,y,z) {
    v.set(x,y,z).applyMatrix4(vp);
    return [(v.x+1)*w/2,(1-v.y)*h/2];
  }
  function ground(run) {
    const horizon=h*.41;
    const grad=ctx.createLinearGradient(0,horizon,0,h);
    grad.addColorStop(0,'#69889e');grad.addColorStop(1,'#081420');
    ctx.fillStyle=grad;ctx.fillRect(0,horizon,w,h);
    if(!run.time)return;
    ctx.strokeStyle='#baf2ff66';ctx.lineWidth=1;
    for(const x of [-4.65,-1.55,1.55,4.65]){
      ctx.beginPath();ctx.moveTo(...point(x,0,-70));ctx.lineTo(...point(x,0,3));ctx.stroke();
    }
    const t=run.time-duration+1.45;
    if(t>0){
      const z=(t-1)*10;
      ctx.beginPath();
      for(let i=-22;i<=22;i++)ctx.lineTo(...point(i*.35,0,z+.18*Math.sin(i*4)));
      for(let i=22;i>=-22;i--)ctx.lineTo(...point(i*.35,0,z-4.5*t+.18*Math.sin(i*4)));
      ctx.closePath();ctx.fillStyle='#041828';ctx.fill();ctx.stroke();
    }
    for(let i=50;i>=0;i--)for(const side of [-1,1]) {
      const z=-1.4*i+(run.time*10%1.4);
      const [x,y]=point(side*6.5,0,z);
      const length=y-point(side*6.5,4+Math.sin(i+Math.floor(run.time*10/1.4)),z)[1];
      ctx.fillStyle='#142f42';
      ctx.beginPath();ctx.moveTo(x-length*.22,y);ctx.lineTo(x,y-length);ctx.lineTo(x+length*.22,y);ctx.fill();
    }
    for(let i=lanes.length-1;i>=run.visited;i--){
      const z=(run.time-gateAt(i))*10;
      if(z < -70)continue;
      const [x,y]=point(lanes[i]*3.1,1.22,z);
      const r=Math.abs(point(lanes[i]*3.1+1.38,1.22,z)[0]-x);
      ctx.strokeStyle='#ffc175';ctx.lineWidth=Math.max(1,r*.07);
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
    }
  }
  return {
    resize(width,height){
      const factor=Math.min(1,1100/width);
      canvas.width=w=Math.round(width*factor);canvas.height=h=Math.round(height*factor);
    },
    draw(camera,run,inspection) {
      ctx.clearRect(0,0,w,h);vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!inspection)ground(run);
      const faces=[];
      for(const {m,colors,vertices:p} of meshes){
        mat.multiplyMatrices(vp,m.matrixWorld);
        const positions=m.geometry.attributes.position,idx=m.geometry.index.array;
        for(let i=0;i<positions.count;i++){
          v.fromBufferAttribute(positions,i).applyMatrix4(mat);
          p[i*3]=(1+v.x)*w*.5;p[i*3+1]=(1-v.y)*h*.5;p[i*3+2]=v.z;
        }
        for(let i=0;i<idx.length;i+=3){
          const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
          if(p[a+2]>1||p[b+2]>1||p[c+2]>1||p[a+2]<-1||p[b+2]<-1||p[c+2]<-1)continue;
          const cross=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]);
          if(cross>-.08)continue;
          const tint=Math.floor((p[b+1]-p[a+1])/Math.max(1,Math.hypot(p[b]-p[a],p[b+1]-p[a+1]))*4+6);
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
