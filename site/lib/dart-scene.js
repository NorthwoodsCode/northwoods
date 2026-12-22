import {seedStream} from './seed.js';
import {dartboard,lightBed} from './dartboard.js';
import {boardRadius} from './darts.js';

const {sin,cos,PI,min,max}=Math;
function oval(c,color,x,y,w,h=w){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill();
}
function rect(c,color,x,y,w,h){
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
function poly(c,color,...p){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fill();
}
function glow(c,x,y,r,color){
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,'transparent');oval(c,light,x,y,r);
}
function gradient(c,y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function plank(c,rand,x,y,w,h,outside){
  rect(c,outside?'#16514d':'#68371e',x,y,w,h);
  rect(c,'rgba(0,5,10,'+rand()*.32+')',x,y,w,h);
  for(let n=0;n<45;n++){
    const a=x+w*rand(),b=y+rand()*h;
    c.strokeStyle=n%3?'#080b142a':'#ffdaa318';c.lineWidth=rand()*2;c.beginPath();c.moveTo(a,b);
    c.bezierCurveTo(a+3,b-65,a-3,b-122,a,b-rand()*320);c.stroke();
  }
  rect(c,'#0d141aaa',x,y,3,h);rect(c,'#ffe8ac27',x+3,y,2,h);
  for(let i=0;i<2;i++){
    const b=y+h*rand();
    oval(c,'#00040823',x+w*.4,b,6,17);oval(c,'#00101955',x+w*.4,b,3,11);
  }
}
function pines(c,rand,w,h,day){
  rect(c,gradient(c,0,h*.6,day?'#4e98ae':'#081d38',day?'#fbe2a9':'#649caa'),0,0,w,h);
  const y=h*.59;
  for(let j=0;j<3;j++){
    const color=['#3e646f','#204357','#0c2733'][j];
    for(let x=-10;x<w+28;x+=6+rand()*12){
      const base=y-h*(.09-.036*j+.04*sin(x*11/w+j)),size=h*(.06+.17*rand());
      rect(c,color,x-14,base,32,y-base);
      for(let t=0;t<4;t++){
        const v=base-size+t*.21*size,u=(.1+t*.036)*size;
        poly(c,color,x,v,x+u,v+.39*size,x-u,v+.39*size);
      }
    }
  }
  rect(c,gradient(c,y,h*.41,'#86acbe','#244262'),0,y,w,h*.41);
  for(let i=0;i<w/2;i++)oval(c,'#e8feff3b',rand()*w,y+rand()*(h-y),rand()*70,rand()*2);
  for(let i=0;i<w*.8;i++)oval(c,'#e3f9ff85',rand()*w,rand()*y,rand()*1.6);
}
function bar(c,rand,w,h,u){
  // Backlit rows of amber, green and cobalt bottles and turned brass rails.
  for(let base=h*.38;base<h*1.05;base+=156*u){
    rect(c,gradient(c,base-135*u,135*u,'#190e0900','#b1692c','#ffcd74'),0,base-135*u,w,135*u);
    for(let a=9*u;a<w;a+=(28+rand()*18)*u){
      c.save();c.translate(a,base);c.scale(u,u);
      const ht=61+rand()*48,r=10+rand()*5;
      const coat=['#113933','#4f210f','#68401b','#152436','#291511'][Math.floor(rand()*5)];
      poly(c,coat,-r,0,-r,-ht*.65,-5,-ht*.77,-5,-ht,5,-ht,5,-ht*.77,r,-ht*.65,r,0);
      rect(c,'#bc8849',-6,-ht,12,6);rect(c,'#ffebbe57',-r+3,-ht*.63,2,ht*.53);
      rect(c,rand()<.5?'#c69c64':'#934232',-r+1,-ht*.46,r*2-2,ht*.29);
      oval(c,'#362218a8',0,-ht*.32,r*.46,ht*.09);
      c.restore();
    }
    rect(c,gradient(c,base,30*u,'#c99356','#462a19','#1e100e'),0,base,w,32*u);
  }
  rect(c,'#110c0a48',0,0,w,h);
}
function lamp(c,x,y,u){
  c.save();c.translate(x,y);c.scale(u,u);
  rect(c,'#18140f',-3,-340,6,350);
  rect(c,'#59422b',-10,-14,20,22);rect(c,'#d89347',-9,-8,18,2);
  glow(c,0,27,163,'#ffad4e9a');
  oval(c,'#fff0b7',0,23,15,20);
  poly(c,gradient(c,1,27,'#75502d','#44352d','#16191c'),-15,0,15,0,54,27,-54,27);
  rect(c,'#f4bc6d',-54,26,108,3);
  glow(c,0,33,60,'#ffdf89a8');c.restore();
}
function room(c,w,h,box,panel,venue,sky){
  const rand=seedStream(4147),out=!!venue.hut;
  const {cx,cy,r}=box,u=r/240;
  const edge=r*1.16;
  if(out)pines(c,rand,w,h,sky.day>.4);
  else{
    rect(c,'#170e0b',0,0,w,h);
    bar(c,rand,w,h,u);
  }
  const left=cx-edge,right=cx+edge;
  rect(c,'#080d11',left-4,0,edge*2+8,h);
  for(let i=0;i<9;i++)plank(c,rand,left+i*edge*2/9,0,edge*2/9,h,out);
  for(const x of [left,right-10*u]){
    rect(c,'#1a140e',x,0,10*u,h);rect(c,'#ffc78136',x+2*u,0,2*u,h);
    for(let j=0;j<h;j+=106*u)oval(c,'#aa8152',x+5*u,j+10,2*u);
  }
  const deck=cy+r*1.112;
  rect(c,gradient(c,deck,26*u,'#ca9656','#7b452c','#221613'),left-10,deck,right-left+20,26*u);
  if(out){
    for(let i=left-6;i<right+6;i+=6)oval(c,'#bbd2dc',i,deck,11,3+rand()*5*u);
  }
  if(panel.left>right){
    const mid=(panel.left+panel.right)/2;
    if(out){
      oval(c,'#fff2ca',mid,panel.top*.58,18*u);
      glow(c,mid,panel.top*.58,102*u,'#fecf885e');
    }else{
      lamp(c,mid,panel.top*.39-13*u,u*.87);
    }
  }
  if(!out){
    const counter=max(deck+28*u,h*.95);
    rect(c,gradient(c,counter,52*u,'#da8c41','#683922','#150e0b'),0,counter,w,54*u);
  }
  glow(c,cx,cy-r,2*r,out?'#fed18488':'#ffae4dbd');
  const vignette=c.createRadialGradient(w/2,h*.45,min(w,h)*.32,w/2,h*.5,Math.hypot(w,h)*.54);
  vignette.addColorStop(0,'#030c1100');vignette.addColorStop(1,'#00060dda');
  rect(c,vignette,0,0,w,h);
  c.save();c.shadowColor='#030304da';c.shadowOffsetY=10*u;c.shadowBlur=20*u;
  oval(c,'#25180f',cx,cy+5*u,r+7*u);c.restore();
  c.drawImage(dartboard(),cx-r,cy-r,2*r,2*r);
  // Small brass screws through the wooden backboard.
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=cx+i*r*1.075,y=cy+j*r*.91;
    oval(c,'#201916',x,y,5*u);oval(c,'#b4905c',x,y,3.2*u);rect(c,'#473326',x-2*u,y,4*u,u);
  }
}
function dart(c,p,side,index,flight=1){
  const left=1-flight,sgn=side?-1:1;
  c.save();c.translate(p.x+sgn*left*120,p.y+left*300-sin(PI*flight)*104);
  c.rotate((side?-2.25:-.9)+index*.19+left*.68);
  const scale=1+left*3.6;c.scale(scale,scale);
  const paint=side?'#37c7bf':'#ff993d',dark=side?'#126b70':'#a23817';
  c.shadowBlur=3;c.shadowOffsetY=4;c.shadowColor='#09030380';
  poly(c,'#d1d5c6',0,0,13,-1.35,13,1.35);
  rect(c,gradient(c,-3,6,'#473a2d','#fbeac3','#574735'),11,-2.9,23,5.8);
  for(let j=0;j<7;j++)rect(c,'#271e1ccc',13+j*3,-2.8,1,5.6);
  rect(c,'#302622',34,-1.6,23,3.2);rect(c,paint,35,-1.6,5,3);
  poly(c,dark,47,0,57,-10,70,-7,67,0,70,8,57,10);
  poly(c,paint,47,0,57,-10,70,-7,67,0);
  poly(c,'#ffedbf',58,-10,61,-9,56,0,53,0);
  rect(c,'#ffc586',48,-.65,20,1.3);
  c.restore();
}
function reticle(c,p,steady){
  c.save();c.translate(p.x,p.y);
  for(const [color,width] of [['#090b0fe3',3.8],[steady?'#75ffed':'#fff9ba',1.65]]){
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.arc(0,0,11,0,2*PI);c.stroke();
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(7,0);c.lineTo(16,0);c.stroke();c.rotate(PI/2);
    }
    oval(c,color,0,0,width);
  }
  c.restore();
}
export function dartScene(canvas,overlay,target,venue,sky){
  const c=canvas.getContext('2d'),top=overlay.getContext('2d');
  let width,height,ratio,box;
  return (d,p,reduce,suggestion)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=min(2,devicePixelRatio);
    const bounds=target.getBoundingClientRect();
    if(!w||!h||!bounds.width)return;
    if(width!==w||height!==h||ratio!==dpr||bounds.left!==box.left||bounds.top!==box.top||bounds.width!==box.width){
      width=w;height=h;ratio=dpr;
      canvas.width=overlay.width=w*dpr;canvas.height=overlay.height=h*dpr;
      c.scale(dpr,dpr);top.scale(dpr,dpr);
      const r=bounds.width/2;
      box={cx:bounds.left+r,cy:bounds.top+r,r,left:bounds.left,top:bounds.top,width:bounds.width};
      room(c,w,h,box,target.nextElementSibling.getBoundingClientRect(),venue,sky);
    }
    const u=box.r/boardRadius;
    top.clearRect(0,0,w,h);top.save();top.translate(box.cx,box.cy);top.scale(u,u);
    if(suggestion)lightBed(top,suggestion);
    d.throws.forEach((hit,i)=>dart(top,hit,d.side,i));
    if(d.phase==='flight')dart(top,d.shot,d.side,d.throws.length,reduce?1:d.age/.24);
    else if(!d.side&&d.phase==='aim')reticle(top,p,d.steady);
    top.restore();
  };
}
