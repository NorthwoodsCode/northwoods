// Original travel prints, also used for the still views and Canvas scenery.
import {seedStream} from './seed.js';
import {visits,lanternRows} from './winter-lights.js';

function paint(c){
  function fill(color){c.fillStyle=color;c.fill();}
  function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function path(p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  }
  function poly(col,...p){path(p);fill(col);}
  function line(col,w,...p){path(p);c.lineWidth=w;c.strokeStyle=col;c.stroke();}
  function circle(col,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);fill(col);}
  function gradient(y,h,...stops){
    const g=c.createLinearGradient(0,y,0,y+h);
    stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g;
  }
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');circle(g,x,y,r);
  }
  function pine(x,y,h,col,snow){
    rect(col,x-h*.015,y-h*.7,h*.03,h*.7);
    for(let i=0;i<6;i++){
      const b=y-h*(.69-i*.12),w=h*(.055+i*.025);
      poly(col,x-w,b,x,b-h*.32,x+w,b,x,b-h*.026);
      if(snow)poly(snow,x-w*.94,b-2,x,b-h*.32,x+w,b,x,b-h*.18);
    }
  }
  function cabin(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    rect('#7f3542',-55,-62,110,62);rect('#261e38',-18,-48,30,48);
    rect('#322841',22,-96,12,35);
    poly('#152842',-67,-56,-31,-91,34,-91,66,-56);
    poly('#d9e4f3',-68,-61,-31,-94,34,-94,68,-61);
    for(const u of [-39,24]){
      rect('#ffc56c',u,-43,15,20);rect('#522933',u+6,-43,2,20);
      halo(u+7,-33,30,'#ffba5255');
    }
    c.restore();
  }
  return {rect,poly,line,circle,gradient,halo,pine,cabin};
}
export function sky(c,summer=false){
  const {rect,line,gradient,circle,halo,pine}=paint(c),rnd=seedStream(392);
  rect(summer?gradient(0,350,'#187a9c','#9cdadd','#ffecb6'):
    gradient(0,345,'#061637','#254673','#8e76a7','#ffb493'),0,0,1000,560);
  if(!summer){
    for(let i=0;i<350;i++)circle('#fffa',rnd()*1000,rnd()*240,rnd()*1.3);
    for(let i=0;i<760;i++){
      const x=i*.92,y=134+38*Math.cos(i*.009)+12*Math.cos(i*.018);
      line(gradient(y-120,120,'#48ffdd00','#61eeda58'),1.4,x+55,y-90-rnd()*70,x,y);
    }
  }
  halo(745,137,105,'#fff4cb66');circle('#fff1cc',745,137,36);
  for(let layer=0;layer<3;layer++){
    const col=(summer?['#67a59f','#388478','#205d5e']:['#68648b','#434975','#202f52'])[layer];
    for(let x=-10;x<1030;x+=4){
      const y=250+layer*32+Math.sin(x*.011+layer)*18;
      rect(col,x,y,5,560-y);pine(x,y+13,18+rnd()*46,col);
    }
  }
}
function iceCastle(c,lit=true){
  const {rect,poly,line,gradient,halo,circle}=paint(c);
  const rnd=seedStream(800);
  function wall(x,y,n,m,w,arch=false){
    const h=w*.57;
    rect('#1b4165',x,y,n*w,h*m);
    for(let j=-1;j<m;j++)for(let i=0;i<n;i++){
      if(j<0&&i%2)continue;
      const a=x+i*w,b=y+j*h;
      const color=lit?(j%3===0?'#9fecfa':'#90bafa'):'#a5c7dc';
      rect(gradient(b,h,color,lit?i%3?'#447cdf':'#645fd1':'#467195'),a,b,w-1,h-1);
      poly('#cbffff55',a,b,a+w*.72,b,a+rnd()*w,b+h);
      line('#d5fbff',1,a,b,a+w-1,b);
    }
    if(arch){
      c.beginPath();c.arc(500,297,53,Math.PI,2*Math.PI);c.lineTo(553,365);c.lineTo(447,365);c.closePath();
      c.fillStyle=gradient(250,102,'#15285a','#224075','#f5a45d');c.fill();
      for(let i=0;i<=12;i++){
        const r=i*Math.PI/12;circle('#daffff',500+59*Math.cos(r),297-59*Math.sin(r),4);
      }
    }
    if(lit)halo(x+w*n*.45,y+h*m*.7,n*w*.82,'#52fcff66');
  }
  wall(383,215,9,10,26,true);
  for(const x of [250,618])wall(x,240,7,11,19);
  for(const x of [325,585]){
    wall(x,133,5,22,18);
    line('#e4eafb',3,x+45,126,x+45,67);
    poly('#f66e4b',x+45,67,x+94,82,x+45,96);
    for(const y of [166,224,282])rect('#18376f',x+40,y,11,25);
  }
  if(lit)halo(500,354,120,'#f9b9ef99');
}
export function sled(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  const {line,poly}=paint(c);
  for(const j of [0,28]){
    line('#9e2d39',6,-77,j,48,j,69,j-9,75,j-24);
    for(const i of [-55,20])line('#6d2634',6,i,j,i+6,j-22);
  }
  poly('#892934',-85,-22,37,-22,62,3,-63,3);
  for(let i=0;i<4;i++)line('#ff6643',5,-85+i*6,-22+i*7,38+i*6,-22+i*7);
  line('#ffcf7e',3,55,-7,84,-19,105,-15,133,11);
  c.restore();
}
export function fireCrew(c,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  const {rect,poly,circle,line,halo}=paint(c),ink='#182840',yellow='#ffdb4c';
  rect(ink,7,-49,39,49);rect(ink,150,-49,39,49);
  poly('#942b34',0,-34,0,-188,40,-213,230,-213,230,-65,195,-34);
  rect('#e53628',0,-192,196,162);
  rect('#f6e9d1',0,-196,196,25);
  rect(ink,6,-170,184,54);rect('#dadfeb',95,-170,5,54);
  for(const u of [4,105])poly('#39536d',u+9,-165,u+68,-165,u+34,-123,u+9,-123);
  rect(ink,44,-77,108,39);
  for(let j=0;j<5;j++)rect('#c2ccda',50,-74+j*8,96,3);
  rect('#adbcca',-5,-42,208,19);
  for(const u of [22,173]){
    rect('#ff462b',u-17,-211,42,15);
    circle('#fff3c3',u,-61,12);halo(u,-61,38,'#ffaf5099');
  }
  c.fillStyle='#fff2d5';c.font='600 26px Barlow, sans-serif';c.textAlign='center';
  c.fillText('CONOVER FIRE',98,-89,172);
  for(const u of [211,235]){
    rect(ink,u,-52,19,55);rect(yellow,u,-24,19,8);
  }
  rect(ink,206,-97,54,54);
  for(const j of [-89,-58])rect(yellow,206,j,54,6);
  circle('#ba795a',233,-110,16);circle(yellow,233,-123,18);rect(yellow,209,-119,47,6);
  line(ink,14,206,-88,196,-57);line(ink,14,257,-89,278,-80,287,-114);line(yellow,6,276,-101,290,-97);
  c.restore();
}
export function printView(c,hill,lit=true,close=1,rows=lanternRows,maps=null){
  const {rect,poly,line,gradient,circle,halo,pine,cabin}=paint(c);
  const rnd=seedStream(77);
  if(maps){
    const sky=maps.horizon.image;
    c.drawImage(sky,0,0,sky.width,sky.height*.427,0,0,1000,312);
    rect(gradient(0,53,'#07182f','#07182f00'),0,0,1000,53);
    rect(gradient(128,184,'#5eb3fb00','#9a7bb878','#ffac91'),0,128,1000,184);
    halo(615,138,87,'#9ac4ff91');circle('#fff6dc',615,138,17);
    for(let i=0;i<88;i++){
      const h=69+rnd()*97;
      c.globalAlpha=.43+rnd()*.46;
      c.drawImage(maps.fir.image,rnd()*1070-73,318-h,h*.53,h);
    }
    c.globalAlpha=1;
  }else sky(c);
  rect(gradient(312,248,'#d5def5','#8da8d6','#426196'),0,312,1000,248);
  if(maps){
    c.save();c.globalAlpha=.13;
    c.drawImage(maps.lake.image,0,312,1000,248);c.restore();
  }
  c.save();c.translate(500,340);c.scale(close,close);c.translate(-500,-340);
  for(let i=0;i<19;i++)cabin(30+i*53,328+rnd()*8,.28+rnd()*.32);
  if(!hill)iceCastle(c,lit);
  else{
    cabin(685,319,1);cabin(305,327,.72);
    poly('#426fa3',330,327,661,327,791,388,192,388);
    poly('#bfdafa',330,327,661,327,776,379,216,379);
    for(let j=0;j<3;j++)line('#809dc9',1,295,350+7*j,681,350+7*j);
    for(let i=0;i<13;i++){
      const x=331+i*29,y=342+rnd()*28;
      line('#242943',3,x-4,y,x,y-8,x+4,y);
      line(i%3?'#ab4345':'#0e515b',7,x,y-7,x-3,y-16);
      circle('#1b2644',x-4,y-19,4);
    }
    for(const x of [315,655]){
      line('#1a2640',5,x,340,x,194);
      line('#252c46',6,x-19,193,x+19,193);
      if(lit)for(const j of [-12,0,12]){
        halo(x+j,193,77,'#ffcf6d9c');circle('#ffefb4',x+j,193,5);
      }
    }
  }
  c.restore();
  if(maps)return;
  for(let i=0;i<16;i++){
    const x=rnd()*170;
    pine(i%2?x:1000-x,340+rnd()*85,130+rnd()*287,'#102443','#a4bad7');
  }
  for(const side of [-1,1])for(let j=0;j<lanternRows;j++){
    const x=500+side*(98+j*44),y=365+j*j*4,active=j>=lanternRows-rows;
    line('#2d324a',4,x,y,x,y-36-j*4);
    if(active)halo(x,y-36-j*4,37,'#ffaf5088');
    circle(active?'#ffde8d':'#3c516c',x,y-36-j*4,4+j*.5);
  }
  if(hill){
    for(const x of [0,38]){
      c.beginPath();c.moveTo(380+x,562);c.bezierCurveTo(580+x,474,324+x,453,494+x*.4,383);
      c.strokeStyle='#5f7ead';c.lineWidth=5;c.stroke();
    }
    sled(c,635,456,1.18);
  }
  for(let i=0;i<240;i++)circle('#f2ffffa6',rnd()*1000,rnd()*560,rnd()*2);
}

