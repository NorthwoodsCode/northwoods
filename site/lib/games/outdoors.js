import {clamp,collide,disc,distance,finish,move,rails} from './table.js';
import {aimLine,box,dot,ivory,label,line,marble,shade,gold,mint,red,blue,wood,ink} from './art.js';

const color=[red,blue],players=['Timber','Barb'];
function match(){
  return {side:0,round:1,count:0,scores:[0,0],pieces:[],power:68,aim:0,wait:0,note:'You throw first.'};
}
function turn(g){
  g.count++;
  if(g.count===8){
    const [a,b]=g.scores;
    if(g.round===3){
      finish(g,a>b,a,a+' – '+b+(a===b?' · Draw':' · Three rounds'));return;
    }
    g.wait=1.7;g.clear=true;g.side=0;
  }else{
    g.side=1-g.side;
    if(g.side)g.wait=.8;
  }
}
function wait(g,dt,bot){
  if(!g.wait)return;
  g.wait=Math.max(0,g.wait-dt);
  if(!g.wait){
    if(g.clear){g.pieces=[];g.clear=false;g.round++;g.count=0;}
    else bot(g);
  }
}
function controls(g,key,start,limit){
  if(g.wait||g.moving)return;
  if(key==='play')start(g,g.aim,g.power);
  if(key==='left'||key==='right')g.aim=clamp(g.aim+(key==='left'?-3:3),-limit,limit);
}
function hud(g,play){
  return {phase:g.clear?'Round scored':(g.side?'Barb':'Timber')+' · '+g.round+' / 3  ·  '+(1+Math.floor(g.count/2))+' of 4',
    score:'You '+g.scores[0]+'   ·   Barb '+g.scores[1],hint:g.note,play,locked:g.wait||g.moving};
}
function scoreboard(c,g){
  for(const i of [0,1]){
    const x=42+530*i;
    label(c,players[i].toUpperCase(),x,36,26,ivory,'left');
    for(let j=0;j<4;j++)dot(c,x+109+26*j,36,9,2*j+i<g.count?'#ffffff26':color[i]);
  }
}
const jitter=()=>Math.random()+Math.random()-1;
const button={x:619,y:260};
const value=p=>p.x+p.r>742?4:p.x-p.r>=656?3:p.x-p.r>=563?2:p.x-p.r>=409?1:0;
export function endScore(pieces,ice){
  // Only the team closer than the best opposing piece counts.
  const eligible=pieces.filter(p=>ice?distance(p,button)<=125:value(p));
  const order=p=>ice?distance(p,button):-p.x;
  const result=[0,0];
  for(const p of eligible){
    if(eligible.every(q=>q.id===p.id||order(q)>order(p)))result[p.id]+=ice?1:value(p);
  }
  return result;
}
function slide(g,aim,power){
  const p=disc(94,260,g.ice?16:18,g.side);
  const run=210+power*4.45;
  p.vx=Math.sqrt(2*run*342);p.vy=p.vx*aim/520;
  p.spin=g.side?0:g.spin;p.initial=p.vx;
  g.moving=p;g.pieces.push(p);
}
function slideStep(g,dt){
  wait(g,dt,g=>slide(g,jitter()*(g.ice?81:107),(g.ice?71:84)+jitter()*13));
  if(!g.moving)return;
  let active=false;
  for(const p of g.pieces){
    if(g.ice&&p===g.moving&&p.vx>10)p.vy+=p.spin*108*(1-p.vx/p.initial)*dt;
    if(move(p,dt,342))active=true;
  }
  g.pieces=g.pieces.filter(p=>p.x>=58&&p.x<=742&&Math.abs(p.y-260)<137);
  for(let i=0;i<g.pieces.length;i++)for(let j=0;j<i;j++){
    if(collide(g.pieces[i],g.pieces[j],.9))active=true;
  }
  if(active)return;
  if(!g.pieces.includes(g.moving))g.note='Off the edge.';
  else if(g.ice)g.note=Math.round(distance(g.moving,button))+' from the button.';
  else g.note='Zone '+value(g.moving)+' · Knock blue weights off.';
  g.moving=null;
  if(g.count===7){
    const pts=endScore(g.pieces,g.ice);
    g.scores=g.scores.map((n,i)=>n+pts[i]);
    g.note='Round '+g.round+' · '+pts.join(' – ');
  }
  turn(g);
}
function drawSlide(c,g){
  const {ice}=g;
  box(c,0,0,800,520,shade(c,0,520,ice?'#173450':'#492922','#11252d'));
  scoreboard(c,g);
  box(c,22,91,756,338,ice?'#6792af':'#985736',16);
  box(c,29,98,742,324,'#091b28',12);
  if(ice){
    box(c,58,123,684,274,shade(c,123,274,'#9bcfde','#e8fbff','#bbdcec'));
    for(let i=0;i<60;i++)line(c,58+i*10,128+(i*37)%240,143+i*10,140+(i*37)%240,'#fff4',1);
    for(const [r,col] of [[109,'#3176ab'],[81,ivory],[54,'#d54348'],[22,ivory]])dot(c,619,260,r,col);
    line(c,58,260,742,260,'#16435b88');line(c,619,123,619,397,'#16435b88');
    line(c,360,123,360,397,'#a94446',6);
  }else{
    wood(c,58,123,684,274);
    for(const x of [409,563,656])line(c,x,123,x,397,'#762e27',4);
    for(const [i,x] of [484,610,700].entries())label(c,i+1,x,260,58,'#783f25');
    label(c,'MILL POND',245,260,42,'#8c491b77');
  }
  if(!g.wait&&!g.moving&&!g.result){
    aimLine(c,{x:94,y:260},Math.atan2(g.aim,520),185);marble(c,94,260,17,red);
  }
  for(const p of g.pieces){
    marble(c,p.x,p.y,p.r,ice?'#64636a':color[p.id]);dot(c,p.x,p.y,11,color[p.id]);
    if(ice)line(c,p.x-7,p.y,p.x+7,p.y,ivory,5);
  }
  label(c,ice?'WAUSAU   /   THE 400 BLOCK':'WITTENBERG   /   MILL POND TAVERN',400,489,23,gold);
}
function slideGame(ice){
  return {title:ice?'Curling':'Bar shuffleboard',init:()=>({...match(),ice,spin:0}),
    rules:(ice?'Slide red stones toward the center. Change the curl to bend around a guard. Only stones touching the house and closer than the nearest blue score.':
      'Slide red weights past the lines without falling off. Clear the line with the whole weight. The last zone scores three, a hanger scores four. Only weights beyond the best blue score.')+
      ' Aim across the board and adjust power. Knock rivals away. Four throws each per round, three rounds.',
    input(g,key){
      if(key==='alt'&&ice&&!g.wait&&!g.moving)g.spin=g.spin===1?-1:g.spin+1;
      controls(g,key,slide,157);
    },
    point(g,x,y){if(!g.wait&&!g.moving)g.aim=clamp((y-260)*520/Math.max(100,x-94),-157,157);},
    step:slideStep,draw:drawSlide,
    ui:g=>({...hud(g,'Slide'),alt:ice?['Curl up','Straight','Curl down'][g.spin+1]:null})};
}

