import {pockets,colorOf,symbols,cardLabel,handTotal} from './casino.js';

const {PI,sin,cos,min,max}=Math,turn=PI*2;
const brass='#e5b46a',ivory='#fff0be',ink='#0e1520',red='#b92641',jade='#03715d';
function brushes(g){
  function fill(path,paint,edge,size=1){
    if(paint){g.fillStyle=paint;g.fill(path);}
    if(edge){g.strokeStyle=edge;g.lineWidth=size;g.stroke(path);}
  }
  function path(d,...args){fill(new Path2D(d),...args);}
  function rect(x,y,w,h,r,...args){
    const p=new Path2D();p.roundRect(x,y,w,h,r);fill(p,...args);
  }
  function oval(x,y,w,h,...args){
    const p=new Path2D();p.ellipse(x,y,w,h,0,0,turn);fill(p,...args);
  }
  function grad(x,y,u,v,...colors){
    const b=g.createLinearGradient(x,y,u,v);
    colors.forEach((col,i)=>b.addColorStop(i/(colors.length-1),col));return b;
  }
  function light(x,y,r,col){
    const b=g.createRadialGradient(x,y,0,x,y,r);
    b.addColorStop(0,col);b.addColorStop(1,col.slice(0,7)+'00');
    oval(x,y,r,r,b);
  }
  function type(label,x,y,size,color,font='Georgia,serif'){
    g.fillStyle=color;g.font='bold '+size+'px '+font;
    g.textAlign='center';g.textBaseline='middle';g.fillText(label,x,y);
  }
  function star(x,y,r,col){
    g.save();g.translate(x,y);g.scale(r,r);
    path('M0 -1 Q.06 -.07 .78 0 Q.06 .07 0 1 Q-.06 .07 -.78 0 Q-.06 -.07 0 -1',col);
    g.restore();
  }
  return {g,rect,oval,grad,path,light,type,star};
}

// A fixed backdrop keeps the window mullions, brass trim and distant
// machines out of the animation loop. Coordinates are in CSS pixels.
function hall(b,w,h,portrait){
  const {g,rect,oval,path,grad,light,type}=b;
  const unit=h/520,span=w/unit;
  g.save();g.scale(unit,unit);
  rect(0,0,span,520,0,grad(0,0,0,520,'#100e20','#401929','#1d1825'));
  const center=span*(portrait?.72:.73);
  g.save();g.translate(center,0);
  rect(-211,-5,422,320,0,grad(0,0,0,300,'#062242','#107071','#647ca3'));
  for(let i=0;i<150;i++){
    const x=-210+i*2.8,y=54+31*sin(i*.052)+27*cos(i*.08);
    rect(x,0,3,y+85,0,grad(x,0,x,y+85,'#5c56ba00','#43ffbc55','#73ffee00'));
    if(i%2)oval(x,3+(i*37%160),.82,.82,'#ffffffaa');
  }
  light(108,74,78,'#ffe5a051');oval(108,74,19,19,'#ffefd0');
  for(let i=0;i<29;i++){
    const x=-212+i*15;
    g.save();g.translate(x,290);g.scale(1,.6+(i*11%19)/19);
    path('M0 -112 L24 -62 14 -62 31 -30 20 -30 40 9 -40 9 -19 -30 -31 -30 -13 -62 -24 -62Z',i%2?'#102035':'#142b40');
    g.restore();
  }
  for(let i=-2;i<=2;i++){
    rect(i*102-4,0,8,292,0,'#251728');rect(i*102,0,1.5,292,0,brass);
  }
  rect(-212,142,424,6,0,'#251728');rect(-212,146,424,1,0,brass);
  for(const k of [-1,1]){
    g.save();g.scale(k,1);
    for(let i=0;i<5;i++){
      g.save();g.translate(i*14,0);
      path('M105 0 Q133 108 198 148 Q149 206 149 317 H214 V0Z',grad(145,30,204,0,'#48122d','#8a2341','#260f26'));
      path('M105 0 Q133 108 198 148 Q149 206 149 317',null,'#e5ac6688',2);
      g.restore();
    }
    rect(203,0,17,312,0,grad(203,0,220,0,'#593525','#dfb66a','#38272c'));
    g.restore();
  }
  g.restore();
  rect(0,268,span,252,0,grad(0,268,0,520,'#211123','#6e233b','#190f20'));
  for(let x=-400;x<span+400;x+=66){
    const p=new Path2D();p.moveTo(x,270);p.lineTo(x+140,520);p.moveTo(x,270);p.lineTo(x-140,520);
    g.strokeStyle='#eec07538';g.lineWidth=1.25;g.stroke(p);
  }
  for(let i=-1;i<span/119+1;i++){
    const x=i*119+18;
    if(Math.abs(x-center)<209)continue;
    g.save();g.translate(x,126);
    const col=i%2?'#ac3046':'#116465';
    rect(-54,-46,108,213,11,'#111521','#956844',2);
    rect(-50,-40,100,34,9,col,brass,1.5);
    type(i%2?'7 7 7':'★  ★  ★',0,-21,23,ivory);
    rect(-45,3,90,58,6,'#65344b',brass);
    for(let j=-1;j<=1;j++){
      rect(j*27-12,9,24,46,3,'#f7d697');
      type(symbols[(i+9+j)%7],j*27,34,20,'#8f1c2c');
    }
    rect(-45,71,90,12,3,col);
    for(let k=0;k<7;k++)oval(k*12-36,77,3,3,ivory);
    rect(-40,94,80,61,6,col);type('✦',0,123,44,brass);
    g.restore();
  }
  rect(0,0,span,520,0,grad(0,0,0,480,'#05092319','#08061571','#09061738'));
  // Suspended, stepped glass chandeliers.
  for(let i=0;i<span/370;i++){
    const x=span*.084+370*i;
    if(Math.abs(x-center)<80)continue;
    light(x,45,111,'#ffb03d87');
    for(let j=-8;j<=8;j++){
      const y=82-6*Math.abs(j);
      rect(x+j*6-2,-8,4,y,2,'#ffd37cbd');
      oval(x+j*6,y-1,2.3,5,ivory);
    }
    for(const k of [9,24,42])rect(x-58+k*.54,k,116-k*1.08,4,1,'#d39b56');
  }
  g.restore();
}