// The cloudy seam stays in the same block throughout the three panels.
export function blockStory(c,step){
  printView(c,false,false);
  const {rect,poly,line,circle,gradient,halo}=paint(c);
  if(step<2){
    rect(gradient(262,298,'#91c5de','#336296'),0,262,1000,298);
    if(!step){
      for(let i=0;i<7;i++)line('#c6f2ff',2,240+i*86,295,60+i*140,560);
      for(let i=0;i<4;i++)line('#cfedf8',3,0,350+i*58,1000,350+i*58);
      poly('#122a53',365,366,582,366,755,505,299,505);
    }else{
      rect('#91363a',195,284,575,108);rect('#df543f',583,186,169,177);
      rect('#1e3d58',612,206,122,75);rect('#f97953',730,299,112,88);
      rect('#fff0ba',812,320,30,20);
      for(const x of [307,706]){circle('#14263a',x,392,55);circle('#627895',x,392,28);}
      rect('#ffedc6',195,284,388,12);
      rect('#1a2d49',92,467,816,66);
      line('#ffbf64',3,354,501,496,501,515,492,657,492);
      for(const x of [354,657])circle('#ffbe68',x,497,7);
      c.font='600 28px Barlow, sans-serif';c.fillStyle='#fff3da';
      c.fillText('SILVER LAKE',157,510);c.fillText('DOWNTOWN',703,510);
    }
  }
  for(const x of [285,665]){
    if(step===1&&x===665)continue;
    line('#193048',13,x-14,step?356:310,x,step?420:395,x+24,step?434:395);
    rect('#bc423b',x-25,step?277:236,48,97);
    circle('#322b3b',x,step?259:219,23);rect('#ffb452',x-27,step?240:200,54,13);
    line('#a83b3b',18,x,step?291:250,x+(x<500?62:-62),step?255:310);
  }
  c.save();c.translate(step===1?380:500,[330,231,191][step]);c.scale(step===2?.58:1,step===2?.58:1);
  halo(0,0,163,'#b7ffff88');
  rect(gradient(-59,118,'#ecffff','#5dbbdc'),-107,-59,214,118);
  poly('#c1f4ff',-107,-59,-72,-84,133,-84,107,-59);
  poly('#357ac3',107,-59,133,-84,133,24,107,59);
  line('#fff',8,-105,22,-43,-12,5,-7,61,-38,106,-45);
  c.restore();
}
export function trailStory(c,split){
  for(const summer of [false,true]){
    c.save();
    if(summer){c.beginPath();c.rect(0,0,split*10,560);c.clip();}
    sky(c,summer);
    const {rect,poly,line,pine,circle}=paint(c);
    const rnd=seedStream(73);
    const green=summer?'#499779':'#acbfdb',dark=summer?'#165654':'#283e61';
    rect(green,305,1000,255);
    poly(summer?'#e7c794':'#8390a6',461,297,539,297,884,560,116,560);
    for(let i=0;i<24;i++){
      const y=312+250*i/24,w=(y-275)*1.49;
      for(const sign of [-1,1])pine(500+sign*(w+rnd()*145),y,55+rnd()*y*.53,dark,summer?'#32936b':'#b1cbe2');
      if(!summer)line('#524759',i*.37+2,500-w*.74,y,500+w*.74,y);
    }
    for(const sign of [-1,1]){
      line(summer?'#caab80':'#25354d',9,500+sign*21,305,500+sign*187,560);
      if(!summer)line('#d9e1e9',3,500+sign*21,305,500+sign*187,560);
    }
    if(summer){
      for(const x of [415,512]){circle('#193d4a',x,461,41);circle('#e7c794',x,461,35);}
      line('#bd4c34',7,415,461,447,409,472,461,415,461,451,413,503,413,472,461,512,461,498,390,482,385);
      line('#233c47',16,451,407,486,369,519,392);
      line('#bd493d',24,451,410,480,357);circle('#202e45',487,342,16);
    }
    c.restore();
  }
  if(split>0&&split<100){c.fillStyle='#fff';c.fillRect(split*10-2,0,4,560);}
}
export function postcard(canvas,id,photo){
  const c=canvas.getContext('2d'),v=visits[id];
  canvas.width=1500;canvas.height=1010;c.scale(1.5,1.5);
  c.fillStyle='#fff1d3';c.fillRect(0,0,1000,674);
  c.save();c.translate(16,16);c.scale(.968,.968);
  if(photo){
    const r=Math.min(1000/photo.width,560/photo.height);
    c.fillStyle='#142b46';c.fillRect(0,0,1000,560);
    c.drawImage(photo,(1000-r*photo.width)/2,(560-r*photo.height)/2,r*photo.width,r*photo.height);
  }else printView(c,id==='conover');
  c.restore();
  c.fillStyle='#172f47';c.font='600 46px Barlow, sans-serif';c.fillText(v.caption.toUpperCase(),24,612,690);
  c.font='600 17px Manrope, sans-serif';c.fillText(v.town+'  •  Vilas County, Wisconsin',26,644);
  c.textAlign='right';c.fillText('NORTHWOODS  /  WINTER LIGHTS',973,607);
  c.font='16px monospace';c.fillText('northwoodscode.github.io/northwoods/#winter-lights/'+id,973,644,532);
}
