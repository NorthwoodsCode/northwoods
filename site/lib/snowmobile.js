import {clamp} from './mechanics.js';
export const boostDuration=3,rechargeDuration=6;
export const maxSpeed=15,boostSpeed=27;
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