// Megan is drawn in a 400-unit standing pose. Each forearm pivots at the
// elbow and the torso leans with her cheer while the planted foot stays put.
function megan(b,x,y,height,t){
  const {g,oval,rect,path,grad,star}=b;
  const scale=height/400,skin='#edab7f',shade='#bd664b',hair='#46212b',gold='#ffda76';
  const wave=sin(t*4.2),bounce=4*wave;
  g.save();g.translate(x,y);g.scale(scale,scale);
  g.lineCap='round';g.lineJoin='round';
  oval(3,397,60,7,'#0705128c');
  const silk=grad(-39,0,40,0,'#620c34','#d61944','#fa5663','#bc123a','#480d30');
  // Fitted velvet jumpsuit, flared hems and heels.
  path('M-28 183 Q-39 211 -21 278 L-33 378 Q-11 386 3 379 L1 281 10 204 Z',silk,'#540e29',2);
  path('M-27 380 L-31 389 -48 395 Q-48 400 -19 397 L-9 391 -8 398 -5 398 -6 380Z',ink);
  path('M-29 203 Q-18 248 -12 286 L-27 371',null,'#ff8e8988',3);
  path('M-6 192 L19 282 35 383 Q56 388 73 375 L42 279 Q46 205 28 183Z',silk,'#540e29',2);
  path('M40 382 L44 398 47 398 48 388 Q56 400 74 397 Q77 395 65 389 L59 380Z',ink);
  path('M9 213 L28 282 46 373',null,'#ff9c8688',3);
  g.translate(0,bounce);g.rotate(.024*wave);
  path('M-15 13 Q-55 12 -46 70 Q-61 108 -29 129 Q-48 111 -19 82 L25 108 Q56 77 36 41 Q42 3 -15 13',hair);
  path('M-22 16 Q-59 9 -55 57 Q-50 81 -74 84 Q-43 96 -37 69 L-25 28',grad(-58,0,-28,0,hair,'#ab5434',hair));
  for(const k of [-1,1]){
    g.save();g.scale(k,1);g.translate(30,104);g.rotate(k*.09*wave-.08);
    path('M-5 -8 Q12 -10 47 -38 Q56 -40 59 -30 Q37 2 5 14Z',skin,shade,1.4);
    g.translate(51,-31);g.rotate(.24*wave*k+.19);
    path('M-6 1 Q-13 -19 -6 -54 L3 -55 Q13 -24 8 1 Q4 10 -6 6Z',skin);
    path('M-6 -49 Q-20 -64 -16 -68 Q-13 -70 -9 -64 L-11 -79 Q-9 -83 -6 -78 L-3 -68 -3 -84 Q0 -88 2 -83 L3 -69 6 -81 Q9 -84 10 -79 L8 -64 13 -73 Q16 -75 16 -70 Q13 -57 4 -49Z',skin,shade,1.2);
    rect(-9,-52,16,5,2,gold,'#a16832');
    rect(-9,-45,16,2,1,gold);
    g.restore();
  }
  path('M-12 68 L-13 87 -32 98 1 144 32 97 12 87 12 68Z',skin);
  path('M-12 73 L11 70 12 83 -12 90Z',shade);
  path('M-26 91 L1 125 25 91 39 99 Q29 112 36 127 Q19 154 35 192 Q-3 222 -35 192 Q-19 155 -33 135 Q-41 123 -36 113 L-41 101Z',silk,'#7c1135',2);
  path('M-26 92 L1 125 25 92 M-16 91 Q0 116 16 91',null,gold,2);
  star(0,108,6,gold);
  for(let i=0;i<31;i++){
    const a=i*41%50-25,h=129+i*31%42;
    star(a,h,1.1+1.6*(1+sin(t*5+i)),ivory);
  }
  path('M-28 174 Q0 182 28 174 L30 182 Q0 190 -30 182Z',gold,'#844b32');
  rect(-9,174,18,14,3,'#302032',gold,2);star(0,181,6,gold);
  g.translate(0,48);g.rotate(-.12+.05*wave);
  oval(0,-5,34,40,hair);
  for(const k of [-1,1]){
    oval(28*k,7,6,9,skin);oval(31*k,19,5,8,null,gold,2);
  }
  path('M-27 -20 Q-33 9 -18 25 Q-2 45 16 26 Q34 9 27 -19 Q8 -43 -27 -20',grad(-32,0,28,0,'#ca7655','#ffc296','#f2a57b'));
  path('M-30 4 Q-41 -41 -3 -44 Q36 -48 31 2 Q15 -6 13 -26 Q6 -11 -30 -6Z',hair);
  path('M-29 -14 Q-9 -18 7 -36 Q-17 -33 -29 -14','#995035');
  for(const k of [-1,1]){
    g.save();g.scale(k,1);
    path('M6 -6 Q13 -13 21 -7 M6 4 Q12 -3 20 3 L23 0',null,hair,2.8);
    oval(18,10,6,3,'#da515967');
    g.restore();
  }
  path('M-11 13 Q0 17 12 12 Q0 37 -11 13','#7f1028');
  path('M-8 14 Q0 17 9 14 Q1 23 -8 14','#fff2e6');
  path('M0 3 L-2 9 1 9',null,shade,1.3);
  g.restore();
}

