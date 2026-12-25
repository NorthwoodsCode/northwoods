// The curved shells and inset trim overlap in screen space. Sort by depth
// per pixel inside the vehicle's screen rectangle, keeping the scratch
// surface small even when the camera swings very close to a door.
let tile;
function buffer(size){
  if(!tile||tile.size<size){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    tile={size,ctx,frame:ctx.createImageData(size,size),depth:new Float32Array(size*size)};
  }
  return tile;
}
export function paintChassis(c,faces,local){
  let x0=c.canvas.width,y0=c.canvas.height,x1=0,y1=0;
  for(const face of faces){
    face.screen=face.points.map(([x,y,z])=>{
      const p=local(x,y,z,true);
      x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);
      return p;
    });
  }
  x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));
  const w=Math.min(c.canvas.width,Math.ceil(x1))-x0,h=Math.min(c.canvas.height,Math.ceil(y1))-y0;
  if(!(w>0&&h>0))return;
  const scale=Math.min(1.5,640/Math.max(w,h)),width=Math.ceil(w*scale),height=Math.ceil(h*scale);
  const {size,ctx,frame,depth}=buffer(Math.ceil(Math.max(width,height)/64)*64);
  const pixels=frame.data;
  for(let y=0;y<height;y++){
    depth.fill(Infinity,y*size,y*size+width);
    pixels.fill(0,4*y*size,4*(y*size+width));
  }
  for(const {color,screen,points} of faces){
    for(const p of screen){
      p[0]=(p[0]-x0)*scale-.5;p[1]=(p[1]-y0)*scale-.5;
    }
    const value=parseInt(color.slice(1),16);
    // Overhead light on the roof, hood and shoulders.
    const [a,b,d]=points,u=b.map((v,i)=>v-a[i]),v=d.map((n,i)=>n-a[i]);
    const ny=u[2]*v[0]-u[0]*v[2];
    const light=.74+.26*Math.abs(ny)/(Math.hypot(u[1]*v[2]-u[2]*v[1],ny,u[0]*v[1]-u[1]*v[0])||1);
    const red=(value>>16)*light,green=(value>>8&255)*light,blue=(value&255)*light;
    const [ax,ay,az]=screen[0];
    for(let i=2;i<screen.length;i++){
      const [bx,by,bz]=screen[i-1],[cx,cy,cz]=screen[i];
      if(Math.min(az,bz,cz)<-1||Math.max(az,bz,cz)>1)continue;
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(Math.abs(det)<1e-6)continue;
      const right=Math.min(width-1,Math.max(ax,bx,cx)),bottom=Math.min(height-1,Math.max(ay,by,cy));
      const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));
      for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)));y<=bottom;y++){
        for(let x=left;x<=right;x++){
          const s=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det,t=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det;
          if(s<0||t<0||s+t>1)continue;
          const z=az+(bz-az)*s+(cz-az)*t,j=y*size+x;
          if(z>=depth[j])continue;
          depth[j]=z;
          pixels[j*4]=red;pixels[j*4+1]=green;pixels[j*4+2]=blue;pixels[j*4+3]=255;
        }
      }
    }
  }
  ctx.putImageData(frame,0,0,0,0,width,height);
  c.drawImage(ctx.canvas,0,0,width,height,x0,y0,w,h);
}
