import {clamp,disc,collide,move,finish} from './table.js';
import {box,dot,ivory,label,line,marble,shade,gold,mint,wood,ink} from './art.js';

// Store rolls, not a running sum. An incomplete bonus leaves that frame
// blank until enough balls have been delivered to settle it.
export function frames(rolls){
  const list=[];
  let i=0,total=0;
  while(i<rolls.length&&list.length<10){
    const strike=rolls[i]===10,spare=!strike&&rolls[i]+rolls[i+1]===10;
    const last=list.length===9,n=last&&(strike||spare)?3:strike?1:2;
    const balls=rolls.slice(i,i+n),required=strike||spare?3:2;
    const scored=rolls.slice(i,i+required);
    total+=scored.reduce((a,b)=>a+b,0);
    list.push({balls,done:balls.length===n,total:scored.length===required?total:null});
    // Bonus rolls belong to the next frame except on the tenth rack.
    i+=n;
  }
  return list;
}
function rack(){
  const pins=[];
  for(let i=0;i<4;i++)for(let j=0;j<=i;j++)pins.push(disc(400+(j-i/2)*40,142-34.64*i,10,pins.length+1));
  return pins;
}
function ready(g){
  g.ball=disc(400,730,15);g.ball.mass=4.5;
  g.time=0;g.rolling=false;g.gutter=false;
}
function score(g){
  const n=g.pins.filter(p=>p.fell).length;
  g.rolls.push(n);g.board=frames(g.rolls);
  const f=g.board.at(-1),b=f.balls;
  const spare=b.length>1&&b.at(-2)!==10&&b.at(-2)+n===10;
  g.note=n===10?'Strike!':spare?'Spare!':g.gutter?'Gutter ball':n+' pins down';
  if(g.board.length===10&&f.done){
    finish(g,f.total>=100,f.total,f.total+' pins · '+g.rolls.filter(n=>n===10).length+' strikes');
    return;
  }
  if(f.done||n===10||spare)g.pins=rack();
  else g.pins=g.pins.filter(p=>!p.fell);
  ready(g);
}
function step(g,dt){
  if(!g.rolling)return;
  const b=g.ball;
  g.time+=dt;
  // The hook takes hold on the last half of the lane.
  if(!g.gutter&&b.y<425)b.vx+=g.hook*dt*140*(1-g.power/200);
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(Math.abs(b.x-400)>78&&b.y>155)g.gutter=true;
  if(g.gutter)b.x=400+Math.sign(b.x-400)*96;
  for(let i=0;i<g.pins.length;i++){
    const p=g.pins[i];
    if(!g.gutter&&collide(b,p,.68))p.fell=true;
    for(const q of g.pins.slice(0,i))if(collide(p,q,.8))p.fell=q.fell=true;
    if(p.fell){move(p,dt,380);p.spin=(p.spin||0)+dt*9;}
  }
  if(b.y< -310||g.time>3.1)score(g);
}
function draw(c,g){
  box(c,0,0,800,520,shade(c,0,520,'#401f31','#0b1831','#153245'));
  // Project the lane and the ball path with a common vanishing point.
  const scale=y=>.92+y*.00196,screen=y=>86+y*.44;
  const project=(x,y)=>400+(x-400)*scale(y);
  for(let i=0;i<25;i++){
    const y=screen(31*i),w=104*scale(31*i);
    box(c,400-w,y,2*w,16,'#0c1724');
  }
  c.save();c.beginPath();
  for(const y of [0,780])for(const k of y?[1,-1]:[-1,1])c.lineTo(project(400+k*83,y),screen(y));
  c.closePath();c.clip();wood(c,150,86,500,351,true);
  for(let i=-9;i<=9;i++)line(c,project(400+i*8.5,0),86,project(400+i*8.5,780),430,'#8c492455');
  for(let i=-3;i<=3;i++){
    const y=465+Math.abs(i)*18,x=project(400+i*18,y);
    for(const k of [-1,1])line(c,x,screen(y),x+5*k,screen(y)+10,'#87401d',3);
  }
  c.restore();
  for(const k of [-1,1]){
    for(const a of [85,104])line(c,project(400+k*a,0),86,project(400+k*a,780),430,a===85?'#ded2bd':'#ff8470',4);
    for(let j=0;j<4;j++)line(c,400+k*(140+j*16),84,400+k*(320+j*24),426,'#eb87572b',7);
  }
  label(c,'★   A N T I G O    L A N E S   ★',400,34,30,gold);
  line(c,14,63,786,63,'#ed7675',3);
  for(let j=0;j<2;j++)label(c,j?'02':'01',j?678:122,120,62,'#ffffff3d');
  for(const p of [...g.pins].sort((a,b)=>a.y-b.y)){
    if(p.y< -15||Math.abs(p.x-400)>112)continue;
    c.save();c.translate(project(p.x,p.y),screen(p.y));c.scale(scale(p.y),scale(p.y));
    if(p.fell)c.rotate(Math.sign(p.vx||1)*Math.min(1.55,p.spin));
    dot(c,2,1,9,'#0005');dot(c,0,-9,9,ivory);box(c,-4,-31,8,23,ivory,4);dot(c,0,-31,5.6,ivory);
    for(const y of [-24,-20])box(c,-4,y,8,2.6,'#c43039');
    c.restore();
  }
  if(!g.rolling&&!g.result){
    c.setLineDash([8,8]);
    line(c,400,400,project(400+g.aim*.5,428),screen(428),'#1e3849aa',4);c.setLineDash([]);
    label(c,g.hook<0?'↶':g.hook>0?'↷':'↑',400,251,54,ink);
  }
  const b=g.ball;
  if(b.y>0){
    const x=project(b.x,b.y),y=screen(b.y),r=scale(b.y)*15;
    marble(c,x,y,r,'#2351a8');
    for(const [u,v] of [[-.23,0],[.2,-.07],[.08,.32]])dot(c,x+u*r,y+v*r,r*.11,'#061e45');
  }
  for(let i=0;i<10;i++){
    const x=10+i*78,f=g.board[i],active=i===g.board.length-Number(!g.board.at(-1)?.done&&!!g.board.length);
    box(c,x,437,75,78,active?gold:'#223d51',6);
    const col=active?ink:ivory;
    label(c,i+1,x+37,449,18,col);
    if(!f)continue;
    const marks=f.balls.map((a,j,b)=>a===10?'X':(j===1||j===2&&b[0]===10)&&b[j-1]!==10&&a+b[j-1]===10?'/':a||'–');
    label(c,marks.join(' '),x+37,472,22,col);
    label(c,f.total??'·',x+37,500,25,active?ink:mint);
  }
}
export const bowling={
  title:'Bowling',rules:'Bowl ten frames. Aim at a gap beside the head pin and set a hook for the final stretch. A strike adds your next two rolls, a spare adds one. Earn bonus rolls in the tenth. Score 100 to win.',
  init(){const g={aim:0,power:76,hook:0,pins:rack(),rolls:[],board:[],note:'Aim for the pocket'};ready(g);return g;},
  step,draw,
  input(g,key){
    if(g.rolling)return;
    if(key==='alt')g.hook=g.hook===1?-1:g.hook+1;
    if(key==='left'||key==='right')g.aim=clamp(g.aim+(key==='left'?-2:2),-101,101);
    if(key==='play'){
      g.rolling=true;g.ball.vy=-(310+g.power*3.8);
      g.ball.vx=-g.ball.vy*g.aim/588;
    }
  },
  point(g,x){if(!g.rolling)g.aim=clamp((x-400)/1.2,-101,101);},
  ui:g=>({phase:'Frame '+Math.min(10,g.board.length+(!g.board.length||g.board.at(-1).done?1:0))+' / 10',
    score:(g.board.findLast(f=>f.total!=null)?.total??0)+' pins',
    hint:g.note+' · Aim '+(g.aim?Math.abs(Math.round(g.aim))+(g.aim<0?' left':' right'):'center')+'. Target 100.',
    play:'Roll',alt:['Hook left','Straight','Hook right'][g.hook+1],locked:g.rolling})
};
