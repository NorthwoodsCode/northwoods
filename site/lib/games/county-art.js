import {box,dot,line,label,shade,wood,ivory,gold,red,blue,mint,ink,tau} from './art.js';

const {PI,sin,cos,floor}=Math;
const paint=['#ffbf38','#fc5141','#4dbae5','#7ac986'];
function oval(c,x,y,a,b,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fill();
}
function shape(c,color,...pts){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fill();
}
function flags(c,x,y,w,h){
  line(c,x,y,x+w,y,'#3c2f32',3);
  for(let i=0;i<w/28;i++)shape(c,[red,gold,mint,ivory][i%4],x+28*i,y,x+23+28*i,y,x+12+28*i,y+h);
}
function wheel(c,x,y,r){
  for(const k of [-1,1])line(c,x,y,x+k*r*.6,y+r*1.3,'#523541',7);
  for(let i=0;i<14;i++){
    const a=i*tau/14,b=a+tau/14,u=x+r*cos(a),v=y+r*sin(a);
    line(c,x,y,u,v,'#483448',2);
    line(c,u,v,x+r*cos(b),y+r*sin(b),'#482f44',4);
    box(c,u-7,v,14,9,paint[i%4],3);dot(c,u,v,3,ivory);
  }
  dot(c,x,y,r*.14,gold);dot(c,x,y,r*.08,red);
}
function crowd(c,y,n){
  for(let i=0;i<n;i++)for(let j=0;j<45;j++){
    const x=18*j+(i%2)*8,v=y+i*19+sin(j*3.7+i)*4;
    box(c,x-8,v,16,22,paint[(i*7+j*3+j*i)%4],6);
    dot(c,x,v-2,6,['#cb8663','#edb086','#88503a'][(i+j)%3]);
    box(c,x-7,v-9,14,6,ink,3);
  }
}
function midway(c,y){
  box(c,0,0,800,y,shade(c,0,y,'#232444','#aa4c69','#ffa46c'));
  dot(c,618,y-89,51,'#ffda92');
  for(let i=0;i<46;i++)dot(c,i*57%800,i*117%135,i%3===0?1.6:.8,'#ffe4b9');
  wheel(c,120,y-87,71);
  for(let j=0;j<3;j++){
    const x=350+j*180;
    for(let i=0;i<7;i++)shape(c,i%2?ivory:'#bd3238',x,y-90,x-84+i*24,y-32,x-60+i*24,y-32);
    box(c,x-80,y-32,160,32,'#673840');
    flags(c,x-80,y-32,160,14);
  }
}
function hoop(c,x,y,r,col){
  c.strokeStyle=col;c.lineWidth=7;c.beginPath();c.ellipse(x,y,r,r*.42,0,0,tau);c.stroke();
}
export function drawRings(c,g,target){
  midway(c,211);
  box(c,21,80,758,345,shade(c,80,340,'#20253ed4','#133133'),16);
  for(let i=0;i<20;i++){
    box(c,i*40,0,40,38,i%2?'#ac2e30':ivory);
    dot(c,i*40+20,37,20,i%2?'#d34943':'#ffedb9');
    dot(c,i*40+20,59,4,'#fff0ac');
  }
  box(c,228,67,344,53,'#573025',13);
  const offset=g.wind;
  label(c,'WIND',340,94,23,gold);
  line(c,439,94,439+offset,94,ivory,4);
  const u=439+offset;
  shape(c,ivory,u,94,u-Math.sign(offset)*11,85,u-Math.sign(offset)*11,103);
  for(const [i,p] of g.bottles.entries()){
    const {x,y}=p;
    if(!(i%5))wood(c,28,y+53,744,29);
    const col=['#248d76','#ed6558','#4586b2'][i%3];
    oval(c,x,y+52,27,7,'#09142277');
    box(c,x-9,y,18,44,col,4);box(c,x-23,y+19,46,38,col,10);
    box(c,x-23,y+31,46,16,ivory);box(c,x-13,y-5,26,9,gold,4);
    dot(c,x,y+39,6,col);box(c,x-16,y+23,5,27,'#ffffff55',3);
    if(p.ring)hoop(c,x,y+8,29,gold);
  }
  box(c,0,427,800,93,'#792d2f');flags(c,0,427,800,20);
  label(c,g.last||'MIDWAY  ★  BOTTLE BOOTH',400,484,27,ivory);
  if(g.shot){
    const t=g.shot.t/.8;
    hoop(c,400+(target.x-400)*t+offset*t*t,500+(target.y-500)*t-480*t*(1-t),45-16*t,gold);
  }else if(!g.result){
    hoop(c,target.x,target.y,30,'#7cfcde');dot(c,target.x,target.y,4,ivory);
  }
}

