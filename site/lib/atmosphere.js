import {clamp} from './mechanics.js';
import {seasonIndex} from './seasons.js';

export function createAir(canvas,random=Math.random) {
  const c=canvas.getContext('2d'),cursor={x:0,y:0};
  let w,h,scale;
  const snow=Array.from({length:270},()=>({x:random(),y:random(),r:random()**3,phase:random()*6}));
  window.addEventListener('pointermove',e=>{
    cursor.x=clamp(e.clientX/w-.5,-.5,.5);cursor.y=clamp(e.clientY/h-.5,-.5,.5);
  });
  function light(x,y,r,color,power){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    for(const [stop,a] of [[0,1],[.15,.52],[.47,.16],[1,0]])g.addColorStop(stop,'rgba('+color+','+a*power+')');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function cover(img,px,py,x,y){
    const s=Math.max(w/img.naturalWidth,h/img.naturalHeight);
    return [w*px+(x-px)*img.naturalWidth*s,h*py+(y-py)*img.naturalHeight*s,s];
  }
  return {
    clear(){c.clearRect(0,0,w,h);},
    frame(now,scene,charge,reduce,still,wind=.5,lightweight=false,valley=null) {
      const d=lightweight?.65:Math.min(devicePixelRatio,1.6);
      if(w!==innerWidth||h!==innerHeight||scale!==d){
        w=innerWidth;h=innerHeight;
        scale=d;
        canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0);
      }
      const t=reduce?0:now/1000;
      const season=scene==='wake'?seasonIndex(document.body.dataset.season):valley?.season||0;
      c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
      if(scene==='wake'){
        const img=document.getElementById('hero');
        if(img.naturalWidth){
          const phone=img.naturalHeight>img.naturalWidth;
          const [x,y,s]=phone?cover(img,.55,.4,.56,.35):season&&w/h<=.8?
            [w*.71,h*.76*.44,h/img.naturalHeight]:cover(img,.59,.5,.706,.443);
          const dx=reduce?0:cursor.x*8*s,dy=reduce?0:cursor.y*6*s;
          // A small reflection on the eye follows the pointer.
          light(x+dx,y+dy,clamp(4*s,2,8),'217,233,255',.31+.19*charge);
        }
      }
      if(!reduce){
        const rain=valley?.sky.rain>.05;
        const dry=season&&!rain&&!valley?.sky.snow;
        const count=dry?(season===2?24*(1-(valley?.sky.day??0)):38):valley?Math.min(270,18+wind*240):Math.min(lightweight?86:270,w*.19);
        const time=still?0:t;
        const drift=valley?valley.drift*37*Math.cos(valley.yaw):time*(12+wind*44);
        for(let i=0;i<count;i++){
          const p=snow[i],z=.14+p.r;
          const y=(p.y*h+time*(12+42*z)*(rain?13:dry?.57:1))%h;
          const x=(p.x*w+(drift*z)%w+Math.sin(time+p.phase)*9+w*2)%w;
          if(dry){
            if(season===2){light(x,y,2+z*4,'255,202,60',.35+.32*Math.cos(time*2+p.phase));continue;}
            c.fillStyle=season===1?'#ffcdd3bc':i%2?'#ffb834cb':'#f25a19cc';
            c.beginPath();c.ellipse(x,y,1+z*4,.7+z*1.65,p.phase+time*1.72,0,Math.PI*2);c.fill();continue;
          }
          if(rain){
            c.lineWidth=.55+z*.65;c.strokeStyle='#c1deef69';c.beginPath();c.moveTo(x,y);
            c.lineTo(x+z*3*Math.cos(valley.yaw),y+z*16);c.stroke();continue;
          }
          c.strokeStyle='rgba(213,235,255,'+(.11+.36*z)+')';
          c.lineWidth=.6+z*1.6;c.lineCap='round';c.beginPath();
          c.moveTo(x,y);c.lineTo(x+z*(.49+wind),y+z*1.16);c.stroke();
        }
      }
      c.globalCompositeOperation='source-over';
    }
  };
}
