// Table coordinates are independent of pixel density and the world renderer.
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const disc=(x,y,r,id)=>({x,y,r,id,vx:0,vy:0});
export function move(p,dt,drag){
  const speed=Math.hypot(p.vx,p.vy);
  if(!speed)return false;
  const k=Math.max(0,1-drag*dt/speed);
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  p.vx*=k;p.vy*=k;
  return k>0;
}
// Resolve approaching discs along their common normal. A heavier ball can
// carry through a rack of pins, while equal masses exchange normal speeds.
export function collide(a,b,bounce=.94){
  const dx=b.x-a.x,dy=b.y-a.y,r=a.r+b.r;
  if(dx*dx+dy*dy>=r*r)return false;
  const d=Math.hypot(dx,dy),nx=d?dx/d:1,ny=d?dy/d:0;
  const share=(b.mass||1)/((a.mass||1)+(b.mass||1));
  const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  function push(p,k){
    p.x+=nx*k*(r-d);p.y+=ny*k*(r-d);
    if(v>0){p.vx+=nx*k*v*(1+bounce);p.vy+=ny*k*v*(1+bounce);}
  }
  push(a,-share);push(b,1-share);
  return v>0;
}
export function rails(p,x,y,w,h,bounce=.81){
  for(const [axis,min,max] of [['x',x+p.r,x+w-p.r],['y',y+p.r,y+h-p.r]]){
    const a=p[axis],v='v'+axis;
    if(a<min||a>max){
      p[axis]=clamp(a,min,max);
      p[v]=Math.abs(p[v])*bounce*(a<min?1:-1);
    }
  }
}
export function finish(g,won,points,summary){
  g.result={won,points,summary};
}
