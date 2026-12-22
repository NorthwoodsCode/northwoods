import {seedStream} from './seed.js';
import {sectors,rings,boardRadius,aimPoint} from './darts.js';

const {PI,sin,cos}=Math;
let face;
function bed(c,a,from,to){
  c.beginPath();
  c.arc(0,0,to,a-PI*.55,a-PI*.45);
  c.arc(0,0,from,a-PI*.45,a-PI*.55,true);
  c.closePath();
}

// Trace the first suggested target for players learning to read a checkout.
export function lightBed(c,label){
  const {x,y}=aimPoint(label);
  c.save();
  if(label==='Bull'||label==='25'){
    c.beginPath();c.arc(0,0,label==='Bull'?rings[0]:rings[1],0,2*PI);
  }else{
    const i=label[0]==='D'?4:label[0]==='T'?2:3;
    bed(c,Math.atan2(x,-y),rings[i],rings[i+1]);
  }
  c.strokeStyle='#fff2a6';c.lineWidth=2.2;
  c.shadowColor='#ffac18';c.shadowBlur=9;c.stroke();
  c.restore();
}
// Paint once. The outdoor meshes, Canvas fallback and full-size match all
// sample this face with the same orientation as scoreDart.
export function dartboard(){
  if(face)return face;
  face=document.createElement('canvas');face.width=face.height=1130;
  const c=face.getContext('2d');
  c.translate(565,565);c.scale(2.5,2.5);
  function disc(r,fill){
    c.beginPath();c.arc(0,0,r,0,2*PI);c.fillStyle=fill;c.fill();
  }
  function ring(r,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,2*PI);c.stroke();
  }
  const chrome=c.createLinearGradient(-144,-191,123,201);
  ['#4f3c29','#fff5cd','#ad9975','#fff7d8','#8c7862','#3a322e','#cebd96'].forEach((v,i)=>chrome.addColorStop(i/6,v));
  disc(boardRadius,'#120f10');ring(222,chrome,4);ring(217,'#4f4540',1);
  disc(214,'#191d1c');ring(212,'#635948',.9);ring(176,'#756149',.8);
  const red='#d7352e',green='#038765',cream='#f5deb2',dark='#202323';
  for(const [i,n] of sectors.entries()){
    const a=i*PI/10;
    for(let k=2;k<rings.length;k++){
      const from=rings[k-1],to=rings[k];
      bed(c,a,from,to);
      c.fillStyle=k%2?(i%2?green:red):(i%2?cream:dark);c.fill();
    }
    c.fillStyle='#f7ead0';c.textAlign='center';c.textBaseline='middle';
    c.font='600 27px Barlow, sans-serif';c.fillText(n,sin(a)*193,-cos(a)*193+1,38);
  }
  disc(rings[1],green);disc(rings[0],red);
  // Short fibres and irregular old pin marks in the sisal.
  const rand=seedStream(277);
  for(let i=0;i<45000;i++){
    const a=rand()*PI*2,r=Math.sqrt(rand())*170;
    c.fillStyle=i%3?'#33130623':'#ffedb429';
    c.fillRect(sin(a)*r,cos(a)*r,.38+rand()*.8,rand()*1.85);
  }
  for(let i=0;i<460;i++){
    const a=rand()*PI*2,r=rand()*169;
    c.fillStyle='#0c0c1080';c.fillRect(sin(a)*r,cos(a)*r,.94,1.35);
  }
  c.shadowOffsetY=2;c.shadowBlur=2;c.shadowColor='#060705df';
  for(const r of rings)ring(r,chrome,1.05);
  for(let i=0;i<20;i++){
    const a=(i+.5)*PI/10;
    c.strokeStyle=chrome;c.lineWidth=.9;
    c.beginPath();c.moveTo(sin(a)*rings[1],-cos(a)*rings[1]);c.lineTo(sin(a)*173,-cos(a)*173);c.stroke();
  }
  return face;
}
