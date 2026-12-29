import {clamp,collide,disc,distance,finish,move,rails} from './table.js';
import {box,dot,ivory,label,line,marble,shade,gold,mint} from './art.js';

const r=11,holes=[48,400,752].flatMap(x=>[84,436].map(y=>({x,y})));
const group=n=>n===8?'Eight':n>8?'Stripes':'Solids';
function legal(g,id){
  if(!g.team)return id!==8;
  const side=g.team[g.side];
  return id===8?!g.balls.some(p=>group(p.id)===side):group(id)===side;
}
function rack(){
  const balls=[],order=[1,9,2,3,8,10,12,6,11,4,5,13,7,14,15];
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++)balls.push(disc(540+i*19.14,260+(j-i/2)*22.08,r,order.shift()));
  return {cue:disc(218,260,r,0),balls,angle:0,power:90,side:0,shots:0,wait:0,note:'Break the rack'};
}
// Aim through the contact point behind an object ball. Reject blocked
// approaches, then prefer short, shallow cuts with an open pocket.
function aim(g){
  const {cue,balls}=g;
  let best=Infinity,angle=0;
  function blocked(a,b,p){
    const u=b.x-a.x,v=b.y-a.y;
    return balls.some(q=>{
      if(q===p)return false;
      const t=clamp(((q.x-a.x)*u+(q.y-a.y)*v)/(u*u+v*v));
      return Math.hypot(a.x+u*t-q.x,a.y+v*t-q.y)<2*r;
    });
  }
  for(const p of balls.filter(p=>legal(g,p.id))){
    for(const h of [...holes,null]){
      const d=h?distance(p,h):1,u=h?(h.x-p.x)/d:0,v=h?(h.y-p.y)/d:0;
      const ghost={x:p.x-u*r*2,y:p.y-v*r*2};
      const a=Math.atan2(ghost.y-cue.y,ghost.x-cue.x);
      const cut=u*Math.cos(a)+v*Math.sin(a);
      if(h&&(cut<.32||blocked(p,h,p)))continue;
      const cost=distance(cue,ghost)+d+(h?300*(1-cut):1500)+(blocked(cue,ghost,p)?3000:0);
      if(cost<best){best=cost;angle=a;}
    }
  }
  return angle;
}
function shoot(g){
  const speed=320+g.power*11;
  g.cue.vx=Math.cos(g.angle)*speed;g.cue.vy=Math.sin(g.angle)*speed;
  g.shot={first:null,sunk:[],scratch:false};
  g.shots++;
}
function settle(g){
  const {first,sunk,scratch}=g.shot;
  g.shot=null;
  const foul=scratch||!first?.legal;
  if(sunk.includes(8)){
    const clean=!foul&&first.id===8;
    const won=clean!==!!g.side;
    finish(g,won,won?8:g.team?7-g.balls.filter(p=>group(p.id)===g.team[0]).length:0,
      (clean?'Eight down':'Illegal eight')+' · '+g.shots+' shots');
    return;
  }
  if(!g.team&&sunk.length&&!foul){
    g.team=['Solids','Stripes'];
    if(group(sunk[0])!==g.team[g.side])g.team.reverse();
  }
  if(foul||!sunk.some(n=>group(n)===g.team[g.side]))g.side=1-g.side;
  if(foul){
    // House rule: a foul resets the cue ball to the first free head spot.
    for(let i=0;i<=30;i++){
      const p=disc(218-24*Math.floor(i/11),260+(i%11-5)*24,r,0);
      if(!i)p.y=260;
      if(g.balls.every(q=>distance(p,q)>2*r)){g.cue=p;break;}
    }
  }
  g.note=foul?(scratch?'Scratch':'Foul')+' · Cue reset':sunk.length?'Pocketed '+sunk.join(', '):'Miss';
  const target=g.balls.filter(p=>legal(g,p.id)).sort((a,b)=>distance(a,g.cue)-distance(b,g.cue))[0];
  g.angle=g.side||!target?aim(g):Math.atan2(target.y-g.cue.y,target.x-g.cue.x);
  g.power=g.side?56:62;g.wait=g.side?.85:0;
}
function step(g,dt){
  if(!g.shot){
    if(g.side&&(g.wait-=dt)<=0){
      g.angle+=(Math.random()-.5)*.058;shoot(g);
    }
    return;
  }
  const all=g.shot.scratch?[...g.balls]:[g.cue,...g.balls];
  let moving=false;
  for(const p of all){
    if(move(p,dt,225))moving=true;
    if(holes.some(h=>distance(p,h)<21)){
      if(!p.id)g.shot.scratch=true;
      else{g.shot.sunk.push(p.id);g.balls.splice(g.balls.indexOf(p),1);}
      p.potted=true;
    }else rails(p,48,84,704,352);
  }
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
    const a=all[i],b=all[j];
    if(!a.potted&&!b.potted&&collide(a,b)){
      if(!a.id&&!g.shot.first)g.shot.first={id:b.id,legal:legal(g,b.id)};
      moving=true;
    }
  }
  if(!moving)settle(g);
}
const colors=['#eeae12','#2273ce','#cd4040','#7d4eaa','#f88026','#158156','#ae3241','#181422'];
function ball(c,{x,y,id}){
  marble(c,x,y,r,id?colors[(id-1)%8]:ivory);
  if(!id)return;
  if(id>8)for(const k of [-1,1])line(c,x-6,y+k*7,x+6,y+k*7,ivory,3);
  dot(c,x,y,6.8,'#fff8df');label(c,id,x,y,12,'#141c25');
}
function draw(c,g){
  box(c,0,0,800,520,'#112429');
  box(c,13,51,774,422,shade(c,51,422,'#b76b35','#4a281d','#713619'),29);
  box(c,25,61,750,398,'#361f19',23);
  box(c,33,69,734,382,'#064334',18);
  box(c,48,84,704,352,shade(c,84,352,'#0d745d','#149472','#106453'));
  for(const h of holes){
    dot(c,h.x,h.y,24,'#725235');dot(c,h.x,h.y,20,'#041619');dot(c,h.x,h.y,16,'#04090c');
  }
  for(let i=1;i<8;i++)if(i!==4)for(const y of [60,460])dot(c,48+i*88,y,3,ivory);
  for(const x of [23,777])for(const y of [172,260,348])dot(c,x,y,3,ivory);
  line(c,218,84,218,436,'#fff2');dot(c,540,260,3,'#fffa');
  if(!g.shot&&!g.result){
    const {cue,angle}=g,dx=Math.cos(angle),dy=Math.sin(angle);
    c.save();c.beginPath();c.rect(48,84,704,352);c.clip();
    let t=805;
    for(const p of g.balls){
      const u=p.x-cue.x,v=p.y-cue.y,along=u*dx+v*dy,off=u*dy-v*dx;
      if(along>0&&Math.abs(off)<2*r)t=Math.min(t,along-Math.sqrt(4*r*r-off*off));
    }
    const x=cue.x+dx*t,y=cue.y+dy*t;
    c.setLineDash([7,8]);line(c,cue.x,cue.y,x,y,'#fff9');c.setLineDash([]);dot(c,x,y,r,'#fff6');
    c.restore();
    const start=17+g.power*.28;
    for(const [a,b,col,w] of [[0,150,'#ebbb7d',6],[90,150,'#762e1b',9],[0,5,mint,6]]){
      line(c,cue.x-(start+a)*dx,cue.y-(start+a)*dy,cue.x-(start+b)*dx,cue.y-(start+b)*dy,col,w);
    }
  }
  for(const p of g.balls)ball(c,p);
  if(!g.cue.potted)ball(c,g.cue);
  for(const i of [0,1]){
    const x=42+i*395;
    label(c,i?'JO LAM':'TIMBER',x,26,23,g.side===i?gold:ivory,'left');
    const start=g.team?.[i]==='Stripes'?9:g.team?1:1+i*8;
    for(let j=0;j<7;j++){
      const id=start+j,u=x+120+30*j;
      if(g.balls.some(p=>p.id===id))ball(c,{x:u,y:26,id});else dot(c,u,26,6,'#355154');
    }
  }
  label(c,'R U S T Y   M U S K Y     /     L A K E   W A U S A U',400,497,19,gold);
}
export const pool={
  title:'8-ball pool',rules:'Break first. The first legal pot assigns solids or stripes. Hit your group first and pot one to keep shooting. A miss passes the turn. A scratch or wrong first contact also resets the cue ball. Clear your group, then sink the eight in any pocket. An early eight or a scratch on the eight loses.',
  init:rack,step,draw,
  input(g,key,repeats=0){
    if(g.side||g.shot)return;
    if(key==='play')shoot(g);
    if(key==='alt')g.angle=aim(g);
    if(key==='left'||key==='right')g.angle+=(key==='left'?-1:1)*(.006+Math.min(15,repeats)*.004);
  },
  point(g,x,y){if(!g.side&&!g.shot)g.angle=Math.atan2(y-g.cue.y,x-g.cue.x);},
  ui:g=>({score:g.team?g.team[0]+' · '+g.balls.filter(p=>group(p.id)===g.team[0]).length+' left':'Open table',
    phase:g.shot?'In motion':g.side?'Jo Lam aims':legal(g,8)?'Shoot the eight':'Your shot',
    hint:g.note+' · Tap the cloth to aim. Use arrows for fine cuts.',play:'Shoot',alt:'Line up',locked:g.side||g.shot})
};
