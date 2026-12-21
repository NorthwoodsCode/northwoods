// A fictional groomed loop. Use the same distance along the trail for
// physics, side markers, the snow surface and the illustrated route.
import {clamp} from './mechanics.js';
const {PI,sin,cos,hypot}=Math;
const points=[];
let length=0;
for(let i=0;i<=360;i++){
  const t=i*PI/180;
  const x=78+76*sin(t)+8*sin(3*t),z=-41-56*cos(t)+10*sin(2*t);
  if(i)length+=hypot(x-points[i-1].x,z-points[i-1].z);
  points.push({x,z,d:length});
}
export const loopLength=length;
export const snowFloor=(x,z)=>1.3*sin(z*.077)+1.1*cos(x*.083)+.6*sin(x*.09+z*.11);
export function snowPoint(distance,side=0){
  const d=(distance%length+length)%length;
  let a=0,b=points.length-1;
  while(b-a>1){
    const mid=(a+b)>>1;
    if(points[mid].d<=d)a=mid;
    else b=mid;
  }
  const p=points[a],q=points[b],step=q.d-p.d;
  const dx=(q.x-p.x)/step,dz=(q.z-p.z)/step;
  return {x:p.x+dx*(d-p.d)-dz*side,z:p.z+dz*(d-p.d)+dx*side};
}
export const snowLine=side=>points.map(p=>snowPoint(p.d,side));
export const inClearing=(x,z)=>points.some(p=>(p.x-x)**2+(p.z-z)**2<12**2);
function place(s){
  const p=snowPoint(s.distance,s.side),a=snowPoint(s.distance-2,s.side),b=snowPoint(s.distance+2,s.side);
  const heading=Math.atan2(b.x-a.x,a.z-b.z);
  s.x=p.x;s.z=p.z;s.heading=heading+s.slip;
  s.yaw=heading+s.slip*.38;
}
export function startRide(stop,reduce){
  const s={place:stop.place,ride:true,season:0,light:stop.light,time:0,floor:snowFloor,
    speed:0,pace:0,distance:0,side:0,slip:0,turn:0,cruise:false,mount:reduce?1:0,leaving:false};
  place(s);return s;
}
export function parkRide(s){
  s.speed=s.pace=s.slip=s.turn=0;s.cruise=false;
}
export function driveRide(s,dt,drive,steer,brake,reduce){
  if(!reduce)s.time+=dt;
  if(s.leaving||s.mount<1){
    s.mount=clamp(s.mount+(s.leaving?-1:1)*(reduce?1:dt/.58),0,1);
    return;
  }
  if(brake||drive<0)s.cruise=false;
  // W holds the throttle. S brakes first, then backs up slowly. The
  // ski tracks guide the nose through bends while Timber steers across them.
  const goal=brake?0:drive<0?drive*4:drive>0?drive*15:s.cruise?9:0;
  const rate=brake?24:s.speed*goal<0?14:!goal?4.8:7;
  s.speed+=clamp(goal-s.speed,-dt*rate,dt*rate);
  s.pace=Math.abs(s.speed);
  s.turn+=(steer-s.turn)*(1-Math.exp(-dt*7));
  const swivel=s.turn*.44*Math.min(1,s.pace*.6);
  const before=s.side;
  s.side=clamp(s.side+sin(swivel)*s.speed*dt,-4.2,4.2);
  const lateral=(s.side-before)/(s.speed*dt||1);
  s.slip+=(Math.asin(clamp(lateral,-1,1))-s.slip)*(1-Math.exp(-dt*9));
  s.distance+=s.speed*dt*cos(s.slip);
  place(s);
}

// A live overhead version for browsers without WebGL. The rider and
// controls use the same turn, reverse and braking state as the 3D view.
export function drawRide(canvas,s){
  const ctx=canvas.getContext('2d');
  ctx.save();ctx.fillStyle='#163d42';ctx.fillRect(0,0,720,520);
  ctx.translate(360,260);ctx.scale(3.65,3.65);ctx.translate(-78,41);
  for(let i=0;i<140;i++){
    const x=i*53%172-8,z=i*i*17%134-108;
    ctx.fillStyle=i%3?'#0d3034':'#245359';
    ctx.beginPath();ctx.moveTo(x,z-5);ctx.lineTo(x+3,z+3);ctx.lineTo(x-3,z+3);ctx.fill();
  }
  ctx.beginPath();for(const p of points)ctx.lineTo(p.x,p.z);
  ctx.lineWidth=17;ctx.strokeStyle='#84a9ba';ctx.stroke();
  ctx.lineWidth=14;ctx.strokeStyle='#dcecf1';ctx.stroke();
  ctx.lineWidth=.5;ctx.strokeStyle='#91afc3';ctx.setLineDash([2,2]);ctx.stroke();
  ctx.translate(s.x,s.z);ctx.rotate(s.heading);
  ctx.fillStyle='#133147';
  for(const side of [-1,1])ctx.fillRect(side*2.5-.5,-4,1,6);
  ctx.fillStyle='#b63919';ctx.beginPath();ctx.roundRect(-2,-5,4,10,1.6);ctx.fill();
  ctx.fillStyle='#ffd97c';ctx.fillRect(-1,-5,2,1);
  ctx.translate((s.mount-1)*5,0);
  ctx.fillStyle='#25394a';ctx.beginPath();ctx.ellipse(0,.9,1.5,2.8,0,0,7);ctx.fill();
  for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(side*1.4,-3);ctx.lineTo(side*1.5,-1);ctx.lineTo(0,-1);ctx.fill();
  }
  ctx.restore();
}
