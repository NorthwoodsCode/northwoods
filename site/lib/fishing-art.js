// The sky, snow shelf and lake bed are painted once per viewport. The rod,
// line, bobber and fish use the same coordinates as the playable cast.
const {sin,cos,PI,min,max}=Math;
function oval(c,color,x,y,w,h,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);c.fill();
}
function poly(c,color,...p){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fill();
}
function line(c,color,width,...p){
  c.lineWidth=width;c.strokeStyle=color;c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.stroke();
}
function shade(c,y,a,b,h){
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
}
function light(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  oval(c,g,x,y,r,r);
}
function shack(c,x,y,size,north){
  c.save();c.translate(x,y);c.scale(size,size);
  const paint=north?'#ba4326':'#17756b';
  oval(c,'#15365475',-8,0,78,6);
  poly(c,'#122e40',-62,-53,-17,-50,-17,1,-62,-5);
  poly(c,paint,-17,-51,21,-81,59,-52,59,1,-17,1);
  for(let i=-13;i<60;i+=7)line(c,'#0b253950',1.4,i,-51,i,0);
  line(c,'#552b23',4,-60,-7,-17,-2,60,-2);
  line(c,'#122536',8,-24,-61,-24,-98);
  line(c,'#142837',12,-24,-97,-24,-101);
  poly(c,'#234660',-70,-49,-28,-79,20,-85,-21,-48);
  poly(c,'#ddf4fa',-70,-49,-30,-84,22,-90,-21,-54);
  line(c,'#edf9fc',7,-22,-53,21,-87,65,-53);
  c.fillStyle='#302933';c.fillRect(24,-44,24,44);
  c.fillStyle='#704634';c.fillRect(26,-42,19,40);
  line(c,'#322528',2,35,-40,35,-4);
  oval(c,'#ffb55f',30,-18,2,2);
  c.fillStyle='#0b2331';c.fillRect(-12,-42,30,27);
  c.fillStyle='#ffd980';c.fillRect(-9,-39,24,21);
  line(c,'#ad5529',2,3,-41,3,-17);
  line(c,'#ad5529',2,-11,-28,17,-28);
  line(c,'#ddf5fb',4,-12,-15,18,-15);
  light(c,2,-28,49,'#ff972794');
  oval(c,'#ffbb5444',1,5,28,4);
  c.restore();
}
function landscape(c,w,h,y,u,night,north){
  let seed=735;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const x=w*.5;
  c.fillStyle=shade(c,0,night?'#10254f':'#357da2',night?'#6594b8':'#ffdda6',y*.81);c.fillRect(0,0,w,y);
  if(night){
    for(let i=0;i<w/6;i++)oval(c,'#f2fcffbf',rand()*w,rand()*y*.68,rand()+.25,.9);
    for(let i=0;i<w;i+=2){
      const v=y*(.38+.12*sin(i*5/w)+.06*cos(i*13/w)+.018*rand());
      c.fillStyle=shade(c,v,'#4effc654','#96ffbe00',-y*.35);c.fillRect(i,v,2,-y*.35);
    }
  }
  light(c,w*.68,y*.46,y*.52,night?'#68bdff91':'#ffbd6cdd');
  oval(c,'#fffae0',w*.68,y*.46,u*13,u*13);
  // Three wooded ridges recede into the morning haze.
  for(let j=0;j<3;j++){
    const color=['#486684','#254c68','#11354d'][j];
    for(let a=-12;a<w+16;a+=max(2,rand()*u*(2+j*4))){
      const edge=Math.abs((a-x)/x);
      const base=y*(.74+.05*j-.12*edge+.06*sin(a*11/w+j*4)+.02*cos(a*24/w));
      const ht=y*(.04+rand()*(.035+.055*j))*(.4+edge);
      c.fillStyle=color;c.fillRect(a-12,base,24,y-base);
      for(let b=0;b<3;b++){
        const v=base-ht+b*.29*ht,d=ht*(.12+.04*b);
        poly(c,color,a,v,a-d,v+ht*.49,a+d,v+ht*.49);
      }
    }
  }
  c.fillStyle=shade(c,y*.83,night?'#5483a7':'#aec7d0','#ceebfa',y*.17);c.fillRect(0,y*.83,w,y*.19);
  for(let i=0;i<w/4;i++)oval(c,i%3?'#ffffff63':'#2d6e9d3b',w*rand(),y*(.84+rand()*.15),u*rand()*32,u*rand()*1.3);
  shack(c,w*.165,y*.925,min(u*.98,w/850),north);
  // Flag and tip-up stand at the edge of the hole.
  const flag=x-55*u;
  line(c,'#152c3e',3*u,flag,y,flag,y-66*u);
  poly(c,'#ff4d28',flag,y-65*u,flag-29*u,y-62*u,flag-25*u,y-46*u,flag,y-49*u);
  line(c,'#ffe3a1',2*u,flag-5*u,y-64*u,flag-5*u,y-48*u);
  oval(c,'#ffb74e',flag,y-67*u,2.8*u,2.8*u);
  light(c,flag,y-67*u,15*u,'#ffab39');
  c.save();c.beginPath();c.rect(0,y,w,h-y);c.clip();
  c.fillStyle=shade(c,y,night?'#07516b':'#168293','#011629',h*.58);c.fillRect(0,y,w,h-y);
  light(c,x,y,h*.59,'#39d1ce9c');
  for(let i=0;i<41;i++){
    const a=rand()*w,b=a+(a-x)*.58-h*.13;
    poly(c,shade(c,y,'#a0f9ff16','#7bf7fe00',h*.56),a,y,a+rand()*w*.081,y,b+w*.06,h*.89,b,h);
  }
  light(c,x,y+u*22,u*128,'#a6ffeda6');
  for(let i=0;i<230;i++)oval(c,'#abfffa4a',rand()*w,y+rand()*(h-y),rand()*1.4,.8);
  c.restore();
  for(let side of [-1,1]){
    c.save();c.translate(x,y);c.scale(side,1);
    for(let a=u*27;a<x;a+=u*8){
      const d=u*(24+rand()*9),b=a+u*19;
      poly(c,'#407ea0',a,0,b,0,b,d-3,a,d);
      poly(c,'#7ad4e781',a,u*3,b,u*3,b-4,d*.75,a,d);
      poly(c,'#ddf8ff5c',a,0,b,0,a,d);
      line(c,'#adf5ff77',1,a,d,b,d-3);
      oval(c,'#dcf6ff',a+u*6,0,u*12,(2+rand()*4)*u);
    }
    line(c,'#b8fbff',3*u,27*u,0,27*u,27*u);
    c.restore();
  }
  oval(c,'#f0feff',x,y,34*u,5*u);oval(c,'#11415a',x,y,28*u,3.8*u);
  // Stands of reeds and rock ledges frame the open water.
  for(let side of [-1,1]){
    c.save();c.translate(x*(1+side),h);c.scale(-side,1);
    for(let i=0;i<90;i++){
      const a=w*.34*rand(),d=h*(.44-a/w)*(.29+rand()*.8);
      const color=i%2?'#09354a':'#063040';
      c.fillStyle=color;c.beginPath();c.moveTo(a,0);
      c.bezierCurveTo(a-d*.17,-d*.64,a+d*.17,-d*.67,a,-d);
      c.bezierCurveTo(a+d*.22,-d*.72,a-d*.06,-d*.52,a+u*12,0);c.fill();
    }
    for(let i=0;i<36;i++){
      const a=rand()*w*.36,r=(.035+rand()*.13)*h;
      oval(c,i%2?'#031c2c':'#062337',a,-h*(.18-a*.6/w),r,r*.66,rand()*.7);
    }
    c.restore();
  }
}

