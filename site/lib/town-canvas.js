import {edges} from './metro.js';
import {flyoverAt} from './metro-crossings.js';
import {northRoads} from './north-roads.js';
import {boards,reflectors,routeMarks,signPanel} from './road-guide.js';
import {circle} from './street-detail.js';
import {cityStreets} from './downtown.js';
import {westonPavement} from './weston.js';
import {junctionPavement} from './junction-art.js';
// Depth-sorted silhouettes for the software renderer. All offsets are in metres.
import {scenePads} from './story-graphics.js';
import {paintDisplay} from './store-windows.js';
import {drawResidents} from './traffic.js';
import {townPerson} from './people.js';
import {fallingActors} from './pedestrian-impacts.js';
import {lanes,mountainBay} from './roads.js';
import {sledTrails,trailHalfWidth} from './sled-trails.js';
import {bridges,deckWidth,deckHalf} from './waystations.js';
import {street,visitors} from './district.js';
import {clinic,townProps,blackout,musky,rink} from './town-sites.js';
import {blocks,city,distance} from './region.js';

const tower=blocks.find(p=>p.high);
const fixtures=new Set(townProps.map(o=>o.fixture));
export function townPads(s,t,pads,photo){
  const person=fallingActors(s,t,(...args)=>{
    const human=townPerson(s,t,...args);
    pads.push({x:human.x,z:human.z,human});
  });
  visitors(s,t,person);drawResidents(s,t,person);scenePads(s,t,person,pads,photo);
  // Match the WebGL background shells beyond the detailed frontages.
  for(const b of s.solids)if(b.metro&&!b.title&&distance(s,b)>42){
    pads.push({piece:true,x:b.x,y:b.y+b.h/2-.45,z:b.z,width:2*b.w,h:b.h+.9,
      d:2*b.d,col:0x856e60,facadeX:b.x,roll:0});
    pads.push({piece:true,x:b.x,y:b.y+b.h+.13,z:b.z,width:2*b.w+.35,h:.26,
      d:2*b.d+.35,col:s.season?0x414f5d:0xd6e4ed,facadeX:b.x,roll:0});
  }
  for(const line of [boards,reflectors]){
    for(const p of line)if(distance(s,p)<72)pads.push(p);
  }
  // The river skyline is visible before the tower's collision tile loads.
  if(distance(s,tower)<460&&!s.solids.includes(tower))pads.push(tower);
  if(distance(s,city)>78)return;
  for(const p of street)pads.push({...p,h:3.5});
  if(s.relay.city)for(let j=0;j<=32;j++)
    pads.push({x:city.x-9+18*j/32,z:city.z-6,h:5-.93*Math.sin(Math.PI*j/32),bulb:j});
}

