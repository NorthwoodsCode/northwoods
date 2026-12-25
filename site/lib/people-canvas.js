import {cast} from './people.js';

// Render the same skinned mesh as WebGL in a small reusable depth buffer.
// Only the projected bounds of one person are cleared between draws. This
// keeps fingers, faces and bent limbs in order from every camera angle.
export function canvasPeople(){
  const crowd=cast(),spirits=cast(null,true);
  const edge=384,depth=new Float32Array(edge*edge);
  let surface,ctx,pixels,vertices=new Float32Array(0);
  function draw(target,p,point,camera,opacity=1){
    const [u,v]=point(p.x,p.y+(p.lift||0),p.z);
    const size=v-point(p.x,p.y+(p.lift||0)+1.84*(p.size??1),p.z)[1];
    if(!(size>=2)||!p.print&&(u<-size||u>target.canvas.width+size||v<-size||v>target.canvas.height+size*2))return;
    if(!surface){
      surface=document.createElement('canvas');surface.width=surface.height=edge;
      ctx=surface.getContext('2d');pixels=ctx.createImageData(edge,edge);
    }
    const {mesh}=(p.ghost?spirits:crowd).actor({...p,detail:size>96});
    mesh.updateMatrixWorld(true);mesh.skeleton.update();
    const {position,normal,color,skinWeight,skinIndex,fabric}=mesh.geometry.attributes;
    const matrices=mesh.skeleton.boneMatrices,axis=camera.matrixWorld.elements;
    const n=position.count;
    if(vertices.length<n*6)vertices=new Float32Array(n*6);
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(let i=0;i<n;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      let a=0,b=0,c=0,light=0;
      for(let j=0;j<2;j++){
        const w=skinWeight.array[i*4+j];
        if(!w)continue;
        const m=skinIndex.array[i*4+j]*16;
        for(let k=0;k<3;k++){
          const l=m+k;
          const value=w*(matrices[l]*x+matrices[l+4]*y+matrices[l+8]*z+matrices[l+12]);
          if(k===0)a+=value;
          else if(k===1)b+=value;
          else c+=value;
          light+=w*(k===0?-.35:k===1?.68:.55)*
            (matrices[l]*normal.getX(i)+matrices[l+4]*normal.getY(i)+matrices[l+8]*normal.getZ(i));
        }
      }
      const [sx,sy]=point(a,b,c),off=i*6;
      left=Math.min(left,sx);right=Math.max(right,sx);top=Math.min(top,sy);bottom=Math.max(bottom,sy);
      vertices[off]=sx;vertices[off+1]=sy;vertices[off+2]=axis[8]*a+axis[9]*b+axis[10]*c;
      let shade=201+61*light;
      if(fabric.getX(i)===2)shade*=1-.18*((Math.floor(y*16)&1)+(Math.floor(x*16)&1));
      for(let k=0;k<3;k++)vertices[off+3+k]=shade*Math.sqrt(color.array[i*3+k]);
    }
    left=Math.floor(left);top=Math.floor(top);
    const scale=Math.min(1.5,(edge-1)/Math.max(right-left,bottom-top));
    const width=Math.ceil((right-left)*scale),height=Math.ceil((bottom-top)*scale);
    if(!(width>0&&height>0))return;
    for(let i=0;i<n*6;i+=6){
      vertices[i]=(vertices[i]-left)*scale;
      vertices[i+1]=(vertices[i+1]-top)*scale;
    }
    for(let y=0;y<height;y++){
      depth.fill(-Infinity,y*edge,y*edge+width);
      pixels.data.fill(0,4*y*edge,4*(y*edge+width));
    }
    const list=mesh.geometry.index.array;
    for(let i=0;i<list.length;i+=3){
      const a=list[i]*6,b=list[i+1]*6,c=list[i+2]*6;
      const x=vertices[a],y=vertices[a+1],bx=vertices[b]-x,by=vertices[b+1]-y,cx=vertices[c]-x,cy=vertices[c+1]-y;
      const area=bx*cy-by*cx;
      if(area>=-.0001)continue;
      const x0=Math.floor(x+Math.min(0,bx,cx)),x1=Math.ceil(x+Math.max(0,bx,cx));
      const y0=Math.floor(y+Math.min(0,by,cy)),y1=Math.ceil(y+Math.max(0,by,cy));
      for(let j=y0;j<y1;j++)for(let k=x0;k<x1;k++){
        const h=k+.5-x,f=j+.5-y,u=(h*cy-f*cx)/area,v=(f*bx-h*by)/area,w=1-u-v;
        if(u<0||v<0||w<0)continue;
        const at=j*edge+k,d=w*vertices[a+2]+u*vertices[b+2]+v*vertices[c+2];
        if(d<=depth[at])continue;
        depth[at]=d;
        for(let l=0;l<3;l++)pixels.data[at*4+l]=w*vertices[a+3+l]+u*vertices[b+3+l]+v*vertices[c+3+l];
        pixels.data[at*4+3]=255;
      }
    }
    ctx.putImageData(pixels,0,0,0,0,width,height);
    target.save();target.globalAlpha*=opacity;
    target.drawImage(surface,0,0,width,height,left,top,width/scale,height/scale);
    target.restore();
  }
  return {draw,begin(){crowd.begin();spirits.begin();}};
}

// Front elevation for the casino table and travel illustrations. Coordinates
// are in the caller's local Canvas units, with the origin between the shoes.
const front={matrixWorld:{elements:[0,0,0,0,0,0,0,0,0,0,1]}};
let illustrations;
export function printPerson(ctx,x,y,height,pose){
  illustrations??=canvasPeople();
  illustrations.begin();
  const scale=height/1.84;
  const project=(u,v)=>[x+scale*u,y-scale*v];
  illustrations.draw(ctx,{x:0,y:0,z:0,print:true,...pose},project,front);
}