// Local coordinates run from the fish's mouth at (0,0) to its forked tail.
const colors={
  perch:['#264c40','#d9c343','#ff7832',1],bluegill:['#173858','#49aca9','#ff9950',1.36],
  crappie:['#293963','#a4c2cb','#739ebc',1.26],walleye:['#3d503e','#d9a354','#d49748',.83],
  pike:['#183d44','#73ac7d','#ff924c',.69],musky:['#1a434a','#b59458','#e07339',.72]
};
function fish(c,id,x,y,size,angle,beat){
  const [back,mid,fin,depth]=colors[id];
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/180,size*depth/180);
  const long=id==='pike'||id==='musky';
  c.save();c.translate(-142,4);c.rotate(beat*.34);
  poly(c,fin,0,-6,-38,-25,-32,-3,-38,19,0,6);
  for(let j=-3;j<=3;j++)line(c,'#3824185a',1.3,0,0,-32,j*6);
  c.restore();
  const a=long?-113:-78;
  poly(c,back,a+25,-18,a+15,-45,a,-39,a-18,-31,a-23,-6);
  for(let j=0;j<6;j++)line(c,mid,1.4,a+16-j*5,-19,a+15-j*6,-44+j*2.6);
  poly(c,fin,-80,19,-94,37,-115,31,-104,11);
  poly(c,fin,-49,16,-62,38,-77,35,-69,18);
  const g=shade(c,-30,back,'#fff3c6',59);g.addColorStop(.53,mid);
  c.fillStyle=g;c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(long?-40:-20,long?-7:-17,-36,-34,-75,-30);
  c.bezierCurveTo(-101,-29,-121,-4,-146,-4);
  c.lineTo(-146,11);c.bezierCurveTo(-110,11,-98,28,-69,28);
  c.quadraticCurveTo(-27,28,0,6);c.lineTo(-13,4);c.closePath();c.fill();
  for(let i=0;i<7;i++){
    const p=-49-i*11,d=1-i*.09;
    if(id==='perch'||id==='bluegill'||id==='musky')
      poly(c,'#0c3c3e9c',p,-25*d,p-8,-26*d,p-5,9*d,p-2,-6*d);
    for(let j=-2;j<3;j++)oval(c,id==='crappie'?'#112940c9':'#fff4af88',p+(j%2)*4,j*7*d,2.6,1.5);
  }
  c.lineWidth=1.6;c.strokeStyle=back;c.beginPath();c.moveTo(-36,-14);c.quadraticCurveTo(-47,4,-31,19);c.stroke();
  if(id==='bluegill')oval(c,'#092336',-39,-9,5,6);
  poly(c,fin,-43,3,-58,16,-77,13+beat*3,-66,5);
  line(c,'#fff0ae93',1.4,-44,4,-71,9);
  oval(c,back,-23,-5,7,7);oval(c,'#ffdf85',-23,-5,5.8,5.8);
  oval(c,'#0a1b24',-22,-5,3.9,4);oval(c,'#fff',-21,-7,1.6,1.6);
  c.restore();
}

