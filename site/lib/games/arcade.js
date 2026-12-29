import {clamp,disc,distance,finish,move} from './table.js';
import {box,dot,ivory,label,line,marble,shade,gold,mint,red,blue,ink} from './art.js';

const bumpers=[[325,118],[451,118],[388,192],[289,255],[487,255]];
const guides=[[229,320,317,399],[547,320,459,399],[229,98,282,32],[282,32,492,32],[492,32,547,98]];
function bats(g){
  return [-1,1].map((k,i)=>[388+k*71,399,388+k*23,427-g.bats[i]*61]);
}
// Reflect at the nearest point of a rail or moving flipper.
function reflect(p,[x,y,u,v],radius,kick=0){
  const dx=u-x,dy=v-y;
  const t=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1));
  const a=p.x-x-t*dx,b=p.y-y-t*dy,len=Math.hypot(a,b);
  if(len>=radius||!len)return false;
  const nx=a/len,ny=b/len,speed=p.vx*nx+p.vy*ny;
  p.x+=nx*(radius-len);p.y+=ny*(radius-len);
  if(speed>=0&&!kick)return false;
  const impulse=Math.max(0,-speed*1.78)+kick*(.32+t*.68);
  p.vx+=nx*impulse;p.vy+=ny*impulse;
  return true;
}
function launch(g){
  g.ball=disc(517,326,9);
  g.ball.vx=-42-Math.random()*45;g.ball.vy=-795;
  g.bats=[0,0];
}
function pinStep(g,dt,held){
  const p=g.ball;
  if(!p)return;
  const before=[...g.bats];
  for(let i=0;i<2;i++)g.bats[i]=clamp(g.bats[i]+dt*(held[i?'right':'left']||held.play?15:-8));
  p.vy+=dt*870;
  const speed=Math.hypot(p.vx,p.vy);
  if(speed>990){p.vx*=990/speed;p.vy*=990/speed;}
  move(p,dt,9);
  if(p.y>515){
    g.ball=null;
    if(!--g.lives)finish(g,g.score>=1500,g.score,g.score+' points · Three balls');
    return;
  }
  if(p.x<238||p.x>538){p.x=clamp(p.x,238,538);p.vx*=-.84;}
  if(p.y<41){p.y=41;p.vy=Math.abs(p.vy);}
  for(const guide of guides)reflect(p,guide,12);
  for(const [i,bat] of bats(g).entries()){
    if(reflect(p,bat,16,g.bats[i]>before[i]?655:0)&&p.vy<0){
      p.vx+=(i?-1:1)*68;
    }
  }
  for(const [i,[x,y]] of bumpers.entries()){
    if(reflect(p,[x,y,x,y],35,360)){
      g.score+=i===2?200:100;g.lights[i]=.17;
    }
    g.lights[i]=Math.max(0,g.lights[i]-dt);
  }
}
function drawPin(c,g){
  box(c,0,0,800,520,shade(c,0,520,'#221333','#152040','#0f1025'));
  for(let j=0;j<185;j++)dot(c,(j*47)%800,(j*113)%520,j%3*.64,'#c2bbeb99');
  for(const k of [-1,1]){
    const x=388+k*279;
    for(let i=0;i<8;i++)line(c,x-64,350+i*12,x+64,350+i*12,'#7c3773',3);
    label(c,k===1?'BALL':'SCORE',x,213,28,mint);
    label(c,k===1?Math.min(3,4-g.lives):g.score,x,264,48,gold);
  }
  box(c,210,12,356,496,'#482256',74);box(c,220,22,336,476,'#122140',62);
  for(const [x,y,u,v] of [...guides,[229,96,229,322],[547,96,547,322]]){
    line(c,x,y,u,v,'#2596b5',10);line(c,x,y,u,v,mint,3);
  }
  for(const [i,[x,y]] of bumpers.entries()){
    dot(c,x,y,34,'#f34f852e');dot(c,x,y,26,i===2?gold:red);
    dot(c,x,y,21,g.lights[i]?ivory:'#8b214f');label(c,i===2?'200':'100',x,y,19,ivory);
  }
  label(c,'A U R O R A',388,295,28,gold);
  label(c,'F L I P P E R S',388,325,20,mint);
  c.lineCap='round';
  for(const [x,y,u,v] of bats(g)){
    line(c,x,y,u,v,red,16);line(c,x,y-2,u,v-2,ivory,6);dot(c,x,y,6,ink);
  }
  if(g.ball)marble(c,g.ball.x,g.ball.y,9,'#e4faff');
  else if(!g.result)label(c,'LAUNCH',388,469,25,ivory);
}
export const pinball={
  title:'Pinball',rules:'Launch three balls. Tap the left or right half of the table, or use left and right to flip. Space or A flips both. Time the swing as the ball rolls down the bat. The middle bumper pays double. Score 1,500 to win.',
  init:()=>({lives:3,bats:[0,0],score:0,lights:[0,0,0,0,0]}),
  input(g,key){if(key==='play'&&!g.ball)launch(g);},
  step:pinStep,draw:drawPin,
  ui:g=>({score:g.score+' pts',phase:g.lives+' balls left',hint:'Flip on contact. Light the center for 200.',play:g.ball?'Flip both':'Launch'})
};

