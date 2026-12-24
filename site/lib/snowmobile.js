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
export const boostDuration=3,rechargeDuration=6;
export const maxSpeed=15,boostSpeed=27;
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
  const s={place:stop.place,ride:true,firstPerson:false,season:0,light:stop.light,time:0,floor:snowFloor,
    speed:0,pace:0,distance:0,side:0,slip:0,turn:0,cruise:false,mount:reduce?1:0,leaving:false,
    boost:0,recharge:0};
  place(s);return s;
}
export const canBoost=s=>s.mount===1&&!s.leaving&&s.speed>=0&&!s.boost&&!s.recharge;
function endBoost(s){
  if(!s.boost)return;
  s.boost=0;s.recharge=rechargeDuration;
}
export function parkRide(s){
  endBoost(s);
  s.speed=s.pace=s.slip=s.turn=0;s.cruise=false;
  s.drifting=s.driftHeld=false;s.slide=null;
}
export function advanceMotor(s,dt,drive,brake,boostPressed,limit=1,traction=1,power=1){
  // A single press spends one charge. Use ride time even with reduced motion.
  if(brake||drive<0){
    s.cruise=false;endBoost(s);
  }else if(boostPressed&&canBoost(s))s.boost=boostDuration;
  const goal=brake?0:s.boost?boostSpeed*limit:drive<0?drive*4:drive>0?drive*maxSpeed*limit:s.cruise?Math.min(9,maxSpeed*limit):0;
  const rate=brake?24:s.boost?30*traction:s.speed*goal<0?14:s.speed>maxSpeed?12:!goal?4.8*traction:7*traction;
  s.speed+=clamp(goal-s.speed,-dt*rate,dt*rate*(goal>0&&s.speed>=0?power:1));
  if(s.boost){
    if(s.boost<=dt+1e-8)endBoost(s);
    else s.boost-=dt;
  }else if(s.recharge)s.recharge=s.recharge<=dt+1e-8?0:s.recharge-dt;
  s.pace=Math.abs(s.speed);
}
export function driveRide(s,dt,drive,steer,brake,reduce,boostPressed=false){
  if(!reduce)s.time+=dt;
  if(s.leaving||s.mount<1){
    s.mount=clamp(s.mount+(s.leaving?-1:1)*(reduce?1:dt/.58),0,1);
    return;
  }
  advanceMotor(s,dt,drive,brake,boostPressed);
  s.turn+=(steer-s.turn)*(1-Math.exp(-dt*7));
  // Keep lateral steering predictable even at double the usual speed.
  const swivel=s.turn*.44*Math.min(1,s.pace*.6)*maxSpeed/Math.max(maxSpeed,s.pace);
  const before=s.side;
  s.side=clamp(s.side+sin(swivel)*s.speed*dt,-4.2,4.2);
  const lateral=(s.side-before)/(s.speed*dt||1);
  s.slip+=(Math.asin(clamp(lateral,-1,1))-s.slip)*(1-Math.exp(-dt*9));
  s.distance+=s.speed*dt*cos(s.slip);
  place(s);
}

// Shared by the 3D console texture and the illustrated cockpit.
export function paintDial(c,mph,boosting){
  c.fillStyle='#08171d';c.fillRect(0,0,384,160);
  for(let i=0;i<18;i++){
    c.fillStyle=i*2<Math.abs(mph)?(boosting?'#47cfff':i<14?'#8aefde':'#ffc26a'):'#26424b';
    c.fillRect(18+i*19.5,17,15,13);
  }
  c.fillStyle='#eefbff';c.textAlign='right';c.font='bold 96px monospace';
  c.fillText(String(Math.abs(mph)),238,130);
  c.font='bold 30px monospace';c.fillStyle='#9ab9be';c.fillText('MPH',320,126);
  c.fillStyle=boosting?'#69e8ff':'#ffb457';c.fillText(boosting?'NOS':mph<0?'R':'D',boosting?88:62,126);
}