// Timber lies behind the rod. The ears lift and the muzzle follows a strike.
function timber(c,x,y,u,alert,t){
  c.save();c.translate(x,y);c.scale(u,u);
  const black='#0c1b2a',steel='#445e78',ice='#a3c4d7',blue='#253954',orange='#ff962c';
  oval(c,'#14365367',111,0,115,7);
  // Tail, far foreleg and folded haunch.
  poly(c,blue,158,-29,195,-31,216,-18,237,-13,224,-7,237,-6,206,-1,177,-9);
  poly(c,steel,191,-26,217,-18,237,-13,211,-10);
  poly(c,black,73,-31,50,-5,10,-6,13,-13,49,-18,58,-46);
  poly(c,black,53,-11,48,-54,70,-71,82,-62,147,-55,177,-46,193,-27,184,-3,94,-4,86,-9);
  poly(c,steel,51,-36,54,-62,84,-71,115,-57,164,-54,180,-37,143,-39,101,-31,76,-15);
  poly(c,blue,162,-48,183,-38,191,-20,180,-5,143,-6,137,-28);
  poly(c,steel,173,-30,158,-12,122,-10,119,-4,169,-5,182,-24);
  poly(c,black,162,-38,168,-39,179,-28,163,-15,147,-19);
  poly(c,ice,161,-38,172,-38,175,-34,161,-35,149,-25);
  // Layered spinal plates and amber vents.
  for(let i=4;i>=0;i--){
    const a=74+i*16,b=-66+i*2.1+sin(t*2)*1.2;
    poly(c,black,a,b,a+17,b+1,a+28,b+14,a+22,b+29,a+7,b+26);
    poly(c,steel,a+2,b,a+16,b,a+27,b+13,a+8,b+11);
    poly(c,ice,a+2,b,a+16,b,a+20,b+4,a+6,b+2);
    line(c,orange,3,a+13,b+15,a+22,b+16,a+20,b+21);
  }
  poly(c,steel,59,-53,81,-48,84,-25,66,-3,18,0,22,-10,56,-15,63,-30);
  poly(c,black,65,-49,79,-45,80,-29,65,-18,57,-28);
  poly(c,blue,61,-37,75,-43,79,-30,66,-22);
  line(c,orange,3,73,-40,75,-31,66,-25);
  poly(c,ice,21,-8,31,-12,56,-15,48,-9,33,-9,24,-3);
  poly(c,black,17,0,21,-7,36,-8,42,-2,35,0);
  line(c,orange,2,41,-11,43,-3);
  c.translate(60,-48);c.rotate(alert?-.16:-.04+.03*sin(t*2));c.translate(-60,48);
  poly(c,black,24,-71,14,-101,40,-82,56,-82,72,-99,72,-65,83,-57,72,-57,74,-45,62,-49,60,-34,34,-26,13,-23,0,-37,16,-50);
  poly(c,blue,18,-91,22,-71,32,-76);
  poly(c,steel,15,-51,25,-72,46,-80,67,-67,73,-52,48,-48,42,-34,8,-31,1,-38);
  poly(c,ice,15,-51,26,-72,41,-75,26,-62,35,-58);
  poly(c,black,39,-69,73,alert?-108:-99,64,-60);
  poly(c,steel,49,-71,68,alert?-99:-90,59,-62);
  poly(c,blue,43,-54,61,-65,73,-56,62,-54,66,-43,54,-49,54,-37,41,-32);
  poly(c,ice,4,-39,10,-44,22,-48,30,-39,47,-46,34,-31,14,-28);
  poly(c,black,0,-39,11,-41,12,-35,6,-30);
  poly(c,black,17,-49,22,-59,42,-61,32,-51);
  line(c,'#64fdff',3.8,22,-53,32,-57);
  light(c,27,-54,14,'#4fffff8c');
  c.restore();
}