function wheel(b,x,y,r,c,t,mini=false){
  const {g,oval,grad,rect,type,light}=b;
  const metal=grad(-180,-80,100,150,'#91511c','#fce7a2','#b97829','#ffedb2','#754013');
  const rolling=c.table==='Roulette'&&c.duration;
  const number=mini?0:c.number; // Megan's little wheel always lands on green zero.
  const left=rolling?1-c.elapsed/c.duration:0;
  const u=turn/37;
  g.save();g.translate(x,y);g.scale(r/200,.79*r/200);
  oval(0,16,204,201,'#071114ab');
  oval(0,10,200,200,metal);
  oval(0,6,200,200,'#491325');
  oval(0,0,201,201,grad(-190,-100,180,80,'#331126','#9a4521','#5b1d19','#b25d26','#37182a'),metal,4);
  for(const rad of [196,189,170,165,121,114])oval(0,0,rad,rad,null,metal,rad===170?6:1.7);
  g.save();
  g.rotate(-pockets.indexOf(number)*u-2*turn*left**2);
  for(const [i,n] of pockets.entries()){
    const p=new Path2D();
    p.arc(0,0,161,-PI/2-u/2,-PI/2+u/2);
    p.arc(0,0,116,-PI/2+u/2,-PI/2-u/2,true);p.closePath();
    g.fillStyle=!n?'#0e9262':i%2?'#b81931':'#11131c';g.fill(p);
    g.strokeStyle='#f2c782';g.lineWidth=1.3;g.stroke(p);
    if(!mini)type(n,0,-146,14,'#fff4d8','Arial,sans-serif');
    oval(0,-178,2.3,2.3,brass);
    g.rotate(u);
  }
  g.restore();
  oval(0,0,133,133,null,brass,1.8);
  oval(0,0,109,109,grad(-104,-31,80,76,'#5b1a21','#ad4626','#68231d','#381122'),metal,6);
  for(let i=0;i<16;i++){
    g.rotate(turn/16);
    b.path('M0 -104 L6 -93 0 -64 -6 -93Z','#dc844347');
  }
  oval(0,0,86,86,null,metal,1.8);
  oval(0,0,57,57,metal);
  oval(0,0,51,51,ink);
  oval(0,0,46,46,null,brass);
  if(rolling){
    g.save();g.rotate(-t*4);
    for(let i=0;i<4;i++){
      rect(-4,-63,8,66,3,metal);
      oval(0,-65,9,9,ivory);g.rotate(PI/2);
    }
    oval(0,0,18,18,metal);g.restore();
  }else{
    const col=number===0?'#0b9168':colorOf(number)==='Red'?red:'#242632';
    oval(0,0,41,41,col);
    if(c.table==='Roulette'&&c.result)type(number,0,1,43,ivory);
    else b.star(0,0,33,ivory);
  }
  g.rotate(3*turn*left**2);
  const d=-124-min(1,left*4)*54;
  light(0,d,22,'#ffe69baf');
  oval(2,d+3,7,7,'#44172977');oval(0,d,7,7,'#f7cd96');oval(-1,d-2,5,5,'white');
  g.restore();
}
function chips(b,x,y,r,count,col){
  const {g,oval}=b;
  g.save();g.translate(x,y);g.scale(r,r*.44);
  oval(.12,.31,1.21,1,'#00111b77');
  for(let i=0;i<count;i++){
    oval(0,0,1,1,col,'#211832',.07);
    g.setLineDash([.37,.415]);oval(0,.01,.93,.93,'',ivory,.14);g.setLineDash([]);
    g.translate(0,-.27);
  }
  oval(0,.26,.68,.68,null,brass,.06);
  b.star(0,.26,.52,ivory);g.restore();
}
function cards(b,x,y,r,c,playing){
  const {g,rect,type,grad}=b;
  g.save();g.translate(x,y);g.scale(r/212,r/212);
  const h=c.cards;
  for(const dealer of [true,false]){
    const row=h?h[dealer?'dealer':'player']:[null,null];
    const down=dealer&&playing,space=min(105,316/(row.length-1)),base=dealer?-110:54;
    const label=dealer?'DEALER':'TIMBER';
    type(label+(!h?'':down?'  ·  ?':'  ·  '+handTotal(row)),0,base-74,15,ivory,'Manrope,sans-serif');
    for(const [i,n] of row.entries()){
      const x=(i-(row.length-1)/2)*space;
      g.save();g.translate(x,base);
      rect(-40,-51,88,117,8,'#00000059');
      rect(-44,-58,88,116,8,grad(0,-58,0,58,'#fff','#f4e2c2'));
      if(n==null||down&&i===1){
        rect(-40,-54,80,108,5,'#812443');
        for(let j=-3;j<=3;j++)for(let k=-2;k<=2;k++)b.star(k*15,j*14,7,'#facc847d');
        rect(-36,-50,72,100,4,null,brass,1.5);
        b.oval(0,0,26,26,'#48132b',brass,2);
        b.star(0,0,21,ivory);
      }else{
        const text=cardLabel(n),suit=text.at(-1),paint='♥♦'.includes(suit)?red:ink;
        type(text.slice(0,-1),-29,-39,21,paint);
        type(suit,-29,-16,17,paint);type(suit,3,1,42,paint);
        g.rotate(PI);type(text.slice(0,-1),-29,-39,21,paint);
      }
      g.restore();
    }
  }
  g.restore();
}
function slots(b,x,y,r,c,t){
  const {g,rect,type,grad,oval}=b;
  g.save();g.translate(x,y);g.scale(r/214,r/214);
  const metal=grad(-120,-116,50,136,'#ad5b28','#fff7b3','#ca772b','#ffdb87','#a45c25');
  rect(-219,-117,438,258,27,'#300f24',metal,8);
  rect(-195,-108,390,228,23,'#9d203d',brass,2);
  rect(-180,-91,360,179,14,ink,metal,5);
  rect(-145,-155,290,60,25,'#591936',metal,6);
  type('Northern Sevens',0,-125,29,ivory);
  type('★   7  7  7   ★',0,106,19,ivory);
  for(const k of [-1,1])for(let i=0;i<9;i++)oval(205*k,i*24-90,5,5,(i+Math.floor(t*10))%3?'#ffda79':'#fff9d2');
  for(const [i,n] of c.reels.entries()){
    g.save();g.translate(116*(i-1),0);
    rect(-54,-79,108,157,6,grad(0,-78,0,78,'#856b57','#ffebcc','#ffffff','#ffe7c5','#917565'));
    const box=new Path2D();box.rect(-54,-79,108,157);g.clip(box);
    const offset=c.duration?14*max(0,1-c.elapsed/(1.02+i*.315))**2:0;
    for(let j=-1;j<=1;j++){
      const k=(n+Math.floor(offset)+j+symbols.length)%symbols.length;
      type(symbols[k],0,(j-offset%1)*100,92,[red,'#c37d23',ink,red,red,ink,'#75235c'][k]);
    }
    g.restore();
  }
  g.restore();
}