function start(ski){
  return {ski,x:400,lives:3,score:0,rows:[],shots:[],next:0,time:0,delay:0,shield:0,jump:0};
}
function input(g,key){
  if(key!=='play')return;
  if(!g.running){g.running=true;return;}
  if(g.ski&&!g.jump)g.jump=.58;
}
function step(g,dt,held){
  if(!g.running)return;
  g.time+=dt;
  const dir=Number(!!held.right)-Number(!!held.left);
  g.x=clamp(g.x+dir*dt*383,112,688);
  g.delay-=dt;g.shield-=dt;g.jump=Math.max(0,g.jump-dt);
  if(!g.ski&&held.play&&g.delay<=0){
    g.shots.push({x:g.x,y:414});g.delay=.17;
  }
  if((g.next-=dt)<=0){
    g.next=Math.max(.36,.74-g.time*.008);
    const x=138+Math.random()*524;
    if(g.ski){
      g.rows.push({x,y:-40,gate:true});
      g.rows.push({x:x>400?x-150:x+150,y:-50});
    }else g.rows.push({x,y:-25,vx:Math.random()*138-69});
  }
  for(const q of g.shots)q.y-=dt*610;
  for(const p of g.rows){
    p.y+=dt*((g.ski?212:119)+g.time*3.9);
    if(!g.ski){
      p.x+=dt*p.vx;
      if(p.x<110||p.x>690)p.vx*=-1;
      const hit=g.shots.find(q=>!q.done&&distance(q,p)<30);
      if(hit){hit.done=p.done=true;g.score+=100;continue;}
    }
    const dx=Math.abs(p.x-g.x);
    if(p.gate){
      if(!p.passed&&p.y>=438){p.passed=true;if(dx<64&&!g.jump)g.score+=100;}
    }else if(Math.abs(p.y-438)<32&&dx<34&&!g.jump){
      p.done=true;
      if(g.shield<=0){g.lives--;g.shield=1.25;}
    }
  }
  g.rows=g.rows.filter(p=>!p.done&&p.y<552);
  g.shots=g.shots.filter(q=>!q.done&&q.y>0);
  if(g.time>=45||g.lives<=0)finish(g,g.score>=1500,g.score,g.score+' points · '+Math.min(45,Math.floor(g.time))+' seconds');
}
function tree(c,x,y){
  box(c,x-4,y-20,9,44,'#653f30');
  for(let i=0;i<5;i++)box(c,x-5*i-5,y-40+i*11,10*i+10,12,i%2?'#186958':'#245651');
}
function draw(c,g){
  box(c,0,0,800,520,shade(c,0,520,g.ski?'#8cc0d2':'#251842',g.ski?'#d6f5fa':'#101730'));
  for(let i=0;i<110;i++){
    const y=(i*151+g.time*(g.ski?215:25+i%4*24))%530;
    box(c,i*37%800,y,3,4+i%6,'#fffc');
  }
  if(g.ski){
    for(let i=0;i<10;i++)for(const x of [52,748])tree(c,x,(i*61+g.time*215)%610-35);
    line(c,g.x-7,438,g.x-10,520,'#fff',4);line(c,g.x+7,438,g.x+9,520,'#fff',4);
  }
  for(const {x,y,gate} of g.rows){
    if(gate){
      for(const k of [-1,1]){
        const u=x+k*64;
        box(c,u-3,y-50,6,55,ink);box(c,u-13+k*10,y-50,26,23,'#d84136');
      }
    }else if(g.ski)tree(c,x,y);
    else{
      marble(c,x,y,25,'#c37562');dot(c,x-5,y+4,8,'#653943');dot(c,x+8,y-9,4,'#733f3a');
    }
  }
  for(const q of g.shots)box(c,q.x-3,q.y-10,6,20,mint,3);
  c.save();c.translate(g.x,438);
  if(g.shield>0)dot(c,0,0,35,'#66ffcc88');
  if(g.ski){
    dot(c,0,4,17,'#0002');c.translate(0,-Math.sin(g.jump/.58*Math.PI)*53);
    for(const k of [-1,1])box(c,k*10-3,-23,6,53,ink,3);
    box(c,-20,-8,40,19,'#c1352a',7);dot(c,0,-11,12,'#ffb334');box(c,-9,-18,18,7,ink,3);
  }else{
    for(let i=0;i<5;i++)box(c,-5-i*5,-25+i*9,10+i*10,9,i%2?'#8bb3ea':'#dfebff');
    box(c,-5,-10,10,19,blue);box(c,-4,20,8,14,gold);
  }
  c.restore();
  if(!g.running){
    box(c,120,140,560,200,'#101c35ef',15);
    label(c,g.ski?'P I N E   R U N':'S T A R   P A T R O L',400,218,52,g.ski?mint:gold);
    label(c,'45 SECONDS    /    3 LIVES',400,281,25,ivory);
  }
}
function cabinet(ski){
  return {title:ski?'Pine Run':'Star Patrol',init:()=>start(ski),input,step,draw,
    rules:(ski?'Ski between red flags to score. Jump over trees, then land before the next gate.':'Dodge meteors and hold Fire to blast them. Each hit is worth 100.')+
      ' Steer left and right. Score 1,500 before you lose three lives or your 45 seconds run out.',
    ui:g=>({phase:g.lives+' lives   ·   '+Math.ceil(45-g.time)+'s',score:g.score+' pts',
      hint:ski?'Ski through the gates. Jump over trees.':'Hold Fire and steer to clear meteors.',
      play:!g.running?'Start':ski?'Jump':'Fire'})};
}
export const ski=cabinet(true),stars=cabinet(false);