function toss(g,aim,power){
  g.moving={x:120,y:285,aim,power,t:0,id:g.side};
}
const stake={x:628,y:256};
function tossStep(g,dt){
  wait(g,dt,g=>toss(g,jitter()*64,72+jitter()*10));
  const p=g.moving;
  if(!p)return;
  p.t=clamp(p.t+dt*1.06);
  const t=p.t;
  p.x=120+(220+4*p.power)*t;
  p.y=285+(p.aim-29+g.wind*t)*t-169*Math.sin(t*Math.PI);
  if(t<1)return;
  const d=distance(p,stake);
  p.points=d<19?3:g.shoes?Number(d<=65):Number(p.x>=471&&p.x<=709&&Math.abs(p.y-256)<=80);
  g.note=p.points===3?(g.shoes?'Ringer!':'In the hole!'):p.points?(g.shoes?'In range.':'On the board.'):'Out of play.';
  g.pieces.push(p);g.moving=null;
  if(g.side)g.wind=Math.round(jitter()*45);
  if(g.count===7){
    const totals=[0,0];
    for(const q of g.pieces)totals[q.id]+=q.points;
    g.scores=g.scores.map((n,i)=>n+Math.max(0,totals[i]-totals[1-i]));
    g.note='Cancellation · '+totals.join(' – ');
  }
  turn(g);
}
function drawToss(c,g){
  box(c,0,0,800,520,shade(c,0,520,'#1b4a51','#ffcf86','#4c8260'));
  for(let i=0;i<23;i++){
    const x=i*37,y=60+(i*47)%105;
    for(let j=0;j<4;j++){
      const w=20+j*8,v=y+j*25;
      c.fillStyle=i%2?'#174445':'#255b4f';c.beginPath();c.moveTo(x,v);c.lineTo(x+w,v+65);c.lineTo(x-w,v+65);c.fill();
    }
  }
  box(c,0,232,800,288,shade(c,232,288,'#739057','#294d41'));
  for(let i=0;i<80;i++){
    const x=(i*159)%800,y=248+(i*79)%270;
    line(c,x,y,x+5,y-9,'#d5da623b',3);
  }
  if(g.shoes){
    box(c,486,122,274,273,'#614532',16);box(c,495,131,256,255,'#dfb17b',13);
    dot(c,628,256,65,'#aa703b');dot(c,628,256,62,'#efc18b');
    line(c,628,256,628,203,'#3b4142',13);dot(c,628,201,7,'#b5c2b6');
  }else{
    box(c,465,182,248,175,'#5a3123',5);wood(c,465,171,248,170);
    for(const k of [-1,1])line(c,466,256+79*k,617,256,'#ba4232',26);
    dot(c,628,256,28,ivory);dot(c,628,256,21,ink);
  }
  scoreboard(c,g);
  if(!g.moving&&!g.wait){
    const y=256+g.aim;
    c.setLineDash([7,9]);line(c,120,285,628,y,'#fff9');c.setLineDash([]);
    dot(c,628,y,5,mint);
  }
  const list=[...g.pieces];
  if(g.moving)list.push(g.moving);else if(!g.wait&&!g.result)list.push({x:120,y:285,id:0,t:0});
  for(const p of list){
    if(!g.shoes&&p.points===3)continue;
    c.save();c.translate(p.x,p.y);c.rotate(p.t*2*Math.PI);
    if(g.shoes){
      c.strokeStyle=color[p.id];c.lineWidth=9;c.lineCap='round';
      c.beginPath();c.arc(0,0,20,-.55,Math.PI+.55);c.stroke();
    }else{
      box(c,-17,-14,36,36,'#0006',6);box(c,-18,-18,36,36,color[p.id],6);dot(c,0,0,5,ivory);
    }
    c.restore();
  }
  box(c,226,432,348,57,'#0d2733d9',28);
  label(c,'WIND   '+(g.wind<0?'↑ ':g.wind?'↓ ':'')+Math.abs(g.wind)+'     /     AIM   '+g.aim,400,460,25,ivory);
}
function tossGame(shoes){
  return {title:shoes?'Horseshoes':'Cornhole',init:()=>({...match(),shoes,wind:12}),
    rules:(shoes?'A ringer scores three and a shoe in the marked circle scores one.':
      'A bag through the hole scores three, a bag on the board scores one.')+
      ' Aim up or down the target with the arrows. Power controls distance. Allow for wind. Four throws each, then equal points cancel. Win after three rounds.',
    input:(g,key)=>controls(g,key,toss,130),
    point(g,x,y){if(!g.moving&&!g.wait)g.aim=clamp(Math.round(y-256),-130,130);},
    step:tossStep,draw:drawToss,ui:g=>hud(g,'Toss')};
}