const snow='#dfedf4',timber='#75432c',amber='#ffbd60',ink='#1b283b',red='#c13c31';
// Clip the painted surfaces to the terrain strip being drawn so the
// straight edges stay straight even on the coarse software terrain mesh.
export function townSurface(ctx,s,depth,project,lateral,photo,surfaces=[]){
  const shapes=[];
  function patch(x,z,w,d,color){
    polygon([{x:x-w,z:z-d},{x:x+w,z:z-d},{x:x+w,z:z+d},{x:x-w,z:z+d}],color);
  }
  function polygon(corners,color,lift=0){
    // Match the width of the terrain strips. Off-screen road corners on
    // the hill east of Scott can otherwise project behind the camera and
    // paint a strip across the storefronts on the opposite side.
    const left=clip(corners,p=>2.35*depth(p)+lateral(p));
    const points=clip(left,p=>2.35*depth(p)-lateral(p));
    if(points.length<3)return;
    const ds=points.map(depth);
    shapes.push({points,color,start:Math.min(...ds),end:Math.max(...ds),lift});
  }
  // Join the banks and runner marks on the bisector at each bend.
  const day=s.sky.day>.5,wet=s.sky.rain>.4;
  const bed=s.season?(day&&!wet?'#a5825c':'#614939'):(day?'#b3cfe1':'#7196af');
  const rut=s.season?(day&&!wet?'#886342':'#463125'):(day?'#8eaec6':'#4a708a');
  for(const {points,loop} of sledTrails){
    const last=points.length-1;
    let prev;
    for(let i=0;i<=last;i++){
      const p=points[i];
      if((p.x-s.x)**2+(p.z-s.z)**2>64**2){prev=null;continue;}
      const a=points[i-1]??points[loop?last-1:0],b=points[i+1]??points[loop?1:last];
      const length=distance(a,b);
      const edge=d=>({x:p.x+(a.z-b.z)*d/length,z:p.z+(b.x-a.x)*d/length});
      if(prev){
        const strip=(u,v,color)=>polygon([prev(u),prev(v),edge(v),edge(u)],color);
        strip(-trailHalfWidth,trailHalfWidth,bed);
        for(const k of [-1,1]){
          strip(k*trailHalfWidth,k*(trailHalfWidth+.16),s.season?rut:'#bbd3e1');
          for(const d of [.93,1.99])strip(k*d-.052,k*d+.052,rut);
        }
      }
      prev=edge;
    }
  }
  for(const paving of [junctionPavement,westonPavement])paving(s,(x,y,z,w,h,d,col,round,yaw,roll,pitch,lit,finish)=>{
    const road=col===0x425263||col===0x445466||col===0x596571;
    const color=road&&(wet||!day)?'#303d4c':'#'+col.toString(16).padStart(6,'0');
    if(finish===circle){
      polygon(Array.from({length:36},(_,i)=>({x:x+w*.5*Math.cos(i*Math.PI/18),z:z+d*.5*Math.sin(i*Math.PI/18)})),color);
    }else patch(x,z,w/2,d/2,color);
    if(col===0x83949c)patch(x,z,.018,d/2,'#5b717e');
  });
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
  for(const p of lanes){
    if(Math.abs(s.x-p.x)>p.w+54||Math.abs(s.z-p.z)>p.d+54)continue;
    const alongX=p.w>0;
    const axis=alongX?'x':'z',half=alongX?p.w:p.d;
    const start=Math.max(-half,s[axis]-p[axis]-56),end=Math.min(half,s[axis]-p[axis]+56);
    for(let i=start;i<end;i+=7){
      const n=Math.min(end-i,7)*.5;
      const x=p.x+(alongX?i+n:0),z=p.z+(alongX?0:i+n);
      patch(x,z,alongX?n:2.65,alongX?2.65:n,s.season?(wet?'#353942':'#585b5e'):'#8fa4b3');
      for(const side of [-.92,.92])patch(x+(alongX?0:side),z+(alongX?side:0),alongX?n:.12,alongX?.12:n,'#677d91');
      patch(x,z,alongX?n*.41:.05,alongX?.05:n*.41,'#e2b461');
    }
  }
  if(Math.abs(s.z-mountainBay.z)<54){
    const {start,end,z}=mountainBay;
    for(let x=start+3;x<end;x+=6)if(Math.abs(x-s.x)<60){
      patch(x,z,3,1.66,'#b3c8d8');
      for(const side of [-.69,-.43,.43,.69])patch(x,z+side,3,.04,'#90acbd');
    }
  }
  for(const road of cityStreets){
    if(Math.abs(s.x-road.x)>road.w+65||Math.abs(s.z-road.z)>road.d+65)continue;
    const horizontal=road.w>0,length=road.w||road.d;
    for(let i=-length;i<length;i+=6){
      const n=Math.min(6,length-i)/2;
      const x=road.x+(horizontal?i+n:0),z=road.z+(horizontal?0:i+n);
      patch(x,z,horizontal?n:3.7,horizontal?3.7:n,wet||!day?'#354858':'#526376');
      patch(x,z,horizontal?n*.6:.06,horizontal?.06:n*.6,'#ffd186');
    }
  }
  // Finish each layer along the whole road before painting the next.
  // This prevents transverse seams between adjacent shoulder panels.
  const pavementStart=shapes.length;
  for(const {points} of northRoads){
    let prev;
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(distance(s,p)>70){prev=null;continue;}
      const a=points[i-1]??p,b=points[i+1]??p,length=distance(a,b);
      const edge=d=>({x:p.x+(a.z-b.z)*d/length,z:p.z+(b.x-a.x)*d/length});
      if(prev){
        const strip=(u,v,color)=>polygon([prev(u),prev(v),edge(v),edge(u)],color);
        strip(-4.15,4.15,s.season?rut:bed);
        strip(-3.42,3.42,day&&!wet?'#516172':'#334356');
        for(const k of [-1,1]){
          for(const d of [.88,2.46])strip(k*d-.18,k*d+.18,day&&!wet?'#465665':'#2a384a');
          strip(k*3,k*3.12,'#e0e6e2');
          strip(k*.072,k*.188,'#f5b64b');
        }
      }
      prev=edge;
    }
  }
  for(const {a,b,u,v,length,width,oneWay,name,paintStart,paintEnd} of edges){
    if(s.x<Math.min(a.x,b.x)-78||s.x>Math.max(a.x,b.x)+78||
       s.z<Math.min(a.z,b.z)-78||s.z>Math.max(a.z,b.z)+78)continue;
    const at=((s.x-a.x)*u+(s.z-a.z)*v)/length;
    const point=(along,side)=>({x:a.x+(along*u-side*v)/length,z:a.z+(along*v+side*u)/length});
    const end=Math.min(length+.5,at+78);
    for(let j=Math.max(-.5,at-78);j<end;j+=4){
      const k=Math.min(end,j+4);
      // The elevated road and its paint are part of the bridge model.
      const mid=point((j+k)/2,0);
      if(flyoverAt(mid.x,mid.z)?.name===name)continue;
      const band=(lo,hi,col,start=j,stop=k)=>polygon([point(start,lo),point(start,hi),point(stop,hi),point(stop,lo)],col);
      band(-width,width,day&&!wet?'#516172':'#334356');
      const start=Math.max(j,paintStart),stop=Math.min(k,paintEnd);
      if(start>=stop)continue;
      if(width>=3.3&&!oneWay)band(-.10,.10,'#f5b64b',start,stop);
      for(const side of [-1,1])band(side*(width-.45),side*(width-.32),'#e2eef5',start,stop);
    }
  }
  const layers=new Map();
  for(const p of shapes.splice(pavementStart)){
    if(!layers.has(p.color))layers.set(p.color,[]);
    layers.get(p.color).push(p);
  }
  for(const parts of layers.values())shapes.push(...parts);
  for(const p of bridges)if(distance(s,p)<92){
    patch(p.x,p.z,deckHalf,deckWidth,'#526376');
    patch(p.x,p.z,deckHalf,.08,'#ffd186');
  }
  for(const {x,z,w,d,col,yaw,lift} of surfaces){
    const f=Math.sin(yaw),g=Math.cos(yaw);
    const pt=(a,b)=>({x:x+(a*g*w+b*f*d)/2,z:z+(b*g*d-a*f*w)/2});
    polygon([pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],'#'+col.toString(16).padStart(6,'0'),lift);
  }
  if(!photo)routeMarks(s,quad=>polygon(quad,'#ffda48'));
  // Place cross braces at the near end of each span in the depth sort.
  // Use deck-height samples on the rail itself, never the river below it.
  const beams=[];
  function beam(a,b,low,high,color,width){
    const start=Math.min(depth(a),depth(b));
    if(start>1)beams.push({a,b,low,high,color,width,start});
  }
  for(const rail of s.solids)if(rail.rail){
    for(let j=-6;j<=6;j++){
      const a={x:rail.x+j*4,z:rail.z},b={x:a.x+4,z:rail.z};
      beam(a,a,0,2.35,ink,.21);
      if(j%3===0){
        beam(a,a,2.3,3.25,ink,.12);
        beam(a,a,2.96,3.54,amber,.46);
      }
      if(j<6){
        beam(a,b,.09,2.16,timber,.11);beam(a,b,2.16,.09,timber,.11);
        beam(a,b,2.17,2.17,ink,.21);beam(a,b,2.33,2.33,snow,.11);
      }
    }
  }
  for(const a of s.solids)if(a.road==='ginseng'&&a.link){
    const b={x:a.x+5,z:a.z};
    beam(a,b,2.18,2.18,ink,.25);beam(a,b,2.32,2.32,snow,.052);
    beam(a,b,.07,.07,'#aec0ce',.13);
  }
  function clip(points,inside){
    const out=[];
    let a=points.at(-1);
    for(const b of points){
      const da=inside(a),db=inside(b);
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
    for(const {points,color,start,end,lift} of shapes){
      if(end<near||start>far)continue;
      ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();
      for(const p of clip(clip(points,p=>depth(p)-near),p=>far-depth(p)))ctx.lineTo(...project(p,lift));
      ctx.closePath();ctx.fill();ctx.stroke();
    }
    for(const {a,b,low,high,color,width,start} of beams){
      if(start<near||start>=far)continue;
      const p=project(a,low),q=project(b,high);
      ctx.lineWidth=Math.max(1,width*Math.abs(project(a,low+1)[1]-p[1]));
      ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();
    }
    ctx.lineWidth=1;
  };
}
export function townSilhouette(ctx,s,o,u,v,scale,dx,dz){
  if(o.board||o.reflector){
    ctx.save();ctx.translate(u,v);ctx.scale(scale,scale);
    ctx.fillStyle='#425565';
    if(o.board){
      const front=-(dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw));
      const width=4.6*Math.abs(front);
      for(const k of [-1,1])ctx.fillRect(k*width*.32-.06,-3.61,.12,3.61);
      if(front>0)ctx.drawImage(signPanel(o),-width*.5,-3.8,width,1.7);
      else ctx.fillRect(-width*.5,-3.8,width,1.7);
    }else{
      ctx.fillRect(-.05,-1.14,.1,1.14);
      ctx.fillStyle=amber;ctx.fillRect(-.067,-1.14,.134,.18);
    }
    ctx.restore();return true;
  }
  if(!o.high&&o.lot!=='grand'&&o.lot!=='clinic'&&!o.stage&&!o.squareTree&&!o.streetSign&&!o.smash&&!o.road&&!o.store&&o.bulb==null&&!fixtures.has(o.fixture))return false;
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
  if(o.squareTree){
    box(0,.23,1.28,.46,ink);box(0,1.72,.29,3.43,timber);
    for(const side of [-1,1])for(let j=0;j<4;j++){
      ctx.save();ctx.translate(0,-2.5-j*.28);ctx.rotate(side*(.68-j*.093));
      box(0,1,.093,2.1,timber);oval(0,2.1,.095,.095,amber);ctx.restore();
    }
  }else if(o.streetSign){
    box(0,1.5,.16,3,ink);sign(o.text,3,3.4,'#125453',snow);
  }else if(o.high){
    box(0,21.5,2*w,43,'#36556e');
    for(let i=0;i<10;i++){
      box(0,5.6+i*3.8,2*w,1.53,'#152b40');
      for(let j=-3;j<=3;j++)if((i+j*3)%4)box(j*w*.26,5.6+i*3.8,w*.19,1.2,amber);
    }
    ctx.beginPath();ctx.moveTo(-w,-43);ctx.lineTo(0,-52.5);ctx.lineTo(w,-43);
    ctx.fillStyle='#35739b';ctx.fill();ctx.strokeStyle='#c1cfcd';ctx.lineWidth=.14;
    for(let i=-3;i<=3;i++){ctx.moveTo(w*i/3,-43);ctx.lineTo(0,-52.5);}
    ctx.stroke();box(0,54,.24,3.5,snow);
    for(let j=-3;j<=3;j++)box(j*w*.29,22,.45,44,'#c8c6b1');
    sign('DUDLEY TOWER',3,10,ink,snow);
  }else if(o.lot==='clinic'){
    const pine='#126247',white='#f6fbef';
    box(0,2.8,2*w,5.6,pine);
    for(const y of [.22,3.16,5.42])box(0,y,2*w+.2,.29,white);
    for(const side of [-1,1]){
      const x=side*w*.64;
      box(x,1.69,w*.55,2.52,white);
      box(x,1.69,w*.5,2.24,amber);box(x,1.28,w*.5,1.42,'#93c5b5');
      box(x,1.67,.1,2.35,white);box(x,2.26,w*.51,.1,white);
      box(side*w,2.79,.21,5.55,white);
    }
    box(0,1.39,1.91,2.78,white);box(0,1.48,1.4,1.95,ink);
    box(0,2.9,2.75,.25,snow);
    sign(clinic.name,4.18,1.72*w,'#093d32',white);
  }else if(o.lot==='grand'){
    box(0,8,w*2,16,'#bfb098');
    for(let j=-2;j<=2;j++){
      const x=j*w*.36;
      oval(x,10,1.35,1.35,ink);box(x,8,2.7,4,ink);
      box(x,8,2.2,3.5,amber);box(x,8,.12,4,ink);
      box(x,1.6,2.6,3.2,'#542e29');
    }
    box(0,15,w*2+.3,.6,s.season?'#434343':snow);
    box(0,4.1,14,1.9,red);sign('G R A N D',4.1,13,'#821b25','#ffeba2');
  }else if(o.stage){
    box(0,.33,14,.66,timber);
    for(const side of [-1,1])box(6*side,2.6,.28,5,ink);
    box(0,5,15,.52,s.season?'#515558':snow);sign('WAUSAU  •  400 BLOCK',4.48,9,ink,amber);
  }else if(o.smash==='ice'){
    for(let i=-2;i<=2;i++){
      ctx.fillStyle=i%2?'#63cbeb':'#b2edff';ctx.strokeStyle='#348daf';ctx.lineWidth=.035;
      ctx.beginPath();ctx.moveTo(i*.32-.36,0);ctx.lineTo(i*.42,.3*Math.abs(i)-1.82);
      ctx.lineTo(i*.32+.36,0);ctx.closePath();ctx.fill();ctx.stroke();
    }
  }else if(o.smash==='barrier'){
    for(const i of [-1,1])box(i*.72,.44,.14,.88,ink);
    box(0,.94,2.16,.46,snow);
    for(let i=-2;i<=2;i++){
      ctx.save();ctx.translate(i*.41,-.91);ctx.rotate(.42);box(0,0,.23,.45,'#ff7421');ctx.restore();
    }
  }else if(o.smash==='crate'){
    box(0,.63,1.27,1.26,'#a25d30');
    for(const i of [-1,1]){
      box(i*.56,.61,.13,1.22,'#e6a565');box(0,.62+i*.52,1.27,.13,'#e6a565');
    }
    ctx.save();ctx.translate(0,-.62);ctx.rotate(.81);box(0,0,.16,1.27,'#e6a565');ctx.restore();
    box(0,1.28,1.33,.12,snow);
  }else if(o.road==='sign'){
    box(0,o.h/2,.14,o.h,ink);
    const warning=o.kind==='warning';
    sign(o.text,o.h-.51,2*Math.max(o.w,o.d),warning?'#ffc228':o.kind==='fire'?red:o.kind==='trail'?timber:'#075039',warning?ink:snow);
  }else if(o.road==='blaze'){
    box(0,.82,.25,1.64,timber);box(0,1.62,.29,.09,snow);
    box(0,1.27,.39,.39,snow);box(0,1.27,.31,.31,'#168367');
  }else if(o.road==='marker'){
    box(0,1,2.78,2,'#50585e');
    sign('45° N   90° W',1.95,2.82,ink,amber);
    if(!s.medallion)oval(0,.27,1.67,1.03,snow);
    else{
      oval(0,.82,.66,.66,amber);oval(0,.82,.49,.49,ink);
      box(0,.82,.088,.84,amber);box(0,.82,.84,.088,amber);
    }
  }else if(o.road==='dairy'){
    box(0,2.32,2*w,4.64,red);
    ctx.fillStyle=red;ctx.beginPath();ctx.moveTo(-w,-4.6);ctx.lineTo(0,-8);
    ctx.lineTo(w,-4.6);ctx.fill();
    ctx.strokeStyle=snow;ctx.lineWidth=.29;ctx.stroke();
    box(0,2,4.1,4,snow);box(0,1.87,3.68,3.74,timber);
    box(0,5.89,1.66,1.48,ink);
    for(const side of [-1,1]){
      box(side*w*.71,2.5,1.12,1.41,amber);
      ctx.beginPath();ctx.moveTo(-1.79,-1.83+1.7*side);ctx.lineTo(1.79,-1.83-1.7*side);ctx.stroke();
    }
  }else if(o.road==='silo'){
    oval(0,8.79,2.06,1.94,snow);
    box(0,4.36,3.92,8.72,'#938373');
    for(let i=0;i<13;i++)box(0,.5+i*.68,4,.086,ink);
  }else if(o.road==='stand'){
    for(const side of [-1,1])box(.86*side,1.86,.14,3.8,timber);
    box(0,4.4,2.15,1.94,'#49512d');box(0,4.68,1.55,.57,ink);box(0,5.4,2.48,.22,snow);
  }else if(o.road==='ginseng'){
    box(0,1.19,.16,2.38,timber);
    box(0,2.41,.23,.09,snow);
  }else if(o.bulb!=null){
    oval(0,o.h,.11,.15,['#ff5644',amber,'#5de8b6','#71caff'][o.bulb%4]);
  }else if(o.store){
    if(o.side?o.side*dx<0:dz<0){
      box(0,1.4,1.6,2.8,ink);box(0,1.68,1.22,1.33,amber);
      sign(o.name.toUpperCase(),3,5.2,'#16404b','#ffebbb');
    }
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
  }
  ctx.restore();return true;
}