function tackle(c,x,y,u,rod,dip,lift,wind){
  c.save();c.translate(x,y);c.scale(rod,rod);
  const tip=-45+dip*.6-lift;
  c.strokeStyle='#101f33';c.lineWidth=3;c.beginPath();c.moveTo(130,-10);
  c.quadraticCurveTo(40,tip-32,0,tip);c.stroke();
  line(c,'#352330',10,149,-1,109,-22);
  line(c,'#db9652',7,148,-2,110,-21);
  for(let a=0;a<5;a++)line(c,'#58352a',2,116+6*a,-22+3*a,113+6*a,-15+3*a);
  oval(c,'#0c2635',98,-16,14,14);
  oval(c,'#ffa952',98,-16,10,10);
  for(let j=0;j<4;j++){
    const a=wind+PI*j/2;
    oval(c,'#132839',98+cos(a)*6,-16+sin(a)*6,2.5,2.5);
  }
  oval(c,'#fffcc8',0,tip,2,2);
  c.scale(u/rod,u/rod);
  line(c,'#f2ffff',1,0,tip*rod/u,0,dip);
  oval(c,'#c6ffff7d',0,0,10+dip*.7,2);
  oval(c,'#fffacb',0,dip,4.8,7);
  oval(c,'#ff4c1c',0,dip-4,5,5);
  line(c,'#ff5527',2,0,dip-5,0,dip-16);
  light(c,0,dip-6,18,'#ff580970');c.restore();
}
export function lakeScene(canvas,sky,spot){
  const c=canvas.getContext('2d'),bg=document.createElement('canvas');
  let width,height,scale;
  return (f,reduce)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,u=min(w/365,h/660,2.3);
    const x=w*.5,y=h*.31,dpr=min(2,window.devicePixelRatio);
    if(w!==width||h!==height||dpr!==scale){
      width=w;height=h;scale=dpr;
      bg.width=canvas.width=w*dpr;bg.height=canvas.height=h*dpr;
      const b=bg.getContext('2d');b.scale(dpr,dpr);
      landscape(b,w,h,y,u,sky.day<.32,!!spot.town);
      c.setTransform(dpr,0,0,dpr,0,0);c.lineCap='round';
    }else if(f.paused)return;
    c.drawImage(bg,0,0,w,h);
    const t=reduce?0:f.time,wiggle=sin(t*3),fight=f.phase==='fight',bite=f.phase==='bite';
    const jig=f.phase==='wait'?max(0,1-(f.age-f.jig)*2.6):0;
    const dip=bite?23+wiggle*3:fight?12+f.tension*10:wiggle*1.6;
    const lift=jig*15+(fight?(1-f.tension)*23:0);
    const depth=h*(f.deep ? .305 : .224);
    const drop=f.phase==='wait'?min(1,f.age*1.4):1;
    const tx=x+(fight?sin(t*3.3)*u*36:wiggle*u*3);
    const ty=y+u*35+(depth-u*35)*(fight?f.line/f.depth:drop)-jig*22*u+wiggle*u*3;
    for(let i=0;i<10;i++){
      const a=(i*.103+t*.012)%1;
      const fx=(i%2?1-a:a)*w,fy=h*(.42+(i%4)*.09)+u*7*sin(t+i);
      c.save();c.globalAlpha=.23;
      c.translate(fx,fy);if(i%2)c.scale(-1,1);
      oval(c,'#092438',0,0,22*u,6*u);
      poly(c,'#092438',-20*u,0,-31*u,-6*u,-31*u,6*u);c.restore();
    }
    for(let i=0;i<44;i++){
      const a=(i*.232+t*(.043+i%3*.008))%1;
      const bx=w*(.5+.47*sin(i*21)) + sin(t+i)*7*u,by=y+(h-y)*(1-a);
      oval(c,'#d8ffff52',bx,by,u*(1+i%3),u*(1+i%3));
      oval(c,'#d1ffffad',bx-.6*u,by-.8*u,.7*u,.7*u);
    }
    const hut=min(u*.98,w/850);
    for(let i=0;i<10;i++){
      const d=(i*.1+t*.22)%1;
      oval(c,'#ecfcff22',w*.165-hut*(24+28*d+4*sin(i+t)),y*.925-hut*(98+d*59),u*(3+d*12),u*(6+d*7));
    }
    for(let i=0;i<45+sky.snow*190;i++){
      const a=(i*.193+t*.12)%1;
      oval(c,'#ffffffa0',w*((i*.39+a*.035)%1),y*a,u*.76,u*.76);
    }
    if(f.phase==='wait'||fight||bite){
      line(c,'#e5ffffb3',max(1,u*.86),x,y,x,y+26*u,tx,ty);
      light(c,tx,ty,25*u,'#fffc8a9e');
      oval(c,'#ffed6d',tx,ty,4*u,6*u);oval(c,'#ff552e',tx,ty-5*u,3.5*u,3*u);
      const size=min(w*.385,u*(100+f.inches*2));
      const approach=f.phase==='wait'?min(1,f.wait/3):0;
      const angle=fight?min(.7,(1-f.line/f.depth)*.86)+sin(t*6)*.12:.08*wiggle;
      fish(c,f.id,tx-approach*(x+size*.21),ty+approach*h*.08,size,-angle,sin(t*(fight?18:7)));
    }else if(f.phase==='landed'){
      const size=min(w*.68,h*.49);
      light(c,x,y+h*.22,size*.73,'#76ffe78c');
      fish(c,f.id,x+size*.49,y+h*.22,size,-.07,sin(t*4));
    }else if(f.phase==='ready'){
      const pool=f.deep?spot.deep:spot.shallow;
      fish(c,pool[0],w*(.41+.054*sin(t*.9)),y+depth+wiggle*5,u*109,.03*wiggle,sin(t*5));
      c.save();c.translate(w,0);c.scale(-1,1);
      fish(c,pool[1],w*(.37+.063*sin(t*.65)),y+depth-u*39-wiggle*3,u*122,-.07,sin(t*4));
      c.restore();
    }
    const rod=min(u,w/680);
    timber(c,x+rod*97,y-7*rod,rod,fight||bite,t);
    tackle(c,x,y,u,rod,dip,lift,fight?(f.depth-f.line)*4:0);
    if(bite){
      const r=u*(14+(reduce?0:(t*37)%17));
      c.strokeStyle='#ffe57b';c.lineWidth=2*u;c.beginPath();c.arc(x,y+dip*u,r,0,PI*2);c.stroke();
    }
  };
}