const holes=[
  [116,270,673,270,2,[[390,115,30,195]]],
  [102,370,680,155,3,[[286,205,36,210],[495,104,36,200]]],
  [113,172,645,355,3,[[200,239,270,34],[582,97,34,179]]],
  [96,255,695,260,3,[[236,94,28,235],[376,215,28,211],[517,94,28,235]]],
  [102,356,677,170,3,[[255,94,30,235],[443,186,34,240],[602,268,145,32]]],
  [110,170,692,346,4,[[242,201,34,225],[380,94,34,230],[521,200,34,226],[644,94,34,170]]]
];
function tee(g){
  const [x,y,u,v,par,blocks]=holes[g.hole];
  Object.assign(g,{ball:disc(x,y,10),cup:{x:u,y:v},angle:Math.atan2(v-y,u-x),blocks,par,shots:0});
}
function golfStep(g,dt){
  if(g.wait){
    g.wait=Math.max(0,g.wait-dt);
    if(!g.wait){g.hole++;tee(g);}
    return;
  }
  if(!g.moving)return;
  const p=g.ball;
  g.moving=move(p,dt,352);
  rails(p,53,94,694,332);
  for(const [x,y,w,h] of g.blocks){
    const q=disc(clamp(p.x,x,x+w),clamp(p.y,y,y+h),0);
    q.mass=1e6;collide(p,q,.81);
  }
  if(distance(p,g.cup)<17&&Math.hypot(p.vx,p.vy)<435){
    g.moving=false;Object.assign(p,g.cup,{vx:0,vy:0});g.note=g.shots===1?'Ace!':'Holed in '+g.shots+'.';
  }else{
    if(g.moving)return;
    g.angle=Math.atan2(g.cup.y-p.y,g.cup.x-p.x);
    if(g.shots<8)return;
    g.note='Eight stroke limit.';
  }
  if(g.hole===holes.length-1)finish(g,g.total<=18,g.total,g.total+' strokes · Par 18');
  else g.wait=1.25;
}
function drawGolf(c,g){
  box(c,0,0,800,520,'#153631');
  for(let i=0;i<90;i++)dot(c,(i*47)%800,(i*101)%520,10+i%8,'#255042');
  box(c,34,74,732,372,'#b98953',24);box(c,44,84,712,352,'#eec991',16);
  box(c,53,94,694,332,'#3f9965');
  for(let i=0;i<10;i+=2)box(c,53+i*69,94,69,332,'#ffffff0d');
  for(const [x,y,w,h] of g.blocks){
    box(c,x+3,y+4,w,h,'#12292c66',5);box(c,x,y,w,h,'#8b5738',5);box(c,x,y,w-3,h-5,'#d99854',4);
  }
  const {x,y}=g.cup;
  dot(c,x,y,18,ivory);dot(c,x,y,15,'#081f22');
  line(c,x,y,x,y-63,ivory,3);box(c,x,y-64,38,23,'#e85644');label(c,g.hole+1,x+17,y-52,19,ivory);
  const p=g.ball;
  if(!g.moving&&!g.wait&&!g.result)aimLine(c,p,g.angle,110);
  marble(c,p.x,p.y,10,'#fff');
  label(c,'P I N E   B E N D    /    W E S T O N',400,37,26,gold);
  label(c,'PAR  '+g.par+'     •     STROKES  '+g.shots+' / 8',400,481,26,ivory);
}
export const golf={
  title:'Miniature golf',rules:'Finish six holes in 18 strokes or fewer. Aim anywhere on the green and set power. Bank off the wooden rails. Putts that come in too fast skip over the cup. Each hole is capped at eight.',
  init(){const g={hole:0,total:0,power:61,note:'Bank around the timber.'};tee(g);return g;},
  input(g,key){
    if(g.wait||g.moving)return;
    if(key==='play'){
      const speed=80+g.power*7.5;
      g.ball.vx=Math.cos(g.angle)*speed;g.ball.vy=Math.sin(g.angle)*speed;
      g.shots++;g.total++;g.moving=true;g.note='Watch the speed at the cup.';
    }
    if(key==='left'||key==='right')g.angle+=(key==='left'?-1:1)*.026;
  },
  point(g,x,y){if(!g.moving&&!g.wait)g.angle=Math.atan2(y-g.ball.y,x-g.ball.x);},
  draw:drawGolf,step:golfStep,
  ui:g=>({phase:'Hole '+(g.hole+1)+' / 6',score:g.total+' strokes',hint:g.note,play:'Putt',locked:g.wait||g.moving})
};
export const shuffle=slideGame(false),curling=slideGame(true),cornhole=tossGame(false),horseshoes=tossGame(true);