// Project the next stretch of the same loop for browsers without WebGL.
function drawForward(c,s,w,h){
  const night=s.light===2,sky=c.createLinearGradient(0,0,0,h*.42);
  sky.addColorStop(0,night?'#071538':s.light===1?'#885e76':'#5391bd');
  sky.addColorStop(1,night?'#8097c3':s.light===1?'#ffcca3':'#e4f6ff');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const horizon=h*.32,lens=Math.min(w*.83,h*.78),snow=night?'#647cad':'#e5eff9';
  c.fillStyle=night?'#344269':'#a6bfd3';c.fillRect(0,horizon,w,h);
  const right=cos(s.yaw),forward=sin(s.yaw),base=snowFloor(s.x,s.z);
  function project(d,side){
    const p=snowPoint(d,side),dx=p.x-s.x,dz=p.z-s.z;
    const depth=dx*forward-dz*right,k=lens/Math.max(.12,depth);
    const rise=snowFloor(p.x,p.z)-base;
    return {x:w/2+(dx*right+dz*forward)*k,y:horizon+(2-.31*rise)*k,k,depth};
  }
  function pine(x,y,size,paint){
    c.fillStyle=paint;c.fillRect(x-size*.025,y-size*.25,size*.05,size*.25);
    for(let i=0;i<3;i++){
      const r=size*(.14+i*.04),top=y-size+i*.19*size;
      c.fillStyle=paint;
      c.beginPath();c.moveTo(x,top);c.lineTo(x+r,top+.46*size);
      c.lineTo(x-r,top+.46*size);c.fill();
      if(size>60){
        c.fillStyle=night?'#6b859f':'#bed5e0';
        c.beginPath();c.moveTo(x,top);c.lineTo(x+r*.43,top+.2*size);
        c.lineTo(x,top+.16*size);c.lineTo(x-r*.52,top+.24*size);c.fill();
      }
    }
  }
  for(let i=0;i<60;i++)pine(w*i/59,horizon+6,h*(.05+.06*Math.abs(sin(i*33))),night?'#35466a':'#7195aa');
  for(let i=72;i>=0;i--){
    const d=s.distance+i,p=project(d,0),q=project(d+1,0);
    function band(side,r,color){
      c.fillStyle=color;c.beginPath();
      for(const [pt,u] of [[p,-r],[p,r],[q,r],[q,-r]])c.lineTo(pt.x+(side+u)*pt.k,pt.y+(pt===p?.75:0));
      c.fill();
    }
    band(0,6.8,snow);
    for(const side of [-1,1]){
      for(const shift of [-.6,.6])band(3*side+shift,.067,night?'#536994':'#c6d8e6');
      // Fixed trail distances keep the trees and markers still in reverse.
      const post=Math.floor(d/(loopLength/36))*(loopLength/36);
      if(d-post<1){
        const {x,y,k,depth}=project(post,side*6.95);
        if(depth>0){
          c.fillStyle='#483529';c.fillRect(x,y-k,.14*k,k);
          c.fillStyle='#ff8827';c.fillRect(x-.03*k,y-1.3*k,.2*k,.32*k);
        }
      }
      const n=Math.floor(d/3);
      if(d-3*n<1){
        const {x,y,k,depth}=project(n*3,side*(12+2*sin(n)));
        if(depth>0)pine(x,y,k*(11+4*sin(n*5+side)),night?'#10263a':n%2?'#275054':'#3a6161');
      }
    }
  }
  drawCockpit(c,s,w,h);
}

export function drawCockpit(c,s,w,h){
  c.translate(w/2,h*.65);
  const scale=Math.min(w/480,h/640);
  c.scale(scale,scale);
  c.fillStyle='#25486080';c.strokeStyle='#122633';c.lineWidth=6;
  c.beginPath();c.moveTo(-186,0);c.quadraticCurveTo(0,-162,186,0);c.fill();c.stroke();
  const hood=c.createLinearGradient(0,0,0,222);
  hood.addColorStop(0,'#ff9144');hood.addColorStop(.4,'#dc4f10');hood.addColorStop(1,'#553424');
  c.fillStyle=hood;c.beginPath();c.roundRect(-203,0,406,h/scale,35);c.fill();
  c.fillStyle='#233444';c.beginPath();c.roundRect(-123,92,246,h/scale,34);c.fill();
  c.fillStyle='#142937';c.beginPath();c.roundRect(-96,-39,192,85,12);c.fill();
  c.save();c.translate(-86,-32);c.scale(.45,.45);paintDial(c,Math.round(s.speed*2.23694),s.boost);c.restore();
  c.translate(0,80);c.rotate(s.turn*.12);
  c.fillStyle='#4e6574';c.fillRect(-275,-9,550,18);
  for(const side of [-1,1]){
    c.fillStyle='#14212d';c.beginPath();c.roundRect(side*203-76,-21,152,42,10);c.fill();
    c.fillStyle='#ec7222';c.fillRect(side*166,-23,13,46);
    c.fillStyle='#34485b';for(let j=0;j<9;j++)c.fillRect(side*(189+9*j),-20,4,40);
  }
}

export function drawRide(canvas,s){
  const ctx=canvas.getContext('2d');
  const width=s.firstPerson?canvas.clientWidth:720,height=s.firstPerson?canvas.clientHeight:520;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  if(s.firstPerson){
    ctx.save();drawForward(ctx,s,width,height);ctx.restore();return;
  }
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
  if(s.boost){
    const wake=ctx.createLinearGradient(0,3,0,17);
    wake.addColorStop(0,'#35dcff');wake.addColorStop(1,'#35dcff00');
    ctx.fillStyle=wake;ctx.beginPath();ctx.moveTo(-2,3);ctx.lineTo(2,3);
    ctx.lineTo(4,17);ctx.lineTo(-4,17);ctx.fill();
  }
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
