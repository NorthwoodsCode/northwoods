// Depth-sorted silhouettes for the software renderer. All offsets are in metres.
import {street,visitors} from './district.js';
import {townProps,blackout,musky,rink} from './town-sites.js';
import {city,distance} from './region.js';

const fixtures=new Set(townProps.map(o=>o.fixture));
export function townPads(s,t,pads){
  visitors(s,t,(x,z,yaw,coat,step,skate,size=1)=>{
    pads.push({x,z,h:1.93*size,coat,step,skate});
  });
  if(distance(s,city)>78)return;
  for(const p of street)pads.push({...p,h:3.5});
  if(s.relay.city)for(let j=0;j<=32;j++)
    pads.push({x:city.x-9+18*j/32,z:city.z-6,h:5-.93*Math.sin(Math.PI*j/32),bulb:j});
}

const snow='#dfedf4',timber='#75432c',amber='#ffbd60',ink='#1b283b',red='#c13c31';
// Clip the painted surfaces to the terrain strip being drawn so the
// straight edges stay straight even on the coarse software terrain mesh.
export function townSurface(ctx,s,depth,project){
  const shapes=[];
  function patch(x,z,w,d,color){
    const points=[{x:x-w,z:z-d},{x:x+w,z:z-d},{x:x+w,z:z+d},{x:x-w,z:z+d}];
    const ds=points.map(depth);
    shapes.push({points,color,start:Math.min(...ds),end:Math.max(...ds)});
  }
  if(s.relay.city&&distance(s,rink)<52){
    patch(rink.x,rink.z,rink.w,rink.d,red);
    patch(rink.x,rink.z,rink.w-.13,rink.d-.13,'#68a4bf');
    patch(rink.x,rink.z,.037,rink.d-.13,snow);
  }
  if(Math.abs(s.z-musky.z)<65&&Math.abs(s.x-222)<106){
    for(let i=0;i<10;i++){
      const x=musky.x+4+i*8;
      patch(x,musky.z,4,2.68,'#9bb1c0');
      for(const side of [-1,1])patch(x,musky.z+side*.86,4,.12,'#768c9e');
    }
  }
  function clip(points,d,side){
    const out=[];
    let a=points.at(-1);
    for(const b of points){
      const da=(depth(a)-d)*side,db=(depth(b)-d)*side;
      if((da>=0)!==(db>=0)){
        const t=da/(da-db);
        out.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
      }
      if(db>=0)out.push(b);
      a=b;
    }
    return out;
  }
  return (near,far)=>{
    for(const {points,color,start,end} of shapes){
      if(end<near||start>far)continue;
      ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();
      for(const p of clip(clip(points,near,1),far,-1))ctx.lineTo(...project(p,0));
      ctx.closePath();ctx.fill();ctx.stroke();
    }
  };
}
export function townSilhouette(ctx,s,o,u,v,scale,dx,dz){
  if(!o.store&&o.bulb==null&&!o.coat&&!fixtures.has(o.fixture))return false;
  ctx.save();ctx.translate(u,v);ctx.scale(scale,scale);
  function box(x,y,w,h,color){
    ctx.fillStyle=color;ctx.fillRect(x-w/2,-y-h/2,w,h);
  }
  function oval(x,y,a,b,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,-y,a,b,0,0,Math.PI*2);ctx.fill();
  }
  function sign(title,y,w,bg,color){
    box(0,y,w,.83,bg);box(0,y+.42,w,.07,snow);
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.save();ctx.scale(.02,.02);ctx.font='bold 24px sans-serif';
    ctx.fillText(title,0,-y*50,w*46);ctx.restore();
  }
  const w=Math.abs(dx)*o.d+Math.abs(dz)*o.w;
  if(o.bulb!=null){
    oval(0,o.h,.11,.15,['#ff5644',amber,'#5de8b6','#71caff'][o.bulb%4]);
  }else if(o.store){
    if(o.side?o.side*dx<0:dz<0){
      box(0,1.4,1.6,2.8,ink);box(0,1.68,1.22,1.33,amber);
      sign(o.name.toUpperCase(),3,5.2,'#16404b','#ffebbb');
    }
  }else if(o.coat){
    const coat='#'+o.coat.toString(16).padStart(6,'0');
    ctx.scale(o.h/1.93,o.h/1.93);
    for(const side of [-1,1]){
      const reach=side*(o.skate?.44:.33),foot=side*(.14+Math.abs(o.step)*.12);
      ctx.lineCap='round';ctx.lineWidth=.18;
      ctx.beginPath();ctx.moveTo(.12*side,-.85);ctx.lineTo(foot,-.12);
      ctx.strokeStyle=ink;ctx.stroke();
      const hand=1.06+side*o.step*.17;
      ctx.beginPath();ctx.moveTo(.18*side,-1.24);ctx.lineTo(reach,-hand);
      ctx.strokeStyle=coat;ctx.stroke();
      oval(reach,hand,.1,.11,ink);oval(foot,.09,.17,.1,ink);
    }
    oval(0,1.05,.31,.5,coat);oval(0,1.58,.18,.22,'#b8835d');
    oval(0,1.72,.21,.16,coat);oval(0,1.88,.07,.07,snow);
    box(0,1.65,.41,.09,snow);box(0,1.38,.53,.16,amber);
  }else if(o.fixture==='musky'||o.fixture==='warming'){
    const club=o.fixture==='musky',lit=club?!blackout(s):s.relay.city,h=o.h*.63;
    box(0,h/2,w*2,h,timber);
    for(let i=0;i<12;i++)box(0,h+i*o.h*.03,2*(w+.26)*(1-i/12),.22,i<10?'#1a4232':snow);
    for(const side of [-1,1]){
      box(side*w*.61,1.37,w*.54,1.34,lit?amber:ink);
      box(side*w*.61,1.37,.08,1.4,timber);
      if(lit)for(let j=1;j<10;j++)oval(w*j*.1*side,h-.08,.064,.09,j%2?'#52e6b7':amber);
    }
    box(0,1,1.25,2,ink);box(0,1.46,.83,.75,lit?amber:'#314050');
    sign(club?'THE RUSTY MUSKY':'400 BLOCK',h+.39,w*1.29,ink,lit?amber:snow);
    if(club&&lit)sign('FRIDAY FISH FRY',h-.59,w*.87,'#8e1e32',snow);
  }else if(o.fixture==='pole'){
    box(0,3.8,.32,7.6,timber);box(0,6.92,2.16,.24,timber);
    box(0,1.54,.65,1.18,ink);
    if(o.number===4)box(.42,5.4,1.04,1.54,'#8295a1');
    sign(o.number===4?'TRANSFORMER':'LINE 0'+o.number,2.8,2.46,ink,snow);
    oval(0,1.67,.2,.2,!blackout(s)||s.lastCall.step>o.number?'#5cffac':'#ff5126');
  }else if(o.fixture==='snowbank'){
    oval(0,0,w*1.28,o.h,'#b8cfe1');
  }else if(o.fixture==='snowman'||o.fixture==='snowbear'){
    oval(0,.68,.66,.76,snow);oval(0,1.56,.49,.47,snow);
    for(const side of [-1,1]){
      if(o.fixture==='snowbear')oval(side*.34,1.93,.18,.18,snow);
      oval(side*.18,1.59,.064,.06,ink);
    }
    box(0,1.22,.95,.13,red);oval(0,1.43,.11,.075,o.fixture==='snowman'?amber:ink);
  }else{
    const rig=o.fixture==='logging',color=rig?amber:red,h=o.h;
    box(0,h*.39,2*w,h*.44,color);box(-w*.49,h*.73,w*.84,h*.43,color);
    box(-w*.49,h*.76,w*.71,h*.23,ink);box(-w*.49,h*.97,w*.87,.13,snow);
    if(rig)for(let j=0;j<3;j++)box(w*.46,h*.66+j*.36,w,.31,timber);
    for(const side of [-1,1])oval(side*.63*w,.14*h,.17*h,.17*h,ink);
  }
  ctx.restore();return true;
}
