import * as T from '../vendor/three.module.min.js';

// One repeat of two staggered rows. The farm renderer varies the height,
// tint and direction of each repeat and draws all of a crop in one batch.
export function cropMesh(corn){
  const points=[],colors=[],shade=new T.Color();
  function triangle(a,b,c,value){
    for(const [x,h,z] of [a,b,c]){
      points.push(x/2,h-.5,z/8);
      shade.setRGB(value*(.64+.53*h),value*(.72+.35*h),value*(.48+.4*h));
      colors.push(shade.r,shade.g,shade.b);
    }
  }
  const count=corn?11:10;
  for(let i=0;i<2*count;i++){
    const k=i%2?1:-1,x=k*.39+.09*Math.sin(i*3.57),z=4*((i+.5)/count-1);
    const top=.84+.15*Math.cos(4.1*i),base=[x,0,z];
    if(corn){
      const apex=[x,top,z];
      triangle([x-.05,0,z],[x+.05,0,z],apex,.67);
      triangle([x,0,z-.05],[x,0,z+.05],apex,.78);
      triangle([x-.036,top*.9,z],[x+.036,top*.9,z],[x+.015,top+.08,z],1.94);
    }else{
      // Lower leaves fill the gaps between the tips of the canopy.
      const edge=a=>[x+.44*Math.cos(a),.19,z+.47*Math.sin(a)];
      for(let j=0;j<5;j++)triangle(edge(j*1.257),[x,.94*top,z],edge((j+1)*1.257),.58);
    }
    for(let j=0;j<5;j++){
      const angle=i*4.3+j*2.4,dx=Math.cos(angle),dz=Math.sin(angle);
      const reach=corn?.61-.06*j:.49+.15*Math.sin(i+2*j);
      const w=corn?.085:.192,h=top*(corn?.32+.14*j:.88+.12*Math.cos(j*3));
      const a=corn?[x,h-.2,z]:base;
      const l=[x+dx*reach*.54-dz*w,h,z+dz*reach*.54+dx*w];
      const r=[x+dx*reach*.54+dz*w,h,z+dz*reach*.54-dx*w];
      const tip=[x+dx*reach,h*(corn?.87:.47),z+dz*reach];
      triangle(a,l,r,.59+.07*j);
      triangle(l,tip,r,.79+.12*Math.sin(i+j*3));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),1024);
}

// A handful of reusable clumps lets Canvas paint a whole field without
// rebuilding thousands of curved paths while driving past it.
const sprites=new Map();
export function cropSprite(corn,col,variant){
  const key=col*6+variant+(corn?3:0);
  if(sprites.has(key))return sprites.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=160;canvas.height=corn?192:72;
  const ctx=canvas.getContext('2d'),fill='#'+col.toString(16);
  ctx.translate(80,canvas.height);ctx.scale(160/1.26,canvas.height/1.13);
  for(let i=0;i<3;i++){
    const a=(i-1)*.33,top=.83+.15*Math.sin(variant*3.8+17*i);
    ctx.fillStyle=fill;
    if(corn)ctx.fillRect(a-.012,-top,.024,top);
    for(let j=0;j<6;j++){
      const k=j%2?1:-1,b=corn?top*(j+1)*.13:0;
      const w=k*(.29-j*.02),h=corn?.28:top*(.47+j*.1);
      ctx.beginPath();ctx.moveTo(a,-b);
      ctx.quadraticCurveTo(a+w*.53,-b-h*1.21,a+w,-b-h*.7);
      ctx.quadraticCurveTo(a+w*.65,-b-h*.71,a,-b);
      ctx.fillStyle=fill;ctx.fill();
      ctx.fillStyle=j%3?'#132d0e63':'#172510a1';ctx.fill();
    }
  }
  sprites.set(key,canvas);
  return canvas;
}