// Flat storefronts in the software view share a cornice, inset window
// frames, stripe awnings and evening window light with the 3D street.
export function cityFacade(c,o,x,y,half,height,scale,day,storm,season,power){
  c.save();c.translate(x-half,y);c.scale(scale,scale);
  const w=2*half/scale,h=height/scale;
  const brick=['#9d5240','#935642','#9a6446','#6a6762'][Math.abs(Math.floor(o.x))%4];
  const wall=c.createLinearGradient(0,0,w,h);
  wall.addColorStop(0,brick);wall.addColorStop(1,'#382f34');
  c.fillStyle=wall;c.fillRect(0,0,w,h);
  c.fillStyle='#281f2a57';
  if(scale>9)for(let i=.6;i<h;i+=.34)c.fillRect(0,i,w,.027);
  c.fillStyle=ink;c.fillRect(0,.28,w,.23);c.fillRect(0,h-3.11,w,.34);
  c.fillStyle=season?'#89817c':snow;c.fillRect(-.07,0,w+.14,.3);
  const count=Math.max(1,Math.floor(w/2.72)),bay=w/count;
  for(let i=0;i<count;i++){
    const center=(i+.5)*bay;
    for(let j=h-3.85;j>1.8;j-=3.1){
      c.fillStyle='#482d2a';c.fillRect(center-.84,j-1.87,1.68,2.05);
      c.fillStyle=Math.sin(i*51+j*16+o.x)>.16&&day<.64?'#ffca82':'#7893a9';
      c.fillRect(center-.68,j-1.72,1.36,1.68);
      c.fillStyle='#1b3047';c.fillRect(center-.04,j-1.72,.08,1.73);c.fillRect(center-.7,j-1.12,1.4,.09);
      c.fillStyle='#dbc1a5';c.fillRect(center-.93,j,1.86,.15);
    }
    c.fillStyle=ink;c.fillRect(i*bay+.12,h-2.6,bay-.24,2.6);
    c.fillStyle=day<.6?'#ffc477':'#80a3b4';
    c.fillRect(i*bay+.27,h-2.4,bay-.54,1.8);
    if(scale>4)paintDisplay(c,o.lot,i*bay+.27,h-2.4,bay-.54,1.8,o.lot!=='trade'||power);
    c.fillStyle='#d7eef659';c.fillRect(i*bay+.27,h-2.4,bay-.54,.38);
  }
  for(let i=0;i<count*4;i++){
    c.fillStyle=i%2?'#e9d3a3':'#933323';c.fillRect(i*bay/4,h-2.99,bay/4+.01,.5);
  }
  c.fillStyle='rgba(6,22,44,'+(.5*(1-day)+storm*.14)+')';c.fillRect(0,0,w,h);
  c.restore();
}