let background;
export function clearClub(canvas){
  background=null;
  canvas.width=canvas.height=0;
}
export function drawClub(canvas,c,playing,reduce){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
  const scale=min(2,window.devicePixelRatio||1,2100/w);
  if(!background||background.w!==w||background.h!==h||background.scale!==scale||background.portrait!==portrait){
    const scene=document.createElement('canvas');
    canvas.width=scene.width=Math.round(w*scale);canvas.height=scene.height=Math.round(h*scale);
    const ctx=scene.getContext('2d');ctx.scale(scale,scale);
    hall(brushes(ctx),w,h,portrait);
    background={w,h,scale,portrait,scene};
  }
  const g=canvas.getContext('2d');
  g.drawImage(background.scene,0,0);
  g.save();g.scale(scale,scale);
  const b=brushes(g),{oval,grad,star}=b;
  const t=reduce?0:c.time;
  const x=w*(portrait?.407:.326),y=h*(portrait?.683:.525);
  const radius=min(w*(portrait?.393:.277),h*(portrait?.347:.535));
  const actorX=w*(portrait?.745:.763),actorH=min(h*(portrait?.57:.738),w*(portrait?.89:.49));
  const actorY=h*.083;
  if(portrait)megan(b,actorX,actorY,actorH,t);
  // Polished rail with a baize inlay, extending across the foreground.
  const wide=max(radius*1.44,w*(portrait?.87:.43)),deep=max(radius*1.01,h*(portrait?.396:.51));
  oval(x,y+deep*.26,wide,deep,'#240e21');
  oval(x,y+deep*.12,wide,deep,'#7a3825',brass,3);
  oval(x,y+deep*.025,wide,deep,grad(x-wide,0,x+wide,0,'#271625','#934224','#381625'),brass,3);
  oval(x,y,wide*.95,deep*.94,grad(0,y-deep,0,y+deep,'#073e38','#107556','#033835'),brass,3);
  oval(x,y,wide*.905,deep*.868,null,'#fed0848c',1.6);
  if(c.table==='Roulette')wheel(b,x,y,radius,c,t);
  else{
    if(c.table==='Slots')slots(b,x,y,radius,c,t);
    else if(c.table==='Blackjack')cards(b,x,y,radius,c,playing);
    wheel(b,w*(portrait?.885:.623),h*(portrait?.39:.44),radius*.25,c,t,true);
  }
  if(!portrait)megan(b,actorX,actorY,actorH,t);
  const chipsX=w*(portrait?.829:.593),chipsY=h*(portrait?.878:.714);
  const unit=radius*.083;
  for(const [dx,dy,n,color] of [[0,-1,15,red],[-1.7,0,9,'#214f90'],[1.6,.6,11,'#111a25'],[-.4,1,5,jade]]){
    chips(b,chipsX+dx*unit,chipsY+dy*unit,unit,n,color);
  }
  // Her own payout repeats at the roulette table regardless of the player's bet.
  const age=t-c.cheer,phase=reduce?.42:(age%3.7)/3.7;
  for(let i=0;i<30;i++){
    const u=(phase+i*.431)%1;
    const a=actorX+actorH*((i%2?1:-1)*(.13+.22*u+.056*sin(9*i)));
    const v=actorY+actorH*(.525-1.69*u*(1-u)+.12*cos(i*4));
    g.globalAlpha=sin(PI*u);
    if(i%4===0)star(a,v,actorH*.033,ivory);
    else oval(a,v,actorH*.016*(.22+Math.abs(cos(i+t*4))),actorH*.017,'#ffd461','#ffef9c',1);
  }
  g.restore();
}