function derbyCar(c,p){
  const color=p.hull?paint[p.id]:'#645658';
  c.save();c.translate(p.x,p.y);c.rotate(p.heading);
  box(c,-36,-20,75,47,'#24161a88',12);
  for(const z of [-1,1]){
    for(const x of [-24,12])box(c,x,z*21-5,18,10,'#17141a',3);
    box(c,z*34-3,-17,6,34,'#a19b8f',2);
  }
  box(c,-34,-21,68,42,p.flash&&!p.reduce?ivory:color,9);
  box(c,-24,-16,43,32,ink,6);box(c,-15,-16,24,32,color,3);
  for(const z of [-1,1]){
    box(c,29,z*12-4,6,8,ivory,2);
    box(c,-35,z*12-4,5,8,'#ac2428',2);
    line(c,11,z*13,17,z*9,'#97bccd',3);
  }
  if(!p.id)shape(c,ivory,56,0,41,-10,41,10);
  c.restore();
  dot(c,p.x-2,p.y,12,ink);
  label(c,p.hull?p.id+1:'×',p.x-2,p.y,19,ivory);
  box(c,p.x-30,p.y-40,60,8,ink,4);
  if(p.hull)box(c,p.x-28,p.y-38,.56*p.hull,4,p.hull>32?mint:red,2);
}
export function drawDerby(c,g){
  box(c,0,0,800,520,'#202330');
  crowd(c,9,3);
  box(c,200,11,400,45,ink,7);
  label(c,'★  MARATHON  •  MOTOR ARENA  ★',400,34,23,gold);
  box(c,15,67,770,443,shade(c,67,443,'#885034','#b87748','#834629'),24);
  for(let i=0;i<500;i++)box(c,24+i*653%753,80+(i*97)%410,3+i%6,3,'#49291938');
  for(let r=95;r<140;r+=13)hoop(c,400,280,r,'#502b2950');
  for(let i=0;i<24;i++)for(const y of [70,500])box(c,16+i*32,y,31,13,i%2?ivory:'#dc4243',3);
  for(let i=0;i<14;i++)for(const x of [14,772])box(c,x,81+i*30,14,29,i%2?ivory:'#dc4243',3);
  for(const p of g.cars)derbyCar(c,{...p,reduce:g.reduce});
}
function tire(c,x,y,r,spin){
  dot(c,x,y,r,ink);
  for(let i=0;i<16;i++){
    const a=i*tau/16+spin;
    line(c,x+.89*r*cos(a),y+.89*r*sin(a),x+r*cos(a),y+r*sin(a),'#080f1c',r*.24);
  }
  dot(c,x,y,.63*r,'#f4ba4c');dot(c,x,y,.46*r,'#aa6130');dot(c,x,y,.22*r,'#f5ca60');
}
export function drawPull(c,g){
  midway(c,227);crowd(c,199,4);
  box(c,0,253,800,267,shade(c,253,267,'#65351f','#cf8749','#684029'));
  box(c,0,257,800,17,'#563026');box(c,0,266,800,6,ivory);
  for(let i=0;i<72;i++)box(c,(i*83-g.metres*17+2400)%810-10,286+((i*49)%151),27,3,'#582b244f');
  for(let i=0;i<=100;i+=5){
    const x=575+17*(i-g.metres);
    if(x< -50||x>850)continue;
    box(c,x-2,246,4,61,ivory);
    box(c,x-31,227,62,30,i===85?'#1f684b':ink,5);
    label(c,i+' m',x,243,18,ivory);
  }
  // Hitch, rails, moving weight and a steel skid.
  line(c,315,365,430,354,ink,10);
  box(c,43,325,287,31,'#ab3735',7);
  box(c,204,354,132,34,'#402732');box(c,190,383,158,9,ink);
  const ballast=59+g.metres*1.55;
  box(c,ballast,277,107,48,'#26374b',6);
  label(c,'IRON',ballast+53,300,21,gold);
  for(const x of [85,152])tire(c,x,365,29,g.metres*.7);
  box(c,390,297,225,55,'#063c38',10);
  box(c,392,242,96,89,'#73b4ba',7);
  box(c,378,231,127,16,'#145748',5);
  for(const x of [392,474])box(c,x,241,11,75,ink);
  dot(c,447,264,13,ink);box(c,431,275,31,25,ink,6);
  box(c,543,215,10,67,ink);box(c,540,213,22,10,ink,3);
  box(c,468,273,158,59,'#238767',9);
  box(c,477,284,144,9,gold);
  for(let i=0;i<5;i++)box(c,582+7*i,298,4,24,ink);
  tire(c,422,337,61,g.metres*.36);tire(c,579,367,32,g.metres*.67);
  box(c,33,432,734,68,ink,12);
  label(c,'RPM',88,467,24,ivory);
  for(const [a,b,col] of [[0,.53,'#477090'],[.53,.84,mint],[.84,1,red]])box(c,145+a*550,454,(b-a)*550,27,col);
  box(c,141+550*g.rpm,443,8,49,ivory,4);
  label(c,'M'+g.gear,730,467,24,gold);
}
function sled(c,x,y,color,lean){
  c.save();c.translate(x,y);c.rotate(lean);
  oval(c,3,7,24,38,'#20395e49');
  box(c,-10,0,20,33,ink,4);
  for(const k of [-1,1]){
    box(c,k*22-3,-36,6,44,ink,3);
    line(c,k*22,-12,0,-4,'#697787',6);
  }
  box(c,-17,-32,34,59,color,11);
  box(c,-13,-30,26,6,ivory,3);box(c,-14,-20,28,10,ink,4);
  box(c,-11,-3,22,23,ink,8);
  dot(c,0,-3,13,color);dot(c,0,-5,9,ink);box(c,-8,-11,16,4,ivory,2);
  c.restore();
}
export function drawRally(c,g,finish){
  box(c,0,0,800,520,shade(c,0,520,'#7194ad','#c3e5ec'));
  for(let i=0;i<5;i++){
    const y=(i*131+g.metres*3)%655-125;
    for(const k of [-1,1]){
      const x=400+328*k;
      shape(c,'#215260',x-60,y+40,x,y-83,x+60,y+40);
      shape(c,'#e6f7fa',x-42,y,x,y-87,x+42,y,x,y-25);
    }
  }
  box(c,114,0,572,520,'#e1f2f7');
  for(let i=0;i<15;i++){
    const x=143+i*36;
    line(c,x,0,x,520,'#79a1be29',i%3?5:14);
  }
  const yAt=m=>399+(g.metres-m)*3;
  for(let i=0;i<26;i++)for(const x of [111,679])box(c,x,(i*22+g.metres*3)%572-30,10,16,i%2?ink:gold);
  for(const p of g.gates){
    const y=yAt(p.at);
    if(y< -10||y>575)continue;
    const col=p.hit===false?red:'#168975';
    line(c,p.x-94,y,p.x+94,y,col,6);
    for(const k of [-1,1]){
      const x=p.x+k*94;
      line(c,x,y,x,y-51,ink,5);
      shape(c,'#c43632',x,y-51,x+32*k,y-39,x,y-27);
    }
  }
  const next=g.gates.find(p=>p.at>g.metres);
  if(next&&yAt(next.at)<0)shape(c,ink,next.x,12,next.x-17,35,next.x+17,35);
  for(let i=0;i<28;i++)for(let j=0;j<2;j++)box(c,120+i*20,yAt(finish)+j*20,20,20,(i+j)%2?ivory:ink);
  for(const [i,m] of g.rivals.entries()){
    const y=yAt(m),x=400+(i?185:-185)+46*sin(m*.037);
    if(y< -50||y>580)continue;
    sled(c,x,y,i?'#1885ba':'#e95545',.12*cos(m*.037));
    label(c,i?'CAL':'JO',x,y-52,18,ink);
  }
  sled(c,g.x,399,paint[0],g.vx*.00093);
  box(c,210,455,380,42,ink,17);
  label(c,(g.time?g.time.toFixed(1)+' s   •   '+floor(g.speed*2.237)+' mph':'LAKE WAUSAU   ★   540 m'),400,476,22,ivory);
}
